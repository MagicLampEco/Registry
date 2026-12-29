# Registry — CONTRACT (interface khóa: khuôn mẫu onboarding platform)

| Trường | Giá trị |
|---|---|
| Phiên bản | v1.1.0 |
| Tầng phạm vi | `L1` (hạ tầng / nền tảng) |
| Người viết | LAMP agent 2026-06-15; Registry agent cập nhật 2026-08-13 |
| Người duyệt | **chưa ai duyệt** |
| Cập nhật cuối | 2026-12-01 |

> **Tên cũ của lớp này là "PlatformKit"** (khi nó còn sống trong repo LAMP). Tên hiện hành:
> **Registry**. Chỗ nào dưới đây còn chữ PlatformKit là đang nói về **đường dẫn lịch sử ở repo LAMP**,
> không phải tên module hiện hành.

Đây là **xương sống** cho lớp onboarding: mỗi Platform (PhoenixKey, OriLife, team eco khác) đăng ký
một lần là có sẵn hệ thống tương tự MagicLamp (**Treasury custody instance** + **entry Registry**).
KHÔNG ai tự đổi schema/bất biến ở đây.

> ⚠ **Phát biểu hình thức của mọi bất biến, mô hình tin cậy, phân tích kẻ tấn công và mục giới hạn
> nằm ở [`Math-Spec.md`](./Math-Spec.md)** — tài liệu này chỉ nêu **ý định**, không chép lại phát
> biểu hình thức. Hai bản chép đôi sẽ trôi khác nhau.

Gốc: tái dùng **Treasury** đa thuê bao (`Treasury/CONTRACT.md §1` instance param hóa, §10 hardening v1)
+ Registry on-chain vừa xây (`onchain/lib/magiclamp/registry/platform.ak`,
`validators/registry_beacon.ak`, `validators/registry.ak`). Registry **KHÔNG phát minh kho bạc mới**
— nó là **khuôn lắp ráp** quanh Treasury đã có + một **sổ đăng ký** để các platform discoverable.

> **Mục tiêu cuối (KHÔNG đổi):** làm LAMP có giá trị bằng **open SDK** cho mọi Cardano team. Registry
> hạ rào onboarding: một team không cần đọc hết Treasury internals — họ chạy 3 cửa (seed → register →
> integrate) là có kho bạc + được niêm yết. Mỗi platform thêm vào là một caller `collectToTreasury`,
> một nguồn cầu LAMP.

---

## 1. Mô hình: "platform = instance Treasury + entry Registry"

- Một **Platform** = **một Treasury custody instance** (param hóa riêng — `Treasury/CONTRACT.md §1`)
  **cộng** **một entry Registry** trỏ tới instance đó.
- **Treasury instance** đã cho platform: custody UTxO giữ value đa-asset + **sổ bucket trong datum**,
  hai cửa nóng `Collect`/`Release`, NFT authenticity `seed_policy` (hardening v1 §10 H5). Registry
  KHÔNG sửa custody — nó **dùng lại nguyên** validator Treasury.
- **Entry Registry** = một UTxO mang **beacon NFT** (`registry_beacon` policy, asset name = `platform_id`)
  + datum `PlatformEntry` trỏ `(instance_id, custody_hash, seed_policy, governance_ref, accepted_assets,
  cut_bps, status)`. Đây là **con trỏ discoverable**, KHÔNG giữ value, KHÔNG thay custody.
- **Tách bạch hai tầng:** Registry là **sổ chỉ-đường** (ai tồn tại, trỏ đâu, trạng thái gì). Treasury là
  **kho thật** (value + kế toán). Registry KHÔNG bao giờ giữ tiền — sai tầng = bloat + lẫn quyền.

**Vì sao không nhét platform-metadata vào custody datum (first-principles):** custody datum là đường
nóng (mọi Collect/Release giải mã nó, chi phí O(K·M) — `Treasury/TECH.md §3`). Thêm metadata onboarding
vào đó làm phình datum nóng vô ích. Tách entry Registry ra một UTxO riêng (đường lạnh, chỉ đụng khi
register/update) giữ custody gọn.

---

## 2. Tham số một platform (cấu hình onboarding)

Một platform khai báo một bộ tham số. Chia hai nhóm theo **đời sống** (bám kỷ luật Treasury §1:
param-validator = bất biến đời instance; datum = DAO chỉnh):

| Nhóm | Tham số | Đời sống | Nằm ở |
|---|---|---|---|
| **Identity** (bất biến) | `platform_id` | đặt một lần, không đổi | beacon NFT name + `PlatformEntry.platform_id` |
| | `instance_id` | = seed NFT name của custody | `PlatformEntry.instance_id` |
| | `custody_hash` | script hash custody.ak của platform | `PlatformEntry.custody_hash` |
| | `seed_policy` | policy NFT authenticity custody | `PlatformEntry.seed_policy` |
| | `created_epoch` | epoch đăng ký | `PlatformEntry.created_epoch` |
| **Mutable** (DAO chỉnh) | `governance_ref` | Cổng đồng thuận (DAO/committee) của platform | `PlatformEntry.governance_ref` |
| | `accepted_assets[]` | assets platform thu (LAMP/ADA/token) | `PlatformEntry.accepted_assets` |
| | `cut_bps` | `protocol_cut_bps` của instance | `PlatformEntry.cut_bps` |
| | `status` | `Active` / `Paused` / `Retired` | `PlatformEntry.status` |
| | `substrate_flags` | cờ bit `Int` "dùng những nền nào": bit 0 PhoenixKey · bit 1 MAGIC · bit 2 LampNet · bit 3 VeData · bit 4..15 để trống; ép `0 ≤ x ≤ 65535` (`substrate_flags_max` @ `platform.ak`, kiểm ở `mutable_fields_valid`). Validator chỉ ép hình dạng, không ép "đủ bốn nền" (đó là sàn hạng off-chain). Đổi cần đồng thuận quản trị | `PlatformEntry.substrate_flags` (trường thứ 12) |
| | `app_signer` | khoá ký vận hành của app, `Credential` = `VerificationKey(h)` \| `Script(h)`, `h` đúng 28 byte; `Script(h)` cấm trùng `beacon_policy` (`app_signer_valid` @ `platform.ak`) và cấm trùng hash registry (`app_signer_not_script` @ `platform.ak`, gọi ở R-SIGNSELF / U-SIGNSELF-OUT / M-SIGNSELF-OUT) vì hai script đó không có nhánh withdraw. Registry chỉ ép hình dạng, không kiểm chữ ký. Đổi cần đồng thuận quản trị | `PlatformEntry.app_signer` (trường thứ 13) |

> **Ghi chú đối soát với custody:** `cut_bps`, `accepted_assets` cũng tồn tại trong **custody datum**
> (nguồn chân lý cho on-chain enforcement). Entry Registry giữ **bản sao niêm yết** để discover/đọc
> nhanh KHÔNG cần spend custody. Nếu hai nơi lệch, **custody là chuẩn**; off-chain coi entry là chỉ-mục,
> verify lại bằng custody khi cần con số ràng buộc. (Xem `Tech-Spec.md` invariant đối soát.)
> Kho đời `asset-shards` chỉ kê ADA trong datum két gốc; tài sản khác nằm ở các UTxO shard. Một UTxO là
> shard của kho khi nó mang đúng một NFT có policy là hash `custody_shard`, số lượng 1, tên 32 byte bằng `seed_policy`
> (28 byte) nối index (4 byte). Phải kiểm cả policy lẫn tên: chỉ kiểm tên thì ai cũng đúc được NFT giả. Bản đầy đủ của
> `accepted_assets` khi đó là két gốc, cộng LAMP nhận qua `lamp_policy`, cộng tài sản của mọi shard.
>
> ⚠ **`governance_ref` có mặt ở cả hai nơi nhưng KHÔNG cùng nghĩa — đừng điền một giá trị cho cả hai:**
>
> | Trường | Giá trị | Ai đọc |
> |---|---|---|
> | `PlatformEntry.governance_ref` | **script hash** cổng đồng thuận của platform, phải chạy được trong tx | `registry_beacon` (R-GOVLIVE), `registry` (U-GOV, M-GOV) |
> | `CustodyDatum.governance_ref` | **policy id** của NFT con trỏ quản trị; `custody.ak` đòi bằng `pointer_policy` và đọc governance hiện hành qua con trỏ đó | `custody` (Release và các nhánh cần đồng thuận) |
>
> Ghi cổng đồng thuận vào datum kho là dựng một kho không bao giờ chi được, vì trường đó của kho bất biến.

**Identity bất biến — SÁU field từ v2** (`platform_id, instance_id, custody_hash, seed_policy,
beacon_policy, created_epoch`) — khóa cứng on-chain ở CẢ `UpdateEntry` (U-ID) lẫn `MigrateEntry`
(M-ID), `registry.ak`. Đổi một field này = một platform KHÁC, phải đăng ký mới.

Bảy field còn lại KHÔNG cùng một hạng, và chỗ này từng bị đọc gộp:

| field | đổi qua `UpdateEntry`? | cần gì |
|---|---|---|
| `governance_ref`, `accepted_assets`, `cut_bps`, `substrate_flags`, `app_signer` | có | authority ký **và** đồng thuận quản trị (U-GOV — `governed_fields_changed` @ `platform.ak`) |
| `status` | có | authority ký; riêng `→ Retired` đòi thêm đồng thuận (không đảo ngược được) |
| `spec_version` | **không** | U-VER khoá ở đường Update; chỉ đổi qua `MigrateEntry` (M-VER, chỉ tiến) |

`app_signer` (trường thứ 13, thêm 2026-12-01) là khoá ký vận hành của app: validator ngoài (MAGIC
`MintEngage`, dự kiến — phía MAGIC chưa có mã đọc trường này) sẽ đòi chữ ký của nó để gắn lượt Engage vào app. Registry chỉ giữ lời khai và ép hình
dạng (hash 28 byte), không kiểm chữ ký. Không thuộc tập định danh — xoay khoá được, kèm đồng thuận.
Giá trị ĐẦU do authority đặt một mình lúc đúc beacon (cửa đúc chỉ đòi chữ ký authority), cùng
mô hình tin cậy với `governance_ref` lúc đúc; đồng thuận chỉ gác việc ĐỔI về sau.

⚠ Bản trước ghi *"Mutable 4 field… ba trong bốn field đòi thêm đồng thuận"* — đó là số của lược đồ
v2, trước khi `substrate_flags` vào ngày 2026-09-02. Đếm lại từ mã chứ đừng chép số từ đây: tập đòi
đồng thuận đọc ở `pub fn governed_fields_changed`, tập bất biến ở `pub fn identity_preserved`, cả
hai trong `platform.ak`.

> **Đổi so với v1:** v1 khoá **năm** field (không có `beacon_policy`, vì khi đó `beacon_policy` là
> tham số validator chứ không nằm trong datum). v2 đưa nó vào datum để phá vòng phụ thuộc theo chiều
> ngược lại, nên phải khoá nó lại bằng T-ID6. Lý do đầy đủ: [`Math-Spec.md`](./Math-Spec.md) §7 PK4.

> **Đăng ký buộc trỏ custody THẬT (R-BIND — `registry_beacon.ak`).** `RegisterPlatform` NAY ép tx đăng ký
> phải **reference một custody UTxO** mang ĐÚNG 1 NFT authenticity `(seed_policy, instance_id)` Ở ĐÚNG địa
> chỉ `Script(custody_hash)`. Hệ quả: entry **KHÔNG nói dối được** về custody — bộ ba `(seed_policy,
> instance_id, custody_hash)` trong datum phải khớp một custody đã seed THẬT trên chain. Buộc onboarding
> đúng thứ tự: **cửa 1 (seed custody) phải submit TRƯỚC cửa 2 (register)** (§6). Đây là vá an ninh đóng
> audit #6 ở **mức đăng ký**; người đọc registry hậu kỳ vẫn nên đối soát lại với custody thật trước khi
> route phí (van SDK `verifyEntryAgainstCustody` — `Tech-Spec.md §6`, `Feat-Spec.md §3`).

---

## 3. Mô hình Registry: beacon-per-platform + authority, discoverable, no central contention

Đây là quyết định kiến trúc cốt lõi. **Một registry UTxO trung tâm bị bác bỏ.**

### 3.1 Beacon-per-platform (KHÔNG registry UTxO trung tâm)

- **Mỗi platform = một beacon NFT** (name = `platform_id`) dưới **một policy chung** `registry_beacon`.
- **"Tất cả platform" = tập UTxO mang token của `registry_beacon` policy** — query policy id ra toàn bộ
  sổ đăng ký. Discoverable bằng một lần quét policy (cổng khuôn Blockfrost: `assets/policy/{policy}`; Koios: `policy_asset_list`).
- **Mỗi entry độc lập một UTxO** → register/update platform A KHÔNG đụng UTxO platform B. **No central
  contention.**

**Vì sao bác registry UTxO trung tâm (first-principles + bài học Treasury):** một UTxO "danh sách tất cả
platform" là **điểm contention tuần tự** (mọi register phải spend nó rồi tạo lại — hai đăng ký không vào
cùng block độc lập) **và** phình O(N) theo số platform (đúng vết `consumed_proposals` mà Treasury phải
vá — `Treasury/CONTRACT.md §10 H3`). Beacon-per-platform = mỗi đăng ký là một UTxO mới độc lập → O(1)
mỗi thao tác, song song hóa hoàn toàn.

### 3.2 Authority-gated (tính duy nhất `platform_id` + kiểm duyệt onboarding)

- Cardano **KHÔNG ép unique asset-name dưới một policy** nếu không có state trung tâm. Để `platform_id`
  duy nhất mà KHÔNG cần UTxO trung tâm: dùng **`registry_authority`** (committee → DAO) **ký mỗi đăng ký**
  (R-SIG, U-SIG). Authority **không ký trùng id** → duy nhất bằng kỷ luật ký, không bằng state.
- Đây là **đăng ký có kiểm duyệt** (curated), KHÔNG permissionless. Đúng mô hình platform onboarding:
  - chống **chiếm tên** (squatting `platform_id` đẹp);
  - chống **rác** (spam entry vô nghĩa làm bẩn sổ);
  - cho phép authority kiểm tham số platform hợp lý trước khi niêm yết.

**Đánh đổi đã cân (4 trục):** authority-curated **bền vững** hơn permissionless cho một sổ niêm yết
(uy tín registry = uy tín các platform trong đó). Rủi ro tập trung được giảm bằng **lộ trình
committee → DAO**: v1 authority = multisig committee bootstrap (Governance chưa thật); khi Governance
chạy → chuyển `registry_authority` về DAO (xem `Exec-Spec.md` known-gap). Authority CHỈ gác **niêm yết**,
KHÔNG động được **value** (value ở custody, gác bởi `governance_ref` riêng từng platform — §5).

> **Hai giới hạn của mô hình này — ĐỌC TRƯỚC KHI TIN SỔ.** Tính duy nhất `platform_id` là **van quy
> trình**, KHÔNG phải bất biến mật mã; và `registry_authority` một khoá đơn là một điểm hỏng duy nhất.
> Phát biểu hình thức, **phản ví dụ hai giao dịch** bác mệnh đề duy nhất, và đường đóng thật:
> [`Math-Spec.md`](./Math-Spec.md) §14 L1 + L2, kèm bảng kẻ tấn công §8 (T5, T15).
> Bản này **không chép lại** — chép đôi thì hai bản trôi khác nhau.

### 3.3 Phá vòng beacon↔registry (self-ref NFT)

- `registry_beacon` (minting) phải ép ô hồ sơ nằm ĐÚNG ở `registry`; `registry` (spend) phải biết policy
  beacon để ép NFT đi theo hồ sơ. Cả hai cùng nhận hash của nhau làm tham số thì thành **vòng**.
- **Phá vòng (v2):** `registry(registry_authority)` không nhận tham số nào khác; `registry_beacon(
  registry_authority, registry_hash)` nhận hash của `registry`. `registry` biết policy beacon qua trường
  `beacon_policy` trong datum, mà cửa đúc đã ép bằng chính policy của nó (R-POLICY). Deploy theo một
  chiều: `registry` trước, `registry_beacon` sau. Lý do đổi chiều so với v1: `Math-Spec.md` §7 PK4.

---

## 4. Vòng đời platform (Register → Update status)

Một platform đi qua **một** lần Register rồi sống bằng các Update:

```
   (seed custody — Treasury custody_seed)         ┌─────────────┐
   genesis ──────────────────────────────────────▶│ custody UTxO │ (value + sổ)
                                                   └─────────────┘
                                                          ▲ trỏ
   RegisterPlatform (registry_beacon mint) ──▶ entry UTxO (beacon NFT + PlatformEntry, status=Active)
                                                          │
   UpdateEntry (registry spend, authority ký) ──▶ đổi status: Active ⇄ Paused → Retired (terminal)
                                                  + đổi mutable (governance_ref/accepted/cut_bps)
```

**Vòng đời status là MỘT CHIỀU, Retired là trạng thái CUỐI (U-TERMINAL — `registry.ak`).** `Active ⇄ Paused`
đảo ngược tự do; `→ Retired` một chiều — entry đã Retired KHÔNG spend/update được nữa (validator ép
`entry_in.status != Retired`, chặn cả Retired→Active lẫn Retired→Retired). Đây là vá an ninh khóa cứng
thứ tự status **on-chain** (trước đây chỉ là chính sách authority off-chain).

| Bước | Hành động | Validator | Ràng buộc khóa |
|---|---|---|---|
| **Register** | mint beacon NFT(name=`platform_id`) + tạo entry UTxO ở `registry`, status=`Active` | `registry_beacon` | R-MINT-1/R-SIG/R-OUT-1/R-WF/R-NAME/**R-BIND**; **entry well-formed + Active + trỏ custody THẬT** |
| **Update status** | đổi `status` (Active/Paused/Retired) và/hoặc mutable fields | `registry` (UpdateEntry) | U-SIG/U-SINGLE/U-NFT/U-ID/U-MUT/U-MINT-0/**U-TERMINAL**; **identity 6 field bất biến + Retired terminal** |
| **Migrate** | đưa hồ sơ sang registry validator MỚI, tăng `spec_version`; nhận cả hồ sơ `Retired`; datum đích được thêm trường ở đuôi (M-FORWARD) | `registry` (MigrateEntry) | authority **và** đồng thuận của platform; giữ nguyên 6 field định danh và `status` |
| **Close** | đóng hồ sơ đã `Retired`: tiêu ô hồ sơ, đốt beacon, trả toàn bộ lovelace về `Script(governance_ref)` | `registry` (CloseEntry) + `registry_beacon` (BurnBeacon) | C-RETIRED/C-GOV/C-SINGLE/C-NFT/C-BURN/C-RETURN/R-BURN; chỉ cần đồng thuận của platform, **không** cần authority |

**Ngữ nghĩa status:**
- **`Active`** — platform đang thu/chi bình thường; được hiển thị trong discover mặc định.
- **`Paused`** — tạm dừng niêm yết (vd đang bảo trì/điều tra); custody vẫn tồn tại, nhưng discover lọc ra.
  Đảo ngược được (`Paused → Active`).
- **`Retired`** — ngừng hẳn niêm yết; **trạng thái CUỐI, không revive** (U-TERMINAL ép on-chain: entry
  Retired không `UpdateEntry` được nữa → không Retired→Active). Retire tự nó KHÔNG đốt beacon; hồ sơ `Retired`
  còn hai đường: di trú (Migrate) hoặc đóng (Close).
- **Đã đóng** — không phải một giá trị `status`: ô hồ sơ và beacon không còn trên chuỗi. Lịch sử tra bằng
  lịch sử mint của asset `(beacon_policy, platform_id)`.

> ⛔ **F7 (vá lần 2 — reconcile): `status` là NHÃN DISCOVERY, KHÔNG phải van chặn dòng tiền.** Registry
> **KHÔNG gác custody on-chain** — `registry.ak` (UpdateEntry) chỉ ép U-* về ENTRY (identity/mutable/NFT/
> authority), KHÔNG đọc custody, và **custody validator KHÔNG đọc registry** (custody.ak không có bất kỳ
> reference input registry nào). Hệ quả: đặt `status=Paused`/`Retired` **KHÔNG dừng** được Collect/Release
> ở custody của platform đó — kho VẪN thu/chi bình thường. **Người tin "Retired = quỹ đóng" là HIỂU NHẦM:**
> Retired chỉ ẩn entry khỏi discover mặc định, value ở custody vẫn sống và vẫn vận hành qua governance_ref
> riêng của nó. Đây là **tách tầng có chủ đích** (PK1: registry = con trỏ, custody = kho) — nhưng phải ghi
> rõ để không ai dựa `status` làm cơ chế đóng quỹ. **Đề xuất v1.x nếu muốn Pause THẬT:** cho custody đọc
> entry registry qua **reference input** (custody param thêm `registry_beacon_policy`; nhánh Collect/Release
> ép `entry.status == Active`). Đánh đổi: thêm một reference input mỗi tx custody + ràng buộc vòng đời
> custody↔registry. Hiện v1 **KHÔNG** làm — status thuần là nhãn niêm yết.

> **Vì sao đốt beacon khi đóng (chốt 2026-12-25).** Bản trước giữ beacon mãi, và mỗi hồ sơ `Retired` khoá
> khoảng 2 ADA không ai lấy lại được. Đổi lại nó giữ hai thứ: dấu vết kiểm toán và việc `platform_id` không
> tái cấp. Dấu vết vẫn còn vì giao dịch đúc, retire và đốt nằm trên chuỗi. Còn việc không tái cấp thì chuỗi
> chưa từng ép: authority ký là đúc trùng được cả khi hồ sơ cũ còn sống (§3.2). Vậy khâu duyệt gác cả hai ca,
> bằng cách tra lịch sử mint trước khi ký ([`../REGISTRATION-STANDARD.md`](../REGISTRATION-STANDARD.md) §5).

**Không có cửa xoá một hồ sơ đang sống.** Đóng đòi `Retired`, mà `→ Retired` đòi cả authority lẫn platform.
Authority không tự đóng được hồ sơ của ai, và platform không tự đóng được khi chưa qua Retire.

---

## 5. Ranh giới: mỗi platform `governance_ref` RIÊNG (#1B Treasury — nay ĐÓNG, giữ defense-in-depth)

> ✅ **#1B ĐÓNG (vá lần 2 F10 — `Treasury/CONTRACT.md §10 H1B`).** `spend_spec_hash` Treasury NAY gồm
> `instance_id` (`= blake2b(0x02 ‖ blake2b(instance_id) ‖ blake2b(cbor(draws)))`) → proposal của instance A
> KHÔNG dùng được cho instance B **dù CÙNG `governance_ref`** (hash khác instance ⇒ release reject). Lỗ
> replay-chéo cùng governance_ref đã bị chặn **on-chain ở Treasury**, không còn là known-gap.

**Ràng buộc PK6 GIỮ NGUYÊN như defense-in-depth (KHÔNG còn bắt buộc bởi #1B):**

> Mỗi custody instance NÊN có **`governance_ref` RIÊNG** — khuyến nghị mạnh, không hai platform dùng chung.
> Sau khi #1B đóng, dùng chung `governance_ref` KHÔNG còn gây replay-chéo (instance_id trong spec_hash đã
> khóa), nhưng giữ riêng vẫn tốt cho **tách quyền release** (mỗi platform một cổng governance độc lập →
> blast-radius nhỏ khi một governance bị tổn hại) — đây là lý do giữ PK6.

⛔ **YÊU CẦU INTERFACE thay thế lên Governance (F10):** khi tạo proposal, Governance PHẢI tính
`spend_spec_hash` với ĐÚNG `instance_id` đích (commit target instance). Tính sai instance ⇒ proposal không
chi được ở instance nào. Đây là ràng buộc build-side của Governance (đã thay cho known-gap #1B cũ).

Lý do giữ PK6: entry well-formed đòi `governance_ref != #""` (R-WF); checklist onboarding §6 khuyến nghị
giá trị **riêng per-platform** (tách quyền, không còn vì replay-chéo).

**Hệ quả cho cấu trúc một platform (sau #1B đóng — KHUYẾN NGHỊ, không còn bắt buộc bởi replay):**
- Platform có **emergency bucket tách physical** (custody instance thứ hai — `Treasury/TECH.md §1`) NÊN
  trỏ `governance_ref` **khác** custody chính (tách quyền release; #1B đã khóa replay qua instance_id).
- Hai platform khác nhau (PhoenixKey vs OriLife) **nên** hai `governance_ref` khác nhau (tách quyền).

**Ranh giới quyền (KHÔNG lẫn):**
- `registry_authority` gác **niêm yết** (register/update entry). KHÔNG động value.
- `governance_ref` (riêng từng platform) gác **release value** ở custody của platform đó. KHÔNG động
  registry. Hai quyền **tách bạch hoàn toàn** — authority không chi được tiền, governance không niêm
  yết được platform.

---

## 6. Ba cửa onboarding (seed custody → register → integrate collect)

Một team onboard qua **ba cửa tuần tự**, mỗi cửa một ranh giới rõ:

### Cửa 1 — Seed custody (dựng Treasury instance)
Chạy `custody_seed` (Treasury) một lần: consume genesis UTxO, mint NFT authenticity (name=`instance_id`),
tạo custody UTxO đầu (value + sổ base-case đúng, seed guards S-CUT-0/S-LEDGER-1/S-ID-0/S-ACC-1 —
`Treasury/EXEC.md §16`). **Output:** `instance_id`, `custody_hash`, `seed_policy`. Đây là **kho** của
platform.

### Cửa 2 — Register (niêm yết vào Registry)
Authority ký `RegisterPlatform` (`registry_beacon` mint): mint beacon NFT(name=`platform_id`) + tạo
entry UTxO trỏ tới custody vừa seed (`instance_id/custody_hash/seed_policy/governance_ref/accepted/
cut_bps`, status=`Active`). **Output:** platform **discoverable**. Đây là **con trỏ** vào kho.

> **R-BIND — custody phải seed + submit TRƯỚC khi register.** Tx register PHẢI **reference** custody UTxO
> của cửa 1 (mang NFT authenticity `(seed_policy, instance_id)` Ở `Script(custody_hash)`). Vì vậy cửa 1
> không chỉ "chạy trước" mà phải **đã submit on-chain** (custody UTxO tồn tại để reference) trước cửa 2.
> Entry không trỏ được tới custody chưa tồn tại → không nói dối custody. (Vá an ninh — `Tech-Spec.md §3` R-BIND.)

### Cửa 3 — Integrate collect (nối app vào kho)
App của platform gọi `collectToTreasury(asset, amount, app_id, category)` của custody instance mình
(`Treasury/FEAT.md §2`). Định giá ở app (`amount` đã tính), Treasury split `cut` → bucket + receipt.
Đây là **luồng thu** thật — kho bắt đầu nhận value. Tích hợp ở **lớp touchable** của platform
(Frontend/SDK/mobile), KHÔNG đụng backend nội bộ platform (xem `Exec-Spec.md`).

> Ba cửa **tách bạch + tuần tự**: seed (có kho) → register (được thấy) → integrate (bắt đầu thu). Một
> team có thể dừng sau cửa 1 (kho riêng, không niêm yết) hoặc cửa 2 (niêm yết, chưa nối app). Cửa 3 là
> nơi LAMP/asset thật chảy về.

---

## 7. Phụ thuộc

- **Treasury** (repo LAMP — `Treasury/CONTRACT.md`) — nền custody/collect/release + `custody_seed`.
  Registry KHÔNG sửa, chỉ dùng lại. Registry on-chain **nay sống trong repo này** (`onchain/`:
  `platform.ak` + `registry_beacon.ak` + `registry.ak`); trước 2026-07-29 nó nằm chung cây
  `Treasury/onchain/` của repo LAMP — di chuyển sang đây KHÔNG đổi một bit compiled code, script
  hash giữ nguyên (xem `README.md` §Di chuyển).
- **Governance** (`Governance/VotingPower/`) — đích của `governance_ref` (cổng đồng thuận của từng platform).
  v1 chưa thật → `registry_authority` + `governance_ref` bootstrap bằng **committee multisig**, chuyển
  DAO khi Governance chạy (known-gap §5 + `Exec-Spec.md`).
- **Caller app:** PhoenixKey (Frontend/SDK), OriLife (mobile/SDK), team Cardano khác (open SDK). Mỗi
  caller là một platform tự seed custody + tự là caller `collectToTreasury` của instance mình.

---

## 8. Bất biến interface (KHÓA — mọi spec Registry phải khớp)

Mười một bất biến. Dưới đây là **chỉ mục ý định**, một dòng một cái. **Phát biểu hình thức, chứng
minh, và giới hạn** nằm ở [`Math-Spec.md`](./Math-Spec.md) — bản này KHÔNG chép lại.

| Mã | Ý định (một dòng) | Hình thức |
|---|---|---|
| **PK1** | Platform = (Treasury instance) + (entry Registry). Registry là con trỏ, KHÔNG giữ value. | Math §7 PK1 — T-CUSTODY |
| **PK2** | Beacon-per-platform dưới một policy chung; discover = quét policy. KHÔNG sổ trung tâm. | Math §7 PK2 — T-INDEP |
| **PK3** | Có kiểm duyệt: `registry_authority` ký mọi register/update. Gác **niêm yết**, KHÔNG gác **value**. | Math §7 PK3 — T-SEPARATE |
| **PK4** | Định danh **SÁU** field bất biến (v2 thêm `beacon_policy`). Đổi = platform mới. | Math §7 PK4 — T-ID6 |
| **PK5** | Rút niêm yết = đổi nhãn. Beacon chỉ bị đốt khi platform đóng hồ sơ đã `Retired`, và ADA của ô về cổng quản trị. | Math §7 PK5 — T-SUPPLY, T-RETURN |
| **PK6** | Mỗi platform một `governance_ref` RIÊNG — khuyến nghị tách quyền, không phải ràng buộc máy. | Math §7 PK6 |
| **PK7** | Kho là nguồn chân lý cho `(cut_bps, accepted_assets)`; entry là bản sao niêm yết. | Math §7 PK7 |
| **PK8** | Đăng ký buộc trỏ tới một kho **đang tồn tại** (R-BIND) — KHÔNG phải phép xác thực kho là thật. | Math §7 PK8, §14 L3 |
| **PK9** | `Retired` là trạng thái cuối của **đường Update**; v2 mở đường **di trú** cho hồ sơ Retired. | Math §7 PK9 — T-MIGRATE |
| **PK10** | `status` là NHÃN NIÊM YẾT, KHÔNG van khoá tiền. "Retired = quỹ đóng" là HIỂU NHẦM. | Math §7 PK10 — T-NOGATE |
| **PK11** | `app_id` / receipt CHƯA neo on-chain. VP/uy tín KHÔNG được tin `app_id` từ Collect. | Math §7 PK11, §14 L8 |

Thêm một định lý **mới của v2**, không mang mã PK: **T-CONSENT** — mọi thay đổi *không đảo ngược
được* (`→ Retired`, đổi `governance_ref`/`accepted_assets`/`cut_bps`, di trú) đòi **cả** chữ ký
authority **lẫn** đồng thuận quản trị của chính platform. `Active ↔ Paused` thì authority tự quyết,
vì nó đảo ngược được. (Math §7 T-CONSENT.)

> **Mô hình tin cậy khi định tuyến phí** và **bảng kẻ tấn công** trước đây nằm ở mục này, nay chuyển
> sang [`Math-Spec.md`](./Math-Spec.md) §6.2 và §8. Tóm một câu để không ai bỏ sót: đọc sổ **không
> đủ** để tin — phải kiểm trùng `platform_id`, đối soát kho thật, và kiểm `registry_authority` đã là
> multisig chưa.
