use warp::filters::method;
use warp::reject::Rejection;
use warp::reply::{Reply, json};
use warp::{Filter, path};

use serde_json::json;

use bluemoon_authentication::{AuthenticationError, AuthenticationToken, PrivilegeLevel};
use bluemoon_database::{Vehicle, VehicleAdditionRequest, VehicleApprovalRequest};

use crate::server::{API_ROOT_URL, Server, auth_token, handle_rejection};

impl Server {
    pub fn vehicle_handles(
        self,
    ) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.clone()
            .vehicle_addition()
            .or(self.clone().approve_vehicle())
            .or(self.clone().list_vehicle_requests())
            .or(self.list_vehicles())
    }

    fn list_vehicles(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(path(API_ROOT_URL))
            .and(path!("vehicles" / i32))
            .and(self.inject())
            .and(auth_token())
            .and_then(Self::list_vehicles_handle)
            .recover(handle_rejection)
    }

    async fn list_vehicles_handle(
        apartment_id: i32,
        self_: Self,
        token: AuthenticationToken,
    ) -> Result<impl Reply, Rejection> {
        let apartment_id = match self_.users.authenticated_as(&token).await? {
            PrivilegeLevel::Admin => apartment_id,
            PrivilegeLevel::Resident => {
                let username = self_.users.get_username_of(&token).await?;
                self_.database.get_apartment_id_of(username).await?
            }
            PrivilegeLevel::Accountant => Err(AuthenticationError::UnderAuthenticated)?,
        };
        let vehicles = self_.database.list_vehicles(apartment_id).await?;
        Ok(json(&json!({ "vehicles": vehicles })))
    }

    fn vehicle_addition(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(path(API_ROOT_URL))
            .and(path!("vehicle" / "request" / "new"))
            .and(self.inject())
            .and(auth_token())
            .and(warp::body::json::<Vehicle>())
            .and_then(Self::vehicle_addition_handle)
            .recover(handle_rejection)
    }

    fn list_vehicle_requests(
        self,
    ) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(path(API_ROOT_URL))
            .and(path!("vehicle" / "requests"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and_then(Self::list_vehicle_requests_handle)
            .recover(handle_rejection)
    }

    fn approve_vehicle(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(path(API_ROOT_URL))
            .and(path!("vehicle" / "request" / "approve"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and(warp::body::json::<VehicleApprovalRequest>())
            .and_then(Self::approve_vehicle_handle)
            .recover(handle_rejection)
    }

    async fn vehicle_addition_handle(
        self,
        auth_token: AuthenticationToken,
        vehicle: Vehicle,
    ) -> Result<impl Reply, Rejection> {
        let privilege = self.users.authenticated_as(&auth_token).await?;
        if privilege != PrivilegeLevel::Admin && privilege != PrivilegeLevel::Resident {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        let request = VehicleAdditionRequest {
            requested_by: self.users.get_username_of(&auth_token).await?,
            vehicle,
        };

        self.database.request_vehicle_addition(request).await?;

        Ok("Vehicle addition OK")
    }

    async fn list_vehicle_requests_handle(
        self,
        privilege: PrivilegeLevel,
    ) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Admin {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        let vehicle_requests = self.database.list_vehicle_requests().await?;
        Ok(json(&json!({ "requests": vehicle_requests})))
    }

    async fn approve_vehicle_handle(
        self,
        privilege: PrivilegeLevel,
        request: VehicleApprovalRequest,
    ) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Admin {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        self.database.approve_vehicle(request).await?;

        Ok("Approve OK")
    }
}
