# Build frontend Bluemoon

Frontend sử dụng HTML, CSS và JavaScript thuần, không cần Vite hoặc thư viện npm runtime.

## 1. Build giao diện

Mở terminal tại thư mục `frontend`:

```powershell
npm.cmd run build
```

Lệnh tạo/cập nhật các file tĩnh trong `backend/static/`. Khi chỉnh sửa `frontend/index.html`, `frontend/src/` hoặc `frontend/public/`, chạy lại lệnh này để cập nhật bản build.

`backend/static/` được thêm vào `backend/.gitignore`. Không đưa các file trong thư mục này vào commit; chỉ commit mã nguồn trong `frontend/`.

## 2. Chạy ứng dụng

Nhánh backend hiện tại chưa có bộ phục vụ file tĩnh. Để mở giao diện từ cùng địa chỉ backend, cần tích hợp thay đổi backend hỗ trợ cấu hình `server.frontend_path` trong PR riêng. PR chuyển frontend này không thay đổi mã nguồn backend.

Sau khi hỗ trợ đó được tích hợp, cấu hình `server.frontend_path` trỏ tới `static` nếu backend được khởi chạy từ thư mục `backend`.

## 3. Kết nối API

Frontend gọi các API hiện có tại `/api/*` và dùng cookie phiên `Session-Token`. Chức năng và quyền thực tế vẫn phụ thuộc vào API và dữ liệu hiện có trong backend.
