# Build và kiểm tra frontend Bluemoon

Frontend sử dụng HTML, CSS và JavaScript thuần. Node.js được dùng cho các công cụ phát triển; ESLint 10 yêu cầu Node.js `20.19.0+`, `22.13.0+` hoặc `24.0.0+` (các nhánh 21.x và 23.x không được hỗ trợ). Workflow CI hiện sử dụng Node.js 22.x.

## 1. Cài đặt công cụ

Mở terminal tại thư mục `frontend` và kiểm tra Node.js:

```powershell
node --version
```

Sau đó cài/cập nhật các dependency theo `package.json`:

```powershell
npm.cmd install
```

Các phiên bản chính:

- ESLint: `^10.16.0`.
- `@eslint/js`: `^10.0.1`.
- Prettier: `^3.7.4`.
- `globals`: `^16.5.0`.

`eslint.config.js` đang sử dụng Flat Config, tương thích với ESLint 10. ESLint 10 không còn hỗ trợ định dạng cấu hình cũ `.eslintrc`.

Lệnh `npm.cmd install` cập nhật `package-lock.json`. Commit file lock này vào repository; những lần cài đặt sau có thể dùng `npm.cmd ci` để cài chính xác dependency đã khóa.

## 2. Kiểm tra mã nguồn

```powershell
npm.cmd run lint
npm.cmd run format:check
npm.cmd test
```

Để tự động định dạng mã nguồn trước khi commit:

```powershell
npm.cmd run format
```

## 3. Build giao diện

```powershell
npm.cmd run build
```

Lệnh build tạo/cập nhật các file trong `frontend/dist/`. Đây là sản phẩm build cục bộ, không đưa vào commit.

## 4. Kiểm tra tự động trên GitHub

Workflow `.github/workflows/frontend.yml` tự chạy lint, kiểm tra định dạng, unit test và build khi có thay đổi trong `frontend/` hoặc workflow frontend. Node.js 22.x được sử dụng trong CI; phiên bản này cần từ 22.13.0 trở lên để tương thích ESLint 10.

## 5. Kết nối API

Frontend gọi các API hiện có tại `/api/*` và dùng cookie phiên `Session-Token`. Chức năng và quyền thực tế vẫn phụ thuộc vào API và dữ liệu hiện có trong backend. Issue chuẩn hóa công cụ frontend không thay đổi API hoặc mã nguồn backend.
