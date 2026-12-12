#![deny(clippy::pedantic, clippy::complexity, clippy::perf, clippy::nursery)]
#![allow(clippy::cast_possible_truncation)]

mod apartments;
mod background_jobs;
mod config;
mod fees;
mod logger;
mod residents;
mod server;
mod users;
mod vehicles;

use log::error;

use bluemoon_database::Database;

use crate::config::Configuration;
use crate::server::Server;

#[tokio::main]
async fn main() {
    let config = Configuration::init().await;
    let database = match Database::new(&config.database_config) {
        Ok(database) => database,
        Err(message) => {
            error!("{message}");
            return;
        }
    };
    if let Err(message) = database.add_admin_users(&config.default_users).await {
        error!("{message:?}");
        return;
    }

    let database_handle = database.clone();
    tokio::task::spawn(async move {
        background_jobs::calculate_parking_fees(database_handle).await;
    });

    let server = Server::new(config.server_config.clone(), database);
    server.serve().await;
}
