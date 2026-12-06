use rusqlite::{Connection, params};
use serde::{Deserialize, Serialize};

use crate::{ApartmentId, Database, DatabaseError, Result};

pub type VehicleTypeId = u32;
pub type VehicleId = u32;

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "kebab-case")]
pub struct Vehicle {
    #[serde(skip_deserializing)]
    pub requested_by: Box<str>,
    pub apartment: Option<ApartmentId>,
    #[serde(skip_deserializing)]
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
    parking_fee: Option<i64>,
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

        database.execute(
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
        )?;

        Ok(())
    }

    /// Lists every vehicle addition requests. Under the hood, this just lists every Vehicle record
    /// that has its `approved` field set to false
    ///
    /// # Errors
    ///
    /// Will return a `DatabaseError` if any of the underlying SQLite calls fail, though I'm not
    /// sure this could fail in normal working conditions
    pub async fn list_vehicle_requests(&self) -> Result<Vec<Vehicle>> {
        const QUERY: &str = "
            select
                Vehicles.id,
                Users.display_name as requested_by,
                VehicleTypes.name as type,
                brand,
                license_plate,
                manufactured_year,
                apartment_id
            from Vehicles
            join Users on Users.id = Vehicles.requested_by
            join VehicleTypes on type_id = VehicleTypes.id
            where approved = false;
        ";

        self.connection
            .lock()
            .await
            .prepare(QUERY)?
            .query_map((), |row| {
                Ok(Vehicle {
                    id: row.get(0)?,
                    requested_by: row.get(1)?,
                    type_name: row.get(2)?,
                    brand: row.get(3)?,
                    license_plate: row.get(4)?,
                    manufactured_year: row.get(5)?,
                    apartment: row.get(6)?,
                    parking_fee: None,
                })
            })?
            .map(|item| item.map_err(DatabaseError::from))
            .collect::<Result<Vec<Vehicle>>>()
    }
}

fn get_vehicle_type_id(database: &Connection, type_name: &str) -> Result<VehicleTypeId> {
    const QUERY: &str = "select id from VehicleTypes where name = ?";

    Ok(database.query_one(QUERY, [type_name], |row| row.get(0))?)
}
