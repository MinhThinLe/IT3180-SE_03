# Đăng nhập và tài khoản

Xem [hướng dẫn chuẩn bị và tài khoản](README.md). Chạy giao diện và API trên hai bản sao sạch nếu các ca có ghi dữ liệu.

## Kiểm thử trên giao diện

| Mã | Mức | Bước thực hiện | Kết quả mong đợi | SQL |
|---|---|---|---|---|
| TC01 | P0 | Đăng nhập lần lượt bằng 5 tài khoản. Đăng xuất giữa các lần thử | Quản trị thấy mục **Tài khoản**. Kế toán thấy **Sổ thu**. Mỗi cư dân vào **Căn hộ** và thấy đúng căn của mình | Q1 |
| TC02 | P1 | Nhập đúng tên tài khoản, sai mật khẩu. Sau khi thấy báo lỗi, nhập lại mật khẩu đúng | Lần đầu vẫn ở trang đăng nhập. Lần sau vào đúng màn hình của vai trò | |
| TK-01 | P1 | Quản trị mở **Tài khoản**, tìm `0900000601`, đổi bộ lọc giữa **Cư dân** và **Kế toán** | Tài khoản hiện ở bộ lọc Cư dân và biến mất khi chọn Kế toán | Q1 |
| TK-02 | P1 | Mở hồ sơ Nguyễn Minh Quân trong căn 601 rồi kiểm tra thao tác tạo tài khoản ở danh sách thành viên | Nút tạo tài khoản của hồ sơ đã có tài khoản bị vô hiệu hóa | Q1 |


## Kiểm thử API thủ công

Đã chạy trên bản sao SQLite riêng với backend tại `a96982c`. Các ca giao diện bên trên chưa chạy trong đợt này.

| Mã | Yêu cầu trong Postman | Kết quả mong đợi | Trạng thái | Kết quả thực tế |
|---|---|---|---|---|
| API-TK-01 | Mỗi tài khoản dùng **Basic Auth** gửi `POST /api`, rồi gửi `GET /api/role` với cookie vừa nhận | Đăng nhập 200 có `Session-Token`. Vai trò lần lượt là `admin`, `accountant` hoặc `resident` | **PASS** | Cả 5 tài khoản trả 200, có cookie và nhận đúng vai trò. |
| API-TK-02 | Gửi `POST /api` với đúng tên đăng nhập và sai mật khẩu | 403 | **PASS** | 403, không cấp cookie. |
| API-TK-03 | Gửi `POST /api/logout` bằng phiên đã đăng nhập. Dùng lại cookie cũ gọi `GET /api/role` | Đăng xuất thành công. Cookie cũ bị từ chối 401 | **PASS** | Đăng xuất 200. Cookie cũ trả 401. |
| API-TK-04 | Gửi `POST /api/users` với JSON `{"username":"0900000601"}`, thử bằng quản trị rồi kế toán | Quản trị nhận 200 và tìm được một tài khoản cư dân. Kế toán nhận 403 | **PASS** | Quản trị nhận 200 và đúng một tài khoản cư dân. Kế toán nhận 403. |

## SQL đối chiếu


### Q1. Tài khoản, vai trò và căn liên kết

```sql
SELECT u.username, ro.name AS role, r.name AS resident, r.apartment_id
FROM Users u
JOIN Roles ro ON ro.id = u.role_id
LEFT JOIN Residents r ON r.id = u.belongs_to
ORDER BY u.id;
```
