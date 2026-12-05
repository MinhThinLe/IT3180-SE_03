WWW_ROOT="/var/lib/bluemoon/www"

from_network=$(curl localhost:3030/flake.nix)
from_fs=$(cat flake.nix)

echo from network: $from_network
echo from filesys: $from_fs

received=$(curl localhost:3030/flake.nix | sha256sum -)
read_from_fs=$(cat $WWW_ROOT/flake.nix | sha256sum -)

echo Expected $read_from_fs
echo Received $received

if [ "$received" != "$read_from_fs" ]; then
    echo Wrong file served
    exit 1
fi
