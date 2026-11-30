use bluemoon_credential::{random_base64_string, salt_and_hash};
use rusqlite::{Connection, params};

use crate::{
    ApartmentId, Database, DatabaseError, ResidentId, RoleId, User, UserAdditionRequest,
    UserDeletetionRequest,
};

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
                hashed_password,
                salt,
                Roles.name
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
                    hashed_password: row.get(1)?,
                    salt: row.get(2)?,
                    role: row.get(3)?,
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
                (username, display_name, hashed_password, salt, role_id) values
                (?       , ?           , ?              , ?   , ?      );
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

    /// Fetch the resident profile linked to an account, if the account has one
    #[must_use]
    pub async fn get_resident_of_user(&self, username: &str) -> Option<(ResidentId, ApartmentId)> {
        const QUERY: &str = "
            select Residents.id, Residents.apartment_id
            from Users
            join Residents on Users.belongs_to = Residents.id
            where Users.username = ?;
        ";

        let database = self.connection.lock().await;
        database
            .query_one(QUERY, [username], |row| Ok((row.get(0)?, row.get(1)?)))
            .ok()
    }
}

fn get_role_id(database: &Connection, role_name: &str) -> Option<RoleId> {
    database
        .query_one("select id from Roles where name = ?", [role_name], |row| {
            row.get(0)
        })
        .ok()
}
