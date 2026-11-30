use std::collections::HashSet;
use std::sync::Arc;

use rusqlite::{Connection, Error, ErrorCode, params};

use tokio::sync::Mutex;

use warp::reject::Reject;

use crate::tables::{
    Apartment, ApartmentId, ApartmentInfo, DatabaseConfig, Fee, FeeAdditionRequest,
    FeeDeletionRequest, FeeModificationRequest, FeeType, FeeTypeId, Resident,
    ResidentAdditionRequest, ResidentId, ResidentInfo,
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
        const QUERY: &str = "insert into Fees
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

        let type_id = add_fee_type(&database, &request.name)?;

        let transaction = database.transaction().map_err(DatabaseError::from)?;
        let mut statement = transaction.prepare(QUERY).expect("Invalid SQL");

        for apartment in &apartment_ids {
            statement.execute(params![
                request.amount,
                false,
                request.optional,
                request.due_on,
                type_id,
                apartment
            ])?;
        }

        drop(statement);

        transaction.commit().expect("Unable to commit");

        Ok(())
    }

    /// Delete fee entries from the database
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail
    pub async fn delete_fees(&self, to_delete: FeeDeletionRequest) -> Result<(), DatabaseError> {
        const DELETE_FEES: &str = "delete from Fees where type_id = (?);";
        const DELETE_FEE_TYPE: &str = "delete from FeeTypes where name = ?";

        let database = self.connection.lock().await;
        let fee_type = get_fee_type(&database, &to_delete.name)?;

        database.execute(DELETE_FEES, [fee_type])?;
        database.execute(DELETE_FEE_TYPE, [to_delete.name])?;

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
        let type_id = get_fee_type(&database, &request.name)?;

        let modified = database.execute(
            MODIFY_STATUS,
            params![request.paid, type_id, request.apartment_id],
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
                    name: row.get(3)?,
                    created_at: row.get(4)?,
                    due_on: row.get(5)?,
                })
            })?
            .map(|item| item.map_err(DatabaseError::from))
            .collect()
    }

    /// Get the details of an apartment, including its residents and service fee
    ///
    /// # Errors
    ///
    /// Will return [`DatabaseError::NoRowsAltered`] when the apartment does not exist, or when
    /// an underlying SQLite call fails
    #[allow(
        clippy::missing_panics_doc,
        clippy::cast_precision_loss,
        reason = "Service rates are small integers; should only panic with invalid SQL"
    )]
    pub async fn get_apartment_info(
        &self,
        apartment_id: ApartmentId,
    ) -> Result<ApartmentInfo, DatabaseError> {
        const INFO_QUERY: &str = "
            select
                ApartmentTypes.name,
                Apartments.area,
                ApartmentTypes.service_rate
            from Apartments
            join ApartmentTypes on Apartments.type_id = ApartmentTypes.id
            where Apartments.id = ?;
        ";
        const RESIDENTS_QUERY: &str = "select id from Residents where apartment_id = ?;";

        let database = self.connection.lock().await;
        let (type_name, area, service_rate): (String, f32, i32) = database
            .query_one(INFO_QUERY, [apartment_id], |row| {
                Ok((row.get(0)?, row.get(1)?, row.get(2)?))
            })
            .map_err(|_| DatabaseError::NoRowsAltered)?;

        let mut statement = database.prepare(RESIDENTS_QUERY).expect("Invalid SQL");
        let residents = statement
            .query_map([apartment_id], |row| row.get(0))?
            .map(|item| item.map_err(DatabaseError::from))
            .collect::<Result<Vec<ResidentId>, _>>()?;

        Ok(ApartmentInfo {
            type_name,
            area,
            service_fee: (area * service_rate as f32).round() as i64,
            residents,
        })
    }

    /// Add a resident profile to the database
    ///
    /// # Errors
    ///
    /// Will return [`DatabaseError::NoRowsAltered`] when `spouse_of`, `child_of` or `apartment`
    /// refers to a missing record, or when an underlying SQLite call fails
    pub async fn add_resident(
        &self,
        request: ResidentAdditionRequest,
    ) -> Result<(), DatabaseError> {
        const QUERY: &str = "
            insert into Residents
            (name, gender, date_of_birth, moved_in, moved_out, spouse_of, child_of, apartment_id)
            values
            (?   , ?     , ?            , ?       , ?        , ?       , ?       , ?          );
        ";

        let database = self.connection.lock().await;

        if let Some(spouse_of) = request.spouse_of
            && !resident_exists(&database, spouse_of)?
        {
            return Err(DatabaseError::NoRowsAltered);
        }
        if let Some(child_of) = request.child_of
            && !resident_exists(&database, child_of)?
        {
            return Err(DatabaseError::NoRowsAltered);
        }
        if !apartment_exists(&database, request.apartment)? {
            return Err(DatabaseError::NoRowsAltered);
        }

        database.execute(
            QUERY,
            params![
                request.name,
                request.gender,
                request.date_of_birth,
                request.moved_in,
                request.moved_out,
                request.spouse_of,
                request.child_of,
                request.apartment,
            ],
        )?;

        Ok(())
    }

    /// Get the profile of a resident together with the apartment they belong to
    ///
    /// # Errors
    ///
    /// Will return [`DatabaseError::NoRowsAltered`] when the resident does not exist, or when
    /// an underlying SQLite call fails
    #[allow(
        clippy::missing_panics_doc,
        reason = "Should only panic with invalid SQL"
    )]
    pub async fn get_resident_info(
        &self,
        resident_id: ResidentId,
    ) -> Result<Resident, DatabaseError> {
        const QUERY: &str = "
            select
                name,
                gender,
                date_of_birth,
                moved_in,
                moved_out,
                spouse_of,
                child_of,
                apartment_id
            from Residents
            where id = ?;
        ";

        let database = self.connection.lock().await;
        let mut statement = database.prepare(QUERY).expect("Invalid SQL");
        statement
            .query_one([resident_id], |row| {
                Ok(Resident {
                    id: resident_id,
                    apartment_id: row.get(7)?,
                    info: ResidentInfo {
                        name: row.get(0)?,
                        gender: row.get(1)?,
                        date_of_birth: row.get(2)?,
                        moved_in: row.get(3)?,
                        moved_out: row.get(4)?,
                        spouse_of: row.get(5)?,
                        child_of: row.get(6)?,
                    },
                })
            })
            .map_err(|_| DatabaseError::NoRowsAltered)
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

fn add_fee_type(connection: &Connection, fee_name: &str) -> Result<FeeTypeId, DatabaseError> {
    const INSERT_QUERY: &str = "insert into FeeTypes (name) values (?)";

    connection.execute(INSERT_QUERY, [fee_name])?;
    Ok(get_fee_type(connection, fee_name).expect("Bro I just added it to the database"))
}

fn get_fee_type(connection: &Connection, fee_name: &str) -> Result<FeeTypeId, DatabaseError> {
    const QUERY: &str = "select id from FeeTypes where name = ?";
    connection
        .query_one(QUERY, [fee_name], |row| row.get(0))
        .map_err(|_| DatabaseError::NoRowsAltered)
}

fn resident_exists(
    connection: &Connection,
    resident_id: ResidentId,
) -> Result<bool, DatabaseError> {
    const QUERY: &str = "select exists(select 1 from Residents where id = ?);";
    connection
        .query_one(QUERY, [resident_id], |row| row.get(0))
        .map_err(DatabaseError::from)
}

fn apartment_exists(
    connection: &Connection,
    apartment_id: ApartmentId,
) -> Result<bool, DatabaseError> {
    const QUERY: &str = "select exists(select 1 from Apartments where id = ?);";
    connection
        .query_one(QUERY, [apartment_id], |row| row.get(0))
        .map_err(DatabaseError::from)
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
