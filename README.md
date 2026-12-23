> Công cụ quản trị chung cư Bluemoon

# Chạy

Chuẩn bị
- 1 tệp cấu hình cho backend, để tạo, liên hệ tài liệu [sau](backend/README.md#Hướng-dẫn-cấu-hinh)
- 1 tệp cơ sở dữ liệu sqlite, để tạo, liên hệ tài liệu [sau](backend/README.md#Tạo-cơ-sở-dữ-liệu)
- [Docker](https://www.docker.com/) (nếu dùng phương pháp docker)
- [Nix](https://nixos.org/) (nếu dùng phương pháp nix)

## Phương pháp docker

```
docker run \
    -v /đường/dẫn/đến/thư/mục/CSDL/:/data/ \
    -v /đường/dẫn/đến/thư/mục/cấu/hình/:/config/ \ # Tùy chọn
    -p 3030:3030 \
    ghcr.io/minhthinle/bluemoon:latest
```

Hai cờ `-v` bên trên không thật sự cần thiết khi chạy dự án. Tuy nhiên, để hệ thống làm được gì đó hữu dụng, cần cờ `-v` đầu tiên để không bị mất cơ sở dữ liệu mỗi lần khởi động lại. Đây là cách thức hoạt động của docker, không phải một lỗi cũng như sai sót thiết kế.

Cờ `-v` thứ 2 là tùy chọn, dành cho trường hợp bạn muốn thay đổi cấu hình của máy chủ (sẽ cần nếu bạn muốn tạo một tài khoản mặc định).

## Phương pháp Nix

### Chạy thử dự án

Xây dựng frontend với
```sh
nix build github:minhthinle/it3180-se_03#frontend
```

Thư mục chứa frontend của dự án nên được đặt tại `./result`, viết một tệp cấu hình với khóa `server.frontend_path = "./result"`. Sau đó, chạy lệnh

```
nix run github:minhthinle/it3180-se_03#backend -- --config-file ./tệp-cấu-hình-trên.toml
```

### Cài đặt dự án

Nếu vì lý do gì đó mà bạn muốn cài đặt dự án này, thêm dòng sau vào `flake.nix` của bạn.

```nix
# flake.nix
{
    inputs = {
        bluemoon = {
            url = "github:minhthinle/it3180-se_03";
            inputs.nixpkgs.follows = "nixpkgs";
        };
    };
}
```

Sau đó, import module nixos của dự án với

```nix
# flake.nix
{
    outputs = { self, bluemoon, nixpkgs }: {
        nixosConfiguration.your-host = nixpkgs.lib.nixosSystem {
            modules = [
                bluemoon.nixosModules.default
            ];
        };
    };
}
```

Và sau đó, cấu hình dự án với

```nix
# configuration.nix
{
    services.bluemoon = {
        enable = true;
        # Các cấu hình còn lại ở đây
    };
}
```

## Thủ công

**Chuẩn bị**:
- [NodeJS](https://nodejs.org/en) (hoặc là đọc file `frontend/build.mjs` và thực hiện nó thủ công)
- [Rust toolchain](https://rustup.rs/) (chúa phù hộ nếu bạn dùng Windows, I love installing an ENTIRE FUCKING IDE for a LINKER, how could you tell?)

Bước 1: Build frontend với `npm run build` ở thư mục `frontend`.\
Bước 2: Thay `frontend_path` trong tệp cấu hình thành đường dẫn đến `frontend/dist`.\
Bước 3: Chạy dự án với `cargo run -- --config-file (tệp cấu hình)` ở thư mục `backend`.

# Công nghệ sử dụng

- Frontend: HTML, CSS và JavaScript thuần túy.
- Backend: [Rust](https://rust-lang.org) và [Tokio](https://tokio.rs).
- Cơ sở dữ liệu: [SQLite](https://sqlite.org).
- Đóng gói dự án: [Docker](https://docker.com) và [Nix](https://nixos.org).

**Fun fact**: Docker image của dự án được xây dựng bằng Nix, đó là lý do mà bạn không hề thấy `Dockerfile` trong bất cứ thư mục con nào của dự án. [Nix là công cụ xây dựng docker image tốt hơn Docker](https://xeiaso.net/talks/2024/nix-docker-build/)

# Tài liệu

- [Frontend](frontend/README.md)
- [Hướng dẫn build frontend](docs/frontend-setup.md)
- [Backend](backend/README.md)
