use std::collections::HashSet;

use rusqlite::{Connection, params};
use serde::{Deserialize, Serialize};

use crate::apartments::get_all_apartment_ids;
use crate::database::UnixTime;
use crate::{ApartmentId, Database, DatabaseError};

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

/// Collection status for apartments assigned to a fee with the same metadata.
#[derive(Serialize)]
pub struct FeeStatus {
    name: String,
    due_on: UnixTime,
    optional: bool,
    paid_apartment_ids: Vec<ApartmentId>,
    unpaid_apartment_ids: Vec<ApartmentId>,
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

impl Database {
    /// Lists collection status, optionally restricted to one apartment.
    ///
    /// # Errors
    ///
    /// Returns an error if any underlying SQLite call fails.
    pub async fn get_fee_status(
        &self,
        apartment: Option<ApartmentId>,
    ) -> Result<Vec<FeeStatus>, DatabaseError> {
        const QUERY: &str = "
            select distinct FeeTypes.id, FeeTypes.name, due_on, optional
            from Fees
            join FeeTypes on FeeTypes.id = Fees.type_id
            where (? is null or apartment_id = ?)
            order by FeeTypes.name, due_on, optional;
        ";
        let database = self.connection.lock().await;
        database
            .prepare(QUERY)?
            .query_map(params![apartment, apartment], |row| {
                let type_id = row.get(0)?;
                let due_on = row.get(2)?;
                let optional = row.get(3)?;
                Ok(FeeStatus {
                    name: row.get(1)?,
                    due_on,
                    optional,
                    paid_apartment_ids: get_fee_apartments(
                        &database, type_id, due_on, optional, true, apartment,
                    )?,
                    unpaid_apartment_ids: get_fee_apartments(
                        &database, type_id, due_on, optional, false, apartment,
                    )?,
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
    pub async fn add_fee(&self, request: FeeAdditionRequest) -> Result<(), DatabaseError> {
        const QUERY: &str = "insert into Fees
            (amount, paid, optional, due_on, type_id, apartment_id) values
            (?     , ?   , ?       , ?     , ?      , ?           );";
        let mut database = self.connection.lock().await;
        let apartment_ids = get_all_apartment_ids(&database)?;

        let apartment_ids = match request.for_apartments {
            Some(ids) if ids.iter().all(|id| apartment_ids.contains(id)) => deduplicate(ids),
            Some(_) => Err(DatabaseError::NoRowsAltered)?,
            None => apartment_ids,
        };

        if apartment_ids.is_empty() {
            Err(DatabaseError::NoRowsAltered)?;
        }

        let type_id = add_fee_type(&database, &request.name)?;

        let transaction = database.transaction().map_err(DatabaseError::from)?;
        let mut statement = transaction.prepare(QUERY)?;

        for apartment in &apartment_ids {
            statement.execute(params![
                request.amount,
                false,
                request.optional,
                request.due_on,
                type_id,
                apartment
            ])?;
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
    pub async fn delete_fees(&self, to_delete: FeeDeletionRequest) -> Result<(), DatabaseError> {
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
    pub async fn modify_fee(&self, request: FeeModificationRequest) -> Result<(), DatabaseError> {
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
    pub async fn get_apartment_fees(
        &self,
        apartment_id: ApartmentId,
    ) -> Result<Vec<Fee>, DatabaseError> {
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
}

fn get_fee_apartments(
    database: &Connection,
    type_id: FeeTypeId,
    due_on: UnixTime,
    optional: bool,
    paid: bool,
    apartment: Option<ApartmentId>,
) -> rusqlite::Result<Vec<ApartmentId>> {
    const QUERY: &str = "
        select distinct apartment_id from Fees
        where type_id = ? and due_on = ? and optional = ? and paid = ?
            and (? is null or apartment_id = ?)
        order by apartment_id;
    ";
    database
        .prepare(QUERY)?
        .query_map(
            params![type_id, due_on, optional, paid, apartment, apartment],
            |row| row.get(0),
        )?
        .collect()
}

fn add_fee_type(connection: &Connection, fee_name: &str) -> Result<FeeTypeId, DatabaseError> {
    const INSERT_QUERY: &str = "insert into FeeTypes (name) values (?)";

    connection.execute(INSERT_QUERY, [fee_name])?;
    get_fee_type(connection, fee_name)
}

fn get_fee_type(connection: &Connection, fee_name: &str) -> Result<FeeTypeId, DatabaseError> {
    const QUERY: &str = "select id from FeeTypes where name = ?";
    Ok(connection.query_one(QUERY, [fee_name], |row| row.get(0))?)
}

fn deduplicate(input: Vec<i32>) -> Vec<i32> {
    input
        .into_iter()
        .collect::<HashSet<_>>()
        .into_iter()
        .collect()
}
