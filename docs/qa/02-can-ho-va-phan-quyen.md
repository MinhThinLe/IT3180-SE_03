# Căn hộ và phạm vi dữ liệu

Xem [hướng dẫn chuẩn bị và tài khoản](README.md). Chạy giao diện và API trên hai bản sao sạch nếu các ca có ghi dữ liệu.

## Kiểm thử trên giao diện

| Mã | Mức | Bước thực hiện | Kết quả mong đợi | SQL |
|---|---|---|---|---|
| TC03 | P0 | Quản trị vào **Căn hộ**. Lần lượt chọn tầng 5, 6, 29 và 30 | Tầng 5 không có căn hộ. Tầng 6 có 601–603, tầng 29 có 2901–2903, tầng 30 có 3001 và 3002 | Q2 |
| TC04 | P0 | Đăng nhập từng tài khoản cư dân. Vào **Căn hộ**, lần lượt mở tab **Cư dân**, **Khoản thu** và **Phương tiện** | Mỗi tài khoản thấy thông tin của căn được gán. Căn 601 có 4 hồ sơ và 2 xe đã duyệt. Căn 3001 có 2 hồ sơ, 3 khoản thu và chưa có xe đã duyệt | Q1, Q3, Q4, Q7 |
| TC12 | P1 | Cư dân 3001 mở **Căn hộ → Khoản thu**. Xem ở cửa sổ rộng khoảng 1024 px và 1280 px | Ba khoản hiện đúng số tiền: dịch vụ 1.600.000 ₫, quản lý 1.400.000 ₫, vệ sinh 60.000 ₫. Tên, ngày và trạng thái đọc được, không chồng chữ | Q4 |
| CH-01 | P1 | Quản trị mở **Căn hộ → Tầng 30 → Căn 3002** và xem các tab | Hiển thị căn 3002. Danh sách cư dân, khoản thu và phương tiện đều rỗng | Q2–Q4, Q7 |


## Kiểm thử API thủ công

Đã chạy trên bản sao SQLite riêng với backend tại `a96982c`. Các ca giao diện bên trên chưa chạy trong đợt này.

| Mã | Yêu cầu trong Postman | Kết quả mong đợi | Trạng thái | Kết quả thực tế |
|---|---|---|---|---|
| API-CH-01 | Dùng quản trị gọi `GET /api/apartments/{floor}`, thay `floor` bằng 5, 6, 29, 30 | 200. Danh sách lần lượt là rỗng, 601–603, 2901–2903 và 3001–3002 | **PASS** | Bốn yêu cầu 200. Tầng 5 rỗng, tầng 6 có 601–603, tầng 29 có 2901–2903, tầng 30 có 3001–3002. |
| API-CH-02 | Với từng cư dân mẫu, gửi `GET /api/apartment/602/info`, `GET /api/apartment/602/fee` và `GET /api/vehicles/602`. So sánh với quản trị khi đọc căn thật của tài khoản đó | 200. Cư dân 601, 2002 và 3001 lần lượt nhận dữ liệu căn 601, 2002 và 3001 | **PASS** | Cả ba API trả 200 cho cả ba cư dân. Nội dung khớp đúng căn 601, 2002 hoặc 3001 theo phiên. |
| API-CH-03 | Cư dân 601 gọi `GET /api/resident/6012/info`, sau đó gọi `GET /api/resident/20021/info` | Hồ sơ cùng căn trả 200, hồ sơ ngoài căn trả 403 | **PASS** | Hồ sơ cùng căn 200. Hồ sơ ngoài căn 403. |

## SQL đối chiếu


### Q1. Tài khoản, vai trò và căn liên kết

```sql
SELECT u.username, ro.name AS role, r.name AS resident, r.apartment_id
FROM Users u
JOIN Roles ro ON ro.id = u.role_id
LEFT JOIN Residents r ON r.id = u.belongs_to
ORDER BY u.id;
```

### Q2. Công năng và căn hộ theo tầng

```sql
SELECT b.floor, b.description, COUNT(a.id) AS so_can,
       GROUP_CONCAT(a.id, ', ') AS ma_can
FROM BuildingFloors b
LEFT JOIN Apartments a ON a.id / 100 = b.floor
WHERE b.floor IN (5, 6, 29, 30)
GROUP BY b.floor, b.description
ORDER BY b.floor;
```

### Q3. Danh sách cư dân theo căn

```sql
SELECT apartment_id, id, name, relation
FROM Residents
WHERE apartment_id IN (601, 2002, 3001, 3002)
ORDER BY apartment_id, id;
```

### Q4. Khoản thu theo căn

```sql
SELECT f.apartment_id, t.name, f.amount, f.paid
FROM Fees f
JOIN FeeTypes t ON t.id = f.type_id
WHERE f.apartment_id IN (601, 602, 2002, 3001, 3002)
ORDER BY f.apartment_id, t.created_at DESC, t.id DESC;
```

### Q7. Trạng thái phương tiện

```sql
SELECT id, apartment_id, license_plate, approved
FROM Vehicles
WHERE apartment_id IN (601, 602, 2002, 3001)
ORDER BY apartment_id, id;
```
