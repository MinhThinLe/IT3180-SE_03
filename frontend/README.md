# Bluemoon – Frontend

Frontend được viết bằng HTML, CSS và JavaScript thuần, không sử dụng React hoặc Vite.

## Cấu trúc

- `index.html`: điểm vào ứng dụng.
- `src/main.js`: giao diện, điều hướng và các thao tác.
- `src/api.js`: lớp gọi API cùng origin và xử lý lỗi HTTP.
- `src/styles.css`: giao diện responsive.
- `build.mjs`: sao chép các file tĩnh sang `../backend/static`.

## Build

Từ thư mục này, chạy:

```powershell
npm.cmd run build
```

Không cần cài thư viện npm. Có thể chạy `node build.mjs` thay cho `npm.cmd run build`.

Sau khi build, chạy backend để xem giao diện. Không dùng `npm run dev` hoặc Vite.
