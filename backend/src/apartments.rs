use http::StatusCode;

use warp::filters::method;
use warp::reject::Rejection;
use warp::reply::{Reply, json, with_status};
use warp::{Filter, path};

use serde_json::json;

use bluemoon_authentication::{AuthenticationError, PrivilegeLevel};
use bluemoon_database::ApartmentId;

use crate::server::{API_ROOT_URL, Server, handle_rejection};

impl Server {
    pub fn apartment_handles(
        self,
    ) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.clone()
            .get_apartments()
            .or(self.clone().get_apartment_fees())
    }

    fn get_apartments(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(path(API_ROOT_URL))
            .and(path!("apartments" / i32))
            .and(self.clone().inject())
            .and(self.clone().auth_token())
            .and_then(|floor, server: Server, privilege_level| {
                server.get_apartments_handle(privilege_level, floor)
            })
            .recover(handle_rejection)
    }

    fn get_apartment_fees(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(path(API_ROOT_URL))
            .and(self.clone().inject())
            .and(self.clone().auth_token())
            .and(path!("apartment" / i32 / "fee"))
            .and_then(Self::get_apartment_fees_handle)
            .recover(handle_rejection)
    }

    async fn get_apartments_handle(
        self,
        privilege: PrivilegeLevel,
        floor: i32,
    ) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Admin && privilege != PrivilegeLevel::Accountant {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        Ok(self
            .database
            .get_apartments(floor)
            .await
            .map(|content| with_status(json(&json!({ "apartments" : content})), StatusCode::OK))?)
    }

    async fn get_apartment_fees_handle(
        self,
        privilege: PrivilegeLevel,
        apartment_id: ApartmentId,
    ) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Accountant {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        let content = self.database.get_apartment_fees(apartment_id).await?;

        Ok(with_status(
            json(&json!({ "fees": content })),
            StatusCode::OK,
        ))
    }
}
