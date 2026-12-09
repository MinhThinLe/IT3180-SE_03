{
  lib,
  buildNpmPackage,
}:

buildNpmPackage (finalAttrs: {
  pname = "bluemoon-frontend";
  version = "1.0.0";

  src = ./.;

  buildPhase = ''
  npm run build
  '';

  checkPhase = ''
  npm run lint
  '';

  installPhase = ''
  mkdir -p $out/bin
  cp -r dist/* $out/bin/
  '';

  npmDepsHash = "sha256-dZk/8uAz4uWlJ63pgLRkn7yAntmMiFgt+hE9p97P1z0=";

  meta = {
    description = "Web UI for the bluemoon apartment complex management system";
    homepage = "https://github.com/MinhThinLe/IT3180-SE_03";
    license = lib.licenses.wtfpl;
    mainProgram = "index.html";
  };
})
