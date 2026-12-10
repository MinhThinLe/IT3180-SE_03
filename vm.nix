{ inputs, pkgs, ... }: {
    imports = [ inputs.self.nixosModules.default ];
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
    boot.kernelPackages = pkgs.linuxPackages_latest;
    boot.loader.systemd-boot.enable = true;

    fileSystems."/" = {
        device = "/dev/disk/by-label/vm-root";
        fsType = "ext4";
    };

    networking.firewall.enable = false;
    # virtualisation.vmVariant = {
    #     virtualisation = {
    #         memorySize = 2048;
    #         cores = 2;
    #         graphics = false;
    #     };
    # };

    virtualisation.vmVariant.virtualisation = {
        memorySize = 2048;
        cores = 2;
        graphics = false;
        forwardPorts = [
            {
                from = "host";
                host.port = 3030;
                guest.port = 3030;
            }
        ];
    };

    users.groups.admin = { };

    users.users.admin = {
        isNormalUser = true;
        extraGroups = [ "wheel" ];
        password = "admin";
        group = "admin";
    };

    systemd.tmpfiles.rules = [
        "d /var/lib/muon 777 muon muon -"
    ];

    system.stateVersion = "26.11";
}
