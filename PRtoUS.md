# Đối chiếu user story và pull request Bluemoon

Nguồn user story lấy từ `W02_SE03.xlsx`, sheet `Product backlog` (B2:C18) và sheet `User story` (A2:E18). Nguồn PR lấy từ [GitHub IT3180-SE_03](https://github.com/MinhThinLe/IT3180-SE_03/pulls?q=is%3Apr). Mã hiện tại được đối chiếu ở [main `c93e7e5`](https://github.com/MinhThinLe/IT3180-SE_03/tree/c93e7e5).

Đối chiếu 17 user story với 144 PR, gồm 124 PR đã merge và 20 PR đã đóng chưa merge. Bảng dựa trên tiêu đề, mô tả PR và các phần mã liên quan. Cột “Mức bao phủ” ghi nhận phạm vi có bằng chứng từ các nguồn này. Các tiêu chí chưa xác minh bằng kiểm thử được ghi tại từng story.

## User story → PR

| Mã | Tên trong Product backlog | PR chính | PR liên quan | Mức bao phủ |
| --- | --- | --- | --- | --- |
| [US-01](#us-01) | Đăng nhập hệ thống | [#14](https://github.com/MinhThinLe/IT3180-SE_03/pull/14), [#17](https://github.com/MinhThinLe/IT3180-SE_03/pull/17), [#40](https://github.com/MinhThinLe/IT3180-SE_03/pull/40), [#69](https://github.com/MinhThinLe/IT3180-SE_03/pull/69), [#82](https://github.com/MinhThinLe/IT3180-SE_03/pull/82), [#92](https://github.com/MinhThinLe/IT3180-SE_03/pull/92) | [#11](https://github.com/MinhThinLe/IT3180-SE_03/pull/11), [#31](https://github.com/MinhThinLe/IT3180-SE_03/pull/31), [#57](https://github.com/MinhThinLe/IT3180-SE_03/pull/57), [#64](https://github.com/MinhThinLe/IT3180-SE_03/pull/64), [#67](https://github.com/MinhThinLe/IT3180-SE_03/pull/67), [#68](https://github.com/MinhThinLe/IT3180-SE_03/pull/68), [#70](https://github.com/MinhThinLe/IT3180-SE_03/pull/70), [#73](https://github.com/MinhThinLe/IT3180-SE_03/pull/73), [#168](https://github.com/MinhThinLe/IT3180-SE_03/pull/168) | Có triển khai luồng chính |
| [US-02](#us-02) | Database schema | [#5](https://github.com/MinhThinLe/IT3180-SE_03/pull/5), [#9](https://github.com/MinhThinLe/IT3180-SE_03/pull/9), [#24](https://github.com/MinhThinLe/IT3180-SE_03/pull/24) | [#1](https://github.com/MinhThinLe/IT3180-SE_03/pull/1), [#30](https://github.com/MinhThinLe/IT3180-SE_03/pull/30), [#106](https://github.com/MinhThinLe/IT3180-SE_03/pull/106) | Có lược đồ khoản thu |
| [US-03](#us-03) | API truy xuất giao dịch | [#37](https://github.com/MinhThinLe/IT3180-SE_03/pull/37), [#121](https://github.com/MinhThinLe/IT3180-SE_03/pull/121), [#123](https://github.com/MinhThinLe/IT3180-SE_03/pull/123) | [#33](https://github.com/MinhThinLe/IT3180-SE_03/pull/33), [#91](https://github.com/MinhThinLe/IT3180-SE_03/pull/91) | Một phần |
| [US-04](#us-04) | Thông báo khoản thu | — | — | Chưa tìm thấy PR triển khai |
| [US-05](#us-05) | Chọn khoản thu | [#44](https://github.com/MinhThinLe/IT3180-SE_03/pull/44) | [#29](https://github.com/MinhThinLe/IT3180-SE_03/pull/29), [#42](https://github.com/MinhThinLe/IT3180-SE_03/pull/42), [#107](https://github.com/MinhThinLe/IT3180-SE_03/pull/107), [#186](https://github.com/MinhThinLe/IT3180-SE_03/pull/186) | Có giao diện cũ. Luồng hiện tại khác vai trò |
| [US-06](#us-06) | Tích hợp ví điện tử | — | — | Chưa tìm thấy PR triển khai |
| [US-07](#us-07) | Quản lý khoản thu | [#21](https://github.com/MinhThinLe/IT3180-SE_03/pull/21), [#26](https://github.com/MinhThinLe/IT3180-SE_03/pull/26), [#28](https://github.com/MinhThinLe/IT3180-SE_03/pull/28), [#91](https://github.com/MinhThinLe/IT3180-SE_03/pull/91) | [#15](https://github.com/MinhThinLe/IT3180-SE_03/pull/15), [#18](https://github.com/MinhThinLe/IT3180-SE_03/pull/18), [#20](https://github.com/MinhThinLe/IT3180-SE_03/pull/20), [#23](https://github.com/MinhThinLe/IT3180-SE_03/pull/23), [#41](https://github.com/MinhThinLe/IT3180-SE_03/pull/41), [#43](https://github.com/MinhThinLe/IT3180-SE_03/pull/43), [#47](https://github.com/MinhThinLe/IT3180-SE_03/pull/47), [#58](https://github.com/MinhThinLe/IT3180-SE_03/pull/58), [#72](https://github.com/MinhThinLe/IT3180-SE_03/pull/72), [#97](https://github.com/MinhThinLe/IT3180-SE_03/pull/97), [#140](https://github.com/MinhThinLe/IT3180-SE_03/pull/140) | Có tạo/xóa và đổi trạng thái. Còn thiếu điều kiện xóa theo AC |
| [US-08](#us-08) | Giao diện quản lý khoản thu | [#32](https://github.com/MinhThinLe/IT3180-SE_03/pull/32), [#40](https://github.com/MinhThinLe/IT3180-SE_03/pull/40), [#107](https://github.com/MinhThinLe/IT3180-SE_03/pull/107), [#153](https://github.com/MinhThinLe/IT3180-SE_03/pull/153), [#170](https://github.com/MinhThinLe/IT3180-SE_03/pull/170) | [#134](https://github.com/MinhThinLe/IT3180-SE_03/pull/134), [#187](https://github.com/MinhThinLe/IT3180-SE_03/pull/187) | Có giao diện. Cần đối chiếu thêm AC |
| [US-09](#us-09) | Giao diện truy xuất giao dịch | [#44](https://github.com/MinhThinLe/IT3180-SE_03/pull/44), [#177](https://github.com/MinhThinLe/IT3180-SE_03/pull/177) | [#29](https://github.com/MinhThinLe/IT3180-SE_03/pull/29), [#42](https://github.com/MinhThinLe/IT3180-SE_03/pull/42), [#53](https://github.com/MinhThinLe/IT3180-SE_03/pull/53), [#121](https://github.com/MinhThinLe/IT3180-SE_03/pull/121), [#176](https://github.com/MinhThinLe/IT3180-SE_03/pull/176), [#186](https://github.com/MinhThinLe/IT3180-SE_03/pull/186), [#187](https://github.com/MinhThinLe/IT3180-SE_03/pull/187) | Có tra cứu khoản thu |
| [US-10](#us-10) | Giao diện tra cứu hóa đơn | [#123](https://github.com/MinhThinLe/IT3180-SE_03/pull/123), [#158](https://github.com/MinhThinLe/IT3180-SE_03/pull/158) | [#140](https://github.com/MinhThinLe/IT3180-SE_03/pull/140), [#175](https://github.com/MinhThinLe/IT3180-SE_03/pull/175) | Một phần |
| [US-11](#us-11) | Xuất hóa đơn | — | [#121](https://github.com/MinhThinLe/IT3180-SE_03/pull/121), [#177](https://github.com/MinhThinLe/IT3180-SE_03/pull/177), [#186](https://github.com/MinhThinLe/IT3180-SE_03/pull/186) | Chưa tìm thấy PR xuất Excel/PDF |
| [US-12](#us-12) | Tra cứu dân cư | [#35](https://github.com/MinhThinLe/IT3180-SE_03/pull/35), [#99](https://github.com/MinhThinLe/IT3180-SE_03/pull/99), [#101](https://github.com/MinhThinLe/IT3180-SE_03/pull/101), [#129](https://github.com/MinhThinLe/IT3180-SE_03/pull/129) | [#71](https://github.com/MinhThinLe/IT3180-SE_03/pull/71), [#131](https://github.com/MinhThinLe/IT3180-SE_03/pull/131), [#151](https://github.com/MinhThinLe/IT3180-SE_03/pull/151), [#175](https://github.com/MinhThinLe/IT3180-SE_03/pull/175), [#188](https://github.com/MinhThinLe/IT3180-SE_03/pull/188) | Có tra cứu căn hộ và thành viên |
| [US-13](#us-13) | Quản lý nhân khẩu | [#100](https://github.com/MinhThinLe/IT3180-SE_03/pull/100), [#101](https://github.com/MinhThinLe/IT3180-SE_03/pull/101), [#129](https://github.com/MinhThinLe/IT3180-SE_03/pull/129), [#131](https://github.com/MinhThinLe/IT3180-SE_03/pull/131), [#132](https://github.com/MinhThinLe/IT3180-SE_03/pull/132), [#155](https://github.com/MinhThinLe/IT3180-SE_03/pull/155) | [#6](https://github.com/MinhThinLe/IT3180-SE_03/pull/6), [#93](https://github.com/MinhThinLe/IT3180-SE_03/pull/93), [#94](https://github.com/MinhThinLe/IT3180-SE_03/pull/94), [#96](https://github.com/MinhThinLe/IT3180-SE_03/pull/96), [#151](https://github.com/MinhThinLe/IT3180-SE_03/pull/151), [#154](https://github.com/MinhThinLe/IT3180-SE_03/pull/154), [#188](https://github.com/MinhThinLe/IT3180-SE_03/pull/188) | Có thêm, xem, sửa. Chưa thấy nhật ký biến động |
| [US-14](#us-14) | Quản lý phương tiện | [#120](https://github.com/MinhThinLe/IT3180-SE_03/pull/120) | [#98](https://github.com/MinhThinLe/IT3180-SE_03/pull/98), [#104](https://github.com/MinhThinLe/IT3180-SE_03/pull/104), [#111](https://github.com/MinhThinLe/IT3180-SE_03/pull/111), [#116](https://github.com/MinhThinLe/IT3180-SE_03/pull/116), [#117](https://github.com/MinhThinLe/IT3180-SE_03/pull/117), [#118](https://github.com/MinhThinLe/IT3180-SE_03/pull/118), [#122](https://github.com/MinhThinLe/IT3180-SE_03/pull/122), [#158](https://github.com/MinhThinLe/IT3180-SE_03/pull/158), [#159](https://github.com/MinhThinLe/IT3180-SE_03/pull/159), [#160](https://github.com/MinhThinLe/IT3180-SE_03/pull/160) | Có API tra cứu theo căn hộ |
| [US-15](#us-15) | Phí gửi xe | [#139](https://github.com/MinhThinLe/IT3180-SE_03/pull/139) | [#111](https://github.com/MinhThinLe/IT3180-SE_03/pull/111), [#118](https://github.com/MinhThinLe/IT3180-SE_03/pull/118), [#120](https://github.com/MinhThinLe/IT3180-SE_03/pull/120) | Có tính phí tự động định kỳ |
| [US-16](#us-16) | Quản lý thu hộ | [#147](https://github.com/MinhThinLe/IT3180-SE_03/pull/147), [#172](https://github.com/MinhThinLe/IT3180-SE_03/pull/172), [#175](https://github.com/MinhThinLe/IT3180-SE_03/pull/175) | [#171](https://github.com/MinhThinLe/IT3180-SE_03/pull/171), [#174](https://github.com/MinhThinLe/IT3180-SE_03/pull/174), [#187](https://github.com/MinhThinLe/IT3180-SE_03/pull/187) | Có nhập khoản thu theo căn hộ. Thiếu quản lý riêng theo NCC |
| [US-17](#us-17) | Quản lý thu hộ | — | [#147](https://github.com/MinhThinLe/IT3180-SE_03/pull/147), [#172](https://github.com/MinhThinLe/IT3180-SE_03/pull/172) | Chưa tìm thấy PR triển khai đối chiếu |

## Căn cứ đối chiếu

### US-01

API xác thực, giao diện đăng nhập, phiên và phân quyền. Các PR đăng xuất và khôi phục trạng thái hỗ trợ vòng đời phiên.

### US-02

Bảng `Fees` và `FeeTypes` lưu khoản thu và trạng thái `paid` theo căn hộ, có ràng buộc FK và UNIQUE. Chưa thấy bảng nhật ký ghi từng lần thanh toán trong lược đồ hiện tại.

### US-03

Có API xem khoản thu theo căn hộ và tổng hợp đã/chưa nộp. PR #33 là API client frontend. Chưa thấy API lịch sử từng giao dịch có thời điểm nộp và lọc theo thời gian.

### US-04

Chưa thấy luồng phát hành khoản thu rồi gửi thông báo in-app/email cho cư dân. PR #58 sửa thông báo lỗi tạo khoản thu.

### US-05

PR #44 triển khai chọn nhiều khoản và tính tổng, rồi chuyển sang màn tra cứu. Sau khi frontend được viết lại ở #107, chức năng chọn nhiều khoản hiện thấy ở Sổ thu dành cho Kế toán (#186). Chưa thấy luồng cư dân chọn khoản để thanh toán trên `main`.

### US-06

Chưa thấy tích hợp cổng thanh toán hoặc webhook xác nhận tự động. Thao tác xác nhận trong Sổ thu là do Kế toán thực hiện.

### US-07

Trên `main`, Admin tạo và xóa khoản thu. Kế toán dùng `POST /api/fee/edit` để đổi trạng thái đã thu/chưa thu. Hàm xóa hiện xóa theo loại phí mà không kiểm tra `paid`, nên tiêu chí chặn xóa khoản đã phát sinh giao dịch chưa được đáp ứng theo mã nguồn. [Đặc tả API](backend/docs/api-spec.md#sửa-khoản-thu) · [Hàm xóa trên main](https://github.com/MinhThinLe/IT3180-SE_03/blob/c93e7e5/backend/bluemoon_database/src/fees.rs#L192-L202).

### US-08

Có giao diện tạo, liệt kê, phân biệt bắt buộc/tự nguyện và xóa. PR #40 có chỉnh sửa ở giao diện cũ. Cần kiểm tra riêng thao tác sửa loại phí và phân trang trên giao diện hiện tại. PR #187 là phần cải tiến desktop đã đóng, chưa merge.

### US-09

Có màn tra cứu và bảng khoản thu cho Kế toán. Chưa xác minh đầy đủ bộ lọc theo AC và thời gian phản hồi dưới 2 giây.

### US-10

Cư dân xem khoản thu của căn hộ, số tiền, hạn nộp và trạng thái. Chưa thấy chi tiết chỉ số tiêu thụ, đơn giá theo hóa đơn và tải PDF.

### US-11

Có dữ liệu đã/chưa nộp và Sổ thu theo căn hộ. Chưa thấy chức năng kết xuất theo story.

### US-12

Có API và giao diện xem căn hộ, thành viên và quan hệ với chủ hộ. Chưa xác minh đủ tìm theo tên và hiển thị đầy đủ trạng thái tạm trú/tạm vắng.

### US-13

API và giao diện thêm, xem, sửa cư dân. PR #154 bổ sung xóa hồ sơ và tài khoản liên kết. Chưa thấy nhật ký lịch sử biến động nhân khẩu theo AC.

### US-14

PR #120 trả danh sách phương tiện của căn hộ. Các PR liên quan bổ sung lược đồ, đăng ký, duyệt, giao diện và xác định đúng căn hộ. Chưa đo mốc dưới 1 giây.

### US-15

Backend tính phí theo loại xe bằng tác vụ hằng tháng. Chưa thấy API tính theo yêu cầu, bảng kê từng xe hoặc xử lý vượt định mức theo AC.

### US-16

PR #147 tạo hàng loạt theo CSV và #172 thêm hạn nộp. #171 thêm giao diện, bị #174 hoàn tác. `main` hiện có lại form nhập CSV từ #175, qua luồng tạo phí của Admin. Chưa thấy danh mục NCC và báo cáo thu hộ tách riêng cho Kế toán.

### US-17

Nội dung story là đối chiếu với hóa đơn nhà cung cấp. Hai PR liên quan hỗ trợ nhập khoản thu. Chưa thấy so sánh thực thu với hóa đơn, cảnh báo chênh lệch hoặc báo cáo đối soát.

## Danh sách đầy đủ tên PR

Dấu “—” ở cột User story chỉ các PR chưa có liên hệ trực tiếp đủ rõ với 17 story, chẳng hạn PR về CI, công cụ, hạ tầng hoặc tính năng tài khoản nằm ngoài nội dung story đăng nhập.

| PR | Tiêu đề GitHub | Trạng thái | User story |
| --- | --- | --- | --- |
| [#1](https://github.com/MinhThinLe/IT3180-SE_03/pull/1) | Sử dụng SQLite làm cơ sở dữ liệu | Đã merge | Liên quan [US-02](#us-02) |
| [#2](https://github.com/MinhThinLe/IT3180-SE_03/pull/2) | Sử dụng Rust làm ngôn ngữ backend | Đã merge | — |
| [#3](https://github.com/MinhThinLe/IT3180-SE_03/pull/3) | Sử dụng react cho frontend | Đã merge | — |
| [#4](https://github.com/MinhThinLe/IT3180-SE_03/pull/4) | chore: initial backend commit | Đã merge | — |
| [#5](https://github.com/MinhThinLe/IT3180-SE_03/pull/5) | Lược đồ cơ sở dữ liệu | Đã merge | Chính [US-02](#us-02) |
| [#6](https://github.com/MinhThinLe/IT3180-SE_03/pull/6) | đã thêm move_in out | Đã merge | Liên quan [US-13](#us-13) |
| [#7](https://github.com/MinhThinLe/IT3180-SE_03/pull/7) | Cấu hình máy chủ | Đã merge | — |
| [#8](https://github.com/MinhThinLe/IT3180-SE_03/pull/8) | create table | Đã đóng, chưa merge | — |
| [#9](https://github.com/MinhThinLe/IT3180-SE_03/pull/9) | Tạo bảng CSDL | Đã merge | Chính [US-02](#us-02) |
| [#10](https://github.com/MinhThinLe/IT3180-SE_03/pull/10) | Đọc cấu hình từ file | Đã merge | — |
| [#11](https://github.com/MinhThinLe/IT3180-SE_03/pull/11) | Tạo người dùng mặc định | Đã merge | Liên quan [US-01](#us-01) |
| [#12](https://github.com/MinhThinLe/IT3180-SE_03/pull/12) | Công cụ cho phát triển backend | Đã merge | — |
| [#13](https://github.com/MinhThinLe/IT3180-SE_03/pull/13) | Thêm khóa ngoại vào init_tables để liên kết fees với feetype, đã thêm thiết kế API sơ bộ | Đã đóng, chưa merge | — |
| [#14](https://github.com/MinhThinLe/IT3180-SE_03/pull/14) | Xác thực | Đã merge | Chính [US-01](#us-01) |
| [#15](https://github.com/MinhThinLe/IT3180-SE_03/pull/15) | Định nghĩa API khoản thu | Đã merge | Liên quan [US-07](#us-07) |
| [#16](https://github.com/MinhThinLe/IT3180-SE_03/pull/16) | Đề xuất quy trình phát triển frontend | Đã đóng, chưa merge | — |
| [#17](https://github.com/MinhThinLe/IT3180-SE_03/pull/17) | Kiểm tra trạng thái đăng nhập | Đã merge | Chính [US-01](#us-01) |
| [#18](https://github.com/MinhThinLe/IT3180-SE_03/pull/18) | API thêm loại khoản phí | Đã merge | Liên quan [US-07](#us-07) |
| [#19](https://github.com/MinhThinLe/IT3180-SE_03/pull/19) | Loại bỏ phụ thuộc trùng lặp | Đã merge | — |
| [#20](https://github.com/MinhThinLe/IT3180-SE_03/pull/20) | Lấy loại phí | Đã merge | Liên quan [US-07](#us-07) |
| [#21](https://github.com/MinhThinLe/IT3180-SE_03/pull/21) | Thêm khoản thu | Đã merge | Chính [US-07](#us-07) |
| [#22](https://github.com/MinhThinLe/IT3180-SE_03/pull/22) | Thêm API crud | Đã đóng, chưa merge | — |
| [#23](https://github.com/MinhThinLe/IT3180-SE_03/pull/23) | Mở rộng định nghĩa API | Đã merge | Liên quan [US-07](#us-07) |
| [#24](https://github.com/MinhThinLe/IT3180-SE_03/pull/24) | Cập nhật database schema | Đã merge | Chính [US-02](#us-02) |
| [#25](https://github.com/MinhThinLe/IT3180-SE_03/pull/25) | Cập nhật mã nguồn | Đã merge | — |
| [#26](https://github.com/MinhThinLe/IT3180-SE_03/pull/26) | Xóa khoản thu | Đã merge | Chính [US-07](#us-07) |
| [#27](https://github.com/MinhThinLe/IT3180-SE_03/pull/27) | Thêm trạng thái cài đặt cho API | Đã merge | — |
| [#28](https://github.com/MinhThinLe/IT3180-SE_03/pull/28) | Sửa khoản thu | Đã merge | Chính [US-07](#us-07) |
| [#29](https://github.com/MinhThinLe/IT3180-SE_03/pull/29) | Thêm giao diện xem khoản nộp và yêu cầu tra cứu | Đã đóng, chưa merge | Liên quan [US-05](#us-05), Liên quan [US-09](#us-09) |
| [#30](https://github.com/MinhThinLe/IT3180-SE_03/pull/30) | Di chuyển `database` sang crate riêng | Đã merge | Liên quan [US-02](#us-02) |
| [#31](https://github.com/MinhThinLe/IT3180-SE_03/pull/31) | Tách tính năng xác thực sang module riêng | Đã merge | Liên quan [US-01](#us-01) |
| [#32](https://github.com/MinhThinLe/IT3180-SE_03/pull/32) | Feat/fee management UI | Đã merge | Chính [US-08](#us-08) |
| [#33](https://github.com/MinhThinLe/IT3180-SE_03/pull/33) | Feat/transaction api client | Đã merge | Liên quan [US-03](#us-03) |
| [#34](https://github.com/MinhThinLe/IT3180-SE_03/pull/34) | Feat/frontend UI | Đã đóng, chưa merge | — |
| [#35](https://github.com/MinhThinLe/IT3180-SE_03/pull/35) | Liệt kê căn hộ | Đã merge | Chính [US-12](#us-12) |
| [#36](https://github.com/MinhThinLe/IT3180-SE_03/pull/36) | Thêm dữ liệu mẫu | Đã đóng, chưa merge | — |
| [#37](https://github.com/MinhThinLe/IT3180-SE_03/pull/37) | Liệt kê khoản phí | Đã merge | Chính [US-03](#us-03) |
| [#40](https://github.com/MinhThinLe/IT3180-SE_03/pull/40) | Thêm giao diện login và quản lí phí dịch vụ | Đã merge | Chính [US-01](#us-01), Chính [US-08](#us-08) |
| [#41](https://github.com/MinhThinLe/IT3180-SE_03/pull/41) | Trả lỗi nếu không có bản ghi được sửa | Đã merge | Liên quan [US-07](#us-07) |
| [#42](https://github.com/MinhThinLe/IT3180-SE_03/pull/42) | Tích hợp giao diện chọn khoản nộp và tra cứu khoản thu | Đã đóng, chưa merge | Liên quan [US-05](#us-05), Liên quan [US-09](#us-09) |
| [#43](https://github.com/MinhThinLe/IT3180-SE_03/pull/43) | Sử dụng serde để khử tuần tự hóa yêu cầu | Đã merge | Liên quan [US-07](#us-07) |
| [#44](https://github.com/MinhThinLe/IT3180-SE_03/pull/44) | Tích hợp giao diện chọn khoản nộp và tra cứu khoản thu | Đã merge | Chính [US-05](#us-05), Chính [US-09](#us-09) |
| [#45](https://github.com/MinhThinLe/IT3180-SE_03/pull/45) | Bật thêm lints cho backend | Đã merge | — |
| [#46](https://github.com/MinhThinLe/IT3180-SE_03/pull/46) | CI với Nix | Đã merge | — |
| [#47](https://github.com/MinhThinLe/IT3180-SE_03/pull/47) | Từ chối loại phí trùng lặp | Đã merge | Liên quan [US-07](#us-07) |
| [#51](https://github.com/MinhThinLe/IT3180-SE_03/pull/51) | Github CI | Đã merge | — |
| [#53](https://github.com/MinhThinLe/IT3180-SE_03/pull/53) | feat: hoàn thiện giao diện chức năng frontend sprint 1 | Đã đóng, chưa merge | Liên quan [US-09](#us-09) |
| [#54](https://github.com/MinhThinLe/IT3180-SE_03/pull/54) | Bổ sung CI cho api lấy loại phí | Đã merge | — |
| [#55](https://github.com/MinhThinLe/IT3180-SE_03/pull/55) | Bật linting cho backend | Đã merge | — |
| [#56](https://github.com/MinhThinLe/IT3180-SE_03/pull/56) | Đính kèm SQLite vào sản phẩm build | Đã merge | — |
| [#57](https://github.com/MinhThinLe/IT3180-SE_03/pull/57) | Định nghĩa API quản lý phiên | Đã merge | Liên quan [US-01](#us-01) |
| [#58](https://github.com/MinhThinLe/IT3180-SE_03/pull/58) | Thêm khoản thu không thông báo thất bại | Đã merge | Liên quan [US-07](#us-07) |
| [#59](https://github.com/MinhThinLe/IT3180-SE_03/pull/59) | Code CI gọn hơn | Đã merge | — |
| [#60](https://github.com/MinhThinLe/IT3180-SE_03/pull/60) | Issue templates | Đã merge | — |
| [#61](https://github.com/MinhThinLe/IT3180-SE_03/pull/61) | Update issue templates | Đã merge | — |
| [#62](https://github.com/MinhThinLe/IT3180-SE_03/pull/62) | Feat/add api | Đã đóng, chưa merge | — |
| [#63](https://github.com/MinhThinLe/IT3180-SE_03/pull/63) | Thêm đăng xuất | Đã đóng, chưa merge | — |
| [#64](https://github.com/MinhThinLe/IT3180-SE_03/pull/64) | Hoàn thiện đăng xuất với API | Đã merge | Liên quan [US-01](#us-01) |
| [#67](https://github.com/MinhThinLe/IT3180-SE_03/pull/67) | Ci/logout | Đã merge | Liên quan [US-01](#us-01) |
| [#68](https://github.com/MinhThinLe/IT3180-SE_03/pull/68) | Tạo ngẫu nhiên cookie phiên | Đã merge | Liên quan [US-01](#us-01) |
| [#69](https://github.com/MinhThinLe/IT3180-SE_03/pull/69) | Thêm api lấy phiên hiện tại | Đã merge | Chính [US-01](#us-01) |
| [#70](https://github.com/MinhThinLe/IT3180-SE_03/pull/70) | Thêm phiên đăng xuất frontend | Đã merge | Liên quan [US-01](#us-01) |
| [#71](https://github.com/MinhThinLe/IT3180-SE_03/pull/71) | Định nghĩa API tra cứu nhân khẩu/hộ gia đình | Đã merge | Liên quan [US-12](#us-12) |
| [#72](https://github.com/MinhThinLe/IT3180-SE_03/pull/72) | Dùng cơ sở dữ liệu để kiểm tra tính hợp lệ đầu vào | Đã merge | Liên quan [US-07](#us-07) |
| [#73](https://github.com/MinhThinLe/IT3180-SE_03/pull/73) | Tích hợp giao diện BlueMoon và đăng xuất | Đã merge | Liên quan [US-01](#us-01) |
| [#74](https://github.com/MinhThinLe/IT3180-SE_03/pull/74) | Cập nhật hướng dẫn chạy Bluemoon | Đã merge | — |
| [#79](https://github.com/MinhThinLe/IT3180-SE_03/pull/79) | Định nghĩa API quản lý người dùng | Đã merge | — |
| [#80](https://github.com/MinhThinLe/IT3180-SE_03/pull/80) | Cập nhật các trường API thành kebab-case | Đã merge | — |
| [#81](https://github.com/MinhThinLe/IT3180-SE_03/pull/81) | API thêm người dùng | Đã merge | — |
| [#82](https://github.com/MinhThinLe/IT3180-SE_03/pull/82) | Phân quyền tốt hơn | Đã merge | Chính [US-01](#us-01) |
| [#83](https://github.com/MinhThinLe/IT3180-SE_03/pull/83) | docs: propose React and web-adapted HIG guidance | Đã đóng, chưa merge | — |
| [#84](https://github.com/MinhThinLe/IT3180-SE_03/pull/84) | Cập nhật tài liệu | Đã merge | — |
| [#87](https://github.com/MinhThinLe/IT3180-SE_03/pull/87) | Cài đặt API xóa người dùng | Đã merge | — |
| [#89](https://github.com/MinhThinLe/IT3180-SE_03/pull/89) | API liệt kê các vai trò | Đã merge | — |
| [#90](https://github.com/MinhThinLe/IT3180-SE_03/pull/90) | API tạo người dùng thuận tiện hơn | Đã merge | — |
| [#91](https://github.com/MinhThinLe/IT3180-SE_03/pull/91) | Thiết kế và cài đặt lại các API | Đã merge | Liên quan [US-03](#us-03), Chính [US-07](#us-07) |
| [#92](https://github.com/MinhThinLe/IT3180-SE_03/pull/92) | Quản lý phiên tốt hơn | Đã merge | Chính [US-01](#us-01) |
| [#93](https://github.com/MinhThinLe/IT3180-SE_03/pull/93) | feat: add các api cư dân | Đã đóng, chưa merge | Liên quan [US-13](#us-13) |
| [#94](https://github.com/MinhThinLe/IT3180-SE_03/pull/94) | Feat/api citizen | Đã đóng, chưa merge | Liên quan [US-13](#us-13) |
| [#95](https://github.com/MinhThinLe/IT3180-SE_03/pull/95) | API liệt kê người dùng | Đã merge | — |
| [#96](https://github.com/MinhThinLe/IT3180-SE_03/pull/96) | Feat/api citizen | Đã đóng, chưa merge | Liên quan [US-13](#us-13) |
| [#97](https://github.com/MinhThinLe/IT3180-SE_03/pull/97) | API chính quy hơn | Đã merge | Liên quan [US-07](#us-07) |
| [#98](https://github.com/MinhThinLe/IT3180-SE_03/pull/98) | Định nghĩa API quản lý phương tiện | Đã merge | Liên quan [US-14](#us-14) |
| [#99](https://github.com/MinhThinLe/IT3180-SE_03/pull/99) | Xem thông tin chi tiết một căn hộ | Đã merge | Chính [US-12](#us-12) |
| [#100](https://github.com/MinhThinLe/IT3180-SE_03/pull/100) | API thêm dân cư | Đã merge | Chính [US-13](#us-13) |
| [#101](https://github.com/MinhThinLe/IT3180-SE_03/pull/101) | API xem thông tin dân cư | Đã merge | Chính [US-12](#us-12), Chính [US-13](#us-13) |
| [#102](https://github.com/MinhThinLe/IT3180-SE_03/pull/102) | Thay thế giao diện React bằng JS thuần | Đã đóng, chưa merge | — |
| [#103](https://github.com/MinhThinLe/IT3180-SE_03/pull/103) | Phục vụ HTML tĩnh | Đã merge | — |
| [#104](https://github.com/MinhThinLe/IT3180-SE_03/pull/104) | Thêm trạng thái cài đặt cho các API quản lý phương tiện | Đã merge | Liên quan [US-14](#us-14) |
| [#105](https://github.com/MinhThinLe/IT3180-SE_03/pull/105) | Quá trình đóng góp đơn giản hơn | Đã merge | — |
| [#106](https://github.com/MinhThinLe/IT3180-SE_03/pull/106) | Tái cấu trúc crate bluemoon_database | Đã merge | Liên quan [US-02](#us-02) |
| [#107](https://github.com/MinhThinLe/IT3180-SE_03/pull/107) | Thay thế giao diện người dùng bằng JavaScript thuần | Đã merge | Liên quan [US-05](#us-05), Chính [US-08](#us-08) |
| [#109](https://github.com/MinhThinLe/IT3180-SE_03/pull/109) | Sửa lỗi CI | Đã merge | — |
| [#111](https://github.com/MinhThinLe/IT3180-SE_03/pull/111) | Định nghĩa lược đồ cơ sở dữ liệu cho các phương tiện | Đã merge | Liên quan [US-14](#us-14), Liên quan [US-15](#us-15) |
| [#116](https://github.com/MinhThinLe/IT3180-SE_03/pull/116) | Cài đặt API thêm phương tiện | Đã merge | Liên quan [US-14](#us-14) |
| [#117](https://github.com/MinhThinLe/IT3180-SE_03/pull/117) | Lấy danh sách yêu cầu thêm phương tiện | Đã merge | Liên quan [US-14](#us-14) |
| [#118](https://github.com/MinhThinLe/IT3180-SE_03/pull/118) | Chấp thuận yêu cầu thêm phương tiện | Đã merge | Liên quan [US-14](#us-14), Liên quan [US-15](#us-15) |
| [#119](https://github.com/MinhThinLe/IT3180-SE_03/pull/119) | Chuẩn hóa các công cụ phát triển frontend | Đã merge | — |
| [#120](https://github.com/MinhThinLe/IT3180-SE_03/pull/120) | Lấy danh sách phương tiện của một căn hộ | Đã merge | Chính [US-14](#us-14), Liên quan [US-15](#us-15) |
| [#121](https://github.com/MinhThinLe/IT3180-SE_03/pull/121) | Hoàn thiện API theo dõi tình trạng phí (#110) | Đã merge | Chính [US-03](#us-03), Liên quan [US-09](#us-09), Liên quan [US-11](#us-11) |
| [#122](https://github.com/MinhThinLe/IT3180-SE_03/pull/122) | Cập nhật và sửa lỗi tài liệu API phương tiện | Đã merge | Liên quan [US-14](#us-14) |
| [#123](https://github.com/MinhThinLe/IT3180-SE_03/pull/123) | Cho phép người dân xem các khoản phí của căn hộ của họ | Đã merge | Chính [US-03](#us-03), Chính [US-10](#us-10) |
| [#126](https://github.com/MinhThinLe/IT3180-SE_03/pull/126) | Bỏ tệp nhị phân khỏi CI | Đã merge | — |
| [#127](https://github.com/MinhThinLe/IT3180-SE_03/pull/127) | Nix-hóa frontend | Đã merge | — |
| [#128](https://github.com/MinhThinLe/IT3180-SE_03/pull/128) | Xây dựng và đăng tải docker container | Đã merge | — |
| [#129](https://github.com/MinhThinLe/IT3180-SE_03/pull/129) | xong phần xem, thêm dân cư | Đã merge | Chính [US-12](#us-12), Chính [US-13](#us-13) |
| [#130](https://github.com/MinhThinLe/IT3180-SE_03/pull/130) | Xây dựng máy ảo QEMU | Đã đóng, chưa merge | — |
| [#131](https://github.com/MinhThinLe/IT3180-SE_03/pull/131) | Cải thiện API dân cư | Đã merge | Liên quan [US-12](#us-12), Chính [US-13](#us-13) |
| [#132](https://github.com/MinhThinLe/IT3180-SE_03/pull/132) | Chỉnh sửa thông tin cư dân | Đã merge | Chính [US-13](#us-13) |
| [#134](https://github.com/MinhThinLe/IT3180-SE_03/pull/134) | Sửa vài phần giao diện frontend | Đã merge | Liên quan [US-08](#us-08) |
| [#136](https://github.com/MinhThinLe/IT3180-SE_03/pull/136) | feat: add user edit API | Đã merge | — |
| [#137](https://github.com/MinhThinLe/IT3180-SE_03/pull/137) | Tạo tài khoản cư dân dễ hơn cho quyền Admin | Đã merge | — |
| [#139](https://github.com/MinhThinLe/IT3180-SE_03/pull/139) | Tự động tính phí gửi xe | Đã merge | Chính [US-15](#us-15) |
| [#140](https://github.com/MinhThinLe/IT3180-SE_03/pull/140) | Tự động tính phí dịch vụ | Đã merge | Liên quan [US-07](#us-07), Liên quan [US-10](#us-10) |
| [#141](https://github.com/MinhThinLe/IT3180-SE_03/pull/141) | Feat/admin resident account shortcut | Đã merge | — |
| [#142](https://github.com/MinhThinLe/IT3180-SE_03/pull/142) | Cập nhật READMEs | Đã merge | — |
| [#147](https://github.com/MinhThinLe/IT3180-SE_03/pull/147) | Thu hộ | Đã merge | Chính [US-16](#us-16), Liên quan [US-17](#us-17) |
| [#151](https://github.com/MinhThinLe/IT3180-SE_03/pull/151) | Thêm loại quan hệ (với chủ hộ) | Đã merge | Liên quan [US-12](#us-12), Liên quan [US-13](#us-13) |
| [#152](https://github.com/MinhThinLe/IT3180-SE_03/pull/152) | API tên người dùng | Đã merge | — |
| [#153](https://github.com/MinhThinLe/IT3180-SE_03/pull/153) | Đã thêm giao diện khoản thu | Đã merge | Chính [US-08](#us-08) |
| [#154](https://github.com/MinhThinLe/IT3180-SE_03/pull/154) | feat: delete residents and linked accounts | Đã merge | Liên quan [US-13](#us-13) |
| [#155](https://github.com/MinhThinLe/IT3180-SE_03/pull/155) | Thêm sửa thông tin dân cư | Đã merge | Chính [US-13](#us-13) |
| [#158](https://github.com/MinhThinLe/IT3180-SE_03/pull/158) | Thêm giao diện quản lý phương tiện | Đã merge | Chính [US-10](#us-10), Liên quan [US-14](#us-14) |
| [#159](https://github.com/MinhThinLe/IT3180-SE_03/pull/159) | Đặt lại ID căn hộ của phương tiện | Đã merge | Liên quan [US-14](#us-14) |
| [#160](https://github.com/MinhThinLe/IT3180-SE_03/pull/160) | Hiện mã căn hộ của các phương tiện | Đã merge | Liên quan [US-14](#us-14) |
| [#166](https://github.com/MinhThinLe/IT3180-SE_03/pull/166) | Thêm font cho frontend | Đã merge | — |
| [#167](https://github.com/MinhThinLe/IT3180-SE_03/pull/167) | Sửa lỗi các menu không đồng nhất | Đã merge | — |
| [#168](https://github.com/MinhThinLe/IT3180-SE_03/pull/168) | Khắc phục lỗi trạng thái frontend không nhất quán | Đã merge | Liên quan [US-01](#us-01) |
| [#169](https://github.com/MinhThinLe/IT3180-SE_03/pull/169) | Frontend tuân thủ KDE HIG hơn | Đã merge | — |
| [#170](https://github.com/MinhThinLe/IT3180-SE_03/pull/170) | Thêm xóa khoản thu | Đã merge | Chính [US-08](#us-08) |
| [#171](https://github.com/MinhThinLe/IT3180-SE_03/pull/171) | Feat/giao diện thu hộ | Đã merge, sau đó bị #174 hoàn tác | Liên quan [US-16](#us-16) |
| [#172](https://github.com/MinhThinLe/IT3180-SE_03/pull/172) | Đặt hạn chót khi thêm phí | Đã merge | Chính [US-16](#us-16), Liên quan [US-17](#us-17) |
| [#174](https://github.com/MinhThinLe/IT3180-SE_03/pull/174) | Đặt lại giao diện | Đã merge | Liên quan [US-16](#us-16) |
| [#175](https://github.com/MinhThinLe/IT3180-SE_03/pull/175) | Render thông tin căn hộ của người dân | Đã merge | Liên quan [US-10](#us-10), Liên quan [US-12](#us-12), Chính [US-16](#us-16) |
| [#176](https://github.com/MinhThinLe/IT3180-SE_03/pull/176) | Thay thế filler widget ở frontend | Đã merge | Liên quan [US-09](#us-09) |
| [#177](https://github.com/MinhThinLe/IT3180-SE_03/pull/177) | Thêm viền cho khoản thu ở tài khoản kế toán | Đã merge | Chính [US-09](#us-09), Liên quan [US-11](#us-11) |
| [#181](https://github.com/MinhThinLe/IT3180-SE_03/pull/181) | Kiểm tra sự tồn tại của tài khoản cư dân | Đã merge | — |
| [#182](https://github.com/MinhThinLe/IT3180-SE_03/pull/182) | Không cho phép tạo thêm tài khoản dân cư | Đã merge | — |
| [#183](https://github.com/MinhThinLe/IT3180-SE_03/pull/183) | Feat/giao diện sửa thông tin user | Đã đóng, chưa merge | — |
| [#184](https://github.com/MinhThinLe/IT3180-SE_03/pull/184) | Thêm giao diện sửa thông tin người dùng ở các tài khoản | Đã merge | — |
| [#185](https://github.com/MinhThinLe/IT3180-SE_03/pull/185) | Thêm sửa thông tin ng dùng | Đã đóng, chưa merge | — |
| [#186](https://github.com/MinhThinLe/IT3180-SE_03/pull/186) | Kế toán giờ có thể chọn nhiều khoản thu | Đã merge | Liên quan [US-05](#us-05), Liên quan [US-09](#us-09), Liên quan [US-11](#us-11) |
| [#187](https://github.com/MinhThinLe/IT3180-SE_03/pull/187) | feat: unify desktop UI and improve fee usability | Đã đóng, chưa merge | Liên quan [US-08](#us-08), Liên quan [US-09](#us-09), Liên quan [US-16](#us-16) |
| [#188](https://github.com/MinhThinLe/IT3180-SE_03/pull/188) | Thêm loại quan hệ (lần 2) | Đã merge | Liên quan [US-12](#us-12), Liên quan [US-13](#us-13) |
