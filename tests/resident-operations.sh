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
        "relation": "asdfas",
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
        "relation": "owner",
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
        "relation": "owner",
        "moved-out": 1231231,
        "apartment": 404
    }'

if [ $? == 0 ]; then
    echo Adding a resident with invalid apartment id should fail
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
        "relation": "asdasd",
        "moved-out": 1231231,
        "apartment": 101
    }'

if [ $? == 0 ]; then
    echo Adding a second resident with invalid relation should fail
    exit 1
fi

john=$(
    curl -f localhost:3030/api/resident/1/info \
        --cookie "$cookie"
)
expected='{"name":"John Bluemoon","citizen-id":null,"gender":0,"date-of-birth":123123,"moved-in":123123,"moved-out":1231231,"relation":"owner"}'

if [[ $john != $expected ]]; then
    echo Reading user failed, should be
    echo $expected
    echo got
    echo $john
fi
