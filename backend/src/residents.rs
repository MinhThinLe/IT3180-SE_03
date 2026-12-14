use http::StatusCode;

use warp::Filter;
use warp::filters::method;
use warp::path;
use warp::reject::Rejection;
use warp::reply::{Reply, json, with_status};

use bluemoon_authentication::{AuthenticationError, AuthenticationToken, PrivilegeLevel};
use bluemoon_database::{
    DatabaseError, Resident, ResidentDeletionRequest, ResidentId, ResidentModificationRequest,
};

use crate::server::{API_ROOT_URL, Server, auth_token, handle_rejection};

impl Server {
    pub fn resident_handles(
        self,
    ) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.clone()
            .add_resident()
            .or(self.clone().get_resident())
            .or(self.clone().edit_resident())
            .or(self.delete_resident())
    }

    fn get_resident(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(self.inject())
            .and(auth_token())
            .and(path(API_ROOT_URL))
            .and(path!("resident" / u32 / "info"))
            .and_then(Self::get_resident_handle)
            .recover(handle_rejection)
    }

    fn add_resident(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(path(API_ROOT_URL))
            .and(path!("resident" / "new"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and(warp::body::json::<Resident>())
            .and_then(Self::add_resident_handle)
            .recover(handle_rejection)
    }

    fn edit_resident(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(path(API_ROOT_URL))
            .and(path!("resident" / "edit"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and(warp::body::json::<ResidentModificationRequest>())
            .and_then(Self::edit_resident_handle)
            .recover(handle_rejection)
    }

    fn delete_resident(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::delete()
            .and(path(API_ROOT_URL))
            .and(path!("resident" / "delete"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and(warp::body::json::<ResidentDeletionRequest>())
            .and_then(Self::delete_resident_handle)
            .recover(handle_rejection)
    }

    async fn delete_resident_handle(
        self,
        privilege: PrivilegeLevel,
        request: ResidentDeletionRequest,
    ) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Admin {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        let usernames = match self.database.delete_resident(request).await {
            Ok(usernames) => usernames,
            Err(DatabaseError::ConstraintViolation) => {
                return Ok(with_status(
                    "Resident accounts still have vehicles",
                    StatusCode::CONFLICT,
                ));
            }
            Err(error) => return Err(error.into()),
        };
        for username in usernames {
            if let Some(token) = self.users.get_token_of(&username).await {
                let _err = self.users.clone().logout_handle(token).await;
            }
        }

        Ok(with_status("", StatusCode::NO_CONTENT))
    }

    async fn get_resident_handle(
        self,
        auth_token: AuthenticationToken,
        resident_id: ResidentId,
    ) -> Result<impl Reply, Rejection> {
        let privilege = self.users.authenticated_as(&auth_token).await?;
        if privilege != PrivilegeLevel::Admin && privilege != PrivilegeLevel::Resident {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        let resident = self.database.get_resident(resident_id).await?;
        if privilege == PrivilegeLevel::Admin {
            return Ok(with_status(json(&resident), StatusCode::OK));
        }

        let username = self.users.get_username_of(&auth_token).await?;
        let apartment_id = self.database.get_apartment_id_of(username).await?;

        if resident.apartment != apartment_id {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        Ok(with_status(json(&resident), StatusCode::OK))
    }

    async fn add_resident_handle(
        self,
        privilege: PrivilegeLevel,
        resident: Resident,
    ) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Admin {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        self.database.add_resident(resident).await?;

        Ok(with_status("Add resident OK", StatusCode::OK))
    }

    async fn edit_resident_handle(
        self,
        privilege: PrivilegeLevel,
        request: ResidentModificationRequest,
    ) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Admin {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        self.database.modify_resident(request).await?;

        Ok("Edit OK")
    }
}
