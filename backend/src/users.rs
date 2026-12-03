use bluemoon_authentication::{AuthenticationError, PrivilegeLevel};
use bluemoon_database::{UserAdditionRequest, UserDeletetionRequest, UserListingRequest};

use http::StatusCode;

use warp::filters::method;
use warp::reject::Rejection;
use warp::reply::{Reply, json, with_status};
use warp::{Filter, path};

use serde_json::json;

use crate::server::{API_ROOT_URL, Server, auth_token, handle_rejection};

impl Server {
    pub fn user_handles(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.clone()
            .create_user()
            .or(self.clone().current_role())
            .or(self.clone().delete_user())
            .or(self.clone().roles())
            .or(self.clone().list_users())
            .or(self.logout())
    }

    fn current_role(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(path(API_ROOT_URL))
            .and(path!("role"))
            .and(self.inject())
            .and(auth_token())
            .and_then(|server: Self, token| server.users.current_role_handle(token))
            .recover(handle_rejection)
    }

    fn roles(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(path(API_ROOT_URL))
            .and(path!("roles"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and_then(Self::get_roles_handle)
    }

    fn logout(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(path(API_ROOT_URL))
            .and(path!("logout"))
            .and(self.inject())
            .and(auth_token())
            .and_then(|server: Self, token| server.users.logout_handle(token))
            .recover(handle_rejection)
    }

    fn create_user(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(path(API_ROOT_URL))
            .and(path!("user" / "new"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and(warp::body::json::<UserAdditionRequest>())
            .and_then(Self::create_user_handle)
            .recover(handle_rejection)
    }

    fn delete_user(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::delete()
            .and(path(API_ROOT_URL))
            .and(path!("user" / "delete"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and(warp::body::json::<UserDeletetionRequest>())
            .and_then(Self::delete_user_handle)
            .recover(handle_rejection)
    }

    fn list_users(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(path(API_ROOT_URL))
            .and(path!("users"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and(warp::body::json::<UserListingRequest>())
            .and_then(Self::list_users_handle)
            .recover(handle_rejection)
    }

    async fn get_roles_handle(self, _privilege: PrivilegeLevel) -> Result<impl Reply, Rejection> {
        let roles = self.database.get_roles().await?;

        Ok(with_status(
            json(&json!({ "roles": roles })),
            StatusCode::OK,
        ))
    }

    async fn create_user_handle(
        self,
        privilege: PrivilegeLevel,
        request: UserAdditionRequest,
    ) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Admin {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        self.database.add_user(request).await?;

        Ok(with_status("Created", StatusCode::CREATED))
    }

    async fn delete_user_handle(
        self,
        privilege: PrivilegeLevel,
        request: UserDeletetionRequest,
    ) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Admin {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        let to_sign_out = self
            .users
            .get_token_of(&request.username)
            .await
            .ok_or(AuthenticationError::NoSessionToken)?;

        self.database.delete_user(request).await?;
        let _err = self.users.logout_handle(to_sign_out).await;

        Ok(with_status("Deleted a user", StatusCode::NO_CONTENT))
    }

    async fn list_users_handle(
        self,
        privilege: PrivilegeLevel,
        request: UserListingRequest,
    ) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Admin {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        let users = self.database.get_users(request).await?;

        Ok(with_status(
            json(&json!({ "users": users })),
            StatusCode::OK,
        ))
    }
}
