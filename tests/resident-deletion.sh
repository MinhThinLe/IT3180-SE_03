#!/usr/bin/env bash
# Run against an isolated backend with apartment 102.
# Usage: bash tests/resident-deletion.sh tests/utils.sh
set -euo pipefail
source "$1"
checks=0
admin_cookie=$(sign-in "admin:password")

request() {
    local method=$1 path=$2 cookie=$3 expected=$4 body=${5:-}
    local result code
    local args=(-sS --request "$method" --write-out $'\n%{http_code}')
    if [[ -n $cookie ]]; then args+=(--cookie "$cookie"); fi
    if [[ -n $body ]]; then args+=(--header 'Content-Type: application/json' --data "$body"); fi
    result=$(curl "${args[@]}" "$HOST_URL$path")
    code=${result##*$'\n'}
    RESPONSE=${result%$'\n'*}
    if [[ $code != "$expected" ]]; then
        printf '%s %s: expected %s, got %s: %s\n' "$method" "$path" "$expected" "$code" "$RESPONSE" >&2
        exit 1
    fi
    checks=$((checks + 1))
}

request POST /api/resident/new "$admin_cookie" 200 \
    '{"name":"Deletion test","gender":0,"date-of-birth":0,"moved-in":0,"apartment":102,"relation":"owner"}'
request GET /api/apartment/102/info "$admin_cookie" 200
resident_id=$(printf '%s' "$RESPONSE" | sed -n 's/.*"residents":\[\([^]]*\)\].*/\1/p' | awk -F, '{print $NF}')
[[ $resident_id =~ ^[0-9]+$ ]]
body="{\"id\":$resident_id}"

request DELETE /api/resident/delete 'Session-Token=invalid' 401 "$body"
request DELETE /api/resident/delete "$admin_cookie" 404 '{"id":4294967295}'

request POST /api/user/new "$admin_cookie" 201 \
    '{"username":"delete_accountant","display-name":"Accountant","password":"password","role":"accountant"}'
accountant_cookie=$(sign-in 'delete_accountant:password')
request DELETE /api/resident/delete "$accountant_cookie" 403 "$body"

for username in delete_online delete_offline; do
    request POST /api/user/new "$admin_cookie" 201 \
        "{\"username\":\"$username\",\"display-name\":\"Deletion test\",\"password\":\"password\",\"role\":\"resident\",\"belongs-to\":$resident_id}"
done
resident_cookie=$(sign-in 'delete_online:password')
request DELETE /api/resident/delete "$resident_cookie" 403 "$body"
request GET "/api/resident/$resident_id/info" "$admin_cookie" 200

# Pending and approved vehicles both block deletion without changing accounts or sessions.
request POST /api/vehicle/request/new "$resident_cookie" 200 \
    '{"apartment":102,"type":"motorbike","license-plate":"DELETE-148","brand":"Test","manufactured-year":2020}'
request GET /api/vehicle/requests "$admin_cookie" 200
vehicle_id=$(printf '%s' "$RESPONSE" | grep -o '"id":[0-9]*' | tail -n 1 | cut -d: -f2)
[[ $vehicle_id =~ ^[0-9]+$ ]]
for approved in false true; do
    if [[ $approved == true ]]; then
        request POST /api/vehicle/request/approve "$admin_cookie" 200 "{\"id\":$vehicle_id,\"approve\":true}"
    fi
    request DELETE /api/resident/delete "$admin_cookie" 204 "$body"
    request GET "/api/resident/$resident_id/info" "$admin_cookie" 200
    request GET /api/role "$resident_cookie" 200
    for username in delete_online delete_offline; do
        request POST /api/users "$admin_cookie" 200 "{\"username\":\"$username\"}"
        [[ $RESPONSE == *"\"username\":\"$username\""* ]]
    done
done
request GET /api/vehicles/102 "$admin_cookie" 200
[[ $RESPONSE == *'DELETE-148'* ]]
request POST /api/vehicle/request/approve "$admin_cookie" 200 "{\"id\":$vehicle_id,\"approve\":false}"
request DELETE /api/resident/delete "$admin_cookie" 204 "$body"
[[ -z $RESPONSE ]]
request GET "/api/resident/$resident_id/info" "$admin_cookie" 404
request DELETE /api/resident/delete "$admin_cookie" 404 "$body"
request GET /api/role "$resident_cookie" 401
for username in delete_online delete_offline; do
    request POST /api/users "$admin_cookie" 200 "{\"username\":\"$username\"}"
    [[ $RESPONSE == '{"users":[]}' ]]
    code=$(curl -sS -o /dev/null -w '%{http_code}' "$HOST_URL/api" --user "$username:password")
    [[ $code == 403 ]]
done

# Deleting a resident without an account must also succeed.
request POST /api/resident/new "$admin_cookie" 200 \
    '{"name":"No account","gender":1,"date-of-birth":0,"moved-in":0,"apartment":102,"relation":"owner"}'
request GET /api/apartment/102/info "$admin_cookie" 200
resident_id=$(printf '%s' "$RESPONSE" | sed -n 's/.*"residents":\[\([^]]*\)\].*/\1/p' | awk -F, '{print $NF}')
request DELETE /api/resident/delete "$admin_cookie" 204 "{\"id\":$resident_id}"
request GET /api/role "$accountant_cookie" 200
request DELETE /api/user/delete "$admin_cookie" 204 '{"username":"delete_accountant"}'
printf 'Resident deletion: %s HTTP checks passed\n' "$checks"
