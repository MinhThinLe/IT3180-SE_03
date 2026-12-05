use std::convert::Infallible;
use std::future::ready;
use std::sync::Arc;

use http::StatusCode;

use log::{error, warn};
use warp::Filter;
use warp::filters::cookie::cookie;
use warp::filters::header::header;
use warp::filters::{method, path};
use warp::reject::Rejection;
use warp::reply::{Html, Reply, WithStatus, html, with_header, with_status};

use bluemoon_authentication::{
    AuthenticatedUsers, AuthenticationError, AuthenticationToken, PrivilegeLevel,
};
use bluemoon_database::{Database, DatabaseError};

use crate::config::ServerConfig;

pub const API_ROOT_URL: &str = "api";

#[derive(Clone)]
pub struct Server {
    config: Arc<ServerConfig>,
    pub database: Database,
    pub users: AuthenticatedUsers,
}

impl Server {
    pub fn new(config: ServerConfig, database: Database) -> Self {
        Self {
            config: Arc::new(config),
            database,
            users: AuthenticatedUsers::new(),
        }
    }

    pub async fn serve(self) {
        warp::serve(self.clone().end_points())
            .run(self.config.listen_address)
            .await;
    }

    fn end_points(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.clone()
            .fee_handles()
            .or(self.clone().user_handles())
            .or(self.clone().apartment_handles())
            .or(self.clone().resident_handles())
            .or(self.clone().vehicle_handles())
            .or(self.clone().process_authentication())
            .or(self.clone().request_authentication())
            .or(self.frontend_elements())
    }

    fn frontend_elements(self) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        let index = path::end()
            .and(method::get())
            .and(warp::fs::file(self.config.frontend_path.join("index.html")));
        let assets = warp::fs::dir(self.config.frontend_path.clone());

        index.or(assets)
    }

    fn process_authentication(
        self,
    ) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        header::<String>("Authorization")
            .and(self.inject())
            .and_then(|item, server: Self| {
                server
                    .users
                    .process_authentication_handle(item, server.database)
            })
    }

    fn request_authentication(
        self,
    ) -> impl Filter<Extract = (impl Reply,), Error = Rejection> + Clone {
        self.inject().and_then(Self::request_authentication_handle)
    }

    async fn request_authentication_handle(self) -> Result<impl Reply, Rejection> {
        let reply_content = html("SIGN IN");
        let reply = with_status(reply_content, StatusCode::UNAUTHORIZED);
        let reply = with_header(reply, "WWW-Authenticate", "Basic, charset=\"UTF-8\"");

        ready(Ok(reply)).await
    }

    pub fn privilege(self) -> impl Filter<Extract = (PrivilegeLevel,), Error = Rejection> + Clone {
        self.inject()
            .and(auth_token())
            .and_then(Self::extract_token)
    }

    pub fn inject(self) -> impl Filter<Extract = (Self,), Error = Infallible> + Clone {
        warp::any().map(move || self.clone())
    }

    async fn extract_token(self, token: AuthenticationToken) -> Result<PrivilegeLevel, Rejection> {
        self.users
            .authenticated_as(&token)
            .await
            .map_err(Rejection::from)
    }
}

pub fn auth_token() -> impl Filter<Extract = (AuthenticationToken,), Error = Rejection> + Clone {
    cookie("Session-Token").map(AuthenticationToken::new)
}

pub async fn handle_rejection(err: Rejection) -> Result<impl Reply, Rejection> {
    use warp::reject::MethodNotAllowed;

    if err.is_not_found() {
        return Err(err);
    }
    if err.find::<MethodNotAllowed>().is_some() {
        return Err(err);
    }

    if let Some(db_err) = err.find::<DatabaseError>() {
        return Ok(handle_database_error(db_err));
    }

    if let Some(auth_error) = err.find::<AuthenticationError>() {
        return Ok(handle_auth_error(auth_error));
    }

    warn!("Unhandled rejection: {err:#?}");
    Err(err)
}

fn handle_database_error(db_err: &DatabaseError) -> WithStatus<Html<&'static str>> {
    let (code, message) = match db_err {
        DatabaseError::NoRowsAltered => (StatusCode::NOT_FOUND, "No rows changed"),
        DatabaseError::ConstraintViolation => (StatusCode::BAD_REQUEST, "Invalid input supplied"),
        DatabaseError::NotFound => (
            StatusCode::NOT_FOUND,
            "The requested content could not be found",
        ),
        DatabaseError::SQLite(db_err) => {
            error!("Database error: {db_err:?}");
            (StatusCode::INTERNAL_SERVER_ERROR, "Database error")
        }
    };

    with_status(html(message), code)
}

fn handle_auth_error(auth_error: &AuthenticationError) -> WithStatus<Html<&'static str>> {
    let (message, code) = match auth_error {
        AuthenticationError::NoSessionToken => ("Invalid session cookie", StatusCode::UNAUTHORIZED),
        AuthenticationError::UnderAuthenticated => {
            ("Insufficient privilege", StatusCode::FORBIDDEN)
        }
    };

    with_status(html(message), code)
}
