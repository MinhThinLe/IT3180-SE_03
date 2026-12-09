{
    dockerTools,
    backend,
    frontend,
    bash,
}:
let
    defaultConfig = ''
        [server]
        listen_address = "0.0.0.0:3030"
        frontend_path = "/www"
        [database]
        path = "/data/database.db3"
        [users]
    '';
in

dockerTools.buildImage {
    name = "bluemoon";
    tag = "latest";

    copyToRoot = [
        backend
        bash
    ];

    runAsRoot = ''
        mkdir -p /www
        mkdir -p /config
        cp -r ${frontend}/bin/* /www
        echo '${defaultConfig}' > /config/config.toml
    '';

    config = {
        Cmd = [
            "/bin/backend"
            "--config-file"
            "/config/config.toml"
        ];
        WorkingDir = "/data";
        Volumes = {
            "/data" = { };
            "/config" = { };
        };
    };
}
