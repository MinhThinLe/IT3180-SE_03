use std::path::PathBuf;

use serde::{Deserialize, Serialize};

pub type FeeTypeId = i32;
pub type ApartmentId = i32;
pub type RoleId = i32;
pub type UserId = i32;

pub type UnixTime = i64;

#[derive(Serialize, Deserialize, Debug)]
pub struct FeeType {
    #[serde(skip_deserializing)]
    pub id: FeeTypeId,
    pub name: String,
}

#[derive(Debug)]
pub enum FeeTypeError {
    NoNameKey,
}

pub struct User {
    pub username: String,
    pub hashed_password: String,
    pub salt: String,
    pub role: String,
}

#[derive(Deserialize, Debug)]
pub struct FeeAdditionRequest {
    pub amount: i64,
    #[serde(rename = "for")]
    pub for_apartments: Option<Vec<ApartmentId>>,
    #[serde(rename = "type")]
    pub type_id: FeeTypeId,
    pub optional: bool,
    #[serde(rename = "due-on")]
    pub due_on: UnixTime,
}

#[derive(Deserialize, Debug)]
#[serde(rename_all = "kebab-case")]
pub struct FeeModificationRequest {
    pub id: FeeTypeId,
    pub apartment_id: ApartmentId,
    pub paid: bool,
}

#[derive(Serialize, Debug)]
pub struct Apartment {
    pub id: ApartmentId,
    pub area: f32,
    pub type_name: String,
}

pub struct DatabaseConfig {
    pub(crate) path: PathBuf,
}

#[derive(Serialize)]
pub struct Fee {
    pub amount: i64,
    pub paid: bool,
    pub optional: bool,
    pub type_name: String,
    pub created_at: UnixTime,
    pub due_on: UnixTime,
}

impl DatabaseConfig {
    #[must_use]
    pub fn new(path: PathBuf) -> Self {
        Self { path }
    }
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub struct UserAdditionRequest {
    pub username: String,
    #[serde(skip_serializing)]
    pub password: String,
    #[serde(skip)]
    pub salt: String,
    pub display_name: String,
    pub role: RoleId,
    pub belongs_to: Option<UserId>,
}

#[derive(Deserialize)]
pub struct UserDeletetionRequest {
    pub username: String,
}
