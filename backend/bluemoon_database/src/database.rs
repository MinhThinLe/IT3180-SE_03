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
}

fn create_tables(connection: &Connection) {
    connection
        .execute_batch(INIT_TABLES)
        .expect("Creating tables failed");

    connection
        .execute_batch(INIT_ROLES)
        .expect("Adding roles failed");
}
