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
                        frontend_path = "/var/lib/bluemoon/assets/";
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
        node1.succeed("chown bluemoon /var/lib/bluemoon/test.db3")
        start_all()

        node1.wait_for_unit("bluemoon-backend")
        node1.wait_for_open_port(3030)

        output = node1.succeed("${../tests/fee-addition.sh}")
        output = node1.succeed("${../tests/user-operations.sh}")
        output = node1.succeed("${../tests/apartment-listing.sh}")
        output = node1.succeed("${../tests/resident-operations.sh} ${../tests/utils.sh}")
    '';
}
