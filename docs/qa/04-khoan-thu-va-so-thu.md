# Khoản thu và sổ thu

Xem [hướng dẫn chuẩn bị và tài khoản](README.md). Chạy giao diện và API trên hai bản sao sạch nếu các ca có ghi dữ liệu.

## Kiểm thử trên giao diện

| Mã | Mức | Bước thực hiện | Kết quả mong đợi | SQL |
|---|---|---|---|---|
| TC05 | P0 | Kế toán mở **Sổ thu → Tầng 6 → Căn 602**. Xác nhận thu **Phí dịch vụ** 780.000 ₫. Vào **Khoản thu** để xem tổng hợp, sau đó quay lại Sổ thu và bấm **Hoàn tác** | Trạng thái chuyển **Chưa thu → Đã thu → Chưa thu**. Tổng hợp tương ứng **3/51 → 4/51 → 3/51** | Q4, Q5 |
| PT-01 | P1 | Quản trị tạo khoản **Quỹ QA** giá 85.000 ₫, chọn **Tự nguyện** và **Chọn căn hộ**, đánh dấu 601 và 2002 rồi lưu | Chỉ hai căn được gán khoản, đều chưa thu | Q9 |
| PT-02 | P1 | Nối tiếp PT-01, tạo lần nữa với tên **Quỹ QA**. Sau đó mở chi tiết khoản hiện có, chọn **Xóa khoản thu** và xác nhận | Tạo trùng báo lỗi. Sau khi xóa, khoản biến mất khỏi tổng hợp và phí hai căn | Q9 |


## Kiểm thử API thủ công

Đã chạy trên bản sao SQLite riêng với backend tại `e808491`. Các ca giao diện bên trên chưa chạy trong đợt này.

| Mã | Yêu cầu trong Postman | Kết quả mong đợi | Trạng thái | Kết quả thực tế |
|---|---|---|---|---|
| API-PT-01 | Kế toán gửi `POST /api/fee/edit` với `{"name":"Phí dịch vụ","apartment-id":602,"paid":true}`. Đọc `GET /api/fee/status` rồi gửi lại với `"paid":false` | Hai lần cập nhật trả 200. Số đã thu lần lượt 4 và 3. Số tiền vẫn 780.000 ₫ | **PASS** | Cả hai lần cập nhật 200. Số căn đã thu 3 → 4 → 3, số tiền vẫn 780.000 ₫. |
| API-PT-02 | Quản trị hoặc cư dân gửi cùng yêu cầu sửa trạng thái như API-PT-01 | 403. Khoản giữ nguyên trạng thái | **PASS** | Quản trị và cư dân đều nhận 403. Căn 602 vẫn chưa thu. |
| API-PT-03 | Quản trị gửi `POST /api/fee/new` với `{"name":"Quỹ QA","amount":85000,"optional":true,"due-on":1893456000,"for":[601,2002,601]}` | 200. Chỉ gán một dòng cho mỗi căn 601 và 2002 | **PASS** | 200. Đúng hai căn 601 và 2002, đều chưa thu. Cờ tự nguyện bật. |
| API-PT-04 | Sau API-PT-03, gửi lại cùng tên rồi gửi `DELETE /api/fee/delete` với `{"name":"Quỹ QA"}` | Tạo trùng trả 400, xóa trả 200. Đọc tổng hợp không còn đợt này | **PASS** | Tạo trùng 400. Xóa 200. Tổng hợp không còn Quỹ QA. |

## SQL đối chiếu


### Q4. Khoản thu theo căn

```sql
SELECT f.apartment_id, t.name, f.amount, f.paid
FROM Fees f
JOIN FeeTypes t ON t.id = f.type_id
WHERE f.apartment_id IN (601, 602, 2002, 3001, 3002)
ORDER BY f.apartment_id, t.created_at DESC, t.id DESC;
```

### Q5. Tổng hợp trạng thái phí dịch vụ

```sql
SELECT COUNT(*) AS so_can,
       SUM(f.paid = 1) AS da_thu,
       SUM(f.paid = 0) AS chua_thu
FROM Fees f
JOIN FeeTypes t ON t.id = f.type_id
WHERE t.name = 'Phí dịch vụ';
```

### Q9. Khoản tự nguyện theo căn
```sql
SELECT t.name, t.optional, f.apartment_id, f.amount, f.paid
FROM FeeTypes t LEFT JOIN Fees f ON t.id = f.type_id
WHERE t.name = 'Quỹ QA'
ORDER BY f.apartment_id;
```
