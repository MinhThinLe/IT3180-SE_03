received=$(curl localhost:3030/ | sha256sum -)
read_from_fs=$(cat $1/index.html | sha256sum -)

echo Expected $read_from_fs
echo Received $received

if [ "$received" != "$read_from_fs" ]; then
    echo Wrong file served
    exit 1
fi
