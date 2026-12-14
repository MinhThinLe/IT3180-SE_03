#![deny(clippy::pedantic, clippy::complexity, clippy::perf, clippy::nursery)]
#![allow(clippy::cast_possible_truncation)]

use std::convert::Infallible;
use std::fmt::Display;
use std::hash::Hash;
use std::str::FromStr;
use std::sync::Arc;

use bluemoon_credential::{Credential, random_base64_string, salt_and_hash};
use http::StatusCode;

use serde_json::json;
use tokio::sync::RwLock;

use warp::reject::{Reject, Rejection};
use warp::reply::{Reply, Response, html, json, with_header, with_status};

use bluemoon_database::Database;

#[derive(Clone, Hash, PartialEq, Eq)]
pub struct AuthenticationToken(Box<str>);

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum PrivilegeLevel {
    Resident,
    Accountant,
    Admin,
}

#[derive(Clone, Default)]
pub struct AuthenticatedUsers(Arc<RwLock<Vec<Session>>>);

pub struct Session {
    username: Box<str>,
    token: AuthenticationToken,
    privilege: PrivilegeLevel,
}

#[derive(Debug)]
pub enum AuthenticationError {
    NoSessionToken,
    UnderAuthenticated,
}

impl Reject for AuthenticationError {}

impl FromStr for PrivilegeLevel {
    type Err = ();
    fn from_str(s: &str) -> Result<Self, Self::Err> {
        Ok(match s.to_lowercase().as_str() {
            "resident" => Self::Resident,
            "accountant" => Self::Accountant,
            "admin" => Self::Admin,
            _other => return Err(()),
        })
    }
}

impl Display for PrivilegeLevel {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        formatter.write_str(match self {
            Self::Resident => "resident",
            Self::Accountant => "accountant",
            Self::Admin => "admin",
        })
    }
}

impl AuthenticatedUsers {
    #[must_use]
    pub fn new() -> Self {
        Self(Arc::new(RwLock::new(Vec::new())))
    }

    /// Get the privilege level of an `AuthenticationToken`
    ///
    /// # Errors
    ///
    /// Will return an `AuthenticationError::NoSessionToken` if the supplied token isn't found in
    /// the server's token list
    ///
    /// **Note**: This type of behavior is better represented by an `Option` as there's only one
    /// obvious way this could fail but making it returns a `Result` instead makes using the `?`
    /// operator way more convenient
    pub async fn authenticated_as(
        &self,
        token: &AuthenticationToken,
    ) -> Result<PrivilegeLevel, AuthenticationError> {
        self.0
            .read()
            .await
            .iter()
            .find(|item| item.token == *token)
            .map(|sess| sess.privilege)
            .ok_or(AuthenticationError::NoSessionToken)
    }

    /// Get the username associated with an `AuthenticationToken`
    ///
    /// # Errors
    ///
    /// Will return an `AuthenticationError::NoSessionToken` if the supplied username isn't found in
    /// the server's token list
    ///
    /// **Note**: This type of behavior is better represented by an `Option` as there's only one
    /// obvious way this could fail but making it returns a `Result` instead makes using the `?`
    /// operator way more convenient
    pub async fn get_username_of(
        &self,
        token: &AuthenticationToken,
    ) -> Result<Box<str>, AuthenticationError> {
        self.0
            .read()
            .await
            .iter()
            .find(|item| item.token == *token)
            .map(|sess| sess.username.clone())
            .ok_or(AuthenticationError::NoSessionToken)
    }

    pub async fn get_token_of(&self, username: &str) -> Option<AuthenticationToken> {
        self.0
            .read()
            .await
            .iter()
            .find(|item| item.username.as_ref() == username)
            .map(|sess| sess.token.clone())
    }

    async fn revoke_token(&self, token: &AuthenticationToken) -> Result<(), ()> {
        let Some(index) = self
            .0
            .read()
            .await
            .iter()
            .position(|item| &item.token == token)
        else {
            return Err(());
        };

        self.0.write().await.swap_remove(index);
        Ok(())
    }

    async fn insert(&self, user: String, role: PrivilegeLevel) -> AuthenticationToken {
        if let Some(old_token) = self.get_token_of(&user).await {
            return old_token;
        }

        let token = AuthenticationToken::generate();
        self.0.write().await.push(Session {
            username: user.into(),
            token: token.clone(),
            privilege: role,
        });

        token
    }
}

impl AuthenticationToken {
    #[must_use]
    pub fn new(token: String) -> Self {
        Self(token.into())
    }

    fn generate() -> Self {
        const TOKEN_LENGTH: usize = 64;
        Self::new(random_base64_string(TOKEN_LENGTH))
    }
}

impl AuthenticatedUsers {
    /// Processes authentication, hands the client a `Session-Token` cookie if the supplied
    /// credentials is valid. Rejects the authentication request otherwise.
    ///
    /// # Errors
    ///
    /// Infallible
    ///
    /// # Panics
    ///
    /// Will panic if the database contains garbage data
    pub async fn process_authentication_handle(
        self,
        request: String,
        database: Database,
    ) -> Result<impl Reply, Infallible> {
        let Ok(credential) = request.parse::<Credential>() else {
            return Ok(invalid_credentials());
        };

        let Ok(user) = database.get_user(credential.username()).await else {
            return Ok(invalid_credentials());
        };

        let hashed_password = salt_and_hash(&user.salt, credential.password());
        if hashed_password != user.hashed_password {
            return Ok(invalid_credentials());
        }

        let Ok(role) = PrivilegeLevel::from_str(&user.role) else {
            panic!("Unknown role {}", user.role);
        };

        let token = self.insert(user.username, role).await;

        Ok(valid_credentials(&token))
    }

    /// Returns the privilege level and username of the session identified by `token`.
    ///
    /// # Errors
    ///
    /// Will return `NoSessionToken` when the token is unknown or has been revoked.
    pub async fn current_role_handle(
        self,
        token: AuthenticationToken,
    ) -> Result<impl Reply, Rejection> {
        let role = self.authenticated_as(&token).await?;
        let username = self.get_username_of(&token).await?;

        Ok(with_status(
            json(&json!({"role": &role.to_string(), "username": &username})),
            StatusCode::OK,
        ))
    }

    /// Processes logouts, removes the coressponding `AuthenticationToken` from the server's memory
    ///
    /// # Errors
    ///
    /// Will return an error in case a non-existant token was supplied
    pub async fn logout_handle(self, token: AuthenticationToken) -> Result<impl Reply, Rejection> {
        if self.revoke_token(&token).await.is_err() {
            Err(AuthenticationError::NoSessionToken)?;
        }
        let reply = with_status("Logout successful", StatusCode::OK);

        Ok(with_header(
            reply,
            "Set-Cookie",
            "Session-Token=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax",
        ))
    }
}

fn valid_credentials(token: &AuthenticationToken) -> Response {
    let reply_content = html("Authenticated");
    let reply = with_status(reply_content, StatusCode::OK);
    let reply = with_header(reply, "Set-Cookie", format!("Session-Token={}", token.0));

    reply.into_response()
}

fn invalid_credentials() -> Response {
    let reply_content = html("INVALID CREDENTIALS");
    let reply = with_status(reply_content, StatusCode::FORBIDDEN);

    reply.into_response()
}
