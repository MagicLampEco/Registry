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
(`asciiToHex`, `padHash28`, `ADA`, `lampAsset`, `lampNameFor`, `LOVELACE`, `NANOGIC`).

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

1. `applyCustody(compiledCode, custodyScriptParams({...}))` → script `custody`. Tham số gồm UTxO genesis và
   băm của datum genesis **đã che** `lamp_policy` và `stake` (`genesis_view` ở `custody_genesis.ak`
   của Treasury; băm datum thô là giao dịch gieo bị từ chối), nên lấy datum bằng
   `custodyGenesisDatumFor({ config, custodyGeneration, custodyPointerPolicy, lampPolicy, lampName })` **trước** bước này (có
   `genesisLedger` thì truyền cùng; hàm trả sổ đã sắp và bỏ dòng 0, đúng bản lên chuỗi); `onboardPlatform` dùng đúng datum đó. Một script giữ cả vai mint lẫn spend.
2. `seedPolicyId(custodyScript)` → `seed_policy`. Đây cũng chính là `custody_hash`.
3. `planSeed(custodyDatum, seedPolicy, reservedMinAda)` → kiểm gương `seedDatumOk` + dựng custody value
   (mint đúng 1 NFT authenticity `(seed_policy, instance_id)`).
4. `buildSeedTx(...)` → tx thật; submit bằng ví của bạn.
5. Chỉ với kho đời `asset-shards`: mở một shard cho mỗi tài sản ngoài ADA và LAMP bằng `OpenShard` của Treasury SDK.
   Danh sách ở `plan.shardsToOpen` (mục (d)). Chưa mở thì kho chưa nhận tài sản đó, dù hồ sơ đã kê.

Hai đời kho, chọn theo script kho bạn apply:

| `custodyGeneration` | Tài sản kho nhận | Lúc gieo |
|---|---|---|
| `single-utxo` | `accepted_assets` trong datum kho | kê đủ danh sách, tối đa 16 |
| `asset-shards` | két gốc giữ ADA (và LAMP qua `lamp_policy`), tài sản khác ở UTxO shard riêng | datum chỉ kê ADA; mở shard sau |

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
  custodyGeneration, // "single-utxo" | "asset-shards": đời của chính script đó (mục c)
  custodyPointerPolicy, // policy NFT con trỏ quản trị của KHO → CustodyDatum.governance_ref.
                     //   KHÁC config.governanceRef (script hash cổng đồng thuận → PlatformEntry)
  lampPolicy,        // policy LAMP của mạng → CustodyDatum.lamp_policy; bất biến sau khi seed
  lampName,          // tên token LAMP của mạng, từ lampNameFor(network); hồ sơ kê tên khác thì bị chặn
  seedPolicy,        // = seedPolicyId(custodyScript)  (mục c)
  createdEpoch,      // ô thời gian đăng ký — đọc cảnh báo tên trường ở `PlatformEntry` (platform.ak)
  timeBucketWindow,  // cửa sổ validity của tx đăng ký — R-EPOCH
  governanceProof,   // bằng chứng cổng quản trị của bạn chạy thật trong tx — R-GOVLIVE
  custodyOutRef,     // txHash#idx output custody bước (c) — điền SAU khi seed đã submit
});
```

Tám tham số `scripts`, `custodyGeneration`, `timeBucketWindow`, `governanceProof`, `planSeed`, `custodyPointerPolicy`,
`lampPolicy`, `lampName` đều **bắt buộc**. `lampPolicy` không phải 28 byte hex thì hàm ném `ONBOARD-LAMP`; `config.buckets`
rỗng, trùng id hoặc dùng khoang Treasury dành riêng thì ném `ONBOARD-BUCKETS`. `config.acceptedAssets` kê LAMP
dưới policy khác `lampPolicy`, hoặc kê đúng policy mà sai tên, thì cũng ném `ONBOARD-LAMP`. Tên token LAMP khác
nhau theo mạng, lấy bằng `lampNameFor(network)`. Token của bên khác trùng tên LAMP
cũng bị chặn, có chủ ý. `acceptedAssets` rỗng, kê trùng hoặc sai dạng thì ném `ONBOARD-ASSETS`. Mã đó cũng chặn danh sách quá 16 tài sản ở đời `single-utxo` (hồ sơ chứa được 32, kho chỉ nhận 16 lúc gieo) và danh sách không kê ADA ở đời `asset-shards` (két gốc luôn nhận ADA).
`custodyGeneration` thiếu hoặc lạ thì ném `ONBOARD-GENERATION`. Số khoang nhân số tài sản vượt trần dòng sổ của kho thì ném `ONBOARD-LINES`: kho vẫn gieo được nhưng không thu đủ mọi cặp khoang và tài sản. `seedPolicy` khác `custodyHash`, hoặc khác giá trị `planSeed` trả về, thì ném `ONBOARD-SEED`. Lỗi `SEED-*` là của chính `planSeed`: hay gặp nhất khi đời khai không khớp bản SDK Treasury đang tiêm. `instanceId` không phải hex của 1 đến 32 byte ném `ONBOARD-INSTANCE`; `cutBps` ngoài 0 đến 10000 ném `ONBOARD-CUT`; `genesisLedger` có dòng không phải ADA,
dòng âm, quá 20 dòng, hai dòng cùng khoang, dòng ở khoang Treasury dành riêng hoặc khoang không khai trong `buckets`, hoặc có dòng ADA mà `acceptedAssets`
không kê ADA thì ném `ONBOARD-LEDGER`. Datum kho luôn có `epoch = 0`, không lấy `createdEpoch`:
kho đếm cửa sổ từ gốc riêng của mạng, không từ mốc Unix. Hai con trỏ quản trị trùng nhau thì hàm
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
import { buildCollectFromEvents } from "./offchain/src/index.js";

const result = await buildCollectFromEvents({
  events,        // FeeEvent[] của bạn
  priceFn,       // PriceFn (mục b)
  buildCollectTx, // tiêm từ Treasury SDK
  txParams,      // tham số tx Treasury (custody UTxO, ví, ...) trừ items
});
```

Adapter gọi `priceFn` định giá → `CollectItem[]` → `buildCollectTx` của Treasury. Muốn chỉ lấy items
(không build tx, vd để test/kiểm): `eventsToCollectItems(events, priceFn)`.

## (f) Discover + đối soát TRƯỚC khi route phí

Trước khi tin một entry để route phí, đối soát với custody UTxO THẬT — discover chỉ đọc datum, KHÔNG đủ tin:

```ts
// Mỗi UTxO phải mang cả `scriptHash` lẫn `stakeCredential` (null = không có phần stake).
// Thiếu một trong hai, hoặc thiếu `registryScriptHash`, thì van tương ứng CHƯA ĐO và hàm từ chối.
const platforms = discoverPlatforms(utxos, beaconPolicy, { registryScriptHash });
const p = findPlatform(platforms, asciiToHex("YourPlatform"));
if (!p) throw new Error("không có trên sổ");

const route = safeToRouteFees(p, custodyUtxo);
if (!route.ok) { /* KHÔNG route phí; route.reasons nêu van nào chặn */ }

// Hồ sơ chỉ là bản sao: đọc cut_bps và accepted_assets thật từ datum kho.
// `generation` là đời của script kho; sai đời thì bộ giải mã ném và hàm trả `ok: false`.
const decode = (cbor) => custodyDatumFromCbor(cbor, generation);
const cmp = compareEntryWithCustodyDatum(p.entry, custodyUtxo, decode, {
  lampPolicy,                          // policy LAMP của mạng, từ cấu hình của bạn; KHÔNG đọc từ hồ sơ hay datum kho
  lampAssetName: lampNameFor(network),
  shards: {                            // chỉ cần khi kho đời asset-shards đã mở shard
    scriptHash: custodyShardHash,      // hash script `custody_shard`, từ bản triển khai của Treasury
    utxos: shardUtxos,                 // mọi UTxO có payment credential là script đó; hàm tự lọc theo NFT
    decodeShardDatum: shardDatumFromCbor,
    closedIndexes,                     // index đã đóng, tra từ lịch sử chuỗi
  },
});
if (!cmp.ok && !cmp.custody) { /* không tin được kho, hoặc chưa đo: KHÔNG route phí */ }
else if (!cmp.ok) { /* đọc cmp.reasons. "chưa đo được": thiếu lampAssetName hoặc shards, hồ sơ chưa chắc sai.
                       Lý do nêu "shard": đọc lại UTxO kho và shard rồi so lại, đừng bảo platform sửa hồ sơ.
                       Còn lại là hồ sơ lệch kho: dùng cmp.custody, báo platform cập nhật hồ sơ */ }
```

`safeToRouteFees` gộp bốn van: đối soát kho (NFT authenticity `(seed_policy, instance_id)` đúng 1 ở
`Script(custody_hash)`), trùng `platform_id`, ô nằm ngoài registry thật, ô ở biến thể địa chỉ có stake.
`custodyDatumFromCbor` lấy từ Treasury SDK. Luôn truyền `lampPolicy` và `lampAssetName`. Thiếu `lampPolicy`,
hoặc kho khai `lamp_policy` khác, thì hàm trả `ok: false` và không trả `custody`. Thiếu `lampAssetName` thì hàm trả
`ok: false` khi chỉ một bên kê LAMP, vì datum kho chỉ giữ policy LAMP, không giữ tên token.

Kho đời `asset-shards`: `cmp.custody.accepted_assets` chỉ có ADA, tài sản khác và UTxO nhận nó nằm ở `cmp.shards`.
Một UTxO là shard của kho này khi nó mang đúng một NFT có policy `custody_shard` và tên 32 byte gồm
`seed_policy` (28 byte đầu) nối index (4 byte cuối). Địa chỉ và datum không phải bằng chứng: ai cũng gửi được
UTxO tới đó, nên ô thiếu NFT ấy bị bỏ qua. Kho đã mở shard mà bạn chưa cấp `shards`, hoặc còn index chưa thấy, thì hàm
trả `ok: false` với lý do chưa đo, và không kết luận kho từ chối tài sản nào ngoài ADA: tài sản đó có thể nằm ở shard
bạn chưa đọc.

Shard nằm ở địa chỉ của kho với payment credential thay bằng `custody_shard`, phần stake giữ nguyên. Kho có stake thì
shard ở địa chỉ base mang stake đó: quét theo payment credential, hoặc lấy địa chỉ từ `shardAddress` của Treasury SDK. Chỉ
quét địa chỉ không stake thì sót shard và hàm báo thiếu.

---

## Tóm tắt vòng đời

```
copy _template.ts → viết Config + PriceFn          (a, b)
        │
        ▼
seed custody (planSeed/buildSeedTx) → SUBMIT       (c)  ← giữ txHash#idx; đời asset-shards: mở shard
        │
        ▼
register entry (onboardPlatform/planRegister)      (d)  ← authority ký, R-BIND
        │
        ▼
collect phí (buildCollectFromEvents)               (e)
        │
        ▼
discover + safeToRouteFees trước route             (f)
```

Tài liệu liên quan: `offchain/src/types.ts` (schema), `examples/` (mẫu thật),
`scripts/03_register_platform.ts` (deploy end-to-end), `CONTRACT.md` / `Tech-Spec.md` (đặc tả đầy đủ).
