use http::StatusCode;

use warp::Filter;
use warp::filters::method;
use warp::path;
use warp::reject::Rejection;
use warp::reply::{Reply, with_status};

use bluemoon_authentication::{AuthenticationError, PrivilegeLevel};
use bluemoon_database::{DatabaseError, FeeAdditionRequest, FeeModificationRequest, FeeTypeId};

use crate::server::{API_ROOT_URL, Server, handle_rejection};

impl Server {
    pub fn fee_handles(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.clone()
            .new_fee()
            .or(self.clone().delete_fee())
            .or(self.edit_fee())
    }

    fn new_fee(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(path(API_ROOT_URL))
            .and(path!("new" / "fee"))
            .and(self.clone().inject())
            .and(self.clone().auth_token())
            .and(warp::body::json::<FeeAdditionRequest>())
            .and_then(Self::new_fee_handle)
            .recover(handle_rejection)
    }

    fn delete_fee(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::delete()
            .and(path(API_ROOT_URL))
            .and(path!("delete" / "fee" / FeeTypeId))
            .and(self.clone().inject())
            .and(self.clone().auth_token())
            .and_then(|fee_type_id, server: Server, privilege_level| {
                server.delete_fee_handle(privilege_level, fee_type_id)
            })
            .recover(handle_rejection)
    }

    fn edit_fee(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(path(API_ROOT_URL))
            .and(path!("edit" / "fee"))
            .and(warp::body::content_length_limit(1024))
            .and(warp::body::json::<FeeModificationRequest>())
            .and(self.clone().inject())
            .and(self.clone().auth_token())
            .and_then(|request, server: Server, privilege_level| {
                server.edit_fee_handle(privilege_level, request)
            })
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
        fee_type_id: FeeTypeId,
    ) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Admin {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        Ok(self
            .database
            .delete_fees(fee_type_id)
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
