# Backend Bluemoon

Backend viết bằng Rust, sử dụng Warp và SQLite. Cài Rust toolchain trước khi chạy.

## Cấu hình

Tạo `backend/config.local.toml` với cấu hình riêng của máy bạn. Ví dụ:

```toml
[server]
listen_address = "127.0.0.1:3030"

[database]
path = "data/bluemoon.db"

[users]
admin = "<SHA-256 của mật khẩu, mã hóa Base64>"
```

Đường dẫn database tương đối được tính từ thư mục đang chạy lệnh. `backend/data/` đã có `.gitkeep` để thư mục tồn tại trong checkout mới. Không commit `config.local.toml` hoặc file database cá nhân.

## Chạy backend và frontend

Mở terminal tại thư mục `backend`:

```powershell
cargo run -- --config-file .\config.local.toml
```

Mở địa chỉ trong `server.listen_address`, ví dụ `http://127.0.0.1:3030`. Backend phục vụ cả API và giao diện tĩnh từ `backend/static/`; không cần chạy Vite hoặc một tiến trình frontend riêng.

Khi chỉnh sửa frontend, build lại từ thư mục `frontend`:

```powershell
npm.cmd run build
```

## Kiểm tra backend

Chạy trong thư mục `backend`:

```bash
cargo fmt --check
cargo test
cargo clippy --all
```

Database mới tạo chưa có dữ liệu căn hộ, cư dân hoặc khoản thu. Các màn hình phụ thuộc dữ liệu nghiệp vụ chỉ hiển thị đầy đủ khi nhóm đã nạp dữ liệu tương ứng.
