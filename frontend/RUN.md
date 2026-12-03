# Chạy Bluemoon từ mã nguồn

ZIP đã bao gồm frontend build tại `backend/static`. Luồng chạy thông thường chỉ cần một tiến trình backend.

## 1. Cấu hình

Tạo `backend/config.local.toml` với cấu hình của máy bạn. Ví dụ cấu trúc:

```toml
[server]
listen_address = "127.0.0.1:3030"

[database]
path = "data/bluemoon.db"

[users]
admin = "HASH_SHA256_BASE64"
```

Thay giá trị mẫu bằng thông tin cấu hình thực tế. Không commit `config.local.toml`. Thư mục `backend/data/` đã có `.gitkeep` để SQLite có thể tạo file database khi đường dẫn cấu hình là `data/bluemoon.db`.

## 2. Chạy backend và frontend

Mở PowerShell tại thư mục `backend`:

```powershell
cargo run -- --config-file .\config.local.toml
```

Truy cập địa chỉ khai báo trong `listen_address`, ví dụ:

```text
http://127.0.0.1:3030
```

Backend phục vụ giao diện và API cùng một địa chỉ. Không cần chạy Vite hoặc terminal frontend thứ hai.

## 3. Khi chỉnh sửa frontend

Node.js chỉ cần khi muốn build lại giao diện. Mở terminal tại thư mục `frontend`, chạy:

```powershell
npm.cmd run build
```

Lệnh này cập nhật `backend/static`. Khởi động lại backend nếu đang chạy và tải lại trang trình duyệt.

## 4. Vai trò và phạm vi

- **Admin:** tổng quan, quản lý khoản thu, căn hộ và tài khoản.
- **Accountant (Kế toán):** tổng quan, căn hộ và sổ khoản thu.
- **Resident (Cư dân):** tổng quan và thông tin căn hộ được liên kết với tài khoản.

Backend tiếp tục chịu trách nhiệm xác thực và phân quyền. Các chức năng cần dữ liệu căn hộ/cư dân chỉ hoạt động đầy đủ khi database có dữ liệu tương ứng.
