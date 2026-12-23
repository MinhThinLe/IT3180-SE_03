# Kiểm thử Bluemoon

Mỗi file gồm ba phần: thao tác trên giao diện, yêu cầu API gửi thủ công bằng Postman và truy vấn SQL để đối chiếu. DB mẫu có **30 tầng, 74 căn hộ, 57 cư dân và 262 khoản thu theo căn**.

## Chọn chức năng

| File | Nội dung |
|---|---|
| [01. Đăng nhập và tài khoản](01-dang-nhap-va-tai-khoan.md) | Đăng nhập, đăng xuất, vai trò và tìm tài khoản |
| [02. Căn hộ và phân quyền](02-can-ho-va-phan-quyen.md) | Lọc tầng, xem căn trống và phạm vi dữ liệu cư dân |
| [03. Hồ sơ cư dân](03-ho-so-cu-dan.md) | Thêm, sửa, xóa và xử lý xung đột khi còn xe |
| [04. Khoản thu và sổ thu](04-khoan-thu-va-so-thu.md) | Tạo khoản, thu tiền, hoàn tác, kiểm tra quyền và xóa khoản |
| [05. Nhập khoản thu CSV](05-nhap-khoan-thu-csv.md) | File đúng, sai CCCD và hai dòng trùng căn |
| [06. Phương tiện](06-phuong-tien.md) | Đăng ký xe, xem hàng chờ, duyệt và từ chối |

## Chuẩn bị

Dùng bộ thư mục `demo-sqlite` đã bàn giao cùng DB mẫu và đặt ở thư mục gốc repo trước khi chạy.

1. Từ thư mục gốc repo đã build, chạy `pwsh -NoProfile -File .\demo-sqlite\run.ps1 -Port 3050`.
2. Mở [Bluemoon](http://127.0.0.1:3050/). Ghi lại đường dẫn `demo.sqlite` mà runner in ra.
3. Mở bản sao `demo.sqlite` trong DB Browser for SQLite ở chế độ chỉ đọc. Vào **Execute SQL** để đối chiếu.
4. Với ca làm thay đổi dữ liệu, nhấn Ctrl+C và chạy lại để lấy bản sạch trước ca tiếp theo. Nếu ca yêu cầu làm tiếp từ ca trước, giữ cùng phiên chạy. Khi đã thử một luồng ghi trên giao diện, dùng bản sạch để thử lại luồng đó qua API.

| Vai trò | Tài khoản |
|---|---|
| Quản trị | `john bluemoon` |
| Kế toán | `avengerz` |
| Cư dân căn 601 | `0900000601` |
| Cư dân căn 2002 | `0900002002` |
| Cư dân căn 3001 | `0900003001` |

Mật khẩu chung là `2026`. Giữ dấu cách trong `john bluemoon` và số 0 đầu trong tên đăng nhập cư dân.

## Gửi yêu cầu bằng Postman

1. Tạo yêu cầu `POST http://127.0.0.1:3050/api`. Chọn **Authorization → Basic Auth** và nhập tài khoản thuộc vai trò cần thử.
2. Gửi yêu cầu và xem cookie `Session-Token` trong phản hồi. Với các yêu cầu tiếp theo, dùng cookie của đúng tài khoản. Khi thử nhiều vai trò, xem lại cookie trong Postman sau mỗi lần đăng nhập. Nếu cần giữ nhiều phiên cùng lúc, chép giá trị từng phiên rồi gửi header `Cookie: Session-Token=<giá trị>` và tắt cookie jar ở yêu cầu đó.
3. Ghép đường dẫn trong từng ca với `http://127.0.0.1:3050`. Với JSON chọn **Body → raw → JSON**. Với CSV chọn **Body → form-data** và đặt đúng kiểu **File** cho `content`.
4. Ghi mã HTTP và phần dữ liệu cần đối chiếu. Khi ca có thay đổi dữ liệu, chạy nhóm SQL được ghi trong file chức năng trên bản SQLite của phiên đó. `paid` bằng 1 nghĩa là đã thu. `approved` bằng 1 nghĩa là đã duyệt.

## Ghi kết quả

Chạy P0 trước, sau đó đến P1. Ghi **Bị chặn** khi bản build chưa có thao tác cần kiểm thử. Các cột trong bảng ca là kết quả mong đợi.

| Mã ca | Giao diện / API | Kết quả thực tế | Trạng thái | Ảnh, HTTP hoặc kết quả SQL |
|---|---|---|---|---|
| | | | Đạt / Không đạt / Chưa chạy / Bị chặn | |
