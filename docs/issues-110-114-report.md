# Hoàn thành API — #110 và #114

## Đã làm

- **#110:** `GET /api/fee/status` trả tên, hạn, tính tự nguyện và ID căn hộ đã/chưa nộp. Chỉ Admin/Accountant được xem. [Contract](../backend/docs/fee-status-api.md).
- **#114:** hoàn thiện `GET /api/vehicles/{apartment-id}` với xe đã duyệt và phí gửi xe; Resident chỉ xem căn hộ của mình. Hoàn thiện tạo yêu cầu bằng căn hộ gắn với tài khoản và xử lý lỗi phê duyệt. Ba API tạo/xem yêu cầu/phê duyệt đã có trên main; PR hoàn thiện phần còn thiếu và kiểm tra cả luồng. [Contract](../backend/docs/vehicle-management-apis.md).

## Kiểm tra

`cargo build --locked`, `cargo clippy --all --locked`, `cargo test --all --locked`, `cargo fmt --all --check` và script HTTP trên database/server tạm. Script kiểm tra 50 phản hồi HTTP cùng nội dung: nhóm phí, cập nhật paid, quyền truy cập, xe chờ duyệt, duyệt/từ chối, dữ liệu rỗng và lỗi đầu vào/database. CI chạy script này sau khi build.

Chạy lại từ `backend`:

```sh
cargo build --locked
python tests/fee-vehicle-apis.py target/debug/backend.exe
# Linux: python3 tests/fee-vehicle-apis.py target/debug/backend
```

## Nếu được hỏi

**Số hộ đã/chưa nộp tính thế nào?** Lấy độ dài hai mảng ID; chỉ tính căn hộ đã được gán khoản phí. Cờ `Fees.paid` do API sửa phí cập nhật, chưa phải lịch sử giao dịch thanh toán.

**Vì sao chưa chuyển metadata sang FeeTypes?** Đây là phần tùy chọn của issue. Giữ schema để tương thích database hiện có. API nhóm theo `(type_id, due_on, optional)` để không làm mất thông tin nếu dữ liệu cũ khác metadata; migration cần quyết định cách hợp nhất riêng.

**Resident truyền ID căn hộ khác thì sao?** Cả tạo và xem xe đều lấy căn hộ từ tài khoản Resident; ID do client gửi không quyết định phạm vi dữ liệu. Admin được chỉ định căn hộ; Accountant không có quyền quản lý xe theo contract.

**Xe chưa duyệt có xuất hiện không?** Chỉ xuất hiện trong danh sách yêu cầu cho Admin. Khi được duyệt mới vào danh sách xe; từ chối xóa yêu cầu. Xe do Admin tạo được duyệt ngay.

**Có thay đổi frontend/database thực không?** Không. Kiểm tra dùng database tạm riêng; frontend có thể nối vào contract đã ghi trong tài liệu.
