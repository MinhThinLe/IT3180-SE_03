use bluemoon_database::ApartmentId;
use http::StatusCode;

use warp::filters::method;
use warp::reject::Rejection;
use warp::reply::{Reply, json, with_status};
use warp::{Filter, path};

use serde_json::json;

use bluemoon_authentication::{AuthenticationError, AuthenticationToken, PrivilegeLevel};

use crate::server::{API_ROOT_URL, Server, auth_token, handle_rejection};

impl Server {
    pub fn apartment_handles(
        self,
    ) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.clone()
            .get_apartments()
            .or(self.clone().get_apartment_fees())
            .or(self.get_apartment())
    }

    fn get_apartments(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(path(API_ROOT_URL))
            .and(self.clone().inject())
            .and(self.privilege())
            .and(path!("apartments" / i32))
            .and_then(Self::get_apartments_handle)
            .recover(handle_rejection)
    }

    fn get_apartment_fees(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(path(API_ROOT_URL))
            .and(self.inject())
            .and(auth_token())
            .and(path!("apartment" / i32 / "fee"))
            .and_then(Self::get_apartment_fees_handle)
            .recover(handle_rejection)
    }

    fn get_apartment(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(path(API_ROOT_URL))
            .and(self.inject())
            .and(auth_token())
            .and(path!("apartment" / i32 / "info"))
            .and_then(Self::get_apartment_handle)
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
        auth_token: AuthenticationToken,
        apartment_id: ApartmentId,
    ) -> Result<impl Reply, Rejection> {
        let privilege = self.users.authenticated_as(&auth_token).await?;
        let apartment_id = match privilege {
            PrivilegeLevel::Resident => {
                let username = self.users.get_username_of(&auth_token).await?;
                self.database.get_apartment_id_of(username).await?
            }
            _other => apartment_id,
        };

        let content = self.database.get_apartment_fees(apartment_id).await?;

        Ok(with_status(
            json(&json!({ "fees": content })),
            StatusCode::OK,
        ))
    }

    async fn get_apartment_handle(
        self,
        auth_token: AuthenticationToken,
        apartment_id: ApartmentId,
    ) -> Result<impl Reply, Rejection> {
        let privilege = self.users.authenticated_as(&auth_token).await?;
        let username = self.users.get_username_of(&auth_token).await?;

        let apartment_id = match privilege {
            PrivilegeLevel::Resident => self.database.get_apartment_id_of(username).await?,
            PrivilegeLevel::Admin => apartment_id,
            PrivilegeLevel::Accountant => {
                return Err(AuthenticationError::UnderAuthenticated.into());
            }
        };

        let content = self.database.get_apartment(apartment_id).await?;

        Ok(with_status(json(&content), StatusCode::OK))
    }
}
