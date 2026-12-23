# Hồ sơ cư dân

Xem [hướng dẫn chuẩn bị và tài khoản](README.md). Chạy giao diện và API trên hai bản sao sạch nếu các ca có ghi dữ liệu.

## Kiểm thử trên giao diện

| Mã | Mức | Bước thực hiện | Kết quả mong đợi | SQL |
|---|---|---|---|---|
| TC10 | P0 | Quản trị mở **Căn hộ → Căn 601 → Cư dân → Xem** hồ sơ Nguyễn Minh Quân. Bấm **Xóa cư dân**, hủy một lần rồi thử lại và xác nhận | Hủy giữ nguyên hồ sơ. Khi xác nhận, thông báo nêu tài khoản liên kết còn phương tiện. Hồ sơ vẫn xuất hiện và tài khoản vẫn đăng nhập được | Q8 |
| TC11 | P0 | Quản trị mở hồ sơ Phạm Gia Hân ở căn 3001 rồi xác nhận xóa. Sau đó thử đăng nhập bằng tài khoản cư dân 3001 | Hồ sơ Phạm Gia Hân biến mất, hồ sơ Hoàng Ngọc Linh vẫn còn. Tài khoản đã liên kết với Phạm Gia Hân không đăng nhập được | Q8 |
| CD-01 | P1 | Quản trị mở **Căn hộ → Tầng 30 → Căn 3002 → Cư dân → Thêm cư dân**. Nhập tên **Hồ sơ kiểm thử 3002**, chọn giới tính, ngày sinh và ngày vào. Chọn chủ hộ nếu có trường quan hệ, rồi lưu | Danh sách căn 3002 có một cư dân mới. Hồ sơ đầu tiên là chủ hộ | Q3 |
| CD-02 | P1 | Nối tiếp CD-01, mở hồ sơ vừa tạo, bấm **Sửa hồ sơ**, đổi tên thành **Hồ sơ 3002 đã cập nhật** và lưu | Tên thay đổi ngay trong danh sách. ID và căn hộ giữ nguyên | Q3 |

TC10–TC11 cần bản giao diện có nút **Xóa cư dân**. Nếu chưa có, ghi **Bị chặn** cho hai ca giao diện.

## Kiểm thử API thủ công

Đã chạy trên bản sao SQLite riêng với backend tại `e808491`. Các ca giao diện bên trên chưa chạy trong đợt này.

| Mã | Yêu cầu trong Postman | Kết quả mong đợi | Trạng thái | Kết quả thực tế |
|---|---|---|---|---|
| API-CD-01 | Quản trị gọi `GET /api/resident/6011/info` và `GET /api/apartment/601/info` | 200. Hồ sơ trả đúng tên Nguyễn Minh Quân. Đối chiếu mã 6011 ở danh sách cư dân của căn 601 | **PASS** | Chi tiết 200, đúng tên Nguyễn Minh Quân. API căn 601 trả mã hồ sơ 6011 trong danh sách cư dân. |
| API-CD-02 | Trên bản sạch, quản trị gửi `DELETE /api/resident/delete` với `{"id":6011}` | 409 do còn phương tiện. Gọi lại API chi tiết vẫn trả 200. Phiên cư dân 601 vẫn hoạt động | **PASS** | Xóa trả 409 do còn phương tiện. Hồ sơ và phiên cũ đều trả 200. |
| API-CD-03 | Trên bản sạch, đăng nhập trước bằng cư dân 3001. Sau đó dùng phiên quản trị gửi `DELETE /api/resident/delete` với `{"id":30012}` | 204. Hồ sơ 30012 trả 404 khi đọc lại, hồ sơ 30011 vẫn trả 200. Dùng cookie cũ của cư dân 3001 gọi `GET /api/role` trả 401 | **PASS** | Xóa 204. Hồ sơ 30012 trả 404, hồ sơ 30011 trả 200. Cookie cũ trả 401. SQLite xác nhận đã xóa hồ sơ và tài khoản liên kết. |
| API-CD-04 | Kế toán gửi `DELETE /api/resident/delete` với `{"id":30012}` trên bản sạch | 403. Hồ sơ vẫn tồn tại | **PASS** | Kế toán nhận 403. Hồ sơ 30012 vẫn đọc được với mã 200. |

## SQL đối chiếu


### Q3. Danh sách cư dân theo căn

```sql
SELECT apartment_id, id, name, relation
FROM Residents
WHERE apartment_id IN (601, 2002, 3001, 3002)
ORDER BY apartment_id, id;
```

### Q8. Hồ sơ và tài khoản sau khi thử xóa

```sql
SELECT r.id, r.name, r.apartment_id, u.username,
       COUNT(v.id) AS so_xe_lien_ket
FROM Residents r
LEFT JOIN Users u ON u.belongs_to = r.id
LEFT JOIN Vehicles v ON v.requested_by = u.id
WHERE r.id IN (6011, 30011, 30012)
GROUP BY r.id, r.name, r.apartment_id, u.username
ORDER BY r.id;

SELECT username FROM Users
WHERE username IN ('0900000601', '0900003001')
ORDER BY username;

PRAGMA integrity_check;
PRAGMA foreign_key_check;
```
