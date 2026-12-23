use warp::filters::method;
use warp::reject::Rejection;
use warp::reply::{Reply, json};
use warp::{Filter, path};

use serde_json::json;

use bluemoon_authentication::{AuthenticationError, AuthenticationToken, PrivilegeLevel};
use bluemoon_database::{ApartmentId, Vehicle, VehicleAdditionRequest, VehicleApprovalRequest};

use crate::server::{API_ROOT_URL, Server, auth_token, handle_rejection};

impl Server {
    pub fn vehicle_handles(
        self,
    ) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.clone()
            .vehicle_addition()
            .or(self.clone().approve_vehicle())
            .or(self.clone().get_vehicles())
            .or(self.list_vehicle_requests())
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
            .and(self.inject())
            .and(auth_token())
            .and(warp::body::json::<VehicleApprovalRequest>())
            .and_then(Self::approve_vehicle_handle)
            .recover(handle_rejection)
    }

    fn get_vehicles(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(path(API_ROOT_URL))
            .and(self.inject())
            .and(auth_token())
            .and(path!("vehicles" / ApartmentId))
            .and_then(Self::get_vehicles_handle)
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
        auth_token: AuthenticationToken,
        mut request: VehicleApprovalRequest,
    ) -> Result<impl Reply, Rejection> {
        let privilege = self.users.authenticated_as(&auth_token).await?;
        if privilege != PrivilegeLevel::Admin {
            Err(AuthenticationError::UnderAuthenticated)?;
        }
        request.requested_user = self.users.get_username_of(&auth_token).await?;

        self.database.approve_vehicle(request).await?;

        Ok("Approve OK")
    }

    async fn get_vehicles_handle(
        self,
        auth_token: AuthenticationToken,
        apartment: ApartmentId,
    ) -> Result<impl Reply, Rejection> {
        let apartment = match self.users.authenticated_as(&auth_token).await? {
            PrivilegeLevel::Resident => {
                let username = self.users.get_username_of(&auth_token).await?;
                self.database.get_apartment_id_of(username).await?
            }
            PrivilegeLevel::Admin => apartment,
            _other @ PrivilegeLevel::Accountant => {
                return Err(AuthenticationError::UnderAuthenticated.into());
            }
        };

        let vehicles = self.database.get_vehicles_of(apartment).await?;

        Ok(json(&json!({ "vehicles": vehicles })))
    }
}
