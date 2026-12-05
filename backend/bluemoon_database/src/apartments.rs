use rusqlite::{Connection, params};
use serde::Serialize;

use crate::residents::{ResidentId, get_residents_of};
use crate::{Database, DatabaseError};

pub type ApartmentId = i32;

#[derive(Serialize, Debug)]
#[serde(rename_all = "kebab-case")]
pub struct Apartment {
    id: ApartmentId,
    area: f32,
    #[serde(rename = "type")]
    type_name: String,
    service_rate: i64,
    residents: Vec<ResidentId>,
}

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

pub(crate) fn get_all_apartment_ids(
    connection: &Connection,
) -> Result<Vec<ApartmentId>, DatabaseError> {
    const QUERY: &str = "select id from Apartments;";

    let mut statement = connection.prepare(QUERY).expect("Invalid SQL");
    statement
        .query_map((), |row| row.get(0))?
        .map(|item| item.map_err(DatabaseError::from))
        .collect()
}
