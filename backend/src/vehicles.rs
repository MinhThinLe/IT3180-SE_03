use warp::filters::method;
use warp::reject::Rejection;
use warp::reply::Reply;
use warp::{Filter, path};

use bluemoon_authentication::{AuthenticationError, AuthenticationToken, PrivilegeLevel};
use bluemoon_database::VehicleAdditionRequest;

use crate::server::{API_ROOT_URL, Server, auth_token, handle_rejection};

impl Server {
    pub fn vehicle_handles(
        self,
    ) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.vehicle_addition()
    }

    fn vehicle_addition(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(path(API_ROOT_URL))
            .and(path!("vehicle" / "request" / "new"))
            .and(self.inject())
            .and(auth_token())
            .and(warp::body::json::<VehicleAdditionRequest>())
            .and_then(Self::vehicle_addition_handle)
            .recover(handle_rejection)
    }

    async fn vehicle_addition_handle(
        self,
        auth_token: AuthenticationToken,
        mut request: VehicleAdditionRequest,
    ) -> Result<impl Reply, Rejection> {
        let privilege = self.users.authenticated_as(&auth_token).await?;
        if privilege != PrivilegeLevel::Admin && privilege != PrivilegeLevel::Resident {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        let username = self.users.get_username_of(&auth_token).await?;
        let requester_id = self.database.get_user(&username).await?.id;

        request.requested_by = requester_id;

        self.database.request_vehicle_addition(request).await?;

        Ok("Vehicle addition OK")
    }
}
