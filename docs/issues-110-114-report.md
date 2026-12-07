# API trạng thái phí — báo cáo sau review PR #121

## Phạm vi hoàn thành

- **#110:** `GET /api/fee/status` trả tên, hạn, tính tự nguyện và ID căn hộ đã/chưa nộp. Không lộ `type_id` nội bộ.
- Admin/Accountant xem toàn bộ; Resident chỉ thấy phí được gán cho căn hộ của mình và ID căn hộ đó trong hai mảng.
- Query theo mẫu `query_map` của repo, không dùng BTreeMap. Giữ schema hiện tại; nhóm theo tên, hạn và tính tự nguyện để không gộp sai dữ liệu cũ.
- Contract nằm ngay trong [api-spec.md](../backend/docs/api-spec.md#theo-dõi-tình-trạng-thu-phí), đã bỏ tài liệu API phí riêng.
- **#114 đã được main xử lý qua #111/#116/#117/#118/#120, tài liệu qua #122.** PR này đã bỏ các thay đổi phương tiện trùng lặp và dùng nguyên phần phương tiện từ main.

## Kiểm tra lại

Đã chạy thành công trên Windows: build, lint, format, 3 test Rust và 29 kiểm tra HTTP bằng shell script trên database tạm. Kiểm tra Nix chạy trong CI Linux.

Từ `backend`:

```sh
cargo fmt --all --check
cargo clippy --all --locked
cargo test --all --locked
nix flake check -L
```

Test HTTP là [tests/fee-status.sh](../backend/tests/fee-status.sh), đã đăng ký trong `nix/test.nix`; không thêm bước Python trong cargo workflow. Có thể chạy trực tiếp bằng Bash/curl với backend dùng database thử nghiệm có căn hộ 101, 102, tài khoản `admin:password` và chưa có phí:

```sh
FEE_TEST_HOST_URL=http://localhost:3030 bash tests/fee-status.sh tests/utils.sh
```

Script tạo tài khoản mẫu, kiểm tra dữ liệu rỗng, hai loại phí, cập nhật đã/chưa nộp, không lộ ID phí, token sai, Resident chưa gắn căn hộ và không rò thông tin căn hộ khác. Test tạo dữ liệu; chỉ chạy trên database thử nghiệm.

## Giải thích khi được hỏi

**Nhận diện khoản phí bằng gì?** Dùng tên phí duy nhất như các API tạo/sửa/xóa hiện có; ID căn hộ vẫn là định danh tự nhiên cần cho danh sách đã/chưa nộp.

**Cư dân xem được gì?** Cùng endpoint nhưng server lấy căn hộ từ session. Query string không thể mở rộng phạm vi; căn hộ không được gán phí sẽ không thấy phí đó hoặc thông tin hộ khác.

**Có chuyển metadata sang FeeTypes không?** Chưa; đây là phần tùy chọn. Database cũ vẫn dùng được; dữ liệu khác hạn/tính tự nguyện được giữ thành nhóm riêng.

**Trạng thái nộp có phải giao dịch ngân hàng không?** Không; đây là cờ `Fees.paid` do API sửa phí cập nhật, chưa phải lịch sử giao dịch hay đối soát.
