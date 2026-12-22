# User Stories · Bluemoon

Danh sách gồm **28 user story** được tách theo chức năng có trên [`main` tại `c93e7e5`](https://github.com/MinhThinLe/IT3180-SE_03/tree/c93e7e5). Mã mới dùng cho danh sách này. Cột **US gốc** trỏ về mã trong `W02_SE03.xlsx`. Mỗi story được ghi nhận theo phạm vi mô tả trong bảng.

## Đăng nhập và quản lý phiên

| Mã mới | Tên kỹ thuật | User story | US gốc | PR |
| --- | --- | --- | --- | --- |
| US-01 | Credential-Based Authentication | Là lập trình viên tích hợp, tôi muốn API xác thực tên đăng nhập và mật khẩu rồi tạo phiên hợp lệ để ứng dụng có thể gửi các yêu cầu cần đăng nhập. | US-01 | [#14](https://github.com/MinhThinLe/IT3180-SE_03/pull/14), [#82](https://github.com/MinhThinLe/IT3180-SE_03/pull/82) |
| US-02 | Role-Based Sign-In UI | Là người dùng Bluemoon, tôi muốn đăng nhập từ giao diện và vào màn hình theo vai trò để truy cập các chức năng mình có quyền sử dụng. | US-01 | [#40](https://github.com/MinhThinLe/IT3180-SE_03/pull/40), [#107](https://github.com/MinhThinLe/IT3180-SE_03/pull/107) |
| US-03 | Session Restoration | Là người dùng đã đăng nhập, tôi muốn giao diện khôi phục vai trò và tên tài khoản sau khi tải lại trang để tiếp tục công việc trong phiên hiện tại. | US-01 | [#92](https://github.com/MinhThinLe/IT3180-SE_03/pull/92), [#168](https://github.com/MinhThinLe/IT3180-SE_03/pull/168) |
| US-04 | Session Revocation | Là người dùng Bluemoon, tôi muốn đăng xuất và kết thúc phiên trên máy chủ để bảo vệ tài khoản khi rời máy. | US-01 | [#64](https://github.com/MinhThinLe/IT3180-SE_03/pull/64), [#73](https://github.com/MinhThinLe/IT3180-SE_03/pull/73) |

## Dữ liệu và API khoản thu

| Mã mới | Tên kỹ thuật | User story | US gốc | PR |
| --- | --- | --- | --- | --- |
| US-05 | Relational Fee Schema | Là lập trình viên backend, tôi muốn lưu loại phí và khoản thu theo căn hộ bằng khóa ngoại và ràng buộc duy nhất để giữ dữ liệu nhất quán. | US-02 | [#5](https://github.com/MinhThinLe/IT3180-SE_03/pull/5), [#9](https://github.com/MinhThinLe/IT3180-SE_03/pull/9), [#24](https://github.com/MinhThinLe/IT3180-SE_03/pull/24) |
| US-06 | Apartment Fee Query API | Là lập trình viên frontend, tôi muốn API trả số tiền và trạng thái của từng khoản thu thuộc một căn hộ để hiển thị sổ thu. | US-03 | [#37](https://github.com/MinhThinLe/IT3180-SE_03/pull/37), [#91](https://github.com/MinhThinLe/IT3180-SE_03/pull/91), [#123](https://github.com/MinhThinLe/IT3180-SE_03/pull/123) |
| US-07 | Fee Status Aggregation API | Là lập trình viên frontend, tôi muốn API trả danh sách căn hộ đã nộp và chưa nộp theo loại phí để xây dựng màn hình theo dõi công nợ. | US-03 | [#121](https://github.com/MinhThinLe/IT3180-SE_03/pull/121) |
| US-08 | Fee Creation API | Là lập trình viên tích hợp, tôi muốn API cho phép Admin tạo khoản thu theo danh sách căn hộ để tự động hóa bước ghi nhận dữ liệu từ giao diện. | US-07 | [#21](https://github.com/MinhThinLe/IT3180-SE_03/pull/21), [#91](https://github.com/MinhThinLe/IT3180-SE_03/pull/91) |
| US-09 | Fee Status Update API | Là lập trình viên frontend, tôi muốn API cho phép Kế toán đổi trạng thái thu của một khoản theo căn hộ để lưu xác nhận hoặc hoàn tác vào hệ thống. | US-07 | [#91](https://github.com/MinhThinLe/IT3180-SE_03/pull/91) |

## Quản lý khoản thu và sổ thu

| Mã mới | Tên kỹ thuật | User story | US gốc | PR |
| --- | --- | --- | --- | --- |
| US-10 | Fee Assignment UI | Là Ban quản lý, tôi muốn tạo khoản thu cho toàn bộ hoặc một nhóm căn hộ từ giao diện để phân bổ phí đúng đối tượng. | US-08 | [#40](https://github.com/MinhThinLe/IT3180-SE_03/pull/40), [#107](https://github.com/MinhThinLe/IT3180-SE_03/pull/107) |
| US-11 | Fee Classification View | Là Ban quản lý, tôi muốn xem nhãn bắt buộc hoặc tự nguyện trên danh sách khoản thu để nhận diện nghĩa vụ nộp của từng khoản. | US-08 | [#107](https://github.com/MinhThinLe/IT3180-SE_03/pull/107), [#153](https://github.com/MinhThinLe/IT3180-SE_03/pull/153) |
| US-12 | Accountant Fee Lookup | Là Kế toán, tôi muốn tra cứu theo khoản thu và xem hạn nộp cùng các căn hộ đã nộp hoặc chưa nộp để theo dõi tiến độ thu. | US-09 | [#121](https://github.com/MinhThinLe/IT3180-SE_03/pull/121), [#176](https://github.com/MinhThinLe/IT3180-SE_03/pull/176), [#177](https://github.com/MinhThinLe/IT3180-SE_03/pull/177) |
| US-13 | Apartment Collection Ledger | Là Kế toán, tôi muốn mở sổ thu theo căn hộ và xác nhận hoặc hoàn tác từng khoản để cập nhật kết quả thu của hộ đó. | US-09 | [#107](https://github.com/MinhThinLe/IT3180-SE_03/pull/107), [#177](https://github.com/MinhThinLe/IT3180-SE_03/pull/177) |
| US-14 | Bulk Collection Confirmation | Là Kế toán, tôi muốn chọn nhiều khoản cùng trạng thái, xem tổng tiền và xử lý cùng lượt để giảm thao tác khi thu nhiều khoản. | US-09 | [#186](https://github.com/MinhThinLe/IT3180-SE_03/pull/186) |

## Tra cứu khoản thu của cư dân

| Mã mới | Tên kỹ thuật | User story | US gốc | PR |
| --- | --- | --- | --- | --- |
| US-15 | Resident Fee Access Control | Là cư dân, tôi muốn quyền xem khoản thu được giới hạn theo căn hộ gắn với tài khoản để bảo vệ dữ liệu phí của hộ gia đình. | US-10 | [#123](https://github.com/MinhThinLe/IT3180-SE_03/pull/123) |
| US-16 | Resident Fee Statement | Là cư dân, tôi muốn xem tên khoản thu, số tiền, hạn nộp và trạng thái thu của hộ mình để biết các khoản cần nộp. | US-10 | [#158](https://github.com/MinhThinLe/IT3180-SE_03/pull/158), [#175](https://github.com/MinhThinLe/IT3180-SE_03/pull/175) |

## Căn hộ và nhân khẩu

| Mã mới | Tên kỹ thuật | User story | US gốc | PR |
| --- | --- | --- | --- | --- |
| US-17 | Apartment Directory by Floor | Là Ban quản lý, tôi muốn duyệt danh sách căn hộ theo tầng để tìm đúng căn cần xử lý. | US-12 | [#35](https://github.com/MinhThinLe/IT3180-SE_03/pull/35), [#129](https://github.com/MinhThinLe/IT3180-SE_03/pull/129) |
| US-18 | Household Member Directory | Là Ban quản lý, tôi muốn mở hồ sơ căn hộ và xem thành viên cùng quan hệ với chủ hộ để tra cứu thông tin hộ gia đình. | US-12 | [#99](https://github.com/MinhThinLe/IT3180-SE_03/pull/99), [#101](https://github.com/MinhThinLe/IT3180-SE_03/pull/101), [#129](https://github.com/MinhThinLe/IT3180-SE_03/pull/129), [#151](https://github.com/MinhThinLe/IT3180-SE_03/pull/151), [#188](https://github.com/MinhThinLe/IT3180-SE_03/pull/188) |
| US-19 | Resident Profile Creation | Là Ban quản lý, tôi muốn thêm hồ sơ cư dân và gắn vào căn hộ để cập nhật danh sách nhân khẩu. | US-13 | [#100](https://github.com/MinhThinLe/IT3180-SE_03/pull/100), [#129](https://github.com/MinhThinLe/IT3180-SE_03/pull/129), [#131](https://github.com/MinhThinLe/IT3180-SE_03/pull/131) |
| US-20 | Resident Profile Editing | Là Ban quản lý, tôi muốn chỉnh sửa hồ sơ cư dân hiện có để dữ liệu phản ánh thông tin mới nhất. | US-13 | [#132](https://github.com/MinhThinLe/IT3180-SE_03/pull/132), [#155](https://github.com/MinhThinLe/IT3180-SE_03/pull/155) |

## Phương tiện

| Mã mới | Tên kỹ thuật | User story | US gốc | PR |
| --- | --- | --- | --- | --- |
| US-21 | Approved Vehicle Lookup API | Là lập trình viên frontend, tôi muốn API trả danh sách xe đã duyệt theo mã căn hộ để hiển thị đúng phương tiện thuộc hộ đó. | US-14 | [#120](https://github.com/MinhThinLe/IT3180-SE_03/pull/120), [#159](https://github.com/MinhThinLe/IT3180-SE_03/pull/159) |
| US-22 | Apartment Vehicle Directory UI | Là Ban quản lý, tôi muốn xem loại xe và biển số của các phương tiện theo căn hộ để tra cứu hồ sơ xe đã đăng ký. | US-14 | [#158](https://github.com/MinhThinLe/IT3180-SE_03/pull/158), [#160](https://github.com/MinhThinLe/IT3180-SE_03/pull/160) |

## Nhập khoản thu hàng loạt

| Mã mới | Tên kỹ thuật | User story | US gốc | PR |
| --- | --- | --- | --- | --- |
| US-23 | CSV Bulk Fee Ingestion API | Là lập trình viên tích hợp, tôi muốn API nhận CSV chứa CCCD và số tiền để tạo hàng loạt khoản thu theo căn hộ. | US-16 | [#147](https://github.com/MinhThinLe/IT3180-SE_03/pull/147) |
| US-24 | Bulk Fee Due-Date Input | Là Admin, tôi muốn đặt hạn nộp khi tạo phí hàng loạt để khoản thu theo đúng thời hạn của đợt thu. | US-16 | [#172](https://github.com/MinhThinLe/IT3180-SE_03/pull/172), [#175](https://github.com/MinhThinLe/IT3180-SE_03/pull/175) |
| US-25 | Bulk Fee Upload UI | Là Admin, tôi muốn chọn và gửi CSV từ form tạo khoản thu để nhập số tiền khác nhau cho nhiều căn hộ trong một lượt. | US-16 | [#175](https://github.com/MinhThinLe/IT3180-SE_03/pull/175) |

## Tính phí định kỳ

| Mã mới | Tên kỹ thuật | User story | US gốc | PR |
| --- | --- | --- | --- | --- |
| US-26 | Monthly Fee Generation Scheduler | Là Ban quản lý, tôi muốn hệ thống sinh các khoản phí dịch vụ và quản lý định kỳ vào ngày 15, đặt hạn nộp sau 30 ngày và lưu thời điểm chạy để giảm việc tạo phí hằng tháng bằng tay. | US-07 | [#140](https://github.com/MinhThinLe/IT3180-SE_03/pull/140) |
| US-27 | Area-Based Service Fee Calculation | Là Ban quản lý, tôi muốn hệ thống tính phí dịch vụ của căn hộ có cư dân bằng diện tích nhân đơn giá của loại căn hộ để thu đúng mức áp dụng cho từng căn. | US-07 | [#140](https://github.com/MinhThinLe/IT3180-SE_03/pull/140) |
| US-28 | Area-Based Management Fee Calculation | Là Ban quản lý, tôi muốn hệ thống tính riêng phí quản lý cho căn hộ có cư dân theo mức 7.000 ₫/m² để ghi nhận khoản quản lý riêng trong từng kỳ. | US-07 | [#140](https://github.com/MinhThinLe/IT3180-SE_03/pull/140) |

## Phạm vi còn mở

| Hạng mục | Phần đã có | Phần còn mở |
| --- | --- | --- |
| Tính phí gửi xe tự động · US-15 gốc | Backend có đơn giá theo loại xe và bộ tính chạy định kỳ. [PR #139](https://github.com/MinhThinLe/IT3180-SE_03/pull/139) | Truy vấn thiếu nhóm theo căn hộ. Ca kiểm tra hai căn có phí 100 và 200 trả một dòng 300. Cần tính tổng riêng cho từng căn hộ. |
| Tính phí vệ sinh tự động · Liên quan US-07 gốc | Ban quản lý có thể tạo khoản vệ sinh bằng chức năng tạo phí chung. [US-10](#quản-lý-khoản-thu-và-sổ-thu) | Cần chốt đơn giá, đối tượng áp dụng và bổ sung tác vụ sinh khoản vệ sinh theo kỳ. |
