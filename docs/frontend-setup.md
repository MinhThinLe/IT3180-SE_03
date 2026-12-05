# Hướng dẫn build Frontend – Bluemoon

Frontend hiện sử dụng HTML, CSS và JavaScript thuần; không sử dụng React, Vite hoặc thư viện npm runtime. Node.js chỉ cần thiết khi muốn build lại giao diện.

## 1. Chuẩn bị

Cài Node.js từ trang chính thức: <https://nodejs.org/en/download>. Sau khi cài đặt, mở Terminal mới và kiểm tra:

```powershell
node --version
npm.cmd --version
```

## 2. Build giao diện

Mở Terminal tại thư mục `frontend` của repository:

```powershell
cd frontend
npm.cmd run build
```

Script `frontend/build.mjs` sao chép `index.html`, `src/` và tài nguyên trong `public/` vào `backend/static/`. Thư mục `backend/static/` là sản phẩm build cục bộ và đã được thêm vào `backend/.gitignore`; không commit nội dung bên trong thư mục này.

Không cần chạy `npm install`, `npm ci` hoặc `npm run dev` vì frontend không có dependency npm và không dùng Vite.

## 3. Phục vụ giao diện

Mã nguồn backend trong nhánh này chưa có phần phục vụ file tĩnh. Việc chạy ứng dụng từ cùng địa chỉ backend sẽ được kích hoạt khi thay đổi hỗ trợ `server.frontend_path` ở nhánh backend riêng được tích hợp. PR chuyển frontend này không thêm route hoặc thay đổi mã nguồn Rust.

Khi phần hỗ trợ backend được tích hợp, cấu hình `server.frontend_path` cần trỏ tới thư mục `backend/static/` (nếu tiến trình backend được chạy từ thư mục `backend`, giá trị đường dẫn tương đối là `static`).

## 4. Các file frontend chính

- `frontend/index.html`: điểm vào ứng dụng.
- `frontend/src/main.js`: giao diện, điều hướng và tương tác.
- `frontend/src/api.js`: gọi API cùng origin và xử lý lỗi HTTP.
- `frontend/src/styles.css`: giao diện responsive.
- `frontend/build.mjs`: tạo bản frontend tĩnh trong `backend/static/`.
