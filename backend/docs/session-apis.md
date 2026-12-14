> Các API liên quan đến quản lý phiên

Để sử dụng được các API sắp được định nghĩa, các máy khách phải có một cookie `Session-Token` hợp lệ. Về việc lấy cookie này, vui lòng liên hệ tài liệu [hướng dẫn đăng nhập](./authentication-guide.md).

Tất cả các ký pháp sắp được sử dụng đã được mô tả trong [định nghĩa API](./api-spec.md)

# Phân quyền

Máy chủ định nghĩa các vai trò sau:
- `Resident`
- `Accountant`
- `Admin`

Trong đó, `Admin` truy cập được các API liên quan đến quản lý và thống kê, `Accountant` có thể sử dụng API thống kê và `Resident` truy cập được các API thống kê nhưng chỉ với căn hộ của mình.

**Cheat sheet**

| Đã cài đặt | Base URL                                        | Loại yêu cầu | Mô tả                       |
| ---------- | ----------------------------------------------- | ------------ | --------------------------- |
| ✅         | [`/api/role`](#Lấy-vai-trò-hiện-tại)            | `GET`        | Lấy vai trò hiện tại        |
| ✅         | [`/api/username`](#Lấy-tên-người-dùng-hiện-tại) | `GET`        | Lấy tên người dùng hiện tại |
| ✅         | [`/api/roles`](#Lấy-danh-sách-vai-trò)          | `GET`        | Lấy danh sách vai trò       |
| ✅         | [`/api/logout`](#Đăng-xuất)                     | `POST`       | Đăng xuất                   |

# Lấy vai trò hiện tại

## Yêu cầu

| Trường       | Thông tin                 |
| ------------ | ------------------------- |
| Phương thức  | `GET`                     |
| Endpoint     | `/api/role`               |

## Thân phản hồi

| Tên trường   | Kiểu dữ liệu |
| ------------ | ------------ |
| `role`       | `string`     |

# Lấy tên người dùng hiện tại

## Yêu cầu

| Trường      | Thông tin      |
| ----------- | -------------- |
| Phương thức | `GET`          |
| Endpoint    | `api/username` |

## Thân phản hồi

| Tên trường | Kiểu dữ liệu |
| ---------- | ------------ |
| `username` | `string`     |

# Lấy danh sách vai trò

## Yêu cầu 

| Trường      | Thông tin    |
| ----------- | ------------ |
| Phương thức | `GET`        |
| Endpoint    | `/api/roles` |

## Thân phản hồi

| Tên trường | Kiểu dữ liệu |
| ---------- | ------------ |
| `roles`    | \[`string`\] |

# Đăng xuất

## Yêu cầu

| Trường       | Thông tin     |
| ------------ | ------------- |
| Phương thức  | `POST`        |
| Endpoint     | `/api/logout` |

## Thân phản hồi

Không sử dụng
