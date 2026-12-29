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

Hồ sơ còn cần policy của token ghi vào `accepted_assets`. Thiếu biến thì script chỉ chạy KHÔ:

| Biến | Cần cho |
|---|---|
| `LAMP_POLICY_ID`  | mọi hồ sơ; cũng ghi vào `lamp_policy` của datum kho khi chạy cả bước seed |

`REGISTRY_AUTHORITY` được đặt ở bước `deploy-registry` và ghi vào `registry.json`. Bước đăng ký
đọc từ tệp đó; đặt biến khác giá trị trong tệp thì script dừng với `REG-AUTH-SNAPSHOT`.

Muốn chạy cả hai bước trong một lượt thì trỏ `TREASURY_SDK` tới thư mục `offchain/src` của
Treasury; script nạp `planSeed` lúc chạy và **tiêm** vào `onboardPlatform`. Không đặt biến đó
thì không ai hỏng — đó là điểm của việc đảo chiều phụ thuộc. Đặt rồi thì phải khai thêm
`CUSTODY_GENERATION` = `single-utxo` hoặc `asset-shards`, đúng đời của script kho; thiếu thì script dừng
với `ONBOARD-GENERATION`. Hai đời khác nhau thế nào: `Specs/onboarding.md` mục (c).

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
| `CHAIN_API_KIND` | `koios` hoặc `blockfrost`. `blockfrost` là tên khuôn giao thức, dùng cho mọi cổng cùng khuôn như Cnode, VeData. Đừng trỏ tới dịch vụ Blockfrost: Preprod đóng 2026-12-30, Mainnet đóng 2027-01-31 |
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
bằng `e2e-test-`, ≤ 24 ký tự); `E2E_GOVERNANCE_KEY` và `E2E_SECOND_KEY` (khoá bech32 `ed25519_sk` /
`ed25519e_sk`) để cổng quản trị và danh tính thứ hai là khoá của hai danh tính thật thay vì account 1, 2 của ví. Kết quả ghi vào `e2e-preprod-result.json` (gitignored): mỗi bước có builder,
người ký, kỳ vọng, chốt validator KỲ VỌNG, kết quả, tx hash, link cardanoscan, lỗi. Chốt chưa được
quy: validator build không bật trace nên lỗi chỉ ghi `Mint[0]`/`Spend[n]`. Bước tấn công xanh chứng
minh tx bị từ chối, KHÔNG chứng minh chốt khai còn sống — ghim chốt bằng bài aiken gỡ đúng chốt đó.

- **Bước tấn công không bao giờ được gửi**, ở cả hai chế độ: tx trượt phase-2 mà lên chuỗi thì
  mất collateral. Bằng chứng "bị từ chối" là lần đánh giá UPLC lúc dựng. Lỗi không mang dấu
  đánh giá script được ghi `BUILD-ERROR`, không được tính là validator từ chối.
- **Phán quyết phía node** (cột `nodeEval`): với cổng khuôn blockfrost và `--submit`, mỗi bước tấn
  công còn gửi thân tx CHƯA KÝ tới `/utils/txs/evaluate/utxos` — không bao giờ tới `/tx/submit`.
  Node trả một MẢNG validator trượt (`mint:0`, `spend:1`…), còn lucid cục bộ chỉ báo redeemer trượt
  đầu tiên. Cột này không đổi kết quả chấm; chế độ CHỈ DỰNG thì bỏ qua (ô nối chuỗi chưa lên chuỗi).
  Cổng Cnode bọc lỗi thành `EvaluationFailure.CnodeOgmiosV6Error.data[]` (`nodeEvaluation.ts` đọc cả
  dáng này lẫn `ScriptFailures`). Lượt Preprod 2026-12-22: mảng nêu được hai validator trượt trong
  cùng một tx (A-R13, A-U4), không chỉ cái đầu. Dáng ngoài hai loại trên ghi `DÁNG LẠ` kèm thân thô.
- **Hạn chờ xác nhận**: mỗi tx chờ khoảng 10 phút (`txConfirmation.ts`), quá hạn thì dừng với
  `TX-CONFIRM-TIMEOUT` kèm hash, bước ghi `SUBMITTED-UNCONFIRMED`. Hết hạn KHÔNG có nghĩa tx rớt; tra hash trước khi chạy lại.
- **#54 — hai chốt đường đúc với R-GOVLIVE được thoả**: A-R12 (`governance_ref = custody_hash`,
  input đồng thuận tiêu từ một ô phụ ở địa chỉ kho native) và A-R13 (`governance_ref =
  Script(registry_hash)`, input đồng thuận là ô hồ sơ S1 tiêu cùng tx). A-R13 không cô lập được
  bằng một tx hợp lệ mọi đường khác: mọi nhánh spend của registry cấm mint và chỉ cho một output ở
  registry, nên Spend cũng trượt. A-R13c là đối chứng cùng khuôn với `governance_ref` hợp lệ. Script so
  hai phán quyết và ghi `mintIsolation`: `isolated` khi A-R13 trượt cả mint lẫn spend còn A-R13c chỉ
  trượt spend. `isolated` nói phần Mint tự từ chối A-R13, KHÔNG nói vì luật nào: đối chứng còn khác ở
  chỗ có thêm ô quản trị, nên chốt R-GOVSELF do bài `aiken check` canh. Lượt `--submit`
  qua cổng khuôn blockfrost mà không ra `isolated` thì thoát 1.
- **Bước "gap"** là việc sổ quyết định ghi validator cố ý không chặn (trùng `platform_id` khi
  authority ký, CONTRACT §3.2; hai hồ sơ khai chung một kho; di trú tới một script lạ). Di trú tới
  `beacon_policy`, `custody_hash`, `seed_policy`, `governance_ref` hoặc `app_signer` dạng `Script` của chính
  hồ sơ thì bị chặn (A-M4…A-M6, A-M17, A-M18). A-M18 cần hồ sơ mang `app_signer` dạng `Script`, nên S2 đổi
  trường đó sang một script; đối chứng cùng khuôn, khác hash là G3. `app_signer` trỏ script nội bộ
  từng là gap (#48), nay bị chặn (#50) và là bước tấn công.
  Kỳ vọng hiện tại là được nhận; bị từ chối thì ghi `GAP-CLOSED` để cập nhật sổ.
- **Kho và cổng quản trị là native script giả**, suy từ `WALLET_SEED` (account 0 = authority)
  và khoá quản trị (`E2E_GOVERNANCE_KEY`, mặc định account 1). R-BIND chỉ kiểm tự nhất quán giữa hồ sơ và ô kho, nên kho giả
  đi qua đúng các chốt mà kho Treasury thật đi qua. E2E này KHÔNG chứng minh gì về Treasury.
- **Di trú**: đích là registry thứ hai, cùng mã nhưng authority là khoá quản trị. S7 di trú một hồ sơ
  Active kèm bàn giao `governance_ref` cho danh tính thứ hai, S8 cập nhật nó ở registry mới, S9 di trú
  hồ sơ đã Retired. A-D1, A-D2: authority cũ và cổng quản trị cũ hết quyền. F1 dựng datum 14 trường,
  đánh giá nhận nhưng cố ý không gửi (`ACCEPTED-UNSENT`): registry đích đọc 13 trường, gửi là kẹt ô.
- **Ô hồ sơ giả** (S10): danh tính thứ hai gửi vào địa chỉ registry một ô mang beacon tự đúc trùng tên.
  Chuỗi không chặn được việc gửi vào một địa chỉ; C1 đọc lại sổ và đòi `scanRegistry` không trả ô đó.
  C2 đòi registry mới có đúng hai hồ sơ. C1, C2 chỉ chạy khi `--submit`.
- **Đóng hồ sơ**: S11 đóng hồ sơ thứ hai chỉ bằng chữ ký cổng quản trị, không có authority. S12 đóng hồ sơ
  đầu, beacon của nó thuộc policy của registry cũ. Mỗi lượt đốt beacon và trả đủ lovelace về cổng. A-C1…A-C12
  là các đòn vào bước này: hồ sơ còn Active/Paused, thiếu đồng thuận, cổng của platform khác, ADA về ví, trả
  thiếu 1 lovelace, rút beacon thay vì đốt, để lại ô ở registry, mint kèm, đóng hai hồ sơ một lần, đốt bằng
  redeemer đăng ký, đúc qua nhánh đốt. C3 (chỉ khi `--submit`) đọc lại chuỗi: registry mới không còn hồ sơ
  nào, hai cổng giữ đủ ADA. G5 ghi lại giới hạn đã biết: authority đúc lại được tên đã đóng.
- **Trùng tên ở hai đời registry** (S13…S15): sau khi hồ sơ đầu đã sang registry mới, authority đúc lại đúng tên đó
  ở registry cũ. Chuỗi nhận, vì tính duy nhất dựa vào kỷ luật ký. C4 đòi hai điều: quét riêng từng registry
  không thấy trùng, quét gộp hai địa chỉ thì cả hai ô mang cờ `duplicate`. Bên đọc sổ trong lúc hai đời chạy song song
  vì vậy phải quét gộp. S14, S15 đóng ô đúc lại; C5 đòi hồ sơ cùng tên ở registry mới còn nguyên. C4, C5 chỉ chạy khi `--submit`.
- **Ô còn khoá sau E2E**: chỉ ô hồ sơ giả của S10, vì beacon tự đúc không qua được chốt nào của registry.
  Ô kho giả và ô quản trị thu hồi được.
