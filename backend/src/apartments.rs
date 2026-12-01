use http::StatusCode;

use warp::filters::method;
use warp::reject::Rejection;
use warp::reply::{Reply, json, with_status};
use warp::{Filter, path};

use serde_json::json;

use bluemoon_authentication::{
    AuthenticationError::UnderAuthenticated,
    PrivilegeLevel::{self, Accountant, Admin, Resident},
};
use bluemoon_database::ApartmentId;

use crate::server::{Server, handle_rejection, require};

impl Server {
    pub fn apartment_handles(
        self,
    ) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.clone()
            .get_apartments()
            .or(self.clone().get_apartment_fees())
            .or(self.get_apartment_info())
    }

    fn get_apartments(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(self.privileged_api())
            .and(path!("apartments" / i32))
            .and_then(Self::get_apartments_handle)
            .recover(handle_rejection)
    }

    fn get_apartment_fees(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(self.privileged_api())
            .and(path!("apartment" / i32 / "fee"))
            .and_then(Self::get_apartment_fees_handle)
            .recover(handle_rejection)
    }

    fn get_apartment_info(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(self.identity_api())
            .and(path!("apartment" / i32 / "info"))
            .and_then(Self::get_apartment_info_handle)
            .recover(handle_rejection)
    }

    async fn get_apartments_handle(
        self,
        privilege: PrivilegeLevel,
        floor: i32,
    ) -> Result<impl Reply, Rejection> {
        require(privilege, &[Admin, Accountant])?;

        let apartments = self.database.get_apartments(floor).await?;
        Ok(with_status(
            json(&json!({ "apartments": apartments })),
            StatusCode::OK,
        ))
    }

    async fn get_apartment_fees_handle(
        self,
        privilege: PrivilegeLevel,
        apartment_id: ApartmentId,
    ) -> Result<impl Reply, Rejection> {
        require(privilege, &[Accountant])?;

        let fees = self.database.get_apartment_fees(apartment_id).await?;
        Ok(with_status(json(&json!({ "fees": fees })), StatusCode::OK))
    }

    async fn get_apartment_info_handle(
        self,
        (privilege, username): (PrivilegeLevel, Box<str>),
        apartment_id: ApartmentId,
    ) -> Result<impl Reply, Rejection> {
        require(privilege, &[Admin, Resident])?;

        if privilege == Resident {
            let (_, resident_apartment) = self
                .database
                .get_resident_of_user(&username)
                .await
                .ok_or(UnderAuthenticated)?;
            if resident_apartment != apartment_id {
                Err(UnderAuthenticated)?;
            }
        }

        let info = self.database.get_apartment_info(apartment_id).await?;
        Ok(with_status(json(&info), StatusCode::OK))
    }
}
