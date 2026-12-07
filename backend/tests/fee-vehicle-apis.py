"""Run against a freshly built backend with an isolated temporary database/server.
Usage (from backend): python tests/fee-vehicle-apis.py target/debug/backend.exe
Only Python standard library is required. Never uses the project's live database.
"""
from contextlib import closing
import base64
import hashlib
import json
from pathlib import Path
import socket
import sqlite3
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request


def run(binary):
    backend = Path(__file__).resolve().parents[1]
    checks = 0
    with tempfile.TemporaryDirectory(prefix="bluemoon-api-tests-") as temporary:
        directory = Path(temporary)
        db_path = directory / "test.db"
        with closing(sqlite3.connect(db_path)) as db, db:
            for script in ("init_tables.sql", "init_roles.sql", "init_vehicle_types.sql"):
                db.executescript((backend / "bluemoon_database/sql" / script).read_text())
            db.execute("INSERT INTO ApartmentTypes VALUES (1, 'test', 1)")
            db.executemany("INSERT INTO Apartments VALUES (?, 60, 1)", [(101,), (102,), (103,)])
            db.execute("INSERT INTO Residents (id,name,gender,date_of_birth,moved_in,apartment_id) VALUES (1,'Test',0,0,0,101)")
            password_hash = base64.b64encode(hashlib.sha256(b"passwordsalt").digest()).decode()
            for name, role, resident in [("admin", "admin", None), ("accountant", "accountant", None), ("resident", "resident", 1), ("unlinked", "resident", None)]:
                db.execute("INSERT INTO Users (username,hashed_password,salt,display_name,role_id,belongs_to) VALUES (?,?,'salt',?,(SELECT id FROM Roles WHERE name=?),?)", (name,password_hash,name,role,resident))
        with socket.socket() as reservation:
            reservation.bind(("127.0.0.1", 0))
            port = reservation.getsockname()[1]
        config = directory / "config.toml"
        config.write_text('[server]\nlisten_address = "127.0.0.1:%d"\nfrontend_path = %s\n[database]\npath = %s\n[users]\n' % (port, json.dumps(directory.as_posix()), json.dumps(db_path.as_posix())))
        with (directory / "server.log").open("w+") as log:
            process = subprocess.Popen([str(binary), "--config-file", str(config)], stdout=log, stderr=log)
            try:
                base = "http://127.0.0.1:%d" % port
                def request(path, expected=200, cookie=None, data=None, method=None, authorization=None):
                    nonlocal checks
                    headers = {}
                    if cookie: headers["Cookie"] = cookie
                    if authorization: headers["Authorization"] = authorization
                    if data is not None: headers["Content-Type"] = "application/json"
                    req = urllib.request.Request(base + path, headers=headers, data=None if data is None else json.dumps(data).encode(), method=method)
                    try:
                        response = urllib.request.urlopen(req, timeout=3)
                    except urllib.error.HTTPError as error:
                        response = error
                    with response:
                        body = response.read().decode()
                        assert response.status == expected, (path, response.status, expected, body)
                        checks += 1
                        return body, response.headers
                for attempt in range(100):
                    if process.poll() is not None:
                        log.seek(0)
                        raise RuntimeError(log.read())
                    try:
                        with socket.create_connection(("127.0.0.1", port), timeout=.2): break
                    except OSError: time.sleep(.1)
                else: raise RuntimeError("Server did not start")
                cookies = {}
                for user in ("admin", "accountant", "resident", "unlinked"):
                    credential = base64.b64encode((user + ":password").encode()).decode()
                    _, headers = request("/", authorization="Basic " + credential)
                    cookies[user] = headers["Set-Cookie"].split(";")[0]
                def call(path, role="admin", **kwargs):
                    body, _ = request(path, cookie=cookies[role], **kwargs)
                    try: return json.loads(body)
                    except json.JSONDecodeError: return body
                status = "/api/fee/status"
                request(status, expected=400)
                request(status, expected=401, cookie="Session-Token=invalid")
                call(status, "resident", expected=403)
                assert call(status) == {"fees": []}
                assert call(status, "accountant") == {"fees": []}
                call("/api/fee/new", data={"name":"Required", "amount":100, "optional":False, "due-on":1000, "for":[102,101,101]})
                call("/api/fee/new", data={"name":"Voluntary", "amount":50, "optional":True, "due-on":2000, "for":[103]})
                call("/api/fee/edit", "accountant", data={"name":"Required", "apartment-id":101, "paid":True})
                fees = call(status)["fees"]
                assert [(f["name"],f["due_on"],f["optional"],f["paid_apartment_ids"],f["unpaid_apartment_ids"]) for f in fees] == [("Required",1000,False,[101],[102]),("Voluntary",2000,True,[],[103])]
                assert fees == call(status, "accountant")["fees"]
                call("/api/fee/edit", "accountant", data={"name":"Required", "apartment-id":102, "paid":True})
                assert call(status)["fees"][0]["unpaid_apartment_ids"] == []
                call("/api/fee/edit", "accountant", data={"name":"Required", "apartment-id":101, "paid":False})
                assert call(status)["fees"][0]["unpaid_apartment_ids"] == [101]
                # Legacy data with different metadata must not be silently combined.
                with closing(sqlite3.connect(db_path)) as db, db:
                    db.execute("UPDATE Fees SET due_on=3000 WHERE apartment_id=102")
                assert [f["due_on"] for f in call(status)["fees"]] == [1000,3000,2000]
                vehicle = "/api/vehicle/request/new"
                assert call("/api/vehicles/101") == {"vehicles":[]}
                request("/api/vehicles/101", expected=400)
                request("/api/vehicles/101", expected=401, cookie="Session-Token=invalid")
                call("/api/vehicles/101", "accountant", expected=403)
                call("/api/vehicles/999", expected=404)
                call("/api/vehicles/101", "unlinked", expected=404)
                call(vehicle, data={"type":"bike"}, expected=400)
                call(vehicle, data={"apartment":999,"type":"bike"}, expected=404)
                call(vehicle, data={"apartment":101,"type":"unknown"}, expected=400)
                call(vehicle, "accountant", data={"apartment":101,"type":"bike"}, expected=403)
                call(vehicle, data={"apartment":102,"type":"car","license-plate":"TEST"})
                car = call("/api/vehicles/102")["vehicles"][0]
                assert car["parking-fee"] == 1200000 and car["manufactured-year"] is None
                assert call("/api/vehicles/102", "resident") == {"vehicles":[]}
                assert call("/api/vehicles/999", "resident") == {"vehicles":[]}
                call(vehicle, "resident", data={"type":"bike"})
                call(vehicle, "resident", data={"apartment":102,"type":"motorbike"})
                pending = call("/api/vehicle/requests")["requests"]
                assert len(pending) == 2 and all(v["apartment"] == 101 for v in pending)
                assert call("/api/vehicles/101") == {"vehicles":[]}
                approve = "/api/vehicle/request/approve"
                call(approve, "resident", data={"id":pending[0]["id"],"approve":True}, expected=403)
                call(approve, data={"id":99999,"approve":True}, expected=404)
                call(approve, data={"id":pending[0]["id"],"approve":True})
                call(approve, data={"id":pending[1]["id"],"approve":False})
                approved = call("/api/vehicles/101", "resident")["vehicles"]
                assert len(approved) == 1 and approved[0]["type"] == "bike" and approved[0]["parking-fee"] == 35000
                assert call("/api/vehicle/requests") == {"requests":[]}
                call("/api/vehicle/requests", "resident", expected=403)
                call("/api/vehicle/requests", "accountant", expected=403)
                call(approve, data={"id":pending[1]["id"],"approve":False}, expected=404)
                call("/api/fee/delete", method="DELETE", data={"name":"Required"})
                call("/api/fee/delete", method="DELETE", data={"name":"Voluntary"})
                assert call(status) == {"fees":[]}
                with closing(sqlite3.connect(db_path)) as db, db:
                    db.execute("DROP TABLE Fees")
                call(status, expected=500)
                print("PASS: %d HTTP responses plus fee grouping, payment updates, vehicle approval and apartment isolation assertions" % checks)
            finally:
                process.terminate()
                process.wait(timeout=10)


if __name__ == "__main__":
    run(Path(sys.argv[1]).resolve())
