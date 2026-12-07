{ inputs, pkgs, }:
pkgs.testers.runNixOSTest {
    name = "from-nixos";
    nodes = {
        node1 = { pkgs, ... }: {
            imports = [ inputs.self.nixosModules.default ];
            environment.systemPackages = [ pkgs.curl ];

            services.bluemoon-backend = {
                enable = true;
                settings = {
                    server = {
                        listen_address = "0.0.0.0:3030";
                        frontend_path = "/var/lib/bluemoon/www/";
                    };
                    database = {
                        path = "/var/lib/bluemoon/test.db3";
                    };
                    users = {
                        admin = "XohImNooBHFR0OVvjcYpJ3NgPQ1qq73WKhHvch0VQtg=";
                    };
                };
            };
        };
    };

    testScript = ''
        node1.succeed("cp ${../tests/test-db.db3} /var/lib/bluemoon/test.db3")
        node1.succeed("chmod 0644 /var/lib/bluemoon/test.db3")

        node1.succeed("mkdir -p /var/lib/bluemoon/www")
        node1.succeed("cp ${../flake.nix} /var/lib/bluemoon/www/flake.nix")
        node1.succeed("chown -R bluemoon /var/lib/bluemoon/")

        start_all()

        node1.wait_for_unit("bluemoon-backend")
        node1.wait_for_open_port(3030)

        output = node1.succeed("${../tests/static-routes.sh}")
        output = node1.succeed("${../tests/fee-addition.sh}")
        output = node1.succeed("${../tests/user-operations.sh} ${../tests/utils.sh}")
        output = node1.succeed("${../tests/apartment-listing.sh}")
        output = node1.succeed("${../tests/resident-operations.sh} ${../tests/utils.sh}")
        output = node1.succeed("${../tests/vehicle-operations.sh} ${../tests/utils.sh}")
        node1.succeed("${pkgs.sqlite}/bin/sqlite3 /var/lib/bluemoon/test.db3 'insert into Apartments (id, area, type_id) select 102, area, type_id from Apartments where id = 101;'")
        output = node1.succeed("${../tests/fee-status.sh} ${../tests/utils.sh}")
    '';
}
