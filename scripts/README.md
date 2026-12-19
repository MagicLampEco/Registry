# Registry — script đăng ký (Cardano)

Apply tham số hai validator của sổ, rồi đăng ký MỘT dịch vụ vào sổ.

## Kiến trúc tham số (đảo chiều so với bản cũ)

```
registry(registry_authority)                       -> registry_hash   (chỉ phụ thuộc authority)
registry_beacon(registry_authority, registry_hash) -> beacon_policy
```

Apply `registry` TRƯỚC. Nhờ registry_hash tính được trước, cổng đúc ép được **địa chỉ đích**
của ô hồ sơ (R-OUT-1) — bản cũ chọn output bằng chính NFT vừa đúc nên hồ sơ đặt ở script lạ
vẫn lọt.

Blueprint đọc từ `../onchain/plutus.json` (của CHÍNH repo này). Thiếu validator → chạy
`aiken build` trong `Registry/onchain/`.

## Ranh giới: script này KHÔNG dựng kho

Sổ chỉ đường, kho là của từng dịch vụ. Đội dịch vụ dựng kho bằng SDK của họ rồi cấp:

| Biến | Là gì |
|---|---|
| `CUSTODY_HASH` | script hash kho |
| `SEED_POLICY`  | policy NFT authenticity của kho |
| `CUSTODY_UTXO` | `txhash#index` ô kho mang NFT đó — bước đăng ký readFrom nó (R-BIND) |

Muốn chạy cả hai bước trong một lượt thì trỏ `TREASURY_SDK` tới thư mục `offchain/src` của
Treasury; script nạp `planSeed` lúc chạy và **tiêm** vào `onboardPlatform`. Không đặt biến đó
thì không ai hỏng — đó là điểm của việc đảo chiều phụ thuộc.

## Chạy

```bash
cd Registry/scripts
npm install
npm run deploy-registry                 # -> registry.json (registry_hash, address, beacon_policy)
npm run register -- phoenixkey          # -> registered.json
npm run register -- orilife
npm run register -- aladinwork
```

### Hai chế độ (tự nhận theo .env)

- **KHÔ** (thiếu credential, hoặc tham số còn giá trị mẫu, hoặc chưa cấp `CUSTODY_UTXO`):
  apply tham số + dựng plan + in datum/redeemer/hash/address. Không cần mạng. Value ô kho
  lúc này là **giả định**, script nói rõ điều đó — không dùng làm bằng chứng.
- **THẬT** (đủ credential + mọi tham số thật): đọc ô kho **trên chuỗi** để đối soát R-BIND
  bằng dữ liệu thật, rồi dựng tx đăng ký. **KHÔNG submit.**

## R-EPOCH

`created_epoch` mặc định lấy epoch hiện tại, và bị ép nằm trong cửa sổ hiệu lực
`[epoch(now), epoch(now + TX_TTL_MS)]`. Khai `CREATED_EPOCH` ngoài cửa sổ → hỏng ngay tại
builder. Lý do: trường này **bất biến**, khai sai một lần là sai vĩnh viễn trong sổ.

## Env

Xem `.env.example` (đặt `.env` ở **gốc repo Registry**, không phải trong thư mục này).
Mạng mặc định là **Preprod**.

### Cổng API chuỗi

Không có URL mặc định. Đặt đủ ba biến, hoặc để trống cả bốn (= chế độ KHÔ):

| Biến | Nghĩa |
|---|---|
| `CHAIN_API_KIND` | `koios` hoặc `blockfrost`. Khuôn `blockfrost` dùng cho mọi cổng cùng khuôn (gồm cổng nội bộ Cnode) |
| `CHAIN_API_BASE_URL` | URL gốc, bắt buộc `https://` |
| `CHAIN_API_NETWORK` | mạng cổng phục vụ: `preview` · `preprod` · `mainnet`. Lệch với `NETWORK` thì script DỪNG (`CHAIN-API-MISMATCH`) |
| `CHAIN_API_KEY` | bắt buộc với `blockfrost`, tuỳ chọn với `koios` |

Biến cũ `BLOCKFROST_KEY` không còn được đọc; còn đặt thì script báo `CHAIN-API-OLD` thay vì lặng lẽ bỏ qua.

## E2E Preprod

```bash
npm run e2e-preprod              # CHỈ DỰNG: dựng cả chuỗi tx nối nhau, đánh giá script cục bộ, không ký, không gửi
npm run e2e-preprod -- --submit  # ký + gửi các bước HỢP LỆ, chờ xác nhận từng bước
```

Cần: `NETWORK=Preprod`, `CHAIN_API_*`, `WALLET_SEED`. Tuỳ chọn: `E2E_PLATFORM_ID` (phải bắt đầu
bằng `e2e-test-`, ≤ 24 ký tự). Kết quả ghi vào `e2e-preprod-result.json` (gitignored): mỗi bước có builder,
người ký, kỳ vọng, chốt validator KỲ VỌNG, kết quả, tx hash, link cardanoscan, lỗi. Chốt chưa được
quy: validator build không bật trace nên lỗi chỉ ghi `Mint[0]`/`Spend[n]`. Bước tấn công xanh chứng
minh tx bị từ chối, KHÔNG chứng minh chốt khai còn sống — ghim chốt bằng bài aiken gỡ đúng chốt đó.

- **Bước tấn công không bao giờ được gửi**, ở cả hai chế độ: tx trượt phase-2 mà lên chuỗi thì
  mất collateral. Bằng chứng "bị từ chối" là lần đánh giá UPLC lúc dựng. Lỗi không mang dấu
  đánh giá script được ghi `BUILD-ERROR`, không được tính là validator từ chối.
- **Bước "gap"** là việc sổ quyết định ghi validator cố ý không chặn (trùng `platform_id` khi
  authority ký, CONTRACT §3.2; di trú tới đích không tiêu được). `app_signer` trỏ script nội bộ
  từng là gap (#48), nay bị chặn (#50) và là bước tấn công.
  Kỳ vọng hiện tại là được nhận; bị từ chối thì ghi `GAP-CLOSED` để cập nhật sổ.
- **Kho và cổng quản trị là native script giả**, suy từ `WALLET_SEED` (account 0 = authority,
  account 1 = khoá quản trị). R-BIND chỉ kiểm tự nhất quán giữa hồ sơ và ô kho, nên kho giả
  đi qua đúng các chốt mà kho Treasury thật đi qua. E2E này KHÔNG chứng minh gì về Treasury.
- **Ô hồ sơ khoá min-ADA vĩnh viễn** sau E2E: beacon cấm đốt, `Retired` cấm `UpdateEntry`.
  Ô kho giả và ô quản trị thu hồi được.
