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
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub struct Vehicle {
    #[serde(skip_deserializing)]
    pub id: VehicleId,
    apartment: Option<ApartmentId>,
    #[serde(rename = "type")]
    type_name: Box<str>,
    license_plate: Option<Box<str>>,
    brand: Option<Box<str>>,
    manufactured_year: Option<u32>,
}

#[derive(Serialize)]
#[serde(rename_all = "kebab-case")]
pub struct ApprovedVehicle {
    id: VehicleId,
    #[serde(rename = "type")]
    type_name: Box<str>,
    license_plate: Option<Box<str>>,
    brand: Option<Box<str>>,
    manufactured_year: Option<u32>,
    parking_fee: i64,
}

impl Database {
    /// Lists approved vehicles belonging to an existing apartment.
    ///
    /// # Errors
    ///
    /// Returns `NotFound` for an unknown apartment or an error from SQLite.
    pub async fn list_vehicles(&self, apartment_id: ApartmentId) -> Result<Vec<ApprovedVehicle>> {
        const QUERY: &str = "
            select Vehicles.id, VehicleTypes.name, license_plate, brand,
                manufactured_year, parking_fee
            from Vehicles join VehicleTypes on Vehicles.type_id = VehicleTypes.id
            where apartment_id = ? and approved = true
            order by Vehicles.id;
        ";
        let database = self.connection.lock().await;
        database.query_one(
            "select id from Apartments where id = ?",
            [apartment_id],
            |_| Ok(()),
        )?;
        database
            .prepare(QUERY)?
            .query_map([apartment_id], |row| {
                Ok(ApprovedVehicle {
                    id: row.get(0)?,
                    type_name: row.get(1)?,
                    license_plate: row.get(2)?,
                    brand: row.get(3)?,
                    manufactured_year: row.get(4)?,
                    parking_fee: row.get(5)?,
                })
            })?
            .map(|item| item.map_err(DatabaseError::from))
            .collect()
    }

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
        let approved = matches!(requested_user.role.as_str(), "admin");

        let apartment_id = if approved {
            request
                .vehicle
                .apartment
                .ok_or(DatabaseError::ConstraintViolation)?
        } else {
            self.get_apartment_id_of(request.requested_by).await?
        };
        let database = self.connection.lock().await;
        database.query_one(
            "select id from Apartments where id = ?",
            [apartment_id],
            |_| Ok(()),
        )?;
        let type_id =
            get_vehicle_type_id(&database, &request.vehicle.type_name).map_err(|error| {
                if matches!(error, DatabaseError::NotFound) {
                    DatabaseError::ConstraintViolation
                } else {
                    error
                }
            })?;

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
    pub async fn approve_vehicle(&self, vehicle: VehicleApprovalRequest) -> Result<()> {
        const APPROVE_QUERY: &str = "update Vehicles set approved = true where id = ?;";
        const DELETE_QUERY: &str = " delete from Vehicles                where id = ?;";

        let query = if vehicle.approve {
            APPROVE_QUERY
        } else {
            DELETE_QUERY
        };

        let rows_changed = self.connection.lock().await.execute(query, [vehicle.id])?;

        (rows_changed != 0).ok_or(DatabaseError::NoRowsAltered)?;

        Ok(())
    }
}

fn get_vehicle_type_id(database: &Connection, type_name: &str) -> Result<VehicleTypeId> {
    const QUERY: &str = "select id from VehicleTypes where name = ?";

    Ok(database.query_one(QUERY, [type_name], |row| row.get(0))?)
}
