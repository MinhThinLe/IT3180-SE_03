# Bluemoon – Frontend

Frontend được viết bằng HTML, CSS và JavaScript thuần; không sử dụng React hoặc Vite. Các công cụ phát triển được chuẩn hóa bằng npm:

| Nhiệm vụ           | Công cụ                                                                   | Lệnh                   |
| ------------------ | ------------------------------------------------------------------------- | ---------------------- |
| Linter             | ESLint 10.x (`eslint` 10.16.0 trở lên trong major 10) + `@eslint/js` 10.x | `npm run lint`         |
| Formatter          | Prettier 3                                                                | `npm run format`       |
| Kiểm tra định dạng | Prettier 3                                                                | `npm run format:check` |
| Unit test          | Node.js Test Runner (`node:test`)                                         | `npm test`             |
| Build              | Node.js script hiện có                                                    | `npm run build`        |

Minifier chưa được thêm vì build hiện tại chỉ sao chép các file frontend tĩnh; tối thiểu hóa mã nguồn không phải yêu cầu bắt buộc của issue và có thể được bổ sung riêng khi cần tối ưu kích thước tải xuống.

## Cấu trúc

- `index.html`: điểm vào ứng dụng.
- `src/main.js`: giao diện, điều hướng và các thao tác.
- `src/api.js`: lớp gọi API cùng origin và xử lý lỗi HTTP/cookie phiên.
- `src/styles.css`: giao diện responsive.
- `tests/`: unit test cho các module frontend.
- `eslint.config.js`: cấu hình ESLint dạng flat config (được ESLint 10 sử dụng mặc định).
- `.prettierrc.json`: quy tắc định dạng Prettier.
- `build.mjs`: sao chép mã nguồn frontend và tài nguyên tĩnh sang `dist/`.

## Chuẩn bị môi trường

ESLint 10 yêu cầu Node.js thuộc một trong các nhánh được hỗ trợ: `20.19.0` trở lên trong nhánh 20.x, `22.13.0` trở lên trong nhánh 22.x, hoặc `24.0.0` trở lên. Các nhánh Node.js 21.x và 23.x không được hỗ trợ. Có thể kiểm tra phiên bản bằng:

```powershell
node --version
npm.cmd --version
```

Cài Node.js từ trang chính thức: <https://nodejs.org/en/download>. Mở terminal tại thư mục `frontend` và cài các công cụ phát triển:

```powershell
npm.cmd install
```

Các phiên bản khai báo trong `package.json`:

- `eslint`: `^10.16.0`.
- `@eslint/js`: `^10.0.1`.
- `globals`: `^16.5.0`.
- `prettier`: `^3.7.4`.

Commit `package-lock.json` sau khi tạo/cập nhật để cả nhóm và CI dùng cùng dependency graph. Sau đó, thành viên mới có thể cài đúng phiên bản đã khóa bằng `npm.cmd ci`.

## Kiểm tra mã nguồn

```powershell
npm.cmd run lint
npm.cmd run format:check
npm.cmd test
```

Khi cần tự động định dạng các file:

```powershell
npm.cmd run format
```

## Build

```powershell
npm.cmd run build
```

Build tạo/cập nhật `frontend/dist/`. Thư mục này là sản phẩm build cục bộ và không cần commit.

## Kết nối backend

Frontend gọi API tương đối qua `/api` và sử dụng cookie phiên `Session-Token`. Các request dùng cùng origin nên không yêu cầu cấu hình CORS riêng. Backend tiếp tục chịu trách nhiệm xác thực, phân quyền và nghiệp vụ. Các thay đổi của issue này không yêu cầu sửa mã nguồn backend.
