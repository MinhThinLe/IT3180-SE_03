. $1

admin_cookie=$(sign-in "admin:password")

curl -f localhost:3030/api/user/new \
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

cookie=$(sign-in "John:password123")

role=$(curl -f localhost:3030/api/role \
    --cookie $cookie 2> /dev/null)

if [ "$role" != '{"role":"accountant"}' ]; then
    echo Not an accountant
    exit 1
fi

users=$(curl -f localhost:3030/api/users \
    --header "Content-Type: application/json" \
    --cookie "$admin_cookie" \
    --data '{ "username": "jo" }'
    )

if [ "$users" != '{"users":[{"belongs-to":null,"display-name":"John Bluemoon","role":"accountant","username":"John"}]}' ]; then
    echo Listing users failed
    echo $users
    exit 1
fi


curl -f localhost:3030/api/user/delete \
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


