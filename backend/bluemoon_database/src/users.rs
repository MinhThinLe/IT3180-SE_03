use bluemoon_credential::{random_base64_string, salt_and_hash};
use rusqlite::{Connection, params, params_from_iter};
use serde::{Deserialize, Serialize};

use crate::{Database, DatabaseError};

pub type UserId = i32;
pub type RoleId = i32;

#[derive(Serialize)]
#[serde(rename_all = "kebab-case")]
pub struct User {
    pub username: String,
    pub display_name: String,
    pub role: String,
    pub belongs_to: Option<UserId>,
    #[serde(skip)]
    pub hashed_password: String,
    #[serde(skip)]
    pub salt: String,
}

#[derive(Deserialize, Debug)]
#[serde(rename_all = "kebab-case")]
pub struct UserAdditionRequest {
    username: String,
    password: String,
    display_name: String,
    role: String,
    belongs_to: Option<UserId>,
}

#[derive(Deserialize)]
pub struct UserDeletetionRequest {
    pub username: String,
}

#[derive(Deserialize, Default, Debug)]
#[serde(rename_all = "kebab-case")]
pub struct UserListingRequest {
    username: Option<String>,
    display_name: Option<String>,
    role: Option<String>,
}

impl Database {
    /// Fetch a user, given their username from the database
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail
    #[allow(
        clippy::missing_panics_doc,
        reason = "Should only panic with invalid SQL"
    )]
    pub async fn get_user(&self, username: &str) -> Option<User> {
        const QUERY: &str = "
            select
                username,
                display_name,
                Roles.name,
                belongs_to,
                hashed_password,
                salt
            from Users
            join Roles on Roles.id = Users.role_id
            where username = (?);
        ";

        let database = self.connection.lock().await;

        let mut query = database.prepare(QUERY).expect("Invalid SQL");
        query
            .query_one(params![username], |row| {
                Ok(User {
                    username: row.get(0)?,
                    display_name: row.get(1)?,
                    role: row.get(2)?,
                    belongs_to: row.get(3)?,
                    hashed_password: row.get(4)?,
                    salt: row.get(5)?,
                })
            })
            .ok()
    }

    /// Adds a user to the database, the new user's salt will be randomly generated
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite call fails, most notably
    /// `DatabaseError::ConstraintViolation` if any of the constraints fail.
    #[allow(
        clippy::missing_panics_doc,
        reason = "Should only panic with invalid SQL"
    )]
    pub async fn add_user(&self, request: UserAdditionRequest) -> Result<(), DatabaseError> {
        const SALT_LENGTH: usize = 12;
        const QUERY: &str = "
                insert into Users
                (username, display_name, hashed_password, salt, role_id, belongs_to) values
                (?       , ?           , ?              , ?   , ?      , ?         );
            ";

        let salt = random_base64_string(SALT_LENGTH);
        let hashed_password = salt_and_hash(&salt, &request.password);

        let database = self.connection.lock().await;
        let role_id = get_role_id(&database, &request.role).ok_or(DatabaseError::NoRowsAltered)?;

        database.execute(
            QUERY,
            params![
                request.username,
                request.display_name,
                hashed_password,
                salt,
                role_id,
                request.belongs_to
            ],
        )?;

        Ok(())
    }

    /// Adds admin users to the database. Do note that admin users created this way will have their
    /// salt set to an empty string so as to support pre-hashed passwords.
    #[allow(
        clippy::missing_panics_doc,
        reason = "Should only panic with invalid SQL"
    )]
    pub async fn add_admin_users(&self, users: &[User]) {
        // This is technically a duplicate of the method `Database::add_user` but the
        // former method generates its own salt to hash the password with whereas this
        // function takes an already hashed password. Changing the requirement to use
        // unhashed password would require storing the default password in plain-text,
        // which is definitely less desireable than having a separate method for it.
        const QUERY: &str = "
                insert or ignore into Users
                (username, display_name, hashed_password, salt, role_id) values
                (?       , ?           , ?              , ?   , ?      );
            ";
        let database = self.connection.lock().await;
        let admin_role_id = get_role_id(&database, "admin").expect("No admin role id");
        let mut statement = database.prepare(QUERY).expect("Invalid SQL");
        for user in users {
            let _err = statement.execute(params![
                user.username,
                user.username,
                user.hashed_password,
                "",
                admin_role_id
            ]);
        }
    }

    /// Delete a user from the database
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail or if no
    /// change was made to the database.
    pub async fn delete_user(&self, request: UserDeletetionRequest) -> Result<(), DatabaseError> {
        const QUERY: &str = "
            delete from Users where username = ?;
        ";
        let database = self.connection.lock().await;
        let modified = database.execute(QUERY, params![request.username])?;
        if modified == 0 {
            Err(DatabaseError::NoRowsAltered)?;
        }
        Ok(())
    }

    /// Lists currently available roles in the database
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail
    #[allow(
        clippy::missing_panics_doc,
        reason = "Should only panic with invalid SQL"
    )]
    pub async fn get_roles(&self) -> Result<Vec<String>, DatabaseError> {
        const QUERY: &str = "select name from roles;";

        let database = self.connection.lock().await;
        let mut statement = database.prepare(QUERY).expect("Invalid SQL");
        Ok(statement
            .query_map((), |row| row.get(0))?
            .collect::<Result<Vec<String>, _>>()?)
    }

    /// Get a list of users from the database, not to be confused with `Database::get_user` which
    /// matches on a user's exact username. This method allows for filtering configured using
    /// `UserListingRequest`
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail
    #[allow(
        clippy::missing_panics_doc,
        reason = "Should only panic with invalid SQL"
    )]
    pub async fn get_users(&self, filters: UserListingRequest) -> Result<Vec<User>, DatabaseError> {
        let params = filters
            .username
            .iter()
            .chain(filters.display_name.iter())
            .chain(filters.role.iter());
        let query = create_list_users_query(&filters);

        let database = self.connection.lock().await;
        let mut query = database.prepare(&query).expect("Invalid SQL");
        Ok(query
            .query_map(params_from_iter(params), |row| {
                Ok(User {
                    username: row.get(0)?,
                    display_name: row.get(1)?,
                    role: row.get(2)?,
                    belongs_to: row.get(3)?,
                    hashed_password: String::new(),
                    salt: String::new(),
                })
            })?
            .collect::<Result<Vec<_>, _>>()?)
    }
}

fn create_list_users_query(request: &UserListingRequest) -> String {
    const QUERY: &str = "
            select
                username,
                display_name,
                Roles.name,
                belongs_to
            from Users
            join Roles on Roles.id = Users.role_id";

    let mut where_clause = Vec::new();
    let mut where_keyword = "";
    if request.username.is_some() {
        where_clause.push("instr(lower(username), lower(?))");
        where_keyword = " where ";
    }
    if request.display_name.is_some() {
        where_clause.push("instr(lower(display_name), lower(?))");
        where_keyword = " where ";
    }
    if request.role.is_some() {
        where_clause.push("Roles.name = ?");
        where_keyword = " where ";
    }

    let filters = where_clause.join(" and ");
    format!("{QUERY}{where_keyword}{filters};")
}

fn get_role_id(database: &Connection, role_name: &str) -> Option<RoleId> {
    database
        .query_one("select id from Roles where name = ?", [role_name], |row| {
            row.get(0)
        })
        .ok()
}

#[cfg(test)]
mod test {
    use super::*;

    #[test]
    fn test_user_query_creation() {
        let request = UserListingRequest {
            username: Some("test".to_string()),
            display_name: None,
            role: Some("admin".to_string()),
        };

        let query = create_list_users_query(&request);

        let expected = "
            select
                username,
                display_name,
                Roles.name,
                belongs_to
            from Users
            join Roles on Roles.id = Users.role_id where instr(lower(username), lower(?)) and Roles.name = ?;";
        assert_eq!(expected, query);
        let request = UserListingRequest {
            username: None,
            display_name: None,
            role: None,
        };
        let query = create_list_users_query(&request);
        let expected = "
            select
                username,
                display_name,
                Roles.name,
                belongs_to
            from Users
            join Roles on Roles.id = Users.role_id;";
        assert_eq!(expected, query);

        let request = UserListingRequest {
            username: None,
            display_name: Some("John Bluemoon".to_string()),
            role: None,
        };
        let query = create_list_users_query(&request);
        let expected = "
            select
                username,
                display_name,
                Roles.name,
                belongs_to
            from Users
            join Roles on Roles.id = Users.role_id where instr(lower(display_name), lower(?));";
        assert_eq!(expected, query);

        let request = UserListingRequest {
            username: Some("jonh_bluemoon".to_string()),
            display_name: Some("John Bluemoon".to_string()),
            role: Some("admin".to_string()),
        };
        let query = create_list_users_query(&request);
        let expected = "
            select
                username,
                display_name,
                Roles.name,
                belongs_to
            from Users
            join Roles on Roles.id = Users.role_id where instr(lower(username), lower(?)) and instr(lower(display_name), lower(?)) and Roles.name = ?;";
        assert_eq!(expected, query);
    }
}
