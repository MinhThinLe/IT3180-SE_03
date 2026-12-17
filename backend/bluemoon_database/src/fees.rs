use std::collections::HashSet;
use std::time::{SystemTime, UNIX_EPOCH};

use rusqlite::{Connection, params};
use serde::{Deserialize, Serialize};

use crate::apartments::get_all_apartment_ids;
use crate::database::UnixTime;
use crate::{ApartmentId, Database, DatabaseError, Result};

const SECONDS_IN_A_DAY: i64 = 86400;

pub type FeeTypeId = i32;

#[derive(Serialize)]
pub struct Fee {
    amount: i64,
    paid: bool,
    optional: bool,
    name: String,
    created_at: UnixTime,
    due_on: UnixTime,
}

/// Totaly unrelated to the user facing fees, has to have this misleading name as I can't come up
/// with a better one
#[derive(Clone, Copy)]
enum FeeType {
    Parking,
    Management,
    Service,
}

/// Collection status of a fee across its assigned apartments.
#[derive(Serialize)]
#[serde(rename_all = "kebab-case")]
pub struct FeeStatus {
    name: String,
    due_on: UnixTime,
    optional: bool,
    paid: Vec<ApartmentId>,
    unpaid: Vec<ApartmentId>,
}

#[derive(Deserialize, Debug)]
#[serde(rename_all = "kebab-case")]
pub struct FeeAdditionRequest {
    amount: i64,
    #[serde(rename = "for")]
    for_apartments: Option<Vec<ApartmentId>>,
    name: String,
    optional: bool,
    due_on: UnixTime,
}

#[derive(Deserialize)]
pub struct FeeDeletionRequest {
    name: String,
}

#[derive(Deserialize, Debug)]
#[serde(rename_all = "kebab-case")]
pub struct FeeModificationRequest {
    name: String,
    apartment_id: ApartmentId,
    paid: bool,
}

pub struct BulkFeeAdditionRequest {
    fee_name: Box<str>,
    records: Vec<FeeRecord>,
    due_date: UnixTime,
}

struct FeeRecord {
    citizen_id: Box<str>,
    amount: i64,
}

impl BulkFeeAdditionRequest {
    #[must_use]
    pub fn new(name: impl Into<Box<str>>) -> Self {
        Self {
            fee_name: name.into(),
            records: Vec::new(),
            due_date: 0,
        }
    }

    #[must_use]
    pub fn with_csv_data(self, data: &str) -> Self {
        Self {
            records: data
                .lines()
                .filter_map(|line| line.split_once(','))
                .filter_map(|(key, value)| Some((key, value.trim().parse().ok()?)))
                .map(|(key, value)| FeeRecord {
                    citizen_id: key.into(),
                    amount: value,
                })
                .collect(),
            ..self
        }
    }

    #[must_use]
    pub fn due_on(self, due_date: UnixTime) -> Self {
        Self { due_date, ..self }
    }
}

impl Database {
    /// Lists fee collection status, newest first.
    ///
    /// # Errors
    ///
    /// Returns an error if any underlying SQLite call fails.
    pub async fn get_fee_status(&self) -> Result<Vec<FeeStatus>> {
        const QUERY: &str = "
            select
                id,
                name,
                due_on,
                optional
            from FeeTypes
            order by FeeTypes.created_at desc, FeeTypes.id desc;
        ";
        let database = self.connection.lock().await;
        database
            .prepare(QUERY)?
            .query_map([], |row| {
                let type_id = row.get(0)?;
                Ok(FeeStatus {
                    name: row.get(1)?,
                    due_on: row.get(2)?,
                    optional: row.get(3)?,
                    paid: get_payment_status(&database, type_id, true)?,
                    unpaid: get_payment_status(&database, type_id, false)?,
                })
            })?
            .map(|item| item.map_err(DatabaseError::from))
            .collect()
    }

    /// Add fee records to the database
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail
    ///
    /// # Panics
    ///
    /// Will cause a panic if all writes succeed but committing them fail
    pub async fn add_fee(&self, request: FeeAdditionRequest) -> Result<()> {
        const QUERY: &str = "insert into Fees
            (amount, paid , type_id, apartment_id) values
            (?     , false, ?      , ?           );";
        let mut database = self.connection.lock().await;
        let apartment_ids = get_all_apartment_ids(&database)?;

        let apartment_ids = match request.for_apartments {
            Some(ref ids) if ids.iter().all(|id| apartment_ids.contains(id)) => deduplicate(ids),
            Some(_) => Err(DatabaseError::NoRowsAltered)?,
            None => apartment_ids,
        };

        if apartment_ids.is_empty() {
            Err(DatabaseError::NoRowsAltered)?;
        }

        let type_id = add_fee_type(&database, &request)?;

        let transaction = database.transaction().map_err(DatabaseError::from)?;
        let mut statement = transaction.prepare(QUERY)?;

        for apartment in &apartment_ids {
            statement.execute(params![request.amount, type_id, apartment])?;
        }

        drop(statement);

        transaction.commit()?;

        Ok(())
    }

    /// Delete fee entries from the database
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail
    pub async fn delete_fees(&self, to_delete: FeeDeletionRequest) -> Result<()> {
        const DELETE_FEES: &str = "delete from Fees where type_id = (?);";
        const DELETE_FEE_TYPE: &str = "delete from FeeTypes where name = ?";

        let database = self.connection.lock().await;
        let fee_type = get_fee_type(&database, &to_delete.name)?;

        database.execute(DELETE_FEES, [fee_type])?;
        database.execute(DELETE_FEE_TYPE, [to_delete.name])?;

        Ok(())
    }

    /// Modify a fee record in the database if and only if its new value is set to `Option::Some`,
    /// returning the number of fields modified, which differs from the number of rows modified in
    /// that modifying the same row twice counts as modifying 2 fields
    ///
    /// # Errors
    ///
    /// Will return an error if any of the underlying SQLite calls fail
    ///
    /// # Panics
    ///
    /// Will panic if all writes succeeded but committing them fail
    pub async fn modify_fee(&self, request: FeeModificationRequest) -> Result<()> {
        const MODIFY_STATUS: &str =
            "update Fees set paid = ? where type_id = ? and apartment_id = ?";

        let database = self.connection.lock().await;
        let type_id = get_fee_type(&database, &request.name)?;

        let modified = database.execute(
            MODIFY_STATUS,
            params![request.paid, type_id, request.apartment_id],
        )?;
        if modified == 0 {
            Err(DatabaseError::NoRowsAltered)?;
        }

        Ok(())
    }

    /// Get every fee records of an apartment given its ID
    ///
    /// # Errors
    ///
    /// Will return an error if any underlying calls to sqlite fails
    pub async fn get_apartment_fees(&self, apartment_id: ApartmentId) -> Result<Vec<Fee>> {
        const QUERY: &str = "
            select
                amount,
                paid,
                optional,
                FeeTypes.name,
                created_at,
                due_on
            from Fees
            join FeeTypes on FeeTypes.id = Fees.type_id
            where apartment_id = ?;
        ";

        let database = self.connection.lock().await;
        let mut statement = database.prepare(QUERY)?;
        statement
            .query_map(params![apartment_id], |row| {
                Ok(Fee {
                    amount: row.get(0)?,
                    paid: row.get(1)?,
                    optional: row.get(2)?,
                    name: row.get(3)?,
                    created_at: row.get(4)?,
                    due_on: row.get(5)?,
                })
            })?
            .map(|item| item.map_err(DatabaseError::from))
            .collect()
    }

    /// Calculates the parking fee of an apartment based on the number of vehicles they have
    ///
    /// # Errors
    ///
    /// Will return a `DatabaseError` if any of the underlying SQLite calls fail
    pub async fn calculate_parking_fees(&self) -> Result<()> {
        const QUERY: &str = "
            insert into Fees (apartment_id, paid, type_id, amount)
            select * from (
                select
                    Apartments.id,
                    false,
                    ?,
                    sum(parking_fee) as amount
                from
                    Apartments
                    join Vehicles on Vehicles.apartment_id = Apartments.id
                    join VehicleTypes on Vehicles.type_id = VehicleTypes.id
            ) where amount not null;
        ";

        let mut database = self.connection.lock().await;
        add_fees(&mut database, QUERY, FeeType::Parking)?;

        Ok(())
    }

    /// Calculates the service fees of every apartments, skips apartments that do not have any
    /// residents associated with it.
    ///
    /// # Errors
    ///
    /// Will retun a `DatabaseError` if any of the underlying SQLite calls fail
    pub async fn calculate_service_fees(&self) -> Result<()> {
        const QUERY: &str = "
            insert into Fees (apartment_id, paid, type_id, amount)
            select
                Apartments.id as apt_id,
                false,
                ?,
                service_rate * area
            from Apartments
            join ApartmentTypes on Apartments.type_id = ApartmentTypes.id
            where (
                select count(Residents.id) from Residents
                join Apartments on Apartments.id = Residents.apartment_id
                where Apartments.id = apt_id
            ) > 0;
        ";

        let mut database = self.connection.lock().await;
        add_fees(&mut database, QUERY, FeeType::Service)?;

        Ok(())
    }

    /// Calculates management fees (which are set at 7000₫ per m²) for every apartments with
    /// residents.
    ///
    /// # Errors
    ///
    /// Will return a `DatabaseError` if any of the underlying SQLite calls fail. Though I'm not
    /// sure how it could unless you go out of your way to mess with the database.
    pub async fn calculate_management_fees(&self) -> Result<()> {
        const QUERY: &str = "
            insert into Fees (apartment_id, paid, type_id, amount)
            select
                Apartments.id as apt_id,
                false,
                ?,
                7000 * area
            from Apartments
            join ApartmentTypes on Apartments.type_id = ApartmentTypes.id
            where (
                select count(Residents.id) from Residents
                join Apartments on Apartments.id = Residents.apartment_id
                where Apartments.id = apt_id
            ) > 0;
        ";

        let mut database = self.connection.lock().await;
        add_fees(&mut database, QUERY, FeeType::Management)?;

        Ok(())
    }

    /// Performs a bulk insert on the Fees table. Will create a record in the `FeeTypes` table with
    /// its name column set to `request.name` in the process
    ///
    /// # Errors
    ///
    /// Will return a `DatabaseError::ConstraintViolation` if the request contains a `citizen_id`
    /// that doesn't exist in the database or if `request.name` already exists in the database.
    ///
    /// There could be other cases of failure too, in which case, other variants of `DatabaseError`
    /// will be returned
    pub async fn bulk_insert_fees(&self, request: BulkFeeAdditionRequest) -> Result<()> {
        const QUERY: &str = "
            insert into fees
            (amount, paid , type_id, apartment_id                                             ) values
            (?     , false, ?      , (select apartment_id from residents where citizen_id = ?))
        ";

        let mut database = self.connection.lock().await;
        let transaction = database.transaction()?;

        let fee_type = FeeAdditionRequest {
            name: request.fee_name.to_string(),
            due_on: request.due_date,
            optional: false,
            amount: 0,
            for_apartments: None,
        };
        let fee_type_id = add_fee_type(&transaction, &fee_type)?;
        for record in request.records {
            transaction.execute(
                QUERY,
                params![record.amount, fee_type_id, record.citizen_id],
            )?;
        }

        transaction.commit()?;

        Ok(())
    }
}

impl FeeType {
    fn name(&self) -> &str {
        match self {
            Self::Parking => "parking",
            Self::Management => "management",
            Self::Service => "service",
        }
    }

    fn full_name(&self) -> &str {
        match self {
            Self::Parking => "Phí gửi xe",
            Self::Management => "Phí quản lý",
            Self::Service => "Phí dịch vụ",
        }
    }
}

fn add_fees(database: &mut Connection, query: &str, fee_type: FeeType) -> Result<()> {
    if !is_scheduled(database, fee_type) {
        return Ok(());
    }

    let transaction = database.transaction()?;

    let fee_type_id = add_service_fee_type(
        &transaction,
        format!("{} {}", fee_type.full_name(), month_message(&transaction)),
    )?;
    transaction.execute(query, [fee_type_id])?;
    update_last_run(&transaction, fee_type)?;

    transaction.commit()?;

    Ok(())
}

fn is_scheduled(database: &Connection, fee_type: FeeType) -> bool {
    const FEE_CALCULATION_DAY: u8 = 15;

    if day_of_the_month(database) != FEE_CALCULATION_DAY {
        return false;
    }
    if last_ran_job(database, fee_type.name()).unwrap_or_default() < SECONDS_IN_A_DAY {
        return false;
    }

    true
}

fn get_payment_status(
    database: &Connection,
    type_id: FeeTypeId,
    paid: bool,
) -> rusqlite::Result<Vec<ApartmentId>> {
    const QUERY: &str = "
        select apartment_id from Fees
        where type_id = ? and paid = ?
        order by apartment_id;
    ";
    database
        .prepare(QUERY)?
        .query_map(params![type_id, paid], |row| row.get(0))?
        .collect()
}

fn add_fee_type(connection: &Connection, fee: &FeeAdditionRequest) -> Result<FeeTypeId> {
    const INSERT_QUERY: &str = "
        insert into FeeTypes
        (name, due_on, optional) values
        (?   , ?     , ?       )";

    connection.execute(INSERT_QUERY, params![fee.name, fee.due_on, fee.optional])?;
    get_fee_type(connection, &fee.name)
}

fn get_fee_type(connection: &Connection, fee_name: &str) -> Result<FeeTypeId> {
    const QUERY: &str = "select id from FeeTypes where name = ?";
    Ok(connection.query_one(QUERY, [fee_name], |row| row.get(0))?)
}

fn deduplicate(input: &[i32]) -> Vec<i32> {
    input
        .iter()
        .copied()
        .collect::<HashSet<i32>>()
        .into_iter()
        .collect()
}

fn add_service_fee_type(database: &Connection, message: String) -> Result<FeeTypeId> {
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .expect("Bro's running this before the UNIX epoch")
        .as_secs()
        .cast_signed();
    let request = FeeAdditionRequest {
        name: message,
        due_on: now + SECONDS_IN_A_DAY * 30,
        optional: false,
        amount: 0,
        for_apartments: None,
    };
    add_fee_type(database, &request)
}

// SQLite is the best datetime library (citations needed)
fn day_of_the_month(database: &Connection) -> u8 {
    const QUERY: &str = "select strftime('%e', date('now'));";
    let string: String = database
        .query_one(QUERY, (), |row| row.get(0))
        .expect("Fahhh");
    string
        .parse()
        .expect("Invalid integer supplied, this is SQLite's fault, not mine")
}

fn month_message(database: &Connection) -> String {
    const QUERY: &str = "select strftime('tháng %m/%G', date('now'))";
    database
        .query_one(QUERY, (), |row| row.get(0))
        .expect("Fahhh")
}

fn last_ran_job(database: &Connection, job_name: &str) -> Result<i64> {
    const QUERY: &str = "select (unixepoch() - last_ran) from FeeStates where name = ?";

    database
        .query_one(QUERY, [job_name], |row| row.get(0))
        .map_err(DatabaseError::from)
}

fn update_last_run(database: &Connection, fee_type: FeeType) -> Result<()> {
    const QUERY: &str = "update FeeStates set last_ran = unixepoch() where name = ?";
    database.execute(QUERY, [fee_type.name()])?;
    Ok(())
}
