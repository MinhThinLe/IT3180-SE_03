# Bluemoon backend

## Phát triển

Công cụ sử dụng

LSP: [Rust analyzer](https://rustup.rs)\
Formatter: [Rustfmt](https://rustup.rs)\
Linter: [Clippy](https://rustup.rs)

## Hướng dẫn chạy

Bước 0: Cài đặt Rust toolchain tại [rustup](https://rustup.rs/)
Bước 0.5: Cài đặt SQLite (nếu bạn không dùng Windows)
Bước 1: `cargo run` (sẽ lỗi do không có tệp cấu hình, đọc tiếp để biết cách tạo nó)
Bước 2: Lợi nhuận

## Hướng dẫn cấu hình 

Bước 0: Tạo 1 file bất kỳ có (hoặc không có, chỉ giúp cho editor của bạn có thể tô màu cú pháp) đuôi .toml có cấu trúc sau.

Từ thư mục gốc của dự án, tạo file `backend/config.local.toml` với nội dung sau. Thay giá trị trong dấu `<...>` bằng mã băm của mật khẩu bạn chọn theo [hướng dẫn tạo tài khoản](docs/authentication-guide.md):

```toml
[server]
listen_address = "0.0.0.0:3030" # Địa chỉ:cổng
frontend_path = "./path/to/frontend/dir" # Đường dẫn đến thư mục chứa tài nguyên frontend

[database]
path = "./bluemoon.db" # Đường dẫn đến cơ sở dữ liệu, sẽ được tự động tạo

[users]
# Tùy chọn, tuy nhiên, nếu cơ sở dữ liệu không chứa người dùng nào (chạy lần đầu), bạn sẽ không có cách nào truy cập vào dịch vụ.
admin = "hashed, trust" # Mật khẩu đã băm bằng SHA256 và mã hóa với Base64, đọc tiếp để biết cách khởi tạo giá trị này.
```

Để có giá trị mật khẩu đã hash, liên hệ tài liệu [sau](docs/authentication-guide.md)\
TLDR:

Linux:
```sh
printf "password" | openssl sha256 -binary | base64 -
```

Windows:
```powershell
$demoPassword = "password"
$sha256 = [Security.Cryptography.SHA256]::Create()
[Convert]::ToBase64String($sha256.ComputeHash([Text.Encoding]::UTF8.GetBytes($demoPassword)))
```

Thay `password` bằng mật khẩu của bạn

---

Sau khi đã có tệp cấu hình, cung cấp nó cho máy chủ bằng cách viết tệp này vào `/etc/bluemoon/config.toml`. Trường hợp bạn không dùng hệ điều hành tuân theo FHS, hoặc chỉ đơn giản là không muốn phải viết vào cấu hình hệ thống, sử dụng cờ `--config-file`.

```sh
cargo run -- --config-file (tệp vừa tạo)
```

## Tạo cơ sở dữ liệu

Dự án **có** tự động tạo cơ sở dữ liệu nếu như không phát hiện tệp này ở đường dẫn đã định. Tuy nhiên, do các thông tin như loại căn hộ và các căn hộ không thay đổi trong suốt quá trình vận hành của sản phẩm, các API để tạo các dữ liệu này không được cài đặt. Để thêm dữ liệu căn hộ vào cơ sở dữ liệu, thực hiện câu lệnh sau.

```sh
sqlite3 database.db3 < apartment-data.sql
````

với `database.db3` là tệp cơ sở dữ liệu của bạn và `apartment-data` là tệp sql chứa dữ liệu mẫu. Đọc file [này](../tests/test-data.sql) để biết cấu trúc của file này.
