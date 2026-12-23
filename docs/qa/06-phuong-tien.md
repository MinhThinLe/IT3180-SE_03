# Đăng ký và duyệt phương tiện

Xem [hướng dẫn chuẩn bị và tài khoản](README.md). Chạy giao diện và API trên hai bản sao sạch nếu các ca có ghi dữ liệu.

## Kiểm thử trên giao diện

| Mã | Mức | Bước thực hiện | Kết quả mong đợi | SQL |
|---|---|---|---|---|
| TC08 | P0 | Quản trị mở **Phương tiện**, duyệt xe `DEMO-602-XM`. Quay lại **Căn hộ → Tầng 6 → Căn 602 → Phương tiện** | Xe rời danh sách chờ và xuất hiện tại căn 602 | Q7 |
| TC09 | P1 | Quản trị mở **Phương tiện**, từ chối xe `DEMO-2002-OT` và xác nhận | Yêu cầu biến mất khỏi hàng chờ. Danh sách phương tiện căn 2002 không có xe vừa từ chối | Q7 |
| XE-01 | P1 | Cư dân 3001 vào **Căn hộ → Phương tiện → Đăng ký phương tiện**, chọn xe máy, nhập biển `QA-3001-XM`, hãng Honda, năm 2024, rồi gửi | Quản trị thấy yêu cầu chờ duyệt của căn 3001. Danh sách xe đã duyệt của cư dân chỉ có xe này sau khi quản trị duyệt | Q10 |


## Kiểm thử API thủ công

Đã chạy trên bản sao SQLite riêng với backend tại `e808491`. Các ca giao diện bên trên chưa chạy trong đợt này.

| Mã | Yêu cầu trong Postman | Kết quả mong đợi | Trạng thái | Kết quả thực tế |
|---|---|---|---|---|
| API-XE-01 | Quản trị gọi `GET /api/vehicle/requests` trên DB sạch. Thử gọi lại bằng cư dân 601 | Quản trị nhận 200 với xe số 3 và 6. Cư dân nhận 403 | **PASS** | Quản trị nhận 200, có xe 3 và 6. Cư dân nhận 403. |
| API-XE-02 | Quản trị gửi `POST /api/vehicle/request/approve` với `{"id":3,"approve":true}`. Đọc `GET /api/vehicles/602` | 200, xe số 3 xuất hiện trong xe đã duyệt của căn 602 | **PASS** | 200. Xe 3 rời hàng chờ và xuất hiện trong danh sách xe căn 602. |
| API-XE-03 | Quản trị gửi `POST /api/vehicle/request/approve` với `{"id":6,"approve":false}`. Đọc lại hàng chờ và xe căn 2002 | 200. Xe số 6 biến mất khỏi cả hai danh sách | **PASS** | 200. Xe 6 không còn trong hàng chờ hay danh sách xe căn 2002. |
| API-XE-04 | Cư dân 3001 gửi `POST /api/vehicle/request/new` với `{"apartment":3001,"type":"motorbike","license-plate":"QA-3001-XM","brand":"Honda","manufactured-year":2024}` | 200. Quản trị thấy mục chờ duyệt. API danh sách xe đã duyệt của căn 3001 chưa trả xe này | **PASS** | 200. Quản trị thấy xe QA-3001-XM chờ duyệt. Danh sách xe đã duyệt của cư dân chưa có xe này. |

## SQL đối chiếu


### Q7. Trạng thái phương tiện

```sql
SELECT id, apartment_id, license_plate, approved
FROM Vehicles
WHERE apartment_id IN (601, 602, 2002, 3001)
ORDER BY apartment_id, id;
```

### Q10. Yêu cầu mới của cư dân 3001
```sql
SELECT v.id, v.apartment_id, v.license_plate, v.approved, u.username
FROM Vehicles v JOIN Users u ON u.id = v.requested_by
WHERE v.license_plate = 'QA-3001-XM';
```
