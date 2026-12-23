# Nhập khoản thu CSV

Xem [hướng dẫn chuẩn bị và tài khoản](README.md). Chạy giao diện và API trên hai bản sao sạch nếu các ca có ghi dữ liệu.

## Kiểm thử trên giao diện

| Mã | Mức | Bước thực hiện | Kết quả mong đợi | SQL |
|---|---|---|---|---|
| TC06 | P0 | Quản trị vào **Khoản thu**, nhập tên **Điều chỉnh hợp lệ**, chọn hạn nộp và nhấp nhãn **Chọn File CSV**. Chọn CSV hợp lệ ở cuối file, bấm **Tạo**, rồi bấm **Xem** ở dòng vừa tạo | Khoản mới gán cho căn 601 và 2901. Trong Sổ thu của kế toán, số tiền lần lượt là 125.000 ₫ và 185.000 ₫, đều chưa thu | Q6 |
| TC07 | P0 | Lặp lại thao tác nhập CSV với tên **Điều chỉnh sai CCCD** và CSV sai CCCD ở cuối file | Hiện lỗi nhập CSV. Tìm trong **Tra cứu** không thấy đợt mới. Dòng hợp lệ đi trước cũng không được lưu | Q6 |
| CSV-01 | P1 | Tạo một file CSV hai dòng `000000006011,125000` và `000000006012,185000`. Nhập bằng quản trị với tên **Điều chỉnh trùng căn** | Báo lỗi vì hai CCCD cùng thuộc căn 601. Khoản mới không xuất hiện | Q6 |


## Kiểm thử API thủ công

Đã chạy trên bản sao SQLite riêng với backend tại `e808491`. Các ca giao diện bên trên chưa chạy trong đợt này.

| Mã | Yêu cầu trong Postman | Kết quả mong đợi | Trạng thái | Kết quả thực tế |
|---|---|---|---|---|
| API-CSV-01 | Quản trị gửi `POST /api/fee/bulk` bằng **form-data**. Trường Text: `name=Điều chỉnh hợp lệ`, `due-date=1893456000`. Trường File: `content` nhận CSV hợp lệ ở cuối file | 200. Đọc tổng hợp thấy căn 601 và 2901 | **PASS** | 200. Căn 601 nhận 125.000 ₫, căn 2901 nhận 185.000 ₫. Cả hai chưa thu. |
| API-CSV-02 | Đổi `name` thành **Điều chỉnh sai CCCD** và dùng CSV sai CCCD ở cuối file | 400. Cả đợt nhập bị hoàn tác | **PASS** | 400. Tổng hợp không có đợt nhập sai CCCD. SQLite không còn bản ghi tên đợt. |
| API-CSV-03 | Dùng file hai dòng của CSV-01 với tên **Điều chỉnh trùng căn**, giữ các trường form-data như trên | 400 vì trùng căn. Không còn đợt nhập hoặc dòng đã ghi trước lỗi | **PASS** | 400. Tổng hợp không có đợt nhập trùng căn. SQLite không còn bản ghi tên đợt. |

## SQL đối chiếu


### Q6. Hai đợt nhập CSV

```sql
SELECT t.name, f.apartment_id, f.amount, f.paid
FROM FeeTypes t
LEFT JOIN Fees f ON f.type_id = t.id
WHERE t.name IN ('Điều chỉnh hợp lệ', 'Điều chỉnh sai CCCD', 'Điều chỉnh trùng căn')
ORDER BY t.name, f.apartment_id;
```

## Nội dung CSV mẫu

Lưu từng khối thành file CSV riêng, mã hóa UTF-8, giữ nguyên số 0 đầu và dấu phẩy. File không có dòng tiêu đề.

**Hợp lệ** — `phi-dieu-chinh-hop-le.csv`

```csv
000000006011,125000
000000029011,185000
```

**Sai CCCD** — `phi-dieu-chinh-sai-cccd.csv`

```csv
000000006011,125000
000000099999,185000
```
