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

message=$(
    curl -f localhost:3030/api/apartments/1 \
        --cookie "$admin_cookie"
)

echo $message

if [ $message != '{"apartments":[{"area":50.0,"id":101,"residents":[],"service-rate":5000,"type":"Standard"},{"area":55.0,"id":102,"residents":[],"service-rate":5000,"type":"Standard"}]}' ]; then
    echo Wrong apartment data
    exit 1
fi
