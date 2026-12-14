use std::fmt::Display;
use std::str::FromStr;

use rusqlite::{Connection, Error, params};
use serde::{Deserialize, Serialize};

use crate::apartments::ApartmentId;
use crate::database::UnixTime;
use crate::{Database, DatabaseError};

pub type ResidentId = u32;
pub type Gender = u32;

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "kebab-case")]
pub struct Resident {
    name: Box<str>,
    citizen_id: Option<Box<str>>,
    gender: Gender,
    date_of_birth: UnixTime,
    moved_in: UnixTime,
    relation: Box<str>,
    #[serde(skip_serializing)]
    pub apartment: ApartmentId,
}

#[derive(Deserialize)]
#[serde(rename_all = "kebab-case")]
pub struct ResidentModificationRequest {
    id: ResidentId,
    name: Option<Box<str>>,
    citizen_id: Option<Box<str>>,
    gender: Option<Gender>,
    date_of_birth: Option<UnixTime>,
    moved_in: Option<UnixTime>,
    relation: Option<Box<str>>,
    apartment: Option<ApartmentId>,
}

#[derive(Deserialize)]
#[serde(rename_all = "kebab-case")]
pub struct ResidentDeletionRequest {
    id: ResidentId,
}

#[derive(Debug)]
enum Relation {
    Owner = 0,
    Spouse,
    Child,
    GrandChild,
    Parent,
    GrandParent,
    Relative,
    Acquaintance,
}

impl TryFrom<u32> for Relation {
    type Error = ();
    fn try_from(value: u32) -> Result<Self, Self::Error> {
        Ok(match value {
            0 => Self::Owner,
            1 => Self::Spouse,
            2 => Self::Child,
            3 => Self::GrandChild,
            4 => Self::Parent,
            5 => Self::GrandParent,
            6 => Self::Relative,
            7 => Self::Acquaintance,
            _ => return Err(()),
        })
    }
}

impl FromStr for Relation {
    type Err = ();
    fn from_str(s: &str) -> Result<Self, Self::Err> {
        let mut variant = 0;
        while let Ok(relation) = Relation::try_from(variant) {
            if relation.to_string() == s {
                return Ok(relation);
            }
            variant += 1;
        }
        Err(())
    }
}

impl Display for Relation {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let relation_name = format!("{self:?}").to_lowercase();
        write!(f, "{relation_name}")
    }
}

impl Database {
    /// Deletes a resident and their linked accounts in one transaction.
    ///
    /// # Errors
    ///
    /// Returns `DatabaseError::NoRowsAltered` if the resident does not exist,
    /// `DatabaseError::ResidentHasVehicles` if a linked account has vehicles,
    /// or a database error if the deletion fails.
    pub async fn delete_resident(
        &self,
        request: ResidentDeletionRequest,
    ) -> Result<Vec<String>, DatabaseError> {
        const QUERY: &str = "delete from Residents where id = ?;";

        let mut database = self.connection.lock().await;
        let transaction = database.transaction()?;
        let has_vehicles: bool = transaction.query_one(
            "select exists(select 1 from Vehicles join Users on Users.id = Vehicles.requested_by where Users.belongs_to = ?);",
            [request.id],
            |row| row.get(0),
        )?;
        if has_vehicles {
            return Err(DatabaseError::ResidentHasVehicles);
        }

        let usernames = transaction
            .prepare("select username from Users where belongs_to = ?;")?
            .query_map([request.id], |row| row.get(0))?
            .collect::<Result<Vec<String>, _>>()?;

        transaction.execute("delete from Users where belongs_to = ?;", [request.id])?;
        let rows_deleted = transaction.execute(QUERY, [request.id])?;
        (rows_deleted != 0).ok_or(DatabaseError::NoRowsAltered)?;
        transaction.commit()?;

        Ok(usernames)
    }

    /// Adds a resident to the database
    ///
    /// # Errors
    ///
    /// Will return an `Error` if any of the underlying SQLite calls fail, mostly means invalid data
    /// supplied
    pub async fn add_resident(&self, resident: Resident) -> Result<(), DatabaseError> {
        const QUERY: &str = "
            insert into Residents
            (name, citizen_id, gender, date_of_birth, moved_in, relation, apartment_id) values
            (?   , ?         , ?     , ?            , ?       , ?       , ?           );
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
                apartment_id,
                relation
            from Residents
            where id = ?;
            ";

        self.connection
            .lock()
            .await
            .query_one(QUERY, [resident_id], |row| {
                let relation_id: u32 = row.get(6)?;
                let relation = Relation::try_from(relation_id)
                    .map_err(|()| {
                        rusqlite::Error::InvalidColumnName(format!(
                            "relation exected to be between 1..=7 , found {relation_id}"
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
                    apartment: row.get(5)?,
                    relation,
                })
            })
            .map_err(DatabaseError::from)
    }

    /// Modify a resident's record. Will only modify columns whose corressponding fields are set to
    /// `Some`
    ///
    /// # Errors
    ///
    /// Will return a `DatabaseError::NoRowsAltered` if `request.id` isn't found in the database.
    pub async fn modify_resident(
        &self,
        request: ResidentModificationRequest,
    ) -> Result<(), DatabaseError> {
        const QUERY: &str = "
            update residents
            set
                citizen_id    = coalesce(? , citizen_id   ),
                name          = coalesce(? , name         ),
                gender        = coalesce(? , gender       ),
                date_of_birth = coalesce(? , date_of_birth),
                moved_in      = coalesce(? , moved_in     ),
                relation      = coalesce(? , relation     ),
                apartment_id  = coalesce(? , apartment_id )
            where id = ?;
        ";

        let relation = match request.relation {
            Some(ref str) => Some(
                Relation::from_str(str).map_err(|()| DatabaseError::ConstraintViolation)? as u32,
            ),
            None => None,
        };

        let rows_modified = self.connection.lock().await.execute(
            QUERY,
            params![
                request.citizen_id,
                request.name,
                request.gender,
                request.date_of_birth,
                request.moved_in,
                relation,
                request.apartment,
                request.id
            ],
        )?;

        (rows_modified != 0).ok_or(DatabaseError::NoRowsAltered)?;

        Ok(())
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
