#!/usr/bin/env bash
# Run against an isolated backend with apartments 101 and 102 and no fees.
# Usage: FEE_TEST_HOST_URL=http://localhost:3030 bash tests/fee-status.sh tests/utils.sh
set -euo pipefail
source "$1"
HOST_URL=${FEE_TEST_HOST_URL:-http://localhost:3030}
checks=0
admin_cookie=$(sign-in "admin:password")

request() {
    local method=$1 path=$2 cookie=$3 expected=$4 body=${5:-}
    local result code
    local args=(-sS --request "$method" --write-out $'\n%{http_code}')
    if [[ -n $cookie ]]; then args+=(--cookie "$cookie"); fi
    if [[ -n $body ]]; then args+=(--header "Content-Type: application/json" --data "$body"); fi
    result=$(curl "${args[@]}" "$HOST_URL$path")
    code=${result##*$'\n'}
    RESPONSE=${result%$'\n'*}
    if [[ $code != "$expected" ]]; then
        printf '%s %s: expected %s, got %s: %s\n' "$method" "$path" "$expected" "$code" "$RESPONSE" >&2
        exit 1
    fi
    checks=$((checks + 1))
}

expect_json() {
    if [[ $RESPONSE != "$1" ]]; then
        printf 'Expected: %s\nReceived: %s\n' "$1" "$RESPONSE" >&2
        exit 1
    fi
}

cleanup() {
    for name in 'Status required' 'Status voluntary'; do
        curl -sS --request DELETE "$HOST_URL/api/fee/delete" --cookie "$admin_cookie" \
            --header 'Content-Type: application/json' --data "{\"name\":\"$name\"}" >/dev/null || true
    done
    for name in status_accountant status_resident status_unlinked; do
        curl -sS --request DELETE "$HOST_URL/api/user/delete" --cookie "$admin_cookie" \
            --header 'Content-Type: application/json' --data "{\"username\":\"$name\"}" >/dev/null || true
    done
}
trap cleanup EXIT

request POST /api/resident/new "$admin_cookie" 200 \
    '{"name":"Status resident","gender":0,"date-of-birth":0,"moved-in":0,"apartment":101}'
request GET /api/apartment/101/info "$admin_cookie" 200
resident_id=$(printf '%s' "$RESPONSE" | sed -n 's/.*"residents":\[\([^]]*\)\].*/\1/p' | awk -F, '{print $NF}')
[[ $resident_id =~ ^[0-9]+$ ]]
request POST /api/user/new "$admin_cookie" 201 \
    '{"username":"status_accountant","password":"password","display-name":"Status accountant","role":"accountant"}'
accountant_cookie=$(sign-in "status_accountant:password")
request POST /api/user/new "$admin_cookie" 201 \
    "{\"username\":\"status_resident\",\"password\":\"password\",\"display-name\":\"Status resident\",\"role\":\"resident\",\"belongs-to\":$resident_id}"
resident_cookie=$(sign-in "status_resident:password")
request POST /api/user/new "$admin_cookie" 201 \
    '{"username":"status_unlinked","password":"password","display-name":"Unlinked","role":"resident"}'
unlinked_cookie=$(sign-in "status_unlinked:password")

request GET /api/fee/status '' 400
request GET /api/fee/status 'Session-Token=invalid' 401
request GET /api/fee/status "$unlinked_cookie" 404
for cookie in "$admin_cookie" "$accountant_cookie" "$resident_cookie"; do
    request GET /api/fee/status "$cookie" 200
    expect_json '{"fees":[]}'
done
request POST /api/fee/new "$admin_cookie" 200 \
    '{"name":"Status required","amount":100,"optional":false,"due-on":1000,"for":[102,101,101]}'
request POST /api/fee/new "$admin_cookie" 200 \
    '{"name":"Status voluntary","amount":50,"optional":true,"due-on":2000,"for":[102]}'
request GET /api/fee/status "$admin_cookie" 200
expect_json '{"fees":[{"due_on":1000,"name":"Status required","optional":false,"paid_apartment_ids":[],"unpaid_apartment_ids":[101,102]},{"due_on":2000,"name":"Status voluntary","optional":true,"paid_apartment_ids":[],"unpaid_apartment_ids":[102]}]}'
request POST /api/fee/edit "$accountant_cookie" 200 \
    '{"name":"Status required","apartment-id":101,"paid":true}'
for cookie in "$admin_cookie" "$accountant_cookie"; do
    request GET /api/fee/status "$cookie" 200
    expect_json '{"fees":[{"due_on":1000,"name":"Status required","optional":false,"paid_apartment_ids":[101],"unpaid_apartment_ids":[102]},{"due_on":2000,"name":"Status voluntary","optional":true,"paid_apartment_ids":[],"unpaid_apartment_ids":[102]}]}'
done
request GET /api/fee/status "$resident_cookie" 200
expect_json '{"fees":[{"due_on":1000,"name":"Status required","optional":false,"paid_apartment_ids":[101],"unpaid_apartment_ids":[]}]}'
request GET '/api/fee/status?apartment-id=102' "$resident_cookie" 200
expect_json '{"fees":[{"due_on":1000,"name":"Status required","optional":false,"paid_apartment_ids":[101],"unpaid_apartment_ids":[]}]}'
request POST /api/fee/edit "$resident_cookie" 403 \
    '{"name":"Status required","apartment-id":101,"paid":false}'
request POST /api/fee/edit "$accountant_cookie" 200 \
    '{"name":"Status required","apartment-id":102,"paid":true}'
request POST /api/fee/edit "$accountant_cookie" 200 \
    '{"name":"Status voluntary","apartment-id":102,"paid":true}'
request GET /api/fee/status "$admin_cookie" 200
expect_json '{"fees":[{"due_on":1000,"name":"Status required","optional":false,"paid_apartment_ids":[101,102],"unpaid_apartment_ids":[]},{"due_on":2000,"name":"Status voluntary","optional":true,"paid_apartment_ids":[102],"unpaid_apartment_ids":[]}]}'
request POST /api/fee/edit "$accountant_cookie" 200 \
    '{"name":"Status required","apartment-id":101,"paid":false}'
request GET /api/fee/status "$resident_cookie" 200
expect_json '{"fees":[{"due_on":1000,"name":"Status required","optional":false,"paid_apartment_ids":[],"unpaid_apartment_ids":[101]}]}'
request DELETE /api/fee/delete "$admin_cookie" 200 '{"name":"Status required"}'
request GET /api/fee/status "$resident_cookie" 200
expect_json '{"fees":[]}'
request DELETE /api/fee/delete "$admin_cookie" 200 '{"name":"Status voluntary"}'
request GET /api/fee/status "$admin_cookie" 200
expect_json '{"fees":[]}'
printf 'PASS: %s HTTP checks for fee status, payment updates and Resident apartment isolation\n' "$checks"
