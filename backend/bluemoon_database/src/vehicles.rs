use rusqlite::{Connection, params};
use serde::Deserialize;

use crate::{ApartmentId, Database, Result};

pub type VehicleTypeId = u32;
pub type VehicleId = u32;

#[derive(Deserialize)]
#[serde(rename_all = "kebab-case")]
pub struct Vehicle {
    #[serde(skip_deserializing)]
    pub requested_by: Box<str>,
    pub apartment: Option<ApartmentId>,
    #[serde(skip_deserializing)]
    #[allow(
        dead_code,
        reason = "For use when implementing `/api/vehicle/requests`"
    )]
    id: VehicleId,
    #[serde(rename = "type")]
    type_name: Box<str>,
    license_plate: Option<Box<str>>,
    brand: Option<Box<str>>,
    manufactured_year: Option<i32>,
    #[serde(skip_deserializing)]
    #[allow(
        dead_code,
        reason = "For use when implementing `/api/vehicles/{apartment-id}`"
    )]
    parking_fee: i64,
}

impl Database {
    /// Makes a vehicle addition request, will be approved automatically if the user is authorized
    /// as an admin.
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail (mostly due to constraints
    /// violation)
    pub async fn request_vehicle_addition(&self, request: Vehicle) -> Result<()> {
        const QUERY: &str = "
            insert into Vehicles
            (license_plate, brand, manufactured_year, apartment_id, requested_by,  type_id, approved) values
            (?            , ?    , ?                , ?           , ?           , ?      , ?       );
            ";

        let requested_user = self.get_user(&request.requested_by).await?;
        let requested_by = requested_user.id;
        let approved = matches!(requested_user.role.as_str(), "admin");

        let database = self.connection.lock().await;
        let type_id = get_vehicle_type_id(&database, &request.type_name)?;

        dbg!(database.execute(
            QUERY,
            params![
                request.license_plate,
                request.brand,
                request.manufactured_year,
                request.apartment,
                requested_by,
                type_id,
                approved,
            ],
        ))?;

        Ok(())
    }
}

fn get_vehicle_type_id(database: &Connection, type_name: &str) -> Result<VehicleTypeId> {
    const QUERY: &str = "select id from VehicleTypes where name = ?";

    Ok(database.query_one(QUERY, [type_name], |row| row.get(0))?)
}
