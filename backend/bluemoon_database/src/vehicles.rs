use rusqlite::{Connection, params};
use serde::Deserialize;

use crate::{ApartmentId, Database, Result, users::UserId};

pub type VehicleTypeId = u32;

#[derive(Deserialize)]
#[serde(rename_all = "kebab-case")]
pub struct VehicleAdditionRequest {
    apartment: Option<ApartmentId>,
    #[serde(rename = "type")]
    type_name: String,
    license_plate: Option<String>,
    brand: Option<String>,
    manufactured_year: Option<i32>,
    #[serde(skip)]
    pub requested_by: UserId,
}

impl Database {
    pub async fn request_vehicle_addition(&self, request: VehicleAdditionRequest) -> Result<()> {
        const QUERY: &str = "
            insert into Vehicles
            (license_plate, brand, manufactured_year, requested_by, apartment_id, type_id) values
            (?            , ?    , ?                , ?           , ?           , ?      );
            ";

        let database = self.connection.lock().await;
        let type_id = get_vehicle_type_id(&database, &request.type_name)?;

        database.execute(
            QUERY,
            params![
                request.license_plate,
                request.brand,
                request.manufactured_year,
                request.requested_by,
                request.apartment,
                type_id
            ],
        )?;

        Ok(())
    }
}

fn get_vehicle_type_id(database: &Connection, type_name: &str) -> Result<VehicleTypeId> {
    const QUERY: &str = "select id from VehicleTypes where name = ?";

    Ok(database.query_one(QUERY, [type_name], |row| row.get(0))?)
}
