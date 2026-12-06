. $1

cookie=$(sign-in "admin:password")

curl -f localhost:3030/api/vehicle/request/new \
    --cookie "$cookie" \
    --header "Content-Type: application/json" \
    --data '{
        "apartment": 101,
        "type": "motorbike",
        "license-plate": "random bullshits here",
        "brand": "idk man",
        "manufactured-year": 2013
    }'

if [ $? != 0 ]; then
    echo Adding a vehicle failed
    exit 1
fi

curl -f localhost:3030/api/vehicle/request/new \
    --cookie "$cookie" \
    --header "Content-Type: application/json" \
    --data '{
        "apartment": 201,
        "type": "motorbike",
        "license-plate": "random bullshits here",
        "brand": "idk man",
        "manufactured-year": 2013
    }'

if [ $? == 0 ]; then
    echo Adding a vehicle for an invalid apartment should fail
    exit 1
fi

curl -f localhost:3030/api/vehicle/request/new \
    --cookie "$cookie" \
    --header "Content-Type: application/json" \
    --data '{
        "apartment": 101,
        "type": "non-existent",
        "license-plate": "random bullshits here",
        "brand": "idk man",
        "manufactured-year": 2013
    }'

if [ $? == 0 ]; then
    echo Adding a vehicle type that doesnt exist should fail
    exit 1
fi

vehicles=$(curl -f localhost:3030/api/vehicle/requests --cookie "$cookie")
if [ "$vehicles" != '{"requests":[]}' ]; then
    echo Vehicle requests added by an admin should be approved automatically
    exit 1
fi

curl -f localhost:3030/api/vehicle/request/approve \
    --cookie "$cookie" \
    --header "Content-Type: application/json" \
    --data '{
        "id": 1,
        "approve": false
    }'

if [ $? != 0 ]; then
    echo Deleting a vehicle failed
    exit 1
fi

curl -f localhost:3030/api/vehicle/request/approve \
    --cookie "$cookie" \
    --header "Content-Type: application/json" \
    --data '{
        "id": 1,
        "approve": false
    }'

if [ $? == 0 ]; then
    echo Deleting a vehicle twice should fail
    exit 1
fi
