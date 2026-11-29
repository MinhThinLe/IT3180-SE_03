session_token=$(
    curl localhost:3030 \
        -H "Authorization: Basic YWRtaW46cGFzc3dvcmQK" \
        -i 2> /dev/null | grep "Session-Token"
    )

if [[ $session_token == "" ]]; then
    echo Server down
    exit 1
fi

cookie=$(echo $session_token | sed "s/set-cookie: //" | tr -d '[:space:]')

curl -f localhost:3030/api/new/fee \
    --cookie "$cookie" \
    --header "Content-Type: application/json" \
    --data '{
        "amount": 1234,
        "optional": true,
        "name": "Test fee",
        "due-on": 12315415
    }'

if [ $? != 0 ]; then
    echo Adding fee failed
    exit 1
fi

curl -f localhost:3030/api/edit/fee \
    --cookie "$cookie" \
    --header "Content-Type: application/json" \
    --data '{
        "name": "Test fee",
        "apartment-id": 101,
        "paid": true
    }'

if [ $? == 0 ]; then
    echo Editing fee as Admin should not be possible
    exit 1
fi

curl -f localhost:3030/api/delete/fee \
    --cookie "$cookie" \
    --header "Content-Type: application/json" \
    --data '{ "name": "Test fee" }' \
    -X DELETE

if [ $? != 0 ]; then
    echo Delete fee failed
    exit 1
fi

exit 0
