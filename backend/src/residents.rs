use http::StatusCode;

use warp::filters::method;
use warp::reject::Rejection;
use warp::reply::{Reply, json, with_status};
use warp::{Filter, path};

use bluemoon_authentication::{AuthenticationError, PrivilegeLevel};
use bluemoon_database::{ResidentAdditionRequest, ResidentId, is_defined_gender};

use crate::server::{API_ROOT_URL, Server, handle_rejection};

impl Server {
    pub fn resident_handles(
        self,
    ) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.clone().new_resident().or(self.get_resident_info())
    }

    fn new_resident(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(path(API_ROOT_URL))
            .and(path!("resident" / "new"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and(warp::body::json::<ResidentAdditionRequest>())
            .and_then(Self::new_resident_handle)
            .recover(handle_rejection)
    }

    fn get_resident_info(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(path(API_ROOT_URL))
            .and(self.clone().inject())
            .and(self.identity())
            .and(path!("resident" / i32 / "info"))
            .and_then(Self::get_resident_info_handle)
            .recover(handle_rejection)
    }

    async fn new_resident_handle(
        self,
        privilege: PrivilegeLevel,
        request: ResidentAdditionRequest,
    ) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Admin {
            Err(AuthenticationError::UnderAuthenticated)?;
        }
        if !is_defined_gender(request.gender) {
            return Ok(with_status("Undefined gender", StatusCode::BAD_REQUEST));
        }

        self.database.add_resident(request).await?;

        Ok(with_status("Created", StatusCode::CREATED))
    }

    async fn get_resident_info_handle(
        self,
        (privilege, username): (PrivilegeLevel, Box<str>),
        resident_id: ResidentId,
    ) -> Result<impl Reply, Rejection> {
        let own_profile = match privilege {
            PrivilegeLevel::Admin => None,
            PrivilegeLevel::Resident => {
                let Some(profile) = self.database.get_resident_of_user(&username).await else {
                    return Err(AuthenticationError::UnderAuthenticated.into());
                };
                Some(profile)
            }
            PrivilegeLevel::Accountant => {
                return Err(AuthenticationError::UnderAuthenticated.into());
            }
        };

        let resident = self.database.get_resident_info(resident_id).await?;

        if let Some((own_id, apartment_id)) = own_profile
            && own_id != resident_id
            && resident.apartment_id != apartment_id
        {
            return Err(AuthenticationError::UnderAuthenticated.into());
        }

        Ok(with_status(json(&resident.info), StatusCode::OK))
    }
}
