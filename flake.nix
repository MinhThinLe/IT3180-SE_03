{
    description = "A multi-threaded static HTTP server written in Rust";

    inputs = {
        nixpkgs.url = "github:nixos/nixpkgs?ref=nixos-unstable";
    };

    outputs = inputs: {
        devShells = builtins.mapAttrs (system: pkgs: {
            default = (import ./shell.nix) pkgs;
        }) inputs.nixpkgs.legacyPackages;

        packages = builtins.mapAttrs (system: pkgs: {
            backend = pkgs.callPackage ./backend/package.nix { };
            frontend = pkgs.callPackage ./frontend/package.nix { };
        }) inputs.nixpkgs.legacyPackages;

        nixosModules.default = { pkgs, ... }: {
            imports = [ ./nix/nixos-module.nix ];
            services.bluemoon.backendPackage = inputs.self.packages.${pkgs.stdenv.hostPlatform.system}.backend;
            services.bluemoon.frontendPackage = inputs.self.packages.${pkgs.stdenv.hostPlatform.system}.frontend;
        };

        checks = builtins.mapAttrs (system: pkgs: {
            default = (import ./tests/test.nix { inherit inputs pkgs; });
        }) inputs.nixpkgs.legacyPackages;
    };
}
