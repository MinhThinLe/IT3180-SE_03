use rusqlite::params;
use serde::{Deserialize, Serialize};

use crate::{ApartmentId, Database, DatabaseError, UnixTime};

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
    apartment: ApartmentId,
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
}
