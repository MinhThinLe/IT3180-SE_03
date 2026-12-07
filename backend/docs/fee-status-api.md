# API theo dõi khoản phí — #110

`GET /api/fee/status`, không có body. Cookie `Session-Token` của `Admin` hoặc `Accountant`.

```json
{"fees":[{"type_id":1,"name":"Phí dịch vụ","due_on":1796688000,"optional":false,"paid_apartment_ids":[101],"unpaid_apartment_ids":[102]}]}
```

`due_on` là Unix timestamp (giây); `optional = true` là tự nguyện. Hai mảng chỉ gồm căn hộ được gán khoản phí, ID tăng dần; số hộ là độ dài mảng. Không có phí trả HTTP 200 với `{"fees":[]}`. Nhóm theo `(type_id, due_on, optional)` để giữ đúng metadata nếu database cũ không đồng nhất.

Cookie thiếu: HTTP 400 theo bộ lọc cookie hiện tại; token sai/đã đăng xuất: 401; Resident: 403; lỗi database: 500.

Giữ schema hiện tại vì việc chuyển metadata sang `FeeTypes` là tùy chọn, cần thiết kế migration riêng cho dữ liệu cũ. Trạng thái lấy từ cờ `Fees.paid` do `/api/fee/edit` cập nhật, không phải lịch sử giao dịch hay đối soát ngân hàng.
