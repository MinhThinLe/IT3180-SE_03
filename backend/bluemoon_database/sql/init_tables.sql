PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS Users (
    id INTEGER PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    hashed_password TEXT NOT NULL,
    salt TEXT NOT NULL,
    display_name TEXT NOT NULL,
    role_id INTEGER NOT NULL,
    belongs_to INTEGER,
    FOREIGN KEY (role_id) REFERENCES Roles(id),
    FOREIGN KEY (belongs_to) REFERENCES Residents(id)
);

CREATE TABLE IF NOT EXISTS Roles (
    id INTEGER PRIMARY KEY,
    name TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS Residents (
    id INTEGER PRIMARY KEY,
    citizen_id TEXT,
    name TEXT NOT NULL,
    gender INTEGER NOT NULL check(gender in (0, 1)),
    date_of_birth INTEGER NOT NULL,
    moved_in INTEGER NOT NULL,
    relation INTEGER NOT NULL check(relation in (0, 1, 2)),
    apartment_id INTEGER NOT NULL,
    FOREIGN KEY (apartment_id) REFERENCES Apartments(id)
);

CREATE TABLE IF NOT EXISTS Apartments (
    id INTEGER PRIMARY KEY,
    area REAL NOT NULL CHECK (area > 0),
    type_id INTEGER NOT NULL,
    FOREIGN KEY (type_id) REFERENCES ApartmentTypes(id)
);

CREATE TABLE IF NOT EXISTS ApartmentTypes (
    id INTEGER PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    service_rate INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS Fees (
    id INTEGER PRIMARY KEY,
    amount INTEGER NOT NULL CHECK (amount > 0),
    paid BOOLEAN NOT NULL DEFAULT false,
    type_id INTEGER NOT NULL,
    apartment_id INTEGER NOT NULL,
    UNIQUE (type_id, apartment_id),
    FOREIGN KEY (apartment_id) REFERENCES Apartments(id),
    FOREIGN KEY (type_id) REFERENCES FeeTypes(id)
);

CREATE TABLE IF NOT EXISTS FeeTypes (
    id INTEGER PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    due_on INTEGER NOT NULL,
    optional BOOLEAN NOT NULL
);

CREATE TABLE IF NOT EXISTS VehicleTypes (
    id INTEGER PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    parking_fee INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS Vehicles (
    id INTEGER PRIMARY KEY,
    license_plate TEXT,
    brand TEXT,
    manufactured_year INTEGER,
    approved BOOLEAN NOT NULL DEFAULT false,
    requested_by INTEGER NOT NULL,
    apartment_id INTEGER NOT NULL,
    type_id INTEGER NOT NULL,
    FOREIGN KEY (requested_by) REFERENCES Users(id),
    FOREIGN KEY (apartment_id) REFERENCES Apartments(id),
    FOREIGN KEY (type_id) REFERENCES VehicleTypes(id)
);

CREATE TABLE IF NOT EXISTS FeeStates (
    name TEXT UNIQUE NOT NULL,
    last_ran INTEGER NOT NULL DEFAULT (unixepoch())
);

INSERT OR IGNORE INTO FeeStates (name) values ('parking');
