#![deny(clippy::pedantic, clippy::complexity, clippy::perf)]
#![allow(clippy::cast_possible_truncation)]

mod apartments;
mod database;
mod fees;
mod residents;
mod users;
mod vehicles;

pub type Result<T> = std::result::Result<T, DatabaseError>;

pub use apartments::ApartmentId;
pub use database::{Database, DatabaseConfig, DatabaseError};
pub use fees::{FeeAdditionRequest, FeeDeletionRequest, FeeModificationRequest};
pub use residents::*;
pub use users::{
    User, UserAdditionRequest, UserDeletetionRequest, UserEditRequest, UserListingRequest,
};
pub use vehicles::*;
