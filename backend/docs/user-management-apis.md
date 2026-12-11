> Các API liên quan đến quản lý người dùng

Để sử dụng được các API sắp được định nghĩa, các máy khách phải có một cookie `Session-Token` hợp lệ. Về việc lấy cookie này, vui lòng liên hệ tài liệu [hướng dẫn đăng nhập](./authentication-guide.md).

Tất cả các ký pháp sắp được sử dụng đã được mô tả trong [định nghĩa API](./api-spec.md)

# Phân quyền

Các API tạo, xóa và liệt kê người dùng yêu cầu quyền `Admin`. API sửa thông tin cho phép người dùng sửa tài khoản của mình; chỉ `Admin` được sửa tài khoản khác.

**Cheat sheet**

| Đã cài đặt | Base URL                                  | Loại yêu cầu | Mô tả                    |
| ---------- | ----------------------------------------- | ------------ | ------------------------ |
| ✅         | [`/api/user/new`](#Tạo-người-dùng-mới)    | `POST`       | Tạo một người dùng mới   |
| ✅         | [`/api/user/delete`](#Xóa-một-người-dùng) | `DELETE`     | Xóa một người dùng       |
| ✅         | [`/api/users`](#Lấy-danh-sách-người-dùng) | `POST`       | Lấy danh sách người dùng |
| ✅         | [`/api/user/edit`](#Sửa-thông-tin-người-dùng) | `POST` | Sửa tên hiển thị hoặc mật khẩu |

# Tạo người dùng mới

## Yêu cầu

| Trường      | Thông tin       |
| ----------- | --------------- |
| Phương thức | `POST`          |
| Endpoint    | `/api/user/new` |

## Thân yêu cầu

| Tên trường     | Kiểu dữ liệu | Ghi chú                        |
| -------------- | ------------ | ------------------------------ |
| `username`     | `string`     | Phải chưa tồn tại              |
| `password`     | `string`     | Chưa được băm                  |
| `display-name` | `string`     |                                |
| `role`         | `string`     | Một vai trò hợp lệ             |
| `belongs-to`   | `integer`    | Một id dân cư hợp lệ, tùy chọn |

## Thất bại

| Lý do thất bại            | Phản hồi |
| ------------------------- | -------- |
| `username` trùng          | HTTP 409 |
| `role` không hợp lệ       | HTTP 400 |
| `belongs-to` không hợp lệ | HTTP 400 |

## Thân phản hồi

Không sử dụng

# Xóa một người dùng

## Yêu cầu

| Trường      | Thông tin          |
| ----------- | ------------------ |
| Phương thức | `DELETE`           |
| Endpoint    | `/api/user/delete` |

## Thân yêu cầu

| Tên trường | Kiểu dữ liệu | Ghi chú               |
| ---------- | ------------ | --------------------- |
| `username` | `string`     | Tên người dùng hợp lệ |

## Thất bại

| Lý do thất bại           | Phản hồi |
| ------------------------ | -------- |
| `username` không tồn tại | HTTP 404 |

## Thân phản hồi

Không sử dụng

# Lấy danh sách người dùng

## Yêu cầu

| Trường      | Thông tin    |
| ----------- | ------------ |
| Phương thức | `POST`       |
| Endpoint    | `/api/users` |

## Thân yêu cầu

| Tên trường     | Kiểu dữ liệu | Ghi chú                                                    |
| ---            | ---          | ---                                                        |
| `username`     | `string`     | Xâu con của tên đăng nhập của người dùng cần tìm, tùy chọn |
| `display-name` | `string`     | Xâu con của tên hiển thị của người dùng cần tìm, tùy chọn  |
| `role`         | `string`     | vai trò của người dùng cần tìm, tùy chọn                   |

## Thất bại

Không thể thất bại

## Thân phản hồi

| Tên trường | Kiểu dữ liệu                                                                           |
| ---------- | -------------------------------------------------------------------------------------- |
| `users`    | {\[username: `string`, display-name: `string`, role: `string`, belongs-to: `integer`\]}|

**Ghi chú**: Trả về tất cả người dùng nếu cả 3 trường thông tin định nghĩa trên trống.

# Sửa thông tin người dùng

## Yêu cầu

| Trường      | Thông tin        |
| ----------- | ---------------- |
| Phương thức | `POST`           |
| Endpoint    | `/api/user/edit` |

Người dùng có thể sửa tài khoản của mình; chỉ `Admin` được sửa tài khoản khác.

## Thân yêu cầu

| Tên trường     | Kiểu dữ liệu | Ghi chú                                      |
| ------------- | ------------ | -------------------------------------------- |
| `username`    | `string`     | Tài khoản đích; mặc định là người đang đăng nhập, tùy chọn |
| `display-name` | `string`    | Tên hiển thị mới, tùy chọn                   |
| `password`    | `string`     | Mật khẩu mới chưa băm, tùy chọn              |

Phải gửi ít nhất một trong `display-name` hoặc `password`. Không hỗ trợ đổi tên đăng nhập hoặc vai trò.

## Thất bại

| Lý do thất bại                                 | Phản hồi |
| ---------------------------------------------- | -------- |
| Thiếu phiên đăng nhập hợp lệ                    | HTTP 401 |
| Sửa tài khoản khác khi không phải `Admin`       | HTTP 403 |
| Không có trường cần sửa                         | HTTP 400 |
| Tài khoản đích không tồn tại                    | HTTP 404 |

## Thân phản hồi

Trả HTTP 200 với nội dung `Updated`. Khi đổi mật khẩu, phiên đăng nhập của tài khoản đích bị thu hồi và cần đăng nhập lại.
