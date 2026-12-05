use rusqlite::{Connection, Error, params};
use serde::{Deserialize, Serialize};

use crate::apartments::ApartmentId;
use crate::database::UnixTime;
use crate::{Database, DatabaseError};

pub type ResidentId = i32;
pub type Gender = i32;

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "kebab-case")]
pub struct Resident {
    name: String,
    gender: Gender,
    date_of_birth: UnixTime,
    moved_in: UnixTime,
    moved_out: Option<UnixTime>,
    spouse_of: Option<ResidentId>,
    child_of: Option<ResidentId>,
    #[serde(skip_serializing)]
    pub apartment: ApartmentId,
}

impl Database {
    /// Adds a resident to the database
    ///
    /// # Errors
    ///
    /// Will return an `Error` if any of the underlying SQLite calls fail, mostly means invalid data
    /// supplied
    pub async fn add_resident(&self, resident: Resident) -> Result<(), DatabaseError> {
        const QUERY: &str = "
            insert into Residents
            (name, gender, date_of_birth, moved_in, moved_out, spouse_of, child_of, apartment_id) values
            (?   , ?     , ?            , ?       , ?        , ?        , ?       , ?           );
        ";

        self.connection.lock().await.execute(
            QUERY,
            params![
                resident.name,
                resident.gender,
                resident.date_of_birth,
                resident.moved_in,
                resident.moved_out,
                resident.spouse_of,
                resident.child_of,
                resident.apartment
            ],
        )?;

        Ok(())
    }

    /// Get a resident from the database, given their Id
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail
    pub async fn get_resident(&self, resident_id: ResidentId) -> Result<Resident, DatabaseError> {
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

        self.connection
            .lock()
            .await
            .query_one(QUERY, [resident_id], |row| {
                Ok(Resident {
                    name: row.get(0)?,
                    gender: row.get(1)?,
                    date_of_birth: row.get(2)?,
                    moved_in: row.get(3)?,
                    moved_out: row.get(4)?,
                    spouse_of: row.get(5)?,
                    child_of: row.get(6)?,
                    apartment: row.get(7)?,
                })
            })
            .map_err(DatabaseError::from)
    }
}

pub(crate) fn get_residents_of(
    connection: &Connection,
    apartment: ApartmentId,
) -> Result<Vec<ResidentId>, Error> {
    const QUERY_RESIDENTS: &str = "select id from Residents where apartment_id = ?;";

    connection
        .prepare(QUERY_RESIDENTS)?
        .query_map([apartment], |row| row.get(0))?
        .collect()
}
