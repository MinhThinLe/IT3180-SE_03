#!/bin/sh

# Integration tests for the resident and apartment APIs.

base=${BLUEMOON_URL:-http://localhost:3030}
db=${BLUEMOON_DB:-/var/lib/bluemoon/test.db3}

fail() {
    echo "resident-apartment: $*" >&2
    exit 1
}

login() {
    token=$(
        curl -s "$base" \
            -H "Authorization: Basic $(printf '%s' "$1" | base64)" \
            -i 2> /dev/null | grep "Session-Token"
    )
    if [ -z "$token" ]; then
        fail "could not sign in as $2 (is the server running?)"
    fi
    echo "$token" | sed "s/set-cookie: //" | tr -d '[:space:]'
}

expect_status() {
    expected=$1
    shift
    actual=$(curl -s -o /dev/null -w "%{http_code}" "$@")
    if [ "$actual" != "$expected" ]; then
        fail "expected HTTP $expected, got $actual"
    fi
}

expect_body() {
    expected=$1
    shift
    actual=$(curl -sf "$@" 2> /dev/null)
    if [ "$actual" != "$expected" ]; then
        fail "unexpected response body: $actual"
    fi
}

create_resident() {
    expect_status 201 "$base/api/resident/new" \
        --cookie "$admin" \
        --header "Content-Type: application/json" \
        --data "{
            \"name\": \"$1\",
            \"gender\": $2,
            \"date-of-birth\": 1000,
            \"moved-in\": 2000,
            \"apartment\": $3
        }"
}

admin=$(login "admin:password" admin)

# Start from a clean set of residents so the assertions below are stable.
sqlite3 "$db" "
    delete from Users where username in ('alice-user', 'nobody-user', 'apartment-accountant');
    delete from Users where belongs_to is not null;
    delete from Residents;
    insert or replace into Apartments (id, area, type_id) values (201, 60.0, 1);
" || fail "could not prepare the test database"

# --- Creating residents -----------------------------------------------------

create_resident "Alice" 0 101
create_resident "Bob" 1 101
create_resident "Carol" 0 201

alice=$(sqlite3 "$db" "select id from Residents where name = 'Alice';")
bob=$(sqlite3 "$db" "select id from Residents where name = 'Bob';")
carol=$(sqlite3 "$db" "select id from Residents where name = 'Carol';")
[ -n "$alice" ] && [ -n "$bob" ] && [ -n "$carol" ] || fail "residents were not created"

expect_status 400 "$base/api/resident/new" \
    --cookie "$admin" \
    --header "Content-Type: application/json" \
    --data '{
        "name": "Invalid Gender",
        "gender": 2,
        "date-of-birth": 1000,
        "moved-in": 2000,
        "apartment": 101
    }'

expect_status 404 "$base/api/resident/new" \
    --cookie "$admin" \
    --header "Content-Type: application/json" \
    --data '{
        "name": "Missing Apartment",
        "gender": 0,
        "date-of-birth": 1000,
        "moved-in": 2000,
        "apartment": 999
    }'

expect_status 401 "$base/api/resident/new" \
    --header "Content-Type: application/json" \
    --data '{
        "name": "No Session",
        "gender": 0,
        "date-of-birth": 1000,
        "moved-in": 2000,
        "apartment": 101
    }'

# --- Resident information ---------------------------------------------------

alice_info='{"name":"Alice","gender":0,"date-of-birth":1000,"moved-in":2000,"moved-out":null,"spouse-of":null,"child-of":null}'
carol_info='{"name":"Carol","gender":0,"date-of-birth":1000,"moved-in":2000,"moved-out":null,"spouse-of":null,"child-of":null}'

expect_body "$alice_info" "$base/api/resident/$alice/info" --cookie "$admin"
expect_body "$carol_info" "$base/api/resident/$carol/info" --cookie "$admin"
expect_status 404 "$base/api/resident/999/info" --cookie "$admin"

# --- Apartment information and fees ----------------------------------------

apartment_101="{\"type\":\"Standard\",\"area\":50.0,\"service-fee\":61700,\"residents\":[$alice,$bob]}"
apartment_201="{\"type\":\"Standard\",\"area\":60.0,\"service-fee\":74040,\"residents\":[$carol]}"

expect_body '{"apartments":[{"area":50.0,"id":101,"type_name":"Standard"}]}' \
    "$base/api/apartments/1" --cookie "$admin"
expect_body '{"apartments":[{"area":60.0,"id":201,"type_name":"Standard"}]}' \
    "$base/api/apartments/2" --cookie "$admin"

expect_body "$apartment_101" "$base/api/apartment/101/info" --cookie "$admin"
expect_body "$apartment_201" "$base/api/apartment/201/info" --cookie "$admin"
expect_status 404 "$base/api/apartment/999/info" --cookie "$admin"

# Now set up accounts for the remaining privilege checks.
expect_status 201 "$base/api/new/user" \
    --cookie "$admin" \
    --header "Content-Type: application/json" \
    --data '{
        "username": "apartment-accountant",
        "display-name": "Apartment Accountant",
        "password": "password123",
        "role": "accountant"
    }'

expect_status 201 "$base/api/new/user" \
    --cookie "$admin" \
    --header "Content-Type: application/json" \
    --data '{
        "username": "alice-user",
        "display-name": "Alice",
        "password": "password123",
        "role": "resident"
    }'

expect_status 201 "$base/api/new/user" \
    --cookie "$admin" \
    --header "Content-Type: application/json" \
    --data '{
        "username": "nobody-user",
        "display-name": "Nobody",
        "password": "password123",
        "role": "resident"
    }'

# `add_user` currently does not persist `belongs-to`, so link the account with
# the resident directly in the test database.
sqlite3 "$db" "update Users set belongs_to = $alice where username = 'alice-user';" \
    || fail "could not link Alice's account to her resident profile"

accountant=$(login "apartment-accountant:password123" apartment-accountant)
alice_user=$(login "alice-user:password123" alice-user)
nobody_user=$(login "nobody-user:password123" nobody-user)

# Only admins may create residents.
expect_status 403 "$base/api/resident/new" \
    --cookie "$accountant" \
    --header "Content-Type: application/json" \
    --data '{
        "name": "Accountant Resident",
        "gender": 0,
        "date-of-birth": 1000,
        "moved-in": 2000,
        "apartment": 101
    }'

expect_status 403 "$base/api/resident/new" \
    --cookie "$alice_user" \
    --header "Content-Type: application/json" \
    --data '{
        "name": "Resident Resident",
        "gender": 0,
        "date-of-birth": 1000,
        "moved-in": 2000,
        "apartment": 101
    }'

# Accountants cannot read resident profiles.
expect_status 403 "$base/api/resident/$alice/info" --cookie "$accountant"

# Residents can read profiles of people in their own apartment, but not others.
expect_body "$alice_info" "$base/api/resident/$alice/info" --cookie "$alice_user"
expect_status 200 "$base/api/resident/$bob/info" --cookie "$alice_user"
expect_status 403 "$base/api/resident/$carol/info" --cookie "$alice_user"

# A resident account without a linked profile has no access at all.
expect_status 403 "$base/api/resident/$alice/info" --cookie "$nobody_user"
expect_status 401 "$base/api/resident/$alice/info"

# Only admins and accountants may list apartments.
expect_status 200 "$base/api/apartments/1" --cookie "$accountant"
expect_status 403 "$base/api/apartments/1" --cookie "$alice_user"
expect_status 401 "$base/api/apartments/1"

# Apartment details are available to admins and to residents of that apartment.
expect_body "$apartment_101" "$base/api/apartment/101/info" --cookie "$alice_user"
expect_status 403 "$base/api/apartment/201/info" --cookie "$alice_user"
expect_status 403 "$base/api/apartment/101/info" --cookie "$nobody_user"
expect_status 403 "$base/api/apartment/101/info" --cookie "$accountant"

# Only accountants may read the fees of an apartment.
expect_status 200 "$base/api/apartment/101/fee" --cookie "$accountant"
expect_status 403 "$base/api/apartment/101/fee" --cookie "$admin"
expect_status 403 "$base/api/apartment/101/fee" --cookie "$alice_user"
expect_status 401 "$base/api/apartment/101/fee"
