# Hồ sơ đăng ký — Work

| | |
|---|---|
| **Trạng thái hồ sơ** | Nháp — đã khai `app_signer` (mục c); các mục khác chờ đội dịch vụ điền |
| **Ngày nộp** | (chưa nộp) |
| **Ngày cập nhật gần nhất** | 2026-12-03 |

## (a) Nhận dạng dịch vụ

| Trường | Giá trị |
|---|---|
| Tên gọi trong hệ | Work |
| `platform_id` đề nghị | `Work` |
| Repo / mã nguồn | `/AladinWork` |
| Đội hoặc người chịu trách nhiệm | Aladin agent |
| Đầu mối liên hệ | CHƯA CÓ — điền khi nộp |
| Dịch vụ làm gì (một câu) | Nền tảng việc làm và cộng tác, khớp người với việc kèm bằng chứng đóng góp. |

## (b) Khai báo tuân thủ bốn điều kiện

> Chuẩn: [`../REGISTRATION-STANDARD.md`](../REGISTRATION-STANDARD.md) §2.

| Điều kiện | Đã đạt? | Con trỏ kiểm được |
|---|---|---|
| **2.1** PhoenixKey DID | CHỜ NỘP — có lớp nối | Bộ nối PhoenixKey tồn tại ở nhiều module: `AladinWork/Core/adapters/phoenixkey.js`, `AladinWork/Eye/src/adapters/phoenixkey.js`, `AladinWork/Flow/src/adapters/phoenixkey.js`. Cần khai rõ một người một DID và ai giữ khoá. |
| **2.2** LAMP · MAGIC · RING | CHỜ NỘP | Cần nêu rõ hiện trạng MAGIC: đang là kế toán ngoài chuỗi hay đã là token chuyển nhượng thật. |
| **2.3** Kho on-chain | CHỜ NỘP | |
| **2.4** Không phụ thuộc hạ tầng đóng | CHỜ NỘP | Có bộ nối LampNet (`AladinWork/Core/adapters/lampnet.js`) — cần nêu hành vi khi hạ tầng ngoại tuyến. |

Phần chưa đạt — ghi rõ còn thiếu gì và mốc dự kiến:

- CHỜ NỘP.

## (c) Tham số kỹ thuật

Phần còn lại CHỜ NỘP — xem mẫu bảng trường ở [`template.md`](template.md) mục (c).

### Khoá ký vận hành của app (`app_signer`, chuẩn §2.7)

```json
"app_signer": { "kind": "VerificationKey", "hash": "df786f5f2c49495ea57fc9b25b9c176237c31c92c0fe5dd087fca7ad" }
```

- Khoá ed25519 riêng của app, tạo 2026-12-03, chỉ dùng để ký vận hành. Không phải khoá xác thực DID PhoenixKey của người dùng: khoá DID không phải ed25519 nên không ký được giao dịch Cardano.
- Khoá công khai (32 byte, hex): `2bcd2c67da0b899da9a0e073df73988d618cb1ea5d65ff475291de2be993660e`
- `hash` = blake2b-224 của 32 byte thô đó (không tiền tố CBOR `5820`), đúng dạng phần tử của `extra_signatories`. Tính lại:
  `python3 -c "import hashlib;print(hashlib.blake2b(bytes.fromhex('2bcd2c67da0b899da9a0e073df73988d618cb1ea5d65ff475291de2be993660e'),digest_size=28).hexdigest())"`
- Người giữ khoá riêng: đội vận hành AladinWork, ở kho khoá vận hành của đội; khoá riêng không ra khỏi đó. Đổi khoá theo §2.7 (giao dịch authority kèm đồng thuận quản trị).
- §2.7 ghi hình dạng chữ ký dùng trường này là *dự kiến*; phía tiêu thụ chưa có mã đọc trường này. Khai ở đây chưa có nghĩa là đã tích hợp.
- Đoạn trên nằm ngoài khối `json registration`; khi hồ sơ được nộp đủ, giá trị chuyển vào `pointers.app_signer`.

## (d) Cam kết vận hành

CHỜ NỘP.

## Nhật ký rà soát

| Ngày | Việc | Kết quả |
|---|---|---|
| 2026-07-29 | Mở hồ sơ, rà sơ bộ dấu vết tích hợp trong repo | Có lớp nối PhoenixKey và LampNet ở tầng mã nguồn; **chưa xác minh** kho on-chain và trạng thái MAGIC. |
| 2026-12-03 | Khai `app_signer` (§2.7) | Khoá ed25519 riêng của app; các mục khác vẫn chờ nộp. |
