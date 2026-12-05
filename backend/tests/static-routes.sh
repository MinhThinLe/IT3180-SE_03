WWW_ROOT="/var/lib/bluemoon/www"

received=$(curl -f localhost:3030/flake.nix | sha256sum -)
read_from_fs=$(cat $WWW_ROOT/flake.nix | sha256sum -)

if [ "$received" != "$read_from_fs" ]; then
    echo Wrong file served
    exit 1
fi
