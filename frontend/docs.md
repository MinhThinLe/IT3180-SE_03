# Thiết kế và cấu trúc frontend Bluemoon

## Mục tiêu giao diện

Giao diện quản trị ưu tiên khả năng đọc và thao tác rõ ràng: nền trắng/xanh rất nhạt, chữ có độ tương phản cao, bố cục điều hướng bên trái, các phần nội dung được nhóm bằng tiêu đề/khoảng cách, bảng dữ liệu có thể cuộn ngang trên màn hình nhỏ và biểu mẫu có nhãn cụ thể. Bố cục thích ứng với desktop, tablet và điện thoại.

Thiết kế tham khảo KDE Human Interface Guidelines, nhất là các nguyên tắc về điều hướng, biểu mẫu, hiển thị dữ liệu và khả năng tiếp cận.

## Vai trò giao diện

| Vai trò | Màn hình | Quyền thao tác được thể hiện |
|---|---|---|
| Admin | Tổng quan, quản lý khoản thu, căn hộ, tài khoản | Tạo khoản thu; tạo/xóa tài khoản; xem căn hộ và khoản thu |
| Kế toán (Accountant) | Tổng quan, sổ khoản thu, căn hộ | Xem căn hộ/khoản thu; cập nhật trạng thái thu |
| Cư dân (Resident) | Tổng quan, căn hộ của tôi | Xem thông tin căn hộ liên kết với tài khoản |

Giao diện sử dụng ba vai trò Admin, Accountant và Resident theo backend hiện tại. Backend vẫn chịu trách nhiệm xác thực và kiểm tra quyền thực tế.

## Cấu trúc tệp

```text
frontend/
├── index.html       # Điểm vào ứng dụng
├── build.mjs        # Sao chép frontend sang backend/static
└── src/
    ├── api.js       # Gọi API cùng origin, xử lý cookie phiên/lỗi HTTP
    ├── main.js      # Điều hướng, giao diện, trạng thái và tương tác
    └── styles.css   # Thiết kế responsive và các thành phần giao diện
```

## Kết nối backend

Frontend gọi API cùng origin qua `/api/*`, sử dụng cookie `Session-Token` do backend cấp. Các route được kết nối theo mã nguồn backend trong ZIP này:

| Chức năng | Phương thức và đường dẫn |
|---|---|
| Đăng nhập | POST `/api/session` (Basic Authorization) |
| Lấy vai trò hiện tại | GET `/api/role` |
| Đăng xuất | POST `/api/logout` |
| Liệt kê vai trò | GET `/api/roles` |
| Liệt kê tài khoản | POST `/api/users` với bộ lọc JSON tùy chọn |
| Tạo tài khoản | POST `/api/user/new` |
| Xóa tài khoản | DELETE `/api/user/delete` |
| Tạo khoản thu | POST `/api/fee/new` |
| Liệt kê căn hộ theo tầng | GET `/api/apartments/{floor}` |
| Xem khoản thu của căn hộ | GET `/api/apartment/{id}/fee` |
| Cập nhật trạng thái khoản thu | POST `/api/fee/edit` |
| Xem thông tin căn hộ | GET `/api/apartment/{id}/info` |

Backend hiện chưa có route liệt kê toàn bộ loại khoản thu. Giao diện không tự giả định endpoint này tồn tại và không thêm xử lý nghiệp vụ vào backend.

## Build và chạy

Từ thư mục `frontend`, chạy `npm.cmd run build`. Script không cài thư viện runtime và sao chép tệp tĩnh tới `backend/static`. Sau đó chỉ cần chạy backend theo [RUN.md](./RUN.md).
