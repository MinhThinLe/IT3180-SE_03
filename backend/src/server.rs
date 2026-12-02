use std::convert::Infallible;
use std::future::ready;

use http::StatusCode;

use log::{error, warn};
use warp::filters::cookie::cookie;
use warp::filters::header::header;
use warp::reject::Rejection;
use warp::reply::{Html, Reply, WithStatus, html, with_header, with_status};
use warp::{Filter, path};

use bluemoon_authentication::{
    AuthenticatedUsers, AuthenticationError, AuthenticationToken, PrivilegeLevel,
};
use bluemoon_database::{Database, DatabaseError};

use crate::config::ServerConfig;

pub const API_ROOT_URL: &str = "api";

#[derive(Clone)]
pub struct Server {
    config: ServerConfig,
    pub database: Database,
    pub users: AuthenticatedUsers,
}

impl Server {
    pub fn new(config: ServerConfig, database: Database) -> Self {
        Self {
            config,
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
            .or(self.clone().process_authentication())
            .or(self.request_authentication())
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
        self.identity().map(|(privilege, _)| privilege)
    }

    /// Extracts both the privilege level and the username of the current session.
    pub fn identity(
        self,
    ) -> impl Filter<Extract = ((PrivilegeLevel, Box<str>),), Error = Rejection> + Clone {
        self.inject()
            .and(auth_token())
            .and_then(Self::extract_identity)
    }

    /// Prefixes a route with the API root and injects the server.
    pub fn api(self) -> impl Filter<Extract = (Self,), Error = Rejection> + Clone {
        path(API_ROOT_URL).and(self.inject())
    }

    /// Like [`Self::api`], but also extracts the caller's privilege level.
    pub fn privileged_api(
        self,
    ) -> impl Filter<Extract = (Self, PrivilegeLevel), Error = Rejection> + Clone {
        let privilege = self.clone().privilege();
        self.api().and(privilege)
    }

    /// Like [`Self::api`], but also extracts the caller's identity.
    pub fn identity_api(
        self,
    ) -> impl Filter<Extract = (Self, (PrivilegeLevel, Box<str>)), Error = Rejection> + Clone {
        let identity = self.clone().identity();
        self.api().and(identity)
    }

    pub fn inject(self) -> impl Filter<Extract = (Self,), Error = Infallible> + Clone {
        warp::any().map(move || self.clone())
    }

    async fn extract_identity(
        self,
        token: AuthenticationToken,
    ) -> Result<(PrivilegeLevel, Box<str>), Rejection> {
        self.users
            .identity_of(&token)
            .await
            .ok_or_else(|| Rejection::from(AuthenticationError::NoSessionToken))
    }
}

/// Rejects the request unless `privilege` is one of the `allowed` levels.
///
/// # Errors
///
/// Returns [`AuthenticationError::UnderAuthenticated`] when access is denied.
pub fn require(privilege: PrivilegeLevel, allowed: &[PrivilegeLevel]) -> Result<(), Rejection> {
    if allowed.contains(&privilege) {
        Ok(())
    } else {
        Err(AuthenticationError::UnderAuthenticated.into())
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
        DatabaseError::NotFound => (StatusCode::NOT_FOUND, "Not found"),
        DatabaseError::NoRowsAltered => (StatusCode::NOT_FOUND, "No rows changed"),
        DatabaseError::ConstraintViolation => (StatusCode::BAD_REQUEST, "Invalid input supplied"),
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
