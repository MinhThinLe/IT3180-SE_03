HOST_URL=localhost:3030

# Signs in to the server, accepts credential as a string string in the form of "username:password"
sign-in() {
    credential=$(echo "$1" | base64 -)
    session_token=$(
        curl -if $HOST_URL \
            --header "Authorization: Basic $credential" \
            2> /dev/null \
        | grep "Session-Token"
    )
    if [[ $session_token == "" ]]; then
        echo Server down
        exit 1
    fi

    cookie=$(echo $session_token | sed "s/set-cookie: //" | tr -d '[:space:]')
    printf $cookie
}
