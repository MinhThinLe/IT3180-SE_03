use http::StatusCode;

use warp::Filter;
use warp::filters::method;
use warp::path;
use warp::reject::Rejection;
use warp::reply::{Reply, with_status};

use bluemoon_authentication::{AuthenticationError, AuthenticationToken, PrivilegeLevel};
use bluemoon_database::{
    DatabaseError, FeeAdditionRequest, FeeDeletionRequest, FeeModificationRequest,
};

use crate::server::{API_ROOT_URL, Server, auth_token, handle_rejection};

impl Server {
    pub fn fee_handles(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.clone()
            .new_fee()
            .or(self.clone().delete_fee())
            .or(self.clone().edit_fee())
            .or(self.fee_status())
    }

    fn fee_status(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(path(API_ROOT_URL))
            .and(path!("fee" / "status"))
            .and(self.inject())
            .and(auth_token())
            .and_then(Self::fee_status_handle)
            .recover(handle_rejection)
    }

    async fn fee_status_handle(self, token: AuthenticationToken) -> Result<impl Reply, Rejection> {
        let apartment = match self.users.authenticated_as(&token).await? {
            PrivilegeLevel::Resident => {
                let username = self.users.get_username_of(&token).await?;
                Some(self.database.get_apartment_id_of(username).await?)
            }
            PrivilegeLevel::Admin | PrivilegeLevel::Accountant => None,
        };
        let fees = self.database.get_fee_status(apartment).await?;
        Ok(warp::reply::json(&serde_json::json!({ "fees": fees })))
    }

    fn new_fee(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(path(API_ROOT_URL))
            .and(path!("fee" / "new"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and(warp::body::json::<FeeAdditionRequest>())
            .and_then(Self::new_fee_handle)
            .recover(handle_rejection)
    }

    fn delete_fee(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::delete()
            .and(path(API_ROOT_URL))
            .and(path!("fee" / "delete"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and(warp::body::json::<FeeDeletionRequest>())
            .and_then(Self::delete_fee_handle)
            .recover(handle_rejection)
    }

    fn edit_fee(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(path(API_ROOT_URL))
            .and(path!("fee" / "edit"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and(warp::body::json::<FeeModificationRequest>())
            .and_then(Self::edit_fee_handle)
            .recover(handle_rejection)
    }

    async fn new_fee_handle(
        self,
        privilege: PrivilegeLevel,
        request: FeeAdditionRequest,
    ) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Admin {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        Ok(match self.database.add_fee(request).await {
            Ok(()) => with_status("Success", StatusCode::OK),
            Err(DatabaseError::NoRowsAltered) => {
                with_status("Invalid apartment id list supplied", StatusCode::NOT_FOUND)
            }
            Err(DatabaseError::ConstraintViolation) => {
                with_status("Invalid request body", StatusCode::BAD_REQUEST)
            }
            Err(other) => Err(other)?,
        })
    }

    async fn delete_fee_handle(
        self,
        privilege: PrivilegeLevel,
        request: FeeDeletionRequest,
    ) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Admin {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        Ok(self
            .database
            .delete_fees(request)
            .await
            .map(|()| with_status("Delete OK", StatusCode::OK))?)
    }

    async fn edit_fee_handle(
        self,
        privilege: PrivilegeLevel,
        request: FeeModificationRequest,
    ) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Accountant {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        self.database.modify_fee(request).await?;
        Ok(with_status("Modify OK", StatusCode::OK))
    }
}
