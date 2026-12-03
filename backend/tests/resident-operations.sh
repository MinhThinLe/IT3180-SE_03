. $1 # Insanely hacky way to do imports 

cookie=$(sign-in "admin:password")
echo $cookie

curl -f localhost:3030/api/resident/new \
    --cookie "$cookie" \
    --header "Content-Type: application/json" \
    --data '{
        "name": "John Bluemoon",
        "gender": 0,
        "date-of-birth": 123123,
        "moved-in": 123123,
        "moved-out": 1231231,
        "apartment": 101
    }'

if [ $? != 0 ]; then
    echo Adding a resident failed
    exit 1
fi

curl -f localhost:3030/api/resident/new \
    --cookie "$cookie" \
    --header "Content-Type: application/json" \
    --data '{
        "name": "John Bluemoon",
        "gender": 2,
        "date-of-birth": 123123,
        "moved-in": 123123,
        "moved-out": 1231231,
        "apartment": 101
    }'

if [ $? == 0 ]; then
    echo Adding a resident with invalid gender should fail
    exit 1
fi

curl -f localhost:3030/api/resident/new \
    --cookie "$cookie" \
    --header "Content-Type: application/json" \
    --data '{
        "name": "John Bluemoon",
        "gender": 0,
        "date-of-birth": 123123,
        "moved-in": 123123,
        "moved-out": 1231231,
        "apartment": 404
    }'

if [ $? == 0 ]; then
    echo Adding a resident with invalid apartment id should fail
    exit 1
fi
