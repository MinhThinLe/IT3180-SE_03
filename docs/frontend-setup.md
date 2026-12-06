# Hướng dẫn phát triển và kiểm tra Frontend – Bluemoon

Frontend sử dụng HTML, CSS và JavaScript thuần; không sử dụng React hoặc Vite. Node.js được dùng để chạy các công cụ phát triển frontend.

## 1. Chuẩn bị

ESLint 10 yêu cầu một trong các phiên bản Node.js sau:

- Node.js `20.19.0` trở lên trong nhánh 20.x.
- Node.js `22.13.0` trở lên trong nhánh 22.x.
- Node.js `24.0.0` trở lên.

Node.js 21.x và 23.x không được ESLint 10 hỗ trợ. Cài Node.js từ trang chính thức: <https://nodejs.org/en/download>. Sau khi cài đặt, mở Terminal mới và kiểm tra:

```powershell
node --version
npm.cmd --version
```

## 2. Cài đặt công cụ phát triển

Mở Terminal tại thư mục `frontend` của repository:

```powershell
cd frontend
npm.cmd install
```

Các công cụ được sử dụng:

- **ESLint 10.x (`eslint` từ `10.16.0`):** phân tích tĩnh JavaScript và phát hiện lỗi phổ biến.
- **`@eslint/js` 10.x (từ `10.0.1`):** cung cấp các cấu hình JavaScript `recommended` và `all` cho ESLint.
- **Prettier 3:** định dạng mã nguồn và kiểm tra quy tắc định dạng.
- **Node.js Test Runner (`node:test`):** chạy unit test tích hợp trong Node.js, không cần cài thêm test framework.

Cấu hình `frontend/eslint.config.js` sử dụng Flat Config, là định dạng cấu hình được ESLint 10 hỗ trợ. ESLint 10 không còn hỗ trợ cấu hình cũ `.eslintrc`.

Minifier là tùy chọn. Dự án hiện chưa thêm minifier vì build chỉ sao chép file tĩnh và issue không bắt buộc tối ưu kích thước bundle.

Lệnh `npm.cmd install` tạo/cập nhật `package-lock.json`; commit lockfile này để các thành viên và CI có thể cài dependency nhất quán bằng `npm.cmd ci` ở các lần tiếp theo.

## 3. Lệnh kiểm tra

Chạy tại thư mục `frontend`:

```powershell
npm.cmd run lint
npm.cmd run format:check
npm.cmd test
```

Định dạng tự động:

```powershell
npm.cmd run format
```

## 4. Build giao diện

```powershell
npm.cmd run build
```

Script `frontend/build.mjs` sao chép `index.html`, `src/` và tài nguyên trong `public/` vào `frontend/dist/`. Thư mục `frontend/dist/` là sản phẩm build cục bộ và không được commit.

## 5. Kiểm tra tự động trên GitHub Actions

Workflow `.github/workflows/frontend.yml` được kích hoạt khi có thay đổi trong `frontend/` hoặc chính workflow này. Workflow cài Node.js 22.x, cài dependency, sau đó chạy lint, format check, unit test và build. Phiên bản Node.js trong CI cần từ 22.13.0 trở lên để tương thích ESLint 10.

## 6. Phục vụ giao diện và tích hợp backend

Mã nguồn backend trong nhánh hiện tại chưa có phần phục vụ file tĩnh. Việc chạy ứng dụng từ cùng địa chỉ backend vẫn phụ thuộc vào thay đổi hỗ trợ `server.frontend_path` ở nhánh backend riêng được tích hợp. Issue này không thêm route, không đổi API và không chỉnh sửa mã nguồn Rust.
