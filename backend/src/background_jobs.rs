use std::time::{Duration, SystemTime, UNIX_EPOCH};

use bluemoon_database::Database;
use log::error;

async fn calculate_parking_fees(database: Database) {
    loop {
        if let Err(err) = database.calculate_parking_fees().await {
            error!("{err:?} while calculating monthly parking fees");
        }

        let to_next_day = time_to_next_day();
        tokio::time::sleep(to_next_day).await;
    }
}

async fn calculate_management_fees(database: Database) {
    loop {
        if let Err(err) = database.calculate_service_fees().await {
            error!("{err:?} while calculating monthly service fees");
        }

        let to_next_day = time_to_next_day();
        tokio::time::sleep(to_next_day).await;
    }
}

pub fn spawn_background_jobs(database: &Database) {
    let database_handle = database.clone();
    tokio::task::spawn(async move {
        calculate_parking_fees(database_handle).await;
    });

    let database_handle = database.clone();
    tokio::task::spawn(async move {
        calculate_management_fees(database_handle).await;
    });
}

fn time_to_next_day() -> Duration {
    const SECONDS_IN_AN_HOUR: u64 = 3600;
    const TIMEZONE_OFFSET: u64 = 7 * SECONDS_IN_AN_HOUR;
    const SECONDS_IN_A_DAY: u64 = 86400;

    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .expect("Bro's running this in the 60s'")
        .as_secs()
        // Adding a constant timezone offset is really really REALLY stupid as this is not at ALL
        // how timekeeping works but since this app will never even make it into production and even
        // if it does, it will never be used across timezones. Moreover, this isn't a part that the
        // user's allowed to see so no matter how janky this is, it should be fine.
        + TIMEZONE_OFFSET;

    let seconds_passed = now % SECONDS_IN_A_DAY;
    let seconds_left = SECONDS_IN_A_DAY - seconds_passed;
    Duration::from_secs(seconds_left)
}
