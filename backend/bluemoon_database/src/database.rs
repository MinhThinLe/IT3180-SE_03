use std::path::PathBuf;
use std::sync::Arc;

use rusqlite::{Connection, Error, ErrorCode};

use tokio::sync::Mutex;

use warp::reject::Reject;

pub type UnixTime = i64;

/// A thin wrapper for Rusqlite's Sqlite connection, shareable between threads though only one could
/// read from, write to it at any time.
#[derive(Clone, Debug)]
pub struct Database {
    pub(crate) connection: Arc<Mutex<Connection>>,
}

#[derive(Debug)]
pub enum DatabaseError {
    NotFound,
    NoRowsAltered,
    ConstraintViolation,
    ResidentHasVehicles,
    SQLite(Error),
}

pub struct DatabaseConfig {
    pub(crate) path: PathBuf,
}

impl DatabaseConfig {
    #[must_use]
    pub fn new(path: PathBuf) -> Self {
        Self { path }
    }
}

impl Reject for DatabaseError {}

impl From<Error> for DatabaseError {
    fn from(value: Error) -> Self {
        match value {
            Error::SqliteFailure(code, _) if code.code == ErrorCode::ConstraintViolation => {
                Self::ConstraintViolation
            }
            Error::QueryReturnedNoRows => Self::NotFound,
            other => Self::SQLite(other),
        }
    }
}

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

        create_tables(&connection).map_err(|err| err.to_string())?;

        Ok(Self {
            connection: Arc::new(Mutex::new(connection)),
        })
    }
}

fn create_tables(connection: &Connection) -> Result<(), Error> {
    const INIT_TABLES: &str = include_str!("../sql/init_tables.sql");
    const INIT_ROLES: &str = include_str!("../sql/init_roles.sql");
    const INIT_VEHICLE_TYPES: &str = include_str!("../sql/init_vehicle_types.sql");
    const INIT_FEE_STATES: &str = include_str!("../sql/init_fee_states.sql");

    connection.execute_batch(INIT_TABLES)?;
    connection.execute_batch(INIT_ROLES)?;
    connection.execute_batch(INIT_VEHICLE_TYPES)?;
    connection.execute_batch(INIT_FEE_STATES)?;

    Ok(())
}
