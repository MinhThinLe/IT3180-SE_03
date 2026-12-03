# Bluemoon – Hệ thống quản lý chung cư

Ứng dụng quản lý chung cư Bluemoon. Frontend sử dụng HTML, CSS và JavaScript thuần; backend sử dụng Rust, Warp và SQLite.

## Cấu trúc

- `frontend/`: mã nguồn giao diện và script build.
- `backend/static/`: bản frontend tĩnh được backend phục vụ.
- `backend/src/`, `backend/bluemoon_database/`: backend và database layer của nhóm.

## Chạy ứng dụng trên Windows

1. Tạo `backend/config.local.toml` theo cấu hình môi trường của bạn. Không commit file này.
2. Thư mục `backend/data/` đã có `.gitkeep` để tồn tại sau khi checkout.
3. ZIP đã có sẵn `backend/static`. Nếu bạn sửa frontend, mở PowerShell tại `frontend` và build lại:

   ```powershell
   npm.cmd run build
   ```

4. Mở PowerShell tại `backend` và chạy:

   ```powershell
   cargo run -- --config-file .\config.local.toml
   ```

5. Mở địa chỉ được khai báo trong cấu hình, ví dụ `http://127.0.0.1:3030`.

Frontend và API được phục vụ cùng origin; không cần chạy Vite hoặc mở terminal frontend riêng.

## Backend

Các route API, xác thực, phân quyền, lớp database và nghiệp vụ backend được giữ từ mã nguồn `Bluemoon-complex` mới nhất. Phần tích hợp giao diện chỉ bổ sung route phục vụ các file trong `backend/static/`.

## Lưu ý dữ liệu và cấu hình

- Không đưa `backend/config.local.toml`, `backend/data/*.db` hoặc file môi trường riêng lên GitHub.
- Cơ sở dữ liệu rỗng không tự có dữ liệu căn hộ/cư dân; các chức năng phụ thuộc dữ liệu cần được nhóm nạp dữ liệu theo quy trình backend.
- Tài khoản cư dân cần được liên kết với hồ sơ cư dân (`belongs-to`) để tra cứu căn hộ của tài khoản hoạt động.
