# Thiết kế và cấu trúc frontend Bluemoon

## Mục tiêu giao diện

Giao diện quản trị ưu tiên khả năng đọc và thao tác rõ ràng: nền trắng/xanh rất nhạt, chữ có độ tương phản cao, bố cục điều hướng bên trái, các phần nội dung được nhóm bằng tiêu đề và khoảng cách hợp lý. Bảng dữ liệu có thể cuộn ngang trên màn hình nhỏ; biểu mẫu có nhãn cụ thể và thông báo lỗi dễ hiểu.

Bố cục thích ứng với desktop, tablet và điện thoại. Các trạng thái đang tải, dữ liệu trống, lỗi và thao tác thành công được thể hiện riêng biệt.

## Công nghệ và cấu trúc

Frontend sử dụng HTML, CSS và JavaScript thuần, không sử dụng React hoặc Vite.

```text
frontend/
├── index.html
├── build.mjs
├── eslint.config.js
├── .prettierrc.json
├── tests/
│   └── api.test.js
└── src/
    ├── api.js
    ├── main.js
    └── styles.css
```

## Công cụ phát triển

- **ESLint 10.x** (`eslint` từ `10.16.0`): linter cho JavaScript.
- **`@eslint/js` 10.x** (từ `10.0.1`): cung cấp cấu hình JavaScript khuyến nghị cho ESLint.
- **Prettier 3:** formatter và format checker.
- **Node.js Test Runner (`node:test`):** test runner cho unit test.
- **Minifier:** chưa sử dụng; đây là thành phần tùy chọn và không cần thiết với cách build sao chép file tĩnh hiện tại.

ESLint 10 sử dụng Flat Config và không còn hỗ trợ `.eslintrc`. Dự án đã có `eslint.config.js` theo định dạng Flat Config.

Node.js cần đáp ứng một trong các điều kiện: `20.19.0+` trên nhánh 20.x, `22.13.0+` trên nhánh 22.x hoặc `24.0.0+`. Node.js 21.x và 23.x không nằm trong các phiên bản được ESLint 10 hỗ trợ.

## Nguyên tắc tích hợp

- Frontend gọi các API hiện có thông qua đường dẫn cùng origin `/api/*` và sử dụng cookie phiên `Session-Token`.
- Frontend chỉ gửi yêu cầu và hiển thị kết quả; xác thực, phân quyền và kiểm tra dữ liệu vẫn do backend quyết định.
- Không tự tạo endpoint hoặc thêm xử lý nghiệp vụ vào frontend khi backend chưa cung cấp chức năng tương ứng.
- Dữ liệu khoản thu của từng căn hộ được truy vấn qua `/api/apartment/{id}/fee` khi cần xem hoặc cập nhật trạng thái. Trang Quản lý khoản thu (Admin) và tab Loại khoản thu (Kế toán, chỉ xem) dùng `/api/fee/status` để tổng hợp tình trạng đã thu/chưa thu theo từng loại khoản thu mà không cần tải toàn bộ danh sách khoản thu của tòa nhà.
- Admin có thể thêm và sửa hồ sơ cư dân qua `/api/resident/new` và `/api/resident/edit`. Form hỗ trợ đủ 8 quan hệ với chủ hộ do backend định nghĩa: `owner`, `spouse`, `child`, `grandchild`, `parent`, `grandparent`, `relative`, `acquaintance`.
- Tài khoản cư dân cần có liên kết `belongs-to` tới hồ sơ cư dân hợp lệ để backend tra cứu căn hộ. Khi tạo tài khoản cư dân, giao diện yêu cầu mã hồ sơ cư dân có sẵn.

## Các lệnh npm

Chạy trong thư mục `frontend`:

- `npm install`: cài/cập nhật dependency phát triển và lockfile.
- `npm ci`: cài dependency đúng theo `package-lock.json` đã commit.
- `npm run lint`: kiểm tra mã nguồn bằng ESLint.
- `npm run format`: định dạng mã bằng Prettier.
- `npm run format:check`: kiểm tra định dạng mà không sửa file.
- `npm test`: chạy unit test bằng `node:test`.
- `npm run build`: sao chép frontend vào `dist/`.

Trên Windows có thể dùng các lệnh `npm.cmd` tương ứng.
