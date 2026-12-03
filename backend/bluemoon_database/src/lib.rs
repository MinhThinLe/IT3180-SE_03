#![deny(clippy::pedantic, clippy::complexity, clippy::perf)]
#![allow(clippy::cast_possible_truncation)]

mod apartments;
mod database;
mod residents;
mod tables;
mod users;

pub use database::{Database, DatabaseError};
pub use residents::{Resident, ResidentId};
pub use tables::*;
