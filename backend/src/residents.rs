use http::StatusCode;

use warp::filters::method;
use warp::reject::Rejection;
use warp::reply::{Reply, json, with_status};
use warp::{Filter, path};

use bluemoon_authentication::{
    AuthenticationError::UnderAuthenticated,
    PrivilegeLevel::{self, Admin, Resident},
};
use bluemoon_database::{ResidentAdditionRequest, ResidentId, is_defined_gender};

use crate::server::{Server, handle_rejection, require};

impl Server {
    pub fn resident_handles(
        self,
    ) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.clone().new_resident().or(self.get_resident_info())
    }

    fn new_resident(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(self.privileged_api())
            .and(path!("resident" / "new"))
            .and(warp::body::json::<ResidentAdditionRequest>())
            .and_then(Self::new_resident_handle)
            .recover(handle_rejection)
    }

    fn get_resident_info(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(self.identity_api())
            .and(path!("resident" / i32 / "info"))
            .and_then(Self::get_resident_info_handle)
            .recover(handle_rejection)
    }

    async fn new_resident_handle(
        self,
        privilege: PrivilegeLevel,
        request: ResidentAdditionRequest,
    ) -> Result<impl Reply, Rejection> {
        require(privilege, &[Admin])?;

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
        require(privilege, &[Admin, Resident])?;

        let own_profile = if privilege == Resident {
            Some(
                self.database
                    .get_resident_of_user(&username)
                    .await
                    .ok_or(UnderAuthenticated)?,
            )
        } else {
            None
        };

        let resident = self.database.get_resident_info(resident_id).await?;

        if let Some((own_id, apartment_id)) = own_profile
            && own_id != resident_id
            && resident.apartment_id != apartment_id
        {
            return Err(UnderAuthenticated.into());
        }

        Ok(with_status(json(&resident.info), StatusCode::OK))
    }
}
