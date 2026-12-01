session_token=$(
    curl localhost:3030 \
        -H "Authorization: Basic YWRtaW46cGFzc3dvcmQK" \
        -i 2> /dev/null | grep "Session-Token"
    )

if [[ $session_token == "" ]]; then
    echo Server down
    exit 1
fi

admin_cookie=$(echo $session_token | sed "s/set-cookie: //" | tr -d '[:space:]')

curl -f localhost:3030/api/new/user \
    --cookie "$admin_cookie" \
    --header "Content-Type: application/json" \
    --data '{
        "username": "John",
        "display-name": "John Bluemoon",
        "password": "password123",
        "role": "accountant"
    }' \
    2> /dev/null

if [ $? != 0 ]; then
    echo Adding another user failed
    exit 1
fi

credential=$(echo "John:password123" | base64 -)

session_token=$(
    curl localhost:3030 \
        -H "Authorization: Basic $credential" \
        -i 2> /dev/null | grep "Session-Token"
    )

if [ $? != 0 ]; then
    echo Failed to sign in with the new account
    exit 1
fi

if [[ $session_token == "" ]]; then
    echo Server down
    exit 1
fi

cookie=$(echo $session_token | sed "s/set-cookie: //" | tr -d '[:space:]')

role=$(curl -f localhost:3030/api/role \
    --cookie $cookie 2> /dev/null)

if [ "$role" != '{"role":"accountant"}' ]; then
    echo Not an accountant
    exit 1
fi

users=$(curl -f localhost:3030/api/users \
    --header "Content-Type: application/json" \
    --cookie "$admin_cookie" \
    --data '{ "username": "jo" }' \
    -X GET)

if [ "$users" != '{"users":[{"belongs-to":null,"display-name":"John Bluemoon","role":"accountant","username":"John"}]}' ]; then
    echo Listing users failed
    echo $users
    exit 1
fi


curl -f localhost:3030/api/delete/user \
    --cookie "$admin_cookie" \
    --header "Content-Type: application/json" \
    --data '{ "username": "John" }' \
    -X DELETE

if [ $? != 0 ]; then
    echo Deleting a user failed
    exit 1
fi

curl -f localhost:3030/api/role \
    --cookie $cookie 2> /dev/null

if [ $? == 0 ]; then 
    echo User was deleted, cookie should be invalidated
    exit 1
fi
