> Các API liên quan đến quản lý phương tiện

Để sử dụng được các API sắp được định nghĩa, các máy khách phải có một cookie `Session-Token` hợp lệ. Về việc lấy cookie này, vui lòng liên hệ tài liệu [hướng dẫn đăng nhập](./authentication-guide.md).

Tất cả các ký pháp sắp được sử dụng đã được mô tả trong [định nghĩa API](./api-spec.md)

**Cheat sheet**

| Đã cài đặt | Base URL                                                          | Loại yêu cầu | Mô tả                                    |
| ---------- | ----------------------------------------------------------------- | ------------ | ---------------------------------------- |
| ❌         | [`api/vehicle/request/new`](#Tạo-yêu-cầu-thêm-phương-tiện)        | `POST`       | Tạo yêu cầu thêm một phương tiện         |
| ❌         | [`api/vehicle/requests/`](#Liệt-yêu-cầu-thêm-phương-tiện)         | `GET`        | Liệt kê các yêu cầu thêm phương tiện     |
| ❌         | [`api/vehicle/request/{id}`](#Phê-duyệt-yêu-cầu-thêm-phương-tiện) | `POST`       | Phê duyệt yêu cầu thêm phương tiện       |
| ❌         | [`api/vehicle/{apartment-id}`](#Lấy-danh-sách-phương-tiện)        | `GET`        | Lấy danh sách phương tiện của một căn hộ |
| ❌         | [`api/vehicle/delete`](#Xóa-phương-tiện)                          | `DELETE`     | Xóa một phương tiện                      |

# Tạo yêu cầu thêm phương tiện

## Yêu cầu

| Trường       | Thông tin                  |
| ------------ | -------------------------- |
| Mức xác thực | `Admin`/`Resident`         |
| Phương thức  | `POST`                     |
| Endpoint     | `/api/vehicle/request/new` |

## Thân yêu cầu

| Trường              | Kiểu dữ liệu | Ghi chú                                                              |
| ------------------- | ------------ | -------------------------------------------------------------------- |
| `apartment`         | `integer`    | ID căn hộ hợp lệ, chỉ bắt buộc nếu đang xác thực với tư cách `Admin` |
| `type`              | `string`     | "bike", "motorbike" hoặc "car"                                       |
| `liscense-plate`    | `string`     | Tùy chọn                                                             |
| `brand`             | `string`     | Tùy chọn                                                             |
| `manufactured-year` | `integer`    | Tùy chọn                                                             |

**Ghi chú**: Yêu cầu được tạo bởi `Admin` nếu hợp lệ sẽ được phê duyệt ngay lập tức.

## Thất bại

| Lý do thất bại          | Phản hồi |
| ----------------------- | -------- |
| `aparment` không hợp lệ | HTTP 404 |
| `type` không hợp lệ     | HTTP 400 |

## Thân phản hồi

Không sử dụng

# Liệt kê yêu cầu thêm phương tiện

## Yêu cầu

| Trường       | Thông tin               |
| ------------ | ----------------------- |
| Mức xác thực | `Admin`                 |
| Phương thức  | `GET`                   |
| Endpoint     | `/api/vehicle/requests` |

## Thân yêu cầu

Không sử dụng

## Thất bại

Không thể thất bại

## Thân phản hồi

Request: {
    id: `integer`
    requested-by: `string` (tên hiển thị của người dùng đã yêu cầu)
    apartment: `integer`
    type: `string`
    brand: `string`
    license-plate: `string`
    manufactured-year: `integer`
}

| Trường   | Kiểu dữ liệu  |
| -------- | ------------- |
| requests | \[`Request`\] |

# Phê duyệt yêu cầu thêm phương tiện

## Yêu cầu

| Trường       | Thông tin                   |
| ------------ | --------------------------- |
| Mức xác thực | `Admin`                     |
| Phương thức  | `POST`                      |
| Endpoint     | `/api/vehicle/request/{id}` |

## Thân yêu cầu

| Trường    | Kiểu dữ liệu | Ghi chú |
| --------- | ------------ | ------- |
| `approve` | `bool`       |         |

## Thất bại

| Lý do thất bại     | Phản hồi |
| ------------------ | -------- |
| `id` không tồn tại | HTTP 404 |

## Thân phản hồi

Không sử dụng

# Lấy danh sách phương tiện

## Yêu cầu

| Trường       | Thông tin                      |
| ------------ | ------------------------------ |
| Mức xác thực | `Admin`/`Resident`             |
| Phương thức  | `GET`                          |
| Endpoint     | `/api/vehicles/{apartment-id}` |

**Ghi chú**: Nếu người dùng được xác thực với tư cách `Resident`, thông tin `apartment-id` sẽ bị bỏ qua và luôn trả về danh sách phương tiện của căn hộ ứng với người dùng này.

## Thân yêu cầu

Không sử dụng

## Thất bại

| Lý do thất bại              | Phản hồi |
| --------------------------- | -------- |
| `apartment-id` không hợp lệ | HTTP 404 |

## Thân phản hồi

Vehicle: {
    id: `integer`
    type: `string`
    license-plate: `string`
    brand: `string`
    manufactured-year: `string`
    parking-fee: `integer`
}

| Trường   | Kiểu dữ liệu  |
| -------- | ------------- |
| vehicles | \[`Vehicle`\] |

# Xóa phương tiện

## Yêu cầu

| Trường       | Thông tin             |
| ------------ | --------------------- |
| Mức xác thực | `Admin`               |
| Phương thức  | `DELETE`              |
| Endpoint     | `/api/vehicle/delete` |

## Thân yêu cầu

| Trường | Kiểu dữ liệu | Ghi chú               |
| ------ | ------------ | --------------------- |
| `id`   | `integer`    | ID phương tiện hợp lệ |

## Thất bại

| Lý do thất bại     | Phản hồi |
| ------------------ | -------- |
| `id` không tồn tại | HTTP 404 |

## Thân phản hồi

Không sử dụng
