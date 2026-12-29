# Registry — Tech-Spec (kiến trúc on-chain Aiken + off-chain SDK)

| Trường | Giá trị |
|---|---|
| Phiên bản | v1.0.1 |
| Tầng phạm vi | `L1` (hạ tầng / nền tảng) |
| Loại dự án | **F — Blockchain / Smart Contract** (phụ lục §22.F bắt buộc) |
| Người viết | LAMP agent 2026-06-15; Registry agent cập nhật 2026-08-13; §1–§5 chép sang v2.1 ngày 2026-09-01 |
| Người duyệt | **chưa ai duyệt** |
| Cập nhật cuối | 2026-09-01 |

> ⚠ **Chuẩn StandardSpec: phía sau chỉ được bắt đầu khi phía trước ĐÃ DUYỆT.** Bản này chưa duyệt,
> và SDK off-chain đã dựng xong trên nền nó. Ghi ra, không đánh dấu duyệt hộ ai.

> **Tên cũ của lớp này là "PlatformKit"** (khi nó còn sống trong repo LAMP). Tên hiện hành: **Registry**.

Bám **xương sống** [CONTRACT.md](./CONTRACT.md) —
KHÔNG mâu thuẫn. Tài liệu này là tầng **kỹ thuật** (datum/redeemer/bất biến/validator + SDK off-chain)
của lớp Registry. Hành vi ở [FEAT](./Feat-Spec.md), lộ trình ở [EXEC](./Exec-Spec.md).

**Tái dùng nền sống cùng cây Treasury:**
[`onchain/lib/magiclamp/registry/platform.ak`](../onchain/lib/magiclamp/registry/platform.ak)
(types + helper) + [`validators/registry_beacon.ak`](../onchain/validators/registry_beacon.ak)
(minting) + [`validators/registry.ak`](../onchain/validators/registry.ak) (spend) + helper
[`lib/magiclamp/registry/util.ak`](../onchain/lib/magiclamp/registry/util.ak). Custody/seed của
platform là Treasury (`Treasury/TECH.md`) — TECH này CHỈ đặc tả tầng Registry quanh nó.

---

## 0. Mục tiêu + phạm vi

### Thuộc spec này (TECH)
- 2 validator Registry: **`registry_beacon`** (minting — đăng ký platform) + **`registry`** (spend —
  cập nhật VÀ di trú hồ sơ). Param + redeemer + bất biến từng cái.
- Datum **`PlatformEntry`** (13 trường + Constr order) + enum `PlatformStatus`.
- **Phá vòng** beacon↔registry theo chiều v2: `registry(authority)` biên dịch trước, `registry_beacon`
  nhận `registry_hash` (§5).
- **Authority-gated** (R-SIG/U-SIG) — duy nhất `platform_id` + curated, KHÔNG state trung tâm.
- Off-chain SDK: `onboard` / `registrationBuilder` / `collectAdapter` / `registryQuery`.

### KHÔNG thuộc spec này
- **Custody/Collect/Release** internals (value, sổ bucket, split cut, release-gate): ở `Treasury/TECH.md`.
  Registry **trỏ tới** custody nhưng KHÔNG enforce kế toán của nó.
- **`custody_seed`** (cửa 1 onboard): tên gọi trong bộ đặc tả này cho bước gieo kho của Treasury. Ở Treasury
  hiện hành, một script `custody` giữ cả vai mint lẫn spend, nên `seed_policy` và `custody_hash` là cùng một
  hash; Registry không đòi hai giá trị khác nhau. Registry
  nhận `instance_id/custody_hash/seed_policy` đầu ra của nó làm input đăng ký.
- **Định giá / oracle**: app-side, NGOÀI Registry.
- **Đếm phiếu / VP** (đích `governance_ref`): `Governance/VotingPower/*`.

### Bất biến cốt lõi (nhắc lại — sai là hỏng)
- Registry KHÔNG giữ value (PK1) — entry UTxO chỉ mang **beacon NFT + min-ADA**, KHÔNG asset thu.
- Beacon-per-platform (PK2): mỗi platform một NFT name=`platform_id` dưới **một** policy chung.
- Authority gác **niêm yết**, KHÔNG gác **value** (PK3); value gác bởi `governance_ref` riêng (PK6).
- Retire = status (PK5): vòng đời chỉ tiến. Beacon chỉ bị đốt khi đóng một hồ sơ đã `Retired` bằng đồng
  thuận quản trị của platform, và toàn bộ lovelace của ô về lại cổng quản trị (`CloseEntry`, §4.3).

---

> ⛔ **LỊCH SỬ LƯỢC ĐỒ v1 → v2 → v2.1.** Thân bài (§1–§5) nay mô tả **v2.1 — bản mã đang nằm trên
> đĩa**, không còn v1. Khối này giữ lại vì người cầm bản cũ cần biết cái gì đã đổi và vì sao; đừng
> đọc nó như đặc tả hiện hành — đặc tả ở §2–§5, mỗi mục neo `tệp:dòng`.
>
> | Đổi gì | v1 | v2 (mã trên đĩa) |
> |---|---|---|
> | Số trường datum | 9 | **11** — thêm `spec_version` (đầu) và `beacon_policy` (`PlatformEntry` @ `platform.ak`) |
> | Chiều tham số | `registry(authority, beacon_policy)`, `registry_beacon(authority)` | **đảo**: `registry(authority)` (`validator registry` @ `registry.ak`), `registry_beacon(authority, registry_hash)` (`registry_beacon.ak`) |
> | R-OUT-1 | chỉ cấm ví thường | ép **đúng** `Script(registry_hash)` (`registry_beacon.ak`) |
> | Định danh bất biến | 5 trường | **6** — thêm `beacon_policy` (`identity_preserved` @ `platform.ak`) |
> | Redeemer spend | chỉ `UpdateEntry` | thêm **`MigrateEntry`** (constr 1 — `RegistryRedeemer` @ `platform.ak`) |
> | `→ Retired` / đổi `cut_bps`… | một chữ ký authority là đủ | đòi **thêm** đồng thuận quản trị (U-GOV — U-GOV trong `registry.spend` @ `registry.ak`) |
> | Hạng hình dạng hồ sơ | chỉ một hạng (mọi hồ sơ phải có kho) | **hai** hạng loại trừ nhau: `shape_custodial` / `shape_non_custodial` (`shape_custodial` / `shape_non_custodial` @ `platform.ak`) |
> | `governance_ref` | `≠ ""` | **`len == 28`** (ĐÚNG một script hash) — ép trong `mutable_fields_valid` (`mutable_fields_valid` @ `platform.ak`), phủ cả R-WF lẫn U-MUT/M-MUT vì `entry_well_formed` @ `platform.ak` gọi nó |
> | Ràng buộc mới | — | **đúc:** R-POLICY, R-VER, R-VALUE, R-EPOCH, R-GOVSELF, R-GOVLIVE · **chung mọi nhánh spend:** S-GOVSELF · **Update:** U-VER, U-VALUE, U-GOV, U-REVIVE, U-GOVSELF-OUT, U-GOV2, U-SHAPE · **Migrate:** toàn bộ 13 mã M-SIG, M-GOV, M-DEST, M-MINT-0, M-ID, M-STATUS, M-VER, M-MUT, M-GOVSELF-OUT, M-GOV2, M-SHAPE, M-NFT, M-VALUE |
>
> **v2.1 thêm ĐÚNG ba mã, cùng một bất biến ở ba cửa**: `R-ADDR` (`has_no_stake_part` @ `registry_beacon.ak`) ·
> `U-ADDR` (U-ADDR @ `registry.ak`) · `M-ADDR` (M-ADDR @ `registry.ak`) — ô hồ sơ phải ở địa chỉ **enterprise**,
> không phải biến thể stake cùng payment hash. Đây là lỗ TÀNG HÌNH, không phải lỗ mất tiền:
> [`Math-Spec.md`](./Math-Spec.md) §8 T16.
>
> **Tổng mã ràng buộc, đếm từ mã, không nhớ mòn:** **18** `R-*` (cửa đúc và đốt, `registry_beacon.ak`)
> + **1** `S-*` (chung ba nhánh spend — S-GOVSELF @ `registry.ak`) + **16** `U-*`
> (nhánh `UpdateEntry` của `registry.spend` @ `registry.ak`) + **16** `M-*` (nhánh `MigrateEntry` của `registry.spend` @ `registry.ak`)
> + **6** `C-*` (nhánh `CloseEntry`) = **57**.
> Đếm lại: `grep -ohE "\b[RUMSC]-[A-Z][A-Z0-9-]*[A-Z0-9]\b" onchain/validators/registry*.ak | sort -u`
> (bỏ tệp `*_test.ak`). Phát biểu hình thức của
> trạng thái sau v2.1: [`Math-Spec.md`](./Math-Spec.md) §5 và §7.
>
> ⚠ **SDK off-chain đã theo v2 rồi, đừng đọc §6 là bằng chứng ngược lại.** `identityPreserved` so đúng
> SÁU trường (`offchain/src/registrationBuilder.ts ▸ identityPreserved`), datum mã hoá đúng 13 trường
> (`offchain/src/registryDatum.ts ▸ encodePlatformEntry`), và `planMigrateEntry` đã có
> (`offchain/src/registrationBuilder.ts ▸ planMigrateEntry`). Hai con số cũ trong §6 chỉ là chữ sót, đã sửa tại chỗ.

---

## 1. Tổng quan kiến trúc — 2 validator Registry quanh Treasury custody

Sơ đồ dưới đây là **v2.1**, đếm mã trực tiếp từ validator — không nhớ mòn.

```
   authority ký                ┌───────────────────────────────────────────────┐
   RegisterPlatform ──────────▶│  registry_beacon (MINTING policy)             │
   (cửa 2 onboard)             │  param: (registry_authority, registry_hash)   │
                               │  17 mã R-* (register_ok @ registry_beacon):   │
                               │   R-SIG · R-MINT-1 · R-MINT-2 · R-OUT-1       │
                               │   R-ADDR · R-NAME · R-POLICY · R-VER · R-WF   │
                               │   R-GOVSELF · R-GOVDIST · R-SIGNSELF          │
                               │   R-GOVLIVE · R-VALUE · R-EPOCH · R-CAP       │
                               │   R-BIND                                      │
                               │  BURN cấm (else fail — :207-209)              │
                               └────────────────────┬──────────────────────────┘
                                                    │ đúc beacon NFT (name = platform_id)
                               ┌────────────────────▼──────────────────────────┐
                               │  ô hồ sơ @ registry — địa chỉ ENTERPRISE      │
                               │  beacon NFT + min-ADA + datum PlatformEntry   │
                               │  (13 trường, status = Active)  ── trỏ ──▶ kho (Treasury)
                               └────────────────────┬──────────────────────────┘
   authority ký                                     │ chi tiêu: cập nhật HOẶC di trú
   UpdateEntry / MigrateEntry ─▶┌───────────────────▼──────────────────────────┐
                               │  registry (SPEND validator)                   │
                               │  param: registry_authority — CHỈ MỘT          │
                               │  beacon_policy đọc TỪ DATUM, không phải param  │
                               │  chung ba nhánh: S-GOVSELF                    │
                               │  Update — 16 mã (nhánh UpdateEntry):          │
                               │   U-MINT-0 · U-SINGLE · U-ADDR · U-TERMINAL   │
                               │   U-ID · U-VER · U-MUT · U-GOVSELF-OUT        │
                               │   U-SIGNSELF-OUT · U-SHAPE · U-NFT            │
                               │   U-VALUE · U-REVIVE · U-SIG · U-GOV · U-GOV2 │
                               │  Migrate — 15 mã (nhánh MigrateEntry):        │
                               │   M-MINT-0 · M-SIG · M-GOV · M-DEST · M-ADDR  │
                               │   M-ID · M-STATUS · M-VER · M-MUT             │
                               │   M-GOVSELF-OUT · M-SIGNSELF-OUT · M-GOV2     │
                               │   M-SHAPE · M-NFT · M-VALUE                   │
                               │  Close — 6 mã (nhánh CloseEntry):             │
                               │   C-RETIRED · C-GOV · C-SINGLE · C-NFT        │
                               │   C-BURN · C-RETURN                           │
                               └───────────────────────────────────────────────┘
```

**Chiều deploy một chiều:** `registry(authority)` biên dịch TRƯỚC (nó không cần biết gì về beacon —
`validator registry` @ `registry.ak`) → ra `registry_hash` → truyền vào `registry_beacon(authority, registry_hash)`
(`registry_beacon.ak`). Đây là chiều **đảo** so với v1; lý do và cái giá phải trả ở §5.

**Quyết định first-principles — beacon-per-platform, KHÔNG registry UTxO trung tâm.** Một UTxO "danh
sách tất cả" là điểm contention tuần tự + O(N) bloat (vết `consumed_proposals` Treasury §10 H3). Thay
bằng: mỗi platform một beacon NFT độc lập một UTxO → register/update song song, O(1)/thao tác, discover =
quét policy. (CONTRACT §3.1.)

**Hai nhánh chi tiêu, không phải một.** `UpdateEntry` sửa hồ sơ tại chỗ; `MigrateEntry` đưa hồ sơ sang
một validator `registry` KHÁC (nhánh `MigrateEntry` @ `registry.ak`). Nhánh thứ hai có vì tham số validator đổi thì script
hash đổi, tức địa chỉ đổi — không hồi tố được, phải dời từng hồ sơ (khối chú thích "GIẢ ĐỊNH LOAD-BEARING" đầu tệp @ `registry.ak`).

---

## 2. Datum `PlatformEntry` — field + Constr order

Nguồn: `platform.ak` (đã sống). Constr index theo **thứ tự khai báo** — KHỚP off-chain (đổi thứ tự một
bên phá decode bên kia, cùng quy tắc Treasury datum).

```aiken
// enum PlatformStatus — Constr index: Active=0, Paused=1, Retired=2 (thứ tự khai báo).
pub type PlatformStatus {
  Active       // 0
  Paused       // 1
  Retired      // 2
}

// PlatformEntry — Constr 0, 13 trường theo thứ tự (v2 — off-chain Data.Object phải khớp ĐÚNG thứ tự).
// Nguồn: `pub type PlatformEntry` @ onchain/lib/magiclamp/registry/platform.ak.
//
// ⚠ Bảng này là HỢP ĐỒNG LIÊN BÊN: bên ngoài dùng nó để giải mã Plutus Data theo VỊ TRÍ.
// Thiếu một trường ở đây thì bộ giải mã của họ ném ở mọi hồ sơ thật, và bộ dựng tx của họ
// bị validator từ chối ngay tại `expect entry: PlatformEntry = od` — bằng "validator
// crashed", không bằng một lỗi nói được. Trường mới chỉ được nối vào CUỐI và chỉ tới bằng một lần
// di trú sang registry mới (M-FORWARD); đường đúc và Update luôn đòi đúng 13 trường.
pub type PlatformEntry {
  spec_version    : Int,              // 0  phiên bản lược đồ hồ sơ (v2 = 2)  ← THÊM Ở v2
  platform_id     : ByteArray,        // 1  = beacon NFT name (duy nhất, authority kiểm duyệt)
  instance_id     : ByteArray,        // 2  Treasury custody instance_id (= seed NFT name)
  custody_hash    : ByteArray,        // 3  script hash custody.ak của platform
  seed_policy     : ByteArray,        // 4  policy NFT authenticity custody (custody_seed)
  beacon_policy   : ByteArray,        // 5  policy beacon NFT — tự khai, ép khớp lúc mint (R-POLICY)  ← THÊM Ở v2
  governance_ref  : ByteArray,        // 6  script hash cổng đồng thuận DAO/committee (RIÊNG — PK6). LUÔN 28 byte.
  accepted_assets : List<AssetKey>,   // 7  assets platform thu (AssetKey{policy,name} — types.ak)
  cut_bps         : Int,              // 8  protocol_cut_bps của instance
  created_epoch   : Int,              // 9  ô-thời-gian đăng ký (ô 5 ngày kể từ mốc Unix, KHÔNG phải epoch Cardano)
  status          : PlatformStatus,   // 10
  substrate_flags : Int,              // 11 cờ bit nền, 16 bit dùng được (0..65535)  ← THÊM 2026-09-02
  app_signer      : Credential,       // 12 khoá ký vận hành của app: VerificationKey(hash) | Script(hash), hash 28 byte  ← THÊM 2026-12-01
}
```

> **`accepted_assets` dùng `AssetKey`** (`onchain/lib/magiclamp/registry/types.ak`), KHÔNG
> `BucketKey`. Lý do: entry niêm yết chỉ cần `(policy, name)` của asset — KHÔNG có khái niệm bucket ở
> tầng registry (bucket là chuyện kế toán nội bộ custody). Dùng `AssetKey{policy,name}` gọn + đúng tầng.

**Định danh (6 trường bất biến — PK4, v2):** `platform_id`(1), `instance_id`(2), `custody_hash`(3),
`seed_policy`(4), `beacon_policy`(5), `created_epoch`(9). Khoá cứng ở **cả** `UpdateEntry` (U-ID) **lẫn**
`MigrateEntry` (M-ID) — `identity_preserved` @ `platform.ak`. Đổi = platform mới, đăng
ký lại. `spec_version` KHÔNG nằm trong nhóm này: nó bất biến ở nhánh Update (ép riêng U-VER) và **tăng**
ở nhánh Migrate (M-VER) — `registry.ak` khối U-VER / M-VER.

**Khả biến (6 trường):** `governance_ref`(6), `accepted_assets`(7), `cut_bps`(8), `status`(10),
`substrate_flags`(11), `app_signer`(12). Đổi qua `UpdateEntry`, authority ký.

**`app_signer` (12)** — khoá ký vận hành của app, kiểu `Credential` của `cardano/address`
(`VerificationKey(hash)` = Constr 0, `Script(hash)` = Constr 1). Bên ngoài (validator MAGIC
`MintEngage`) gắn mỗi lượt Engage vào một app qua reference input mang beacon Registry của app đó
rồi đòi chữ ký của khoá này: `VerificationKey` ⇒ hash có trong `extra_signatories`; `Script` ⇒ giao
dịch có withdrawal từ `Script(hash)`. **Registry KHÔNG kiểm chữ ký này** — chỉ giữ lời khai và ép
hình dạng (hash đúng 28 byte, `mutable_fields_valid` @ `platform.ak`, phủ cả ba cửa R-WF / U-MUT /
M-MUT). Bắt buộc cho cả hai hạng hồ sơ (có kho / không kho). Không nằm trong tập định danh (xoay
khoá được); đổi nó thuộc nhóm đồng thuận quản trị, không thêm cơ chế trễ.

⚠ **Đọc kỹ chỗ này — hai cấp quyền khác nhau, đừng gộp.** 13 − 6 = **7 trường** đổi được, nhưng
`spec_version` bị U-VER khoá ở nhánh Update, nên đường Update còn đúng sáu trường trên. Trong sáu:

| Trường | Đổi bằng gì |
|---|---|
| `governance_ref`, `accepted_assets`, `cut_bps`, `substrate_flags`, `app_signer` | authority ký **VÀ** đồng thuận quản trị — `governed_fields_changed` khoá đúng năm trường này (`governed_fields_changed` @ `platform.ak`) |
| `status: → Retired` | authority ký **VÀ** đồng thuận quản trị (U-GOV trong `registry.spend` @ `registry.ak`) |
| `status: Active → Paused` | **MỘT chữ ký authority là đủ** |

Tức cổng quản trị không phủ hết phần khả biến. `Active → Paused` là van dừng nhanh, cố ý để một bên
quyết (mục U-REVIVE của khối chú thích đầu tệp @ `registry.ak`); chiều ngược lại được U-REVIVE bù để authority không biến `Paused` thành gỡ
niêm yết vĩnh viễn bằng cách đơn giản là không ký lại (§4.1).

### Redeemer

```aiken
pub type RegistryBeaconRedeemer {                       // minting (cửa 2) — HAI action
  RegisterPlatform                                      // constr 0 — đúc beacon khi đăng ký
  BurnBeacon                                            // constr 1 — đốt beacon khi đóng hồ sơ
}

pub type RegistryRedeemer {                             // spend — BA action
  UpdateEntry                                           // constr 0 — cập nhật field khả biến
  MigrateEntry { new_registry_hash: ByteArray,          // constr 1 — di trú sang registry validator MỚI
                 new_spec_version: Int }
  CloseEntry                                            // constr 2 — đóng hồ sơ đã Retired
}
```

`registry_beacon` **hai action** (`RegisterPlatform` constr 0, `BurnBeacon` constr 1); `registry` **ba
action** (`UpdateEntry` constr 0, `MigrateEntry` constr 1, `CloseEntry` constr 2 — `RegistryRedeemer` @
`platform.ak`). Mọi nhánh khác else-fail.

> **Nhánh di trú CỐ Ý KHÔNG áp `U-TERMINAL`** (mục "KHÔNG ép U-TERMINAL" của khối chú thích đầu tệp @ `registry.ak`; ràng buộc `entry_in.status !=
> Retired` chỉ nằm ở nhánh Update — U-TERMINAL @ `registry.ak`). Lý do: nếu áp cả hai nhánh thì mỗi lần xoay quyền
> đăng ký (đổi `registry_authority` ⇒ đổi script hash ⇒ phải di trú từng hồ sơ) sẽ làm **mọi hồ sơ
> `Retired` kẹt** ở validator cũ, không sang được bản mới cùng các hồ sơ khác. Di trú không phải cửa Retire trá hình: M-STATUS ép
> `status` KHÔNG đổi khi di trú.

---

## 3. `registry_beacon` (minting) — đăng ký platform (cửa 2)

`validator registry_beacon(registry_authority: ByteArray, registry_hash: ByteArray)` —
**hai** tham số (`registry_beacon.ak`). `registry_hash` là thứ v1 không có; nhờ nó cửa đúc ép được
địa chỉ đích ngay lúc sinh hồ sơ (R-OUT-1). Kiểm **mười bốn** ràng buộc, cộng BURN cấm (else fail —
`registry_beacon.ak`). Thứ tự dưới đây là thứ tự chạy thật trong mã:

```
R-SIG     authority ký:  list.has(tx.extra_signatories, registry_authority)
          ⇒ kiểm duyệt + đảm bảo platform_id DUY NHẤT (authority không ký trùng id). KHÔNG state trung
            tâm — duy nhất bằng kỷ luật ký. (CONTRACT §3.2.)

R-MINT-1  mint ĐÚNG 1 token policy này, qty +1:
            own_tokens = assets.tokens(tx.mint, policy_id)
            dict.size(own_tokens) == 1  ∧  [Pair(platform_id, qty)] = to_pairs  ∧  qty == 1
          ⇒ một đăng ký = một beacon NFT (name = platform_id). Không mint lô / không qty>1.

R-MINT-2  least-authority (vá lần 2 LỖ #F5):  list.length(assets.policies(tx.mint)) == 1
          ⇒ tx đăng ký CHỈ mint policy beacon NÀY, KHÔNG gánh mint policy NGOÀI cùng tx. Beacon không
            ngầm cho phép đồng-mint token lạ trong cùng tx đăng ký (đối xứng `custody_seed` S-MINT-2 của
            Treasury). (4 trục: bền vững — thu hẹp quyền tx; first-principles — minting policy chỉ chịu
            trách nhiệm token của nó.)
          > ⚠ Dòng này va vào R-GOVLIVE. Xem cảnh báo ở R-GOVLIVE dưới đây trước khi định nới nó.

R-OUT-1   ĐÚNG 1 output mang NFT đó (SELF-REF), ở ĐÚNG Script(registry_hash) + có datum
          (`register_ok` @ `registry_beacon.ak`):
            count_outputs_with_token(tx.outputs, policy_id, platform_id) == 1
            entry_out = output_with_token(...)              // output mang chính token vừa mint
            util.is_at_script(entry_out.address, registry_hash)   // ĐÚNG registry, không phải Script bất kỳ
            expect InlineDatum(od) = entry_out.datum
            expect entry: PlatformEntry = od
          ⇒ hồ sơ SINH RA đã nằm trong quyền tài phán của `registry` — chữ ký authority, định danh bất
            biến, bảo toàn NFT đều áp được ngay.
          > ⚠ ĐỔI SO VỚI v1, đây là chỗ đắt nhất của cả đợt. v1 chỉ ép `!is_vk` (Script BẤT KỲ), nên hồ
            sơ đặt ở một script lạ vẫn lọt — kiểm bằng thực thi 2026-08-04 — và khi đó `registry.ak`
            KHÔNG có quyền tài phán: U-ID/U-SIG/U-TERMINAL/U-NFT đều không áp
            (`registry_beacon.ak`). Ép được đích là hệ quả trực tiếp của việc đảo chiều tham số (§5).
          > Self-ref vẫn còn: output được CHỌN bằng "token tôi vừa mint". Đổi là chỗ nó bị ép thêm, không
            phải chỗ nó bị bỏ.

R-ADDR    ô hồ sơ ra ở địa chỉ ENTERPRISE của registry (v2.1):
            util.has_no_stake_part(entry_out.address)     // stake_credential == None (`util.ak ▸ has_no_stake_part`)
          ⇒ R-OUT-1 ép PAYMENT credential đúng `Script(registry_hash)`, và dừng ở đó. Một ô ở BIẾN THỂ
            STAKE của cùng hash qua được R-OUT-1 — hồ sơ hợp lệ, mang beacon NFT thật — nhưng
            bất kỳ ai đọc sổ bằng `utxosAt(<địa chỉ enterprise>)` KHÔNG thấy nó.
            Đây là cửa SINH của mọi hồ sơ, nên ghim ở đây là ghim điều kiện đầu: không hồ sơ nào ra đời
            ở chỗ đường đọc ấy không tới. [`Math-Spec.md`](./Math-Spec.md) §8 T16.
          ⚠ ĐÍNH CHÍNH (đo 2026-09-01) — bản trước của dòng này, và chú thích trong `util.ak`, ghi rằng
            đó là "đường mà `scripts/02_*`/`03_*` thật sự dùng". SAI:
              command grep -rn "utxosAt(" offchain/src scripts/*.ts tests/  → 3 dòng, CẢ BA là chú thích
              command grep -rn "utxosByOutRef" scripts/*.ts                → chỉ ở 03_register_platform.ts
            Kho này KHÔNG có call site `utxosAt` nào; `scriptAddress` @ `scripts/config.ts` chỉ DỰNG địa chỉ, không ĐỌC
            theo nó. Bên hưởng lợi thật của R-ADDR là bên tích hợp NGOÀI kho (SDK riêng, dịch vụ định
            tuyến phí, bảng theo dõi). Phân biệt quan trọng vì cái giá — bỏ quyền uỷ thác của mọi ô, ép
            đích di trú phải enterprise — là thật và vĩnh viễn: trả nó cho một bên hưởng lợi ngoài kho là
            một quyết định; trả cho một call site không tồn tại thì không phải.
          ⚠ VÀ R-ADDR KHÔNG ĐỦ để hai đường đọc luôn đồng ý (audit đối kháng 2026-09-01, có PoC chạy
            được). Ca rẻ nhất: ai cũng trả ~2 ADA tạo được một ô rác ở ĐÚNG địa chỉ enterprise với datum
            tự khai — lúc TẠO ô không validator nào chạy, nên không cổng nào chạm tới. Đường địa chỉ thấy
            nó, đường beacon NFT thì không. Bản vá này còn biến địa chỉ enterprise thành địa chỉ CHÍNH
            TẮC, tức đúng chỗ kẻ gieo rác nhắm tới. Thiệt hại hôm nay = 0 vì PK1 (sổ không giữ giá trị),
            nhưng đó là tính chất của ỨNG DỤNG, không phải của validator.
            ⇒ Kết luận cho bên đọc: đọc sổ bằng `utxosAt` là đường KHÔNG LÀNH. Đường lành duy nhất là
              đọc theo beacon NFT với policy TỰ TÍNH LẠI, không lấy từ datum — đúng cái `discoverPlatforms`
              đang làm.
          > Đánh đổi có chủ ý (`util.ak ▸ has_no_stake_part`): ghim enterprise là BỎ quyền uỷ thác phần ADA khoá trong
            ô hồ sơ. Giá nhỏ (mỗi ô chỉ min-ADA), đổi lại bỏ được một câu hỏi không ai trả lời — ai giữ
            stake credential của ô hồ sơ, và quyền uỷ thác ấy của ai.
          > Vì sao KHÔNG gộp vào `is_at_script` (`util.ak ▸ is_at_script`): phép ĐẾM phải theo payment hash, cố ý
            bỏ stake. Gộp stake vào phép tìm là mở lại lỗ double-satisfaction C1/C2/M1. Phép đếm giữ
            nguyên, ô ra bị ghim thêm bằng dòng này — hai ràng buộc cộng lại mới xác định địa chỉ duy nhất.

R-NAME    entry.platform_id == platform_id   // datum khai đúng tên NFT đã mint
          ⇒ platform_id trong datum == asset name → entry không thể nói dối định danh.

R-POLICY  entry.beacon_policy == policy_id
          ⇒ `beacon_policy` là LỜI TỰ KHAI trong datum, và `registry.ak` đọc thẳng lời khai đó
            (`let beacon_policy = entry_in.beacon_policy` trong `registry.spend` @ `registry.ak`). Không có dòng này thì bên spend bị dắt mũi bằng một policy tự chế.
            Ép khớp policy THẬT ngay tại cửa đúc là chỗ DUY NHẤT làm được việc ấy — sau khi ô hồ sơ ra
            đời thì không ai đối chiếu lại nữa.

R-VER     entry.spec_version == platform.spec_version_v2   // = 2 (`spec_version_v2` @ `platform.ak`, ép ở R-VER @ `registry_beacon.ak`)
          ⇒ đăng ký mới phải theo lược đồ hiện hành. Đường tăng phiên bản DUY NHẤT là `MigrateEntry`
            (M-VER); nhánh Update khoá cứng (U-VER).

R-WF      platform.entry_well_formed(entry)  — v2, nguồn `entry_well_formed` @ `platform.ak`:

          (a) phần CHUNG cho mọi hồ sơ:
                platform_id≠""  ∧  len(governance_ref)==28  ∧  len(beacon_policy)==28
                ∧ created_epoch≥0  ∧  status==Active

          (b) VÀ hồ sơ phải thuộc ĐÚNG MỘT trong hai HẠNG HÌNH DẠNG (or{...}):

              shape_custodial      — hồ sơ CÓ KHO (mã niêm yết `CU-1`):
                len(instance_id)>0 ∧ len(custody_hash)==28 ∧ len(seed_policy)==28
                ∧ accepted_assets≠[] ∧ 0≤cut_bps≤10000

              shape_non_custodial  — hồ sơ KHÔNG KHO (mã niêm yết `CU-N`):
                instance_id=="" ∧ custody_hash=="" ∧ seed_policy=="" ∧ accepted_assets==[] ∧ cut_bps==0

          ⇒ entry well-formed + **khởi tạo Active** (không register thẳng vào Paused/Retired).
          > `governance_ref` bắt buộc cho CẢ HAI hạng, kể cả hạng không kho (chú thích trên `pub fn entry_well_formed` và vế `governance_ref` của `pub fn mutable_fields_valid` @ `platform.ak`).
            Không phải để gác tiền — hồ sơ không kho chẳng có tiền để gác — mà để hồ sơ luôn có MỘT BÊN
            đồng thuận được. Hồ sơ thiếu nó là hồ sơ mà authority một mình Retire vĩnh viễn được.

R-GOVDIST entry.governance_ref ∉ {custody_hash, seed_policy, beacon_policy}
          — nguồn `platform.governance_ref_distinct`, gọi từ `platform.mutable_fields_valid`
          ⇒ áp CẢ BA cửa: R-WF (entry_well_formed gọi mutable_fields_valid), U-MUT, M-MUT.
          ⇒ `== custody_hash` là GIẢ MẠO ĐỒNG THUẬN: nhánh `Collect` của kho custody không đòi chữ
            ký, nên ai cũng ghép được một input ở Script(custody_hash), và `governance_consented`
            đọc nó thành "quản trị đã cho phép" ⇒ authority MỘT MÌNH Retire / đổi cut_bps / di trú.
            `== seed_policy` / `== beacon_policy` là TỰ KHOÁ: minting policy không có nhánh spend
            ⇒ đồng thuận hằng False ⇒ hồ sơ kẹt vĩnh viễn. Anh em của R-GOVSELF, khác giá trị bị cấm.
          Gương off-chain: `governanceRefDistinct` (`offchain/src/registrationBuilder.ts`).

R-CAP     len(entry.accepted_assets) ≤ platform.max_accepted_assets (= 32)
          — cùng đường ép với R-GOVDIST (`platform.mutable_fields_valid`) ⇒ cũng áp đủ ba cửa.
          ⇒ `accepted_assets` là kênh duy nhất bên đăng ký bơm dài tuỳ ý. Quá trần thì MỌI đường
            cần đồng thuận chết vì validator quản trị chạy cùng tx và chia chung ngân sách ExUnit —
            kể cả đường cứu là rút ngắn chính danh sách đó. Chú thích tại `max_accepted_assets`
            trong `platform.ak` giữ cả số đo MEM theo số phần tử (tại 32 ≈ 5,7% ngân sách tx) lẫn
            lý do chọn 32: trần thấp chỉ phiền, trần cao làm hồ sơ kẹt vĩnh viễn, nên chọn phía rẻ.
          Gương off-chain: `MAX_ACCEPTED_ASSETS` trong `mutableFieldsValid`.

R-GOVSELF entry.governance_ref != registry_hash
          ⇒ nếu hồ sơ khai cổng quản trị CHÍNH LÀ registry thì `governance_consented` (quét tx.inputs
            tìm input ở Script(governance_ref), mà ô hồ sơ LUÔN nằm ở đó) thành hằng True vĩnh viễn ⇒
            authority một mình Retire / đổi cut_bps / di trú được. Rào "hai bên" bị mở lại bằng đúng
            MỘT giá trị datum. Chặn ở cửa nộp vì hồ sơ đã lọt thì bên spend cũng chặn (S-GOVSELF),
            nhưng khi đó nó KẸT.

R-SIGNSELF entry.app_signer != Script(registry_hash)                     (`app_signer_not_script` @ `platform.ak`)
          ⇒ `app_signer` là khoá ký bên ngoài đòi (kind `Script` ⇒ tx có withdrawal từ hash đó).
            `registry` chỉ có `spend` + `else fail`, không nhánh withdraw ⇒ `Script(registry)` là
            khoá KHÔNG BAO GIỜ ký được: app chết mà cửa nộp vẫn nhận. Anh em: `app_signer_valid` cấm
            `Script(beacon_policy)` của chính hồ sơ (cùng lý do, phủ R-WF/U-MUT/M-MUT); mã này cấm
            script spend. `VerificationKey` trùng byte thì qua (không gian băm khác).
            Gương off-chain: `appSignerNotScript`, mã lỗi `REG-SIGNSELF`.

R-GOVLIVE util.governance_consented(tx, entry.governance_ref)
          ⇒ cổng quản trị phải CHẠY THẬT ngay trong chính tx đăng ký (chi tiêu một input ở
            Script(governance_ref), hoặc một withdrawal từ đó — `util.ak ▸ governance_consented`). Ép 28 byte ở R-WF
            chỉ là guard CÚ PHÁP: 28 byte đúng độ dài vẫn có thể là hash của script không tồn tại, hoặc
            của script không có nhánh nào chạy được (chú thích `script_hash_len` @ `platform.ak`). Kiểm bằng thực thi — PoC
            `newC1` PASS trước bản vá.
          > Vì sao ép ở ĐÂY: đăng ký là điểm DUY NHẤT trong vòng đời còn đòn bẩy. Sau khi lên sổ, MỌI
            đường sửa/gỡ/di trú đều đi qua chính `governance_ref` ⇒ một ref chết là hồ sơ chết mà không
            ai gỡ được (`registry_beacon.ak`).
          > ⚠ **XUNG ĐỘT ĐÃ BIẾT, CỐ Ý KHÔNG VÁ: R-GOVLIVE ⟂ R-MINT-2** (`registry_beacon.ak`).
            R-GOVLIVE bắt cổng quản trị chạy trong tx đăng ký; R-MINT-2 cấm tx đó gánh policy mint nào
            khác. Hệ quả: validator quản trị nào có nhánh đồng thuận CẦN mint/burn — mẫu rất phổ thông,
            ví dụ đốt NFT đề xuất khi thực thi quyết định — thì VĨNH VIỄN không đăng ký được. Kiểm bằng
            thực thi: PoC `poc_register_gov_needs_mint_blocked` FAIL đúng tại dòng R-MINT-2, KHÔNG phải
            tại R-GOVLIVE. Hai đường vòng hợp lệ, cả hai đều do phía cổng quản trị làm: (1) withdraw-0
            từ Script(governance_ref) — không đụng `tx.mint`; (2) một nhánh spend KHÔNG MINT của chính
            script quản trị. Nghĩa vụ chứng minh thuộc CHUẨN ĐĂNG KÝ, không phải thuộc mã.
          > ⚠ Giới hạn kế thừa: `governance_consented` chứng minh "script ĐÃ CHẠY", KHÔNG chứng minh
            "script phê duyệt ĐÚNG việc này", và không loại được script có nhánh permissionless
            (`util.ak ▸ governance_consented`). ⟹ an toàn của R-GOVLIVE/U-GOV/M-GOV = an toàn của validator quản trị
            mà chính platform khai.

R-VALUE   without_lovelace(entry_out.value) == from_asset(policy_id, platform_id, 1)
          ⇒ ô hồ sơ chỉ mang beacon NFT + ADA, KHÔNG token lạ. Hôm nay là chống rác sổ; ngày sổ có giữ
            giá trị thì đây là chống lách kế toán.

R-EPOCH   entry.created_epoch == util.current_time_bucket(tx)
          ⇒ mốc tạo phải là ô thời gian của CHÍNH tx đăng ký. Trước v2 chỉ ép `created_epoch >= 0`, nên
            khai 0 để ra vẻ platform lâu đời nhất hệ là ĐƯỢC — mà trường này lại bị khoá bất biến (U-ID)
            ⇒ lời khai sai thành sự thật vĩnh viễn của sổ.
          > ⚠ **TÊN TRƯỜNG NÓI SAI ĐƠN VỊ.** `created_epoch` KHÔNG phải epoch Cardano: giá trị là "ô 5
            ngày kể từ mốc Unix" (`posix_ms / 432_000_000` — `util.ak ▸ ms_per_time_bucket`). Tại mốc Shelley
            hàm trả **3694**; biên ô lật sớm hơn biên epoch thật ~**251.091 s ≈ 2,9 ngày**; trên Preview
            (epoch 1 ngày) sai số là **5×**. Giữ tên vì đổi tên = đổi lược đồ (chú thích trường `created_epoch` trong `PlatformEntry` @ `platform.ak`).
            Bảo đảm mà R-EPOCH cần — "không khai được mình già hơn thực tế" — chỉ đòi một thang đơn điệu,
            không đòi thang trùng biên epoch.
          > ⚠ "Registry và Treasury cùng quy ước thời gian" — **CHƯA KIỂM**, đừng viết như đã kiểm. Bên
            Treasury `ms_per_epoch` là THAM SỐ validator, không phải hằng; 432_000_000 chỉ xuất hiện
            trong test (`util.ak ▸ ms_per_time_bucket`). Mệnh đề đó chỉ đúng NẾU bên triển khai truyền đúng số ấy.

R-BIND    entry trỏ kho THẬT — CHỈ ÁP CHO HẠNG CÓ KHO:
            or { !platform.shape_custodial(entry), custody_bound(tx, entry) }
          với `custody_bound`: có một reference input mang ĐÚNG 1 NFT
            (entry.seed_policy, entry.instance_id) ở đúng Script(entry.custody_hash).
          ⇒ hồ sơ CÓ KHO phải reference một custody UTxO thật ⇒ ép được thứ tự onboard hai bước
            (seed → register): không có kho trên chuỗi thì không đăng ký được.
          > **Bỏ R-BIND cho hạng KHÔNG KHO không hạ an toàn** (`registry_beacon.ak`): ba giá trị
            đó rỗng, không có gì để đối chiếu, và R-WF đã ép rỗng ĐỦ CẢ NĂM trường ⇒ không có hồ sơ nửa
            vời nào lách được bằng cách khai "không kho".
          > ⚠ **ĐỌC ĐÚNG SỨC MẠNH.** Cả ba giá trị đều lấy từ CHÍNH datum người đăng ký khai, nên đây
            KHÔNG phải phép xác thực "kho là Treasury thật" — nó chỉ kiểm entry TỰ NHẤT QUÁN. Kiểm bằng
            thực thi 2026-08-04: một kho tự dựng hoàn toàn (policy riêng + script riêng) vẫn qua R-BIND
            (`registry_beacon.ak`). Cổng thật lúc đăng ký là chữ ký authority. Bên định tuyến phí
            BẮT BUỘC tự đối soát kho, không được tin R-BIND là đủ. Off-chain gương ở
            `registrationBuilder.verifyCustodyBinding` + `registryQuery.verifyEntryAgainstCustody` (§6).

```

**Nhánh `BurnBeacon`** (đi cùng `CloseEntry`, §4.3):

```
R-BURN    tx.mint của policy này là ĐÚNG 1 token, lượng ĐÚNG −1
            ∧ không ô ra nào còn mang token đó
          ⇒ nhánh này không đúc được gì; đúc phải đi đường RegisterPlatform.
          > Không ép "ai được đốt" ở đây, có chủ ý. R-OUT-1 đặt beacon vào ô hồ sơ, U-NFT/M-NFT giữ nó trong ô hồ
            sơ, nên muốn đốt phải TIÊU ô đó, và `registry.spend` mới là chỗ phán quyết: Update/Migrate cấm
            mint/burn, chỉ CloseEntry cho. Ép "ô bị tiêu nằm ở registry_hash" tại đây thì hồ sơ đã DI TRÚ
            sang registry mới (beacon vẫn thuộc policy này) không bao giờ đóng được.
          > ⚠ Nghĩa vụ kéo theo: registry đời sau phải tự gác việc đốt như bản này.
```

**Vì sao R-WF đòi `status==Active` lúc register:** đăng ký = "platform vừa ra đời, đang hoạt động". Cho
register thẳng vào `Retired`/`Paused` = một entry chết-từ-lúc-sinh (rác). Vòng đời tiến từ Active (CONTRACT
§4) — Pause/Retire là bước **sau** qua `UpdateEntry`.

---

## 4. `registry` (spend) — cập nhật, di trú và đóng hồ sơ

`validator registry(registry_authority: ByteArray)` — **MỘT** tham số (`validator registry` @ `registry.ak`). v2 bỏ tham số
`beacon_policy`; nay nó đọc từ `entry_in.beacon_policy` (`let beacon_policy = entry_in.beacon_policy` trong `registry.spend` @ `registry.ak`). Nhờ vậy hash của validator
này tính được TRƯỚC và cửa đúc mới ép được địa chỉ đích (§5).

Ba action: `UpdateEntry` (constr 0), `MigrateEntry` (constr 1), `CloseEntry` (constr 2) — `RegistryRedeemer` @ `platform.ak`.

### 4.0 Ràng buộc CHUNG cho cả ba nhánh

```
S-GOVSELF entry_in.governance_ref != own_hash                            (S-GOVSELF @ `registry.ak`)
          ⇒ ô hồ sơ đang chi tiêu LUÔN nằm ở Script(own_hash), mà `governance_consented` quét MỌI
            tx.inputs tìm input ở Script(governance_ref) (`util.ak ▸ governance_consented`). Nên một hồ sơ khai
            `governance_ref = hash của chính registry` biến `governance_consented` thành hằng True
            VĨNH VIỄN ⇒ authority một mình Retire / đổi cut_bps / di trú được. Rào "hai bên" bị mở lại
            bằng đúng MỘT giá trị datum. Cửa đúc chặn cùng lỗ ở R-GOVSELF.
```

### 4.1 `UpdateEntry` — 16 mã (nhánh `UpdateEntry` của `registry.spend` @ `registry.ak`)

```
U-MINT-0  assets.is_zero(tx.mint)
          ⇒ update KHÔNG đụng beacon supply (không mint, không burn).

U-SINGLE  ĐÚNG 1 ô hồ sơ vào + 1 ô ra, đếm theo SCRIPT HASH:
            count_inputs_at_script(tx.inputs, own_hash) == 1
            count_outputs_at_script(tx.outputs, own_hash) == 1
          ⇒ chống double-satisfaction gộp N hồ sơ vào một tx.

U-ADDR    ô hồ sơ ra ở địa chỉ ENTERPRISE của chính registry (v2.1):
            util.has_no_stake_part(reg_out.address)
          ⇒ U-SINGLE ngay trên đếm theo PAYMENT hash (cố ý — xem khối dưới), nên nó MỘT MÌNH cho phép
            dời hồ sơ sang biến thể stake cùng payment hash. Hai dòng cộng lại ghim địa chỉ ô ra về DUY
            NHẤT. Không được đóng bằng cách cho U-SINGLE so full-address: làm thế là mở lại C1/C2.

U-TERMINAL entry_in.status != Retired
          ⇒ Retired là trạng thái CUỐI của ĐƯỜNG UPDATE. Vòng đời một chiều: Active⇄Paused→Retired.
            ⚠ Không phải "hồ sơ Retired thì bất động": nó vẫn DI TRÚ được — nhánh Migrate cố ý không
            áp mã này. Xem §4.2.

U-ID      platform.identity_preserved(entry_in, entry_out)
            platform_id ∧ instance_id ∧ custody_hash ∧ seed_policy ∧ beacon_policy ∧ created_epoch
            BẢO TOÀN — SÁU trường (`identity_preserved` @ `platform.ak`)
          ⇒ update KHÔNG đổi định danh — đổi = platform khác, phải đăng ký mới.

U-VER     entry_out.spec_version == entry_in.spec_version
          ⇒ đổi phiên bản lược đồ phải đi đường MigrateEntry (M-VER). `spec_version` KHÔNG nằm trong
            nhóm identity vì nó bất biến ở đây nhưng TĂNG ở kia (chú thích `identity_preserved` @ `platform.ak`).

U-MUT     platform.mutable_fields_valid(entry_out)
            len(governance_ref) == 28  ∧  entry_out thuộc ĐÚNG MỘT hạng hình dạng
            (`mutable_fields_valid` @ `platform.ak`)
          ⇒ ép ĐÚNG 28 byte, không chỉ "khác rỗng": một giá trị rác trỏ tới script không tồn tại làm
            `governance_consented` thành hằng False vĩnh viễn ⇒ hồ sơ không Retire được, không di trú
            được, không đổi được năm trường quản trị (`governed_fields_changed` @ `platform.ak`).
          > ⚠ Hàm này KHÔNG đủ để chặn hồ sơ tự khoá — `own_hash` dài đúng 28 byte nên qua được nó
            (chú thích "HÀM NÀY KHÔNG ĐỦ" của `mutable_fields_valid` @ `platform.ak`). Việc chặn là của U-GOVSELF-OUT ngay dưới.

U-GOVSELF-OUT entry_out.governance_ref != own_hash
          ⇒ NỬA CÒN LẠI của S-GOVSELF. Đợt trước chỉ chặn ở datum VÀO và ở cửa nộp; datum RA chỉ bị
            U-MUT ép ĐỘ DÀI 28 — mà `own_hash` dài đúng 28. Kiểm bằng thực thi (PoC `poc_new_a1` PASS
            trước bản vá): authority ký + platform đồng thuận MỘT LẦN là ghi được
            `entry_out.governance_ref = own_hash`; tx đó ĐƯỢC NHẬN, và từ giây đó ô hồ sơ KHÔNG spend
            được bằng bất kỳ đường nào — Update, Migrate và Close đều chết ở S-GOVSELF ⇒
            beacon NFT + min-ADA khoá vĩnh viễn (mục U-GOVSELF-OUT của khối chú thích đầu tệp @ `registry.ak`).

U-SIGNSELF-OUT entry_out.app_signer != Script(own_hash)                (`app_signer_not_script` @ `platform.ak`)
          ⇒ cùng lý do R-SIGNSELF, ở datum RA của UpdateEntry: không cho đổi `app_signer` sang chính
            registry đang chạy. Off-chain: `UPD-SIGNSELF-OUT`.

U-SHAPE   shape_custodial(entry_in) == shape_custodial(entry_out)
          ⇒ không đổi hạng có-kho ↔ không-kho. Chuyển hạng = đổi bản chất dịch vụ ⇒ phải đăng ký mới.

U-NFT     beacon NFT bảo toàn ở vào & ra:
            has_one_nft(reg_in.value,  beacon_policy, entry_in.platform_id)
            has_one_nft(reg_out.value, beacon_policy, entry_out.platform_id)
          với `beacon_policy = entry_in.beacon_policy` — lấy từ datum, không phải tham số.
          ⇒ chỉ hồ sơ "thật" (mang beacon NFT) mới chi tiêu được; NFT không rời ô hồ sơ.

U-VALUE   util.value_not_drained(reg_in.value, reg_out.value)
            without_lovelace(out) == without_lovelace(in)  ∧  lovelace(out) ≥ lovelace(in)
          ⇒ không rút bớt khỏi ô hồ sơ. Hôm nay sổ chưa giữ giá trị nên đây là ràng buộc dự phòng; bản
            nào đặt tiền cọc vào ô hồ sơ thì thiếu nó là lỗ rút tiền ngay (`util.ak ▸ value_not_drained`).
          > ⚠ GIỚI HẠN CỐ Ý GIỮ (`util.ak ▸ value_not_drained`): chỉ cho lovelace TĂNG ⇒ ADA ai đó gửi nhầm vào ô
            hồ sơ là KẸT VĨNH VIỄN. Mở đường rút là mở đúng cái lỗ tệ hơn. Ai định "sửa" chỗ này phải
            trả lời được: ai ký lệnh rút, và phân biệt "gửi nhầm" với "tiền cọc" bằng gì.

U-REVIVE  pure_revive = entry_in.status == Paused
            ∧ entry_out == PlatformEntry { ..entry_in, status: Active }        (hàm `spend`)
          ⇒ MỌI trường trừ `status` giữ nguyên, ép bằng MỘT phép so trên cả bản ghi. Bản
            trước liệt kê bốn trường bằng tay và bỏ sót `substrate_flags` khi lược đồ lên
            12 trường (số LỊCH SỬ); xem `Math-Spec.md` §D8-b.
          ⇒ đây là VỊ TỪ, dùng làm ngoại lệ của U-SIG ngay dưới, không phải một phép kiểm độc lập.
          > Vì sao tách chiều (đặc tả gốc gộp một dòng `Active ↔ Paused` — đó là LỖI ĐẶC TẢ,
            mục U-REVIVE của khối chú thích đầu tệp @ `registry.ak`): nếu cả hai chiều đều chỉ cần authority thì authority đặt Paused rồi
            KHÔNG BAO GIỜ ký lại — platform không có cách tự đảo ngược. Hiệu ứng thật = gỡ vĩnh viễn,
            mà KHÔNG đi qua rào "hai bên" mà chính luật này dựng ra. Nguồn cao hơn:
            `Launch/Whitepaper-MagicLamp-Ecosystem-(Vi).md:201` §8 bước 7 — "kết nạp DỄ, gỡ KHÓ".
            Chiều `Active → Paused` GIỮ NGUYÊN chỉ-authority: cần van dừng nhanh.
          > "Mọi trường khác y hệt" ép CHẶT từng trường khả biến, không chỉ identity. Lỏng một trường
            là platform tự mở lại KÈM đổi cut_bps — đi vòng qua đúng U-GOV.

U-SIG     authority ký, TRỪ ca hồi sinh thuần tuý:
            list.has(tx.extra_signatories, registry_authority)
            ∨ (pure_revive ∧ governance_consented(tx, entry_in.governance_ref))
          ⇒ ngoại lệ DUY NHẤT của chữ ký authority trong cả validator.
          > ⛔ **Ngoại lệ này có giá, ghi ra để đợt sau không quên** (khối "ĐÍNH CHÍNH 2026-08-15" đầu tệp @ `platform.ak`): trong một ô
            TỰ DỰNG ở địa chỉ registry, kẻ dựng khai CẢ BA lời — `beacon_policy` (policy hắn tự đúc),
            `governance_ref` (script hắn kiểm soát), `status: Paused`. Rồi chi tiêu `Paused → Active`
            với `extra_signatories: []` ⇒ PASS. Audit đối kháng đã dựng PoC. Ba lời tự khai khép kín
            vòng xác thực; S-GOVSELF không chặn vì nó chỉ cấm `governance_ref == own_hash`.
            **Thiệt hại hôm nay = 0 vì tính chất ỨNG DỤNG** (sổ không giữ giá trị — PK1; hồ sơ bịa vô
            hình khi quét theo policy), **KHÔNG phải vì validator chặn.** Bản nào đặt tiền cọc hay bất
            kỳ giá trị nào vào ô hồ sơ phải cân lại chỗ này TRƯỚC.

U-GOV     việc KHÔNG ĐẢO NGƯỢC ĐƯỢC đòi đồng thuận quản trị:
            needs_consent = (entry_out.status == Retired)
                          ∨ governed_fields_changed(entry_in, entry_out)
            !needs_consent  ∨  governance_consented(tx, entry_in.governance_ref)
          với `governed_fields_changed` khoá ĐÚNG NĂM trường — `governance_ref`, `accepted_assets`,
            `cut_bps`, `substrate_flags`, `app_signer` (`governed_fields_changed` @ `platform.ak`).
          ⇒ dùng `governance_ref` CŨ: bên đương nhiệm phải đồng ý cả khi bị thay.

U-GOV2    ĐỔI governance_ref = BÀN GIAO HAI CHIỀU:
            entry_out.governance_ref == entry_in.governance_ref
            ∨ governance_consented(tx, entry_out.governance_ref)
          ⇒ U-GOV đã đòi ref CŨ; dòng này đòi thêm ref MỚI phải CHẠY ĐƯỢC ngay trong tx bàn giao.
            Thiếu nó, "đồng thuận quản trị" của mọi việc SAU đó treo vào một hash chưa ai chứng minh là
            script sống — ép 28 byte là guard cú pháp, không phải bằng chứng tồn tại (PoC `newC4` PASS
            trước bản vá). Không đổi ref thì không phát sinh nghĩa vụ nào thêm.
```

**Cổng quản trị KHÔNG phủ hết phần khả biến** — U-GOV khoá năm trường, còn `Active → Paused` chỉ cần một
chữ ký authority. Bảng đếm đầy đủ ở §2 ("hai cấp quyền khác nhau"); đây là chỗ nó được ép.

> **`status` KHÔNG nằm trong `mutable_fields_valid`** — vì mọi giá trị `PlatformStatus` đều hợp lệ về
> mặt **cấu trúc** (`mutable_fields_valid` @ `platform.ak` không nhắc tới nó). Ràng buộc **vòng đời** ép riêng qua
> U-TERMINAL + U-GOV + U-REVIVE.

**U-SINGLE đếm theo PAYMENT SCRIPT HASH** (`util.ak ▸ count_inputs_at_script`) — KHÔNG full-address: chống
double-satisfaction N× hồ sơ khác stake-cred (đúng lỗ C1/C2 mà Distribution sửa, generators còn hở —
`Treasury/FEAT.md §2.2`).

> ⚠ **Hệ quả đã đo của phép đếm ấy, cố ý không vá** (mục U-SINGLE của khối chú thích đầu tệp @ `registry.ak`): ô hồ sơ RA vẫn có thể mang
> stake credential KHÁC ô cũ — U-ADDR ép nó là `None`, nên ca còn lại là "ai đẩy được một tx hợp lệ thì
> gắn được stake credential của mình" chỉ đúng với bản TRƯỚC U-ADDR (PoC `newD` PASS khi đó). Sau v2.1,
> U-ADDR ghim ô ra về enterprise ⇒ đường này đóng. Ghi lại vì mã còn giữ nguyên chú thích cũ.

### 4.2 `MigrateEntry` — 15 mã (nhánh `MigrateEntry` của `registry.spend` @ `registry.ak`)

Di trú đưa hồ sơ sang một validator `registry` KHÁC. Có nhánh này vì đổi tham số validator thì đổi
script hash, tức đổi địa chỉ — không hồi tố được (khối chú thích "GIẢ ĐỊNH LOAD-BEARING" đầu tệp @ `registry.ak`).

```
M-MINT-0  assets.is_zero(tx.mint)
M-SIG     list.has(tx.extra_signatories, registry_authority)
          ⇒ KHÔNG có ngoại lệ kiểu U-REVIVE ở nhánh này.
M-GOV     governance_consented(tx, entry_in.governance_ref)
          ⇒ luôn đòi, không điều kiện: di trú đưa hồ sơ ra khỏi quyền tài phán của validator này, nên
            platform phải đồng ý.

M-DEST    len(new_registry_hash) == 28  ∧  new_registry_hash != own_hash
            platform.migrate_destination_distinct(entry_in, new_registry_hash):
              new_registry_hash ∉ {beacon_policy, custody_hash, seed_policy, governance_ref} của hồ sơ VÀO
              ∧ entry_in.app_signer != Script(new_registry_hash)
            count_inputs_at_script(tx.inputs, own_hash) == 1
            count_outputs_at_script(tx.outputs, new_registry_hash) == 1
          ⇒ ràng buộc 28 byte loại rác ĐỘ DÀI SAI (`#"00"`, `#""`): `is_at_script` chỉ so bytes, nên
            thiếu nó thì beacon NFT + min-ADA bay tới một địa chỉ không thể là script.
          > ⚠ **ĐỌC ĐÚNG SỨC MẠNH:** đây không phải bằng chứng "đích là một registry chạy được". Năm hash
            trên là các chỗ dễ chép nhầm nhất và bị chặn (bài `migrate_dest_beacon_policy_rejected`,
            `migrate_dest_custody_hash_rejected`, `migrate_dest_seed_policy_rejected`,
            `migrate_dest_old_governance_ref_rejected`, `migrate_dest_old_app_signer_script_rejected`). Một hash 28 byte
            KHÁC mà script không có handler `spend` thì vẫn được nhận, và hồ sơ ở đó không bao giờ tiêu
            được nữa. Validator không tự đối chiếu hash đích với blueprint được (nó không biết
            mã của script đích). Việc đó thuộc QUY TRÌNH DUYỆT DI TRÚ: người duyệt phải so
            `new_registry_hash` với hash trong `plutus.json` của bản registry mới TRƯỚC khi ký. Không
            có lớp mã nào thay được bước đó (mục M-DEST của khối chú thích đầu tệp @ `registry.ak`).

M-ADDR    util.has_no_stake_part(reg_out.address)   (v2.1)
          ⇒ cùng lỗ với U-ADDR, và ĐẮT HƠN ở đây: hồ sơ vừa rời quyền tài phán này, nên nếu nó hạ cánh
            ở biến thể stake của registry MỚI thì bên tiếp nhận quét địa chỉ enterprise sẽ thấy MỘT SỔ
            TRỐNG, và không đường nào ở đây gọi nó về được nữa (M-ADDR @ `registry.ak`).

M-FORWARD entry_out = platform.entry_from_migrated(datum đích)
          ⇒ đọc `entry_field_count` (13) trường ĐẦU theo vị trí, bỏ qua trường nối ở ĐUÔI; thiếu trường,
            chèn ở đầu, hay sai constructor tag thì từ chối. Ép kiểu thẳng `PlatformEntry` ở đây thì
            Aiken kiểm khớp đúng số trường, và registry đang chạy sẽ từ chối mọi lược đồ sau có thêm
            trường — trong khi di trú là đường nâng lược đồ duy nhất.
          > Trường thêm KHÔNG được kiểm ở đây: nghĩa của nó thuộc registry đích. Datum mang nhiều trường
            hơn lược đồ của registry đích thì hồ sơ kẹt ở đích, nên người duyệt phải so cả số trường
            lẫn `new_registry_hash` trước khi ký.

M-ID      platform.identity_preserved(entry_in, entry_out)  — SÁU trường
M-STATUS  entry_out.status == entry_in.status
          ⇒ chống Retire trá hình: di trú KHÔNG phải cửa gỡ niêm yết.
M-VER     new_spec_version > entry_in.spec_version
            ∧ entry_out.spec_version == new_spec_version
          ⇒ chỉ TIẾN, và datum ra phải khai đúng phiên bản đã tuyên trong redeemer.
M-MUT     platform.mutable_fields_valid(entry_out)
          ⇒ thiếu dòng này, nhánh CỨU tự ghi ra hồ sơ khoá chết (gov rỗng / cut_bps ngoài dải) ở
            registry mới — nhánh cứu tự tạo lại đúng cái nó sinh ra để cứu (mục M-MUT của khối chú thích đầu tệp @ `registry.ak`).

M-GOVSELF-OUT entry_out.governance_ref != new_registry_hash
            ∧ entry_out.governance_ref != own_hash
          ⇒ hai biến thể của cùng lỗ U-GOVSELF-OUT, cả hai đều có PoC PASS trước bản vá:
            · `== new_registry_hash` (PoC `poc_new_b`) ⇒ hồ sơ BRICK NGAY khi tới registry mới, vì
              validator mới mang cùng ràng buộc S-GOVSELF trên datum VÀO;
            · `== own_hash` (PoC `poc_new_b2`) ⇒ không brick, nhưng cổng đồng thuận về sau chỉ còn
              nghĩa "có ai đó tiêu một ô hồ sơ bất kỳ ở registry CŨ" — thủ tục rỗng.

M-SIGNSELF-OUT entry_out.app_signer != Script(new_registry_hash)
            ∧ entry_out.app_signer != Script(own_hash)                  (`app_signer_not_script` @ `platform.ak`)
          ⇒ di trú chặn cả hash registry mới lẫn cũ, như M-GOVSELF-OUT. Off-chain: `MIG-SIGNSELF-OUT`.

M-GOV2    entry_out.governance_ref == entry_in.governance_ref
            ∨ governance_consented(tx, entry_out.governance_ref)
          ⇒ cùng luật U-GOV2. Thiếu nó, Migrate là CỬA SAU đi vòng qua U-GOV2: M-GOV chỉ đòi ref CŨ,
            M-ID không gồm `governance_ref`, M-MUT chỉ ép ĐỘ DÀI 28. Ca `migrate_gov_ref_change_ok`
            PASS trước bản vá chính là lỗ đó (mục M-GOV2 của khối chú thích đầu tệp @ `registry.ak`).

M-SHAPE   shape_custodial(entry_in) == shape_custodial(entry_out)
M-NFT     beacon NFT có ở cả vào lẫn ra
M-VALUE   util.value_not_drained(reg_in.value, reg_out.value)

KHÔNG ép U-TERMINAL ở nhánh này — CỐ Ý.
```

> **Vì sao nhánh di trú cố ý KHÔNG áp U-TERMINAL** (mục "KHÔNG ép U-TERMINAL" của khối chú thích đầu tệp @ `registry.ak`): nếu áp cả hai nhánh thì mỗi
> lần xoay quyền đăng ký (đổi `registry_authority` ⇒ đổi script hash ⇒ phải di trú từng hồ sơ) sẽ làm
> **mọi hồ sơ `Retired` kẹt** ở validator cũ, không sang được bản mới. Di trú không phải cửa Retire trá
> hình: M-STATUS ép `status` KHÔNG đổi.

> ⚠ **GIẢ ĐỊNH LOAD-BEARING — MẤT KHOÁ AUTHORITY ⇒ TOÀN SỔ ĐÔNG CỨNG** (khối chú thích "GIẢ ĐỊNH LOAD-BEARING" đầu tệp @ `registry.ak`). U-SIG và
> M-SIG đều đòi ĐÚNG `registry_authority` được nướng vào tham số, kể cả nhánh cứu MigrateEntry (M-SIG đòi
> authority CŨ). Mất khoá là không hồ sơ nào cập nhật hay di trú được nữa; riêng hồ sơ đã `Retired` vẫn đóng
> được vì CloseEntry không đòi authority. Đường đóng đúng là chuyển
> `registry_authority` sang một script nhiều chữ ký / DAO, KHÔNG phải thêm luật ở validator. Chốt v2:
> KHÔNG vá bằng mã.

> ⚠ **GIẢ ĐỊNH LOAD-BEARING — v1 "hai bên" THỰC CHẤT LÀ MỘT BÊN** (`util.ak ▸ governance_consented`).
> `Specs/CONTRACT.md` ▸ "committee bootstrap" đặt `registry_authority` và `governance_ref` là CÙNG một committee
> bootstrap. Rào hai bên (U-GOV/M-GOV) chỉ có nghĩa thật khi platform vận hành `governance_ref` riêng.
> Đây là cấu hình triển khai, không vá được bằng mã.

### 4.3 `CloseEntry` — 6 mã (nhánh `CloseEntry` của `registry.spend` @ `registry.ak`)

Đóng một hồ sơ đã `Retired`: tiêu ô hồ sơ, đốt beacon, trả lovelace về cổng quản trị của platform. Không có
nhánh này thì khoảng 2 ADA của mỗi hồ sơ nằm lại vĩnh viễn.

```
C-RETIRED entry_in.status == Retired
          ⇒ Active/Paused phải qua Retire trước, tức đã có chữ ký authority VÀ đồng thuận quản trị.
C-GOV     util.governance_consented(tx, entry_in.governance_ref)
          ⇒ KHÔNG đòi authority: authority đã ký lúc Retire. Đòi thêm lần nữa thì mất khoá authority là
            ADA kẹt, đúng thứ nhánh này sinh ra để gỡ.
C-SINGLE  count_inputs_at_script(tx.inputs, own_hash) == 1
            ∧ count_outputs_at_script(tx.outputs, own_hash) == 0
          ⇒ mỗi giao dịch đóng một hồ sơ. Hai hồ sơ cùng cổng không dùng chung một khoản trả.
C-NFT     has_one_nft(reg_in.value, entry_in.beacon_policy, entry_in.platform_id)
C-BURN    tx.mint == { (entry_in.beacon_policy, entry_in.platform_id) ↦ −1 }
            ∧ count_outputs_with_token(tx.outputs, entry_in.beacon_policy, entry_in.platform_id) == 0
          ⇒ đốt đúng beacon của ô này, không mint/burn gì khác, và không bản trùng tên nào thoát ra ô
            khác. Vế hai chặn `platform_id` bị đúc trùng ở hai đời registry đóng chung một khoản trả:
            C-SINGLE chỉ đếm ô ở own_hash nên không thấy ô kia.
C-RETURN  lovelace(outputs @ Script(governance_ref)) − lovelace(inputs @ Script(governance_ref))
            ≥ lovelace(reg_in)
          ⇒ tính RÒNG: cổng thường tiêu và tái tạo ô của chính nó trong cùng giao dịch, nên đếm "có một ô
            ra đủ lớn" thì ô tái tạo ấy thoả thay. Phí do ví trả, không trừ vào khoản này.
```

**Năm điều validator không kiểm, người gọi phải biết:**

1. **Cổng có tiêu được ADA không.** Từ một script hash không suy ra được script đó có nhánh `spend`. Cổng
   chỉ có nhánh withdraw thì ADA trả về đó nằm chết. `planCloseEntry` đòi `governanceSpendable: true` khi
   đồng thuận bằng withdrawal (lỗi `CLS-SPENDABLE`); đồng thuận bằng spend thì tự chứng minh.
2. **Datum của ô trả.** Cổng đòi datum mà ô trả không có thì cũng không tiêu được. Bên dựng giao dịch chịu.
3. **Hai validator cùng đòi trả về một cổng trong một giao dịch.** C-SINGLE và C-BURN chặn hai
   hồ sơ Registry, kể cả ở hai đời; chúng không thấy một validator khác cũng đếm ô ra ở cổng đó.
   Mức thiệt tối đa cỡ lovelace của ô.
4. **Cổng cần mint/burn để đồng thuận.** C-BURN từ chối, giống R-MINT-2 đã từ chối lúc đăng ký.
5. **Phần stake của ô trả.** C-RETURN đếm theo payment credential, nên ô trả gắn stake credential lạ vẫn
   được tính. ADA vẫn do cổng giữ, phần thưởng stake thì không. `planCloseEntry` trả về script hash của
   cổng; bên dựng giao dịch dùng địa chỉ không có phần stake.

**Tên đã đóng đúc lại được.** Đóng xong không còn token nào mang tên ấy, và validator không nhớ. Authority
ký là đúc lại được, nên khâu duyệt phải tra lịch sử mint của `(beacon_policy, platform_id)` trước khi ký
([`../REGISTRATION-STANDARD.md`](../REGISTRATION-STANDARD.md) §5).

> ⛔ **F7 (vá lần 2 — reconcile): `registry` KHÔNG gác custody on-chain.** `registry.ak` (UpdateEntry) chỉ
> ép U-* về ENTRY (status/identity/mutable/NFT/authority) — **KHÔNG đọc custody UTxO**, và **custody
> validator (`custody.ak`) KHÔNG đọc registry** (không reference input registry ở nhánh Collect/Release).
> Hai validator **độc lập hoàn toàn về dòng tiền**. Hệ quả: `entry.status` (kể cả `Retired`) là **NHÃN
> DISCOVERY**, KHÔNG phải van chặn — đặt Retired KHÔNG dừng được Collect/Release ở custody (kho vẫn thu/
> chi qua `governance_ref` riêng). Người tin "Retired = quỹ đóng" HIỂU NHẦM (CONTRACT PK10). **v1.x nếu
> muốn Pause THẬT:** custody param thêm `registry_beacon_policy` + đọc entry qua reference input + nhánh
> Collect/Release ép `entry.status == Active`. Đánh đổi: +1 reference input/tx custody + ràng buộc vòng đời
> custody↔registry. v1 KHÔNG làm — tách tầng PK1 (registry = con trỏ; custody = kho).

---

## 5. Phá vòng beacon↔registry — chiều v2 (đảo so với v1)

**Vòng (nếu naïve):** `registry_beacon` muốn ép ô hồ sơ đáp đúng ở registry → cần param `registry_hash`;
`registry` muốn ép beacon NFT → cần param `beacon_policy = hash(registry_beacon(...))`. Hai bên cần hash
của nhau trước khi biên dịch → vòng, không deploy được. Phải cắt một chiều. **v1 và v2 cắt hai chiều
khác nhau**, và chỗ đó quyết định lỗ R-OUT-1 ở §3.

| | v1 | v2 (mã trên đĩa) |
|---|---|---|
| Bên bị cắt tham số | `registry_beacon` bỏ `registry_hash` | `registry` bỏ `beacon_policy` (khối "THAM SỐ (v2)" đầu tệp @ `registry.ak`) |
| Bên đó lấy thông tin ở đâu | self-ref NFT: chọn ô ra bằng "token tôi vừa mint" | đọc từ datum: `entry_in.beacon_policy` (`let beacon_policy = entry_in.beacon_policy` trong `registry.spend` @ `registry.ak`) |
| Biên dịch trước | `registry_beacon(authority)` | `registry(authority)` (`validator registry` @ `registry.ak`) |
| Biên dịch sau | `registry(authority, beacon_policy)` | `registry_beacon(authority, registry_hash)` (`registry_beacon.ak`) |
| Cửa đúc ép được đích không | **KHÔNG** — chỉ ép `!is_vk` (Script bất kỳ) | **CÓ** — `is_at_script(entry_out.address, registry_hash)` (`registry_beacon.ak`) |

**Vì sao đảo.** Chiều v1 để hở đúng một thứ: hồ sơ đặt ở một script LẠ vẫn qua cửa đúc, và khi đó
`registry.ak` không có quyền tài phán — U-ID/U-SIG/U-TERMINAL/U-NFT đều không áp. Kiểm bằng thực thi
2026-08-04 (`registry_beacon.ak`). Đảo chiều là cách DUY NHẤT ép được đích ngay tại cửa sinh: bên
đúc phải biết hash đích, nên bên kia phải là bên bị cắt tham số.

Self-ref NFT KHÔNG bị bỏ — `output_with_token` vẫn là cách CHỌN ô ra (trong `register_ok` của
`registry_beacon.ak`, định nghĩa ở `util.ak`). v2 chỉ ép thêm một dòng lên ô đã chọn. Gương mẫu `custody_seed` Treasury
(`Treasury/EXEC.md §16`) vì thế vẫn đứng.

**Cái giá phải trả, ghi rõ không giấu.** `beacon_policy` nay là **lời tự khai trong datum**, và
`registry.ak` đọc thẳng lời khai đó. Ở đường ĐĂNG KÝ thật thì R-POLICY ép nó khớp policy id thật
(`registry_beacon.ak`), nên hồ sơ hợp lệ không nói dối được. Nhưng một UTxO **TỰ DỰNG** đặt thẳng ở
địa chỉ `registry` với `beacon_policy` khai bậy vẫn tồn tại được — không validator nào chạy lúc TẠO một
UTxO (khối "RỦI RO CÒN LẠI" đầu tệp @ `platform.ak`).

> ⛔ **ĐÍNH CHÍNH 2026-08-15 — đừng kế thừa câu "nó trơ".** Bản trước của mục này viết rằng ô tự dựng
> muốn chi tiêu vẫn phải có chữ ký authority. Câu đó **SAI**, và audit đối kháng (lĩnh vực cardano) đã
> dựng PoC PASS (khối "ĐÍNH CHÍNH 2026-08-15" đầu tệp @ `platform.ak`, khối "ĐÍNH CHÍNH 2026-08-15" đầu tệp @ `registry.ak`). Đường đi: ngoại lệ U-SIG ở
> U-SIG trong `registry.spend` @ `registry.ak` nhận `pure_revive ∧ governance_consented(entry_in.governance_ref)`. Trong ô tự
> dựng thì kẻ dựng khai CẢ BA lời — `beacon_policy`, `governance_ref` (trỏ script hắn kiểm soát),
> `status: Paused` — rồi chi tiêu `Paused → Active` với `extra_signatories: []`. S-GOVSELF không chặn:
> nó chỉ cấm `governance_ref == own_hash`, còn đây là script CỦA KẺ DỰNG.
>
> Thứ ĐỠ hôm nay là ĐÚNG MỘT điều, và nó thuộc tầng ứng dụng chứ không phải tầng validator: hồ sơ bịa
> không mang beacon NFT thật nên **không hiện ra khi quét sổ theo policy**, và sổ KHÔNG giữ giá trị
> (PK1) nên chẳng có gì để rút. ⟹ **Bản nào đặt tiền cọc hay bất kỳ giá trị nào vào ô hồ sơ phải cân
> lại chỗ này TRƯỚC.**

**Cái đã ĐÓNG nhờ đảo chiều:** hồ sơ đặt ở Script LẠ. R-OUT-1 v2 ép đúng `Script(registry_hash)`, và
R-ADDR ép tiếp biến thể enterprise. Đây là lý do known-gap GAP-5 ở §7 không còn đúng như viết — xem ghi
chú tại chỗ.

---

## 6. Off-chain SDK

ES modules, Lucid Evolution (gương `Treasury/offchain`). Bốn nhóm hàm:

### 6.1 `onboard` — điều phối ba cửa
`onboard(config) -> { instanceId, custodyHash, seedPolicy, platformId }`. Gọi tuần tự:
1. **cửa 1** `seedCustody()` (tái dùng Treasury custody_seed off-chain) → `instance_id/custody_hash/
   seed_policy`;
2. **cửa 2** `registrationBuilder()` → entry UTxO niêm yết;
3. trả handle để **cửa 3** `collectAdapter` dùng. Một hàm cho team eco chạy trọn onboard.

### 6.2 `registrationBuilder` — build tx RegisterPlatform / UpdateEntry
- `planRegister(params)` — mint beacon NFT + tạo entry UTxO (datum `PlatformEntry`, status Active).
  Gương R-MINT-1/R-OUT-1/R-WF/R-NAME **TRƯỚC** khi build (tự kiểm well-formed off-chain, không để
  validator reject vô ích). **R-BIND (mới):** nhận `custodyUtxo: CustodyRef` + gương R-BIND fail-fast
  qua `verifyCustodyBinding` — custody ref PHẢI mang đúng 1 NFT authenticity `(seed_policy, instance_id)`
  Ở `Script(custody_hash)`, nếu thiếu/sai ném `REG-BIND`. `RegisterPlan.custodyRef` báo caller phải
  `readFrom` UTxO custody này khi dựng tx thật (reference input on-chain). Custody phải seed TRƯỚC.
- `verifyCustodyBinding(custody, seedPolicy, instanceId, custodyHash) -> {ok, reason?}` — gương R-BIND
  thuần (kiểm NFT qty==1 + script hash địa chỉ == custody_hash). Dùng cả ở builder (fail-fast) lẫn audit.
- `planUpdateEntry(entryIn, changes, scripts, opts)` — spend entry, tạo entry_out đổi mutable
  fields (gồm `status`). Gương U-ID (giữ SÁU trường định danh — hàm `identityPreserved` @
  `offchain/src/registrationBuilder.ts`) + U-MUT + U-NFT. **U-TERMINAL:** reject nếu
  `entryIn.status === "Retired"` (ném `UPD-TERMINAL`) — Retired terminal, không revive.
  `scripts: RegistryScripts` là bộ ba `registryAuthority`/`registryHash`/`beaconPolicy` của CÙNG
  một lần triển khai; hàm ném `UPD-BEACON` nếu `scripts.beaconPolicy` khác `entryIn.beacon_policy`.
  `opts.valueIn`/`opts.valueOut` bắt buộc (U-VALUE vô điều kiện on-chain).

### 6.3 `collectAdapter` — sự kiện app → CollectItem (cửa 3, FEAT §2)
- `collectAdapter(events) -> CollectItem[]` — map sự kiện platform `{amount đã định giá, category}` sang
  `CollectItem{app_id, policy, name, amount, category}` (schema Treasury). Pricing **KHÔNG ở đây** (app
  điền `amount`).
  > ⛔ **F8 (vá lần 2): `app_id` trong CollectItem là VÔ DANH on-chain.** `app_id` chỉ nằm ở **redeemer**
  > Collect, KHÔNG neo vào CustodyDatum (Treasury chưa có `receipt_root` — `Treasury/TECH.md §6`). Sau khi
  > tx confirm, không hash/UTxO nào chứng thực `app_id` đã khai. **VP/uy tín KHÔNG được tin `app_id` từ
  > Collect** để cấp tín dụng C1 (MAGIC tiêu thụ) tới khi receipt được thực thi — nếu tin, kẻ tấn công khai
  > `app_id` người khác để bơm VP. receipt_root là v1.x hoặc bỏ lời hứa. (CONTRACT PK11.)
- `buildCollectBatchTx(items)` — gom N item thành một `Collect` settlement tx (tái dùng `buildCollectTx`
  của Treasury). Batch theo cửa-sổ (tham số mở).

### 6.4 `registryQuery` — discover (FEAT §3)
- `discoverPlatforms(utxos, beaconPolicy, opts?) -> DiscoveredPlatform[]` — lọc UTxO mang beacon NFT,
  decode `PlatformEntry`, gương R-NAME (`platform_id == NFT name`, lệch = loại). THUẦN (nhận `utxos[]`
  đã fetch, không cần chain). Trả kèm 2 cờ cảnh báo audit:
  - **`duplicate`** (audit #2): TRUE cho MỌI entry có `platform_id` xuất hiện ≥2 lần trong lô — KHÔNG im
    lặng chọn cái đầu. On-chain KHÔNG ép `platform_id` duy nhất (beacon không one-shot) → đây là VAN dedup
    off-chain. `findDuplicatePlatformIds(platforms)` trả map id→entry trùng (rỗng = sạch).
  - **`foreignScript`** (audit #3): nếu cấp `opts.registryScriptHash`, TRUE khi `utxo.scriptHash` khác
    registry thật (beacon NFT bị gửi ra ngoài registry validator).
- **`verifyEntryAgainstCustody(entry, custodyUtxo) -> {ok, reason?}` (audit #6 — BẮT BUỘC trước route phí):**
  `discoverPlatforms` CHỈ đọc datum → KHÔNG đủ tin (entry có thể khai `seed_policy/instance_id/custody_hash`
  bất kỳ). Người tin (route phí) PHẢI gọi hàm này đối soát entry với UTxO custody THẬT, gương R-BIND
  on-chain: (1) `quantity_of(custody.value, seed_policy, instance_id) == 1`; (2) custody payment
  credential (script hash) == `entry.custody_hash`. R-BIND ép lúc ĐĂNG KÝ; reader hậu kỳ vẫn nên đối
  soát lại (custody có thể đã được spend/đổi sau register).
  > ⛔ **F13 (vá lần 2 — nhấn mạnh): `verifyEntryAgainstCustody` + dedup CHỈ là VAN SDK, KHÔNG bất biến
  > on-chain.** SDK KHÔNG thể ép người tích hợp gọi — đây là kỷ luật phía caller. **Người tích hợp PHẢI gọi
  > `verifyEntryAgainstCustody` + `findDuplicatePlatformIds`/`duplicate` (audit #2) TRƯỚC khi route phí.**
  > Bỏ qua = route phí tới custody giả mạo (entry nói dối) hoặc entry trùng `platform_id`. Đây là known-gap
  > còn lại (van quy trình, không mật mã) — xem GAP-2/GAP-4 §7.
- `getPlatform(platform_id)` / `findPlatform(platforms, id)` — đọc/tìm một entry (findPlatform trả cái
  ĐẦU — KHÔNG an toàn khi `duplicate` → kiểm `findDuplicatePlatformIds` trước).
- Đối soát `(cut_bps, accepted_assets)` với custody datum của `instance_id`: gọi
  `compareEntryWithCustodyDatum(entry, custodyUtxo, decodeCustodyDatum, { lampPolicy, lampAssetName })`. Bộ giải mã tiêm từ Treasury SDK
  (`custodyDatumFromCbor`). Hàm chạy `verifyEntryAgainstCustody` trước, rồi trả `{ ok, reasons, custody }`;
  custody là chuẩn (PK7), lệch thì dùng `custody`. Kho khai `lamp_policy` khác LAMP của mạng, hoặc chưa cấp
  `lampPolicy`, thì hàm không trả `custody`: không route phí tới kho đó. Phép so đọc lời khai trong datum, không
  chứng minh script ở `custody_hash` là script kho chuẩn của Treasury.
  Kho đời `asset-shards` (`next_shard_index` khác `null`): tập tài sản là của két gốc cộng tài sản từng shard, đọc từ
  `opts.shards` (`ShardSource` @ `offchain/src/registryQuery.ts`). Shard được nhận theo NFT: policy bằng hash
  `custody_shard`, tên 32 byte có 28 byte đầu bằng `seed_policy` của hồ sơ, số lượng 1; datum phải khai đúng kho và
  đúng index đó. UTxO không mang NFT ấy bị bỏ qua. Index khuyết mà không khai ở `closedIndexes` thì báo chưa đo. KHÔNG so `governance_ref`: hai
  trường trùng tên nhưng khác nghĩa (`CONTRACT.md` §2).

`decodePlatformEntry` / `encodePlatformEntry` — schema `Data.Object`/`Data.Enum` **khớp ĐÚNG** Constr
order §2 (**13 trường**, status enum 0/1/2 — `decodePlatformEntry` / `encodePlatformEntry` @
`offchain/src/registryDatum.ts`). Lệch thứ tự phá decode (cùng quy tắc Treasury datum). Redeemer
spend cũng đã có nhánh `MigrateEntry = Constr(1, [bytes, int])` (`encodeSpendRedeemer` @
`offchain/src/registryDatum.ts`) và hàm dựng tương ứng `planMigrateEntry` @
`offchain/src/registrationBuilder.ts`; `CloseEntry = Constr(2, [])` đi với `planCloseEntry`, còn cửa đúc
có `BurnBeacon = Constr(1, [])`.

---

## 7. Bất biến + lý do quyết định (4 trục build mode)

| Bất biến | Ép ở | Lý do (trục) |
|---|---|---|
| **PK2 beacon-per-platform** | `registry_beacon` R-MINT-1/R-OUT-1 | **first-principles + tối ưu:** bỏ UTxO trung tâm → bỏ contention tuần tự + O(N) bloat (vết `consumed_proposals` §10 H3). Discover = quét policy O(1). |
| **PK3 authority-gated, curated** | R-SIG / U-SIG | **bền vững:** uy tín registry = uy tín platform trong đó; chống chiếm tên + rác. `platform_id` duy nhất KHÔNG cần state trung tâm (Cardano không ép unique asset-name) → authority ký không trùng. |
| **PK4 identity SÁU trường bất biến** | U-ID + M-ID (`identity_preserved` @ `platform.ak`) | **first-principles:** đổi định danh = platform khác → phải đăng ký mới, không lén qua update. v2 thêm `beacon_policy` vào nhóm. |
| **PK5 retire = status; đốt chỉ khi đóng** | U-MINT-0 + M-MINT-0 + C-RETIRED/C-GOV/C-BURN/C-RETURN + R-BURN | **bền vững + lợi ích platform:** ADA của ô hồ sơ có đường về. Lịch sử nằm ở các giao dịch đúc, retire, đốt, tra bằng lịch sử mint của asset. |
| **R-BIND entry trỏ custody THẬT** | `registry_beacon` R-BIND (ref-input) | **an toàn (đóng audit #6 mức đăng ký):** entry KHÔNG nói dối custody — `(seed_policy, instance_id, custody_hash)` phải khớp custody THẬT đã seed (ref-input mang NFT authenticity @ Script(custody_hash)). Buộc onboard tuần tự seed→register. |
| **U-TERMINAL Retired = trạng thái CUỐI** | `registry` U-TERMINAL (`entry_in.status != Retired`) | **bền vững:** vòng đời một chiều Active⇄Paused→Retired; cấm revive Retired→Active (đóng GAP-1 cũ — thứ tự status NAY ép on-chain, không còn là chính sách authority off-chain). |
| **PK6 governance_ref RIÊNG/platform** | R-WF (`len == 28` — `mutable_fields_valid` (qua `entry_well_formed`) @ `platform.ak`) + R-GOVLIVE + checklist onboard | **bền vững (tách quyền):** #1B Treasury **ĐÓNG** (F10 — spec_hash gồm instance_id); dùng chung KHÔNG còn replay chéo. PK6 nay là **khuyến nghị tách quyền release** (blast-radius nhỏ), không bắt buộc bởi replay. Governance commit đúng instance_id khi tạo proposal. |
| **PK1 registry KHÔNG giữ value** | R-OUT-1 (entry = NFT+min-ADA) + tách custody | **first-principles:** registry là con trỏ, value ở custody. Sai tầng = bloat + lẫn quyền. |
| **phá vòng, chiều v2** | R-OUT-1 (chọn ô ra bằng token vừa mint, RỒI ép đúng `Script(registry_hash)`) | **first-principles + an toàn:** deploy một chiều **registry → beacon** (đảo so với v1 — §5), nhờ đó cửa đúc ép được đích. Giá phải trả: `beacon_policy` thành lời tự khai trong datum. |
| **đếm payment-script-hash** | U-SINGLE (`count_*_at_script`) | **an toàn:** chống double-satisfaction N× entry khác stake-cred (lỗ C1/C2 Distribution). |
| **R-MINT-2 least-authority (F5)** | `registry_beacon` R-MINT-2 (`length(policies(tx.mint))==1`) | **bền vững + first-principles:** tx đăng ký chỉ mint policy beacon, không gánh mint policy ngoài (đối xứng custody_seed S-MINT-2). |
| **PK10 status = nhãn discovery (F7)** | KHÔNG ép on-chain (registry ⊥ custody) | **reconcile:** registry không gác custody — status không chặn dòng tiền; ghi rõ chống hiểu nhầm "Retired=quỹ đóng". v1.x custody đọc entry nếu cần Pause thật. |
| **PK11 app_id vô danh (F8)** | KHÔNG neo on-chain (chưa receipt_root) | **reconcile (an toàn VP):** VP không tin app_id từ Collect tới khi receipt thực thi (chống bịa C1). |

**Tổng hợp 4 trục:**
- **(a) Dài hạn — open SDK:** Registry là khuôn để **mọi** team Cardano dựng platform tương tự
  MagicLamp mà không fork → mỗi platform một caller `collectToTreasury` → cầu LAMP.
- **(b) First-principles — beacon:** discover = "tập UTxO mang một policy" thay vì danh bạ ai-đó-vận-hành;
  duy nhất id bằng kỷ luật ký (Cardano không ép unique asset-name) thay vì state trung tâm.
- **(c) Tối ưu — no-contention:** beacon-per-platform → register/update/discover song song, O(1)/thao tác,
  không UTxO nóng tuần tự, không O(N) bloat.
- **(d) Bền vững — authority-curated:** sổ niêm yết uy tín (chống chiếm tên/rác), hồ sơ không khoá ADA vĩnh viễn (§4.3),
  quyền tách bạch (authority gác niêm yết ≠ governance gác value), lộ trình committee → DAO.

### Đã đóng (đánh dấu — không còn gap)
- **~~GAP-1 vòng đời status~~ — ĐÓNG bằng U-TERMINAL.** Cấm Retired→Active NAY ép cứng on-chain
  (`registry` U-TERMINAL: `entry_in.status != Retired`), không còn là chính sách authority off-chain.
  Off-chain `planUpdateEntry` gương (`UPD-TERMINAL`). (§4.)
- **audit #6 custody (mức ĐĂNG KÝ) — ĐÓNG bằng R-BIND.** Entry không nói dối custody lúc register:
  `registry_beacon` ép reference-input custody mang đúng 1 NFT authenticity `(seed_policy, instance_id)`
  Ở `Script(custody_hash)`. (§3.)

### Known-gap (đánh dấu — chờ; ghi rõ van + lộ trình)
- **GAP-2 (audit #2) — `platform_id` duy nhất = AUTHORITY-CURATED, CHƯA bất biến mật mã.** `registry_beacon`
  KHÔNG one-shot (không consume genesis ref) → on-chain KHÔNG biết `platform_id` đã mint trước đó; R-MINT-1
  chỉ ép "mint đúng 1 token/tx". Tính duy nhất dựa **van quy trình** (KHÔNG bất biến mật mã):
  (1) `registry_authority` (committee→DAO) không ký 2 lần cùng `platform_id`; (2) SDK dedup —
  `discoverPlatforms` đánh dấu `duplicate=true` cho mọi entry trùng + `findDuplicatePlatformIds` liệt kê
  (caller route phí PHẢI kiểm trước khi tin). Đề xuất v1.x đóng bằng bất biến mật mã: **one-shot
  `genesis_ref` per platform** (consume một UTxO duy nhất → asset-name duy nhất, mẫu `custody_seed`) hoặc
  **registry-state roster** (đánh đổi: thêm contention — cân nhắc kỹ). (CONTRACT §3.2.)
- **GAP-3 (audit #4) — `registry_authority` hiện 1 vkh = single point of failure.** Param hiện 1 `ByteArray`
  (1 key-hash) → một khóa rò = chiếm tên/onboard rác. NÊN nâng lên **multisig/committee script** (M-of-N
  native/Plutus), `governance_ref` committee → DAO. Lộ trình ở EXEC §6.1. Trước mainnet PHẢI là committee
  multisig, KHÔNG key đơn.
- **GAP-4 (audit #6, hậu kỳ) — discover chỉ đọc datum, KHÔNG đủ tin để route phí.** R-BIND đóng ở mức
  ĐĂNG KÝ; nhưng reader hậu kỳ (custody có thể đã spend/đổi sau register) PHẢI gọi
  `verifyEntryAgainstCustody(entry, custodyUtxo)` đối soát với custody THẬT trước khi route phí. Van SDK,
  không phải gap on-chain — ghi rõ để caller không tin mù datum.
- **~~GAP-5 (audit #3) — hồ sơ lạc chỗ ở Script lạ~~ — ĐÓNG bằng R-OUT-1 v2 + R-ADDR v2.1.** Mô tả cũ
  ("`registry_beacon` chỉ ép output ở Script **bất kỳ**") là của **v1** và nay SAI. Cửa đúc ép đúng
  `Script(registry_hash)` (`registry_beacon.ak`) rồi ép tiếp biến thể enterprise
  (`registry_beacon.ak`) — đảo chiều tham số là thứ làm được việc đó (§5). Cờ `foreignScript` của
  `discoverPlatforms` GIỮ LẠI: nó vẫn bắt được ô TỰ DỰNG mà không validator nào chạy lúc tạo
  (khối "RỦI RO CÒN LẠI" đầu tệp @ `platform.ak`), thứ R-OUT-1 không đụng tới.
- **~~GAP-6 — `governance_ref` riêng vì replay-chéo #1B~~ — KHÔNG còn là gap an toàn (vá lần 2 F10).**
  #1B đã ĐÓNG ở Treasury (`spend_spec_hash` gồm `instance_id` — `Treasury/CONTRACT.md §10 H1B`): dùng chung
  `governance_ref` KHÔNG còn gây replay-chéo. PK6 (governance_ref riêng) NAY giữ như **khuyến nghị tách
  quyền release** (blast-radius nhỏ), KHÔNG còn ràng buộc an toàn cứng. R-WF nay đòi chặt hơn `≠ ""`:
  `len(governance_ref) == 28` (`mutable_fields_valid` (qua `entry_well_formed`) @ `platform.ak`), cộng R-GOVLIVE bắt cổng quản trị chạy thật lúc đăng ký.
  ⛔ Yêu cầu interface thay thế: Governance commit đúng `instance_id` khi tạo proposal. (CONTRACT §5, PK6.)

---

## 8. Phản hồi vá audit lần 2 (vòng 2026-06-15)

Đợt vá thứ hai chạm Registry: 1 lỗ on-chain (F5), 2 reconcile (F7, F8), 1 known-gap nhấn mạnh (F13),
+ hệ quả #1B đóng (F10). Code đã áp; spec này mô tả lại.

| Lỗ | Mức | Sửa gì | Mã | Nơi | Code |
|---|---|---|---|---|---|
| **F5** | major | `registry_beacon` ép `length(policies(tx.mint)) == 1` (least-authority — không gánh mint policy ngoài; đối xứng custody_seed S-MINT-2 Treasury). | R-MINT-2 | §3 R-MINT-2, §1 sơ đồ, §7 bảng | registry_beacon.ak L37 |
| **F7** | reconcile | Registry status (Paused/Retired) KHÔNG gác custody on-chain (custody ⊥ registry). status = nhãn discovery, KHÔNG van chặn dòng tiền; "Retired=quỹ đóng" là HIỂU NHẦM. v1.x: custody đọc entry qua reference nếu muốn Pause thật. | PK10 | CONTRACT §4 + PK10, §4 note, §7 bảng | registry.ak (không ref custody) |
| **F8** | reconcile | `app_id` (CollectItem redeemer) vô danh on-chain; CustodyDatum không có `receipt_root`. VP/uy tín KHÔNG tin app_id từ Collect tới khi receipt thực thi (chống bịa C1). receipt = v1.x / bỏ lời hứa. | PK11 | CONTRACT PK11, §6.3 note | (Treasury types.ak — chưa có receipt) |
| **F10** | — (đóng) | #1B ĐÓNG ở Treasury (`spend_spec_hash` gồm instance_id). PK6 governance_ref riêng → từ ràng-buộc-an-toàn thành KHUYẾN NGHỊ tách quyền. GAP-6 hết là gap an toàn. Governance build-side PHẢI commit đúng instance_id. | PK6 | CONTRACT §5/PK6, §7 GAP-6 | (Treasury release.ak) |
| **F13** | known-gap | `verifyEntryAgainstCustody` + dedup chỉ là VAN SDK — người tích hợp PHẢI gọi TRƯỚC khi route phí (SDK không ép được). Bỏ qua = route phí tới custody giả / entry trùng. | — | §6.4 note, CONTRACT §8 | registryQuery (SDK) |

---

## 9. Mô hình đe doạ hệ thống (STRIDE — mức hệ thống)

> Khác **mức mật mã / giao thức**: phân tích kẻ tấn công ở tầng validator nằm ở
> [`Math-Spec.md`](./Math-Spec.md) §8 (bảng T1–T15). Mục này là mức **hệ thống**: hạ tầng, chuỗi
> cung ứng, vận hành, ranh giới tích hợp — thứ mà không validator nào chặn được.

### 9.1 Kiểm kê tài sản

| Tài sản | Loại | Độ nhạy | Mất thì sao |
|---|---|---|---|
| Khoá `registry_authority` | bí mật | **Nghiêm trọng** | Chiếm tên platform, onboard rác, gỡ niêm yết dịch vụ thật |
| Khoá cổng quản trị `governance_ref` từng platform | bí mật | **Nghiêm trọng** | Đồng thuận giả ⇒ đổi được cổng chi tiền của platform đó |
| Script hash `registry` + policy `registry_beacon` | định danh công khai | Cao | Sai một ký tự = định tuyến phí sai địa chỉ |
| Datum `PlatformEntry` của từng hồ sơ | dữ liệu công khai | Trung bình | Bịa hồ sơ ⇒ định tuyến phí tới kho giả |
| Bộ ánh xạ `platform_id → kho` mà SDK dựng | dữ liệu dẫn xuất | Cao | Nguồn duy nhất bên tích hợp dựa vào |
| Toàn bộ giá trị trong kho | giá trị | **Nghiêm trọng** | KHÔNG nằm trong Registry — thuộc Treasury (PK1) |

### 9.2 STRIDE theo thành phần

| Thành phần | S (giả danh) | T (sửa lén) | R (chối bỏ) | I (lộ tin) | D (từ chối dịch vụ) | E (leo quyền) |
|---|---|---|---|---|---|---|
| `registry_beacon` (đúc) | R-SIG chặn kẻ không có `A` | R-POLICY/R-NAME/R-VER/R-EPOCH khoá lời tự khai | mọi đăng ký có chữ ký `A` trên chuỗi ⇒ chối không được | sổ vốn công khai — không có gì để lộ | không có UTxO chung ⇒ không chặn nhau được (T-INDEP) | R-MINT-2 chặn gánh mint policy lạ |
| `registry` (chi tiêu) | U-SIG/M-SIG | U-ID/M-ID + U-VALUE/M-VALUE | chữ ký trên chuỗi | — | U-SINGLE chặn gộp nhiều hồ sơ một tx | U-GOV/M-GOV chặn một bên tự quyết việc không đảo ngược |
| SDK off-chain | — | **chuỗi cung ứng npm** — xem 9.3 | — | biến môi trường chứa khoá | — | bên tích hợp bỏ qua van ⇒ tự hại |
| Người vận hành `A` | phishing / kỹ nghệ xã hội | — | — | rò khoá | — | **khoá đơn = leo quyền toàn phần** |
| Đường chỉ mục (Koios hoặc cổng khuôn Blockfrost) | nhà cung cấp trả dữ liệu sai | dữ liệu chỉ mục cũ | — | lộ mẫu truy vấn | nhà cung cấp chết ⇒ không quét được sổ | — |

### 9.3 Bề mặt tấn công

- **Bên ngoài:** bất kỳ ai cũng dựng được giao dịch tới hai validator. Cổng duy nhất là chữ ký.
- **Chuỗi cung ứng:** SDK off-chain phụ thuộc `lucid` + thư viện CBOR. Một bản phát hành bị chèn mã
  đọc được biến môi trường của bên tích hợp. Ghim phiên bản + kiểm chữ ký gói là bắt buộc.
- **Chỉ mục:** `discoverPlatforms` tin nhà cung cấp chỉ mục. Nhà cung cấp trả thiếu một hồ sơ trùng
  `platform_id` ⇒ van khử trùng ở §6.4 mất tác dụng mà không báo lỗi. Nên đối chiếu ít nhất hai nguồn
  trước khi định tuyến phí.
- **Nội bộ:** người giữ khoá `A`. Hiện là một khoá đơn — xem `Math-Spec.md` §14 L2.

### 9.4 Ranh giới tin cậy

```
   [ bên tích hợp ]  ──đọc──▶  [ chỉ mục ]  ──▶  [ sổ on-chain ]
        │                          ▲                    ▲
        │ tin: SDK + 3 van §6.4    │ KHÔNG tin          │ tin: ledger
        ▼                          │                    │
   [ kho của platform ] ◀──────────┴────────────────────┘
        ▲  gác bởi governance_ref RIÊNG — KHÔNG phải registry_authority
```

Ba đường cắt: (1) `registry_authority` ⊥ giá trị; (2) sổ ⊥ kho (không bên nào đọc bên kia on-chain);
(3) chỉ mục ⊥ sự thật (chỉ mục là tiện ích, không phải nguồn chân lý).

### 9.5 Giới hạn đã chấp nhận

| Đe doạ | Xử lý | Vì sao chấp nhận |
|---|---|---|
| Trùng `platform_id` | van quy trình + van SDK | đóng thật đòi one-shot `genesis_ref`, đánh đổi `platform_id` mất tính đọc được (`Math-Spec.md` §14 L1) |
| `A` là khoá đơn | phải thành multisig trước mainnet | chưa có committee thật |
| Kho tự dựng vẫn qua R-BIND | đối soát ở bên đọc | validator không phân biệt được kho Treasury thật (`Math-Spec.md` §14 L3) |
| UTxO tự dựng ở địa chỉ registry | vô hại, chấp nhận | ledger không chạy validator lúc tạo UTxO (`Math-Spec.md` §8 T2) |
| An ninh vật lý nơi giữ khoá | **ngoài phạm vi** | thuộc quy trình vận hành, không thuộc spec này |

---

## 22. Phụ lục dành cho dự án blockchain

### §22.F Blockchain / Smart Contract (Type F)

**Ngăn xếp**

| Chuỗi | Ngôn ngữ | Công cụ | Kiểm thử |
|---|---|---|---|
| Cardano (eUTxO) | [Aiken](https://aiken-lang.org/) | `aiken check`, `aiken build` | kiểm thử đơn vị trong chính cây `onchain/` |
| Off-chain | TypeScript | `lucid`, `vitest` | `offchain/` |

**Chiến lược nâng cấp.** Cardano không có proxy — nâng cấp = **script mới + di trú datum**. Đây chính
là lý do v2 thêm nhánh `MigrateEntry`:

| Kiểu đổi | Hồi tố được không | Giá phải trả |
|---|---|---|
| Đổi một trường trong datum | **được** | một chữ ký cho mỗi hồ sơ |
| Đổi tham số validator | **không** — đổi script hash, tức đổi địa chỉ | phải di trú từng hồ sơ qua `MigrateEntry` |

Hôm nay chưa có hồ sơ nào trên chuỗi nên chưa phải trả giá. Ghi ra để đợt sau không quên.

**Quyền nâng cấp.** `registry_authority` + đồng thuận `governance_ref` của chính platform (M-SIG +
M-GOV). Không có nút dừng khẩn cấp, và **cố ý không có**: `status` là nhãn niêm yết, không phải van
khoá tiền (PK10). Ai muốn dừng dòng tiền phải dừng ở kho, qua cổng quản trị của kho.

**Oracle.** Registry **không dùng oracle**. Định giá nằm ở app (cửa 3). Ghi ra vì đây là câu hỏi
người audit luôn hỏi.

**Tối ưu phí / ExUnit.**

- Không có UTxO trung tâm ⇒ mỗi thao tác O(1) theo số platform (T-INDEP). Đây là khoản tiết kiệm lớn
  nhất, và nó là quyết định kiến trúc chứ không phải tinh chỉnh.
- R-BIND dùng **reference input** (đọc kho, không tiêu) ⇒ không tranh chấp UTxO kho.
- `accepted_assets` là danh sách trong datum: dài ra thì mọi lần chi tiêu hồ sơ đắt lên. Hiện chưa đặt
  trần — xem "còn thiếu" dưới đây.
- Nên công bố script dưới dạng **reference script** khi deploy, để giao dịch không phải mang cả mã.

**Bố cục lưu trữ (datum).** Thứ tự trường `PlatformEntry` là **hợp đồng liên bên** (Plutus Data mã hoá
theo vị trí). Thêm trường **chỉ được nối vào cuối**, và chỉ kèm tăng `spec_version` + một lần di trú
sang registry mới (M-FORWARD nhận datum đích có trường nối đuôi).
Chèn giữa hay đổi thứ tự = phá mọi bên đang decode.

**Lỗ hổng thường gặp — đối chiếu**

| Lỗ | Có áp cho Registry không | Phòng bằng gì |
|---|---|---|
| Double satisfaction | **có** | U-SINGLE; M-DEST (đúng 1 input ở script này) |
| Token dust / nhét token lạ vào UTxO | **có** | R-VALUE, U-VALUE, M-VALUE |
| Rút cạn ADA khỏi UTxO | **có** | U-VALUE `lovelace(out) ≥ lovelace(in)` |
| Đặt hồ sơ ở script lạ để thoát quyền tài phán | **có** (đã từng lọt ở v1) | R-OUT-1 v2 ép đúng `Script(registry_hash)` |
| Đặt hồ sơ ở **biến thể stake** của đúng script ⇒ tàng hình với `utxosAt(enterprise)` | **có** (lọt tới v2 — R-OUT-1 chỉ so payment credential) | R-ADDR, U-ADDR, M-ADDR (v2.1) |
| Datum khai gian (`beacon_policy`, `created_epoch`) | **có** | R-POLICY, R-EPOCH |
| Gánh mint policy ngoài trong cùng tx | **có** | R-MINT-2 |
| Reentrancy | **không** — mô hình eUTxO không có lời gọi lại | — |
| Tràn số nguyên | **thấp** — `Int` của Plutus là số nguyên lớn | dải `cut_bps` vẫn ép ở R-WF/U-MUT |
| Front-running / MEV | **thấp** — không có định giá, không có thứ tự sinh lợi | chữ ký `A` bắt buộc |
| Replay chữ ký | **không** — chữ ký Cardano gắn với thân giao dịch | — |
| Nhạy với tái tổ chức chuỗi | **có** | chờ đủ số block xác nhận trước khi coi đăng ký là chắc |

**Quy trình audit**

| Bậc | Công cụ | Nhịp | Hiện trạng |
|---|---|---|---|
| Kiểm tra tĩnh | `aiken check` | mỗi PR | có |
| Kiểm thử đơn vị | kiểm thử trong cây `onchain/` | mỗi PR | có — số liệu ở [`../DevStatus.md`](../DevStatus.md), KHÔNG chép số vào đây |
| So script hash trước/sau | `aiken build` + đọc `plutus.json` | mỗi lần đụng validator | bắt buộc theo `CLAUDE.md` |
| Chứng minh cơ giới hoá | — | — | **chưa có** (`Math-Spec.md` §14 L6) |
| Audit ngoài | bên thứ ba | trước mainnet | **chưa có** (`Math-Spec.md` §14 L7) |
| Giám sát on-chain | — | — | **chưa dựng** |

**Chỉ tiêu phi chức năng đặc thù blockchain**

| Chỉ tiêu | Mục tiêu | Đo chưa |
|---|---|---|
| Kích thước script (`registry`, `registry_beacon`) | vừa giới hạn giao dịch Cardano | **chưa đo** — chạy `aiken build` rồi đọc `plutus.json` |
| ExUnit mỗi giao dịch đăng ký | chưa đặt ngưỡng | **chưa đo** |
| ExUnit mỗi giao dịch cập nhật | chưa đặt ngưỡng | **chưa đo** |
| Số block chờ trước khi tin một đăng ký | chưa chốt | **chưa chốt** |

Bốn dòng "chưa đo" là **thiếu sót có thật**, không phải chỗ trống hình thức. Đặt ngưỡng rồi mới nói
được câu "đủ rẻ".
