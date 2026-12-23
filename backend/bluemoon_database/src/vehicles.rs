use rusqlite::{Connection, params};
use serde::{Deserialize, Serialize};

use crate::{ApartmentId, Database, DatabaseError, Result};

pub type VehicleTypeId = u32;
pub type VehicleId = u32;

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "kebab-case")]
pub struct VehicleAdditionRequest {
    pub requested_by: Box<str>,
    #[serde(flatten)]
    pub vehicle: Vehicle,
}

#[derive(Deserialize)]
pub struct VehicleApprovalRequest {
    id: VehicleId,
    approve: bool,
    #[serde(skip_deserializing)]
    pub requested_user: Box<str>,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub struct Vehicle {
    #[serde(skip_deserializing)]
    pub id: VehicleId,
    apartment: ApartmentId,
    #[serde(rename = "type")]
    type_name: Box<str>,
    license_plate: Option<Box<str>>,
    brand: Option<Box<str>>,
    manufactured_year: Option<u32>,
}

impl Database {
    /// Makes a vehicle addition request, will be approved automatically if the user is authorized
    /// as an admin.
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail (mostly due to constraints
    /// violation)
    pub async fn request_vehicle_addition(&self, request: VehicleAdditionRequest) -> Result<()> {
        const QUERY: &str = "
            insert into Vehicles
            (license_plate, brand, manufactured_year, apartment_id, requested_by,  type_id, approved) values
            (?            , ?    , ?                , ?           , ?           , ?      , ?       );
            ";

        let requested_user = self.get_user(&request.requested_by).await?;
        let requested_by = requested_user.id;
        let (apartment_id, approved) = match requested_user.role.as_str() {
            "admin" => (request.vehicle.apartment, true),
            _ => (self.get_apartment_id_of(request.requested_by).await?, false),
        };

        let database = self.connection.lock().await;
        let type_id = get_vehicle_type_id(&database, &request.vehicle.type_name)?;

        database.execute(
            QUERY,
            params![
                request.vehicle.license_plate,
                request.vehicle.brand,
                request.vehicle.manufactured_year,
                apartment_id,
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
    pub async fn list_vehicle_requests(&self) -> Result<Vec<VehicleAdditionRequest>> {
        const QUERY: &str = "
            select
                Users.display_name as requested_by,
                Vehicles.id,
                apartment_id,
                brand,
                license_plate,
                manufactured_year,
                VehicleTypes.name as type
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
                Ok(VehicleAdditionRequest {
                    requested_by: row.get(0)?,
                    vehicle: Vehicle {
                        id: row.get(1)?,
                        apartment: row.get(2)?,
                        brand: row.get(3)?,
                        license_plate: row.get(4)?,
                        manufactured_year: row.get(5)?,
                        type_name: row.get(6)?,
                    },
                })
            })?
            .map(|item| item.map_err(DatabaseError::from))
            .collect::<Result<Vec<VehicleAdditionRequest>>>()
    }

    /// "Approves" a vehicle addition request, if `VehicleApprovalRequest.approve` is set to true,
    /// the coressponding vehicle's approval status will be set to true. Otherwise, it will be
    /// deleted from the database, this kinda doubles as a deletion method for vehicles.
    ///
    /// # Errors
    ///
    /// Will return a `DatabaseError` if any of the underlying SQLite calls fail. Mostly if the
    /// associsated id isn't found in the database.
    pub async fn approve_vehicle(&self, request: VehicleApprovalRequest) -> Result<()> {
        const APPROVE_QUERY: &str = "
            update Vehicles
            set
                approved = true,
                requested_by = ?
            where id = ?;";
        const DELETE_QUERY: &str = "delete from Vehicles where id = ?;";

        let rows_changed = if request.approve {
            let user_id = self.get_user(&request.requested_user).await?.id;
            self.connection
                .lock()
                .await
                .execute(APPROVE_QUERY, [user_id, request.id])?
        } else {
            self.connection
                .lock()
                .await
                .execute(DELETE_QUERY, [request.id])?
        };

        (rows_changed != 0).ok_or(DatabaseError::NoRowsAltered)?;

        Ok(())
    }

    /// Get every approved vehicles of an apartment
    ///
    /// # Errors
    ///
    /// Will return a `DatabaseError` if any of the underlying SQLite calls fail though I'm
    /// not sure how this could fail.
    pub async fn get_vehicles_of(&self, apartment: ApartmentId) -> Result<Vec<Vehicle>> {
        const QUERY: &str = "
            select
                Vehicles.id,
                VehicleTypes.name,
                license_plate,
                brand,
                manufactured_year
            from Vehicles
            join VehicleTypes on Vehicles.type_id = VehicleTypes.id
            where approved = true and apartment_id = ?;
        ";

        self.connection
            .lock()
            .await
            .prepare(QUERY)?
            .query_map([apartment], |row| {
                Ok(Vehicle {
                    id: row.get(0)?,
                    type_name: row.get(1)?,
                    license_plate: row.get(2)?,
                    brand: row.get(3)?,
                    manufactured_year: row.get(4)?,

                    apartment,
                })
            })?
            .map(|item| item.map_err(DatabaseError::from))
            .collect()
    }
}

fn get_vehicle_type_id(database: &Connection, type_name: &str) -> Result<VehicleTypeId> {
    const QUERY: &str = "select id from VehicleTypes where name = ?";

    Ok(database.query_one(QUERY, [type_name], |row| row.get(0))?)
}
