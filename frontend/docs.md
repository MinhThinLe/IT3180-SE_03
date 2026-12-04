# Thiết kế và cấu trúc frontend Bluemoon

## Mục tiêu giao diện

Giao diện quản trị ưu tiên khả năng đọc và thao tác rõ ràng: nền trắng/xanh rất nhạt, chữ có độ tương phản cao, bố cục điều hướng bên trái, các phần nội dung được nhóm bằng tiêu đề và khoảng cách hợp lý. Bảng dữ liệu có thể cuộn ngang trên màn hình nhỏ; biểu mẫu có nhãn cụ thể và thông báo lỗi dễ hiểu.

Bố cục thích ứng với desktop, tablet và điện thoại. Các trạng thái đang tải, dữ liệu trống, lỗi và thao tác thành công được thể hiện riêng biệt.

## Công nghệ và cấu trúc

Frontend sử dụng HTML, CSS và JavaScript thuần, không cần React, Vite hoặc thư viện npm runtime.

```text
frontend/
├── index.html       # Điểm vào ứng dụng
├── build.mjs        # Tạo bản frontend tĩnh trong backend/static
└── src/
    ├── api.js       # Gọi API cùng origin và xử lý cookie phiên/lỗi HTTP
    ├── main.js      # Điều hướng, giao diện, trạng thái và tương tác
    └── styles.css   # Kiểu giao diện responsive
```

## Nguyên tắc tích hợp

- Frontend gọi các API hiện có thông qua đường dẫn cùng origin `/api/*` và sử dụng cookie phiên `Session-Token`.
- Frontend chỉ gửi yêu cầu và hiển thị kết quả; xác thực, phân quyền và kiểm tra dữ liệu vẫn do backend quyết định.
- Không tự tạo endpoint hoặc thêm xử lý nghiệp vụ vào frontend khi backend chưa cung cấp chức năng tương ứng.
- Dữ liệu khoản thu được truy vấn theo căn hộ đang chọn. Không tải toàn bộ khoản thu của tòa nhà chỉ để dựng một danh sách tổng hợp; số liệu thống kê tổng hợp có thể được kết nối với API riêng khi backend cung cấp.
- Tài khoản cư dân cần có liên kết `belongs-to` tới hồ sơ cư dân hợp lệ để backend tra cứu căn hộ. Khi tạo tài khoản cư dân, giao diện yêu cầu mã hồ sơ cư dân có sẵn.

## Build

Chạy `npm.cmd run build` trong thư mục `frontend`. Script sao chép `index.html`, `src/` và tài nguyên trong `public/` sang `backend/static/`. Đây là thư mục đầu ra được Git bỏ qua; chỉ mã nguồn frontend được quản lý trong repository.
