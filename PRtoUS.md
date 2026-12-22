# PR to User Story | Bluemoon

Danh sách gồm 25 đầu việc đã triển khai trên [`main` tại `c93e7e5`](https://github.com/MinhThinLe/IT3180-SE_03/tree/c93e7e5). Tên đầu việc mô tả API, dữ liệu hoặc thao tác cụ thể. Cột US gốc dùng để truy vết yêu cầu trong `W02_SE03.xlsx`. Phạm vi hoàn thành được ghi ở cấp đầu việc.

| US gốc | Tên kỹ thuật | Phạm vi hoàn thành | PR |
| --- | --- | --- | --- |
| US-01 | Credential-Based Authentication | API nhận thông tin đăng nhập, xác thực tài khoản và tạo phiên. | [#14](https://github.com/MinhThinLe/IT3180-SE_03/pull/14), [#82](https://github.com/MinhThinLe/IT3180-SE_03/pull/82) |
| US-01 | Role-Based Sign-In UI | Hiển thị màn đăng nhập, phản hồi khi xác thực thất bại và mở giao diện theo vai trò. | [#40](https://github.com/MinhThinLe/IT3180-SE_03/pull/40), [#107](https://github.com/MinhThinLe/IT3180-SE_03/pull/107) |
| US-01 | Session Restoration | Lấy vai trò của phiên hiện tại và khôi phục tên người dùng khi tải lại trang. | [#92](https://github.com/MinhThinLe/IT3180-SE_03/pull/92), [#168](https://github.com/MinhThinLe/IT3180-SE_03/pull/168) |
| US-01 | Session Revocation | Đăng xuất từ giao diện và thu hồi phiên phía server. | [#64](https://github.com/MinhThinLe/IT3180-SE_03/pull/64), [#73](https://github.com/MinhThinLe/IT3180-SE_03/pull/73) |
| US-02 | Relational Fee Schema | Lưu loại phí và khoản thu theo căn hộ, áp dụng khóa ngoại và ràng buộc duy nhất cho cặp loại phí–căn hộ. | [#5](https://github.com/MinhThinLe/IT3180-SE_03/pull/5), [#9](https://github.com/MinhThinLe/IT3180-SE_03/pull/9), [#24](https://github.com/MinhThinLe/IT3180-SE_03/pull/24) |
| US-03 | Apartment Fee Query API | Trả về danh sách khoản thu của một căn hộ cùng số tiền và trạng thái đã thu/chưa thu. | [#37](https://github.com/MinhThinLe/IT3180-SE_03/pull/37), [#91](https://github.com/MinhThinLe/IT3180-SE_03/pull/91), [#123](https://github.com/MinhThinLe/IT3180-SE_03/pull/123) |
| US-03 | Fee Status Aggregation API | Tổng hợp danh sách căn hộ đã nộp/chưa nộp theo từng khoản thu qua `GET /api/fee/status`. | [#121](https://github.com/MinhThinLe/IT3180-SE_03/pull/121) |
| US-07 | Fee Creation API | Tạo khoản thu cho các căn hộ qua `POST /api/fee/new`. | [#21](https://github.com/MinhThinLe/IT3180-SE_03/pull/21), [#91](https://github.com/MinhThinLe/IT3180-SE_03/pull/91) |
| US-07 | Fee Status Update API | Cho phép Kế toán xác nhận hoặc hoàn tác trạng thái đã thu theo căn hộ qua `POST /api/fee/edit`. | [#91](https://github.com/MinhThinLe/IT3180-SE_03/pull/91) |
| US-08 | Fee Assignment UI | Cho Admin nhập thông tin khoản thu và áp dụng cho toàn bộ hoặc các căn hộ được chọn. | [#40](https://github.com/MinhThinLe/IT3180-SE_03/pull/40), [#107](https://github.com/MinhThinLe/IT3180-SE_03/pull/107) |
| US-08 | Fee Classification View | Liệt kê khoản thu với nhãn bắt buộc hoặc tự nguyện. | [#107](https://github.com/MinhThinLe/IT3180-SE_03/pull/107), [#153](https://github.com/MinhThinLe/IT3180-SE_03/pull/153) |
| US-09 | Accountant Fee Lookup | Cho Kế toán tra cứu khoản thu, xem hạn nộp và danh sách căn hộ theo trạng thái thu. | [#121](https://github.com/MinhThinLe/IT3180-SE_03/pull/121), [#176](https://github.com/MinhThinLe/IT3180-SE_03/pull/176), [#177](https://github.com/MinhThinLe/IT3180-SE_03/pull/177) |
| US-09 | Apartment Collection Ledger | Hiển thị sổ thu theo căn hộ và cho Kế toán xác nhận hoặc hoàn tác thu từng khoản. | [#107](https://github.com/MinhThinLe/IT3180-SE_03/pull/107), [#177](https://github.com/MinhThinLe/IT3180-SE_03/pull/177) |
| US-09 | Bulk Collection Confirmation | Cho Kế toán chọn nhiều khoản cùng trạng thái, xem tổng tiền và xác nhận hoặc hoàn tác cùng lượt trên giao diện. | [#186](https://github.com/MinhThinLe/IT3180-SE_03/pull/186) |
| US-10 | Resident Fee Access Control | Giới hạn cư dân ở dữ liệu khoản thu của căn hộ gắn với tài khoản. | [#123](https://github.com/MinhThinLe/IT3180-SE_03/pull/123) |
| US-10 | Resident Fee Statement | Hiển thị tên khoản thu, số tiền, hạn nộp và trạng thái thu trên giao diện cư dân. | [#158](https://github.com/MinhThinLe/IT3180-SE_03/pull/158), [#175](https://github.com/MinhThinLe/IT3180-SE_03/pull/175) |
| US-12 | Apartment Directory by Floor | Liệt kê căn hộ theo tầng để Ban quản lý chọn căn cần tra cứu. | [#35](https://github.com/MinhThinLe/IT3180-SE_03/pull/35), [#129](https://github.com/MinhThinLe/IT3180-SE_03/pull/129) |
| US-12 | Household Member Directory | Hiển thị chi tiết căn hộ, danh sách thành viên và quan hệ với chủ hộ. | [#99](https://github.com/MinhThinLe/IT3180-SE_03/pull/99), [#101](https://github.com/MinhThinLe/IT3180-SE_03/pull/101), [#129](https://github.com/MinhThinLe/IT3180-SE_03/pull/129), [#151](https://github.com/MinhThinLe/IT3180-SE_03/pull/151), [#188](https://github.com/MinhThinLe/IT3180-SE_03/pull/188) |
| US-13 | Resident Profile Creation | Thêm hồ sơ cư dân và gắn với căn hộ qua API và giao diện. | [#100](https://github.com/MinhThinLe/IT3180-SE_03/pull/100), [#129](https://github.com/MinhThinLe/IT3180-SE_03/pull/129), [#131](https://github.com/MinhThinLe/IT3180-SE_03/pull/131) |
| US-13 | Resident Profile Editing | Sửa dữ liệu hồ sơ cư dân qua API và giao diện quản lý. | [#132](https://github.com/MinhThinLe/IT3180-SE_03/pull/132), [#155](https://github.com/MinhThinLe/IT3180-SE_03/pull/155) |
| US-14 | Approved Vehicle Lookup API | Trả về danh sách phương tiện đã duyệt thuộc căn hộ qua `GET /api/vehicles/{apartment-id}`. | [#120](https://github.com/MinhThinLe/IT3180-SE_03/pull/120), [#159](https://github.com/MinhThinLe/IT3180-SE_03/pull/159) |
| US-14 | Apartment Vehicle Directory UI | Hiển thị danh sách phương tiện của căn hộ, gồm loại xe và biển số. | [#158](https://github.com/MinhThinLe/IT3180-SE_03/pull/158), [#160](https://github.com/MinhThinLe/IT3180-SE_03/pull/160) |
| US-16 | CSV Bulk Fee Ingestion API | Nhập tệp CSV chứa CCCD và số tiền để tạo nhiều khoản thu theo căn hộ trong một lần tải. | [#147](https://github.com/MinhThinLe/IT3180-SE_03/pull/147) |
| US-16 | Bulk Fee Due-Date Input | Nhận hạn nộp tùy chỉnh khi Admin tạo khoản thu hàng loạt. | [#172](https://github.com/MinhThinLe/IT3180-SE_03/pull/172), [#175](https://github.com/MinhThinLe/IT3180-SE_03/pull/175) |
| US-16 | Bulk Fee Upload UI | Cho Admin chọn và gửi tệp CSV ngay trong form tạo khoản thu. | [#175](https://github.com/MinhThinLe/IT3180-SE_03/pull/175) |

## Automated Fee Generation · Tính phí định kỳ

### Monthly Billing Pipeline · Luồng sinh khoản thu hằng tháng

| Tên kỹ thuật | Phạm vi |
| --- | --- |
| Monthly Billing Scheduler | Backend kiểm tra lịch khi tác vụ nền chạy và gọi lần lượt các bộ tính phí gửi xe, dịch vụ và quản lý. Mỗi bộ kiểm tra ngày 15 trước khi sinh khoản thu. |
| Billing Run Tracking | Bảng `FeeStates` lưu thời điểm chạy gần nhất theo từng loại phí. Bộ lập lịch dùng mốc này để tránh chạy lại trong cùng ngày. |
| Transactional Fee Generation | Tạo loại phí của kỳ, ghi khoản thu cho các căn hộ và cập nhật mốc chạy trong cùng một giao dịch SQLite. Khoản mới được ghi ở trạng thái chưa thu và có hạn nộp sau 30 ngày. |

Nguồn triển khai [PR #139](https://github.com/MinhThinLe/IT3180-SE_03/pull/139) và [PR #140](https://github.com/MinhThinLe/IT3180-SE_03/pull/140).

### Vehicle Parking Fee · Phí gửi xe

US gốc **US-15**. Bộ tính đã được đưa vào lịch chạy. Bước tổng hợp theo căn hộ còn lỗi.

| Tên kỹ thuật | Phạm vi | Trạng thái |
| --- | --- | --- |
| Vehicle Type Pricing | Lưu đơn giá gửi xe theo loại phương tiện trong `VehicleTypes` và dùng loại xe để tra giá. Dữ liệu khởi tạo có đơn giá riêng cho xe đạp, xe máy và ô tô. | Đã triển khai |
| Vehicle-to-Apartment Billing Lookup | Truy vấn nối phương tiện với căn hộ qua `apartment_id` và nối với bảng giá qua `type_id`. Hai quan hệ này cung cấp đầu vào cho phép tính phí định kỳ. | Đã triển khai |
| Per-Apartment Parking Fee Aggregation | Cộng phí của các phương tiện thuộc từng căn hộ để sinh một khoản gửi xe cho căn hộ trong kỳ. Truy vấn hiện thiếu nhóm theo căn hộ. Khi kiểm tra hai căn có phí 100 và 200, truy vấn trả một dòng 300. | Cần sửa phép tổng hợp |

Nguồn triển khai [PR #139](https://github.com/MinhThinLe/IT3180-SE_03/pull/139) và [truy vấn tính phí gửi xe trên main](https://github.com/MinhThinLe/IT3180-SE_03/blob/c93e7e5/backend/bluemoon_database/src/fees.rs#L275-L295).

### Service and Management Fees · Phí dịch vụ và phí quản lý

Liên quan **US-07** ở bước sinh khoản thu. PR #140 triển khai hai công thức và ghi thành hai loại phí riêng.

| Tên kỹ thuật | Phạm vi |
| --- | --- |
| Occupied Apartment Eligibility | Chỉ tính phí cho căn hộ có hồ sơ cư dân. Tác vụ kiểm tra dữ liệu cư dân theo mã căn hộ và bỏ qua căn trống. |
| Service Rate Resolution | Lấy diện tích từ hồ sơ căn hộ và đơn giá dịch vụ từ loại căn hộ tương ứng. Các loại căn hộ có thể dùng đơn giá khác nhau. |
| Area-Based Service Fee Calculation | Tính phí dịch vụ bằng diện tích nhân đơn giá dịch vụ của loại căn hộ, sau đó tạo khoản thu cho từng căn đủ điều kiện. |
| Area-Based Management Fee Calculation | Tính phí quản lý bằng diện tích nhân đơn giá cố định **7.000 ₫/m²** và tạo một khoản quản lý riêng theo căn hộ. |
| Monthly Service and Management Fee Records | Sinh hai loại khoản thu theo từng tháng. Tên khoản có tháng và năm để phân biệt các kỳ khi tra cứu. |

Nguồn triển khai [PR #140](https://github.com/MinhThinLe/IT3180-SE_03/pull/140) và [công thức trong mã nguồn](https://github.com/MinhThinLe/IT3180-SE_03/blob/c93e7e5/backend/bluemoon_database/src/fees.rs#L303-L351).

### Sanitation Fee · Phí vệ sinh

Liên quan **US-07** ở bước tạo khoản thu. Hiện Admin có thể tạo khoản mang tên “Phí vệ sinh” và nhập số tiền qua giao diện tạo phí. Tính tự động là phần đề xuất, cần chốt đơn giá và căn hộ áp dụng trước khi triển khai.

| Tên kỹ thuật | Phạm vi | Trạng thái |
| --- | --- | --- |
| Manual Sanitation Fee Assignment | Admin đặt tên khoản thu, nhập số tiền và chọn căn hộ hoặc áp dụng cho toàn bộ căn hộ qua luồng tạo phí hiện có. | Tạo thủ công qua chức năng chung |
| Sanitation Fee Rate Configuration | Lưu mức thu vệ sinh định kỳ và quy tắc xác định căn hộ thuộc diện thu. | Đề xuất |
| Scheduled Sanitation Fee Generation | Đọc mức thu đã cấu hình, xác định căn hộ áp dụng và tự sinh khoản vệ sinh riêng cho từng kỳ. | Đề xuất |

Nguồn cho thao tác tạo khoản thủ công [PR #21](https://github.com/MinhThinLe/IT3180-SE_03/pull/21) và [PR #107](https://github.com/MinhThinLe/IT3180-SE_03/pull/107).
