use std::time::{Duration, SystemTime, UNIX_EPOCH};

use bluemoon_database::Database;
use log::error;

pub async fn spawn_background_jobs(database: &Database) {
    loop {
        if let Err(e) = database.calculate_parking_fees().await {
            error!("{e:?} while calculating monthly parking fees");
        }
        if let Err(e) = database.calculate_service_fees().await {
            error!("{e:?} while calculating monthly service fees");
        }
        if let Err(e) = database.calculate_management_fees().await {
            error!("{e:?} while calculating monthly management fees");
        }

        let to_next_day = time_to_next_day();
        tokio::time::sleep(to_next_day).await;
    }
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
