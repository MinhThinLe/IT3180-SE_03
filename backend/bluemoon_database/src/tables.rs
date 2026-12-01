use std::path::PathBuf;

use serde::{Deserialize, Serialize};

pub type FeeTypeId = i32;
pub type ApartmentId = i32;
pub type RoleId = i32;
pub type UserId = i32;
pub type ResidentId = i32;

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

#[derive(Serialize)]
#[serde(rename_all = "kebab-case")]
pub struct User {
    pub username: String,
    pub display_name: String,
    pub role: String,
    pub belongs_to: Option<UserId>,
    #[serde(skip)]
    pub hashed_password: String,
    #[serde(skip)]
    pub salt: String,
}

#[derive(Deserialize, Debug)]
#[serde(rename_all = "kebab-case")]
pub struct FeeAdditionRequest {
    pub amount: i64,
    #[serde(rename = "for")]
    pub for_apartments: Option<Vec<ApartmentId>>,
    pub name: String,
    pub optional: bool,
    pub due_on: UnixTime,
}

#[derive(Deserialize)]
pub struct FeeDeletionRequest {
    pub name: String,
}

#[derive(Deserialize, Debug)]
#[serde(rename_all = "kebab-case")]
pub struct FeeModificationRequest {
    pub name: String,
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
    pub name: String,
    pub created_at: UnixTime,
    pub due_on: UnixTime,
}

impl DatabaseConfig {
    #[must_use]
    pub fn new(path: PathBuf) -> Self {
        Self { path }
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "kebab-case")]
pub struct UserAdditionRequest {
    pub username: String,
    pub password: String,
    pub display_name: String,
    pub role: String,
    pub belongs_to: Option<UserId>,
}

#[derive(Deserialize)]
pub struct UserDeletetionRequest {
    pub username: String,
}

#[derive(Deserialize, Debug)]
#[serde(rename_all = "kebab-case")]
pub struct ResidentAdditionRequest {
    pub name: String,
    pub gender: i32,
    pub date_of_birth: UnixTime,
    pub moved_in: UnixTime,
    pub moved_out: Option<UnixTime>,
    pub spouse_of: Option<ResidentId>,
    pub child_of: Option<ResidentId>,
    pub apartment: ApartmentId,
}

#[derive(Serialize, Debug)]
#[serde(rename_all = "kebab-case")]
pub struct ResidentInfo {
    pub name: String,
    pub gender: i32,
    pub date_of_birth: UnixTime,
    pub moved_in: UnixTime,
    pub moved_out: Option<UnixTime>,
    pub spouse_of: Option<ResidentId>,
    pub child_of: Option<ResidentId>,
}

pub struct Resident {
    pub id: ResidentId,
    pub apartment_id: ApartmentId,
    pub info: ResidentInfo,
}

#[derive(Serialize, Debug)]
#[serde(rename_all = "kebab-case")]
pub struct ApartmentInfo {
    #[serde(rename = "type")]
    pub type_name: String,
    pub area: f32,
    pub service_fee: i64,
    pub residents: Vec<ResidentId>,
}

/// Mã giới tính được hệ thống công nhận: `0` = nữ, `1` = nam.
pub const DEFINED_GENDERS: [i32; 2] = [0, 1];

/// Kiểm tra xem mã giới tính có được hệ thống công nhận hay không.
#[must_use]
pub fn is_defined_gender(gender: i32) -> bool {
    DEFINED_GENDERS.contains(&gender)
}

#[derive(Deserialize, Default, Debug)]
#[serde(rename_all = "kebab-case")]
pub struct UserListingRequest {
    pub username: Option<String>,
    pub display_name: Option<String>,
    pub role: Option<String>,
}
