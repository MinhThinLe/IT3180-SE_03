{
    description = "A multi-threaded static HTTP server written in Rust";

    inputs = {
        nixpkgs.url = "github:nixos/nixpkgs?ref=nixos-unstable";
    };

    outputs = inputs: {
        devShells = builtins.mapAttrs (system: pkgs: {
            default = (import ./shell.nix) pkgs;
        }) inputs.nixpkgs.legacyPackages;

        packages = builtins.mapAttrs (system: pkgs: rec {
            backend = pkgs.callPackage ./backend/package.nix { };
            frontend = pkgs.callPackage ./frontend/package.nix { };
            default = pkgs.callPackage ./default.nix { inherit backend frontend; };
        }) inputs.nixpkgs.legacyPackages;

        nixosModules.default =
            { pkgs, ... }:
            let
                packages = inputs.self.packages.${pkgs.stdenv.hostPlatform.system};
            in
            {
                imports = [ ./nix/nixos-module.nix ];
                services.bluemoon = {
                    backendPackage = packages.backend;
                    frontendPackage = packages.frontend;
                };
            };

        checks = builtins.mapAttrs (system: pkgs: {
            default = (import ./tests/test.nix { inherit inputs pkgs; });
        }) inputs.nixpkgs.legacyPackages;
    };
}
