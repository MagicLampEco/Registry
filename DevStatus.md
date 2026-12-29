# DevStatus — Registry

**Đây là ảnh chụp HIỆN TẠI, ghi đè mỗi đợt việc. Đây là nơi DUY NHẤT phát biểu hiện trạng của repo
này.** Chuyện đã xảy ra ghi ở [`ChangeLog.md`](./ChangeLog.md) — tệp đó cấm phát biểu hiện trạng, tệp
này cấm kể lịch sử.

Cần hiểu Registry thì đọc **hai tệp này trước**. Đừng quét repo, đừng đoán.

Cập nhật cuối: **2026-12-29**.

---

## Trạng thái từng phần

Trạng thái là **tập đóng chín bậc** (`$SYSTEME_HOME/_rules/agent-hygiene.md` §3.3):

`chưa làm` → 🔴 `làm ngoài git (CHƯA track)` → `đang làm (nhánh X)` → `xong local (commit Y)` →
🔴 `đã push chưa PR (nhánh X)` → `có PR (#N)` → `đã merge (commit Z)` → `đã deploy testnet (hash/tx)`
→ `đã deploy mainnet (hash/tx)`

Hai bậc 🔴 là hai chỗ công sức bốc hơi. `làm ngoài git` nặng hơn — git không cứu được.

| Thứ | Trạng thái | Neo | Lệnh kiểm | Chặn cái gì | Cập nhật |
|---|---|---|---|---|---|
| Validator on-chain v2 (`registry.ak`, `registry_beacon.ak`, `platform.ak`, `util.ak`) | `đã merge (commit c63372e)` | PR #8 gộp vào `main` 2026-08-15 | `git log --oneline main -- onchain/` ; `cd onchain && aiken check && aiken build` | Math-Spec, Tech-Spec §1–§5, toàn bộ SDK off-chain | 2026-08-17 |
| Kiểm thử on-chain (`registry_test.ak`, `registry_beacon_test.ak`) | `đã merge (commit c63372e)`. Độ phủ **đã đo bằng đột biến, không suy từ số bài xanh**: 52 chốt · **47 có bài canh riêng · 5 hở · 0 mù**. Năm cái hở không phải năm lỗ — chúng được ghim theo CẶP, xem mục *Việc còn treo* | cùng PR; vá độ phủ ở PR #33 | `cd onchain && aiken check` cho số bài; `node tools/dot-bien.mjs` cho ĐỘ PHỦ — hai đại lượng khác nhau, số bài xanh không nói gì về cái thứ hai | mốc M2, M3 của Exec-Spec | 2026-09-06 |
| SDK off-chain (`offchain/`) | `đã merge (commit c63372e)` | cùng PR | `npm test` ; `npm run typecheck` | mốc M4, M5 | 2026-08-17 |
| `bench/`, `examples/`, `tests/` | `đã merge (commit c63372e)` | cùng PR | `git ls-files bench/ examples/ tests/` (có tệp = đã track) | đo ExUnit, kịch bản E2E | 2026-08-17 |
| `Specs/Math-Spec.md` (đặc tả toán) | `đã merge (commit c63372e)` | cùng PR | `git log --oneline main -- Specs/Math-Spec.md` (**có** dòng = đã vào `main`) | cổng duyệt của cả bốn đặc tả | 2026-08-17 |
| `Specs/{CONTRACT,Tech-Spec,Feat-Spec,Exec-Spec,README}.md` + `onboarding.md` | `đã merge (commit c63372e)` | cùng PR | `git status --short -- Specs/ onboarding.md` (rỗng = không còn sửa treo) | — | 2026-08-17 |
| `Registrations/codes.json` | `đã merge` — sửa gần nhất ở PR #30: khối `substrate_bits` mới (ánh xạ tên nền → bit), `IN-3` đòi bằng chứng vắng mặt, `L1` đòi `evidence_min = 1` | PR #8; sửa tiếp ở `34db63b` (R1 hai mức), đợt rà 2026-08-17, PR #30 ngày 2026-09-05 | `node tools/check-registration.mjs` ; `bash tools/test-check.sh` | hồ sơ đăng ký | 2026-09-05 |
| Quyết định `platform_id` do NGƯỜI đặt hay MÁY sinh | `đã merge (commit 51c5401)` — câu hỏi đã được nhặt lại vào `Math-Spec.md` L1, **chủ nhân chưa chốt** | PR #10, base `main` | `grep -n 'platform_id' Specs/Math-Spec.md \| head` | cửa sổ đóng lúc hồ sơ đầu tiên lên chuỗi | 2026-08-17 |
| Nhánh `chore/poc-arity-va-thu-tu-hop-thu` | `đã merge` — PR #12 gộp. ⚠ Dòng dưới giữ nguyên câu chữ lúc đang chờ, đọc như **lịch sử**, không đọc như hiện trạng | `main` ở `0eedb94` (PR #11 gộp 2026-08-17, CI run `31993451399` **xanh**); nhánh chứa PoC arity, năm dữ kiện D1–D5 cho câu `platform_id`, mục bằng chứng phủ định, phép thử cho `R3`, ví dụ thứ tư và thứ năm của §13.1.1, mục giới hạn `L9`, ba điều kiện của đường ngoài-chuỗi, và loạt sửa tên tổ chức | `GH_TOKEN=$TOKEN gh pr view 12 -R MagicLampEco/Registry --json state,mergeable` ; `cd onchain && script -q /dev/null aiken check` | câu `platform_id` — nhưng hạn chót **có điều kiện**: D4 chỉ áp nếu `display_name` buộc lên chuỗi, và D5 trả lời là **không buộc** | 2026-08-30 |
| Nhánh `fix/ghim-dia-chi-ho-so-khong-phan-stake` | `XONG` — gộp qua PR #15 ngày 2026-09-01. Ghim ô hồ sơ về địa chỉ **enterprise** ở cả ba cửa (`R-ADDR`/`U-ADDR`/`M-ADDR`), đóng lỗ TÀNG HÌNH Math-Spec §8 T16 | đo lúc làm: `aiken check` 116 kiểm 0 lỗi (nền 113) · đột biến gỡ ba dòng gác ⇒ đúng ba bài kiểm mới đỏ, không bài nào khác đổi · `vitest` 218/218 · `tsc` 0 · `test-check.sh` 18/0 | `aiken check` tại `onchain/` ; `aiken build && grep -o '"hash": "[a-f0-9]*"' plutus.json \| sort -u` | **script hash ĐỔI CÓ CHỦ Ý**, miễn phí vì chưa deploy mạng nào. ⚠ Dòng này KHÔNG chép giá trị hash: bản trước chép cặp `d10bb50d…0115` / `73a25648…b97d`, và hai giá trị ấy đã chết sau hai lần đổi tiếp theo mà không dòng nào kêu. Hash hiện hành đọc từ `onchain/plutus.json` bằng lệnh ở cột bên trái | 2026-09-05 |
| `OVERVIEW.md` — giới thiệu cho người ngoài hệ | `đã merge` (PR #32, 2026-09-05) | 159 dòng; ba góc phản biện ngôn từ chạy trước khi đẩy | `command grep -c 'OVERVIEW' README.md` (phải ≥ 2 — bảng *bắt đầu từ đâu* và bản đồ kho) | chỗ bắt đầu cho người chưa biết kho này là gì | 2026-09-05 |
| Triển khai chính thức (mọi mạng) | `chưa làm`. Preprod chỉ có các bản **chạy thử E2E**: `registry_authority` là khoá ví thử, hồ sơ mang tên `e2e-test-*`, không phải sổ của hệ | `scripts/04_e2e_preprod.ts` | `find . -iname '*LIVE_DEPLOY*'` (rỗng = chưa deploy) | mốc M5, M6 | 2026-12-25 |
| Duyệt đặc tả | `chưa làm` — **không tệp nào ở `Specs/` được duyệt, và kho KHÔNG có cơ chế nào chuyển trạng thái ấy**. Nhãn tự khai `DRAFT` đã gỡ 2026-09-06 vì nó khai một quy trình không tồn tại; thứ nó định nói nằm ở hàng `Người duyệt`, và hàng đó sai đi ngay khi có người duyệt thật | `Specs/*.md` khối siêu dữ liệu; `Specs/README.md` khối ⚠ dưới bảng mục lục | `command grep -c 'chưa ai duyệt' Specs/*.md` — mọi tệp phải ra **≥1**. Tệp nào ra `0` là tệp đó đang **im** về việc chưa duyệt, và im ở đây đọc ra "đã duyệt" | theo chuẩn StandardSpec: mọi thứ dựng phía sau đang chạy trước cổng | 2026-09-06 |

**Không chép số kiểm thử vào tệp này.** Cột *Lệnh kiểm* là để người sau chạy một cái là biết. Số cũ
đã đo (`137 pass` cây Treasury, `86 pass` off-chain, `30/30` cây này) đều đo **trước** đợt sửa v2 và
**không còn đối chiếu được** — đã hạ khỏi `Specs/Exec-Spec.md` ngày 2026-08-13.

---

## Việc còn treo, biết mà chưa làm

| Việc | Vì sao chưa | Lệnh kiểm |
|---|---|---|
| SDK đọc kho Treasury đời `asset-shards` chưa đo trên kho do script thật của đời đó giữ | Treasury chưa triển khai đời này lên mạng nào. Bài kiểm dùng mẫu CBOR do bộ kiểm Aiken của Treasury ghim, và `planSeed` thật khi đặt `TREASURY_SDK` | `npx vitest run tests/registryQuery.test.ts tests/treasuryPlanSeed.test.ts` |
| ~~16 trong 52 chốt on-chain không có bài kiểm nào canh riêng~~ — **VÁ 2026-09-05**, đo lại còn **5**, và 5 cái đó không phải lỗ (xem dòng dưới). Nền: gỡ hẳn từng `expect` rồi chạy trọn bộ ⇒ 16 chốt gỡ ra mà **0 bài đỏ**, gồm `R-SIG` (authority ký lúc đúc), `R-MINT-1`, `R-NAME`, `R-POLICY`, `R-GOVSELF`, `S-GOVSELF`, `U-NFT`/`M-NFT`, `U-SHAPE`/`M-SHAPE` | Gốc chung ở 11/16: bài âm tính lệch ca hợp lệ ở **hai** chỗ, chỗ thứ hai thêm vào vì "đằng nào cũng đỏ trước đó" ⇒ bài chết ở chốt sớm hơn và **mang tên một chốt nó không canh**. Bằng chứng: gỡ `R-SIG` rồi `aiken check -m register_no_authority_sig` → **vẫn PASS** | `node tools/dot-bien.mjs` — gỡ từng chốt, chạy trọn bộ, in chốt nào còn hở, rồi khôi phục. ~10 phút |
| 🟡 **5 chốt còn lại là trạng thái THỨ BA, không phải "còn 5 lỗ".** Bốn cái đầu là hai CẶP `U-NFT` và `M-NFT` trong `registry.ak` — mỗi cặp là hai dòng **tương đương logic**, vì `identity_preserved` và `value_not_drained` đã ép chúng bằng nhau ở hai đầu. Cái thứ năm là `R-MINT-1` vế `dict.size`, bị **bao hàm** bởi phép gán ngay dòng sau nó: khớp `[Pair(…)]` chỉ thành công khi dict có đúng một phần tử | Hành vi **vẫn được ghim**, chỉ ghim theo CẶP chứ không theo DÒNG. Đo: gỡ riêng `:226` → 0 đỏ; gỡ riêng `:227` → 0 đỏ; gỡ **cả cặp** → **2 đỏ** | `node tools/dot-bien.mjs --dong 226 --dong 227` (mỗi cái riêng ⇒ 0 đỏ), rồi gỡ cả cặp bằng tay ⇒ 2 đỏ; hoặc đọc chú thích tại chỗ trong hai bài `update_no_beacon_nft_in_and_out` và `migrate_no_beacon_nft_in_and_out` |
| ~~6 chốt KHÔNG ĐO ĐƯỢC bằng phép đột biến~~ — **XONG 2026-09-06**: đo lại cả 6, **cả 6 đều CÓ bài canh riêng** (đỏ 2·2·2·6·10·12). Quét lại toàn bộ: **52 chốt · 47 có bài canh · 5 hở (đúng 5 cái ở dòng trên) · 0 mù**, nền sau khôi phục 0 đỏ | ⚠ **Lý do ghi ở bản trước SAI, và sai theo hướng dẫn người sau đi nhầm.** Nó ghi *"làm mất binding bên trong"* rồi đề xuất *"đảo vế thay vì gỡ khối"* — cả hai đều trật. Nguyên nhân thật: phép đo cắt phạm vi biểu thức bằng **thụt lề**, nên với `expect or {` thụt 8 mà dòng đóng khối thụt 10, nó nhảy qua dòng đóng thật rồi bắt vào dấu `}` đóng **cả hàm** ⇒ bản đột biến nuốt phần đuôi ⇒ không biên dịch. Cắt bằng **cân bằng ngoặc** là hết — thụt lề chưa bao giờ là đại lượng đúng để cắt một biểu thức | `node tools/dot-bien.mjs` — dòng cuối phải in `0 chốt KHÔNG ĐO ĐƯỢC` |
| ~~`Specs/Tech-Spec.md` §1–§5 mô tả lược đồ v1~~ — **XONG 2026-09-01 (PR #17)** | thân §1–§5 nay tả v2 như mã thật; 44 mã đếm TỪ MÃ (14 `R-*` + 1 `S-*` + 15 `U-*` + 14 `M-*`); bốn neo `tệp:dòng` trỏ lệch đã sửa; nhánh `MigrateEntry` trước đây thiếu hẳn ở §4 nay có đủ | `npx vitest run tests/soTruongTaiLieu.test.ts` — cổng số trường, quét mọi tệp `Specs/*.md` + bốn tệp gốc. ⚠ Lệnh ghi ở đây trước đó (`grep -c "9 trường" Specs/Tech-Spec.md`) **đo sai chuỗi**: bảng lịch sử viết `\| 9 \|` trong một ô riêng, không kèm chữ "trường", nên lệnh ra 0 cả khi bảng còn nguyên lẫn khi bảng bị xoá — không phân biệt được hai ca |
| Chưa có chứng minh cơ giới hoá (Coq/Lean) | mức bảo đảm hiện tại chỉ là đọc mã + kiểm thử đơn vị | `Specs/Math-Spec.md` §14 L6 |
| Chưa audit ngoài | bắt buộc trước mainnet | `Specs/Math-Spec.md` §14 L7 |
| `registry_authority` chưa chốt ngưỡng multisig | chưa có committee thật | `Specs/Math-Spec.md` §14 L2 |
| Chưa đo kích thước script và ExUnit | chưa đặt ngưỡng | `Specs/Tech-Spec.md` §22.F bảng chỉ tiêu |
| ~~Ba gương off-chain còn TUỲ CHỌN trong khi ràng buộc on-chain là VÔ ĐIỀU KIỆN~~ — **VÁ 2026-09-24**, và con số "ba" là **sai phạm vi**: họ lỗ có **bảy** ô, không phải ba. Bảy ô: R-EPOCH (`timeBucketWindow?`) · R-GOVSELF (`registryHash?`) · S-GOVSELF và U-GOVSELF-OUT (`ownRegistryHash?`) · U-VALUE và M-VALUE (`valueIn?`/`valueOut?`) · chuyển tiếp có điều kiện ở `onboard`. Nay cả bảy bắt buộc; `registryAuthority`/`registryHash`/`beaconPolicy` đi cùng nhau trong kiểu `RegistryScripts` (`offchain/src/types.ts`), vì `beaconPolicy` được apply TỪ `registryHash` — nhận hai chuỗi rời thì gương R-GOVSELF báo xanh cho một `registryHash` sai mà vẫn đủ 28 byte. Thêm hai phép đối chiếu: `REG-AUTH`/`ONBOARD-AUTH` (`config.registryAuthority` ≠ `scripts.registryAuthority`) và `UPD-BEACON` (`scripts.beaconPolicy` ≠ `entryIn.beacon_policy`). `pureRevive` off-chain nay so CẢ BẢN GHI như on-chain (hàm `sameEntry`) | ⚠ **Vì sao bản trước đếm ra ba**: nó đo họ lỗ bằng **TÊN tham số** (`registryHash?`, `ownRegistryHash?`) trong khi họ lỗ được định nghĩa bằng **HÌNH DẠNG** — một phép kiểm gương bọc trong `if (x !== undefined)`. Vá ba ô mang tên thì lệnh cũ trả 0 và sẽ được ghi "đã vá", còn bốn ô kia không phép đo nào trỏ tới nữa. Đột biến năm chốt mới (gỡ từng chốt, chạy trọn `vitest`): đỏ 1·2·1·3·2, nền sau khôi phục 0 | Đo bằng hình dạng: `command grep -n '!== undefined' offchain/src/*.ts \| command grep -vE ':[0-9]+:[[:space:]]*//'` — mọi dòng còn lại phải KHÔNG phải gương của một `expect` on-chain (hôm nay 4 dòng: `custodyOutRef`, `changes.governance_ref`, hai dòng `registryScriptHash` của `discoverPlatforms`). Kèm `command grep -nE '(registryHash\|ownRegistryHash\|timeBucketWindow\|valueIn\|valueOut\|beaconPolicy)\?:' offchain/src/*.ts` (rỗng) |
| ~~Bốn ràng buộc on-chain chưa có gương off-chain nào: `R-VALUE`, `U-SINGLE`, `U-MINT-0`, `M-MINT-0`~~ — **ĐÓNG 2026-09-24: không gương được ở tầng này, và đã ghi lý do tại chỗ.** `U-SINGLE`/`U-MINT-0`/`M-MINT-0` đếm input/output/mint của **giao dịch**, mà các hàm builder là hàm thuần trả `plan`, không dựng giao dịch. `R-VALUE`: value ô hồ sơ do chính builder viết ra, kiểm nó là kiểm dòng vừa gõ — xanh ở cả hai cực đột biến | Việc làm được thì đã làm: `summary` của `planUpdateEntry` và `planMigrateEntry` nay cảnh báo "không được mint hay burn bất cứ gì". Trước đó chỉ `planRegister` cảnh báo mint, trong khi luật ở Update/Migrate **chặt hơn** — người đọc hai hàm kia dễ hiểu là không có hạn chế | `command grep -c 'KHÔNG GƯƠNG ĐƯỢC Ở TẦNG NÀY' offchain/src/registrationBuilder.ts` (1). ⚠ Lệnh cũ (`grep -rn 'R-VALUE\|U-SINGLE…'`, chú giải "rỗng = chưa có gương") nay trả khác rỗng vì chính khối chú thích giải thích — đừng dùng lại |
| ~~Khối "⛔ CẢNH BÁO PHIÊN BẢN" cũ hơn mã~~ — **XONG 2026-09-01 (PR #17)** | khối đổi vai thành LỊCH SỬ v1 → v2 → v2.1, giữ nguyên bảng đổi vì đó là thứ người đọc bản cũ cần. Nó còn tự khai sai hai chỗ (nói §5 và §7 "đã chép sang v2" trong khi chưa) — đã sửa cả hai | `for m in R-GOVLIVE R-GOVSELF U-GOV2 U-GOVSELF-OUT U-REVIVE U-SHAPE R-ADDR U-ADDR M-ADDR; do printf "%s " $m; command grep -c "$m" Specs/Tech-Spec.md; done` (mọi số phải > 0) |
| 🔴 **Dòng cũ ở đây ĐÃ HẾT ĐÚNG — đọc kỹ trước khi dẫn lại.** Nó ghi *"branch protection BẤT KHẢ trên gói hiện tại… kho này private trên gói free"*. Đo 2026-09-01: kho **PUBLIC** (`gh api repos/MagicLampEco/Registry --jq .visibility` → `public`), và `gh api repos/MagicLampEco/Registry/rulesets` trả **`[]`**, KHÔNG còn 403. Ruleset nay **bật được**, `CODEOWNERS` nay **cưỡng chế được** | Đây là loại hết-đúng-theo-chiều-TỐT-LÊN: không phép đo nào kêu khi một hạn chế biến mất, nên câu cũ nằm lại trong đầu người đọc. Việc còn lại là **quyết định của chủ nhân**, không phải hạn chế kỹ thuật. ⚠ Kèm một hạn chế THẬT còn nguyên: `delete_branch_on_merge` bật **không được** — `gh api -X PATCH repos/MagicLampEco/Registry -F delete_branch_on_merge=true` trả **404**, tài khoản đẩy có `push` chứ không có `admin`. Chưa bật thì xoá nhánh tay: `gh api -X DELETE repos/MagicLampEco/Registry/git/refs/heads/<nhánh>` | `gh api repos/MagicLampEco/Registry/rulesets` (`[]` = bật được, chưa đặt luật nào) |
| **`EV-2` không được xác minh trên chuỗi.** Bộ chấm chỉ khớp một chuỗi 64 hex trong câu con trỏ; nó không hỏi explorer. Một `openssl rand -hex 32` bịa ra vẫn qua. Đã tự thú tại chỗ trong `REGISTRATION-STANDARD.md` §3 | Cần một bước tra explorer trong bộ chấm, hoặc chấp nhận đây là việc của người duyệt vĩnh viễn — chưa quyết | `grep -n 'CO_TX' tools/check-registration-core.mjs` (chỉ dùng cho evidence, không gọi mạng) |
| **Luật ba-thứ chỉ được kiểm ở mức ĐỊNH DẠNG.** Chuẩn §3 nêu `git branch --contains` và `git cat-file -e` như cách kiểm, nhưng máy không chạy lệnh nào trong hai lệnh đó — chỉ khớp regex. SHA bịa đúng hình dạng vẫn qua | Chạy hai lệnh đó cần biết con trỏ thuộc repo nào và có bản sao cục bộ không; chưa có đường | `grep -n 'conTroDuBaThu' -A 8 tools/check-registration-core.mjs` |
| **R2 vế 2 máy không đọc được** — "mục (e) không nêu ai tiếp nhận nếu đội ngừng duy trì" là văn xuôi. Máy nêu vế 1, người duyệt kết. Nên R2 **không** làm CI đỏ | Muốn máy kết thì phải có ô json cho vế 2; `pointers.nguoi_tiep_nhan_khi_ngung` có trong mẫu nhưng không mã nào đòi và không dòng mã nào đọc | `command grep -n 'nguoi_tiep_nhan_khi_ngung' tools/*.mjs \| command grep -vE ':[0-9]+:[[:space:]]*//'` (rỗng = chưa DÒNG MÃ nào đọc). ⚠ Bản trước không lọc chú thích, và từ khi `check-registration-core.mjs` có một chú thích nhắc đúng tên trường này để nói *không ai đọc nó*, lệnh cũ trả 1 dòng — đọc theo chú giải cũ thành "đã có người đọc", ngược với sự thật |
| **Mã còn sống: 17 (tính cả số 21 `ENTITY_IDENTIFY` giữ chỗ từ 2026-12-01 (hoặc ngày mục ChangeLog công bố nó vào nhánh chính nếu muộn hơn — RD-1) — mã phí theo RD-10, cấp chính thức khi RD-10 được duyệt và bản ghi quyết định 2026-11-07 có trong kho, cả hai `[NEEDS-EVIDENCE]`; chưa đủ RD-5 bước (2); chốt RD-2/RD-5 ở bước dòng giá không có cổng máy, và hai hằng 64 KiB × 1024 ngày của luật trừ mã 3 không có gì báo khi giá mã 3 bên MAGIC đổi — cả hai treo), dòng giá on-chain: trần `max_op_prices` cho MỖI BEACON GIÁ** — mỗi bản consume một beacon `PriceParam`, dùng chung cho mọi platform dùng bản đó (RD-6; cụm Preprod gen 10 có sáu), trần @ `ConsumeMAGIC/onchain/lib/magiclamp/consume/pricing.ak`; đo 2026-12-01 trên `MAGIC@9181020e` = 16. Mỗi số một dòng thì đã vượt trần; 8/16 dòng có trong kịch bản deploy (mã 1, 2, 3, 4, 7, 8, 13, 20 — `priceParam` @ `MAGIC@9181020e` `scripts/deploy/09_deploy_consume.ts`); có dòng trong script không có nghĩa là đạt RD-5. Mã 21 mới giữ chỗ số, chưa đủ RD-5 bước (2), và RD-2 mới thoả một phần, nên chưa mang dòng giá hay khoá giá và chưa tính vào ngân sách dòng (`Specs/Resource-Dictionary.md` RD-2, RD-5, RD-6). Luật tạm: chưa có dòng giá, hoặc số 21 chưa cấp chính thức, thì không khai mã 21 (datum có dòng mã 21 trong lúc số còn giữ chỗ cũng vậy — luật giữ chỗ thắng); phí theo đầu cây đi mã 20, `op_count` = (tổng phí theo đầu cây của lượt, nanogic) ÷ `base_price` mã 20 (10⁶ nanogic), làm tròn lên — 20 mỗi cây chỉ là ví dụ ở giá hiện tại — theo luật tạm ở dòng mã 21. Cấp **số** không có trần; cấp **dòng giá** thì có | Trần **sẽ giảm**: ConsumeMAGIC tách `demand_mult` theo từng `op_type` (`ConsumeMAGIC/CONTRACT.md` ▸ `CC-LOAD-COUNT-UNIT`), mỗi dòng nặng thêm, số dòng chứa được đo lại khi trường mới có mã. Nâng trần đã bị loại theo đường cong MEM (32 dòng). Hình dạng cho nhiều bảng thuộc ConsumeMAGIC. Ràng buộc đang áp: cấp số không kèm cam kết dòng giá; báo ConsumeMAGIC trước khi cấp mã cần dòng giá mới | `git -C ../MAGIC show 9181020e:ConsumeMAGIC/onchain/lib/magiclamp/consume/pricing.ak \| command grep -n max_op_prices` |
| **RD-9 chưa có bề mặt thi hành trong Registry** — `Specs/Resource-Dictionary.md` buộc vector phân rã thiếu rơi vào R3, nhưng không mẫu nào có ô để khai vector | Cần thêm khối khai vector vào `Registrations/template.md` + `codes.json`, và phép kiểm tương ứng | `grep -c 'op_type\|op_count\|base_price' Registrations/template.md Registrations/codes.json` (0 = chưa có ô nào) |

---

## Không được xoá

Những định danh dưới đây **nghe như chi tiết nội bộ nhưng là hợp đồng liên bên**. Xoá, đổi thứ tự,
hay đánh số lại một cái là phá bên còn lại — mà **không test nào đỏ và không compile nào gãy**.

> ⚠ Đọc kỹ: tính tới **2026-12-25 chưa có bản triển khai chính thức nào** — kiểm bằng
> `find . -iname '*LIVE_DEPLOY*'` (rỗng); Preprod chỉ có bản chạy thử E2E với khoá ví thử. Vì vậy đổi
> script hash lúc này còn **miễn phí**. Danh sách
> này là thứ **sẽ đóng băng ngay khi hồ sơ đầu tiên lên chuỗi**, và là thứ đã đóng băng **giữa
> on-chain và off-chain** ngay từ bây giờ.

### Chỉ số constructor Plutus Data — đóng băng theo vị trí

| Kiểu | Constructor | Chỉ số | Không được |
|---|---|---|---|
| `PlatformStatus` | `Active` | 0 | đổi số, chèn nhánh mới vào giữa |
| `PlatformStatus` | `Paused` | 1 | như trên |
| `PlatformStatus` | `Retired` | 2 | **xoá** — xem "Retired còn sống" dưới đây |
| `RegistryRedeemer` | `UpdateEntry` | 0 | đổi số |
| `RegistryRedeemer` | `MigrateEntry { new_registry_hash, new_spec_version }` | 1 | đổi số, đổi thứ tự hai trường |
| `RegistryRedeemer` | `CloseEntry` | 2 | đổi số |
| `RegistryBeaconRedeemer` | `RegisterPlatform` | 0 | đổi số |
| `RegistryBeaconRedeemer` | `BurnBeacon` | 1 | đổi số |

Nguồn: `onchain/lib/magiclamp/registry/platform.ak`. Kiểm bằng
`grep -n 'pub type PlatformStatus' -A6 onchain/lib/magiclamp/registry/platform.ak`.

### Thứ tự trường `PlatformEntry` — đóng băng theo vị trí

`spec_version, platform_id, instance_id, custody_hash, seed_policy, beacon_policy, governance_ref,
accepted_assets, cut_bps, created_epoch, status, substrate_flags, app_signer`

Plutus Data mã hoá **theo vị trí**, không theo tên. Chèn giữa = mọi bên đang giải mã hỏng im lặng.
Kiểm: `grep -n 'pub type PlatformEntry' -A40 onchain/lib/magiclamp/registry/platform.ak`.

**Thêm trường về sau: chỉ nối vào CUỐI, chỉ qua di trú.** Phép ép kiểu của Aiken kiểm **khớp đúng số
trường** (`onchain/validators/arity_poc_test.ak`), nên đường đúc và đường Update chỉ nhận đúng 13 trường.
Nhánh `MigrateEntry` đọc 13 trường đầu của datum đích và bỏ qua trường nối ở đuôi (M-FORWARD —
`entry_from_migrated` @ `platform.ak`):

| Datum | Đúc / Update | Đích di trú |
|---|---|---|
| đúng 13 trường | **qua** | **qua** |
| 13 trường + trường nối ở cuối | bị từ chối | **qua** |
| thiếu trường, chèn ở đầu, sai constructor | bị từ chối | bị từ chối |

Giá của một trường thêm: thay validator, rồi di trú **từng** hồ sơ với chữ ký authority và đồng thuận của
platform. Hồ sơ nào có cổng đồng thuận chết thì ở lại lược đồ cũ.

Bài gác: `arity_poc_test.ak` đỏ nếu một bản Aiken sau nới phép kiểm; bài 34a–34g ở `registry_test.ak` đỏ
nếu luật ở nhánh di trú đổi.

### Tên asset

| Tên asset | Là gì | Không được |
|---|---|---|
| `platform_id` | tên asset của beacon NFT dưới policy `registry_beacon` | tái cấp cho platform khác. Chuỗi KHÔNG ép: hồ sơ đã đóng thì beacon đã đốt, authority ký là đúc lại được. Khâu duyệt tra lịch sử mint trước khi ký |
| `instance_id` | tên asset của NFT xác thực kho (thuộc Treasury) | đổi — nó nằm trong bộ sáu trường định danh bất biến |

### `Retired` nghe như chết nhưng còn sống

Ba điều dễ hiểu nhầm, và cả ba đều dẫn tới quyết định sai:

1. **`Retired` không đóng quỹ.** Nó chỉ ẩn hồ sơ khỏi sổ mặc định. Kho vẫn thu và chi bình thường
   qua cổng quản trị riêng của nó. Ai nói "Retired = quỹ đóng" là sai. (PK10 / `Math-Spec.md` §7.)
2. **Beacon NFT của hồ sơ `Retired` vẫn còn cho tới khi platform đóng hồ sơ.** `CloseEntry` đốt nó và trả
   toàn bộ lovelace của ô về `Script(governance_ref)`; chỉ cần đồng thuận của platform. Hồ sơ `Active` và
   `Paused` không đóng được. (`Tech-Spec.md` §4.3.)
3. **Hồ sơ `Retired` vẫn phải di trú được.** Từ v2, `MigrateEntry` **cố ý không** ép `U-TERMINAL` —
   nếu ép thì xoay quyền đăng ký sẽ làm mọi hồ sơ `Retired` kẹt ở validator cũ. Ai "dọn dẹp" bằng cách
   thêm lại ràng buộc đó vào nhánh di trú là mở lại đúng cái lỗ v2 vừa vá.
   Kiểm: `grep -n 'KHÔNG ép U-TERMINAL' onchain/validators/registry.ak`.

### Hai sổ khác nhau — đừng gộp

- Sổ trong repo này niêm yết **platform**.
- Mint-Authority Registry (`LAMP/Genesis/onchain/lib/magiclamp/genesis/registry.ak`) gác **quyền phát
  hành token** dưới policy LAMP.

Trùng chữ "registry", khác hẳn việc. Gộp hai thứ này là lẫn quyền.
