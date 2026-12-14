{ inputs, pkgs, }:
pkgs.testers.runNixOSTest {
    name = "from-nixos";
    nodes = {
        node1 = { pkgs, ... }: {
            imports = [ inputs.self.nixosModules.default ];
            environment.systemPackages = with pkgs; [ curl sqlite ];

            services.bluemoon = {
                enable = true;
                settings = {
                    server = {
                        listen_address = "0.0.0.0:3030";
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
        node1.succeed("mkdir -p /var/lib/bluemoon/")
        node1.succeed("${./init-db.sh} ${../backend/bluemoon_database/sql/init_tables.sql} ${./test-data.sql}")
        node1.succeed("chmod 0644 /var/lib/bluemoon/test.db3")
        node1.succeed("chown -R bluemoon /var/lib/bluemoon/")

        start_all()

        node1.wait_for_unit("bluemoon")
        node1.wait_for_open_port(3030)

        output = node1.succeed("${./static-routes.sh} ${../frontend/index.html}")
        output = node1.succeed("${./fee-addition.sh}")
        output = node1.succeed("${./user-operations.sh} ${./utils.sh}")
        output = node1.succeed("${./apartment-listing.sh}")
        output = node1.succeed("${./resident-operations.sh} ${./utils.sh}")
        output = node1.succeed("${./vehicle-operations.sh} ${./utils.sh}")
        output = node1.succeed("${./fee-status.sh} ${./utils.sh}")
        output = node1.succeed("bash ${./resident-deletion.sh} ${./utils.sh}")
    '';
}
