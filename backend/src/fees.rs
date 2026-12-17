use bytes::BufMut;
use futures_util::TryStreamExt;
use http::StatusCode;

use warp::Filter;
use warp::filters::method;
use warp::filters::multipart::{FormData, Part};
use warp::path;
use warp::reject::{Reject, Rejection};
use warp::reply::{Reply, with_status};

use bluemoon_authentication::{AuthenticationError, PrivilegeLevel};
use bluemoon_database::{
    BulkFeeAdditionRequest, DatabaseError, FeeAdditionRequest, FeeDeletionRequest,
    FeeModificationRequest,
};

use crate::server::{API_ROOT_URL, Server, handle_rejection};

#[derive(Debug)]
enum FormError {
    NameNotFound,
    NoContent,
    NoDueDate,
    InvalidCSV,
}

impl Reject for FormError {}

impl Server {
    pub fn fee_handles(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.clone()
            .new_fee()
            .or(self.clone().delete_fee())
            .or(self.clone().edit_fee())
            .or(self.clone().fee_status())
            .or(self.bulk_fee_addition())
    }

    fn fee_status(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::get()
            .and(path(API_ROOT_URL))
            .and(path!("fee" / "status"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and_then(Self::fee_status_handle)
            .recover(handle_rejection)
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

    fn bulk_fee_addition(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        method::post()
            .and(path(API_ROOT_URL))
            .and(path!("fee" / "bulk"))
            .and(self.clone().inject())
            .and(self.privilege())
            .and(warp::multipart::form())
            .and_then(Self::bulk_fee_addition_handle)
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

    async fn fee_status_handle(self, privilege: PrivilegeLevel) -> Result<impl Reply, Rejection> {
        if privilege != PrivilegeLevel::Admin && privilege != PrivilegeLevel::Accountant {
            Err(AuthenticationError::UnderAuthenticated)?;
        }

        let fees = self.database.get_fee_status().await?;
        Ok(warp::reply::json(&serde_json::json!({ "fees": fees })))
    }

    async fn bulk_fee_addition_handle(
        self,
        privilege: PrivilegeLevel,
        form: FormData,
    ) -> Result<impl Reply, Rejection> {
        struct FeeRequest {
            name: Box<str>,
            data: Box<str>,
            due_date: i64,
        }

        impl FeeRequest {
            async fn try_from_form(form: FormData) -> Result<Self, FormError> {
                let form_values: Vec<(Box<str>, Box<str>)> = form
                    .and_then(|mut field| async move {
                        let key = field.name().into();
                        let mut value = "".into();
                        match field.name() {
                            "name" | "content" | "due-date" => {
                                value = extract_form_data(&mut field).await;
                            }
                            _other => (),
                        }
                        Ok((key, value))
                    })
                    .try_collect()
                    .await
                    .map_err(|_| FormError::InvalidCSV)?;

                let name = form_values
                    .iter()
                    .find_map(|(name, value)| (name.as_ref() == "name").then_some(value))
                    .ok_or(FormError::NameNotFound)?
                    .clone();

                let data = form_values
                    .iter()
                    .find_map(|(name, value)| (name.as_ref() == "content").then_some(value))
                    .ok_or(FormError::NoContent)?
                    .clone();

                let due_date = form_values
                    .iter()
                    .find_map(|(name, value)| {
                        (name.as_ref() == "due-date").then_some(value.parse().ok()?)
                    })
                    .ok_or(FormError::NoDueDate)?;

                Ok(Self {
                    name,
                    data,
                    due_date,
                })
            }
        }

        async fn extract_form_data(part: &mut Part) -> Box<str> {
            let mut buffer = Vec::new();
            while let Some(data) = part.data().await
                && let Ok(form_data) = data
            {
                buffer.put(form_data);
            }
            String::from_utf8_lossy(&buffer).into()
        }

        if privilege != PrivilegeLevel::Admin {
            Err(AuthenticationError::UnderAuthenticated)?;
        }
        let form_data = FeeRequest::try_from_form(form).await?;
        let request = BulkFeeAdditionRequest::new(form_data.name)
            .with_csv_data(&form_data.data)
            .due_on(form_data.due_date);

        self.database.bulk_insert_fees(request).await?;

        Ok("inserted")
    }
}
