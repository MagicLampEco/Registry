# Thử lửa — sổ đăng ký

Trang này dành cho người ngoài muốn thử phá sổ đăng ký trong chiến dịch
[Thử lửa](https://magiclamp.eco/campaigns/firetry). Mục tiêu: chiếm hoặc khoá hồ sơ của một nền tảng.

## Thử gì

Hai validator ở `onchain/validators/`: `registry` (giữ ô hồ sơ) và `registry_beacon` (đúc và đốt
NFT beacon). Một phát hiện có giá trị là một giao dịch mà validator NHẬN trong khi luật nói phải từ chối:

- sửa hồ sơ (`UpdateEntry`), di trú (`MigrateEntry`) hoặc đóng hồ sơ (`CloseEntry`) mà thiếu chữ ký
  hay thiếu đồng thuận mà luật đòi;
- đúc beacon trùng `platform_id`, hoặc đúc beacon mà không có chữ ký của người giữ sổ;
- làm một ô hồ sơ hợp lệ không bao giờ tiêu được nữa, hoặc làm ADA trong ô không về được cổng quản trị
  khi đóng;
- làm bộ quét sổ của SDK (`offchain/src/registryQuery.ts`) trả về một ô hồ sơ giả.

Luật nằm ở [`Specs/CONTRACT.md`](Specs/CONTRACT.md); bảng mã ràng buộc ở `Specs/Tech-Spec.md`.

## Thử ở đâu

Trên **Preprod**, ở bản sao của riêng bạn. Validator nhận người giữ sổ làm tham số, nên mỗi ví dựng
ra một sổ có hash riêng, cùng mã với mọi bản khác. Dữ liệu trong đó là giả: kho và cổng quản trị là
native script suy từ ví thử.

Cần `aiken` v1.1.21, Node 24, một ví Preprod có tADA (một lượt `--submit` gửi 16 giao dịch), và một
cổng API chuỗi (Koios hoặc cổng khuôn Blockfrost). Chép `scripts/.env.example` thành `.env` ở gốc kho, điền `NETWORK=Preprod`,
ba biến `CHAIN_API_*` và `WALLET_SEED`. Chỉ dùng ví thử.

Mỗi lệnh dưới đây chạy từ gốc kho:

```bash
(cd onchain && aiken build)
```

```bash
(cd scripts && npm install)
```

```bash
(cd scripts && npm run e2e-preprod -- --submit)
```

Lệnh cuối dựng hai sổ, đăng ký, sửa, di trú rồi đóng hồ sơ bằng giao dịch thật, và dựng các giao dịch
tấn công đã biết để kiểm rằng chúng bị từ chối. Giao dịch tấn công không được gửi lên chuỗi: bị từ
chối ở phase-2 mà lên chuỗi thì mất collateral. Bỏ `--submit` thì script chỉ dựng và đánh giá cục bộ,
không ký, không gửi. Chi tiết từng bước ở [`scripts/README.md`](scripts/README.md), mục "E2E Preprod".

Muốn thử một đòn mới: thêm một bước `probe` vào `scripts/04_e2e_preprod.ts` cạnh các bước `A-*`.

Bài kiểm của đúng bản mã bạn đang cầm, cũng chạy từ gốc kho:

```bash
(cd onchain && aiken check)
```

```bash
npm ci && npm test
```

## Ngoài phạm vi

- Mainnet, và mọi sổ không do bạn dựng.
- Đòn cần khoá riêng của người giữ sổ hoặc của cổng quản trị. Người giữ sổ ký thì validator nhận
  nhiều thứ một cách có chủ ý (ví dụ đúc lại một tên đã đóng); các điểm đó được kê ở bước `G*` của E2E.
- Kho giữ giá trị của từng dịch vụ. Sổ chỉ trỏ tới kho; kho là mã của kho khác.
- Làm nghẽn cổng API chuỗi, runner CI, hay bất kỳ dịch vụ đang chạy nào.
- Nhãn `status`: `Paused` và `Retired` chỉ ẩn hồ sơ khỏi sổ, không khoá tiền ở kho. Đó là thiết kế.

## Báo lỗi

Gửi qua trang chiến dịch ở đầu trang. Đừng mở issue công khai hay PR mô tả cách khai thác một lỗ
chưa vá. Kèm theo: commit của kho, hash giao dịch hoặc CBOR giao dịch chưa ký, và validator nào đã
nhận nó.
