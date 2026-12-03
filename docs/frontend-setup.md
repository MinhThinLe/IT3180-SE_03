# Hướng dẫn build và chạy frontend Bluemoon

Frontend sử dụng HTML, CSS và JavaScript thuần. Không dùng React, Vite hoặc thư viện npm runtime.

## Build giao diện

Cần Node.js khi chỉnh sửa frontend và muốn cập nhật bản tĩnh do backend phục vụ. Tại thư mục `frontend`, chạy:

```powershell
npm.cmd run build
```

Script `build.mjs` sao chép `frontend/index.html`, `frontend/src/` và favicon vào `backend/static/`. Không cần `npm install` hoặc `npm ci` vì dự án không có package runtime.

## Chạy ứng dụng

ZIP đã có sẵn `backend/static`. Tạo `backend/config.local.toml` theo môi trường của bạn, sau đó mở PowerShell tại thư mục `backend`:

```powershell
cargo run -- --config-file .\config.local.toml
```

Truy cập địa chỉ `server.listen_address` trong file cấu hình, ví dụ `http://127.0.0.1:3030`.

Frontend gọi API cùng origin tại `/api/*` và sử dụng cookie phiên `Session-Token`. Không cần cấu hình CORS hoặc chạy Vite riêng.

## Các file frontend chính

- `frontend/index.html`: điểm vào giao diện.
- `frontend/src/main.js`: giao diện, điều hướng, tương tác và xử lý biểu mẫu.
- `frontend/src/api.js`: gọi API backend.
- `frontend/src/styles.css`: giao diện responsive.
- `frontend/build.mjs`: sao chép frontend sang `backend/static/`.

## Lưu ý

`backend/config.local.toml` và dữ liệu cá nhân trong `backend/data/` không được commit. Backend vẫn là nơi thực thi xác thực và phân quyền; frontend chỉ điều khiển cách hiển thị và gửi yêu cầu.
