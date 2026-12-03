use http::StatusCode;

use warp::Filter;
use warp::filters::method;
use warp::path;
use warp::reject::Rejection;
use warp::reply::{Reply, with_status};

use bluemoon_authentication::{AuthenticationError, PrivilegeLevel};
use bluemoon_database::Resident;

use crate::server::{API_ROOT_URL, Server, handle_rejection};

impl Server {
    pub fn resident_handles(
        self,
    ) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.add_resident().recover(handle_rejection)
    }

    fn add_resident(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(path(API_ROOT_URL))
            .and(path!("resident" / "new"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and(warp::body::json::<Resident>())
            .and_then(Self::add_resident_handle)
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
}
