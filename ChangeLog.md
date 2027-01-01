# ChangeLog — Registry

**Đây KHÔNG phải nhật ký phát hành theo phiên bản** (không theo Keep a Changelog, không theo SemVer).
Thứ ghi ở đây là **quyết định về đặc tả** — mà quyết định đặc tả không đi theo số phiên bản.

Quy tắc ghi: **mới nhất trên đầu; không bao giờ sửa dòng cũ**. Mỗi mục ba vế — **đổi gì · vì sao ·
cái gì gãy nếu ai đó đang bám bản cũ**. Vế ba là vế hay bị bỏ và là vế duy nhất người đọc cần.

**Cấm phát biểu hiện trạng ở đây** ("hiện đang…", "nay là…"). Hiện trạng nằm ở
[`DevStatus.md`](./DevStatus.md) — nơi duy nhất.

---

## 2027-01-02 — sổ tài nguyên: nhiều bên cùng trả cho một CID thì chia đều byte·giờ của mã 13 (luật chưa áp)

- **Đổi gì.** `Specs/Resource-Dictionary.md`, dòng mã 13, thêm luật khai vector: byte·giờ của một CID trong một cửa sổ tính bằng giờ chia đều cho các bên trả bằng phép chia số nguyên, phần dư chia mỗi bên 1 theo một thứ tự tất định, hạt giống lấy từ dữ liệu trên chuỗi có sau khi cửa sổ đóng. Phần của mỗi bên cộng vào tích luỹ của cặp. Bên trả đếm theo người giữ CID, không theo cặp; chỉ chia trong một mạng lưu trữ tính dung lượng của CID đúng một lần; hai bản ghim riêng thì không chia. Mục này công bố câu chữ, KHÔNG công bố ngày áp. Ngày áp phải có một mục riêng, viết khi có mã đếm kèm bài kiểm, mẫu đo thật, và lời giải cho năm điểm chưa chốt: bên vào hoặc rời giữa cửa sổ; trừ phần giá mã 3 đã gồm trước hay sau khi chia; độ dài và mốc gốc của cửa sổ; lượt có biên nằm giữa cửa sổ; bên khai lấy số bên trả từ đâu và bằng chứng nào cho số đó. RD-1 kê thêm loại luật này vào phạm vi của luật khai vector, và nói rõ mục công bố câu chữ ghi "chưa áp" thì không mở ngày áp; §4 và §5 (dòng *Lưu trữ NÓNG*) thêm điều kiện khi so lượng mã 13.
- **Vì sao.** Theo câu chữ cũ, mỗi cặp khai trọn byte·giờ của CID nó trả phí. `n` cặp cùng trả cho một bản lưu chung của một CID thì tổng khai gấp `n` lần byte·giờ của bản đó.
- **Cái gì gãy.** Không gì trước ngày áp: mọi cặp khai như cũ. Từ ngày áp, tích luỹ của cặp có CID nhiều cặp cùng trả tăng chậm hơn, nên `op_count` cộng dồn không cao hơn cách khai cũ, miễn là lời giải các điểm chưa chốt giữ tổng các phần không vượt byte·giờ đã lưu; theo RD-1, khoảng trước ngày đó không tính lại. Không mã nào được cấp, đổi nghĩa hay rút; validator không đổi.

## 2026-12-31 — sổ tài nguyên: mã 15–18 giữ nghĩa token thô, vector phải nêu model; sửa số mã của nhánh `MigrateEntry`

- **Đổi gì.**
  - `Specs/Resource-Dictionary.md` thêm §3.2.1: bốn mã 15–18 đếm token thô, không quy đổi theo model tham chiếu. Luật khai vector mới: vector mang các mã này phải nêu model đã chạy, mỗi model một vector. Khuôn vector ở §4 thêm trường `model` và `unreported`, cùng phép kiểm thứ tư. Hai điểm ghi là chưa chốt: cách làm tròn về 1000 token, và cách ghi một lượt gọi hai model. Thêm bảng đọc `usage` của OpenAI và Gemini, và luật cho loại token API không báo hoặc báo một phần. Mã khác 15–18 chỉ khai ở một vector của dịch vụ. §4.1 ghi `unreported` là lời khai: ghi sai là khai sai sự thật.
  - §5 thêm dòng *Phí gọi model theo bảng giá từng model*: chưa cấp số, kèm bốn điều kiện.
  - §3.2 và §4.1 còn gọi bốn mã này bằng số cũ 5–8; nay ghi 15–18.
  - `Specs/Tech-Spec.md` ghi 16 mã ở nhánh `MigrateEntry` (trước ghi 15 ở sơ đồ và tiêu đề §4.2), sơ đồ thêm `M-FORWARD`. `tests/constraintCrosswalk.test.ts` so số mã và danh sách mã trong đặc tả với validator.
  - `FireTry.md` viết tên chiến dịch là "Thử lửa".
- **Vì sao.** Tỷ lệ quy đổi giữa các model là tỷ lệ giá. Đưa nó vào đơn vị thì nghĩa của mã đổi mỗi lần bảng giá đổi, trái RD-1. Số 5–8 nay mang nghĩa khác (mã 8 là `did.transfer`), nên ví dụ cũ trỏ sai mã.
- **Cái gì gãy.** Chưa hồ sơ nào gãy: luật nêu model có hiệu lực khi hồ sơ đăng ký có ô khai vector, từ lúc đó vector mang mã 15–18 mà thiếu `model` là khai thiếu. Bên nào khai mã 15 bằng nguyên số đầu vào của OpenAI hoặc Gemini thì đang đếm phần đệm hai lần. Bên nào tạo đệm Gemini bằng lệnh riêng mà không khai mã 17 thì từ lúc luật có hiệu lực là khai thiếu. Không mã nào được cấp, đổi nghĩa hay rút; validator không đổi.

## 2026-12-29 — SDK đọc và gieo được kho Treasury cả hai đời: `single-utxo` và `asset-shards`

- **Đổi gì.**
  - `compareEntryWithCustodyDatum` nhận thêm `shards`. Kho đời `asset-shards` thì tập tài sản là của két gốc cộng tài sản từng shard. Shard được nhận theo NFT (policy `custody_shard`, 28 byte đầu tên bằng `seed_policy`), không theo địa chỉ hay datum. Kết quả có thêm `shards`.
  - `onboardPlatform` và `custodyGenesisDatumFor` nhận thêm `custodyGeneration` bắt buộc. `OnboardPlan` có thêm `shardsToOpen`. Mã lỗi mới: `ONBOARD-GENERATION`, `ONBOARD-LINES`. `ONBOARD-SEED` chặn thêm `seedPolicy` khác `custodyHash`; `ONBOARD-ASSETS` chặn thêm danh sách không kê ADA ở đời `asset-shards`.
  - `planRegister` và `planUpdateEntry` chặn hồ sơ kê trùng tài sản (`REG-ASSETS`, `UPD-ASSETS`).
  - `scripts/03_register_platform.ts` đọc thêm biến `CUSTODY_GENERATION`.
  - E2E Preprod thêm A-M18 (đích di trú là script đang làm `app_signer`) và S13 đến S15 (trùng tên ở hai đời registry).
- **Vì sao.** Treasury tách tài sản ngoài ADA và LAMP ra UTxO shard, datum két gốc chỉ còn kê ADA. Phép so cũ đọc một kho như vậy sẽ báo mọi hồ sơ nhiều tài sản là lệch, và datum gieo theo khuôn cũ bị `planSeed` mới từ chối. Kho đời cũ vẫn chạy nên phải đọc được cả hai.
- **Cái gì gãy.** Lời gọi `onboardPlatform` hoặc `custodyGenesisDatumFor` không truyền `custodyGeneration` thì ném `ONBOARD-GENERATION`. Chạy `03` với `TREASURY_SDK` mà không đặt `CUSTODY_GENERATION` thì dừng. Số khoang nhân số tài sản vượt trần dòng sổ thì ném `ONBOARD-LINES`, trước đây gieo được. Hồ sơ kê trùng tài sản trước đây dựng được, từ bản này bị chặn ở SDK; validator không đổi.

## 2026-12-28 — `compareEntryWithCustodyDatum` đối chiếu `lamp_policy` của kho với mạng

- **Đổi gì.** Hàm nhận thêm `lampPolicy` (policy LAMP của mạng). Kho khai `lamp_policy` khác thì trả `ok: false`; không cấp hoặc cấp sai dạng cũng trả `ok: false` với lý do "chưa đo". Cả hai ca không trả `custody`. Datum kho do `custodyGenesisDatumFor` dựng chỉ chép bốn trường của dòng sổ, không mang theo thuộc tính lạ của bên gọi. Năm bản `normHex` trong SDK gom về một bản ở `encoding.ts`, nhận cả tiền tố `0X` hoa.
- **Vì sao.** `lamp_policy` nằm trong datum do người gieo kho tự khai. Hồ sơ và kho cùng kê một token giả thì hai danh sách trùng khít và hàm trả `ok: true`.
- **Cái gì gãy.** Lời gọi không truyền `lampPolicy` luôn nhận `ok: false`. Hex có tiền tố `0X` hoa được hiểu như `0x` ở mọi hàm SDK dùng `normHex`: `onboardPlatform` với `instanceId` là `0Xab` trước đây ném `ONBOARD-INSTANCE`, từ bản này dựng kho với `ab`. Validator không đổi.

## 2026-12-28 — sổ tài nguyên ghi đơn vị "giao dịch neo riêng"; cập nhật số liệu VeData và đường tệp Glint

- **Đổi gì.** `Specs/Resource-Dictionary.md` §5 thêm dòng *Giao dịch neo riêng*: neo tức thì vẫn khai mã 2 cho CID, phần phí giao dịch đo bằng đơn vị khác, đếm giao dịch bất kể chở mấy CID, chưa cấp số. Mục mã 11 và dòng *Tách `VERIFY_PROOF`* dùng số của VeData bản v0.6.0 (lệch khoảng 25 lần, trước ghi 53 lần) và dẫn theo số mục. `REGISTRATION-STANDARD.md` ghi đường mới `Specs/Glint-Math.md` của kho Glint.
- **Vì sao.** RD-1 cấm mã thứ hai đếm CID, RD-4 cấm gộp hai mức chi phí vào một số; tách theo giao dịch thì cả hai cùng giữ được. Số cũ của VeData đã được bên đó thay.
- **Cái gì gãy.** Không gì. Không mã nào được cấp, đổi nghĩa hay rút.

## 2026-12-27 — SDK so hồ sơ với datum kho; datum kho đủ 11 trường; van chưa đo thì từ chối

- **Đổi gì.**
  - Thêm `compareEntryWithCustodyDatum`: so `cut_bps` và `accepted_assets` của hồ sơ với datum kho, sau khi `verifyEntryAgainstCustody` đạt. Bộ giải mã datum tiêm từ Treasury SDK.
  - `onboardPlatform` dựng datum kho đủ 11 trường của Treasury (`MagicLampEco/LAMP@79e25135`). Thêm tham số bắt buộc `lampPolicy`, mã lỗi `ONBOARD-LAMP` và `ONBOARD-BUCKETS`. `ONBOARD-POINTER` chặn thêm con trỏ kho trùng `lampPolicy`.
  - Datum kho do `onboardPlatform` dựng ghi `epoch = 0`, trước đây ghi `createdEpoch`. Thêm `custodyGenesisDatumFor` trả đúng datum đó để băm trước khi apply script kho.
  - `ONBOARD-LAMP` chặn thêm hồ sơ kê LAMP dưới policy khác `lampPolicy`; `ONBOARD-BUCKETS` chặn hai khoang Treasury dành riêng.
  - Tên token LAMP trong SDK và hồ sơ mẫu mang nhãn CIP-68 và theo mạng: `LAMP_NAME`, `TLAMP_NAME`, `lampNameFor`. Trước đây là chữ `LAMP` trần. `lampAsset` nhận thêm tên; ba hàm dựng hồ sơ mẫu và hai hàm giá mẫu nhận thêm `lampName` bắt buộc.
  - Thêm mã lỗi `ONBOARD-ASSETS` (danh sách tài sản rỗng, quá 16, kê trùng hoặc sai dạng), `ONBOARD-INSTANCE` (`instanceId` không phải hex của 1 đến 32 byte), `ONBOARD-CUT` (`cutBps` ngoài 0 đến 10000) và `ONBOARD-LEDGER` (sổ genesis có token, dòng âm, quá 20 dòng, trùng khoang, dòng ở khoang Treasury dành riêng hoặc khoang không khai, hoặc dòng ADA khi hồ sơ không kê ADA).
  - `onboardPlatform` và `custodyGenesisDatumFor` nhận thêm `lampName` bắt buộc; hồ sơ kê tên LAMP của mạng khác bị chặn. Sổ genesis trong datum để băm được sắp và bỏ dòng 0, trùng bản `planSeed` ghi lên chuỗi.
  - Bỏ `magicAsset`, `MAGIC_NAME` và biến `MAGIC_POLICY_ID`: MAGIC là số trong datum két, không phải token, nên không hồ sơ nào nhận được nó. Hồ sơ mẫu PhoenixKey chỉ kê ADA và LAMP.
  - `safeToRouteFees` trả `ok: false` khi van script lạ hoặc van biến thể stake chưa được đo. `stakeCredential` là chuỗi rỗng thì tính là chưa đo.
  - Neo `tệp:dòng` nội bộ trong đặc tả và chú thích mã đổi sang tên hàm hoặc mã ràng buộc.
- **Vì sao.** `planSeed` của Treasury ném `SEED-007` với datum thiếu `lamp_policy`, nên đường đăng ký kèm seed không dựng được kho. `safeToRouteFees` coi cờ vắng mặt là đã qua: bên gọi quên `registryScriptHash` vẫn nhận `ok: true` với ô ở script lạ. Kho đòi cửa sổ hiện tại không nhỏ hơn `datum.epoch`, đếm từ gốc riêng của mạng; `createdEpoch` đếm từ mốc Unix nên lớn hơn hàng nghìn, và kho gieo với giá trị đó không chi được trong hàng chục năm.
- **Cái gì gãy.**
  - Hồ sơ kê LAMP bằng tên trần `4c414d50` trỏ tới token không tồn tại; `onboardPlatform` ném `ONBOARD-LAMP`.
  - Lời gọi `onboardPlatform` không có `lampPolicy` hoặc `lampName` không qua được typecheck và ném `ONBOARD-LAMP`.
  - Mã gọi `magicAsset`, `MAGIC_NAME`, hoặc truyền `magicPolicy` cho hồ sơ mẫu PhoenixKey không qua được typecheck.
  - Kiểu `CustodyDatum` có thêm bốn trường, `consumed_proposals` đổi kiểu phần tử; `PlanSeedFn` nhận `CustodyGenesisDatum`.
  - Bên gọi `safeToRouteFees` phải quét bằng `discoverPlatforms` có `registryScriptHash`, với UTxO mang đủ `scriptHash` và `stakeCredential`.
  - Validator không đổi hành vi, chỉ đổi chú thích.

## 2026-12-26 — `ONBOARD-POINTER` chặn con trỏ kho trùng `app_signer` dạng Script

- **Đổi gì.** `onboardPlatform` ném `ONBOARD-POINTER` khi `custodyPointerPolicy` bằng hash của `config.appSigner` dạng `Script`. Dạng `VerificationKey` trùng byte thì không ném. Thêm `FireTry.md`: hướng dẫn dựng bản thử trên Preprod cho người ngoài.
- **Vì sao.** Con trỏ kho là policy NFT con trỏ quản trị; script ký vận hành của app là một hash đã mang nghĩa khác. Datum kho không sửa được sau khi lên chuỗi, nên khai nhầm phải hỏng trước bước seed.
- **Cái gì gãy.** Bên gọi nào đang truyền cùng một script hash cho `custodyPointerPolicy` và `appSigner` dạng `Script` sẽ nhận lỗi ở `onboardPlatform` thay vì dựng ra kho. Validator không đổi, hai script hash không đổi.

## 2026-12-25 — đóng hồ sơ đã Retired: đốt beacon, trả ADA về cổng quản trị

- **Đổi gì.**
  - `registry` thêm nhánh `CloseEntry` (constr 2), sáu mã `C-RETIRED`, `C-GOV`, `C-SINGLE`, `C-NFT`, `C-BURN`, `C-RETURN`. Chỉ hồ sơ `Retired` đóng được, chỉ cần đồng thuận của `governance_ref`, không cần authority. Lovelace ròng vào `Script(governance_ref)` phải đủ toàn bộ lovelace của ô hồ sơ.
  - `registry_beacon` thêm nhánh `BurnBeacon` (constr 1), mã `R-BURN`: đúng một token, đúng −1.
  - `C-BURN` và `R-BURN` cùng đòi không ô ra nào còn mang beacon vừa đốt, để hai ô trùng `platform_id` ở hai đời registry không đóng chung một khoản trả.
  - PK5 đổi: trước đây cấm đốt beacon, nay beacon bị đốt khi đóng hồ sơ. `T-SUPPLY` viết lại, thêm `T-RETURN`.
  - SDK thêm `planCloseEntry`. Đồng thuận bằng withdrawal thì người gọi phải khai `governanceSpendable: true`, thiếu thì ném `CLS-SPENDABLE`.
  - Chuẩn đăng ký §5 thêm bước tra lịch sử mint của `(beacon_policy, platform_id)` trước khi ký.
  - Tổng mã ràng buộc: 50 lên 57.
- **Vì sao.** Mỗi hồ sơ `Retired` khoá khoảng 2 ADA không ai lấy lại được. Không đòi authority ở bước đóng, vì authority đã ký lúc Retire và mất khoá authority thì không được làm kẹt ADA của platform.
- **Cái gì gãy.**
  - Script hash cả hai validator đổi: `registry` `ebc8b8e9…` thành `1aa8057c…`, `registry_beacon` (chưa áp tham số) `c8c78a56…` thành `df2b08c5…`. Chưa có bản triển khai chính thức nên không hồ sơ nào phải di trú.
  - `RegistryRedeemer` và `RegistryBeaconRedeemer` thêm constructor ở cuối. Bộ giải mã chỉ biết hai nhánh cũ sẽ gặp constr lạ.
  - Ai dựa vào "beacon còn sống thì `platform_id` chưa bị cấp lại" phải đổi cách kiểm: tên đã đóng không còn token, phải tra lịch sử mint.
  - Quét ô đang sống không còn thấy hồ sơ đã đóng.

## 2026-12-25 — di trú chặn năm đích chết và nhận trường nối đuôi; tách con trỏ kho khỏi `governance_ref`

- **Đổi gì.**
  - `M-DEST`: `new_registry_hash` trùng `beacon_policy`, `custody_hash`, `seed_policy`, `governance_ref` hoặc `app_signer` dạng Script của hồ sơ vào thì bị từ chối (`migrate_destination_distinct` trong `platform.ak`). Off-chain soi cùng luật ở `planMigrateEntry`, mã `MIG-DEST`.
  - `M-FORWARD`: nhánh `MigrateEntry` đọc 13 trường đầu của datum đích theo vị trí và cho phép trường nối ở đuôi (`entry_from_migrated`). Cửa đúc và `UpdateEntry` vẫn đòi khớp đúng 13 trường.
  - `onboardPlatform` nhận tham số bắt buộc `custodyPointerPolicy` (policy id của NFT con trỏ quản trị) và ghi nó vào `governance_ref` của datum kho. `config.governanceRef` (script hash cổng đồng thuận) chỉ đi vào hồ sơ. Khai trùng nhau, trùng `custodyHash`, `seedPolicy`, `registryHash` hay `beaconPolicy`, hoặc sai 28 byte thì ném `ONBOARD-POINTER`. Đặc tả, chuẩn đăng ký và mẫu hồ sơ ghi rõ đây là hai giá trị khác nhau.
  - Tổng mã ràng buộc trong `Specs/Tech-Spec.md`: 49 lên 50.
  - `scripts/04_e2e_preprod.ts` thêm ca di trú (đích là registry thứ hai), bàn giao cổng quản trị, hồ sơ không kho, giả chủ, mint chéo, ghi đè dòng đã thu hồi, ô hồ sơ giả; đọc lại sổ sau khi gửi.
- **Vì sao.** Năm hash nằm sẵn trong hồ sơ đều không phải registry, hồ sơ tới đó là mất beacon vĩnh viễn. Khớp đúng số trường ở nhánh di trú khiến lược đồ sau không thêm được trường nào mà vẫn đưa hồ sơ cũ sang được. Kho của LAMP so `governance_ref` trong datum với policy con trỏ (MagicLampEco/LAMP#399), nên bộ dựng ghi script hash vào đó là dựng ra một kho không bao giờ chi được.
- **Cái gì gãy.**
  - Script hash `registry` đổi (`f4fc7341…` thành `ebc8b8e9…`); policy beacon sau khi áp tham số đổi theo vì nó nhận `registry_hash`. Mã `registry_beacon` chưa áp tham số không đổi. Chưa có bản triển khai chính thức nên không hồ sơ nào kẹt.
  - Bên gọi `onboardPlatform` phải truyền thêm `custodyPointerPolicy`; TypeScript báo lỗi biên dịch khi thiếu.
  - Kho đã dựng thử bằng bộ cũ không chi được, phải dựng lại.
  - Trường nối đuôi không được validator cũ kiểm. Bên ký di trú phải so hash đích và số trường với blueprint của bản mới: gửi datum 14 trường tới một registry đọc 13 trường thì ô kẹt.

## 2026-12-22 — E2E Preprod có hạn chờ xác nhận, đọc đúng lỗi thẩm định của Cnode, tự so đối chứng mint (#54)

- **Đổi gì.**
  - `scripts/04_e2e_preprod.ts` chờ mỗi tx khoảng 10 phút ở cả hai khuôn cổng, quá hạn ném `TX-CONFIRM-TIMEOUT` kèm hash (`scripts/txConfirmation.ts`). HTTP 429/5xx và lỗi mạng là lỗi tạm, hỏi lại; dáng trả lời lạ thì ném.
  - Bộ đọc phán quyết node tách ra `scripts/nodeEvaluation.ts`, đọc cả `ScriptFailures` lẫn `CnodeOgmiosV6Error`. Bỏ trần 600 ký tự; đoạn bị cắt ghi rõ số ký tự.
  - Bản ghi kết quả thêm `nodeFailures` ở từng bước và `mintIsolation` cho cặp A-R13/A-R13c.
  - Chú thích `.github/workflows/kiem-ho-so.yml` ghi kết quả đo mục 3 của #53: một lượt duyệt chạy PR fork không phủ commit đẩy sau đó. Logic workflow không đổi.
- **Vì sao.** `awaitTx` của lucid không có hạn, một tx rớt khỏi mempool làm script treo mãi. Trần 600 ký tự cắt mất validator thứ hai nên đối chứng A-R13c không kết luận được.
- **Cái gì gãy.** Lượt `--submit` qua cổng khuôn blockfrost thoát 1 khi `mintIsolation` không ra `isolated`, kể cả khi mọi bước đúng kỳ vọng. Mã on-chain và script hash không đổi.

## 2026-12-22 — chuẩn đăng ký ghi biến thể `SignerSet` của Mint-Authority Registry

- **Đổi gì.** `REGISTRATION-STANDARD.md` §2.2 thêm một đoạn kê năm biến thể của kiểu `Authority` ở sổ phát hành token của LAMP, gồm `SignerSet { policy }` = Constr 4 [Bytes].
- **Vì sao.** LAMP thêm biến thể thứ năm ở MagicLampEco/LAMP#382 (`2a52b44e`). Đội đi đường `TK-2` đọc chuẩn này trước khi tới sổ đó.
- **Cái gì gãy.** Không mã nào trong repo này đổi. Bên nào tự giải mã `Authority` theo danh sách đóng 0..3 phải thêm Constr 4.

## 2026-12-21 — đóng ba chỗ còn mở của #53, vá con trỏ TigerAgent, gỡ một nhãn `[NEEDS-EVIDENCE]` theo bằng chứng Feecover

- **Đổi gì.**
  - (A) `OVERVIEW.md` (ba chỗ chữ "hệ token") và `Registrations/README.md` (gạch "Chỉ trục hệ token") ghi rằng tên trục giữ chữ `token` cho gọn: LAMP và RING là token, MAGIC là số kế toán trong datum vault, trỏ về `REGISTRATION-STANDARD.md` §2.2. Chỗ nói về LAMP không đổi.
  - (B) `Specs/Resource-Dictionary.md`: RD-5 thêm luật cho số của mã tài nguyên cấp trong khe (2026-12-01 tới ngày áp thực tế) mà chưa đủ (a)(b): cùng nhóm với 9, 11, 14–19 — số không bị rút (luật bia mộ), từ ngày áp không được thêm dòng giá mới, sổ không kê là đã đạt (a)(b); dòng giá đã lên chuỗi trong khe vẫn xử theo RD-2 (*Khe*), không đổi. "Ghi nhận, chưa cấp số" chỉ là trạng thái của đề xuất chưa có số. RD-2 (*Khe*) thêm một câu trỏ sang RD-5.
  - (C) Chú thích `.github/workflows/kiem-ho-so.yml` ghi: tài liệu GitHub không nói rõ một lượt duyệt chạy workflow cho PR fork có phủ commit đẩy sau đó không (đo 2026-12-21, hai URL, cách đo bằng PR fork thật). Không đổi logic workflow.
  - (D) `Specs/Resource-Dictionary.md`: con trỏ `TigerAgent/Spec/agent-as-a-service/AaaS-3-reward-as-service.md:132` đổi thành `TigerAgent/Specs/private/agent-as-a-service/AaaS-3-reward-as-service.md:132` (kho TigerAgent dời tệp, PR #10 kho `TigerAgent/Specs`, gộp `799e988`, nội dung không đổi). Dòng 132 vẫn là `PricingSpec` với `per-compute-unit`.
  - (E) `REGISTRATION-STANDARD.md`: gỡ `[NEEDS-EVIDENCE]` ở câu "máy chủ có luôn gửi lượt genesis qua `checkTx` hay không" (đoạn trần tốc độ/chi phí genesis), thay bằng chuỗi gọi `signFeePortion` → `signLocked` → `evaluateLocked` → `checkTx` ở `PhoenixKeyDID/Feecover@f21cd7a`, ngoại lệ duy nhất là ký lặp (`resignSameBody`). Cùng bằng chứng đó trả lời nhãn ở đoạn chi phí ("nó có ép lên lượt genesis hay không"); nhãn ấy cũng gỡ. Các `[NEEDS-EVIDENCE]` khác giữ nguyên.
- **Vì sao.** (A) Chữ "hệ token" không kèm giải thích khiến người đọc `OVERVIEW.md` hiểu MAGIC là token, trái §2.2. (B) RD-5 phủ cả việc cấp số nhưng đoạn *Khe* chỉ xử dòng giá; chọn nhóm 9, 11, 14–19 vì đó là tiền lệ sẵn có, khả hồi nhất, và không chạm câu hỏi chặn hay gỡ dòng lên trong khe mà chủ dự án chưa quyết. (C) Cài đặt `all_external_contributors` chỉ là hàng rào đủ khi biết duyệt có phủ commit sau hay không. (D) Con trỏ chết sau khi kho kia dời tệp. (E) Thư Feecover fc1220rg-a nêu bằng chứng, kiểm lại bằng `git grep` ở sha đã neo.
- **Cái gì gãy.** Không có hồ sơ, hash hay mã nào đổi. Bên nào đọc `[NEEDS-EVIDENCE]` ở hai câu genesis làm lý do để coi trần L7/L8 không áp lên genesis thì đọc sai: lượt tới cửa ký của Feecover chịu cả hai, trừ ký lặp. Bên nào tính một mã tài nguyên cấp số trong khe là đã đạt RD-5 thì sai: số đó chỉ giữ chỗ cho tới khi đủ (a)(b).

## 2026-12-19 — `app_signer` không được trỏ script nội bộ của Registry; bộ quét off-chain trả ô không đọc được (issue #48)

- **Đổi gì.**
  - `app_signer = Script(h)` bị từ chối khi `h` là `beacon_policy`, `custody_hash` hoặc `seed_policy` của chính hồ sơ (`app_signer_valid` trong `platform.ak`; cùng ba hash mà `governance_ref_distinct` loại), và khi `h` là script hash của chính validator `registry` (cửa đăng ký `R-SIGNSELF` ở `registry_beacon`; cửa cập nhật `U-SIGNSELF-OUT`; cửa di trú `M-SIGNSELF-OUT` chặn cả hash registry cũ lẫn mới). Off-chain soi cùng luật: `appSignerValid(entry)`, `appSignerNotScript`, mã lỗi `REG-SIGNSELF` / `UPD-SIGNSELF-OUT` / `MIG-SIGNSELF-OUT`.
  - Bảng §2 của `Specs/CONTRACT.md` có thêm hai dòng `substrate_flags`, `app_signer`. `Specs/Tech-Spec.md`: tổng mã ràng buộc đếm lại từ mã (17 R + 1 S + 16 U + 15 M = 49; con số 44 cũ đã thiếu `R-CAP`, `R-GOVDIST` từ trước); một phần neo số dòng đổi sang neo theo tên, các neo `registry_beacon.ak` bị lần chèn R-SIGNSELF làm dời được dời theo. Các neo `(:NNN)` của `registry.ak` và `util.ak` CHƯA đổi, nhiều neo đã trôi từ trước mục này. `REGISTRATION-STANDARD.md` §2.7 nêu luật loại trừ.
  - `offchain/src/registryQuery.ts` có thêm `scanRegistry(utxos, beaconPolicy, opts)` trả `{ platforms, skipped }`: ô mang beacon mà không đọc được (QUERY-001…004, lỗi giải mã như `RDATUM-021`) vào `skipped` kèm mã. `discoverPlatforms` giữ nguyên chữ ký và hành vi.
- **Vì sao.** `registry` và `custody` chỉ có `spend`, `registry_beacon` và `custody_seed` chỉ có `mint`, tất cả `else fail` — không nhánh withdraw. `app_signer = Script(h)` được chứng minh bằng một withdrawal từ `h`, nên trỏ vào bốn script này là khai một khoá không bao giờ ký được: app chết mà cửa nộp vẫn nhận. Lỗi theo hướng đóng, gỡ được bằng một lần xoay khoá có đồng thuận, nhưng không nên lọt. Bộ quét cũ bỏ ô không đọc được mà không báo: sau một lần đổi lược đồ, hồ sơ đời cũ biến mất khỏi kết quả và bên route phí tưởng đó là trọn sổ.
- **Cái gì gãy.**
  - Script hash `registry` và `registry_beacon` đổi lần nữa. Chưa deploy mạng nào nên không hồ sơ nào kẹt.
  - Hồ sơ khai `app_signer` là script nội bộ Registry hoặc script kho của chính nó bị từ chối ở mọi cửa; chưa có hồ sơ nào như vậy.
  - `appSignerValid` đổi chữ ký từ `(a: AppSigner)` sang `(e: PlatformEntry)`. Bên gọi kiểu cũ: TypeScript lỗi biên dịch; JavaScript ném `TypeError` vì `e.app_signer` là `undefined`. Sửa: truyền cả hồ sơ.
  - Bên gọi `discoverPlatforms` không gãy. Bên nào muốn biết sổ có ô không đọc được phải chuyển sang `scanRegistry`.

## 2026-12-01 — thêm `app_signer` vào `PlatformEntry` (trường thứ 13, vị trí 12)

- **Đổi gì.** `PlatformEntry` có thêm trường `app_signer : Credential` (`cardano/address`: `VerificationKey(hash)` = Constr 0 | `Script(hash)` = Constr 1), nối vào ĐUÔI sau `substrate_flags`, vị trí 12 (đếm từ 0). Lược đồ từ 12 lên 13 trường (12 → 13).
  - Nghĩa: khoá ký vận hành của app. Bên ngoài đòi chữ ký của nó: `VerificationKey` ⇒ hash có trong `extra_signatories`; `Script` ⇒ có withdrawal từ `Script(hash)`. Registry KHÔNG kiểm chữ ký này; chỉ giữ lời khai và ép hình dạng.
  - Ràng buộc: bắt buộc cho cả hai hạng hồ sơ (có kho / không kho); hash bên trong đúng 28 byte (`script_hash_len`), đặt trong `mutable_fields_valid` ⇒ phủ cả ba cửa R-WF, U-MUT, M-MUT.
  - Quyền đổi: vào `governed_fields_changed` (nhóm nay NĂM trường) ⇒ đổi khoá = authority ký VÀ đồng thuận `governance_ref`, không thêm cơ chế trễ. Nhánh hồi sinh phủ sẵn nhờ phép so cả bản ghi của `pure_revive`; hồi sinh kèm đổi `app_signer` không còn là hồi sinh thuần. KHÔNG nằm trong `identity_preserved` (xoay khoá được).
  - Off-chain: `AppSigner` (`{ kind: "VerificationKey" | "Script"; hash }`), `PlatformConfig.appSigner` bắt buộc, `EntryChanges.app_signer`, `appSignerValid` / `sameAppSigner`, `PLATFORM_ENTRY_FIELDS` = 13; bộ giải mã NÉM khi hình dạng lạ (`RDATUM-040/041/042`).
  - `spec_version` giữ 2: chưa deploy mạng nào nên đổi script hash không phải di trú.
- **Vì sao.** Bên MAGIC yêu cầu: validator `MintEngage` dự kiến gắn mỗi lượt Engage vào một app qua reference input mang beacon Registry của app đó, và đòi chữ ký của khoá ký app. Phía MAGIC chưa có mã đọc trường này; hình dạng chữ ký là đề xuất của Registry, chờ bên MAGIC chốt. Khoá đó phải nằm ở sổ để bên đọc lấy được từ chính hồ sơ. Không thêm trường DID chủ app: sổ này đăng ký tài nguyên, DID là hệ quả của đăng ký, không phải một trường.
- **Cái gì gãy.**
  - Bên nào giải mã `PlatformEntry` theo 12 trường sẽ bị từ chối: phép ép kiểu mềm của Aiken kiểm khớp đúng arity, nên datum 12 trường và 13 trường không đọc chéo được.
  - Script hash của `registry` và `registry_beacon` đổi (kiểu datum nằm trong mã). Chưa deploy mạng nào nên không hồ sơ nào bị kẹt.
  - Bên nào dựng `PlatformConfig` bằng tay phải thêm `appSigner`; thiếu là lỗi kiểu, không có giá trị mặc định.
  - Bên nào đọc `governed_fields_changed` theo bốn trường phải đếm lại: nay năm.

## 2026-12-01 — đổi tên token CARP → RING trong chuẩn đăng ký, hồ sơ mẫu và `codes.json`

- **Đổi gì.** Token tên CARP đổi thành RING ở phần chữ do Registry tự viết:
  - `README.md`, `REGISTRATION-STANDARD.md` (§2.2 bảng token và đoạn dưới bảng, §2.2 ghi chú `TK-1`), `Registrations/{chat,trace,work}.md` (dòng 2.2).
  - `Registrations/codes.json`: văn trong `_gate_doc` của trục `token` viết "CARP, nay RING"; khoá chú thích `_carp_doc` đổi thành `_ring_doc`. Nhãn mã `TK-2` ("điều kiện RING instance") đổi theo.
  - Giữ nguyên chữ CARP ở bốn loại. (1) Tên kho `CarpetMint` và lớp mạng `Carpet`. (2) Câu trích whitepaper §10 trong chuẩn và `codes.json`, mỗi chỗ kèm ghi chú "token nay tên RING" và nhãn `[NEEDS-EVIDENCE]` cho nguồn. (3) Hồ sơ `Registrations/lampnet.md`, là chữ gốc của đội LampNet và Join, kèm một ghi chú Registry. (4) Mục ChangeLog cũ.
  - Chuẩn thêm một đoạn ⚠ nói rõ hai con trỏ whitepaper (`:201`, `:241`) đã chết, và ghi mốc đổi tên neo vào `RING@fb8e9e5` (2026-11-13).
- **Vì sao.** Token đổi tên từ CARP sang RING ở kho `MagicLampEco/RING` (`RING@fb8e9e5`, 2026-11-13). Chuẩn đăng ký là tài liệu người ngoài đọc nên phải gọi đúng tên hiện hành. Câu trích và hồ sơ của đội khác thì không sửa hộ: sửa chữ trong ngoặc kép là bịa lời của nguồn, còn hồ sơ đã hứa giữ nguyên lời khai của đội.
- **Cái gì gãy.**
  - Bên nào đọc `codes.json` bằng khoá `_carp_doc` sẽ không thấy gì nữa: khoá đó đã đổi thành `_ring_doc`. Mục 2026-09-24 ở dưới (dòng "Con trỏ sang đặc tả tín dụng MAGIC … `codes.json` ▸ `_carp_doc`") trỏ khoá cũ và không còn đúng; dòng đó giữ nguyên theo quy tắc không sửa dòng cũ. Công cụ trong kho bỏ qua khoá bắt đầu bằng `_`, nên bộ chấm không ảnh hưởng.
  - Bên nào tìm chữ `CARP` trong chuẩn để khớp tên token sẽ bỏ sót các chỗ đã đổi sang `RING`. Chữ `CARP` còn lại chỉ ở bốn loại nêu trên.
  - Hồ sơ `lampnet.md` vẫn viết `CARP` và đường `_shared/CARP-Reward-Payout.md`. Đường đó là tên tệp của đội LampNet; Registry không đổi hộ.
  - Hai con trỏ whitepaper (`:201`, `:241`) trong chuẩn đã gắn nhãn chết. Bên nào dựa vào hai con trỏ đó để kiểm câu trích sẽ không kiểm được.

## 2026-12-01 — giữ chỗ số 21 `ENTITY_IDENTIFY`; mã 13 thành neo giá của MAGIC; lưu trữ nóng vào hàng chờ

- **Đổi gì.** Trong `Specs/Resource-Dictionary.md`:
  - (1) Giữ chỗ **số** 21 `ENTITY_IDENTIFY`, lớp mới `entity`, đơn vị một **cây** được định danh lần đầu; quyết định của chủ dự án ngày 2026-11-07 nêu sầu riêng, nên tới khi có chữ nới, nền tảng chỉ khai mã 21 cho sầu riêng (loài không đổi đơn vị, nên nới sau không cần mã mới); áp cho con vật, quả, lô là `[NEEDS-EVIDENCE]`. Mã chỉ mang phần phí theo đầu cây; ảnh, neo, lưu, tính khai ở mã 1, 2, 3, 4 — vector {1, 2, 3, 4, 21} sau mốc chuyển (mã 2 khi lượt neo bản ghi); mã 13 không có trong vector của chính lượt định danh cây đó, nó đi ở các lượt lưu định kỳ sau — đây là luật khai, không phải mô tả: lượt định danh không mang mã 13, mọi phần lưu của cặp (nền tảng, Engage), kể cả của đối tượng khác, khai ở lượt lưu định kỳ. Trạng thái: **giữ chỗ số (mã phí, RD-10; cấp chính thức khi RD-10 được duyệt và bản ghi quyết định 2026-11-07 có trong kho — cả hai `[NEEDS-EVIDENCE]`), chưa đủ RD-5 bước (2)** — chưa có mã đếm kèm bài kiểm, chưa có mẫu số đo; chưa được mang dòng giá hay khoá giá cho tới khi đủ. Luật đếm ghi rõ: đếm theo sổ từng nền tảng (một cây ở hai nền tảng đếm 2); `lineage.write` kể cả tách và niêm lô không khai mã 21. RD-2 **thoả một phần**: mã cây do bên bán tạo, tách một cây thành hai mã thì thu hai lần; điều kiện để thoả ghi ở dòng mã 21, gồm phép băm chuẩn hoá loại trường thời gian để retry không sinh mã mới. Ghi nhận cửa đăng ký cây của OriLife-Core khai {1, 3, 4}, chưa mang mã 2, tức chưa đáp điều kiện (i) của RD-2; mã 2 chỉ khai khi lượt thật sự neo bản ghi (RD-9 chỉ đòi tài nguyên thật bị dùng).
  - (2) Mã **13** ghi thuộc tính neo giá: 1 MAGIC = 1 GiB lưu lạnh giữ 1 năm = 8760 đơn vị mã 13; validator ghim `base_price` và `demand_mult`. Ngày tính là ngày gộp: mã 13 thành dòng neo ở thang ngày từ 2026-11-10 (MagicLampEco/MAGIC#293), thang năm từ 2026-11-12 (MagicLampEco/MAGIC#295). §3.5 không đổi tỷ lệ quy đổi đơn vị nào (1 GiB·giờ vẫn ≈ 44.739.242,67 byte·ngày); nó chỉ thêm đính chính rằng mốc giá "1 nanogic = 1 byte·ngày" không còn là neo của MAGIC. Mã 13 vẫn đếm mọi byte·giờ đã lưu, trừ phần giá mã 3 đã gồm (luật loại trừ ở dòng mã 3); mã nóng tương lai chỉ định giá phần phụ trội, cộng dồn với mã 13. Làm tròn mã 13: xuống, trên tích luỹ của mỗi cặp (nền tảng, Engage mà lượt tiêu), cộng mọi đối tượng của cặp — phần lẻ mang sang lượt sau, nên ngưỡng có mặt không phụ thuộc độ dài lượt hay cách chia byte thành đối tượng; mỗi cặp thu thiếu dưới 1 GiB·giờ trong cả đời cặp. Đây là luật khai, không đổi đơn vị (RD-1).
  - (3) §5 thêm hai dòng: *Lưu trữ NÓNG* (chưa cấp, kèm bốn điều kiện cấp) và `lineage.write` (không cấp, đã có mã 2 + 3).
  - (4) Mã 7, 8, 13, 20 đổi trạng thái thành "Đã vào script triển khai" (mã 7, 8 từ "Chốt số, chưa nối"; mã 13, 20 từ "Mới"); đính chính mã 20 đã có dòng giá trong kịch bản triển khai cụm Preprod 2026-10-10 theo `scripts/DEPLOYED.md` của MAGIC; datum beacon đang sống chưa đọc trực tiếp.
  - (5) Ví dụ vector ở §4 đổi `service_id` từ `tree.register` sang `photo.search_index` — dịch vụ nhúng ảnh để tìm, vì mã 1 đếm ảnh **đã nhúng** (vector ví dụ không phải vector đủ của một lượt định danh), đổi `op_type: 3` thành `13` (720 GiB·giờ là đơn vị mã 13) và sắp lại tăng ngặt. Câu "so giá được" ở §4 đổi thành "so được lượng": dòng giá mã 13 ghim như nhau trên mọi beacon có dòng mã 13. Khối đếm ngân sách dòng đếm lại: 17 mã sống; 8/16 dòng có trong kịch bản deploy (mã 1, 2, 3, 4, 7, 8, 13, 20 — `priceParam` @ `MAGIC@9181020e` `scripts/deploy/09_deploy_consume.ts`); có dòng không có nghĩa là đạt RD-5. Mã có số mà chưa chỉ ra được bên đếm: 7, 8, 9, 11, 13–19, 21; chín mã trong đó chưa có dòng (9, 11, 14–19, 21) cùng xin dòng thì 17 > 16.
  - (6) RD-5 chốt **một chuẩn cho mọi mã** — mã đếm (hoặc mã dò) đã đẩy kèm bài kiểm và SHA, cộng mẫu số đo thật — và áp theo **loại mã**, hai bước: (1) mã tài nguyên chỉ được cấp số khi đủ chuẩn; (2) mã phí được cấp số khi chủ dự án chốt, nhưng chỉ được mang dòng giá hay khoá giá khi đủ chuẩn. Chuẩn áp cho việc cấp số mã tài nguyên và cấp dòng giá mới từ 2026-12-01 (hoặc ngày mục ChangeLog công bố nó vào nhánh chính nếu muộn hơn — RD-1), tính theo ngày xét, không theo ngày nộp đơn; tám dòng có trước (1, 2, 3, 4, 7, 8, 13, 20) là tập đóng, tình trạng từng mã `[NEEDS-EVIDENCE]`. Danh sách mã có số mà không được thêm dòng giá mới, cho tới khi đủ chuẩn RD-5 (và RD-2 ở bước dòng giá), là 9, 11, 14–19, 21 (9, 11, 14–19 là mã tài nguyên; 21 là mã phí, chặn ở RD-5 bước (2)); mã 13 không thuộc danh sách đó vì đã có dòng và giá bị ghim. Câu đầu RD-5 nói rõ Registry không cấp số **mã tài nguyên** cho thứ chưa có cách đo; mã phí cấp số theo RD-10. RD-2 ghi rõ bước chặn: dòng giá, như nhau cho mã tài nguyên và mã phí; áp cho dòng giá mới cấp từ 2026-12-01 (hoặc ngày mục ChangeLog công bố nó vào nhánh chính nếu muộn hơn — RD-1), tính theo ngày xét; tám dòng có trước là tập đóng, không làm tiền lệ, mức thoả RD-2 của từng dòng chưa đánh giá. Lưu nóng bị chặn ở cấp số bởi RD-5 bước (1); mã 21 giữ chỗ số theo RD-10, bị chặn ở dòng giá bởi RD-5 bước (2) và RD-2. Dữ liệu trên chuỗi đếm lại được thuộc RD-2, không thay cho chuẩn đó. Thêm **RD-10**: từ điển cấp mã cho tài nguyên; mã phí là ngoại lệ có danh sách (hôm nay 20, 21), chỉ thêm khi chủ dự án chốt. Dòng mã 21 trả lời phép thử đã rút mã 5, 6: mã 21 đứng vì chủ dự án chốt nó.
  - (7) Lưu trữ nóng: nêu cách phân biệt với mã 13 bằng bản ghi dò; tần suất dò là câu hỏi mở và là điều thứ tư trong bốn điều kiện cấp. Lưu nóng và lưu theo byte là mã tài nguyên, nên chưa cấp số (RD-5 bước (1)). Phép dò theo thời điểm (MCS, lưu nóng): thứ bên thứ ba kiểm là bản ghi dò đã ký; bên dò có thể là bên mua, có động cơ báo trượt, hoặc một bên dò độc lập — trường hợp bên mua ghi là câu hỏi mở. Dòng `geo_dispatch`: xếp loại theo RD-10 đi trước, RD-5 bước (1) chỉ áp nếu là mã tài nguyên; đoạn mở §5 nói thứ chưa xếp loại nằm ở hàng chờ cho tới khi xếp. Lưu theo byte: khai lệch RD-3 của phép làm tròn lên từng MiB (tới 1024× với đối tượng 1 KiB); bài kiểm biên "0 byte" đổi thành "vector không có dòng mã này". Đoạn về lớp: bỏ lý do "lớp là khoá hệ số cầu" — `demand_mult` nằm trên từng dòng giá. Mốc beacon giá Preprod có dòng sửa về 2026-09-23/24. RD-6, mã 7 đổi phép đo về `MAGIC@9181020e`. §3.5 ghi phép quy đổi giá là minh hoạ.
  - (8) Luật tạm cho mã 21 (chỉ quy định cách tính, không vá lỗ tách cây ở RD-2): chừng nào datum của beacon giá mà lượt dùng chưa có dòng mã 21 (đọc trên chuỗi, theo từng beacon — có dòng trong script triển khai không đủ), không nền tảng nào khai mã 21; phí theo đầu cây, nếu thu, đi mã 20 với `op_count` = (phí theo đầu cây của lượt, tính bằng nanogic, theo bảng giá MAGIC) ÷ `base_price` của mã 20 (10⁶ nanogic), làm tròn lên; với giá chủ dự án chốt hôm nay (2·10⁷ nanogic/cây) thương đó là 20 cho mỗi cây — ví dụ, sổ không ghim giá. Mốc chuyển (chỉ khi số 21 đã cấp chính thức; số còn giữ chỗ mà datum đã có dòng mã 21 thì luật giữ chỗ thắng, phí vẫn đi mã 20): tính theo từng beacon giá, đọc trên chuỗi — lượt dùng beacon nào mà datum của beacon đó có dòng mã 21 thì phí theo đầu cây đi mã 21 và bỏ phần này khỏi mã 20; có dòng trong script triển khai không đủ. Dòng mã 20 ghi làm tròn lên là luật chung cho mọi khoản đi mã 20 (luật tạm này, phần trên giá mã 2 + mã 3 của `lineage.write`, phần chênh theo loài), và ghi: lượt có nhiều khoản phí cùng đi mã 20 thì cộng các khoản (nanogic) rồi chia 10⁶, làm tròn lên một lần. Thêm luật loại trừ mã 3 / mã 13, đặt ở dòng mã 3 (luật khai vector; đơn vị của cả hai mã không đổi): với đối tượng đã khai mã 3, mã 13 chỉ đếm phần byte·giờ vượt phần giá mã 3 đã gồm, tức min(kích thước, 64 KiB) × min(thời gian lưu, 1024 ngày) — tối đa 1,5 GiB·giờ mỗi lần lưu; áp đồng nhất cho mọi kích thước. Luật ghi chỗ hở với RD-2: kích thước đối tượng không nằm trên chuỗi, bên thứ ba chỉ kiểm được khi attribution mang CID đối tượng, mà luật chưa đòi. §5 sửa theo: ràng buộc của mã nóng tính trên byte·giờ đang được lưu trả phí (mã 13 cộng phần mã 3 đã gồm, quy ra 1,5 GiB·giờ mỗi lần lưu khai mã 3 còn trong khoảng 1024 ngày); dòng lưu theo byte trừ phần mã 3 đã gồm khỏi mã 13, và loại trừ với mã 3: đối tượng lưu vĩnh viễn không khai cả mã 3 lẫn mã byte. Kích thước và độ dài khoảng của phần mã 3 đã gồm (64 KiB × 1024 ngày) do sổ ghim, lấy từ chú thích dòng mã 3 ở `priceParam` @ `MagicLampEco/MAGIC@9181020e` `scripts/deploy/09_deploy_consume.ts`; đổi phải qua một mục ChangeLog mới, áp cho lần lưu từ ngày mục đó. Lưu lại cùng CID khi bản cũ còn được trả phí không phải một lần lưu, không khai mã 3 (luật khai, RD-1).
  - (9) Dòng §5 *HOSTING — thuê node (MCS)*: phía cầu đổi từ CARP sang MAGIC (chủ pool tiêu MAGIC), bên cung nhận RING; LampNet đề xuất hai đơn vị `relay·giờ` và `data-node·giờ` (2026-10-13), Registry ghi nhận, **chưa cấp số**. Gộp thành `node-instance·giờ` ghi là vi phạm RD-4.
  - (10) Dòng §5 *lưu giữ theo byte, đếm một lần*: LampNet xin lại 2026-10-19 cho lưu vĩnh viễn; vẫn là mã tài nguyên, chưa có mã đếm nên chưa cấp số (RD-5 bước (1)); ghi luật loại trừ với mã 3 ở (8).
- **Vì sao.** (1) Quyết định 2026-11-07 (chỉ có ở dạng lời chuyển lại; bản ghi gốc `[NEEDS-EVIDENCE]`) cho định danh sầu riêng đi một mã op mới; không mã sẵn có nào đếm "một cây mới". (2) MagicLampEco/MAGIC#295 đổi định nghĩa 1 MAGIC sang thang năm; sổ còn mốc cũ, lệch khoảng 392 lần. Làm tròn theo từng đối tượng cho bên bán né mã 13 bằng cách chia nhỏ: 1 GiB chia thành 2^20 đối tượng 1 KiB giữ một năm ra 0 đơn vị thay vì 8760; tích luỹ theo cặp chặn phần thiếu dưới 1 đơn vị mỗi cặp. (3) Đơn lưu nóng chưa có cách nào để bên thứ ba đo "nóng"; `lineage.write` đo cùng đại lượng với mã 2 + 3. (4)(5) Bản trước lệch với sổ triển khai và với chính bảng mã. (6) Bản trước cấp số mã 21 khi chưa đủ RD-5 nhưng từ chối lưu nóng và lưu theo byte vì thiếu mã đếm — hai chuẩn cho hai đơn; tách theo loại mã thì RD-5 trả lời cả ba ở bước cấp số. Ở bước dòng giá, RD-2 và RD-5 áp như nhau cho mọi mã, nên mã 21 giữ được chỗ số mà vẫn chưa có dòng giá. Bản trước chỉ ghi RD-2 cho lưu nóng, không ghi nó chặn ở bước nào. (8) Validator từ chối mã không có dòng giá (`consume_charge` @ `MAGIC@9181020e` `ConsumeMAGIC/onchain/validators/consume.ak`), nên sổ ghi "phí theo đầu cây đi mã 21" làm hỏng mọi lượt định danh nối theo sổ. Giá mã 3 đã gồm thời gian lưu (chú thích dòng mã 3, `priceParam` @ `MAGIC@9181020e` `scripts/deploy/09_deploy_consume.ts`), nên khai thêm mã 13 là thu hai lần. Luật chỉ miễn cho đối tượng ≤ 64 KiB thì vẫn thu hai lần phần đã gồm ở đối tượng lớn hơn, và tạo bước nhảy: với đối tượng giữ đúng 1024 ngày, thêm 1 byte qua ngưỡng 64 KiB làm bên mua trả thêm 1,5 GiB·giờ ở mã 13 — 1 đơn vị sau làm tròn xuống, 114.156 nanogic ở `base_price` mã 13, khoảng hai phần ba `base_price` khởi tạo của chính mã 3 (171.233 nanogic, `priceParam` @ `MAGIC@9181020e` `scripts/deploy/09_deploy_consume.ts`). Trừ phần đã gồm cho mọi kích thước thì hết cả hai. (9) Spec MCS của LampNet đổi phía cầu ở v0.2; relay và data-node Dolos dùng tài nguyên chênh nhau nhiều (`_shared/LampNet-MCS-NodeService.md` @ `73ca121` `:84`, `:87`), nên một đơn vị chung lệch giá giữa hai loại nút. (10) Đơn lưu vĩnh viễn trả một lần, không có chiều thời gian, nên không đi được mã 13.
- **Cái gì gãy.** Bên nào quy đổi nanogic ra byte·ngày theo mốc "1 nanogic = 1 byte·ngày" của LampNet (`Specs/_shared/Resource-Usage-Metering.md:38`) tính sai khoảng 392 lần so với neo hiện hành; §3.5 bản trước trích mốc đó mà không ghi nó đã hết là neo của MAGIC. Số 21 mới giữ chỗ: không bên nào nối khoá giá hay khai mã 21 cho tới khi số 21 được cấp chính thức (RD-10 được duyệt và bản ghi quyết định 2026-11-07 có trong kho) và datum của beacon giá mà lượt dùng có dòng mã 21 — dòng đó chỉ được thêm khi mã đủ RD-5 bước (2) và RD-2; bên nào đã nối thì gỡ. Bên nào khai mã 21 cho con vật, quả, lô đang khai ngoài phạm vi mã; cho cây không phải sầu riêng thì ngoài phạm vi đã chốt, tới khi có chữ nới. Qua mốc chuyển, phí theo đầu cây đổi từ giá cố định sang giá co giãn — lệch với giá cố định 2·10⁷ nanogic/cây của quyết định 2026-11-07, tới khi chủ dự án chọn giữ giá cố định (đưa mã 21 vào `fixed_price_op_types`) hay nhận giá co giãn: mã 20 nằm trong `fixed_price_op_types`, mã 21 thì không (`pricing.ak` @ `MagicLampEco/MAGIC@9181020e`) — bên nào báo phí theo đầu cây như một số cố định phải đọc lại ở dòng giá mã 21 của beacon đang dùng. RD-6 sửa: trần dòng giá tính theo từng beacon giá (mỗi bản consume một beacon; cụm Preprod gen 10 hôm nay có sáu — ba của đời v7, ba của đời v8 thêm 2026-11-28 — và luật tính theo beacon phải đọc mọi beacon giá mà lượt có thể dùng, kể cả đời và cụm trước nếu còn phục vụ), không phải một bảng cho cả hệ. Bên nào GỘP tài nguyên (ảnh, neo, lưu, tính) vào dòng mã 20 hoặc mã 21 đang vi phạm RD-4/RD-9. Bên nào khai mã 21 trong lượt dùng beacon giá mà datum chưa có dòng mã 21 thì giao dịch bị validator từ chối (có dòng trong script triển khai không đủ); với beacon đó phí theo đầu cây đi mã 20, `op_count` = phí ÷ 10⁶ nanogic làm tròn lên (20 mỗi cây với giá chốt hôm nay), ghi rõ là tạm. Sau mốc của beacon đó, phần chênh **dương** của giá theo loài so với giá mã 21 đi mã 20 — đó không phải vi phạm; phần chênh âm không đi được mã 20 vì `op_count` không âm. Bên nào khai mã 13 cho cả phần byte·giờ mà giá mã 3 đã gồm (ở mọi kích thước đối tượng) thì thu phần đó hai lần. Bên nào bỏ hẳn mã 13 cho đối tượng lớn hơn 64 KiB vì đã khai mã 3, trong khi phần nguyên của phần vượt tích luỹ đã tăng, thì thu thiếu. Hai luật khai này (làm tròn tích luỹ theo cặp ở mã 13, trừ phần mã 3 đã gồm) áp từ 2026-12-01, hoặc từ ngày mục này vào nhánh chính nếu muộn hơn, cùng mốc với RD-2, RD-5; lượt vắt qua ngày áp tách ở ngày áp, không áp ngược (phép thử ở RD-1). Đường `lineage.write` (§5): với hệ số cầu 1, tổng thu 1.198.631 nanogic, vượt giá dự kiến 10⁶ khoảng 20%; quanh hệ số cầu 5,03 tổng thu giảm khi cầu tăng — bên nào nhắm một giá tổng cố định cho phả hệ thì không giữ được nó bằng mã 20 làm tròn lên. Bên nào khai cả mã 3 lẫn mã lưu theo byte (khi mã đó được cấp) cho cùng đối tượng lưu vĩnh viễn thì thu 1024 ngày đầu hai lần. Bên nào làm tròn riêng từng khoản phí đi mã 20 rồi mới cộng, hoặc — khi chính bên thu phí dựng giao dịch — chia các khoản ra nhiều lượt, thì `op_count` có thể lớn hơn số đúng luật tới n − 1 đơn vị (cộng trước, làm tròn lên một lần). Bên nào khai mã 13 cho chính cây vừa định danh trong lượt định danh thì khai sai: phần đóng góp của đối tượng đó lúc ấy là 0, mã 13 đi ở lượt lưu định kỳ về sau. Một mã tài nguyên đủ RD-5 (a)(b) mà đơn vị dựa vào lời khai của bên bán vẫn được cấp số; nếu đánh giá sau đó cho thấy nó trượt RD-2 thì số đó không bao giờ có dòng giá, nên không dùng được trên chuỗi — cái mất là một số bị giữ vĩnh viễn (RD-1), không mất tiền. Bên nào theo bài kiểm cũ gửi `op_count` = 0 cho đối tượng 0 byte thì giao dịch bị từ chối. Bên nào đọc ví dụ §4 cũ như vector hợp lệ thì vector đó sai thứ tự và sai đơn vị. Bên nào đã dựng đếm MCS theo `node-instance·giờ`, hoặc tính phía cầu MCS bằng CARP, phải tách thành hai đơn vị và đổi phía cầu sang MAGIC trước khi xin cấp số. Bên nào đã dựng đơn lưu vĩnh viễn trên mã 13 phải chờ mã lưu theo byte được cấp, và không khai kèm mã 3 cho cùng đối tượng. Bên nào làm tròn mã 13 riêng từng đối tượng thì khai thiếu so với luật: phải cộng tích luỹ theo cặp (nền tảng, Engage) rồi mới làm tròn, và bên đọc lại phải giữ danh sách đối tượng theo cặp. Bên nào khai mã 3 cho một lần lưu lại cùng CID khi bản cũ còn được trả phí thì thu hai lần cho một bản. Bên nào đọc 64 KiB × 1024 ngày từ chú thích script triển khai của MAGIC như số đang hiệu lực thì đọc sai chỗ: hai số do sổ ghim, đổi phải qua một mục ChangeLog mới. Bên nào trông vào RD-2 để chặn mọi dòng giá lên beacon mới thì sai với tập đóng: dòng của mã 1, 2, 3, 4, 7, 8, 13, 20 trên beacon mới không phải dòng giá mới, nên không qua RD-2 — trong đó mã 7, 8, 13 chưa chỉ ra được bên đếm; đánh giá RD-2 cho tập đóng, khi chạy, có thể siết cách khai các mã này. Bên nào thu phí theo đầu cây cho loài khác sầu riêng thì khoản đó đi mã 20, trước lẫn sau mốc chuyển, tới khi phạm vi mã 21 được nới. Việc xếp mã 21 vào mã phí treo vào lần chủ dự án duyệt RD-10; bị bác thì mã 21 bị rút như mã 5, 6 (số để trống vĩnh viễn), không mất tiền vì chưa có dòng giá.

## 2026-10-09 — cấp mã 20 `platform_fee_unit`; mã 1 đếm ảnh đã nhúng; mã 7 ghi thuộc tính giá cố định

- **Đổi gì.** Bốn việc trong `Specs/Resource-Dictionary.md`:
  - (1) Cấp mã **20** `platform_fee_unit`, lớp `fee`, đơn vị 10⁶ nanogic. Một mã dùng chung cho phí của mọi nền tảng. Kèm hai ràng buộc: `base_price` đúng bằng 10⁶ và `demand_mult` đúng bằng `Q` là một phần định nghĩa đơn vị; mã chỉ mang phần phí không phải tài nguyên.
  - (2) Mã **1** đổi lời tả từ "ảnh đã nhận tại biên" sang "ảnh đã nhúng" (video: khung đã nhúng). Không đổi số, không đổi giá.
  - (3) Mã **7** ghi thêm thuộc tính giá cố định mà validator ConsumeMAGIC đã ép (`fixed_price_op_types`).
  - (4) §5 thêm dòng "lưu trữ theo byte, đếm một lần": chưa cấp, vì bên xin duy nhất đã rút đơn.
  Khối đếm ngân sách dòng cập nhật thành 16 mã sống.
- **Vì sao.** (1) Chủ dự án chốt 2026-09-26 phí nền tảng định giá bằng MAGIC và đi qua ConsumeMAGIC. Các route phí của AladinWork đóng (trả 503) cho tới khi có số. Một mã chung thì nền tảng thứ N không xin thêm dòng giá. (2) Bên đếm duy nhất đang chạy, OriLife Core, đếm số vector đã nhúng; lời tả cũ lệch với mã. (3) Thuộc tính đó đã có hiệu lực ở validator, sổ chưa ghi.
- **Cái gì gãy.** Bên nào đếm mã 1 theo số ảnh nhận về (kể cả ảnh không nhúng được) sẽ đếm nhiều hơn cách đếm của sổ. Mã 20 chưa được validator ép giá cố định; bên nào đăng dòng giá cho mã 20 trước khi ép thì keeper co giãn được dòng đó, và `op_count` thôi có nghĩa là 0,001 MAGIC.

## 2026-09-24 — trần dòng giá thôi chép số, trỏ về `max_op_prices`

- **Đổi gì.** RD-6 và khối đếm ngân sách dòng trong `Specs/Resource-Dictionary.md` thôi viết "tối đa 16 dòng" như một hằng của sổ. Hai chỗ này nay trỏ về hằng `max_op_prices` ở `pricing.ak`, kèm giá trị đo được (16), sha `MAGIC@443859ee` và ngày đo. Ngân sách còn lại viết thành `max_op_prices − 15`. Thêm một ràng buộc đang áp khi xét đơn: cấp số không kèm cam kết nào về dòng giá. Dòng tương ứng trong `DevStatus.md` bỏ câu "đường còn lại là tách beacon".
- **Vì sao.** ConsumeMAGIC chốt tách `demand_mult` theo từng `op_type` (`ConsumeMAGIC/CONTRACT.md` ▸ `CC-LOAD-COUNT-UNIT`). Mỗi dòng giá sẽ mang thêm một trường, nên số dòng chứa được sẽ thấp hơn 16, và chỉ biết thấp bao nhiêu sau khi trường mới có mã. Con số 16 chép tay trong sổ là một bản sao sẽ chết mà không ai báo. Còn "tách beacon" chưa phải hình dạng ConsumeMAGIC đã chọn cho nhu cầu nhiều bảng.
- **Cái gì gãy.** Bên nào đang lập lịch xin mã theo phép tính "16 − 15 = còn 1 dòng, sau đó tách một beacon là xong" đang dựa trên hai giả định đều đã hết đúng. Khi trần xuống dưới 15, các mã đã cấp không còn nằm vừa trong một bảng.

## 2026-09-24 — bảng đối chiếu mã ràng buộc on-chain ↔ đặc tả ↔ off-chain; `R-GOVDIST` và `R-CAP` vào `Tech-Spec.md`

- **Đổi gì.**
  - Thêm `tests/constraintCrosswalk.test.ts`. Bài lấy mọi mã ràng buộc (`R-*`, `U-*`, `M-*`, `S-*`) xuất hiện trong mã on-chain (bỏ tệp `_test.ak`), rồi đỏ khi có mã thiếu ở `Specs/Tech-Spec.md` hoặc thiếu ở `offchain/src/`. Chiều ngược lại cũng đỏ: mã chỉ có ở off-chain phải nằm trong danh sách `OFFCHAIN_ONLY`, mỗi mục kèm lý do.
  - Ngoại lệ hiện có:
    - `S-REG` là tiêu đề một nhóm trong chú thích, không phải một ràng buộc.
    - `U-BEACON` và `M-GOVSELF-OWN` là hai phép kiểm chỉ có ở off-chain.
  - `Tech-Spec.md` thêm hai mục `R-GOVDIST` và `R-CAP`, ngay sau `R-WF`. Hàm gương off-chain `governanceRefDistinct` và hằng `MAX_ACCEPTED_ASSETS` nay mang tên mã tương ứng.
- **Vì sao.** `registry_beacon.ak` ép cả hai ràng buộc này, và `shapeMirror.test.ts` có bài gương cho cả hai. Nhưng `Tech-Spec.md` tả khối `R-WF` mà không nhắc tới chúng, và mã gương off-chain cũng không gắn tên. `R-GOVDIST` chặn một đường mà authority một mình gỡ niêm yết vĩnh viễn được, vì nhánh `Collect` của kho custody không đòi chữ ký. Bên tích hợp đọc đặc tả không có cách nào biết ràng buộc đó tồn tại. Không bài kiểm nào đỏ, vì chưa có gì đối chiếu ba nơi với nhau. Chạy lần đầu, bài mới đỏ đúng hai mã này và không đỏ ở chỗ nào khác.
- **Cái gì gãy.** Không đổi validator nào, script hash giữ nguyên. Từ nay, thêm một mã ràng buộc vào validator mà không thêm dòng ở đặc tả và ở off-chain thì CI đỏ. Đó là chủ ý của bài.

## 2026-09-24 — sổ `op_type` khớp lại với bảng giá on-chain; `ID-3` trỏ về nguồn personhood thật

- **Đổi gì.** Sáu việc trong `Specs/Resource-Dictionary.md`:
  - (1) **RD-6** viết lại: trần 16 dòng giá là của **cả hệ**, không phải của từng platform.
  - (2) Mã 3/4 đổi tên thành `recognition_{storage,compute}_event`, đơn vị "1 lần" thay cho "1 MB".
  - (3) Mã 5/6 thành **bia mộ**: rút 2026-09-21, số không cấp lại.
  - (4) `geo_dispatch` vào §5 danh sách hở, chưa cấp số.
  - (5) Khối đếm số còn trống thay bằng phép đếm dòng giá.
  - (6) Cấp **mã 19 `CAVE_FUEL_K`** cho Dhost: `op_count = ⌈fuel_used/1000⌉` mỗi job, job lỗi vẫn đếm.
    Còn 1/16 dòng giá.

  Ngoài từ điển:
  - `REGISTRATION-STANDARD.md` §2.1 (đoạn `ID-3`), dòng "một-người-một-DID" ở §7, và `codes.json` ▸ `_id3_doc` thôi chép tập mệnh đề personhood, chuyển sang trỏ `PhoenixKey-Knowme-Math.md` §4.2 @ `ca13914`.
  - Con trỏ sang đặc tả tín dụng MAGIC (`REGISTRATION-STANDARD.md` §9, `codes.json` ▸ `_carp_doc`) sửa theo tên tệp và mục hiện hành.

- **Vì sao.**
  - Nguồn của bảng giá là `PriceParam` (`ConsumeMAGIC/.../types.ak`): **một** beacon, **một** danh sách `op_prices`, trần `max_op_prices = 16` (`pricing.ak`). Bản cũ của RD-6 đọc trần đó thành hạn mức riêng của từng platform, sai theo chiều đắt: người xét đơn tưởng còn dư dòng giá, thật ra 14 mã còn sống chỉ để lại 2 dòng.
  - Mã 19: đơn vị bị RD-1 khoá từ giao dịch đầu tiên, còn `base_price` thì DAO đổi lúc nào cũng được. Nên chọn đơn vị mịn
    nhất mà không khoá bước chỉnh giá: 1000 fuel. Đơn vị 10⁶ fuel thu job nhỏ như job 10⁶ fuel — gấp tới 1000 lần giá theo fuel.
    Cùng giá theo fuel với đơn vị 10⁶ ở mọi job ≥ 10⁶ fuel (lệch ≤ 0,1%, tính bằng `required_for`).
  - Mã 3/4: `required_for` nhân thẳng `op_count`, không quy đổi byte, nên "MB" chưa bao giờ đúng.
  - `geo_dispatch` xin số 9, nhưng số 9 đã có chủ ở §2. Nó cũng chưa có mã đếm (RD-5).
  - Tập personhood được chép từ một thư trao đổi 2026-08-14 đã bị §4.2 của PhoenixKey thay bằng bảng `kind`/`family`. Bản chép không có đường về nguồn nên chết im lặng. Câu "0 lần trong `PhoenixKey-Specs`" hết đúng từ 2026-09-12.

- **Cái gì gãy nếu đang bám bản cũ.**
  - Bên nào gọi `pricePerOp(5|6, …)` sẽ không còn dòng giá tương ứng.
  - Bên nào tính phí mã 3/4 theo MB đang tính sai từ đầu.
  - Bên nào dựng bộ kiểm personhood theo tập `{did-chain, hardware-rooted-key, person-in-jurisdiction}` đang kiểm một tập không còn tồn tại ở nguồn. Chuyển sang hỏi `can(d, c, τ)` cho đúng năng lực cần.
  - Bên nào xin mã mới với giả định mỗi platform có 16 dòng: con số thật là 2 dòng cho cả hệ trước mã 19, 1 dòng sau mã 19.
  - Bên nào đã dựng theo đơn vị ⌈fuel/10⁶⌉ đề xuất trước đó cho Dhost: đơn vị chính thức là 1000 fuel.

## 2026-09-24 — SDK off-chain nhận bộ ba script thành MỘT kiểu, và mọi gương của ràng buộc vô điều kiện thành bắt buộc

- **Đổi gì.** Thêm kiểu `RegistryScripts { registryAuthority, registryHash, beaconPolicy }`
  (`offchain/src/types.ts`). `planRegister`, `onboardPlatform`, `planUpdateEntry`, `planMigrateEntry`
  nhận nó thay cho các chuỗi rời. Bảy tham số trước đây tuỳ chọn nay bắt buộc: `timeBucketWindow`,
  `registryHash`, `ownRegistryHash` (bỏ hẳn, lấy từ `scripts`), `valueIn`/`valueOut` ở cả Update lẫn
  Migrate. Thêm ba phép ném: `REG-AUTH`, `ONBOARD-AUTH` (khoá authority của cấu hình platform khác
  khoá của bộ script) và `UPD-BEACON` (policy beacon truyền vào khác policy mà hồ sơ mang). Phép kiểm
  hồi sinh thuần tuý phía off-chain nay so cả bản ghi thay vì liệt kê trường. `summary` của Update và
  Migrate cảnh báo cấm mint/burn. Cổng số trường trong tài liệu (`tests/soTruongTaiLieu.test.ts`)
  quét mọi tệp `Specs/*.md` và khớp cả chữ `field`.

- **Vì sao.** Mỗi tham số tuỳ chọn ở đây là một gương của một ràng buộc on-chain **vô điều kiện**;
  bỏ trống thì gương im, và bên gọi dựng được một giao dịch mà chain chắc chắn từ chối — lỗi chỉ lộ
  ra lúc nộp, sau một vòng phối hợp giữa hai tổ chức. Nặng nhất là `ownRegistryHash`: bỏ trống thì
  SDK báo hợp lệ cho một giao dịch khoá beacon NFT vĩnh viễn. `registryHash` và `beaconPolicy` gắn
  với nhau bằng mật mã (policy được apply từ hash), nên nhận chúng rời nhau thì gương R-GOVSELF báo
  xanh cho một hash sai mà vẫn đủ 28 byte. Khi rà họ lỗ này, phép đo cũ đếm được **ba** ô vì nó đo
  bằng tên tham số; đo bằng hình dạng (`if (x !== undefined)` bọc một gương) thì ra **bảy**.
  Không đổi dòng validator nào; chú thích U-GOV trong `registry.ak` thôi liệt kê tên trường (nó đã
  liệt thiếu `substrate_flags`), script hash không đổi.

- **Cái gì gãy.** Mọi chỗ gọi bốn hàm trên theo chữ ký cũ không biên dịch được nữa — gãy ồn ào, có
  chủ ý. Gói `@magiclamp/registry-kit` chưa phát hành và chưa khai điểm vào, nên không bên ngoài kho
  nào đang nhập nó. Bên nào đang ghép tay `beaconPolicy` với `registryHash` từ hai nguồn khác nhau
  sẽ gặp `REG-AUTH`/`UPD-BEACON` thay vì một giao dịch bị từ chối lúc nộp. Ví dụ ở
  `Specs/onboarding.md` mục (d) viết theo chữ ký mới; bản cũ thiếu bốn tham số bắt buộc và trỏ tới
  một kịch bản không tồn tại.

## 2026-09-06 — phép đo độ phủ vào kho, và nó cắt phạm vi bằng ngoặc chứ không bằng thụt lề

- **Đổi gì.** Thêm `tools/dot-bien.mjs` — phép đo độ phủ thật của bộ kiểm on-chain: gỡ hẳn từng
  ràng buộc `expect` trong validator rồi chạy trọn bộ; chốt nào gỡ ra mà không bài nào đỏ là chốt
  không có bài kiểm nào canh riêng nó. Bản này cắt phạm vi biểu thức bằng **cân bằng ngoặc**, thay
  cho cách cắt bằng **thụt lề** của bản chạy tay trước đó.

- **Vì sao.** Hai lý do rời nhau, cùng dẫn về một chỗ.

  Thứ nhất, cách cắt cũ **mù đúng 6 chốt** và mù trong im lặng. Với `expect or {` thụt 8 mà dòng
  đóng khối thụt 10, phép so *"thụt ≤ thụt-của-expect"* nhảy qua dòng đóng thật rồi bắt vào dấu `}`
  đóng **cả hàm**; bản đột biến nuốt phần đuôi, không biên dịch được, và một bản đột biến không
  biên dịch được thì nó **không nói gì** về độ phủ. Cùng lỗi với biểu thức trải nhiều dòng. Thụt lề
  chưa bao giờ là đại lượng đúng để cắt một biểu thức — phạm vi của nó là chỗ mọi ngoặc đã đóng.
  Đo lại 6 chốt ấy bằng cách cắt mới: **cả 6 đều có bài canh riêng**.

  Thứ hai, phép đo này trước nay sống trong thư mục tạm của một phiên làm việc, và `DevStatus.md`
  trỏ cột *Lệnh kiểm* vào đúng đường dẫn đó. Một con trỏ tới thứ sẽ biến mất, và **không gì kêu**
  khi nó biến mất — người sau đọc dòng ấy, chạy lệnh, nhận "không tìm thấy tệp", rồi không có cách
  nào biết phép đo từng cho ra số gì.

- **Gãy gì nếu bám bản cũ.** Ai đọc mục *Việc còn treo* bản trước sẽ thấy dòng "6 chốt không đo
  được" kèm chẩn đoán *"làm mất binding bên trong"* và đề xuất *"đảo vế thay vì gỡ khối"*. **Cả hai
  đều sai**, và sai theo hướng dẫn người sau đi nhầm đường: không có binding nào bị mất, và đảo vế
  không sửa được cái gì. Dòng ấy đã được thay bằng nguyên nhân thật.

## 2026-09-06 — nhãn trạng thái tự khai bị gỡ khỏi mọi tệp đặc tả

- **Đổi gì.** Bảy tệp trong `Specs/` bỏ hai hàng siêu dữ liệu: `Trạng thái` (mang chữ `DRAFT`) và
  `Bộ trạng thái` (hàng chỉ tồn tại để giải nghĩa hàng trên). `Specs/README.md` bỏ luôn cột
  `Trạng thái` trong bảng mục lục. Hàng **`Người duyệt | chưa ai duyệt`** giữ nguyên ở mọi tệp, và
  khối ⚠ ở `Specs/README.md` được nói rõ nó đang thay cho cái vừa gỡ. Ba chỗ khác đổi câu chữ:
  `Specs/Resource-Dictionary.md` §2 thôi tên là *"Từ điển canonical"*, và hai chỗ trong
  `REGISTRATION-STANDARD.md` thôi dùng chữ `canonical` để chỉ bản của kho khác — nói **"bản phải
  trích"**, vì đó mới là điều đo được.

- **Vì sao.** Một nhãn trạng thái chỉ có nghĩa khi có cổng chuyển nó. Không cổng nào trong kho đọc
  hàng đó — rà toàn bộ tệp được git theo dõi, không tệp `.mjs`/`.ts`/`.sh`/`.yml` nào chạm tới nó.
  Nhãn không ai chuyển thì nó **không tự già**: nó ghi `DRAFT` mãi, kể cả sau khi đặc tả đã được
  dùng để dựng hai validator và một SDK. Thứ nó định nói — "chưa qua duyệt" — đã có sẵn ở hàng
  `Người duyệt`, và câu đó **sai đi ngay** khi có người duyệt thật. Giữ cả hai là giữ một bản khai
  kiểm được cạnh một bản khai không kiểm được, và bản không kiểm được thì đứng ở đầu tệp.
  Đối xứng bị bỏ sót lúc thêm nhãn (mục **2026-08-13** dưới): luật cấm tài liệu tự phong vai được
  đọc như luật cấm phong vai **CAO** (`canonical`, `final`), nên một vai **THẤP** đi lọt — dù nó
  cùng là một tài liệu tự khai một thứ về chính nó mà không ai cưỡng chế.

- **Gãy gì nếu bám bản cũ.** Ai từng lọc tệp theo hàng `Trạng thái` sẽ không thấy hàng đó nữa; câu
  hỏi *"tệp này qua duyệt chưa"* nay đọc ở hàng `Người duyệt`. Và đừng đọc việc **gỡ nhãn** thành
  **nâng cấp trạng thái** — không tệp nào trong `Specs/` được ai duyệt, hôm nay cũng như hôm qua.

## 2026-09-05 — đường hồi sinh so **cả bản ghi**, và ba câu trong mã nói lệch thực tế

- **Đổi gì.** `pure_revive` trong nhánh `UpdateEntry` của `registry.ak` thôi liệt kê từng trường,
  đổi sang `entry_out == PlatformEntry { ..entry_in, status: Active }`. Ba khối chú thích được viết
  lại vì chúng nói mạnh hơn hoặc im hơn thực tế: nhóm quản trị ở `platform.ak` nay trỏ tới giả định
  v1 (`registry_authority` và `governance_ref` cùng một committee ⇒ "hai bên" là một bên); nhánh
  Migrate nói rõ vì sao nó **không cần** mã riêng cho `substrate_flags`; và `M-VER` nói rõ
  `spec_version` là **nhãn**, thứ ép hình dạng datum là **arity** của validator đích.
  `Specs/Math-Spec.md` §D8-b viết lại theo.
- **Vì sao.** Danh sách viết tay là chỗ thứ tư phải quét mỗi lần lược đồ thêm trường, trong khi ba
  chỗ kia đều nhận trường mới qua một phép so trên cả bản ghi. Nó đã bỏ sót thật: `substrate_flags`
  vào lược đồ và vào `governed_fields_changed` cùng ngày 2026-09-02, danh sách này không theo kịp —
  cùng một trường, hai đường đi, hai luật. Trình biên dịch không kêu, vì thiếu một vế trong một hội
  chỉ làm vị từ **lỏng hơn**, không làm nó sai kiểu.

  Phép so mới **tương đương** bản cũ tại chỗ nó đứng, và đó là thứ đếm được chứ không phải tin: 12
  trường = `status` (chừa ra) + `spec_version` (U-VER ép ngay trên) + sáu trường định danh (U-ID) +
  bốn trường quản trị (danh sách cũ). Cái đổi không phải mức chặt, mà là **ai chịu trách nhiệm nhớ**.
- **Gãy gì nếu ai đó bám bản cũ.** Script hash `registry` đổi (`registry_beacon` không đổi). Miễn
  phí vì chưa deploy mạng nào — giá trị hiện hành đọc từ `onchain/plutus.json`, không chép vào đây.

  Và một điều kiện trong `Math-Spec` §D6 **hết hiệu lực một nửa**: yêu cầu "trường mới phải vào CẢ
  `governed_fields_changed` LẪN `pure_revive`" nay chỉ còn vế đầu. Ai đang dùng bản cũ của điều kiện
  đó sẽ đi tìm một chỗ không còn cần sửa.

## 2026-09-05 — ô khai nền hạ tầng, và hai ngưỡng hạng đặt sai chiều

- **Đổi gì.** Ba chỗ trong chuẩn đăng ký và bộ chấm:
  - Chuẩn có **§2.6** mới — ô `nen_su_dung`, khai bằng **tên nền** (tập đóng ở `codes.json` mục
    `substrate_bits` mới), ánh xạ sang trường on-chain `substrate_flags`. `PlatformConfig
    .substrateFlags` thành **bắt buộc**, bộ dựng giao dịch bỏ đệm `?? 0n`.
  - `IN-3` — hạng cao nhất của trục hạ tầng — đòi `bang_chung_khong_phu_thuoc` theo dạng
    `<lệnh tra lại được> → <kết quả nhận được>`.
  - `L1` đòi `evidence_min = 1`.
  - Bộ chấm thêm phép kiểm chéo: khai `TK-1`/`TK-2` mà `nen_su_dung` không có `magic` thì **nêu**
    chỗ lệch (nêu chứ không chặn — máy không biết bên nào đúng).
- **Vì sao.** Cả ba là cùng một hình dạng: một lời khai đi được qua cổng mà không người nào đứng sau
  nó. `substrate_flags` lên chuỗi từ một giá trị đệm ⇒ hồ sơ mang câu *"dịch vụ này không dùng nền
  nào của hệ"* mà không ai phát ra. `IN-3` có `needs: []` **giống hệt** `IN-0` là hạng thấp nhất
  cùng trục — một mệnh đề **phủ định** lên hạng cao nhất mà không phải nộp gì. Và `L1` là hạng gắn
  với việc **nhận thưởng**, `L3` gắn với uy tín — nên vé nhận tiền đang rẻ hơn vé nhận uy tín.
- **Gãy gì nếu ai đó bám bản cũ.** Mã gọi SDK **không biên dịch được** nếu không truyền
  `substrateFlags` — đó là chủ ý, vì đường im lặng cũ ghi một lời khai lên chuỗi. Hồ sơ đang khai
  `IN-3` mà không có ô bằng chứng thì **tụt hạng trục hạ tầng**; hồ sơ ở `L1` không có lời khẳng
  định nào từ `EV-1` trở lên thì **tụt xuống `L0`**. Cả hai đọc đúng là hồ sơ chưa đủ dữ kiện, không
  phải hồ sơ bị phạt.

## 2026-09-01 — ô hồ sơ bị ghim về địa chỉ **enterprise** (`R-ADDR` · `U-ADDR` · `M-ADDR`)

- **Đổi gì.** Ba dòng ràng buộc mới, cùng một bất biến ở ba cửa của vòng đời hồ sơ: ô hồ sơ ra phải
  có `stake_credential == None`. Cửa đúc (`registry_beacon.ak`), nhánh Update và nhánh Migrate
  (`registry.ak`). Helper `util.has_no_stake_part`. Kèm `Math-Spec.md` §8 dòng **T16** và ba mục
  trong `Tech-Spec.md`.
- **Vì sao.** `is_at_script` — thứ mọi phép đếm và phép tìm của hai validator dùng — cố ý chỉ so
  **payment credential**, và rà toàn kho thì **không dòng nào so `stake_credential`**. Nên một ô hồ
  sơ đặt ở biến thể stake của đúng `registry_hash` qua được **mọi** ràng buộc đang có: payment
  credential đúng, beacon NFT thật, `U-SINGLE` đếm đủ một ô. Hồ sơ hợp lệ, và **tàng hình** với
  `utxosAt(<địa chỉ enterprise>)` — đường mà bên tích hợp NGOÀI kho dùng.

  ⚠ **Đính chính (2026-09-01):** bản đầu của mục này viết đó là đường `scripts/02_*`/`03_*` "thật sự
  dùng". Sai — `utxosAt(` có **0** call site trong kho (3 dòng khớp đều là chú thích); `scripts/03_*`
  đọc bằng `utxosByOutRef`; `config.ts:126` chỉ **dựng** địa chỉ. Bản vá vẫn đúng, nhưng bên hưởng
  lợi là bên ngoài kho — và biết đúng bên hưởng lợi là điều kiện để cân cái giá (bỏ quyền uỷ thác
  của mọi ô hồ sơ, ép đích di trú phải enterprise).

  Thiệt hại không phải mất tiền — sổ không giữ giá trị (PK1). Thiệt hại là sổ chỉ đường mà đường đọc
  chuẩn không ra mục, tức đúng thứ sổ này tồn tại để làm. Và nó im: không phép đo nào đỏ.

  Phép đếm **không** được sửa để đóng chỗ này — gộp stake vào phép tìm là mở lại double-satisfaction
  C1/C2/M1. Nên đếm giữ theo payment hash, ô ra ghim thêm bằng một vị từ riêng.

  Ghi lại một chỗ bản ghi cũ **nói sai**: chỗ này từng được xếp là "không đóng được ở
  `registry_beacon` — validator chỉ biết `registry_hash`, giới hạn cấu trúc". Câu đó đúng với cách vá
  `reg_out.address == own_addr` (beacon không biết `own_addr`), và **sai** với cách vá này, vì
  `has_no_stake_part` chỉ đọc chính ô ra. Cửa sinh đóng được, và đóng ở đó mới là chỗ đáng đóng nhất:
  không hồ sơ nào ra đời ở chỗ đường đọc chuẩn không tới.
- **Gãy gì nếu ai đó bám bản cũ.** **Script hash đổi cả hai** — `registry`
  `d4202913…65f6` → `d10bb50d…0115`; `registry_beacon` `e596b61f…bd6f` → `73a25648…b97d`. Ai đã ghim
  hash cũ vào tham số, địa chỉ, hay tài liệu thì phải cập nhật. Miễn phí lúc này vì **chưa deploy
  mạng nào** (`find . -iname '*LIVE_DEPLOY*'` rỗng) — sau hồ sơ đầu tiên lên chuỗi thì không.

  Và: ô hồ sơ **thôi uỷ thác được** phần ADA khoá trong nó. Đánh đổi có chủ ý — mỗi ô chỉ min-ADA,
  đổi lại bỏ được một câu không có người trả lời: ai giữ stake credential của ô hồ sơ.

---

## 2026-08-15 — `T-RECEIPT` có **miền** (`D-RECEIPT`), và `tồn liên lạc` có điều kiện thứ tư

- **Đổi gì (hai chỗ, hai nhà nêu).**
  - `Specs/Math-Spec.md` §13.1.1 **mới**: `T-RECEIPT` chỉ áp cho lời khai **phát biểu sai được** về
    một sự việc **ngoài chính lời khai**. Lời khai tự chứng (khoá là `hash(dạng chuẩn tắc)`) nằm
    **ngoài** miền — nó là một cái **tên**, không phải biên nhận, nên không có nghĩa vụ nào phát
    sinh để mà phân hạng. Kèm phép thử của PhoenixKey (*"khai vống thì khai thế nào?"*) đã siết:
    phải hỏi về **mệnh đề mà khoản tiền phụ thuộc vào**, không hỏi về thứ được băm.
  - `REGISTRATION-STANDARD.md` §5 bước 2: `tồn liên lạc` từ **ba** điều kiện lên **bốn** — lần thử
    trên kênh công khai phải **gọi đích danh đầu mối người thật** trong hồ sơ; mở issue trống không
    tính.
- **Vì sao.**
  - PhoenixKey đề nghị thêm một **nhánh** *"hoặc (b) nội dung tự chứng"* vào phép tuyển. Không nhận
    cách phát biểu đó: nhánh (b) là một **đường cấp quyền**, và ai cũng đi được bằng cách băm lời
    khai của mình lại — `hash("tôi đã phục vụ 1000 yêu cầu")` tự chứng hoàn hảo trong khi con số
    1000 thì bịa. Đặt làm **miền** thì cái chặn nằm trong cấu trúc: ngoài miền = **không có quyền
    nào được cấp**, không phải quyền cấp theo lối khác.
  - ProofChat nêu: hồ sơ do **agent** giữ chỉ đọc kênh công khai khi có người mở phiên, nên mốc
    "≥7 ngày" đo bằng lịch có thể ứng với 0 lần đọc. `tồn liên lạc` treo niêm yết của người khác ⇒
    chi phí phải đặt lên bên **hành động**, không đặt lên bên **im lặng**.
- **Gãy gì nếu bám bản cũ:** ai đang định dùng "nội dung của tôi content-addressed" làm căn cứ đòi
  entitlement sẽ không còn cửa — tự chứng đưa ra khỏi miền, không đưa lên hạng. Và ai đã ghi nhật ký
  rà soát đủ ba điều kiện cũ mà lần thử công khai **không gọi đích danh** thì nhật ký đó chưa đủ:
  chưa đặt được `tồn liên lạc`, phải thử lại cho đúng hình.

## 2026-08-15 — `pending` không những không chặn Sybil, nó **nghiêng về phía kẻ giả**

- **Đổi gì:** `Specs/Math-Spec.md` §13.4 mục 1 nâng lên: điều kiện thăng *"qua `W` epoch không phát
  hiện lỗi"* thưởng đúng thứ Sybil dư mà người thật thiếu — **thời gian không tốn chi phí**. Node
  thật phải chạy máy `W` epoch; node giả chỉ cần **không làm gì** `W` epoch. (PhoenixKey nêu.) Cùng
  mục, chứng cứ về cổng `loa ≥ 1` siết chặt hơn: **mọi** chỗ dựng `EpochContributionV2` trong toàn
  kho `lampnet-hivemind` đều nằm trong `#[cfg(test)]` — cổng đó gác một con đường chưa ai đi.
- **Vì sao:** bản trước mới nói `pending` *"không chặn"*. Nói thế còn nhẹ và còn để ngỏ cho một người
  đọc lạc quan nghĩ rằng nới `W` sẽ chặt hơn.
- **Gãy gì nếu bám bản cũ:** ai đang coi `W` là tham số chờ hiệu chuẩn đang giải sai bài. Không phải
  hiệu chuẩn sai — **sai loại điều kiện**. *"Không bị bắt lỗi"* thì cả hai bên đều đạt bằng cách nằm
  im, nên không con số `W` nào tách được họ. Đổi số vô ích; phải đổi loại.

## 2026-08-15 — `R1` chuyển từ lời hứa của người sang phép kiểm của máy; và bộ chấm thôi đỏ khi hồ sơ chỉ THIẾU

- **Đổi gì:** chuẩn đã có căn cứ từ chối `R1` (trùng `platform_id`) từ đầu, nhưng **không có gì
  kiểm** — nó chỉ là một dòng chữ chờ người ký nhớ ra. Nay `tools/check-registration.mjs` quét
  **toàn** thư mục hồ sơ kể cả khi được gọi để chấm lẻ một tệp, vì `R1` là tính chất của **tập** hồ
  sơ chứ không của một tệp. Trùng khít ⇒ đỏ. Trùng **sau chuẩn hoá đồng hình** (bỏ dấu tiếng Việt,
  `0↔o`, `1↔l↔i`, `5↔s`, bỏ ký tự phân cách) ⇒ chỉ **nêu ra**, không tự từ chối — "gây nhầm lẫn" là
  phán đoán của người, không phải của máy. Cùng lúc, mã thoát tách `thiếu dữ kiện` khỏi `sai hình
  dạng`: thiếu **không** còn làm bộ chấm đỏ.
- **Vì sao:** hai chỗ nói ngược nhau. Chuẩn §2 viết *khai đúng thì hồ sơ được tiếp nhận, dù khai
  "chưa đạt"; chỉ khai sai sự thật mới là căn cứ từ chối* — nhưng bộ chấm gộp THIẾU vào rổ hỏng, nên
  một hồ sơ hợp lệ khai thật lòng "tôi chưa đạt" vẫn làm cổng đỏ. Cổng đỏ vĩnh viễn là cổng bị người
  ta học cách bỏ qua, và lúc đó nó không gác gì nữa.
- **Gãy gì nếu bám bản cũ:** kịch bản nào đang đọc mã thoát của `check-registration.mjs` như "0 =
  mọi hồ sơ đã đủ dữ kiện" sẽ hiểu sai — 0 nay chỉ nói *không có hồ sơ nào sai hình dạng và không có
  `platform_id` trùng khít*; hồ sơ thiếu dữ kiện vẫn cho 0. Muốn biết còn thiếu thì đọc dòng tổng
  kết, đừng đọc mã thoát.

## 2026-08-15 — Tiêu chí biên nhận `T-RECEIPT` vào đặc tả toán (`Specs/Math-Spec.md` §13)

- **Đổi gì:** câu hỏi *"biên nhận đã ký = quyền ngay, hay đơn chờ tới khi neo on-chain?"* được chốt
  là **hỏi sai kiểu** và thay bằng một tiêu chí cấu trúc: biên nhận thành quyền ngay lúc ký ⟺ **bên
  chịu thiệt nếu nó sai chính là bên đã kiểm nó**, bằng chứng cứ bên đòi tiền không bịa được
  (`T-RECEIPT`, dẫn từ `T-NO-THIRD-PARTY`). Hệ quả thi công: **một** kiểu biên nhận mang tham số
  `W`, không hai kiểu. Nội dung này trước nằm trong một bản nháp ở `_Agents/` — thư mục bị
  `.gitignore`, nên một quyết định load-bearing đang sống ngoài repo. Nay chuyển vào đặc tả.
- **Vì sao:** hội đồng bốn chuyên gia không hội tụ vì hai bên đang nói về hai đường thanh toán khác
  nhau của LampNet. Tiêu chí cấu trúc giải tán câu hỏi thay vì chọn một vế.
- **Gãy gì nếu bám bản cũ:** ai đang chờ một quyết định "entitlement hay pending" cho **mọi** biên
  nhận sẽ chờ mãi — câu trả lời phụ thuộc đường thanh toán. Và ai định siết thêm phép kiểm để đưa
  đường pool về `W = 0` đang làm việc vô ích: `T-RECEIPT` hỏi **ai chịu thiệt**, không hỏi kiểm
  chặt tới đâu.

## 2026-08-13 — Tách đặc tả toán ra tệp riêng (`Specs/Math-Spec.md`)

- **Đổi gì:** phát biểu hình thức của mười một bất biến `PK1…PK11`, mô hình tin cậy khi định tuyến
  phí, và bảng kẻ tấn công **chuyển** khỏi `Specs/CONTRACT.md` (§8 và §3.2 của bản trước) sang
  `Specs/Math-Spec.md`. `CONTRACT.md` giữ lại một **chỉ mục ý định** một dòng mỗi bất biến, trỏ sang.
- **Vì sao:** Registry ở tầng hạ tầng nền và là hai validator on-chain, nên chuẩn StandardSpec đòi đủ
  bốn đặc tả — đang thiếu hẳn đặc tả toán. Nội dung đã tồn tại, chỉ nằm sai chỗ.
- **Gãy gì nếu bám bản cũ:** ai trích `CONTRACT.md §8` để lấy phát biểu đầy đủ sẽ chỉ còn thấy một
  dòng tóm tắt. Đường dẫn mới: `Specs/Math-Spec.md` §7 (bất biến), §6.2 (tin cậy), §8 (kẻ tấn công),
  §14 (giới hạn).

## 2026-08-13 — Mệnh đề duy nhất `platform_id` bị khai thẳng là KHÔNG chứng minh được

- **Đổi gì:** mệnh đề "`platform_id` duy nhất" được phát biểu hình thức (`P-UNIQUE`) rồi **bác bằng
  phản ví dụ hai giao dịch** trong `Specs/Math-Spec.md` §14 L1, thay vì để nó nằm lẫn trong phần
  known-gap của `CONTRACT.md`.
- **Vì sao:** `registry_beacon` không one-shot, nên on-chain không biết một `platform_id` đã từng
  được đúc. Để nó trông như đã chứng minh là mời người ta tin sai.
- **Gãy gì nếu bám bản cũ:** ai đọc `PK3` rồi tưởng tính duy nhất được bảo đảm bằng mật mã đang
  định tuyến phí trên một giả định sai. Van thay thế: kiểm trùng ở SDK + kỷ luật ký của authority.

## 2026-08-13 — Bốn đặc tả được ghi trạng thái thật là CHƯA DUYỆT

- **Đổi gì:** thêm khối siêu dữ liệu (phiên bản, trạng thái, tầng phạm vi, người viết, người duyệt,
  ngày cập nhật) vào đầu mọi tệp trong `Specs/`, dùng bộ trạng thái đóng của StandardSpec. Mọi tệp
  ghi `DRAFT` và "chưa ai duyệt".
- **Vì sao:** chuẩn quy định phía sau chỉ được bắt đầu khi đặc tả phía trước đã duyệt. Không tệp nào
  từng qua cổng đó. Đánh dấu duyệt hộ ai là làm hỏng chính cái cổng.
- **Gãy gì nếu bám bản cũ:** ai từng đọc dòng "khung interface đã chốt" trong `Feat-Spec.md` và hiểu
  là đã duyệt thì hiểu sai — "chốt" ở đó nghĩa là tác giả không tự đổi nữa, không phải đã qua duyệt.

## 2026-08-13 — Hạ các con số kiểm thử không kiểm chứng được

- **Đổi gì:** trong `Specs/Exec-Spec.md`, hai mục "Tiêu chí xong" đang đánh dấu hoàn thành kèm
  "137 pass" và "86 test xanh" bị hạ xuống chưa hoàn thành, thay số bằng **lệnh kiểm**
  (`cd onchain && aiken check`, `cd offchain && npm test`). Mục tương tự ở `Specs/README.md` bỏ hẳn số.
- **Vì sao:** các số đó đo ngày 2026-07-29 ở cây Treasury, trước đợt sửa validator v2, nên không còn
  đối chiếu được từ nội dung repo. Số chép tay tạo ra một sự thật không ai kiểm lại được.
- **Gãy gì nếu bám bản cũ:** ai trích "86 test xanh" làm bằng chứng cho mốc M4 đang trích một con số
  không có nguồn sống. Chạy lệnh, đừng chép số.

## 2026-08-13 — Đổi tên `Specs/ONBOARDING.md` thành `Specs/onboarding.md`

- **Đổi gì:** đổi tên tệp cho khớp quy ước (viết hoa toàn bộ chỉ dành cho từ viết tắt).
- **Vì sao:** dọn nốt đợt đổi tên theo StandardSpec đã làm ở `e62cb5e` (TECH→Tech-Spec,
  FEAT→Feat-Spec, EXEC→Exec-Spec) nhưng bỏ sót tệp này.
- **Gãy gì nếu bám bản cũ:** mọi liên kết `Specs/ONBOARDING.md` chết. Đã vá ở `Specs/README.md`.
  **Còn hai chỗ ngoài thư mục `Specs/` chưa vá** — `README.md` gốc repo (hai chỗ) và
  `REGISTRATION-STANDARD.md`. Kiểm bằng
  `grep -rn 'ONBOARDING' --include='*.md' . | grep -v '/_Agents/'`.

## 2026-08-13 — Tiêu đề tệp đổi từ "PlatformKit" sang "Registry"

- **Đổi gì:** bốn tệp trong `Specs/` mở đầu bằng tiêu đề "PlatformKit" (tên module cũ) đổi sang
  "Registry"; các chỗ dùng "PlatformKit" như **tên module** trong thân tệp cũng đổi theo.
- **Vì sao:** PlatformKit là tên lớp này khi nó còn sống trong repo LAMP. Giữ tên cũ ở tiêu đề làm
  người đọc tưởng đây là hai thứ khác nhau.
- **Gãy gì nếu bám bản cũ:** chữ "PlatformKit" **còn lại có chủ ý** ở những chỗ chỉ **đường dẫn lịch
  sử trong repo LAMP** (`PlatformKit/offchain/...`). Đừng đổi nốt những chỗ đó — đổi là làm chết
  đường dẫn thật.

## 2026-08-13 — Cặp `ChangeLog.md` + `DevStatus.md` ở gốc repo

- **Đổi gì:** dựng hai tệp này theo rule vệ sinh nhà agent (`$SYSTEME_HOME/_rules/agent-hygiene.md`
  §3). Repo một module ⟹ một cặp ở gốc.
- **Vì sao:** đã đo được ba vụ mất công sức cùng một cơ chế ở các repo khác — không có nơi nào ghi
  "đã build cái gì, và nó đang ở đâu".
- **Gãy gì nếu bám bản cũ:** agent nào còn quét repo để đoán hiện trạng là đang làm sai quy trình.
  Đọc `DevStatus.md` trước.
