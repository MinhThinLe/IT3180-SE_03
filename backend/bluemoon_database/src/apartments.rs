use rusqlite::{Connection, Error, params};

use crate::residents::ResidentId;
use crate::{Apartment, ApartmentId, Database, DatabaseError, Fee};

impl Database {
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
                ApartmentTypes.name,
                service_rate
            from Apartments
            join ApartmentTypes on Apartments.type_id = ApartmentTypes.id
            where Apartments.id between ? and ?;
        ";
        let lower_bound = floor * 100;
        let upper_bound = (floor + 1) * 100;

        let database = self.connection.lock().await;

        database
            .prepare(QUERY)?
            .query_map(params![lower_bound, upper_bound], |row| {
                let id = row.get(0)?;
                Ok(Apartment {
                    id,
                    area: row.get(1)?,
                    type_name: row.get(2)?,
                    service_rate: row.get(3)?,
                    residents: get_residents_of(&database, id)?,
                })
            })?
            .map(|item| item.map_err(DatabaseError::from))
            .collect::<Result<Vec<Apartment>, DatabaseError>>()
    }

    /// Get every fee records of an apartment given its ID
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

    /// Get the apartment id of a user given their username
    ///
    /// # Errors
    ///
    /// Will return `DatabaseError::NotFound` if
    /// - the username given does not exist in the database
    /// - the username given doesn't belong to any resident
    ///
    /// Will return an `Error` if any of the underlying SQLite calls fail
    pub async fn get_apartment_id_of(
        &self,
        username: Box<str>,
    ) -> Result<ApartmentId, DatabaseError> {
        const QUERY: &str = "
            select apartment_id from Users
            join Residents on Users.belongs_to = Residents.id
            where username = ?;
            ";

        Ok(self
            .connection
            .lock()
            .await
            .query_one(QUERY, [username], |row| row.get(0))?)
    }

    /// Retrieves details about an apartment given its ID
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail
    pub async fn get_apartment(&self, id: ApartmentId) -> Result<Apartment, DatabaseError> {
        const QUERY: &str = "
            select
                area,
                ApartmentTypes.name,
                service_rate
            from Apartments
            join ApartmentTypes on Apartments.type_id = ApartmentTypes.id
            where Apartments.id = ?;
        ";

        let database = self.connection.lock().await;
        database
            .query_one(QUERY, [id], |row| {
                Ok(Apartment {
                    id,
                    area: row.get(0)?,
                    type_name: row.get(1)?,
                    service_rate: row.get(2)?,
                    residents: get_residents_of(&database, id)?,
                })
            })
            .map_err(DatabaseError::from)
    }
}

fn get_residents_of(
    connection: &Connection,
    apartment: ApartmentId,
) -> Result<Vec<ResidentId>, Error> {
    const QUERY_RESIDENTS: &str = "select id from Residents where apartment_id = ?;";

    connection
        .prepare(QUERY_RESIDENTS)?
        .query_map([apartment], |row| row.get(0))?
        .collect()
}
