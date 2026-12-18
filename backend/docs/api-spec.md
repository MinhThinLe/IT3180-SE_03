> Định nghĩa API

# Tóm tắt

API được thiết kế theo kiến trúc [REST](https://en.wikipedia.org/wiki/REST). Dùng HTTP GET để lấy dữ liệu và POST để gửi dữ liệu.

Mọi yêu cầu để được coi là hợp lệ, phải được đi kèm với một cookie `Session-Token` hợp lệ. Về cách để nhận cookie này, liên hệ tài liệu [Hướng dẫn đăng nhập](./authentication-guide.md). Trường hợp một yêu cầu không hợp lệ được gửi, nó sẽ nhận lại phản hồi như được quy định trong tài liệu hướng dẫn đăng nhập đã đề cập đến ở trên.

# Phân cấp

Hiện tại, hệ thống tồn tại 3 vai trò với phân cấp như sau.

`Admin`, `Accountant` và `Resident`

Với mọi yêu cầu, nếu như mức xác thực không thỏa mãn (ví dụ người dùng đã xác thực với mức `Accountant` gọi phương thức cho `Admin` và ngược lại), sẽ nhận lại phản hồi HTTP 403 Forbidden.

**Cheat sheet**

| Đã cài đặt | Base URL                                                                       | Loại yêu cầu | Mô tả                             | Yêu cầu quyền        |
| ---------- | ------------------------------------------------------------------------------ | ------------ | --------------------------------- | -------------------- |
| ✅         | [`/api/fee/new`](#Tạo-khoản-thu)                                               | POST         | Tạo khoản thu mới                 | `Admin`              |
| ✅         | [`/api/fee/delete`](#Xóa-khoản-thu)                                            | DELETE       | Xóa một khoản thu                 | `Admin`              |
| ✅         | [`/api/fee/edit`](#Sửa-khoản-thu)                                              | POST         | Sửa một khoản thu                 | `Accountant`         |
| ✅         | [`/api/fee/status`](#Theo-dõi-tình-trạng-thu-phí)                              | GET          | Theo dõi tình trạng thu phí       | `Admin`/`Accountant` |
| ✅         | [`/api/fee/bulk`](#Thêm-nhiều-khoản-thu)                                       | POST         | Thêm nhiều khoản thu              | `Admin`              |
| ✅         | [`/api/apartments/{floor}`](#Liệt-kê-căn-hộ)                                   | GET          | Liệt kê các căn hộ ở một tầng     | `Admin`/`Accountant` |
| ✅         | [`/api/apartment/{apartment-id}/fee`](#Liệt-kê-các-khoản-phí-của-căn-hộ)       | GET          | Lấy các khoản phí của một căn hộ  | `Admin`/`Accountant` |
| ✅         | [`/api/apartment/{apartment-id}/info`](#Liệt-kê-thông-tin-chi-tiết-một-căn-hộ) | GET          | Liệt kê chi tiết một căn hộ       | `Admin`/`Resident`   |
| ✅         | [`/api/resident/new`](#Tạo-hồ-sơ-một-cư-dân)                                   | POST         | Tạo hồ sơ một cu dân              | `Admin`              |
| ✅         | [`/api/resident/{resident-id}/info`](#Lấy-thông-tin-chi-tiết-một-dân-cư)       | GET          | Lấy thông tin chi tiết một dân cư | `Admin`/`Resident`   | 
| ✅         | [`/api/resident/edit`](#Sửa-thông-tin-một-cư-dân)                              | POST         | Sửa thông tin một dân cư          | `Admin`              |
| ✅         | [`/api/resident/delete`](#Xóa-một-cư-dân)                                      | DELETE       | Xóa một cư dân                    | `Admin`              |

# Ký pháp

## Ký pháp kiểu dữ liệu

| Ký hiệu            | Kiểu dữ liệu                       |
| ------------------ | ---------------------------------- |
| `string`           | Xâu mã hóa bằng UTF-8              |
| `double`           | Số thực double IEEE 754-1985       |
| `integer`          | Số nguyên số bù 2                  |
| `bool`             | Giá trị trong đại số Bool          |
| `datetime`         | Giờ UNIX                           |
| \[`kiểu dữ liệu`\] | Mảng một chiều chứa `kiểu dữ liệu` |
| `{ key: type }`    | Từ điển với khóa và kiểu của khóa  |

# Tạo khoản thu

## Yêu cầu

| Trường       | Thông tin      |
| ------------ | -------------- |
| Mức xác thực | `Admin`        |
| Phương thức  | `POST`         |
| Endpoint     | `/api/fee/new` |

## Thân yêu cầu

| Tên trường | Kiểu dữ liệu         | Ghi chú                            |
| ---------- | -------------------- | ---------------------------------- |
| `amount`   | `number`             | > 0                                |
| `for`      | \[`number`\]         | Tùy chọn, phải là id căn hộ hợp lệ |
| `name`     | `string`             | Phải chưa tồn tại                  |
| `optional` | `bool`               |                                    |
| `due-on`   | `datetime`           |                                    |

**Ghi chú**: Để tạo khoản thu cho chỉ một số căn hộ nhất định, thêm trường `"for"` vào thân yêu cầu, trường hợp trường này trống, khoản phí sẽ được tạo cho tất cả các căn hộ.

## Thất bại

| Lý do thất bại            | Phản hồi |
| ------------------------- | -------- |
| `amount` <= 0             | HTTP 400 |
| `for` không hợp lệ        | HTTP 400 |
| `name` đã tồn tại         | HTTP 400 |

## Thân phản hồi

Không sử dụng

# Xóa khoản thu

## Yêu cầu

| Trường       | Thông tin          |
| ------------ | ------------------ |
| Mức xác thực | `Admin`            |
| Phương thức  | `DELETE`           |
| Endpoint     | `/api/fee/delete`  |

**Ghi chú**: `fee-type-id` là id loại khoản thu hợp lệ.

## Thân yêu cầu

| Tên trường | Kiểu dữ liệu | Ghi chú              |
| ---------- | ------------ | -------------------- |
| `name`     | `string`     | Tên khoản thu hợp lệ |

## Thất bại

| Lý do thất bại       | Phản hồi |
| -------------------- | -------- |
| `name` không tồn tại | HTTP 404 |

## Thân phản hồi

Không sử dụng

# Sửa khoản thu

Sửa một khoản thu, dùng để đánh dấu rằng một khoản thu đã được nộp hay chưa. Đối với trường hợp lỗi người dùng, xóa khoản thu đó và tạo lại khoản thu mới.

## Yêu cầu

| Trường       | Thông tin        |
| ------------ | ---------------- |
| Mức xác thực | `Accountant`     |
| Phương thức  | `POST`           |
| Endpoint     | `/api/fee/edit`  |

## Thân yêu cầu

| Tên trường     | Kiểu dữ liệu | Ghi chú              |
| -------------- | ------------ | -------------------- |
| `name`         | `string`     | Tên khoản thu hợp lệ |
| `apartment-id` | `integer`    | Id căn hộ hợp lệ     |
| `paid`         | `bool`       |                      |

**Ghi chú**: Yêu cầu sửa khoản phí phải đi kèm với `apartment-id` nhằm giới hạn số lượng bản ghi sẽ thay đổi thành (xấp xỉ) 1. Bản thân việc thay đổi khoản thu nên hiếm khi xảy ra (~5 lần/hộ/tháng) và rủi ro nếu xảy ra nhầm lẫn (con người hoặc mã nguồn) là khá lớn. 

Việc sửa tên khoản thu là bất khả thi do tên của khoản thu không được lưu trong bản ghi khoản thu. Giả sử như việc sửa tên khoản thu có khả thi, việc chỉ cần sửa tên khoản thu của một số hộ không nên xảy ra.

## Thất bại

| Lý do thất bại                    | Phản hồi |
| --------------------------------- | -------- | 
| Không có bản ghi nào được sửa đổi | HTTP 404 |

## Thân phản hồi

Không sử dụng

# Theo dõi tình trạng thu phí

## Yêu cầu

| Trường       | Thông tin              |
| ------------ | ---------------------- |
| Mức xác thực | `Admin` / `Accountant` |
| Phương thức  | `GET`                  |
| Endpoint     | `/api/fee/status`      |

## Thân phản hồi

FeeStatus {
    name: `string`
    due-on: `datetime`
    optional: `bool`
    paid: `[integer]`
    unpaid: `[integer]`
}

| Trường | Kiểu dữ liệu    |
| ------ | ---             |
| `fees` | \[`FeeStatus`\] |

**Lưu ý**: Sắp xếp giảm dần theo thời gian tạo.

# Thêm nhiều khoản thu

## Yêu cầu

| Trường       | Thông tin       |
| ------------ | --------------- |
| Mức xác thực | `Admin`         |
| Phương thức  | `POST`          |
| Endpoint     | `/api/fee/bulk` |

## Thân yêu cầu

[Biểu mẫu](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/form) với:
- name: Tên của khoản thu (không được trùng)
- content: File csv đính kèm, với cấu trúc sau
- due-date: Hạn chót của khoản phí này, định dạng Unixtime

<số CCCD của cư dân căn hộ>/<số tiền họ phải nộp>

Bất cứ dòng nào không đúng cú pháp này sẽ được tự động loại bỏ.

**Lưu ý**: Thao tác thêm vào cơ sở dữ liệu là bất khả chia nên nếu tồn tại dù chỉ 1 dòng chứa CCCD không tồn tại trong CSDL, toàn bộ yêu cầu sẽ bị hủy bỏ.

**Lưu ý 2**: Thông điệp lỗi hiện tại của phương pháp này là khá tệ (chỉ từ chối yêu cầu mà không chỉ ra nó nằm ở đâu). Trường hợp cần cải thiện lỗi này, hãy mở một issue.

## Thất bại

| Lý do thất bại                    | Phản hồi |
| --------------------------------- | -------- |
| `name` đã tồn tại                 | HTTP 400 |
| `content` chứa CCCD không tồn tại | HTTP 400 |

## Thân phản hồi

Không sử dụng

# Liệt kê căn hộ

## Yêu cầu

| Trường       | Thông tin                 |
| ------------ | ------------------------- |
| Mức xác thực | `Admin` / `Accountant`    |
| Phương thức  | `GET`                     |
| Endpoint     | `/api/apartments/{floor}` |

**Ghi chú**: `floor` là số tầng hợp lệ. 1 ≤ `floor` ≤ 30 theo yêu cầu đề bài

## Thân yêu cầu

Không sử dụng

## Thất bại

| Lý do thất bại               | Phản hồi |
| ---------------------------- | -------- |
| `floor` quá lớn hoặc quá nhỏ | HTTP 400 |

## Thân phản hồi

Apartment {
    id: `integer`
    area: `float`
    type-name: `string`
}

| Tên trường   | Kiểu dữ liệu                                              |
| ------------ | --------------------------------------------------------- |
| `apartments` | \[`Apartment`\] |

# Liệt kê các khoản phí của căn hộ

## Yêu cầu

| Trường       | Thông tin                            |
| ------------ | ------------------------------------ |
| Mức xác thực | `Admin`/`Accountant`/`Resident`      |
| Phương thức  | `GET`                                |
| Endpoint     | `/api/apartment/{apartment-id}/fee`  |

**Ghi chú**: `apartment-id` là id căn hộ hợp lệ, nếu người dùng đang xác thực ở mức `Resident`, thông tin {apartment-id} sẽ được tự động thay thế bằng id căn hộ của người dùng này.

## Thân yêu cầu

Không sử dụng

## Thất bại

| Lý do thất bại               | Phản hồi |
| ---------------------------- | -------- |
| `apartment-id` không tồn tại | HTTP 404 |

## Thân phản hồi

Fee {
    amount: `integer`
    paid: `bool`
    optional: `bool`
    name: `string`
    created-at: `unixtime`
    due-on: `unixtime`
}

| Tên trường | Kiểu dữ liệu |
| ---------- | ------------ |
| `fees`     | \[`Fee`\]    |

# Liệt kê thông tin chi tiết một căn hộ

## Yêu cầu

| Trường       | Thông tin                            |
| ------------ | ------------------------------------ |
| Mức xác thực | `Admin`/`Resident`                   |
| Phương thức  | `GET`                                |
| Endpoint     | `/api/apartment/{apartment-id}/info` |

**Ghi chú**: `apartment-id` phải là id căn hộ hợp lệ nếu người dùng đang xác thực với tư cách `Admin`. Trường hợp người dùng xác thực với tư cách `Resident`, thông tin này sẽ được bỏ qua và luôn trả về căn hộ tương ứng với người dùng này.

## Thân yêu cầu

Không sử dụng

## Thất bại

| Lý do thất bại               | Phản hồi |
| ---------------------------- | -------- |
| `apartment-id` không tồn tại | HTTP 404 |

## Thân phản hồi

| Tên trường     | Kiểu dữ liệu  |
| -------------- | ------------- |
| `id`           | `integer`     |
| `type`         | `string`      |
| `area`         | `float`       |
| `service-rate` | `integer`     |
| `residents`    | \[`integer`\] |

# Tạo hồ sơ một cư dân

## Yêu cầu

| Trường       | Thông tin           |
| ------------ | ------------------- |
| Mức xác thực | `Admin`             |
| Phương thức  | `POST`              |
| Endpoint     | `/api/resident/new` |

## Thân yêu cầu

| Tên trường      | Kiểu dữ liệu | Ghi chú                                |
| --------------- | ------------ | -------------------------------------- |
| `name`          | `string`     |                                        |
| `citizen-id`    | `string`     | Tùy chọn                               |
| `gender`        | `integer`    | 0 cho nam, 1 cho nữ                    |
| `date-of-birth` | `datetime`   |                                        |
| `moved-in`      | `datetime`   |                                        |
| `relation`      | `string`     | "owner" hoặc "spouse" hoặc "child"     |
| `apartment`     | `integer`    | Phải là một id căn hộ hợp lệ           |

**Ghi chú**: Người dân đầu tiên được thêm vào căn hộ được mặc định là chủ hộ, bất kể `relation` có giá trị gì.

## Thất bại

| Lý do thất bại                | Phản hồi |
| ----------------------------- | -------- |
| `gender` chưa được định nghĩa | HTTP 400 |
| `relation` không hợp lệ       | HTTP 400 |
| `apartment` không tồn tại     | HTTP 404 |

## Thân phản hồi

Không sử dụng

# Lấy thông tin chi tiết một dân cư

## Yêu cầu

| Trường       | Thông tin                                                     |
| ------------ | ------------------------------------------------------------- |
| Mức xác thực | `Admin`/`Resident` nếu là/cùng hộ khẩu với người đang tra cứu |
| Phương thức  | `GET`                                                         |
| Endpoint     | `/api/resident/{resident-id}/info`                            |

## Thân yêu cầu

Không sử dụng

## Thất bại

| Lý do thất bại              | Phản hồi |
| --------------------------- | -------- |
| `resident-id` không tồn tại | HTTP 404 |

## Thân phản hồi

| Tên trường      | Kiểu dữ liệu |
| --------------- | ------------ |
| `name`          | `string`     |
| `citizen-id`    | `string`     |
| `gender`        | `integer`    |
| `date-of-birth` | `datetime`   |
| `moved-in`      | `datetime`   |
| `relation`      | `string`     |
| `has-account`   | `boolean`    |


# Sửa thông tin một cư dân

## Yêu cầu

| Trường       | Thông tin            |
| ------------ | -------------------- |
| Mức xác thực | `Admin`              |
| Phương thức  | `POST`               |
| Endpoint     | `/api/resident/edit` |

**Ghi chú**: Việc cho phép người dân tự yêu cầu sửa đổi thông tin của bản thân nghe tiện lợi hơn về mọi mặt. Tuy nhiên, tình huống này có vẻ xảy ra rất không thường xuyên (ví dụ ctt-sis yêu cầu sinh viên liên hệ ban đào tạo nếu phát hiện thông tin sai). Nên API này được đặc cách cho `Admin`.

## Thân yêu cầu

| Tên trường    | Kiểu dữ liệu | Ghi chú                                  |
| ------------- | ------------ | ---------------------------------------- |
| id            | `integer`    | Id người dân hợp lệ                      |
| name          | `string `    | Tùy chọn                                 |
| citizen-id    | `string`     | Tùy chọn                                 |
| gender        | `integer`    | Tùy chọn, 0 cho nam, 1 cho nữ            |
| date-of-birth | `datetime`   | Tùy chọn                                 |
| moved-in      | `datetime`   | Tùy chọn                                 |
| relation      | `string`     | Tùy chọn, "owner", "spouse" hoặc "child" |
| apartment     | `integer`    | Tùy chọn, id căn hộ hợp lệ               |

**Ghi chú**: Một căn hộ phải có ít nhất 1 người là chủ hộ, trường hợp cần đổi chủ hộ, đổi quan hệ của 1 người bất kỳ khác lên làm chủ hộ trước.

# Xóa một cư dân

## Yêu cầu

| Trường       | Thông tin              |
| ------------ | ---------------------- |
| Mức xác thực | `Admin`                |
| Phương thức  | `DELETE`               |
| Endpoint     | `/api/resident/delete` |

## Thân yêu cầu

| Tên trường | Kiểu dữ liệu | Ghi chú         |
| ---------- | ------------ | --------------- |
| `id`       | `integer`    | Id cư dân hợp lệ |

Xóa hồ sơ cư dân và các tài khoản có `belongs-to` trỏ tới cư dân này trong cùng một transaction. Phiên đăng nhập của các tài khoản bị xóa được thu hồi.

## Thất bại

| Lý do thất bại    | Phản hồi |
| ---------------- | -------- |
| `id` không tồn tại | HTTP 404 |
| Tài khoản liên kết còn được phương tiện tham chiếu | HTTP 409 |

Khi trả HTTP 409, cư dân, tài khoản, phương tiện và phiên đăng nhập được giữ nguyên. Cần xử lý các phương tiện liên quan trước khi xóa lại, kể cả yêu cầu phương tiện chưa được duyệt.

## Thân phản hồi

Không sử dụng. Thành công trả HTTP 204.
