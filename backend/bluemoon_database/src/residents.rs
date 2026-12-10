use std::fmt::Display;
use std::str::FromStr;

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
    name: Box<str>,
    citizen_id: Option<Box<str>>,
    gender: Gender,
    date_of_birth: UnixTime,
    moved_in: UnixTime,
    moved_out: Option<UnixTime>,
    relation: Box<str>,
    #[serde(skip_serializing)]
    pub apartment: ApartmentId,
}

enum Relation {
    Owner = 0,
    Spouse,
    Child,
}

impl TryFrom<u32> for Relation {
    type Error = ();
    fn try_from(value: u32) -> Result<Self, Self::Error> {
        Ok(match value {
            0 => Self::Owner,
            1 => Self::Spouse,
            2 => Self::Child,
            _ => return Err(()),
        })
    }
}

impl FromStr for Relation {
    type Err = ();
    fn from_str(s: &str) -> Result<Self, Self::Err> {
        Ok(match s {
            "owner" => Self::Owner,
            "spouse" => Self::Spouse,
            "child" => Self::Child,
            _ => return Err(()),
        })
    }
}

impl Display for Relation {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let textual_repr = match self {
            Self::Owner => "owner",
            Self::Spouse => "spouse",
            Self::Child => "child",
        };
        write!(f, "{textual_repr}")
    }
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
            (name, citizen_id, gender, date_of_birth, moved_in, moved_out, relation, apartment_id) values
            (?   , ?         , ?     , ?            , ?       , ?        , ?       , ?           );
        ";

        let database = self.connection.lock().await;
        let relation = if get_residents_of(&database, resident.apartment)?.is_empty() {
            Relation::Owner
        } else {
            Relation::from_str(&resident.relation)
                .map_err(|()| DatabaseError::ConstraintViolation)?
        };

        database.execute(
            QUERY,
            params![
                resident.name,
                resident.citizen_id,
                resident.gender,
                resident.date_of_birth,
                resident.moved_in,
                resident.moved_out,
                relation as u32,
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
                citizen_id,
                gender,
                date_of_birth,
                moved_in,
                moved_out,
                apartment_id,
                relation
            from Residents
            where id = ?;
            ";

        self.connection
            .lock()
            .await
            .query_one(QUERY, [resident_id], |row| {
                let relation_id: u32 = row.get(7)?;
                let relation = Relation::try_from(relation_id)
                    .map_err(|()| {
                        rusqlite::Error::InvalidColumnName(format!(
                            "relation exected to be either 0, 1 or 2, found {relation_id}"
                        ))
                    })?
                    .to_string()
                    .into();

                Ok(Resident {
                    name: row.get(0)?,
                    citizen_id: row.get(1)?,
                    gender: row.get(2)?,
                    date_of_birth: row.get(3)?,
                    moved_in: row.get(4)?,
                    moved_out: row.get(5)?,
                    apartment: row.get(6)?,
                    relation,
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
