# Onboarding một platform vào Registry

| Trường | Giá trị |
|---|---|
| Phiên bản | v1.0.1 |
| Tầng phạm vi | `L1` (hạ tầng / nền tảng) — tài liệu hướng dẫn, không phải một trong bốn spec |
| Người viết | Registry agent |
| Người duyệt | **chưa ai duyệt** |
| Cập nhật cuối | 2026-08-13 |

> Tệp này trước đây tên `ONBOARDING.md`. Đổi thành `onboarding.md` ngày 2026-08-13 cho khớp quy ước
> tên tệp (viết hoa toàn bộ chỉ dành cho từ viết tắt).

Hướng dẫn từng bước để bất kỳ đội Cardano nào đưa platform của mình vào hệ sinh thái MagicLamp:
mỗi platform có một Treasury custody instance riêng + một entry trong Registry on-chain.

Registry là **khuôn mẫu dùng chung**. Nó KHÔNG quyết economics của bạn. Bạn chỉ điền cấu hình
+ định giá; phần còn lại (schema, validator, gương off-chain, builder giao dịch, adapter) khuôn mẫu lo.

> ⚠️ **Mã off-chain đang được chuyển về repo này — đừng đoán, hãy kiểm.** Mọi đường dẫn `offchain/`,
> `examples/`, `scripts/` dưới đây có bản gốc ở repo
> [`MagicLampEco/LAMP`](https://github.com/MagicLampEco/LAMP), nhánh `main`, thư mục
> `PlatformKit/` (tên cũ của lớp đăng ký này). Ví dụ: `offchain/src/types.ts` đọc tại
> `https://github.com/MagicLampEco/LAMP/blob/main/PlatformKit/offchain/src/types.ts`.
> Phần on-chain (`onchain/`) thì đã ở repo này. Trạng thái thật của việc chuyển off-chain (đã vào git
> chưa, ở nhánh nào) đọc ở [`../DevStatus.md`](../DevStatus.md) — kiểm bằng
> `git log --oneline -3 -- offchain/`.

---

## Ranh giới: framework lo gì, bạn lo gì

| Framework cấp | Platform tự quyết |
|---|---|
| Schema datum/redeemer (`PlatformEntry`, `CustodyDatum`) + codec byte-perfect | `platform_id` / `instance_id` của bạn |
| Validator on-chain (registry_beacon, registry, custody) + gương off-chain (R-WF, R-BIND, U-ID, ...) | Pricing / tokenomics (PriceFn) — **định giá ở app, framework không quyết** |
| Builder tx: `planSeed`/`buildSeedTx`, `planRegister`, `planUpdateEntry`, `onboardPlatform` | Danh sách asset chấp nhận, các bucket kế toán, `cut_bps` |
| Adapter-interface thu phí: `eventToCollectItem`, `buildCollectFromEvents` | `governance_ref` của hồ sơ (cổng đồng thuận) và con trỏ quản trị của kho — hai giá trị khác nhau (`CONTRACT.md` §2) |
| Discover + đối soát: `discoverPlatforms`, `verifyEntryAgainstCustody` | Bucket kế toán của bạn |
| **Authority ký đăng ký** — một cổng CHUNG của cả hệ, không phải của riêng platform nào | — |

> Đọc kỹ dòng cuối bảng: `registry_authority` là **cổng chung của hệ**, ký mọi đăng ký để `platform_id`
> không trùng (bất biến PK3, `CONTRACT.md`). Đội đăng ký **không tự chỉ định** authority của mình — trường
> `registryAuthority` trong cấu hình chỉ là chỗ điền lại giá trị đã công bố. Nhầm chỗ này là hiểu sai
> chính cái van chống chiếm tên.

Nguyên tắc cố định:
- **Mỗi instance nên có `governance_ref` RIÊNG** — khuyến nghị mạnh để tách quyền chi giữa các platform,
  phòng thủ nhiều lớp. Đây **không còn là ràng buộc bắt buộc** (`CONTRACT.md` PK6); điều bắt buộc là
  cổng quản trị phải cam kết đúng `instance_id` của kho nó gác.
- **Authority đăng ký PHẢI là multisig/committee trước mainnet.** Hiện registry_beacon param 1 key-hash
  (single point of failure: 1 khoá rò = chiếm tên/onboard rác). Nâng lên native/Plutus multisig (M-of-N)
  hoặc DAO gate trước khi lên mainnet.
- **Định giá luôn ở app.** Framework chỉ nhận `amount` đã tính (BigInt, đơn vị nhỏ nhất) — Treasury
  KHÔNG định giá.

---

## (a) Copy template → viết PlatformConfig

```bash
cp examples/_template.ts examples/<your-platform>.ts
```

Mở file vừa copy, điền 3 phần (template đánh dấu "ĐIỀN" từng chỗ):

1. **Bucket map** — các khoang kế toán của custody (id bigint ổn định + nhãn). id khớp
   `CustodyDatum.ledger.category` + `CollectItem.category` on-chain. Đừng đổi nghĩa id sau khi đăng ký.
2. **PriceFn** — xem mục (b).
3. **`<your>Config(...)`** — trả `PlatformConfig`: `platformId`, `instanceId`, `acceptedAssets`,
   `buckets`, `cutBps` ∈ [0,10000], `governanceRef`, `msPerEpoch`, `reservedMinAda`,
   `registryAuthority`, `genesisRef`. Chi tiết từng field xem `offchain/src/types.ts` (`PlatformConfig`).

Tham khảo 2 ví dụ thật trong `examples/`: `phoenixkey.ts` (phí cố định theo sự kiện DID) và
`orilife.ts` (value-based theo loài/giá trị). **Đây là VÍ DỤ THAM CHIẾU — số liệu là minh hoạ.**

Helper generic dùng chung lấy từ lõi framework: `offchain/src/encoding.ts`
(`asciiToHex`, `padHash28`, `ADA`, `lampAsset`, `magicAsset`, `LOVELACE`, `NANOGIC`).

## (b) Viết PriceFn / collect-adapter

PriceFn dịch một `FeeEvent` của bạn → `PricedItem` (asset + amount + bucket đích cut):

```ts
export type PriceFn = (event: FeeEvent) => PricedItem | null;
```

- `amount` luôn **BigInt**, đơn vị nhỏ nhất (lovelace = ADA×10⁶, nanogic = MAGIC×10⁹, oildrop = LAMP×10⁶).
  KHÔNG dùng `Number` (chống overflow/làm tròn).
- Trả `null` = sự kiện KHÔNG thu phí qua adapter này (bị bỏ qua).
- **Framework trung lập với chính sách giá** — bạn tự quyết công thức (cố định / value-based / oracle).
  WIRE giá thật: đọc fee schedule + tỉ giá oracle của bạn, đừng hard-code production.

Định nghĩa `FeeEvent` / `PricedItem` ở `offchain/src/collectAdapter.ts`.

## (c) Seed Treasury custody (one-shot)

Trước khi đăng ký, custody instance phải tồn tại trên chain. Treasury SDK lo bước này:

1. `applyCustodySeed(compiledCode, genesisRef)` → custody_seed minting policy (apply UTxO genesis one-shot).
2. `seedPolicyId(custodySeed)` → `seed_policy` (NFT authenticity policy id).
3. `planSeed(custodyDatum, seedPolicy, reservedMinAda)` → kiểm gương `seedDatumOk` + dựng custody value
   (mint đúng 1 NFT authenticity `(seed_policy, instance_id)`).
4. `buildSeedTx(...)` → tx thật; submit bằng ví của bạn.

`onboardPlatform()` (mục (d)) tự gọi `planSeed` cho bạn và trả `OnboardPlan.seed` — bạn chỉ cần
`buildSeedTx` + submit, rồi **giữ lại `txHash#outputIndex` của output custody** (cần cho R-BIND ở (d)).

## (d) Đăng ký vào Registry (authority ký, R-BIND ép custody thật)

```ts
// Gói `@magiclamp/registry-kit` CHƯA phát hành lên npm và chưa khai điểm vào — nhập theo đường tệp.
import { onboardPlatform } from "./offchain/src/index.js";

const plan = onboardPlatform({
  config,            // PlatformConfig của bạn (mục a)
  planSeed,          // hàm dựng kho, tiêm từ Treasury SDK (mục c)
  scripts,           // RegistryScripts { registryAuthority, registryHash, beaconPolicy } —
                     //   ba giá trị sinh CÙNG MỘT lượt từ `applyRegistry` (scripts/config.ts);
                     //   đừng ghép tay: beaconPolicy phụ thuộc registryHash
  custodyHash,       // script hash custody.ak của bạn (đã apply)
  custodyPointerPolicy, // policy NFT con trỏ quản trị của KHO → CustodyDatum.governance_ref.
                     //   KHÁC config.governanceRef (script hash cổng đồng thuận → PlatformEntry)
  seedPolicy,        // = seedPolicyId(custodySeed)  (mục c)
  createdEpoch,      // ô thời gian đăng ký — đọc cảnh báo tên trường ở `PlatformEntry` (platform.ak)
  timeBucketWindow,  // cửa sổ validity của tx đăng ký — R-EPOCH
  governanceProof,   // bằng chứng cổng quản trị của bạn chạy thật trong tx — R-GOVLIVE
  custodyOutRef,     // txHash#idx output custody bước (c) — điền SAU khi seed đã submit
});
```

Năm tham số `scripts`, `timeBucketWindow`, `governanceProof`, `planSeed`, `custodyPointerPolicy` đều
**bắt buộc**, vì ràng buộc on-chain tương ứng là vô điều kiện. Hai con trỏ quản trị trùng nhau thì hàm
ném `ONBOARD-POINTER` trước khi gọi `planSeed`. `config.registryAuthority` phải trùng
`scripts.registryAuthority` — lệch thì hàm ném `ONBOARD-AUTH` **trước** khi gọi `planSeed`.

`onboardPlatform` trả plan 2 bước (`seed` rồi `register`) + tự kiểm mọi gương validator fail-fast:
- **R-WF** (`entryWellFormed`): entry well-formed (id/instance/custody/gov/seed khác rỗng, accepted khác rỗng,
  cut_bps ∈ [0,10000], status=Active).
- **R-NAME**: `entry.platform_id` == beacon NFT name.
- **R-BIND** (`verifyCustodyBinding`): tx đăng ký PHẢI reference custody UTxO mang đúng 1 NFT authenticity
  `(seed_policy, instance_id)` ở đúng `Script(custody_hash)`. → **custody phải seed + submit TRƯỚC** khi đăng ký.

Thứ tự BẮT BUỘC: **BƯỚC 1 (seed) submit trước → BƯỚC 2 (register)**. Đăng ký trước khi seed = entry trỏ
vào instance không tồn tại. `register` cần `registryAuthority` (trong config) **ký** tx (R-SIG).

Builder thuần (`planRegister`) trả datum + value map + redeemer cbor + required signer; deploy script của bạn
dựng tx thật từ plan. Mẫu end-to-end của bước đăng ký: `scripts/03_register_platform.ts`.

Cập nhật entry về sau: `planUpdateEntry(entryIn, changes, scripts, opts)`. Trường nào đổi được, đổi
cần những gì, trường nào bất biến — đọc bảng ở [CONTRACT.md](CONTRACT.md) PK4, không chép lại ở đây.
`scripts.beaconPolicy` phải trùng `entryIn.beacon_policy` (lệch thì ném `UPD-BEACON`), và `opts`
bắt buộc mang `valueIn`/`valueOut` (U-VALUE). `Retired` là trạng thái cuối, không hồi sinh
(U-TERMINAL).

## (e) Tích hợp collect (adapter → collectBuilder)

Khi app phát sinh sự kiện chịu phí, dịch sang CollectItem rồi build tx collect của Treasury:

```ts
import { buildCollectFromEvents } from "@magiclamp/platform-kit";

const result = await buildCollectFromEvents({
  events,        // FeeEvent[] của bạn
  priceFn,       // PriceFn (mục b)
  ...txParams,   // tham số tx Treasury (custody UTxO, ví, ...) trừ items
});
```

Adapter gọi `priceFn` định giá → `CollectItem[]` → `buildCollectTx` của Treasury. Muốn chỉ lấy items
(không build tx, vd để test/kiểm): `eventsToCollectItems(events, priceFn)`.

## (f) Discover + đối soát TRƯỚC khi route phí

Trước khi tin một entry để route phí, đối soát với custody UTxO THẬT — discover chỉ đọc datum, KHÔNG đủ tin:

```ts
const platforms = discoverPlatforms(utxos, beaconPolicy, { registryScriptHash });
const p = findPlatform(platforms, asciiToHex("YourPlatform"));

// Bắt buộc kiểm trước khi route phí:
const dups = findDuplicatePlatformIds(platforms);   // #2: authority lỗi → 2 entry trùng id
if (dups.size > 0) { /* từ chối / xử lý */ }
if (p?.foreignScript) { /* #3: beacon NFT nằm ngoài registry validator thật */ }

const ok = verifyEntryAgainstCustody(p!.entry, custodyUtxo);  // #6: gương R-BIND hậu kỳ
if (!ok.ok) { /* entry "nói dối" custody — KHÔNG route phí */ }
```

`verifyEntryAgainstCustody` kiểm: custody UTxO mang đúng 1 NFT authenticity `(seed_policy, instance_id)`
VÀ payment credential (script hash) == `entry.custody_hash`. Chỉ route phí khi đã verify.

---

## Tóm tắt vòng đời

```
copy _template.ts → viết Config + PriceFn          (a, b)
        │
        ▼
seed custody (planSeed/buildSeedTx) → SUBMIT       (c)  ← giữ txHash#idx
        │
        ▼
register entry (onboardPlatform/planRegister)      (d)  ← authority ký, R-BIND
        │
        ▼
collect phí (buildCollectFromEvents)               (e)
        │
        ▼
discover + verifyEntryAgainstCustody trước route   (f)
```

Tài liệu liên quan: `offchain/src/types.ts` (schema), `examples/` (mẫu thật),
`scripts/03_onboard_platform.ts` (deploy end-to-end), `CONTRACT.md` / `Tech-Spec.md` (đặc tả đầy đủ).
