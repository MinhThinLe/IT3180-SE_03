# Bluemoon – Frontend

Frontend được viết bằng HTML, CSS và JavaScript thuần; không sử dụng React hoặc Vite.

## Cấu trúc

- `index.html`: điểm vào ứng dụng.
- `src/main.js`: giao diện, điều hướng và các thao tác.
- `src/api.js`: lớp gọi API cùng origin và xử lý lỗi HTTP/cookie phiên.
- `src/styles.css`: giao diện responsive.
- `build.mjs`: sao chép mã nguồn frontend và tài nguyên tĩnh sang `../backend/static`.

## Build

Mở terminal tại thư mục `frontend` và chạy:

```powershell
npm.cmd run build
```

Không cần `npm install`, `npm ci` hoặc chạy Vite. Lệnh build tạo/cập nhật `backend/static/`; thư mục này đã được Git bỏ qua vì chỉ chứa sản phẩm build cục bộ.

## Kết nối backend

Frontend gọi API tương đối qua `/api` và sử dụng cookie phiên `Session-Token`. Các request dùng cùng origin nên không yêu cầu cấu hình CORS riêng. Backend tiếp tục chịu trách nhiệm xác thực, phân quyền và nghiệp vụ.

Mã nguồn backend trong nhánh hiện tại chưa phục vụ thư mục tĩnh. Việc chạy giao diện từ backend sẽ hoạt động sau khi thay đổi hỗ trợ `server.frontend_path` ở nhánh backend riêng được tích hợp.
