use std::collections::HashSet;
use std::sync::Arc;

use rusqlite::{Connection, Error, ErrorCode, params};

use tokio::sync::Mutex;

use warp::reject::Reject;

use crate::tables::{
    Apartment, ApartmentId, DatabaseConfig, Fee, FeeAdditionRequest, FeeModificationRequest,
    FeeType, FeeTypeId,
};

/// A thin wrapper for Rusqlite's Sqlite connection, shareable between threads though only one could
/// read from, write to it at any time.
#[derive(Clone, Debug)]
pub struct Database {
    pub(crate) connection: Arc<Mutex<Connection>>,
}

#[derive(Debug)]
pub enum DatabaseError {
    NoRowsAltered,
    ConstraintViolation,
    SQLite(Error),
}

impl Reject for DatabaseError {}

impl From<Error> for DatabaseError {
    fn from(value: Error) -> Self {
        if let Error::SqliteFailure(code, ref _message) = value
            && code.code == ErrorCode::ConstraintViolation
        {
            return Self::ConstraintViolation;
        }

        Self::SQLite(value)
    }
}

const INIT_TABLES: &str = include_str!("../sql/init_tables.sql");
const INIT_ROLES: &str = include_str!("../sql/init_roles.sql");

impl Database {
    /// Creates a new database given a config
    ///
    /// # Errors
    ///
    /// Returns a human-readable string containing the reason why the database failed to start
    pub fn new(config: &DatabaseConfig) -> Result<Self, String> {
        let connection = match Connection::open(&config.path) {
            Ok(connection) => connection,
            Err(message) => return Err(message.to_string()),
        };

        create_tables(&connection);

        Ok(Self {
            connection: Arc::new(Mutex::new(connection)),
        })
    }

    /// Add a fee type record into the database
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail
    #[allow(
        clippy::missing_panics_doc,
        reason = "Should only panic with invalid SQL"
    )]
    pub async fn add_fee_type(&self, fee_type: FeeType) -> Result<(), DatabaseError> {
        const QUERY: &str = "insert into FeeTypes (name) values (?)";

        let database = self.connection.lock().await;
        Ok(database
            .execute(QUERY, params![fee_type.name])
            .map(|_| ())?)
    }

    /// Get every fee types id stored in the database
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail
    #[allow(
        clippy::missing_panics_doc,
        reason = "Should only panic with invalid SQL"
    )]
    pub async fn get_all_fee_types(&self) -> Result<Vec<FeeType>, DatabaseError> {
        const QUERY: &str = "select id, name from FeeTypes;";

        let database = self.connection.lock().await;
        let mut statement = database.prepare(QUERY).expect("Invalid SQl");
        statement
            .query_map((), |row| {
                Ok(FeeType {
                    id: row.get(0)?,
                    name: row.get(1)?,
                })
            })?
            .map(|item| item.map_err(DatabaseError::from))
            .collect()
    }

    /// Add fee records to the database
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail
    ///
    /// # Panics
    ///
    /// Will cause a panic if all writes succeed but committing them fail
    pub async fn add_fee(&self, request: FeeAdditionRequest) -> Result<(), DatabaseError> {
        const INSERT_RECORDS: &str = "insert into Fees
            (amount, paid, optional, due_on, type_id, apartment_id) values
            (?     , ?   , ?       , ?     , ?      , ?           );";
        let mut database = self.connection.lock().await;
        let apartment_ids = get_all_apartment_ids(&database)?;

        let apartment_ids = match request.for_apartments {
            Some(ids) if ids.iter().all(|id| apartment_ids.contains(id)) => deduplicate(ids),
            Some(_) => Err(DatabaseError::NoRowsAltered)?,
            None => apartment_ids,
        };

        if apartment_ids.is_empty() {
            Err(DatabaseError::NoRowsAltered)?;
        }

        let transaction = database.transaction().map_err(DatabaseError::from)?;
        let mut statement = transaction.prepare(INSERT_RECORDS).expect("Invalid SQL");

        apartment_ids
            .iter()
            .map(|apartment_id| {
                statement
                    .execute(params![
                        request.amount,
                        false,
                        request.optional,
                        request.due_on,
                        request.type_id,
                        apartment_id,
                    ])
                    .map_err(DatabaseError::from)
            })
            .collect::<Result<Vec<usize>, DatabaseError>>()?;

        drop(statement);

        transaction.commit().expect("Unable to commit");

        Ok(())
    }

    /// Delete fee entries from the database
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail
    pub async fn delete_fees(&self, fee_type: FeeTypeId) -> Result<(), DatabaseError> {
        const QUERY: &str = "delete from Fees where type_id = (?);";

        let database = self.connection.lock().await;
        let rows_altered = database.execute(QUERY, params![fee_type])?;
        if rows_altered == 0 {
            Err(DatabaseError::NoRowsAltered)?;
        }

        Ok(())
    }

    /// Modify a fee record in the database if and only if its new value is set to `Option::Some`,
    /// returning the number of fields modified, which differs from the number of rows modified in
    /// that modifying the same row twice counts as modifying 2 fields
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail
    ///
    /// # Panics
    ///
    /// Will panic if all writes succeeded but committing them fail
    pub async fn modify_fee(&self, request: FeeModificationRequest) -> Result<(), DatabaseError> {
        const MODIFY_STATUS: &str =
            "update Fees set paid = ? where type_id = ? and apartment_id = ?";

        let database = self.connection.lock().await;

        let modified = database.execute(
            MODIFY_STATUS,
            params![request.paid, request.id, request.apartment_id],
        )?;
        if modified == 0 {
            Err(DatabaseError::NoRowsAltered)?;
        }

        Ok(())
    }

    /// Get every aparment on a specified floor
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail
    #[allow(
        clippy::missing_panics_doc,
        reason = "Should only panic with invalid SQL"
    )]
    pub async fn get_apartments(&self, floor: i32) -> Result<Vec<Apartment>, DatabaseError> {
        const QUERY: &str = "
            select
                Apartments.id,
                area,
                ApartmentTypes.name
            from Apartments
            join ApartmentTypes on Apartments.type_id = ApartmentTypes.id
            where Apartments.id between ? and ?;
        ";

        let lower_bound = floor * 100;
        let upper_bound = (floor + 1) * 100;

        let database = self.connection.lock().await;
        let mut statement = database.prepare(QUERY)?;

        statement
            .query_map(params![lower_bound, upper_bound], |row| {
                Ok(Apartment {
                    id: row.get(0)?,
                    area: row.get(1)?,
                    type_name: row.get(2)?,
                })
            })?
            .map(|item| item.map_err(DatabaseError::from))
            .collect()
    }

    /// Get ever fee records of an apartment given its ID
    ///
    /// # Errors
    ///
    /// Will return an error if any underlying calls to sqlite fails
    #[allow(
        clippy::missing_panics_doc,
        reason = "Should only panic with invalid SQL"
    )]
    pub async fn get_apartment_fees(
        &self,
        apartment_id: ApartmentId,
    ) -> Result<Vec<Fee>, DatabaseError> {
        const QUERY: &str = "
            select
                amount,
                paid,
                optional,
                FeeTypes.name,
                created_at,
                due_on
            from Fees
            join FeeTypes on FeeTypes.id = Fees.type_id
            where apartment_id = ?;
        ";

        let database = self.connection.lock().await;
        let mut statement = database.prepare(QUERY).expect("Invalid SQL");
        statement
            .query_map(params![apartment_id], |row| {
                Ok(Fee {
                    amount: row.get(0)?,
                    paid: row.get(1)?,
                    optional: row.get(2)?,
                    type_name: row.get(3)?,
                    created_at: row.get(4)?,
                    due_on: row.get(5)?,
                })
            })?
            .map(|item| item.map_err(DatabaseError::from))
            .collect()
    }
}

fn get_all_apartment_ids(connection: &Connection) -> Result<Vec<ApartmentId>, DatabaseError> {
    const QUERY: &str = "select id from Apartments;";

    let mut statement = connection.prepare(QUERY).expect("Invalid SQL");
    statement
        .query_map((), |row| row.get(0))?
        .map(|item| item.map_err(DatabaseError::from))
        .collect()
}

fn create_tables(connection: &Connection) {
    connection
        .execute_batch(INIT_TABLES)
        .expect("Creating tables failed");

    connection
        .execute_batch(INIT_ROLES)
        .expect("Adding roles failed");
}

fn deduplicate(input: Vec<i32>) -> Vec<i32> {
    input
        .into_iter()
        .collect::<HashSet<_>>()
        .into_iter()
        .collect()
}
