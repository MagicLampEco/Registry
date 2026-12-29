# Chuẩn đăng ký vào hệ sinh thái MagicLamp

Tài liệu này dành cho **bên muốn đưa một platform, ứng dụng hoặc dịch vụ vào hệ sinh thái
MagicLamp**. Nó trả lời ba câu: phải thoả điều kiện gì, nộp hồ sơ gồm những gì, và đi qua
quy trình nào.

Đặc tả đầy đủ của cơ chế nằm ở [`Specs/`](Specs/) — đọc tài liệu này trước, đọc `Specs/` khi
cần chi tiết kỹ thuật.

> **Quy ước trích dẫn.** Trích dẫn dạng `Repo/đường/dẫn.md` là đường dẫn **trong repo đó**, không
> phải trong repo này. `Launch/Whitepaper-MagicLamp-Ecosystem-(Vi).md` nằm ở repo `Launch`;
> `LAMP/Treasury/CONTRACT.md` nằm ở repo `LAMP`.

---

## 1. Vì sao phải đăng ký

Hệ sinh thái chỉ vận hành trơn tru khi mọi thành phần dùng chung một hệ danh tính, một hệ
token, và một cách kế toán giá trị. Không có sổ đăng ký thì ba thứ hỏng ngay:

- **Không ai biết ai tồn tại.** Ví, explorer, ứng dụng khác không tìm được kho của một dịch
  vụ để định tuyến phí về đúng chỗ.
- **Tên bị chiếm.** Không có cổng kiểm, một bên bất kỳ mint được định danh trùng rồi nhận phí
  thay dịch vụ thật.
- **Người dùng bị khoá trong từng ốc đảo.** Mỗi dịch vụ tự dựng danh tính riêng thì một người
  phải tạo lại tài khoản ở mỗi nơi, và không tầng nào cộng dồn được đóng góp của họ.

Đăng ký giải quyết cả ba: một dịch vụ đã đăng ký thì **tìm được, kiểm chứng được, và ghép
được** với mọi dịch vụ khác trong hệ.

## 2. Điều kiện — một cổng cứng, ba lời khai có phân hạng, một ô tuỳ chọn, một ô lên chuỗi

Đây là chỗ bản trước nói mạnh hơn nguồn của nó, và đã sửa. Whitepaper hệ sinh thái viết
(`Launch/Whitepaper-MagicLamp-Ecosystem-(Vi).md:201` — con trỏ chết, `[NEEDS-EVIDENCE]`, xem ⚠ dưới):

> *"Ba điều kiện duy nhất: **tiêu MAGIC · dùng CARP · đăng ký**. Cổng **mở** — đủ điều kiện là
> vào, không phải xin phép."*

⚠ Chuẩn này nhắc whitepaper theo hai cách. **Câu trích nguyên văn** (câu trên, và các câu trong
đoạn *"Ba mã trên KHÔNG gọi tên nhà cung cấp nào"*) giữ chữ `CARP` của nguồn. **Câu diễn đạt lại**
(§2.1, §2.5, `TK-1`, `codes.json`) ghi "CARP (nay RING)". Token đó nay tên RING
(`RING@fb8e9e5`, 2026-11-13). Nguồn của cả hai loại là `[NEEDS-EVIDENCE]`. Đo 2026-12-01: không
có `Whitepaper-MagicLamp-Ecosystem-(Vi).md` ở `AffiSo/Launch/`, và
`LAMP/Papers/public/whitepaper/{vi.md, archive/*}` @ `LAMP@374fee2` không chứa các câu đó
(`grep` "Ba điều kiện duy nhất" và "trừ hai ngoại lệ" ra rỗng; `vi.md` §9 quanh `:201` là mục
*"Các phần và điều kiện của chúng"*). Ba con trỏ `:120`, `:201` và `:241` ở đây là con trỏ chết. **Mọi** con trỏ khác tới tệp whitepaper
này trong kho cũng chết theo, kể cả các nhãn "Whitepaper §8/§10" còn lại trong chuẩn này, §5,
`Specs/Tech-Spec.md`, `Specs/Resource-Dictionary.md` và chú thích validator; PR này chỉ dán nhãn
những chỗ nó đổi chữ CARP. Các lập luận dựa trên câu trích (ví dụ "ba điều kiện duy nhất") giữ
nguyên hiệu lực như quy tắc của chuẩn này, nhưng nguồn công khai của chúng chưa truy lại được.

Bản trước của chuẩn này ghi **bốn điều kiện bắt buộc, không có ngoại lệ** — tức nó tự thêm hai
điều kiện vào một lời hứa công khai, và bỏ mất "tiêu MAGIC". Hệ quả thật: hồ sơ Join kẹt vĩnh
viễn ở cửa nộp vì không thu asset, và ProofChat không nộp được vì phải chọn giữa khai sai và
không nộp. Cả hai đều là lỗi của chuẩn.

Cách dung hoà, và nó là nguyên tắc của toàn bộ tài liệu này:

| | Trục | Vai |
|---|---|---|
| **2.2** | Hệ token dùng chung | **cổng cứng** — đây đúng là ba điều kiện của whitepaper |
| **2.1** | Danh tính người dùng | **lời khai có phân hạng** |
| **2.3** | Kho giá trị on-chain | **lời khai có phân hạng** |
| **2.4** | Phụ thuộc hạ tầng đóng ngoài hệ | **lời khai có phân hạng** |
| **2.5** | Chủ sở hữu đứng sau hồ sơ | **tuỳ chọn** — không khai vẫn hợp lệ; chỉ đổi hạng `L3` |
| **2.6** | Nền hạ tầng của hệ đang dùng | **không đổi hạng** — nhưng đi thẳng lên chuỗi, nên phải **quyết định**, kể cả quyết định "không nền nào" |

**Lời khai có phân hạng** nghĩa là: khai đúng thì hồ sơ được **tiếp nhận**, dù khai "chưa đạt".
Mã đã khai quyết định **hạng niêm yết**, và bên định tuyến phí đọc hạng đó rồi tự quyết mức tin.
Chỉ **khai sai sự thật** mới là căn cứ từ chối. Tập đóng các mã: [`Registrations/codes.json`](Registrations/codes.json).

### 2.1 Danh tính người dùng bằng PhoenixKey DID · trục `identity`

Người dùng cuối được định danh bằng **PhoenixKey DID**, không phải tài khoản riêng của dịch vụ.
Nguồn: whitepaper §8 bước 2 (*"định danh qua PhoenixKey (hoặc danh tính tương đương)"*) và §5.

- **Một người = một DID** là *đích* của hệ danh tính, và là nền chống Sybil mà quyền biểu quyết,
  uy tín, phần thưởng hướng tới. **Mức bảo đảm thật hôm nay thấp hơn đích đó rất nhiều** — đọc §7
  trước khi thiết kế bất cứ cơ chế nào dựa vào nó.
  Phần dưới đo trên mã của hai ngày: Phoenix agent 2026-08-04 và Join chuyển tiếp 2026-08-05. Mã trên
  máy đang chạy hôm nay CHƯA ĐO (cuối mục này).
  Lượt đo ấy ghi phép grep chứng thực phần cứng ra 0. Cùng mẫu tìm ở `b815289e` ra 485 dòng (đoạn
  "Phép đo ngày 2026-08-04" dưới). Chênh do mã đổi hay do cách đo thì chưa rõ, nên độ tin của chính
  lượt đo ấy cũng chưa chốt.
  Theo lượt đo ấy, `did:phoenix` mới ép được ở mức chuỗi DID: không đúc trùng anchor cho cùng một chuỗi
  DID, trên đường mà phép đo ấy chạy. Chưa tái lập. Ở `b815289e` `/identity/register` không đúc anchor,
  nên câu này chỉ có thể nói về đường đúc anchor. `/identity/register` có ép điều đó hay không:
  `[NEEDS-EVIDENCE]`.
  Số đo ấy chạy trên đường nào: `[NEEDS-EVIDENCE]`, bằng chứng nghiêng về cả hai phía. Số đo nói về đúc
  trùng anchor, mà `/identity/register` ở `b815289e` không đúc anchor (đoạn "Hai đường tạo DID" dưới
  đây). Nhưng các neo của chính phép đo ấy (`IdentityServiceImpl.java:98`, `CardanoServiceImpl.java:77-81`,
  1,2 ADA) trỏ vào mã của đường register.
  Thêm một dữ kiện: `PhoenixKeyDID/PhoenixKey-Database#750` gộp 2026-11-17
  (`gh pr view 750 --repo PhoenixKeyDID/PhoenixKey-Database --json state,mergedAt` → `MERGED`,
  `2026-11-17T05:25:56Z`, đo 2026-12-01), sau ngày đo. Thân PR nói mọi lượt đăng tài liệu DID lên Preprod
  trước đó hỏng mã 5101. Nếu phép đo chạy trên Preprod, và nếu lỗi 5101 đã có từ 2026-08-04 (thân PR chỉ
  nói "trước đó", không nêu từ lúc nào), thì nó khó đi trọn đường register. Thân PR chỉ nêu Preprod; lỗi
  ấy có phụ thuộc mạng hay không thì chưa kiểm, nên lập luận này có thể áp cho cả mạng khác. Mạng của
  phép đo cũng chưa biết, nên điều này chưa chốt được. Số đo ấy chạy trên mạng nào:
  `[NEEDS-EVIDENCE]`.
  Suy từ mã ở `b815289e`, chưa đo trên mã ngày 2026-08-04: đường genesis chỉ ghi
  DID sau khi anchor đã xác nhận trên chuỗi (Javadoc `RegistrationOutboxHelper.precheckGenesis`),
  nên nếu số đo ấy chạy trên đường genesis thì dòng chờ của đoạn PR #750 — thuộc
  `/identity/register` — không lẫn vào nó.
  Trên nhánh chính, hai cổng mainnet ở `b815289e` (vân tay giấy tờ, KYC genesis) đều vào SAU ngày của số đo ấy; mã mà chính lượt đo chạy có chúng hay không: `[NEEDS-EVIDENCE]` (lượt đo không ghi sha, có thể chạy trên nhánh khác). Đo 2026-12-19 bằng
  `git -C PhoenixKeyDID/PhoenixKey-Database log --diff-filter=A --format='%h %ad' --date=short b815289e -- <tệp>`
  và `git … log -S<chuỗi> b815289e -- src/main`, lấy commit sớm nhất: bảng `document_fingerprints`
  (`V35__document_fingerprints.sql`) `82208fff` 2026-08-11; cờ ép vân tay (`-S requireDocumentFingerprintIfConfigured`)
  `395fb5b1` 2026-09-05; `GenesisKycGate` và `GenesisKycGateGuard` `7f5b0e34` 2026-10-17;
  `MainnetRealPersonGenesisGuard` `9d72a180` 2026-11-16. Giới hạn: lượt đo 2026-08-04 không ghi sha mã,
  nên "sau" so ngày của lượt đo với ngày tác giả (`%ad`) của commit sớm nhất tìm được — ngày tác giả không muộn hơn ngày vào nhánh chính, nên chiều "sau" đứng cho nhánh chính, không cho mã của lượt đo. Các phép tìm dò bảng và chuỗi cờ, không dò đường vân tay qua Knowme từ xa, nên chỉ là đại diện gián tiếp. Chạy lại kèm `--follow` (bắt tệp từng mang tên khác) cho ba tệp mới và `V35__…sql`: cùng commit, cùng ngày.
  Mức chặn ở `b815289e` tách theo mạng, xem kết luận cuối mục này.
  **Mức thiết bị CŨNG chưa
  ép**: DID là băm của entropy sinh tại thời điểm gọi chứ không dẫn từ khoá phần cứng hay seed
  (`DidPhoenixGenerator.generate(DidType, Optional, long)`, dòng `RANDOM.nextBytes` trên
  `SecureRandom`); backend chỉ kiểm trùng pubkey nên phép kiểm luôn qua
  (`IdentityServiceImpl.requireKeyFormatUnregisteredAndSigned`, nhánh `existsByPublicKeyHex`).
  **Trong bốn tệp đã quét — `IdentityController`, `GenesisController`, `FounderGenesisController`,
  `FounderRingService` — và hai thư mục `service/identity`, `service/genesis`, không có chứng thực
  phần cứng nào.** Phạm vi phép đo có hai tầng: phép (a) quét toàn kho nhưng chỉ theo tên API
  chứng thực thiết bị; phép (b), (c), (e) quét theo chữ `attest` và chỉ trên các tệp, thư mục kể
  trên. Filter, interceptor, các service khác của backend chỉ nằm trong tầng (a); dịch vụ Knowme
  (kho khác) mà cổng KYC genesis gọi tới nằm ngoài cả hai tầng. Phép (a) cho thấy App Attest / Play
  Integrity chỉ xuất hiện ở luồng nộp hồ sơ KYC sang Knowme — nên câu hỏi "Knowme có đòi điện
  thoại không" ở cuối mục này có một manh mối, chưa có câu trả lời. Ngoài phạm vi ấy, có hay không
  có chứng thực thiết bị: `[NEEDS-EVIDENCE]`. Đo 2026-12-01 @
  `PhoenixKeyDID/PhoenixKey-Database@b815289e`, chạy từ thư mục chứa `PhoenixKeyDID/`:

  ```
  # (a) tên API chứng thực thiết bị, toàn kho → 1 dòng: security/EndpointRolePolicy.java,
  #     chú thích đứng ngay trên mục "/identity/kyc/attestation" của bảng route: người nộp hồ sơ
  #     KYC gửi token App Attest / Play Integrity cho dịch vụ Knowme; route đó không cấp DID
  git -C PhoenixKeyDID/PhoenixKey-Database grep -n -i -E 'PlayIntegrity|play.?integrity|DeviceCheck|AppAttest|app.?attest' b815289e
  # (b) bốn tệp chứa ba cửa công khai tạo PersonDID → 0 dòng, mã thoát 1
  git -C PhoenixKeyDID/PhoenixKey-Database grep -n -i -E 'attest|PlayIntegrity|DeviceCheck|AppAttest' b815289e -- src/main/java/com/magiclamp/phoenixkey_db/controller/IdentityController.java src/main/java/com/magiclamp/phoenixkey_db/controller/GenesisController.java src/main/java/com/magiclamp/phoenixkey_db/controller/FounderGenesisController.java src/main/java/com/magiclamp/phoenixkey_db/service/genesis/FounderRingService.java
  # (c) thư mục service/identity → 3 dòng, cả ba là chú thích
  #     (AssetCanonical, GuardianlessSlotAccess, RecoveryV2Directory), không lệnh gọi nào
  git -C PhoenixKeyDID/PhoenixKey-Database grep -n -i 'attest' b815289e -- src/main/java/com/magiclamp/phoenixkey_db/service/identity
  # (d) tổng số tệp khớp chữ 'attest' trên toàn src/main/java → 45. Chỉ là con số để thấy chữ ấy
  #     phổ biến cỡ nào; 45 tệp này KHÔNG được đọc, ngoài các tệp ở (b), (c), (e)
  git -C PhoenixKeyDID/PhoenixKey-Database grep -l -i -E 'attest|PlayIntegrity|DeviceCheck|AppAttest' b815289e -- src/main/java | wc -l
  # (e) thư mục service/genesis (gồm GenesisService) → 6 dòng, cả sáu ở GenesisBuildStore,
  #     đều là ColourAttestationService (ghi ghế Colour vào sổ), không lệnh chứng thực thiết bị nào
  git -C PhoenixKeyDID/PhoenixKey-Database grep -n -i -E 'attest|PlayIntegrity|DeviceCheck|AppAttest' b815289e -- src/main/java/com/magiclamp/phoenixkey_db/service/genesis
  ```

  Phép đo ngày 2026-08-04 (grep `attestation|appattest|play.?integrity|devicecheck` toàn repo
  backend = 0) là lịch sử, và không còn đỡ được câu "không có chứng thực phần cứng"; cùng mẫu tìm ở `b815289e` (cờ và phạm vi tệp của lượt cũ không được ghi lại) trả 485 dòng (`git -C PhoenixKeyDID/PhoenixKey-Database grep -n -i -E 'attestation|appattest|play.?integrity|devicecheck' b815289e | wc -l`, đo 2026-12-01; vd `ColourAttestation`,
  `attestation` của luồng KYC Knowme). Bốn tệp trong (b) chứa ba cửa công khai tạo PersonDID:
  `/identity/register` (`IdentityController.register`), `/identity/genesis/build`
  (`GenesisController`), và vòng sáng lập `/identity/genesis/founder/pending`
  (`FounderGenesisController.create`). Các đường tạo DID khác nằm ngoài phép đo này: DID tài sản
  (`/identity/asset/create`, `AssetOutboxHelper`), DID con (`ChildDidOutboxHelper`), DID tổ chức
  (`OrgOutboxHelper`), và danh tính máy chủ giữ khoá (`GenesisService.buildForSystemIdentity`, gọi
  từ `ColourRingOperator`). Vòng sáng lập kiểm khoá +
  chữ ký genesis như `/identity/genesis/build`, và tiêu nonce nếu lượt có gửi (`FounderRingService.createPending`;
  `RegistrationOutboxHelper` chỉ tiêu nonce khác rỗng), rồi
  chờ duyệt bằng chữ ký ngưỡng admin qua `/internal/genesis/founder/approve` — chặn hàng loạt nhờ
  bước duyệt của người, không nhờ chứng thực thiết bị. Lúc genesis xác nhận, `GenesisBuildStore`
  gọi `ColourAttestationService.recordOnGenesis` để ghi một dòng chứng thực Colour khi datum có ghế
  Colour (chứng thực người, không phải thiết bị). Hàm đó chỉ GHI, không chặn: cờ tắt, không có ghế
  Colour, hay chủ thể bị từ chối thì nó trả `false` và bước xác nhận vẫn đi tiếp.

  Hai đường tạo DID dựng giao dịch khác nhau. Đường cũ `/identity/register` **không đúc anchor**:
  `CardanoServiceImpl.publishTxContext` chỉ gắn tài liệu DID vào metadata nhãn 6789 và dựng một đầu
  ra tự trả 1,2 ADA **về chính ví phí của nền tảng** (`payToAddress(address, Amount.ada(GENESIS_ADA))`
  với `.from(address)` cùng địa chỉ; hằng `GENESIS_ADA = 1.2`, chú thích hằng ghi "không khoá ADA");
  câu "không khoá ADA" đúng cho đường này. Đường `/identity/genesis/*` **có đúc anchor**:
  `GenesisPersonTxBuilder.build` gọi `mintAsset` một NFT tên `blake2b_256(did)` dưới policy `taad`
  và `payToContract` nó về địa chỉ script `taad`, kèm min-ADA do ví tài trợ của nền tảng trả — tức
  đường này **có** ADA nằm ở UTxO script. Lượng min-ADA đó, và nó có rút về được hay không,
  `[NEEDS-EVIDENCE]`. Ở cả hai đường người tạo DID không trả ADA; suy từ mã, chi phí thật mỗi lượt
  đường cũ là phí giao dịch, không phải 1,2 ADA; số phí đo trên chuỗi `[NEEDS-EVIDENCE]`.
  `PhoenixKeyDID/PhoenixKey-Database#750` (đã gộp, merge commit `b815289e`) nói mọi lượt đăng tài
  liệu DID lên Preprod trước đó hỏng mã 5101, vì QuickTx gộp đầu ra tự trả với đầu ra thối; sửa bằng
  `mergeOutputs(false)` (đo `gh pr view 750 --repo PhoenixKeyDID/PhoenixKey-Database --json
  body,state,mergeCommit` → thân PR nêu lỗi 5101 và cách sửa, `MERGED`, `b815289e…`, 2026-12-01; dòng sửa
  `.mergeOutputs(false)` ở `CardanoServiceImpl.publishTxContext` @ `b815289e`). Hệ quả cho đường cũ, suy từ mã ở
  `b815289e`: `IdentityServiceImpl.register` ghi user `PENDING` cùng sự kiện outbox ở Tx1
  (`RegistrationOutboxHelper.registerPending`) TRƯỚC khi gọi `CardanoServiceImpl.publishDocument`;
  đăng hỏng thì nó đánh outbox `FAILED` (`CardanoOutboxService.markFailed`) và ném
  `CARDANO_TX_FAILED`. Ở `b815289e^1` (`346a08bc`, nhánh chính ngay trước lần gộp; đo bằng
  `git -C PhoenixKeyDID/PhoenixKey-Database rev-parse --short b815289e^1`), thứ tự gọi trong
  `IdentityServiceImpl.register` giống `b815289e`. Đo 2026-12-19:
  `git -C PhoenixKeyDID/PhoenixKey-Database diff --stat b815289e^1 b815289e -- src/main/java/com/magiclamp/phoenixkey_db/service/identity`
  không ra dòng nào; cả lần gộp chỉ đổi `CardanoServiceImpl.java` và thêm `PublishDocumentTxBuildTest.java`
  (`git -C PhoenixKeyDID/PhoenixKey-Database diff --stat b815289e^1 b815289e` → 2 tệp). Đường đăng hỏng ở
  `^1` thì chưa đọc riêng: `CardanoServiceImpl` là tệp đổi trong lần gộp đó.
  Hai điều kiện còn lại của hệ quả trên, đo cùng ngày ở `b815289e`. Tx1 commit riêng: `registerPending` mang
  `@Transactional` và nằm ở bean riêng `RegistrationOutboxHelper`, gọi qua proxy
  (`registrationOutboxHelper.registerPending` trong `IdentityServiceImpl.register`), nên giao dịch của nó commit khi hàm
  trả. `IdentityServiceImpl` không có `@Transactional` mức lớp và không dùng `TransactionTemplate`
  (`git grep -n -E '@Transactional|TransactionTemplate'` trên tệp: khai lớp đứng trước mọi dòng khớp, các dòng khớp
  đều là mức phương thức và không ở `register`); `IdentityController` không có `@Transactional` nào; interface `IdentityService` cũng không (khai ở dòng 24, tệp không có `@Transactional`); `registerPending` mang `@Transactional` trơn, tức lan truyền mặc định `REQUIRED`, nên chỉ nhập vào giao dịch ngoài nếu có giao dịch ngoài; `git grep -n -E 'TransactionInterceptor|tx:advice|NameMatchTransactionAttributeSource' b815289e -- src/main` ra 0 dòng, tức không có advice giao dịch khai tay. Không gì dọn dòng đó: `git grep -n -i 'userRepository.delete\|deleteStale\|purgePending\|expirePending' b815289e -- src/main/java`
  ra 0 dòng — đó chỉ là phép tìm theo bốn tên ấy, không chứng minh không có đường dọn nào khác.
  Vậy, suy từ mã (chưa chạy thật), mỗi lượt `/identity/register` hỏng ở `b815289e` để lại một dòng user `PENDING` không có
  giao dịch trên chuỗi, trừ khi có đường dọn ngoài bốn tên đã tìm. Ở `b815289e^1` chưa kết luận: đường đăng hỏng của
  `CardanoServiceImpl` ở đó chưa đọc, nếu nó không ném lỗi thì `register` không dừng sau Tx1. Các bản cũ hơn: chưa đo.
  Trong vùng đã quét (dưới đây), Worker không đăng lại lượt `FAILED`: `CardanoOutboxWorker.retryStalePending` gọi `CardanoOutboxRepository.findStalePending`,
  truy vấn chỉ chọn `status = PENDING`; `PENDING` chỉ là giá trị mặc định của thực thể (`CardanoOutboxEvent`, `status = Status.PENDING`) và giá trị lúc tạo
  dòng (`CardanoOutboxService`, `.status(CardanoOutboxEvent.Status.PENDING)`). Phép tìm
  `git grep -n -E 'Status\.PENDING|status *= *.PENDING|SET status' b815289e -- src/main/java src/main/resources`
  với outbox chỉ ra hai chỗ ghi ấy cộng các chỗ ĐỌC (truy vấn của `CardanoOutboxRepository`,
  `CardanoOutboxService.isActive`). Phép tìm lọt dạng ghi qua tham số hoá hay builder khác tên, nên kết luận
  đúng mức là: trong vùng đã quét không thấy đường nào đưa `FAILED` về `PENDING`.

  Neo số dòng cũ đã trôi: `DidPhoenixGenerator.java:116-135`, `IdentityServiceImpl.java:98`,
  `CardanoServiceImpl.java:77-81`. Ở `b815289e`, đoạn ấy của `DidPhoenixGenerator.java` là enum
  `DidType`, dòng ấy của `IdentityServiceImpl.java` là chú thích của `recoveryFinalizeGraceMs`, đoạn
  ấy của `CardanoServiceImpl.java` là đầu hàm `publishDocument`. Nên đoạn này neo theo tên hàm; số dòng chỉ dùng khi đi kèm sha của lần đo.

  **Trần đếm theo người hay theo thiết bị đã chứng thực thì không có. Có trần TỐC ĐỘ theo địa chỉ
  IP hoặc phiên (đoạn này); trên mainnet có thêm cổng vân tay giấy tờ chặn trùng giấy tờ (mỗi giấy tờ một DID nếu bên kiểm trùng giữ luật đó; Knowme có giữ không: `[NEEDS-EVIDENCE]` — bên kiểm trùng là Knowme khi cờ `phoenixkey.knowme.remote.enabled` bật, sổ vân tay trong kho (`hasBinding`, cộng khoá chính ở tầng DB: cột `fp` của bảng `document_fingerprints` khai `VARCHAR(44) PRIMARY KEY` ở `src/main/resources/db/migration/V35__document_fingerprints.sql` @ `PhoenixKeyDID/PhoenixKey-Database@b815289e`; không thấy migration nào sau đó bỏ khoá ấy — phép tìm `DROP CONSTRAINT` và `_pkey` trên bảng này ra 0 dòng xoá khoá, và `V90__fingerprint_one_live_row_per_did.sql` (đầu tệp) vẫn dựa vào `fp` là khoá chính; phép tìm lọt dạng `DROP TABLE` rồi tạo lại, đo 2026-12-19) khi cờ đó tắt; mainnet buộc bật cờ, gạch 1 "Cổng vân tay giấy tờ" dưới; không chặn tổng số; ở mainnet phép kiểm trùng chạy tại Knowme, đoạn sau),
  và cổng KYC genesis đòi xác nhận của Knowme (đoạn sau).** Ở `b815289e`: `WebConfig.addInterceptors` gắn `rateLimitInterceptor` cho
  `/**`; `RateLimitInterceptor.preHandle` đếm theo phút, theo `user_did` của phiên
  (`RateLimitProperties.sessionPerMinute`, mặc định 30) hoặc theo IP khi không có phiên
  (`publicPerMinute`, mặc định 100). Trước khi chọn rổ, `preHandle` cho qua đường trong danh sách
  trắng (`isWhitelisted`) và lượt có cờ khoá riêng Wakeme/Knowme hợp lệ, rồi đếm riêng theo IP hai
  đường `/identity/username-pair/verify` và `/keys/same-device-link/eligibility`. Ngoài các đường đó,
  rổ được chọn theo header `Authorization`:
  lượt không kèm Bearer đếm theo IP; lượt kèm Bearer `session`, `linked-device` hoặc `app` hợp lệ
  đếm theo DID của token đó (`RateLimitInterceptor.extractUserDid`); Bearer khác — token `temp`, token hỏng hay hết hạn — rơi về rổ IP (chú thích trên `extractUserDid`). Nên **nếu** cửa tạo DID nhận lượt
  kèm Bearer và một DID vừa tạo lấy được token `session`, `linked-device` hoặc `app` — cả hai điều
  kiện: `[NEEDS-EVIDENCE]` — thì người đã có một DID mở thêm một rổ 30 lượt/phút cho mỗi DID tạo ra,
  không phụ thuộc IP. Chú thích ở `IdentityController` (trên trường
  `fingerprintClaimPerHour`) chỉ tính ca không kèm Bearer: "144.000 lượt/ngày cho MỘT địa chỉ". Lượt `/identity/register` kèm `documentFingerprint` có thêm trần
  20 lượt/giờ **theo IP, gom về /64** (`IdentityController.enforceFingerprintClaimRateLimit` qua `ClientIpResolver.rateBucketKey`, chú thích "Khoá
  theo IP, không theo DID"; mặc định `phoenixkey.knowme.fingerprint-claim-per-hour:20`). Hàm này
  `return` sớm, không đếm gì, khi `knowmeRemoteProperties.isEnabled()`; Javadoc của trường cờ đó
  ghi khi ấy Knowme trừ suất theo IP trong chính cửa `bound`/`bind` ("một nơi đếm") — Javadoc
  nói trần theo IP chuyển sang phía Knowme; chưa kiểm ở mã Knowme — Knowme có đếm và đếm thế nào:
  `[NEEDS-EVIDENCE]`. Chú thích trên
  `fingerprintClaimPerHour` ghi trần này "KHÔNG chặn được kẻ có nhiều IP". Ngân sách theo khoá là
  một bộ đếm khác: `fingerprintProbeBudget.charge` trong `RegistrationOutboxHelper` đếm số vân tay
  KHÁC NHAU mà một khoá đã dò (`FingerprintProbeBudget`, mặc định 3/khoá qua
  `phoenixkey.genesis.fingerprint-check-distinct-per-key`); nó chặn dò số giấy tờ, không chặn số
  DID, và cũng bỏ qua khi cờ Knowme remote bật (Knowme trừ ở phía nó).
  Các cửa dựng genesis (`GenesisController` build/rebuild, `FounderGenesisController` lượt
  chờ/dựng lại) đi qua `GenesisBuildRateLimit.enforce`: 20 lượt/giờ/IP mặc định
  (`phoenixkey.genesis.build-per-hour-per-ip`), giá trị ≤ 0 thì máy chủ không khởi động. Chú thích
  của `GenesisBuildRateLimit` không nói gì về kẻ có nhiều IP; suy từ cách đếm theo IP: kẻ có nhiều
  IP nhân được trần này lên theo số IP.
  Với IPv6, "nhiều IP" gần như không tốn gì: `GenesisBuildRateLimit.enforce` và rổ công khai của
  `RateLimitInterceptor.preHandle` lấy khoá từ `clientIpResolver.resolve`, tức địa chỉ thô, không
  gom về /64. Trên ba cửa công khai tạo PersonDID và trong `RateLimitInterceptor`, rổ gom về /64 qua
  `ClientIpResolver.rateBucketKey` chỉ có trần khai vân tay (`enforceFingerprintClaimRateLimit`, chỉ gọi từ `/identity/register`: `IdentityController.java:236` ở `b815289e`, nơi gọi duy nhất — `git grep -n enforceFingerprintClaimRateLimit b815289e -- src/main` ra một lời gọi `:236` và định nghĩa `:492`) và hai
  rổ riêng của `RateLimitInterceptor` (`samedevice-eligibility`, `pairverify`). `rateBucketKey` nằm ở
  12 tệp: `ClientIpResolver` (định nghĩa), `RateLimitInterceptor`, `IdentityController`, `AddLoginController`,
  `AnchorHistoryController`, `EidAccessController`, `KnowmeFingerprintController`,
  `GenesisFingerprintCheckService` (cửa tiền kiểm vân tay riêng), `KycDossierService`, `AnchorHistoryService`,
  `AddLoginService`, `AddLoginAttemptLimits` (`git grep -l rateBucketKey b815289e -- src/main/java`,
  12 tệp kể cả `ClientIpResolver`, đo 2026-12-01) — `GenesisController`, `FounderGenesisController` và `GenesisService` không
  gọi trực tiếp lớp nào trong 12 tệp đó (`git grep` tên các lớp ấy cùng `rateBucketKey` trong ba tệp này ở `b815289e` ra 0 dòng); lời gọi gián tiếp qua lớp khác chưa lần, `[NEEDS-EVIDENCE]`; chú thích của chính hàm đó ghi một thuê bao thường được
  cấp cả một /64. Máy chủ thật có nhận kết nối IPv6 hay không: `[NEEDS-EVIDENCE]`.

  Ngoài trần tốc độ, `b815289e` có **hai cổng**. Cổng thứ nhất chặn trùng giấy tờ và tự bật theo
  mạng. Cổng thứ hai mặc định tắt trên mọi mạng; nó có chặn số lượng hay không là
  `[NEEDS-EVIDENCE]` (cuối mục 2 của danh sách ngay dưới). Không gì tự bật nó: bộ gác khởi động chỉ từ chối khởi động khi
  mạng không phải mạng thử — kể cả không đặt `CARDANO_NETWORK`, hai nguồn khai mạng lệch nhau hay
  giá trị lạ, vì `MainnetRealPersonGenesisGuard` chỉ miễn khi CẢ HAI nguồn là mạng thử — mà cổng KYC
  khác `enforce` hoặc cờ vân tay không bật (đoạn sau hai cổng):

  1. **Cổng vân tay giấy tờ — một giấy tờ gắn một PersonDID nếu bên kiểm trùng giữ luật đó — Knowme khi cờ `phoenixkey.knowme.remote.enabled` bật, sổ vân tay trong kho (`hasBinding`, cộng khoá chính `document_fingerprints.fp` ở tầng DB — neo ở đoạn trần tốc độ phía trên) khi cờ đó tắt — chọn bên ở `RegistrationOutboxHelper.fingerprintBound`; mainnet buộc bật cờ qua `MainnetRealPersonGenesisGuard` (cổng KYC phải `enforce`) và `GenesisKycGateGuard` (`enforce` mà cờ tắt thì máy chủ không khởi động), ở `b815289e` (trạng thái chờ-gộp vẫn bị bác, chỉ đổi mã lỗi).** Ở `b815289e`, `RegistrationOutboxHelper.java:331-335` và `:579-582` vẫn ném `fingerprintBoundOrPendingMerge`; chờ-gộp chỉ đổi mã từ 2008 sang `DID_MERGE_PENDING_SAME_PERSON` 5295 (`ErrorCode.java:3583`). `DocumentFingerprintRequirement`
     quyết cờ `phoenixkey.knowme.require-document-fingerprint`: khai `true`/`false` thì theo khai, khai giá trị khác thì BẬT (hỏng-đóng, `DocumentFingerprintRequirement.resolve`); để trống
     (mặc định trong `application.yml`) thì BẬT, trừ khi CẢ `CARDANO_NETWORK` lẫn
     `phoenixkey.cardano.network` đều là mạng thử — thiếu một nguồn khai mạng thì tính như mainnet.
     Cờ bật thì `RegistrationOutboxHelper.requireDocumentFingerprintIfConfigured` bác lượt tạo
     PERSON không kèm vân tay (`DOCUMENT_FINGERPRINT_REQUIRED`). Có vân tay thì
     `RegistrationOutboxHelper.consumeNonceAndPrecheckFingerprint` bác vân tay đã gắn vào DID khác
     (`FINGERPRINT_ALREADY_BOUND`, hoặc trạng thái chờ-gộp khi cửa sổ gộp còn mở). Phép kiểm trùng
     và lệnh gắn chạy ở đâu tuỳ cờ Knowme remote: cờ tắt thì ở sổ trong kho này
     (`FingerprintRegistryService.hasBinding`, `.register`); cờ bật — buộc bật trên mainnet đã khởi
     động (gạch mainnet ở kết luận) — thì cả hai đi sang dịch vụ Knowme
     (`RegistrationOutboxHelper.fingerprintBound` gọi `KnowmeRemoteClient.fingerprintBound`,
     `RegistrationOutboxHelper.registerFingerprint` gọi `KnowmeRemoteClient.bind`). Knowme có giữ đúng
     luật một giấy tờ một DID không: `[NEEDS-EVIDENCE]`. Cả
     `/identity/register` (`registerPending`) lẫn đường genesis (`precheckGenesis`, gọi từ
     `GenesisBuildStore` và `FounderRingStore`) đi qua `consumeNonceAndPrecheckFingerprint`, và hàm
     này gọi `requireDocumentFingerprintIfConfigured` trước — tức vòng sáng lập cũng chịu cờ vân tay,
     trừ lượt mang đủ ba khoá của một Colour máy chủ giữ: `FounderRingStore` truyền `serverHeld` vào
     tham số `systemIdentity` của `precheckGenesis`, và `requireDocumentFingerprintIfConfigured` thoát
     sớm khi tham số đó bật (miễn "bắt buộc nộp", không miễn "đã có chủ" — Javadoc `precheckGenesis`).
  2. **Cổng KYC genesis.** `GenesisKycGateProperties` có ba chế độ `off` · `shadow` · `enforce`.
     `GenesisService` gọi `GenesisKycGate.checkAtBuild` ở build và rebuild; ở `enforce`, không có
     xác nhận hồ sơ từ dịch vụ Knowme thì lượt dựng bị bác (`GENESIS_KYC_REQUIRED`).
     `application.yml` đặt mặc định `${PHOENIXKEY_GENESIS_KYC_GATE_MODE:off}`. Cổng này chỉ nằm
     trên đường genesis; `/identity/register` không gọi nó. Một hồ sơ KYC đã xác nhận dùng được
     cho bao nhiêu DID — tức cổng này có chặn số lượng hay chỉ chặn người chưa có hồ sơ:
     `[NEEDS-EVIDENCE]` (phần trả lời nằm ở Knowme). Ngoại lệ: vòng sáng lập
     (`/identity/genesis/founder/pending`, admin duyệt) KHÔNG qua cổng này — chú thích trong
     `GenesisService.buildFounder` ghi ba DID sáng lập là một trong hai ngoại lệ của đặc tả.

  `MainnetRealPersonGenesisGuard` không bật cổng nào; nó ném `IllegalStateException` lúc khởi
  động, tức máy chủ không chạy, khi mạng là mainnet — `CARDANO_NETWORK` trống cũng tính là
  mainnet — mà cổng KYC khác `enforce` hoặc cờ vân tay không bật. Đường genesis còn có hạn mức
  DID mới theo ô geohash, tính từ toạ độ trong yêu cầu (`geohashQuota.checkAtBuild` trong
  `GenesisService`); vượt hạn mức thì chuyển sang chờ xác thực video, không chặn cứng. Hạn mức này
  mặc định TẮT: `application.yml` đặt `mode: ${PHOENIXKEY_GENESIS_GEOHASH_QUOTA_MODE:off}`. Khi
  bật, nó cũng không phải trần theo người: app không gửi toạ độ thì ô suy từ IP gốc (mạng /24,
  /64), tức thêm một trần theo IP; app gửi toạ độ thì ô lấy từ chính toạ độ đó
  (`GenesisGeohashQuotaGate.checkAtBuild`, tham số `latitude` ghi "vĩ độ app gửi kèm"), nên kẻ dùng
  script tự chọn ô và rải qua bao nhiêu ô tuỳ ý. Đừng cộng nó vào các lớp đang chặn ở cấu hình
  mặc định. Không bộ
  đếm nào trong mã đã đọc đếm số DID theo một người hay một thiết bị đã chứng thực.

  ⟹ Kết luận tách theo mạng. Ca hai nguồn khai mạng lệch nhau hoặc mang giá trị lạ không thuộc ba gạch
  dưới; phần đã biết của ca đó là đoạn hai cổng ở trên (`MainnetRealPersonGenesisGuard` không miễn),
  phần còn lại: `[NEEDS-EVIDENCE]`. Ca mạng thử khai tường minh mà có đặt thêm biến cổng (chế độ cổng KYC,
  cờ vân tay, cờ Knowme remote) cũng nằm ngoài ba gạch: cổng đọc giá trị đã đặt, không đọc mạng
  (`GenesisKycGateGuard`; cờ vân tay: `DocumentFingerprintRequirement.resolve` — giá trị đã khai thắng trên mọi mạng, giá trị không phải true/false thì coi như bật); hành vi trọn máy chủ ở ca đó: `[NEEDS-EVIDENCE]`.
  - **Mạng thử, khai tường minh** (`CARDANO_NETWORK` đặt là mạng thử, nên cả hai nguồn khai mạng
    là mạng thử, không đặt ba biến cổng): cờ bắt buộc vân tay tắt và cổng khởi động không đòi KYC `enforce`; kiểm trùng vân tay vẫn chạy khi lượt gọi kèm vân tay. **Một người có nhiều IP — hoặc chỉ cần đủ thời gian — tạo được
    PersonDID hàng loạt bằng script thuần** (suy từ mã, chưa chạy thật; và đây là chủ ý thiết kế — Javadoc `MainnetRealPersonGenesisGuard` ở `b815289e` ghi trên mạng thử DID được tạo bằng thuật toán: bot, script, agent của các nhóm phát triển), ở cả `/identity/register` lẫn
    `/identity/genesis/build`. "Không cần điện thoại" chỉ đứng trong phạm vi phép dò chứng thực
    thiết bị ở trên (bốn tệp, `service/identity`, `service/genesis`; filter và interceptor chỉ nằm
    trong phép quét theo tên API) — ngoài phạm vi ấy: `[NEEDS-EVIDENCE]`. Trong mã đã đọc không có trần tổng số (số dư ví phí là trần ngầm, đoạn chi phí
    dưới đây; dịch vụ tài trợ phí còn trần chi 24 giờ: Feecover có L7 (tổng chi 24 giờ của ví) và L8 (chi 24 giờ của ứng dụng sở hữu mục đích), khai ở chú thích đầu `offchain/src/check_tx.ts` @ `PhoenixKeyDID/Feecover@f21cd7a` (đoạn chi phí ngay dưới); trong `checkTx` cùng sha, L7 xét mọi giao dịch và L8 xét mọi giao dịch có khai mục đích, không lọc theo tên mục đích — nên lượt `genesis_anchor` đi qua `checkTx` thì chịu cả hai; lượt tới một cửa ký của ví phí luôn qua `checkTx`: mọi cửa ký (`/v1/sign`, cửa tài trợ) gọi `signFeePortion` → `signLocked` → `evaluateLocked` → `checkTx` (`signFeePortion`, `signLocked`, `evaluateLocked` trong `offchain/src/service.ts`; `export function checkTx` trong `offchain/src/check_tx.ts`; `git grep` ở `PhoenixKeyDID/Feecover@f21cd7a` đo 2026-12-21 ra hai lời gọi `checkTx` trong thân `evaluateLocked`, và `signFeePortion` được gọi ở `offchain/src/server.ts` cùng `offchain/src/cli/sign.ts`; chuỗi gọi theo thư Feecover fc1220rg-a). Ngoại lệ duy nhất là ký lặp đúng thân tx đã ký (`resignSameBody` → `resignWith`): thân đó đã qua `checkTx` lần đầu và chữ ký trả lại trùng từng byte. Phần còn mở là phía gọi: bên nào gửi lượt genesis tới các cửa ấy là việc của `FeecoverGenesisClient` (đoạn trên). `FeecoverGenesisClient.DAILY_CAP_REASON_CODES` — `REPIN_24H_CAP`, `SPONSOR_CLAIM_24H_CAP` — là mã trần đếm lượt của luật L23 và L42, và nhánh ánh xạ chúng chỉ chạy khi mục đích không phải genesis (`!isGenesis(purpose) && isDailyCap(parsed)`, `PhoenixKeyDID/PhoenixKey-Database@b815289e`); lời bác 422 ở đường genesis ra `GENESIS_FEECOVER_REJECTED`. Nên "hàng loạt" ở `/identity/genesis/build` không đứng dưới hai mã ấy; nó đứng dưới trần lovelace L7/L8 khi đi qua `checkTx` (ở trên) — phía Feecover, `REPIN_24H_CAP` chỉ trả khi mục đích là `wakeme_repin` (L23) và `SPONSOR_CLAIM_24H_CAP` chỉ khi là `sponsor_claim` (L42), xem hàm trả mã trần trong `check_tx.ts` cùng sha); tốc độ bị chặn bởi rổ theo phút của `RateLimitInterceptor` —
    theo IP khi không kèm Bearer, theo DID khi kèm Bearer của một DID đã có (với hai điều kiện
    `[NEEDS-EVIDENCE]` ở đoạn rổ theo phút) — và riêng cửa dựng genesis còn qua
    `GenesisBuildRateLimit.enforce`, 20 lượt/giờ theo IP thô, chạy trên mọi mạng (hàm không đọc
    mạng). Nếu máy chủ nhận kết nối IPv6 (`[NEEDS-EVIDENCE]`, đoạn trên) thì cả hai trần theo IP thô gần như không giữ được. Mọi trần theo IP ở mục này còn phụ thuộc cấu hình `phoenixkey.trusted-proxies`: `ClientIpResolver.resolve` chỉ tin `X-Forwarded-For` khi kết nối đến từ một dải trong danh sách đó; danh sách rỗng thì IP là địa chỉ kết nối, nên sau bộ cân tải mọi người gọi chung một rổ; danh sách rộng quá thì người gọi tự khai IP qua `X-Forwarded-For`. Giá trị trên máy đang chạy: `[NEEDS-EVIDENCE]`.
  - **Không đặt `CARDANO_NETWORK`**: `application.yml` vẫn cho mạng hiệu lực là `preprod`
    (`network: ${CARDANO_NETWORK:preprod}`), nhưng `DocumentFingerprintRequirement` và
    `MainnetRealPersonGenesisGuard` đọc `CARDANO_NETWORK` không qua mặc định đó và coi trống là
    mainnet. Cổng KYC mặc định `off` ⟹ máy chủ **không khởi động**, trừ khi cổng KYC đặt
    `enforce`, cờ vân tay bật, cờ Knowme remote bật và cấu hình kết nối Knowme đủ (`phoenixkey.knowme.remote.base-url` và khoá nội bộ — `GenesisKycGateGuard` gọi `knowme.requireConnectionConfig` mỗi khi cổng KYC khác `off`, thiếu thì không khởi động, `b815289e`) (`GenesisKycGateGuard` không đọc mạng: `enforce` mà cờ remote tắt thì không khởi động ở mọi mạng) — khi đó hai cổng chạy như gạch mainnet dưới đây, nhưng kết nối
    chuỗi vẫn ở `preprod`, và còn các thành phần khác đọc thẳng `CARDANO_NETWORK` theo luật riêng
    (`KycGateExemptNetworkGuard`, `RecoveryFactorClassPolicy`, `DidMergeService`, …). Hành vi trọn
    máy chủ ở cấu hình này: `[NEEDS-EVIDENCE]`.
  - **Mainnet** (máy chủ khởi động được; "mạng" ở đây và hai gạch trên là mạng do hai nguồn cấu
    hình khai — đầu nối node hay Blockfrost có suy từ đúng hai nguồn đó không: `[NEEDS-EVIDENCE]`;
    hai nguồn đều khai mạng thử mà đầu nối thật trỏ mainnet thì cờ bắt buộc vân tay và đòi hỏi KYC `enforce` lúc khởi động cùng tắt (kiểm trùng vân tay vẫn chạy khi lượt gọi kèm vân tay), vì `MainnetRealPersonGenesisGuard` chỉ đọc hai nguồn cấu hình — `CARDANO_NETWORK` và `phoenixkey.cardano.network` qua `CardanoConfig#network()` — không đọc đầu nối; chỉ một nguồn khai mạng thử thì không được miễn): trên ba cửa công khai đã đo (các đường khác ngoài phép đo, đoạn "Phép đo ngày 2026-08-04" ở trên), mỗi PersonDID phải kèm một vân tay giấy tờ, và vân tay đó chưa gắn ở
    đâu nếu Knowme giữ luật một giấy tờ một DID (`[NEEDS-EVIDENCE]`, gạch 1 ở trên). Đường genesis còn phải qua cổng KYC `enforce`, trừ vòng sáng lập (admin duyệt, không qua
    KYC). `/identity/register` thì **không** qua
    cổng KYC, và ở đó vân tay là lời tự khai. Trước khi băm (trên số giấy tờ thô, ở cửa này, `b815289e`) chỉ tìm thấy hai phép kiểm nội dung:
    `requireCccdCrossCheckConsistent` (O21) đối chiếu cấu trúc số CCCD với ngày sinh và giới tính
    cũng do người gọi khai — và chạy sau một cờ, mặc định bật, tức tắt được; còn luật dải giấy tờ
    thử thì bác số thử (`registerPending` bác hẳn số thử trên cửa này), số ngoài dải vẫn qua.
    Javadoc trên `RegistrationOutboxHelper.precheckGenesis` gọi đường
    `documentFingerprint` là "vân tay tự khai", và ghi bậc bằng chứng của dòng ghi là `ASSERTED`
    kể cả khi vân tay đi từ vé eID. Nên trong phạm vi kho này, số DID trên đường đó bị chặn bởi số **số giấy tờ đúng khuôn**
    người đó sinh ra được (nếu bên kiểm trùng giữ luật mỗi giấy tờ một DID), không bởi số giấy tờ người đó thật sự có — trừ khi Knowme, nằm trên
    đường đi ở mainnet (gạch dưới), kiểm thêm. Trong mã đã đọc không có trần tổng số.
    Trên mainnet đã khởi động, cờ Knowme remote buộc phải bật: cổng KYC phải là `enforce`
    (`MainnetRealPersonGenesisGuard`), và `enforce` mà cờ Knowme remote tắt thì máy chủ không khởi
    động (`GenesisKycGateGuard`). Cờ bật thì trần khai vân tay 20 lượt/giờ theo /64 thoát sớm
    (`enforceFingerprintClaimRateLimit`, nhánh `knowmeRemoteProperties.isEnabled()`), và ngân sách
    3 vân tay mỗi khoá cũng không chạy. Tức trong mã đã đọc, `/identity/register` trên mainnet chỉ còn
    rổ theo phút của `RateLimitInterceptor` (đường này không nằm trong danh sách miễn `RateLimitInterceptor.isWhitelisted` — chỉ actuator, swagger-ui, api-docs, jwks, SSE phiên — và không thuộc hai rổ riêng kiểm cặp DID-username, tiền kiểm cùng máy, ở `b815289e`) — rổ này chỉ chạy khi `phoenixkey.rate-limit.enabled` bật
    (mặc định `true`, `RateLimitProperties`), và khi Redis không trả lời thì đếm trong từng tiến
    trình (`RateLimitInterceptor.countInProcess`), nên lúc Redis không trả lời mà bộ cân tải rải lượt gọi qua n bản thì trần thật là n lần (máy thật có chạy nhiều bản sau bộ cân tải hay không: `[NEEDS-EVIDENCE]`; một bản thì n = 1): theo IP thô khi không kèm Bearer (không gom về /64,
    nên nhân lên theo số địa chỉ IPv6 người đó dùng được; số đó trên thực tế: `[NEEDS-EVIDENCE]`), theo DID khi kèm Bearer của một DID đã có (nhân lên theo số DID
    đã tạo, với hai điều kiện `[NEEDS-EVIDENCE]` ở đoạn rổ theo phút); mọi trần khác về tốc độ và số giấy tờ nằm ở Knowme: `[NEEDS-EVIDENCE]`.
    Javadoc `MainnetRealPersonGenesisGuard` ghi *"Mọi PersonDID khác trên mainnet vẫn phải có vân tay
    giấy tờ và qua Knowme"* — câu đó đúng nếu "qua Knowme" đọc là kiểm trùng vân tay tại Knowme (cờ remote buộc bật ở mainnet, gạch 1 ở trên), và nói quá nếu đọc là qua cổng KYC của Knowme: chú thích ngay trong
    `RegistrationOutboxHelper.registerPending` ghi đường cũ này không có cổng KYC, và
    `/identity/register` không gọi `GenesisKycGate`. Tài liệu này theo mã.
    **Ngoại lệ — nhóm miễn, chỉ trên đường genesis, kể cả trên mainnet** (danh sách theo Javadoc
    `MainnetRealPersonGenesisGuard`; trong mã, `GenesisCohortExemption` phủ hai nhóm sau, Colour được nhận ra riêng): **Colour** (danh tính máy chủ giữ khoá, nhận ra bằng đủ ba
    khoá; trên mainnet còn cần cờ `phoenixkey.system-identities.allow-mainnet`); **`phoenix_genesis`**, tối đa `GenesisCohortExemption.MAX_PHOENIX_GENESIS` dòng, quá trần
    thì không dòng nào được miễn; **`experience`**, chỉ khi nhóm đang mở, và trên mainnet còn cần cờ
    `phoenixkey.system-identities.experience.allow-mainnet` (mặc định tắt); `GenesisCohortExemption`
    chỉ đặt trần số dòng cho `phoenix_genesis`, không đặt cho `experience`. Ba nhóm này không bị buộc nộp vân tay và không qua cổng KYC khi tạo DID (vân tay nộp kèm vẫn bị bác nếu đã gắn vào DID khác, mục 1): `GenesisCohortExemption` miễn cả cổng KYC lẫn
    `RegistrationOutboxHelper.requireDocumentFingerprintIfConfigured` cho hai nhóm sau; Colour được
    nhận ra riêng (`GenesisKycGate.isServerHeld`). Miễn trừ chỉ chạy trên đường genesis: `GenesisCohortExemption` chỉ được dùng ở `GenesisService` (`isExempt`) và `GenesisKycGate` (`exemptCohort`), theo `controller_pkh` của lượt dựng genesis; `/identity/register` không gọi nó. Đo: `git -C PhoenixKeyDID/PhoenixKey-Database grep -n -w GenesisCohortExemption b815289e -- src/main/java` — ngoài chính `GenesisCohortExemption.java`, chỉ có trường và setter ở `GenesisKycGate` (:73, :76) và `GenesisService` (:150, :153), cùng chú thích ở `MainnetRealPersonGenesisGuard:30`, `GenesisKycGate:33`, `GenesisService:147,687`, `SystemIdentityRegistry:268`; lời gọi: `GenesisService.cohortExempt` (:170-171) gọi `isExempt`, `GenesisKycGate:186` gọi `exemptCohort`. Miễn trừ đi tiếp xuống cổng vân tay: `GenesisService.doBuild` nhận `systemIdentity` đúng khi khoá do máy chủ giữ HOẶC lượt thuộc nhóm miễn (Javadoc `GenesisService.java:685-688`), truyền qua `GenesisBuildStore` (:221, :232-233) tới `precheckGenesis` rồi `requireDocumentFingerprintIfConfigured` (`RegistrationOutboxHelper.java:211-213`, :294) — tức nhóm miễn cũng không phải nộp vân tay. Vòng sáng lập (`FounderRingService`) cũng không qua cổng KYC, nhưng đó là một đường riêng có bước duyệt admin, không phải nhóm miễn trong danh sách này. Hai nhóm `phoenix_genesis` và `experience` vào sổ
    kết nạp `system_identity_admissions` bằng chữ ký ngưỡng admin (`SystemIdentityRegistry.admit`)
    — tức số DID miễn cổng do người giữ khoá admin quyết, không do người tạo DID.
  - **Một lỗ chính mã ghi lại**, theo chính chú thích trên `fingerprintClaimPerHour`: không có bằng
    chứng người khai đang CẦM giấy tờ đó ("Issue #243 mục 3"). Trong phần mã đã đọc của kho này, đường `documentFingerprint` tự khai không có phép nào kiểm số giấy
    tờ là có thật (đường vé eID, tham số `eidFpHex`, được kiểm gì ở phía phát vé: chưa đọc); trên mainnet cửa Knowme nằm trên đường
    đi của lượt đăng ký (cờ remote buộc bật). Nên **nếu Knowme cũng không kiểm**, trên
    `/identity/register` ở mainnet một số giấy tờ bịa đúng khuôn là đủ để có thêm một PersonDID. Hai điều nằm ngoài kho này, `[NEEDS-EVIDENCE]`: cửa `fingerprint/bound` của dịch vụ
    Knowme có kiểm số giấy tờ có thật hay không — nếu có thì lỗ này hẹp
    lại; và Knowme xác nhận gì ở cổng KYC, có đòi điện thoại hay không.

  Người tạo DID không trả ADA ở đường nào, nên chi phí không chặn được người tạo. Phí giao dịch
  (và min-ADA khoá ở script trên đường genesis) do phía hệ trả; tạo DID hàng loạt vì thế còn là
  đường rút ví phí đó, và số dư ví ấy là một trần ngầm. Ai giữ ví: `[NEEDS-EVIDENCE]`. Trần chi theo
  ngày có trong mã Feecover, không ở `FeecoverGenesisClient`; nó ép lên lượt genesis khi lượt đó tới một cửa ký của Feecover (mọi cửa ký đi qua `checkTx`, đoạn trên; đo 2026-12-21): mục đích `genesis_anchor` thuộc
  ứng dụng `phoenixkey` (`offchain/src/config.ts`), và `offchain/src/check_tx.ts` có luật L7 (tổng chi
  24 giờ) cùng L8 (chi 24 giờ của riêng ứng dụng sở hữu mục đích); `APP_CAP_24H_LOVELACE` đặt
  `phoenixkey` = 7 000 tADA (giá trị mạng thử; mức mainnet chưa thấy) — tất cả ở `PhoenixKeyDID/Feecover@f21cd7a`, đo 2026-12-19. Dịch vụ đang
  chạy có đúng giá trị ấy không: `[NEEDS-EVIDENCE]`. Cửa `/identity/register`
  mặc định BẬT: giá trị mặc định đặt ở
  `IdentityController` qua `@Value("${phoenixkey.identity.legacy-register-enabled:true}")`, và
  `application.yml` lặp mặc định đó
  (`legacy-register-enabled: ${PHOENIXKEY_IDENTITY_LEGACY_REGISTER_ENABLED:true}`). Biến môi trường
  ghi đè được cờ đó, hai cổng, các trần trên và danh sách `phoenixkey.trusted-proxies`, nên giá trị trên máy đang chạy (kể cả mạng nào) **CHƯA ĐO**
  `[NEEDS-EVIDENCE]`. Đừng dựng cơ chế nào coi một DID là một người, và cũng đừng coi nó là một
  thiết bị.
- Dịch vụ **không tự phát hành danh tính thay thế** để lách điều kiện trên.
- Khoá riêng thuộc về người dùng. Dịch vụ giữ hộ khoá của người dùng là **mã `ID-1`**, không phải
  một cửa từ chối — nhưng nó chặn hạng niêm yết ở `L1`.

> Hệ danh tính khác PhoenixKey vẫn được phép cạnh tranh trong hệ (whitepaper §10) — nó **tự đăng ký
> như một thành phần**, và bên dùng nó khai `platform_id` của hệ đó vào ô
> `platform_id_he_danh_tinh`, **cùng ba mã `ID-1`/`ID-2`/`ID-3` như mọi bên khác**. Không có mã
> riêng, không có hạng riêng, không có đường vòng: hạng đo tính chất của dịch vụ, không đo tên hệ.
>
> Ranh giới thật nằm ở gạch "không tự phát hành danh tính thay thế" phía trên, không nằm ở tên
> nhà cung cấp: **dùng hệ danh tính nào cũng được, miễn hệ đó tự vào sổ và tự chịu hạng.**
> Cái bị cấm là **tự phát hành danh tính riêng trong nhà mình rồi khai là đã có danh tính** —
> vì khi đó không ai kiểm được nó, và lời khai `ID-2` ("khoá riêng ở thiết bị người dùng")
> trở thành lời tự chứng.
>
> Đó là ràng buộc **chặt hơn** "phải dùng PhoenixKey" ở chỗ nó không dựng độc quyền, và **lỏng hơn**
> ở đúng chỗ whitepaper đã hứa lỏng (`:120`, `:201`). Một dịch vụ **thường** thì dùng PhoenixKey vì
> nó là đường rẻ nhất, không phải vì luật bắt.

**Bốn mã của trục này.** Hạng ở cột giữa là thứ bảng niêm yết §3 so ngưỡng — `L2` đòi
`identity ≥ 2`, `L3` đòi `≥ 3`. Nguồn máy đọc: `Registrations/codes.json` → `axes.identity.codes`.

| Mã | Hạng | Nghĩa | Con trỏ bắt buộc |
|---|---|---|---|
| `ID-0` | 0 | chưa nối hệ danh tính nào của hệ | `moc_du_kien` — mốc dự kiến nối |
| `ID-1` | 1 | dùng một hệ danh tính **đã đăng ký trong sổ**, nhưng dịch vụ còn **giữ khoá riêng của người dùng** | `con_tro` + `moc_du_kien` + `platform_id_he_danh_tinh` |
| `ID-2` | 2 | như `ID-1`, và **khoá riêng nằm ở thiết bị người dùng** — dịch vụ không giữ hộ | `con_tro` + `platform_id_he_danh_tinh` |
| `ID-3` | 3 | như `ID-2`, **và** dịch vụ **đọc tập chứng thực** của hệ danh tính khi cấp uy tín hoặc quyền biểu quyết | `con_tro` + `platform_id_he_danh_tinh` |

Đường lên đọc từ dưới lên: `ID-0` → `ID-1` là nối được một hệ danh tính đã đăng ký; `ID-1` → `ID-2`
là **thôi giữ hộ khoá**, chuyển khoá riêng về thiết bị người dùng — bậc nhảy đắt nhất, và là bậc duy
nhất mở được `L2`; `ID-2` → `ID-3` là đọc tập chứng thực ở chỗ cấp uy tín/biểu quyết.

**Ba mã trên KHÔNG gọi tên nhà cung cấp nào, và đó là ràng buộc chứ không phải phong cách.**
Whitepaper §10 đóng tập độc quyền có chủ đích ở **HAI** — phát hành CARP (nay RING) và cổng đăng ký —
và danh tính **không** nằm trong đó:

> `Whitepaper-MagicLamp-Ecosystem-(Vi).md:241` (con trỏ chết, `[NEEDS-EVIDENCE]`) — *"Không thành phần 'gốc' nào được đặc quyền độc
> quyền — **trừ hai ngoại lệ có chủ đích** đã nêu ở §7 (phát hành CARP + cổng đăng ký)."*
> `:120` (con trỏ chết, `[NEEDS-EVIDENCE]`) — *"`did:tiger`, `did:elephant` do đội khác dựng vẫn vào hệ được, đấu sòng phẳng với
> PhoenixKey. **Hệ không khoá người dùng vào một nhà cung cấp.**"*
> `:201` (con trỏ chết, `[NEEDS-EVIDENCE]`) — *"định danh qua PhoenixKey (**hoặc danh tính tương đương**)"*

Nên sàn ở đây đo **tính chất của chính dịch vụ** — ai giữ khoá riêng, có đọc chứng thực không —
chứ không đo **tên hệ** nó dùng. Một sàn mà PhoenixKey đạt còn `did:tiger` không bao giờ đạt thì
chữ "hạng" chỉ là vỏ của chữ "từ chối". PhoenixKey là **đường mặc định**, không phải điều kiện.

Đổi lại, ô `platform_id_he_danh_tinh` thành **bắt buộc từ `ID-1`**: không mã nào còn nói tên hệ, nên
hồ sơ phải nói ra, và người đọc sổ tự tra. ⚠ Bộ chấm **chỉ kiểm hình dạng** ô đó — nó không kiểm
`platform_id` ấy có thật trong sổ, không kiểm hệ đó còn `Active`, không kiểm dịch vụ thật sự gọi nó.

<details><summary>Lịch sử — mã <code>ID-A</code> và vì sao bỏ nó thay vì vá</summary>

Tới 2026-09-02 ba mã trên ghim cứng chữ "PhoenixKey", và mọi hệ danh tính khác bị đẩy sang một mã
thoát `ID-A` mang `rank: null`, nhãn *"hạng lấy theo hạng của hệ đó"*. Bản trước của chuẩn này mô tả nó là
*"rỗng cho tới khi tra được"* — nghe như tạm thời.

Đo trên mã thì nó **vĩnh viễn**: `rankOf` trả `null`, và `tinhHang` có
`if (ranks[axis] === null || … || ranks[axis] < v) return false` ⟹ `null` trượt **mọi** ngưỡng
`identity_min`. `L0` là hạng duy nhất không đòi ngưỡng đó. **Hồ sơ khai `ID-A` kẹt `L0` mãi mãi,
kể cả khi hệ được trỏ tới đạt `ID-3`.** Không ai từng "tra" — không có dòng mã nào đọc
`platform_id_he_danh_tinh` để tra.

⟹ Câu ở §5 *"cạnh tranh trực tiếp **không** phải căn cứ từ chối"* đã **rỗng trên mã** trước khi
bất kỳ đề xuất nào được bàn tới. Và rỗng lặng lẽ: bộ chấm vẫn xanh, chỉ in ra một cảnh báo nghe
như đang chờ một bước thủ công mà không ai được giao.

Đường vá hiển nhiên là cho `rankOf` tra bắc cầu. Nó đòi chốt bốn ca: hệ trỏ tới đang `ID-0` thì
thừa kế ra gì · chuỗi `ID-A → ID-A` · vòng · hệ kia tụt hạng hoặc `Retired` thì ai phát hiện. Bỏ
tên nhà cung cấp khỏi ba mã kia làm `ID-A` **hết việc** — hạng tính từ tính chất của chính dịch
vụ, không thừa kế, nên **không ca nào trong bốn ca đó phát sinh**. 0 hồ sơ đang khai `ID-A` lúc bỏ.

Bài học: một cửa thoát có hạng rỗng là một cửa **đóng** đội lốt cửa mở. Chỗ phải sửa là lý do sinh
ra cửa thoát, không phải cửa thoát.
</details>

**⚠ `ID-3` nói "tập chứng thực", không nói `personhood_level`.** Nguồn duy nhất của hình dạng tập
đó là `PhoenixKey-Specs/PhoenixKey-Knowme-Math.md` §4.2 *"Tư-cách-người là một TẬP mệnh-đề, KHÔNG
phải một thang số"* @ `ca13914` (2026-09-12). Mục đó định nghĩa ba tầng — `Attestation` (có `kind` và
`family`) → `PersonhoodView(d, τ)` → cổng năng lực `can(d, c, τ)` — kèm phản chứng vì sao một trường
`*_level` mang kiểu số là **sai kiểu** (§4.2.1). Tệp này **không chép** danh sách `kind`/`family`:
bên tích hợp tra §4.2.4 ở nguồn. Bên cần một năng lực thì hỏi `can(...)` cho năng lực đó, không so
một con số.

<details><summary>Lịch sử — hai bản trước của đoạn này đã hết đúng</summary>

Bản 2026-08-30 đo `personhood` **0 lần** trong `PhoenixKey-Specs/` — đúng lúc đo, hết đúng từ
2026-09-12 khi §4.2 vào nhánh chính. Bản đó còn chép tập
`{ did-chain, hardware-rooted-key, person-in-jurisdiction(…) }` từ một thư trao đổi giữa hai bên
(2026-08-14); §4.2 đã thay tập đó bằng bảng `kind`/`family`. Bản chép không có đường về nguồn nên
không gì báo nó đã chết — đó là lý do đoạn trên chỉ trỏ.
</details>

`ID-3` chỉ khai rằng dịch vụ **có đọc** tập đó, **không** khai rằng nội dung nó đúng — đọc §7 trước
khi đặt bất kỳ trọng lượng an toàn nào lên nó.

#### 2.1.1 Cái giá về quyền riêng tư — đọc trước khi tích hợp, không phải sau

Dùng chung một hệ danh tính trên nhiều dịch vụ **mua tiện lợi bằng khả năng bị ghép hồ sơ**, và với
một hệ neo trên chuỗi công khai thì cái giá đó **không thu hồi được**. Nói ra ở đây vì nó là thứ
người tích hợp sẽ không tự phát hiện cho tới khi muộn.

Đặc tả của `did:phoenix` tự ra lệnh cho người triển khai phải hiểu như vậy:

> `PhoenixKeyDID/PhoenixKey-Specs/PhoenixKey-DIDMethod-W3C.md` ▸ **§5.3 Service endpoints**, đoạn
> `#cardano-wallet` — *"anyone holding a DID string
> can obtain the corresponding on-chain address, and from it the **complete public transaction
> history** of that address. Implementers and deployers **must treat 'publishing a DID string' as
> equivalent to 'publishing the wallet address behind it'**."*
> cùng tệp ▸ **§8 Privacy Considerations** — *"**Key rotation does not unlink history.**"*
> (cả hai @ `PhoenixKey-Specs@485a4b9`, đo 2026-12-01. Neo cũ `PhoenixKey-DIDMethod-W3C.md:176`
> và `PhoenixKey-DIDMethod-W3C.md:267` đã trôi khỏi hai đoạn trên, nên khối này neo theo tên mục.)

Mà SDK khai báo cho bên tích hợp một trường mang chuỗi DID đầy đủ: trường `user_did` của kiểu
`LoginSessionStatus` @ `src/types.ts`, `PhoenixKeyDID/PhoenixKey-SDK@dbf19f6` (đo 2026-12-01; chú
thích trường ghi `did:phoenix:<genesis>:<hash>`). Máy chủ có thật trả chuỗi đầy đủ vào trường đó
hay không: `[NEEDS-EVIDENCE]` — kiểu khai báo ở SDK không chứng minh lời đáp của máy chủ.

⟹ Một dịch vụ nhận DID của người dùng thì đồng thời nhận được **địa chỉ ví công khai và toàn bộ
lịch sử giao dịch** của người đó — đó là lời của chính đặc tả `did:phoenix` ở trên. Nếu máy chủ
trả chuỗi DID đầy đủ cho dịch vụ (tiền đề còn `[NEEDS-EVIDENCE]` ở đoạn trên), thì trong luồng
đăng nhập qua SDK không có bước nào chặn, không có nút nào để người dùng từ chối (phép dò nút từ chối trong SDK: `[NEEDS-EVIDENCE]`). Tiền đề đó chưa
đo thì câu này cũng chưa phải số đo.

Định danh **theo từng bên** (pairwise / per-service) là cấu trúc vá được điều này. Nó **chưa có mã**:
`PhoenixKey-Status.md` ▸ khối **"Chưa có code"** @ `PhoenixKey-Specs@485a4b9` (đo 2026-12-01; tệp đã
đổi tên từ `PhoenixKey-STATUS.md`, và dòng `:341` đã trôi) ghi `did_subaddr.ak` là *"Chưa có code"*.

**Cho tới khi có:** đăng ký một dịch vụ dùng chung hệ danh tính nghĩa là chấp nhận rằng người dùng
của nó **có thể bị liên kết chéo dịch vụ và liên kết trên chuỗi**, vĩnh viễn. Sổ này không giấu điều
đó và không giả vờ nó đã được giải quyết. Dịch vụ nào xử lý dữ liệu người thật ở Việt Nam hoặc EU
nên đọc kỹ chỗ này trước khi khai `ID-1` trở lên — nghĩa vụ đồng ý theo từng mục đích là của dịch
vụ, sổ không gánh hộ.

### 2.2 Dùng chung hệ token LAMP · MAGIC · RING · trục `token` — **cổng cứng**

Tên trục giữ chữ `token` cho gọn, nhưng chỉ LAMP và RING là token. MAGIC **không phải token**: nó là
quyền tiêu dịch vụ, một số kế toán trong datum vault, không chuyển nhượng (bảng ba thành phần ở
`README.md` của kho `MagicLampEco/MAGIC@d538c45f`). Chữ "token" ở các dòng dưới nói về MAGIC thì đọc theo nghĩa đó.

| Token | Vai trò | Ràng buộc với bên đăng ký |
|---|---|---|
| **LAMP** | Token gốc, tổng cung cố định **36 tỷ, không đốt**. Giảm lưu hành = chuyển vào Treasury, không huỷ. | Không thiết kế cơ chế đốt LAMP. Nguồn: `LAMP/Treasury/CONTRACT.md §5`. |
| **MAGIC** | Quyền dùng dịch vụ, được cấp (Gen) chứ không mua. | **Không tạo đường-ra**: không cho phép đổi MAGIC ngược ra tài sản ngoài hệ, dưới bất kỳ hình thức nào. |
| **RING** | Đồng lưu thông và ổn định của hệ; **đơn vị trả thưởng đóng góp tài nguyên**. | Dùng RING làm phương tiện thanh toán trong hệ. Nguồn: repo `CarpetMint` (đường dẫn cũ `MAGIC/SPEC/Carpet-CARP-DacTa-Vi.md` không còn; **đội RING chưa xác nhận bản nào là bản phải trích** — đừng trích số từ bản nào cho tới lúc đó). Đừng nhầm với `LampNetCloud/Specs/Carpet/` — đó là lớp mạng P2P Carpet, không phải token RING. |

**Biến thể được phép.** Một dịch vụ có thể phát hành token riêng neo vào hệ — nhưng phải qua đúng
cổng của nó, không tự ý. Token neo policy LAMP thì đăng ký quyền phát hành ở **Mint-Authority
Registry** (`LAMP/Genesis/onchain/lib/magiclamp/genesis/registry.ak`) — sổ khác với sổ niêm yết
platform trong repo này, đừng nhầm hai cái. RING instance riêng thì theo điều kiện của đặc tả RING.

Dòng của mỗi token ở Mint-Authority Registry khai quyền phát hành bằng kiểu `Authority`. Kiểu này có
năm biến thể (đo ở `LAMP@2a52b44e`): `SinglePkh` = Constr 0, `MultiSig` = Constr 1,
`Revoked` = Constr 2, `DidObserver` = Constr 3, `SignerSet { policy }` = Constr 4 [Bytes]. Bên nào giải
mã theo danh sách đóng 0..3 sẽ không đọc được dòng dùng `SignerSet`. Nguồn sống là `pub type Authority`
trong tệp trên; sổ platform ở repo này không đọc và không chép kiểu đó.

**Đây là trục duy nhất chặn *tiếp nhận*** — và hai chuyện hay bị nhập làm một ở đây, nên tách rõ.
Mã `TK-X` — có token riêng chưa qua cổng phát hành — là căn cứ từ chối: hồ sơ khai `TK-X` không đạt
nổi `L0`. Không phải vì cạnh tranh: vì nó phá đúng hệ token dùng chung mà mọi bên khác đang dựa vào.

Ba trục còn lại **không** chặn tiếp nhận, nhưng chúng có **ngưỡng**: `L1` — nhãn "đã niêm yết" — đòi
`identity` ≥ 1, `custody` ≥ 2, `infra` ≥ 1 (bảng hạng ở §3). Nên câu "chỉ trục `token` chặn niêm yết"
là câu sai; câu đúng là chỉ trục `token` chặn **tiếp nhận**, còn niêm yết thì cả bốn trục đều có
tiếng nói — và ở riêng `L3` thì trục tuỳ chọn `ownership` (§2.5) cũng có. Nguồn máy đọc: `Registrations/codes.json` mục `axes.token._gate_doc` và `listing_tiers`.

**Bốn mã của trục này.** Nguồn máy đọc: `Registrations/codes.json` → `axes.token.codes`.

| Mã | Hạng | Nghĩa | Con trỏ bắt buộc |
|---|---|---|---|
| `TK-0` | 0 | chưa nối hệ token | `moc_du_kien` |
| `TK-1` | 1 | **tiêu MAGIC**, không đốt LAMP, **không mở đường đổi MAGIC ngược ra tài sản ngoài hệ** | `con_tro` |
| `TK-2` | 2 | như `TK-1`, **và** có token riêng đã qua đúng cổng (Mint-Authority Registry, hoặc điều kiện RING instance) | `con_tro` + `con_tro_cong_phat_hanh` |
| `TK-X` | **−1** | có token riêng **CHƯA** qua cổng phát hành | `con_tro` |

Ba chỗ dễ đọc nhầm ở bảng này:

- **`TK-1` KHÔNG hỏi về RING**, dù vế "dùng CARP" (nay RING) nằm trong ba điều kiện §10 trích ở đầu tài liệu.
  Vế đó mô tả **hệ**, không mô tả việc một platform làm. Đo trên
  `MagicLampEco/MAGIC/Specs/MagicLamp-Tripletoken-Feat-(Vi).md` @ `4a08407e`: khối *"Ba dòng vào
  MAGIC + một dòng ra"* (`:89-92` tại sha đó) cho thấy **ba dòng vào**, và dòng thứ nhất là
  `LAMP → MAGIC` qua InstantGen/ScheduleGen — **không chạm RING**. §9 *"Hợp đồng tín dụng MAGIC
  đa-nguồn"* (`:702-707`) viết thẳng app *"chọn nguồn khoá"*; Nguồn A = nắm LAMP; Nguồn B = khoá
  CARP tại sha đó (nay RING). (Neo theo tên mục: con trỏ cũ `MAGIC/SPEC/…:65-67`, `:376-379` chết hai lần cùng lúc — thư
  mục đổi tên `SPEC/` → `Specs/`, và số dòng trôi hơn 20 dòng ở khối đầu, hơn 320 dòng ở §9.)
  ⟹ *"tiêu MAGIC thì đương nhiên dùng RING"* **sai** theo nghĩa chặt: app đi rail A tiêu được MAGIC
  mà không chạm RING lần nào. Chọn rail là quyết định **tài chính của chính đội** — hỏi nó là bắt
  đội giải trình chiến lược ngân quỹ, ngoài thứ một sổ niêm yết được phép phán. Và RING vẫn nằm
  trên đường **quyết toán** ở cả hai rail (`:381`), nên không hỏi cũng không mất gì.
  **Cổng hỏi "có tiêu MAGIC không", không hỏi rail nào cấp vốn.**
- **`TK-2` cao hơn `TK-1`, `TK-X` thì âm** — và khác nhau giữa hai cái *không* nằm ở chỗ có token
  riêng hay không, mà nằm ở chỗ **đã qua cổng phát hành hay chưa**. Cùng một dịch vụ, cùng một token,
  chỉ khác cái con trỏ `con_tro_cong_phat_hanh`: có thì `TK-2`, chưa có thì `TK-X` và bị từ chối.
  Đường thoát khỏi `TK-X` vì vậy luôn tồn tại và luôn là cùng một việc — đi đăng ký ở đúng sổ.
- **`TK-0` không phải căn cứ từ chối.** Chưa nối hệ token là khai đúng một thực trạng; hồ sơ vẫn
  được tiếp nhận ở `L0`. Chỉ `TK-X` mới chặn, và chặn vì nó phá hệ token dùng chung — không vì nó
  cạnh tranh.

### 2.3 Kho giá trị on-chain · trục `custody`

Phí và giá trị dịch vụ thu được nên chảy vào một **Treasury custody instance** on-chain của chính
dịch vụ đó (mã `CU-1`), không nằm trong cơ sở dữ liệu riêng (mã `CU-0`). Lý do: kế toán nội bộ
không kiểm chứng được từ ngoài, nên không làm cơ sở cho quyền biểu quyết hay uy tín ở tầng hệ.

Kho là **của dịch vụ**, do cổng quản trị riêng của dịch vụ (`governance_ref`) gác chi. Registry
không giữ tiền và không chi được tiền của ai (`Specs/CONTRACT.md` §5, bất biến PK1).

**Dịch vụ không thu asset ở tầng này khai mã `CU-N`** — hạng ngang `CU-1`, vì không thu tiền không
phải là thiếu sót. `CU-N` vẫn **bắt buộc khai `governance_ref`**, và lý do không phải để gác tiền:
xem §6, chuyển sang `Retired` đòi đồng thuận của chính platform, nên hồ sơ không có `governance_ref`
là hồ sơ mà quyền đăng ký một mình xoá vĩnh viễn được. Ô đó bảo vệ bên đăng ký.

#### Muốn NHẬN THƯỞNG từ hệ thì phải NIÊM YẾT ĐƯỢC — hạng `L1`, **và** có kho

Điều khoản này thay cho một trường `payee_did` đã được cân rồi bác (`Specs/Math-Spec.md` §D8).

**Dịch vụ muốn nhận phần thưởng nào do hệ chi trả phải đạt hạng `L1` VÀ khai `CU-1`.**

Hai vế, và bỏ vế nào cũng hỏng:

- **`CU-1`** — có Treasury custody instance on-chain, tức **có đích để trả tới**. Một mình `L1`
  không đủ: `L1` chỉ đòi `custody ≥ 2`, mà `CU-N` (không thu asset ở tầng này) cũng mang rank `2`
  (`Registrations/codes.json` → `axes.custody.codes`). Hồ sơ `CU-N` không có kho, nên một điều
  khoản chỉ dựa vào hạng sẽ hứa trả vào chỗ không tồn tại.
- **`L1`** — `token ≥ 1` · `identity ≥ 1` · `custody ≥ 2` · `infra ≥ 1` · `evidence ≥ 1` (§3). Một mình `CU-1` không
  đủ: nó nói dịch vụ có **chỗ nhận**, không nói dịch vụ có **ở trong hệ**.

**Vế `L1` là chỗ hai điều kiện nền của hệ được ép — mà không phải mở thêm cửa từ chối nào:**

| Ngưỡng của `L1` | Mã thấp nhất thoả | Nó bắt buộc điều gì |
|---|---|---|
| `token ≥ 1` | `TK-1` | **tiêu MAGIC** (§2.2) |
| `identity ≥ 1` | `ID-1` | **nối một hệ danh tính ĐÃ đăng ký trong sổ**, và khai `platform_id_he_danh_tinh` (§2.1) |
| `evidence ≥ 1` | `EV-1` | **mọi lời khẳng định trong hồ sơ có một bên KHÔNG hưởng lợi ký**, và hồ sơ phải có ít nhất một lời khẳng định (§3) |

⚠ **Vì sao `evidence ≥ 1` có mặt ở đây.** Bản trước đặt ngưỡng chứng cứ ở `L3` mà không đặt ở `L1`
— tức tấm vé nhận **tiền** rẻ hơn tấm vé nhận **uy tín**, đúng ngược chiều mức thiệt hại khi một
lời khai sai lọt qua. Một hồ sơ khai sai ở `L3` làm lệch uy tín; khai sai ở `L1` làm lệch dòng chi.

Ngưỡng này **không** thêm một cửa từ chối: hồ sơ không khai khẳng định nào vẫn được tiếp nhận, vẫn
ở `L0`, vẫn dùng hệ token bình thường. Nó chỉ không có đường nhận thưởng — cùng một cơ chế "trả
bằng hạng" mà trục `ownership` đã dùng ở §2.5.

⟹ dịch vụ không tiêu MAGIC, hoặc không nối hệ danh tính nào, thì **vẫn được tiếp nhận, vẫn ở `L0`,
vẫn dùng hệ token bình thường** — nó chỉ không có đường nhận thưởng. Đây là ép **bằng lợi ích**,
không phải bằng cửa từ chối: tập từ chối ở §5 vẫn **đóng ở ba mã**, và cam kết "ba điều kiện tiếp
nhận" ở whitepaper §10 không bị đụng tới. Trục `ownership` đã đi đúng đường này trước (§2.5: khai
được **trả bằng hạng `L3`**), nên đây không phải một cơ chế mới, chỉ là cơ chế cũ dùng đúng chỗ.

⚠ **Vì sao viết lại điều khoản này.** Bản trước chỉ đòi `CU-1`, nên hạng `L1` **không gắn với lợi
ích nào cả**. Đo được: chuỗi `L1` và `tier` xuất hiện **0 lần** trong `onchain/lib`,
`onchain/validators` và `offchain/src` — ba lần khớp duy nhất của `tier` nằm ở
`onchain/build/packages/aiken-lang-stdlib/lib/cardano/governance/protocol_parameters.ak:251-254`,
thư viện ngoài, không liên quan. Một hạng không ai muốn lên là một hạng không ai leo, và cả bậc
thang chấm điểm khi ấy chỉ còn là trang trí.

Vì sao là một dòng luật chứ không phải một trường trong hồ sơ:

- Đích trả tiền **đã nằm trên chuỗi rồi** — `custody_hash` + `instance_id` + `seed_policy` — và chi
  tiêu chỗ đó đã bị `governance_ref` của chính dịch vụ gác. Thêm một trường DID không khép được
  vòng: DID không phải payment credential, vẫn phải phân giải sang địa chỉ ở ngoài chuỗi, tức thêm
  một chặng phải tin mà chưa ai nhận giữ.
- Thêm một trường sau lần deploy đầu tốn **một lần di trú cho mỗi hồ sơ**, và trường đã thêm thì coi như
  không gỡ được (di trú đọc 13 trường đầu theo vị trí, nên lược đồ sau chỉ nối đuôi). Một dòng luật thì sửa được sau deploy, hồi tố cho mọi hồ sơ, và tốn 0 giao dịch.
- Người nhận thưởng khi ấy được gác bằng cổng quản trị của chính họ, chặt hơn một chuỗi ký tự nằm
  trong datum mà một chữ ký quyền đăng ký sửa được.

⚠ Giới hạn phải nói ra, và nó nằm ở **một nửa** của điều khoản chứ không phải cả hai:

- Vế **"ai đủ tư cách"** thì máy chấm được trọn vẹn — `node tools/check-registration.mjs` tính ra
  hạng niêm yết và hạng từng trục từ chính hồ sơ, không do người duyệt chấm
  (`Registrations/codes.json` → `listing_tiers._doc`). Bên chi trả gọi bộ chấm là biết.
- Vế **"khoản chi này có phải phần thưởng của hệ không"** thì máy **không** chấm được. Registry
  không giữ tiền và không thấy dòng tiền của ai (bất biến PK1). Chỗ này vẫn là luật văn bản, do bên
  chi trả tự áp.

⟹ điều khoản chỉ ràng được nếu **bên chi trả chịu gọi bộ chấm trước khi trả**. Registry không ép
được bước đó, và nói thẳng ở đây để không ai đọc nhầm thành "đã có cổng máy chặn".

#### Bốn tính chất bắt buộc của `governance_ref` — đọc trước khi chọn script

Đây là ô dễ khai sai nhất, và khai sai thì hậu quả **không đảo ngược được**. Nguồn máy đọc:
`Registrations/codes.json` mục `governance_ref_yeu_cau`.

| | Yêu cầu | Vi phạm thì sao |
|---|---|---|
| **G1** | Phải là một script hash **28 byte**, và phải là script **chạy được**. Giao dịch đăng ký buộc phải chứng minh — chi tiêu một input ở `Script(governance_ref)`, hoặc mang một withdrawal từ đó. | Khai một hash chết thì đăng ký xong là **không bao giờ** Retire, đổi tham số hay di trú được nữa. Đổi chính `governance_ref` cũng cần đồng thuận từ chính nó. Độ dài 28 byte bị ép cứng ở ĐÚNG MỘT chỗ — `mutable_fields_valid` (`onchain/lib/magiclamp/registry/platform.ak`), và nó phủ cả ba cổng vì `entry_well_formed` (lúc đăng ký) GỌI nó ở dòng cuối thân hàm, còn hai nhánh spend gọi thẳng nó. Hằng là `script_hash_len`, cùng tệp. Sai độ dài thì giao dịch đăng ký hỏng ngay tại cổng. |
| **G2** | **Không** được là hash của chính validator registry. | Cổng đồng thuận tự thoả vĩnh viễn ⇒ quyền đăng ký một mình xoá được hồ sơ. Validator chặn ở cả bốn chỗ: cửa đúc, datum vào, datum ra, đích di trú. |
| **G3** | **Không** nên có nhánh permissionless (thu bụi, huỷ đề xuất hết hạn). | Registry chỉ ép được *"script đó **chạy** trong giao dịch"*, **không** ép được *"script đó **phê duyệt đúng** thay đổi này"*. Nhánh nào ai cũng kích được là nhánh chế ra đồng thuận. **Đây là giả định load-bearing: an toàn của cổng đồng thuận bằng đúng an toàn của script mà chính bên đăng ký khai.** |
| **G4** | Nếu nhánh đồng thuận cần **mint/burn** token — mẫu phổ thông là đốt NFT đề xuất khi thực thi — thì nó xung đột với ràng buộc least-authority của cổng đúc: giao dịch đăng ký không được gánh policy mint ngoài. | Hồ sơ **không đăng ký được**. Hai đường vòng hợp lệ: dùng **withdrawal-0**, hoặc một **nhánh spend không mint**. |

**Đừng nhầm với `governance_ref` trong datum của kho.** Ô này là script hash cổng đồng thuận của hồ sơ.
Kho Treasury cũng có một trường cùng tên, nhưng nó giữ policy id của NFT con trỏ quản trị. Hai ô nhận
hai giá trị khác nhau (`Specs/CONTRACT.md` §2).

**Đổi `governance_ref` là bàn giao hai chiều**: cần đồng thuận của **cả** cổng cũ **lẫn** cổng mới,
ở cả thao tác cập nhật lẫn di trú. Một chiều thôi là mở lại đúng ca G1 — bàn giao sang một cổng
chết.

### 2.4 Không phụ thuộc hạ tầng đóng ngoài hệ · trục `infra`

Chức năng cốt lõi đặt trên một dịch vụ bên thứ ba mà hệ không kiểm soát và người dùng không thoát
ra được là một rủi ro thật — nhưng **whitepaper không có điều kiện này**, nên chuẩn này không được
biến nó thành cổng đóng. Nó là lời khai bốn bậc `IN-0`…`IN-3`.

Dùng kênh ngoài để **tiếp cận** người dùng thì bình thường. Đặt **danh tính, thanh toán hay dữ liệu
gốc** ở đó thì hạ hạng. Và một dạng phụ thuộc dễ bỏ sót: kho ứng dụng có thể nắm **quyền phủ quyết**
đúng chức năng cốt lõi — không phải chỉ chậm phát hành mà là gỡ hẳn.

| Mã | Nghĩa | Đòi |
|---|---|---|
| `IN-0` | chưa rà | — |
| `IN-1` | có phụ thuộc đóng **không** thay thế được cho chức năng cốt lõi | `pointers.danh_sach_phu_thuoc` |
| `IN-2` | có phụ thuộc đóng nhưng thay thế được, và đã có đường thay thế cụ thể | thêm `pointers.duong_thay_the` |
| `IN-3` | không phụ thuộc hạ tầng đóng ngoài hệ cho chức năng cốt lõi | `pointers.bang_chung_khong_phu_thuoc` |

#### `IN-3` phải nộp phép rà, vì nó là một mệnh đề PHỦ ĐỊNH

`IN-3` nói *"không có gì cả"*. Không có ô nào chứng minh trực tiếp một câu như thế — nên trước bản
này `IN-3` và `IN-0` mang **cùng một bộ điều kiện: rỗng**. Hai mã cách nhau **ba bậc**, và máy không
phân biệt được *"tôi đã rà và không thấy gì"* với *"tôi chưa rà"*. Hạng cao nhất của trục mở bằng
đúng một dòng gõ tay — và nó mở luôn một chân của điều kiện nhận thưởng (`infra ≥ 1`, §2.3).

Thứ phân biệt hai câu ấy là **phép rà**. Nên hồ sơ nộp chính phép rà đó, theo dạng **bằng chứng
vắng mặt** mà §3 đã định nghĩa — *"lệnh tìm + kết quả rỗng"*:

```
"bang_chung_khong_phu_thuoc": "command grep -rn 'firebase|onesignal|aws-sdk' src/ -> 0 dong"
```

Hai vế ngăn bằng `→` hoặc `->`: **vế trái là lệnh chạy lại được**, **vế phải là kết quả nhận
được**. Quy ước ngăn bằng dấu chứ không dò tên lệnh — dò tên lệnh sai được cả hai chiều: hẹp thì
trượt mọi công cụ ngoài danh sách, rộng thì nhận mọi câu văn có chữ "tìm".

⚠ **Máy chỉ kiểm hình dạng.** Nó không chạy lệnh, không biết lệnh có đúng kho không, không biết
kết quả khai có thật không. Người đối chiếu chạy lại — và ô này tồn tại chính để họ **có cái để
chạy**. Khai sai ở đây là `R3` như mọi lời khai khác (§5).

### 2.5 Chủ sở hữu đứng sau hồ sơ · trục `ownership` — **tuỳ chọn, KHÔNG phải điều kiện**

Đọc kỹ dòng này trước đã: **không khai ô này thì hồ sơ vẫn hợp lệ, vẫn được tiếp nhận, vẫn niêm yết
được.** Whitepaper §10 đóng tập điều kiện vào ở **ba** — tiêu MAGIC · dùng CARP (nay RING) · đăng ký, `[NEEDS-EVIDENCE]` cho nguồn — nên
chuẩn này không có quyền thêm điều kiện thứ tư. Trục `ownership` đổi được đúng một thứ: **hạng niêm
yết**, và chỉ ở `L3`.

Vì sao có trục này: mọi trần dạng *"mỗi bên tối đa X%"* trong hệ áp trên `platform_id`, tức đếm
**hồ sơ** chứ không đếm **người**. Sổ này là chỗ duy nhất biết có bao nhiêu định danh tồn tại. Nếu
nó im lặng thì không nơi nào trong hệ thấy được một chủ đang đứng sau mấy hồ sơ — và cái trần trông
như đang bảo vệ, mà không (§7).

| Mã | Nghĩa | Đòi |
|---|---|---|
| `OW-0` | chưa khai chủ sở hữu | — |
| `OW-1` | đã khai chủ sở hữu — **lời khai của chính bên nộp** | `pointers.chu_so_huu` |
| `OW-2` | như `OW-1`, và có một bên **không hưởng lợi** ký vào chính lời khai đó | thêm `pointers.chung_nhan_chu_so_huu` |

Ba điều phải nói rõ để không ai đọc rộng hơn:

- **Trục này không nằm trong `declares`.** Bộ chấm suy hạng từ ô đã điền: điền `chu_so_huu` là
  `OW-1`, điền thêm chứng nhận là `OW-2`. Khai tay trong `declares` vẫn được, và khai một mã
  **thấp hơn** dữ kiện đang có cũng được — bộ chấm giữ nguyên lời khai và **nêu ra** rằng hồ sơ
  đang tự bỏ một hạng, để một lần gõ nhầm không lặng lẽ thành mất hạng.
- **`OW-2` KHÔNG phải "máy đã xác minh chủ sở hữu".** Máy chỉ kiểm con trỏ chứng nhận có **tra lại
  được** hay không — có chạm tới một thứ ngoài hồ sơ (địa chỉ liên hệ, một trang, hay một giao
  dịch). Ai ký, ký cái gì, có thật không hưởng lợi không — **người đối chiếu đọc và quyết**.
- **Khai sai sự thật ở ô này là `R3`**, như mọi lời khai khác. Và như mọi `R3`, từ chối phải nêu
  dòng khai nào sai kèm bằng chứng (§5).

### 2.6 Nền hạ tầng của hệ đang dùng · ô `nen_su_dung` — **không đổi hạng, nhưng lên chuỗi**

Ô này khác cả năm mục trên, và khác ở chỗ quan trọng nhất: **nó không ảnh hưởng hạng niêm yết, mà
đi thẳng lên chuỗi thành một trường của hồ sơ.** Năm mục trên là chữ trong tệp `.md`; ô này biến
thành trường `substrate_flags` trong `PlatformEntry` — một số nguyên 16 bit mà **bất kỳ ai** đọc sổ
đều thấy, không cần đọc tệp hồ sơ.

Khai bằng tên nền, không khai bằng số. Tập đóng, ánh xạ ở
[`Registrations/codes.json`](Registrations/codes.json) mục `substrate_bits`:

| Tên khai | Bit | Giá trị | Nền |
|---|---|---|---|
| `phoenixkey` | 0 | 1 | danh tính |
| `magic` | 1 | 2 | tiêu thụ |
| `lampnet` | 2 | 4 | dữ liệu phân tán |
| `vedata` | 3 | 8 | xác thực |

```json
"nen_su_dung": ["phoenixkey", "magic"]
```

Bit 4..15 để trống **có chủ ý** — trường giữ 16 bit nên còn chỗ cho nền về sau mà không phải đổi
lược đồ. Trần on-chain là `substrate_flags_max = 65535`.

**Phải khai, và `[]` là một lời khai hợp lệ.** Ràng buộc ở đây không phải *"phải dùng nền nào đó"*
— nó là *"phải QUYẾT ĐỊNH"*. Lý do là bất đối xứng: bên nộp không điền gì thì hồ sơ vẫn lên chuỗi,
và nó lên chuỗi mang con số `0` — tức câu khẳng định **"dịch vụ này không dùng nền nào của hệ"**,
một câu không ai phát ra mà bên thứ ba vẫn đọc được và tin. Nên bộ dựng giao dịch **ném lỗi** khi
thiếu ô này, thay vì đệm `0`. Khai `[]` thì cũng ra số `0`, nhưng lúc đó có người chịu trách nhiệm
về câu đó.

**Sửa sau khi đăng ký thì đắt.** `substrate_flags` nằm trong nhóm trường quản trị (§6, *Ai được đổi
gì*): mỗi lần đổi tốn một giao dịch riêng **kèm đồng thuận quản trị của chính dịch vụ**. Khai đúng
lúc đăng ký giá 0.

**Ô này và trục `token` (§2.2) nói cùng một sự thật cho hai bên đọc khác nhau.** Khai `TK-1` hoặc
`TK-2` — tức có tiêu MAGIC — mà `nen_su_dung` không có `magic` thì sổ tự mâu thuẫn với chính nó, và
bộ chấm **nêu ra** chỗ lệch. Nêu chứ không chặn: bộ chấm không biết bên nào đúng, chỉ biết hai bên
không thể cùng đúng.

**Validator ép hình dạng, không ép sự thật.** On-chain chỉ kiểm `0 ≤ substrate_flags ≤ 65535` và
kiểm **quyền đổi**. Nó không kiểm lời khai có đúng không, và **không** đòi khai đủ bốn nền — đừng
đọc trường này thành một điểm số.

### 2.7 Khoá ký vận hành của app · ô `app_signer` — **bắt buộc, lên chuỗi**

Giống §2.6, ô này đi thẳng lên chuỗi thành một trường của hồ sơ (`app_signer`, trường thứ 13 của
`PlatformEntry`) và **bắt buộc cho mọi hồ sơ**, có kho lẫn không kho. Nó là khoá ký vận hành của
app: bên ngoài (validator MAGIC `MintEngage`) sẽ gắn mỗi lượt Engage vào một app qua beacon Registry
của app đó, rồi đòi chữ ký của khoá này. Đây là thiết kế **dự kiến**: phía MAGIC chưa có mã đọc trường
này, và hình dạng chữ ký ở bảng dưới là đề xuất, chờ bên MAGIC chốt.

```json
"app_signer": { "kind": "VerificationKey", "hash": "<56 ký tự hex>" }
```

| `kind` | Bên ngoài đòi gì |
|---|---|
| `VerificationKey` | `hash` có trong danh sách người ký (`extra_signatories`) của giao dịch |
| `Script` | giao dịch có withdrawal từ script có `hash` đó |

`hash` đúng 28 byte (56 hex); độ dài khác bị on-chain từ chối ở cả ba cửa (đăng ký, cập nhật, di
trú). Với `kind` = `Script`, `hash` không được là script của chính hồ sơ hay của Registry —
`beacon_policy`, `custody_hash`, `seed_policy` của hồ sơ, hoặc script hash của validator `registry`:
các script đó không có nhánh withdraw nên khoá ký ấy không bao giờ ký được. On-chain từ chối ở cả
ba cửa; bộ dựng ném `REG-WF` (ba hash của hồ sơ) hoặc `REG-SIGNSELF` (hash của `registry`). **Registry không kiểm chữ ký này** — nó chỉ giữ lời khai và ép hình dạng. Không khai thì bộ
dựng giao dịch ném lỗi `REG-SIGNER`, không đệm mặc định; hash toàn số không cũng bị bộ dựng từ
chối (giá trị giữ chỗ chép từ ví dụ — không ai giữ khoá đó). Bộ chấm hồ sơ (`tools/check-registration.mjs`)
chỉ **nêu** ô vắng chứ không chặn: hồ sơ đã có từ trước trường này được khai bổ sung dần, còn cửa
chặn thật là bộ dựng giao dịch.

Giá trị đầu do quyền đăng ký đặt một mình lúc đúc beacon, cùng mô hình tin cậy với `governance_ref`;
đồng thuận quản trị chỉ gác việc **đổi** về sau.

**Đổi khoá = xoay khoá, và đắt như `substrate_flags`:** `app_signer` nằm trong nhóm trường quản trị
(§6), nên mỗi lần đổi tốn một giao dịch authority ký **kèm đồng thuận quản trị của chính dịch vụ**;
không có cơ chế trễ. Khoá không thuộc tập định danh — đổi khoá vẫn là cùng một dịch vụ. Sổ này
đăng ký tài nguyên, không đăng ký người tham gia, nên không có trường nào cho DID chủ app.
Dịch vụ chọn `Script` nên dùng script có hash bất biến theo tổ chức, vì đổi script thì hash đổi và
hồ sơ phải được cập nhật theo. Phép thử: tổ chức nâng đời mã on-chain của mình thì hash này có đổi
không. Script native multisig của các khoá tổ chức thì không đổi khi nâng đời mã, nhưng đổi khi thay một
khoá thành viên hay đổi ngưỡng m-of-n — mỗi lần như vậy là một lần xoay khoá ở trên; validator nhận
tham số theo phiên bản, hay nằm trong gói mã sẽ nâng đời, thì đổi cả khi nâng đời.

---

## 3. Hồ sơ đăng ký — khai bằng **mã**, không viết văn xuôi

Đây là phần đổi lớn nhất so với bản trước, và lý do nó đổi:

Chừng nào hồ sơ còn là văn xuôi thì "duyệt" là một hành vi của con người, mà hành vi của con người
thì không kiểm lại được. Bên nộp không biết mình đang đứng ở đâu; bên duyệt không có gì để tự ràng
mình. Khai bằng mã từ **tập đóng** thì hạng niêm yết **tính ra được**, và người giữ quyền đăng ký
chuyển từ vai người phán xử sang vai người đối chiếu.

Mỗi bên nộp **một hồ sơ** theo mẫu [`Registrations/template.md`](Registrations/template.md), gồm:

**(a) Khối khai báo máy đọc** — một khối ` ```json registration ` chọn một mã cho mỗi trục §2, kèm
các con trỏ mà mã đó bắt buộc phải có. Chấm thử trước khi mở PR:

```bash
node tools/check-registration.mjs Registrations/<ten-dich-vu>.md
```

**(b) Giải thích bốn mã** — vì sao chọn mã đó, con trỏ kiểm được, và **thiếu gì để lên mã cao hơn**.
Cột cuối là cột quan trọng nhất: nó biến hồ sơ thành một đường đi, không phải một bản án.

**(c) Tham số kỹ thuật** — danh sách bắt buộc **khác nhau theo mã kho**, không phải "chỉ khi `CU-1`":

- `CU-1` (có kho on-chain) đòi bảy ô: `instance_id`, `custody_hash`, `seed_policy`, `governance_ref`,
  `governance_ref_tinh_chat`, `accepted_assets`, `cut_bps`.
- `CU-N` (không thu asset ở tầng này) đòi ba ô: `governance_ref`, `governance_ref_tinh_chat`,
  `thu_o_dau`. Kho trống nhưng cổng đồng thuận thì không được trống — lý do ở §2.3.
- `CU-0` (còn ở sổ nội bộ) đòi `moc_du_kien`.

Nguồn máy đọc: `Registrations/codes.json` mục `axes.custody`.

**(d) Lời khẳng định và hạng chứng thực** — liệt kê **mọi** con số dịch vụ khai ra rồi tính tiền
hoặc xin uy tín dựa trên nó, mỗi dòng một hạng `EV-0` / `EV-1` / `EV-2`. Một dịch vụ khai nhiều
hạng cho nhiều chặng là bình thường.

**(e) Cam kết vận hành** — ai giữ quyền quản trị kho, xử lý khi khoá lộ, cách thông báo khi dừng,
ai tiếp nhận nếu đội ngừng duy trì.

**Con trỏ bắt buộc là con trỏ *on-chain*, không phải URL.** Bốn trường ở (c) đều tra được bằng
explorer. Một endpoint web là **tuỳ chọn** và việc nó đang sập **không** ảnh hưởng hồ sơ — cổng đăng
ký kiểm kho on-chain có thật không, không kiểm dịch vụ có sống không.

### Con trỏ vào mã nguồn phải mang **ba** thứ, không phải một

Ô "con trỏ kiểm được" ở (b) và (d) trước đây chỉ đòi `file:line`. Không đủ: cùng một `file:line`
trên một **nhánh chưa gộp** và trên `main` là hai mức bảo đảm khác hẳn — người ngoài chạy được
`main`, không chạy được nhánh của đội khác. Ca thật: AladinWork trích `Core/consume-magic.js` làm
chứng cứ, tệp đó **không có trên `main`**, chỉ có trên một nhánh chưa gộp (đội tự đính chính,
thư 2026-08-13).

> **Mọi con trỏ chứng cứ phải mang ba thứ: `file:line`, **tên nhánh**, và **SHA đã gộp vào `main`**
> — hoặc chữ **`CHƯA GỘP`** kèm tên nhánh. Chứng cứ nằm **trên chuỗi** chứ không nằm trong mã thì
> một **tx hash 64 hex** thay được cả ba, vì nó tự tra được bằng explorer.**

**Thiếu một trong ba thì trục đó MẤT hạng, không phải "chấm ở hạng thấp hơn".** Bản trước hứa nhẹ
hơn thứ máy làm. `tools/check-registration-core.mjs` đặt `ranks[<trục>] = null` cho trục đó — trục
**không còn hạng nào**, nên nó trượt **mọi** ngưỡng có nhắc tới nó. Đo thật: một hồ sơ đang `L3` mà
khuyết SHA ở đúng **một** ô con trỏ rơi thẳng xuống `L0`, vì `L0` là hạng duy nhất không đọc hạng
trục nào (nó chỉ đòi `token` khác `TK-X`). Một ô khuyết đánh sập ba bậc — nói ra vì hậu quả nặng hơn
hẳn "hạng thấp hơn". Nó vẫn là **hạ hạng chứ không phải từ chối**: máy in dòng này ở cột cảnh báo,
không phải cột lỗi, và §5 không có căn cứ từ chối nào cho việc này.

#### Bằng chứng PHỦ ĐỊNH — một đường KHÔNG đi được thì không có tx hash để trỏ

Luật ba-thứ và ngoại lệ tx hash ở trên cùng giả định một điều chưa nói ra: rằng bằng chứng là dấu
vết của một việc **đã xảy ra**. Loại bằng chứng đáng giá nhất trong một hệ giữ tiền lại là loại
ngược lại — *chứng minh rằng một đường KHÔNG đi được*: hoàn tiền khi hạn còn, rút quỹ mà không có
đồng thuận, đúc trùng một beacon. Một giao dịch không hợp lệ **không lên chuỗi**, nên nó **không
sinh tx hash nào** và không hiện trên explorer. Ca nêu ra bởi AladinWork (thư 2026-08-19 §3), từ ba
hợp đồng chạy thật trên Preprod.

Hệ quả nếu để nguyên: một hồ sơ chỉ liệt kê được những đường **đi được**. Chuẩn vô tình thưởng cho
lời khoe và bỏ rơi lời bảo đảm — trong khi *"cổng này chặn được X"* mới là câu người gửi tiền cần.

> **Bằng chứng phủ định dùng khuôn RIÊNG, ba thứ khác:** (1) **lệnh chạy lại được** — đủ để người
> thứ ba tự dựng lại giao dịch đó; (2) **thông điệp từ chối nguyên văn** mà validator hoặc node trả
> về; (3) **con trỏ ba-thứ tới chính bài kiểm** khoá hành vi ấy (`file:line` + nhánh + SHA), **và
> bài kiểm ấy phải đi qua đúng người gọi mà thực địa dùng** — hoặc kèm một bài riêng chứng minh
> người gọi thật có gọi tới nó. Ô này **không** đòi tx hash, và thiếu tx hash ở đây **không** hạ
> hạng.

Vế cuối của ô (3) thêm vào 2026-08-27 theo đề nghị của AladinWork, sau khi chính khuôn này bắt được
hai lỗ ở nhà họ trong một lượt soi. Không có vế đó thì *"có bài kiểm"* và *"có cổng"* là hai chuyện
khác nhau mà ô này không phân biệt được: tách một cổng thành hàm thuần rồi quên nối lại là cách phổ
biến nhất để bài kiểm xanh trong khi đường chạy thật không đi qua cổng.

**Vì sao ô (3) là ô đắt nhất trong ba ô, và đừng cắt nó cho gọn.** Hai ô đầu ghi lại một lần chạy
**đã xong** — ca nào cũng qua. Ô (3) hỏi một câu về **tương lai**: *cái đường bị chặn ấy có gì giữ
cho nó tiếp tục bị chặn không?* Ca đầu tiên đem soi bằng ô này (AladinWork, ba hợp đồng Preprod) lộ
ra rằng cổng chặn "rút tiền trước hạn" **không có bài kiểm nào** — và việc ngồi viết bài kiểm đó
mới tìm ra lỗ thứ hai: một trường hạn vắng mặt bị đọc thành *"hạn = mốc 0"* nên luôn quá hạn, tức
đúng đường mà cổng dựng ra để chặn lại mở bằng một ô trống. Cả hai lỗ nằm nguyên tại chỗ nếu chuẩn
chỉ đòi hai ô đầu, và hồ sơ vẫn trông đầy đủ.

Ba thứ đó phục vụ đúng việc mà tx hash làm cho bằng chứng khẳng định: cho người thứ ba dựng lại kết
quả mà không phải tin lời ai. Khác biệt là kết quả dựng lại được nằm ở **máy của họ**, không nằm
trên chuỗi — nên nó vẫn kiểm được, chỉ là kiểm bằng cách khác.

#### Cách ĐO cái biên đó: phép đột biến — gỡ cổng ra rồi đếm ca đỏ

Ô (3) đòi một bài kiểm khoá hành vi. Nhưng *"bài kiểm ấy xanh"* là lời khai về **trạng thái**, không
phải về **mức phủ** — và người đọc tự điền mức phủ rộng nhất. Đây đúng là lớp lỗi §13.1.1 của
`Specs/Math-Spec.md` gọi tên ở ví dụ thứ năm: đúng về cơ chế, sai về độ phủ.

Có một phép đo trực tiếp cho nó, PhoenixKey đề và đã chạy thật (thư 2026-08-30): **gỡ đúng cái cổng
vừa thêm ra khỏi mã, chạy lại bộ kiểm, đếm bao nhiêu ca ĐỎ, rồi khôi phục.** Số ca đỏ là số đo về mức
phủ. Cổng gỡ đi mà **không ca nào đỏ** nghĩa là bộ kiểm không canh gì ở chỗ đó — dù nó vẫn xanh toàn bộ.

Đọc kết quả theo đúng chiều, vì chiều này ngược trực giác: **dòng đỏ ÍT mới là dòng đáng lo.** Một
cổng gỡ ra chỉ làm `1/15` ca đỏ nghĩa là đúng một bài kiểm canh nó — ca đó hỏng hoặc bị sửa thì cổng
thành vô hình mà không ai biết. Dòng `6/10` thì cổng có nhiều lớp canh.

Và một cạm khi đọc con số: một ca **còn xanh** sau khi gỡ cổng không phải lúc nào cũng là thiếu sót —
nó có thể đang canh **chiều ngược** (đường phải tiếp tục ĐƯỢC phép đi). Nên số đột biến phải kèm một
dòng nói ca còn xanh canh cái gì, nếu không `3/4` bị đọc thành "thiếu một ca".

**Áp vào chuẩn này:** hồ sơ khai `EV-1`/`EV-2` bằng cách trỏ tới một bài kiểm thì **được** khuyến khích
kèm số đột biến của bài kiểm đó. Không kèm thì lời khai vẫn hợp lệ, nhưng nó chỉ khai **trạng thái**,
và người duyệt không được đọc nó thành khai **mức phủ**. Đây là khuyến khích, KHÔNG phải điều kiện —
biến nó thành điều kiện là dựng một hàng rào mà phần lớn đội chưa có công cụ vượt qua, và hàng rào đó
sẽ bị lách bằng những con số không ai kiểm.

#### Dạng thứ ba: con trỏ tới sự **VẮNG MẶT** — và nó đã tồn tại trước khi chuẩn đặt tên

Đem ba ô ở trên soi lại `Registrations/lampnet.md` — hồ sơ duy nhất đã tiếp nhận — thì không thấy
bằng chứng phủ định nào, đúng như dự đoán. Nhưng thấy một thứ khác: **cả tám** lời khẳng định `EV-0`
của hồ sơ ấy dùng chung một khuôn con trỏ mà chuẩn này chưa có tên cho nó. Ba ví dụ nguyên văn:

```
"không có PoR trong mã: git grep -ic retrievability @5c0da03 → 0"
"TaskReceipt ký bằng hạt giống demo CỨNG trong mã, giống nhau trên mọi node — lampnet-node.rs:7673-7674"
"node tự benchmark rồi tự đưa số vào khối chứng thực của CHÍNH NÓ — attestation.rs:70"
```

Chúng không trỏ tới một việc đã xảy ra (bằng chứng khẳng định), cũng không trỏ tới một cổng chặn
được điều gì (bằng chứng phủ định). Chúng trỏ tới **chỗ không có gì cả** — và đó chính xác là thứ
`EV-0` cần nói: *"con số này tôi khai được, nhưng đây là chỗ nó không được chứng minh."*

Ba dạng, phân biệt bằng câu hỏi chúng trả lời:

| Dạng | Trả lời câu | Hình con trỏ |
|---|---|---|
| khẳng định | *việc này đã xảy ra?* | `file:line` + nhánh + SHA, hoặc tx hash |
| phủ định | *đường này có bị chặn không?* | lệnh chạy lại được + thông điệp từ chối + bài kiểm trên đường thật |
| **vắng mặt** | *chỗ nào KHÔNG có gì giữ?* | **lệnh tìm + kết quả rỗng**, hoặc `file:line` trỏ đúng dòng làm nó vô hiệu |

Dạng thứ ba **không hạ hạng thêm** — `EV-0` đã là sàn, và một con trỏ vắng mặt tốt làm hồ sơ *đáng
tin hơn* hồ sơ để trống ô đó, dù hạng như nhau. Ghi ra vì hai lý do: nó đã được một đội tự nghĩ ra
và dùng nhất quán tám lần trước khi chuẩn nói gì; và vì không có tên thì đội sau sẽ tưởng `EV-0`
nghĩa là *"khỏi cần con trỏ"* — trong khi ca này cho thấy `EV-0` có con trỏ tốt là chuyện làm được.

⚠ **Bộ chấm hôm nay chưa đọc ô này** — chưa có trường json cho nó, nên nó là ô cho **người duyệt**,
đúng như luật ba-thứ đang là. Ghi ra ở đây trước khi có ô, vì thứ tự đúng là *định nghĩa trước, ô
sau, phép kiểm sau nữa* — ngược lại thì ô sinh ra rồi mỗi đội hiểu một kiểu.

Kiểm bằng hai lệnh — **việc của người duyệt**, xem lời tự thú ở mục dưới:

```bash
git branch --contains <sha>          # nhánh nào chứa commit đó
git cat-file -e main:<đường dẫn>     # tệp có tồn tại trên main không
```

Đây không phải nghi ngờ thiện chí: một chứng cứ chỉ sống trên nhánh riêng thì bên thứ ba không tái
lập được, nên nó chưa phải chứng cứ — nó là một lời hứa có địa chỉ.

### Bốn hạng niêm yết — bảng chép cho người đọc

⚠ `L3` là hạng **duy nhất** đòi trục tuỳ chọn `ownership`, và chỉ vì `L3` là hạng cấp **uy tín và
quyền biểu quyết** — hai thứ mà một chủ chẻ hồ sơ nhân lên được. `L0`–`L2` không đòi, nên niêm yết
bình thường không cần khai chủ. Đo ngày đặt luật này: **không hồ sơ nào trong `Registrations/` bị
tụt hạng** vì nó.

⚠ **Đính chính con số đi kèm phép đo trên.** Bản trước viết *"cả bốn hồ sơ đang ở `L0`"*. Sai:
`Registrations/` có **bốn tệp**, nhưng chỉ **một** hồ sơ đã nộp. Đo lại bằng
`node tools/check-registration.mjs`, dòng tổng kết:
*"4 tệp · 0 hợp lệ về hình dạng · 0 thiếu dữ kiện · 1 chờ người duyệt (R2 vế 1) · 0 sai hình dạng ·
**3 chưa nộp**"* — `trace.md` · `work.md` · `chat.md` chưa có khối ```` ```json registration ````,
nên chúng **không có hạng nào cả**, chứ không phải đang ở `L0`. Kết luận "không hồ sơ nào bị tụt
hạng" vẫn đứng, nhưng nó đứng trên **n = 1**, không phải n = 4 — và một luật đo trên một mẫu thì
chưa nói được gì về những hồ sơ sẽ nộp sau.

Chuẩn này dùng `L0`–`L3` ở nhiều chỗ mà chưa nói ở đâu chúng là gì, nên người đọc chuẩn không tra
được hạng của mình đòi gì. Bảng dưới chép điều kiện từ `Registrations/codes.json` mục
`listing_tiers`. **Nguồn duy nhất máy đọc vẫn là `codes.json`** — bảng này là bản chép cho người
đọc; hai bên lệch nhau thì `codes.json` đúng.

| Hạng | Nhãn | Điều kiện |
|---|---|---|
| `L0` | đã tiếp nhận — **chưa** đủ điều kiện niêm yết | trục `token` đã khai và không phải `TK-X`. Mọi hồ sơ khai đúng sự thật đều đạt, kể cả khi mọi trục đều ở mã 0 — nhưng **bỏ trống** trục `token` thì không đạt, vì không khai gì không phải là "không phải `TK-X`". |
| `L1` | đã niêm yết | `token` ≥ 1 · `identity` ≥ 1 · `custody` ≥ 2 · `infra` ≥ 1.<br>⟹ đây là **sàn để nhận thưởng do hệ chi trả** — `L1` kèm `CU-1`, §2.3. Hai ngưỡng đầu của hàng này chính là hai điều kiện nền (tiêu MAGIC · nối một hệ danh tính đã trong sổ), nên chúng được ép ở đây bằng lợi ích, không bằng cửa từ chối. |
| `L2` | niêm yết đủ điều kiện | `token` ≥ 1 · `identity` ≥ 2 · `custody` ≥ 2 · `infra` ≥ 2 |
| `L3` | đủ điều kiện cấp uy tín và quyền biểu quyết ở tầng hệ | như `L2`, thêm `identity` ≥ 3, `ownership` ≥ 1 (§2.5) và `evidence_min` ≥ 1 — tức **mọi** lời khẳng định đều từ `EV-1` trở lên, **và** hồ sơ phải có ít nhất một lời khẳng định. Không khai dòng nào thì không đạt, dù đọc theo chữ thì "không dòng nào còn ở `EV-0`" là đúng. |

Hai chỗ dễ đọc nhầm con số:

- **Ngưỡng là *hạng* của mã, không phải chữ số cuối trong tên mã.** `custody ≥ 2` nghĩa là `CU-1`
  **hoặc** `CU-N` — cả hai đều hạng 2, vì không thu tiền không phải là thiếu sót; `CU-0` không đạt.
  Nên từ `L1` trở lên đòi hoặc có kho on-chain, hoặc khai rõ là không thu asset.
- **Một trục không có hạng thì trượt mọi ngưỡng nhắc tới trục đó** — đó là cách một ô con trỏ khuyết
  kéo cả hồ sơ về `L0`, xem mục trên.

### Con trỏ vào **kho riêng tư** — thoả hình thức mà không thoả lý do

Luật ba-thứ ở trên giả định người thứ ba **chạy được `main`**. Với một kho private thì không: con
trỏ có đủ `file:line` + nhánh + SHA, máy chấm không phân biệt được, mà người ngoài vẫn không mở
được. Nó thoả **hình thức** của luật và trượt đúng **lý do** viết ra luật.

Điều phải mua ở đây là **kiểm được độc lập**, không phải **mã nguồn mở**. Hai thứ đó hay bị nhập
làm một, và nhập vào là sai: mở mã là quyết định của chủ từng nhà, còn kiểm được là điều kiện của
chứng cứ. Nên chuẩn này **không** đòi ai mở kho. Nó phân biệt hai loại con trỏ:

| Loại | Ai kiểm lại được | Trần hạng |
|---|---|---|
| **Con trỏ công khai** | bất kỳ ai trong hệ | không bị trần bởi mục này |
| **Con trỏ riêng tư** | chỉ người được cấp quyền đọc | **trần `L1`** |

Trần `L1` không phải hình phạt, nó là phát biểu về khán giả. `L0` là *đã tiếp nhận, chưa niêm yết*;
**niêm yết bắt đầu từ `L1`**. Ở `L0`–`L1`, người phải kiểm là **bên duyệt** — bên đó có thể được cấp
quyền đọc. `L2`–`L3` cấp uy tín và **quyền biểu quyết ở tầng hệ**, khán giả là **mọi thành viên của
hệ, kể cả đối thủ**; ở đó
"một bên duyệt đã xem" không thay được "ai cũng xem lại được".

Kho riêng tư vẫn lên `L2`–`L3` được, bằng **hai** đường không đòi mở mã:

1. **Chứng cứ tái lập được thay cho quyền đọc mã** — lệnh chạy + hash đầu ra công bố, người khác
   chạy lại lệnh đó và so hash. Cái được kiểm là **hành vi**, không phải mã nguồn. **Điều kiện: bên
   duyệt phải tự chọn đầu vào để chạy lại.** Chạy đúng một lệnh trên đúng bộ đầu vào do chính bên
   được kiểm cung cấp chỉ chứng minh lệnh đó **tất định**, không chứng minh nó **làm đúng** — một
   cài đặt trả sẵn kết quả cho đúng bộ đầu vào ấy vẫn qua. Đầu vào do bên duyệt chọn thì không.
2. **`EV-2`** — neo on-chain, hoặc một bên **không hưởng lợi** ký vào chính lời khẳng định đó. Bên
   ký cần quyền đọc; người tra lại thì không.

Hai điều kiện phụ, ghi ra để không phải cãi từng ca:

> **Mọi câu "máy hiện chưa kiểm được X" dưới đây phải kèm MỘT LỆNH CHẠY ĐƯỢC cho ra câu trả lời
> hôm nay.** Đề nghị của nhà SuperApp, nhận nguyên, và lý do đắt hơn vẻ ngoài của nó: một câu
> "hiện chưa" hết đúng theo chiều **tốt lên** — bên kia bổ sung tính năng, câu thành sai, và
> **không gì đỏ**. Ca thật họ đo được: một khối cảnh báo có sẵn điều kiện gỡ viết rõ ràng
> (*"gỡ khi endpoint trả khác 404"*), điều kiện ấy **đã đạt**, và nó vẫn sống thêm **17 ngày** —
> vì thứ đọc điều kiện là con người và không có nhịp nào bắt ai đo lại. Ba trường (ai quyết · đo
> lần cuối khi nào · kho này không kiểm) không đủ; thiếu trường thứ tư thì câu không có đường tự
> hết hạn. Câu nào không viết nổi lệnh ấy thì đó là dấu hiệu nó **chưa đo được**, và phải nói thế
> thay vì nói "hiện chưa". Cột *Lệnh kiểm* của [`DevStatus.md`](./DevStatus.md) là đúng trường
> này, dựng độc lập ở nhà này trước khi nhận thư — hai chỗ hội tụ nên nó thành nếp, không phải
> một sáng kiến.

- **Từ chối cấp quyền đọc cho bên duyệt ⇒ con trỏ tính như KHÔNG CÓ**, không phải `R3`. Không mở
  kho là quyền của nhà đó, không phải lời khai sai — hệ quả là hạ hạng, không phải từ chối.
- **Máy chưa phân biệt được hai loại con trỏ.** `tools/check-registration-core.mjs` hôm nay chỉ soi
  cú pháp, nên một con trỏ riêng tư vẫn qua. Cho tới khi bộ chấm biết hỏi kho có công khai không,
  mục này do **người duyệt** áp — và chỗ đó phải ghi rõ, đừng để ai đọc bộ chấm xanh ra thành đã kiểm.
  **Đo lại bằng:** `command grep -nE '^import ' tools/check-registration-core.mjs`
  — chừng nào danh sách nhập chỉ có `node:fs`, `node:path`, `node:url` thì bộ chấm **không có
  đường nào** hỏi GitHub kho công khai hay không, nên câu này còn đúng. Thêm một dòng nhập khác
  là dấu hiệu phải đọc lại mục này.
- **`EV-2` không được xác minh trên chuỗi.** Máy chỉ hỏi con trỏ có chứa một chuỗi **64 ký tự hex**
  hay không (`tools/check-registration-core.mjs`, mẫu `CO_TX`). Nó **không** hỏi explorer xem giao
  dịch đó có thật không, và **không** đọc nội dung giao dịch. Một chuỗi `openssl rand -hex 32` bịa ra
  vẫn qua. Nên `EV-2` hôm nay là **lời khai có định dạng kiểm được**, chưa phải chứng cứ đã kiểm —
  người duyệt vẫn phải tự tra explorer, và phải xem giao dịch đó có nói đúng điều đang viện dẫn không.
  **Đo lại bằng:** `command grep -nE '\bfetch\(|node:(https?|net)|axios|undici' tools/check-registration-core.mjs`
  — rỗng = bộ chấm không có lời gọi mạng nào, tức câu này còn đúng. (Đừng dùng mẫu trần
  `https://`: nó khớp cả chú thích lẫn phép kiểm định dạng ô đầu mối, và trả 2 dòng cho một tệp
  **không** gọi mạng — một lệnh đo mà báo động giả thì tệ hơn không có lệnh nào.)
- **Luật ba-thứ cũng chỉ được kiểm ở mức định dạng.** Hai lệnh `git branch --contains` và
  `git cat-file -e` ở mục trên là việc của **người** duyệt: máy **không** chạy lệnh nào trong hai
  lệnh đó. Nó chỉ khớp biểu thức chính quy xem câu con trỏ có mang đủ ba mảnh không — `file:line`,
  chữ "nhánh"/"branch" kèm một tên, và một chuỗi 7–40 ký tự hex. Một SHA bịa đúng hình dạng vẫn qua.
  Máy trả lời được câu "con trỏ này có đủ hình không", không trả lời được câu "commit này có thật và
  có trên `main` không".
  **Đo lại bằng:** `command grep -nE 'node:child_process|execSync\(|spawnSync\(' tools/check-registration-core.mjs`
  — rỗng = bộ chấm không có đường chạy tiến trình con, nên nó không chạy được `git` gì cả. (Mẫu
  `git ` trần khớp hai dòng chú thích **nói rằng** nó không chạy git — đo trúng chữ, trượt việc.)

### Hạng chứng thực — và một câu phải đọc kỹ

| Hạng | Nghĩa |
|---|---|
| `EV-0` | tự khai — chính bên hưởng lợi ký, hoặc không ai ký |
| `EV-1` | một bên **không hưởng lợi** từ con số đó ký |
| `EV-2` | neo on-chain, bên thứ ba tra lại được độc lập |

> **`EV-0` vẫn bán được.** Nó chỉ **không được dùng để cấp uy tín hoặc quyền biểu quyết ở tầng hệ**.
> Đây là **mô tả, không phải hình phạt** — hệ không có quyền phạt. Ai đọc hạng này như một mức kỷ
> luật là đọc sai: nó nói cho bên mua biết họ đang tin vào cái gì.

Một chỗ dễ tưởng là an toàn mà không: chữ ký **chỉ** đạt `EV-1` khi khoá ký thuộc một bên khác. Một
máy chủ tự ký bằng khoá nằm trên chính nó, hoặc một node ký bằng hạt giống là hằng số trong mã nguồn
nên mọi node đều có cùng khoá — cả hai đều vẫn là `EV-0`. Cái thứ hai không phải "tự ký", nó là
**không ký**.

> **`EV-*` hỏi ai *ký*. Có một câu hỏi khác, hỏi ai *kiểm*.** Khi một biên nhận được dùng để **đòi
> tiền**, hạng `EV-*` không đủ để biết nó có tạo ra nghĩa vụ hay không — tiêu chí đó là `T-RECEIPT`,
> ở [`Specs/Math-Spec.md`](Specs/Math-Spec.md) §13. Hai thang đo hai thứ khác nhau, và **`T-RECEIPT`
> không nâng hạng `EV-*` của bất kỳ dòng khai nào** — đừng viện nó để xin hạng cao hơn trong hồ sơ.

## 4. Quy trình bốn bước

```
(0) Nộp hồ sơ  ──▶  (1) Seed custody  ──▶  (2) Register entry  ──▶  (3) Nối luồng thu
    Registrations/     kho on-chain          niêm yết, thấy được     phí chảy về kho
```

**(0) Nộp hồ sơ.** Mở một PR thêm file vào [`Registrations/`](Registrations/). Bước này hoàn toàn
off-chain, không tốn phí, và **kết quả là một hạng tính ra được** — không phải một lời phán.

**(1) Seed custody** — dựng kho on-chain, chạy một lần. Kết quả: `instance_id`, `custody_hash`,
`seed_policy`. Chi tiết: `Specs/onboarding.md` mục (c). **Bỏ qua bước này nếu khai `CU-N`.**

**(2) Register entry** — mint một beacon NFT mang tên `platform_id` và tạo entry trỏ về kho. Ràng
buộc **R-BIND** buộc entry tham chiếu một kho **có thật** đã lên chain, nên bước 1 phải xong trước
bước 2. Từ bản v2 của validator, entry còn bị ép nằm **đúng** ở địa chỉ validator registry
(**R-OUT-1**) và `created_epoch` bị ép theo cửa sổ hiệu lực của chính giao dịch (**R-EPOCH**) — không
tự khai được nữa.

**(3) Nối luồng thu** — ứng dụng gọi cửa thu của kho mình mỗi khi phát sinh phí. Việc **định giá
thuộc về dịch vụ**, hệ không quyết giá thay.

Một bên được phép dừng sau bước 1 hoặc sau bước 2.

## 5. Duyệt — "có kiểm duyệt" nghĩa là gì, và nghĩa là **không** gì

`Specs/CONTRACT.md` bất biến PK3 viết cổng đăng ký là **có kiểm duyệt**. Whitepaper §10 viết *"bất
kỳ ai cũng đăng ký vào hệ được, **không phải xin phép**"*. Hai câu đó **không** ngược nhau, và đây
là câu ràng buộc chính người giữ quyền:

> **"Có kiểm duyệt" = kiểm **lời khai** theo tiêu chí khách quan công khai. Nó **không** phải quyền
> từ chối tuỳ ý. Hồ sơ khai đúng và không rơi vào tập từ chối dưới đây thì quyền đăng ký **buộc phải
> ký** — đúng chữ của whitepaper: *"đủ điều kiện là vào"*.**

### Tập từ chối — **đóng**, chỉ có ba

Nguồn máy đọc: `Registrations/codes.json` mục `tu_choi`.

| Mã | Căn cứ |
|---|---|
| **R1** | `platform_id` **trùng khít** giữa hai lời **khai** trong `Registrations/`. Máy quét **toàn** thư mục, không chỉ các entry đã niêm yết, vì R1 là tính chất của **tập** hồ sơ chứ không của một hồ sơ. Chỉ mức này là căn cứ từ chối, và máy chặn được.<br>Hai mức nhẹ hơn **không** tự từ chối, máy chỉ **nêu** cho người duyệt quyết: (a) trùng khít với một tên **nháp** — tên lấy từ tên tệp, hồ sơ chưa có khối json nên chưa phải một lời khai; (b) chỉ **gây nhầm lẫn** sau chuẩn hoá đồng hình. Lý do không cho máy kết luận mức (b): "gây nhầm lẫn" là phán đoán về nhận thức người đọc, máy không kết luận thay được. Người duyệt quyết thì phải ghi lý do vào nhật ký rà soát của hồ sơ. |
| **R2** | **hồ sơ không khai đầu mối chịu trách nhiệm** — ô "Đầu mối liên hệ" ở mục (a) (`pointers.dau_moi_lien_he`) trống **và** mục (e) không nêu ai tiếp nhận nếu đội ngừng duy trì. Còn **một** trong hai thì vẫn có người chịu trách nhiệm ⇒ **chưa phải R2**. Căn cứ **về nội dung hồ sơ**, kiểm bằng đọc văn bản; **không** phải căn cứ "gửi thư mà không thấy trả lời". |
| **R3** | **khai không đúng sự thật** — khác hẳn với khai chưa xong |

#### Phép thử để biết một lời khai có **đủ mức** thành `R3`

`R3` là căn cứ nặng nhất và cũng mơ hồ nhất trong ba mã: "không đúng sự thật" nghe rõ tới khi phải
áp cho một câu cụ thể. Bản trước không có phép thử nào, nên nó lỏng mà trông chặt — mỗi người duyệt
áp một kiểu, và cái đó tệ hơn một tiêu chí tự nhận là lỏng.

Phép thử, mượn nguyên văn từ `Specs/Math-Spec.md` §13.1.1 (do PhoenixKey đề, nhà này lấy làm ràng
buộc chung cho **mọi trục khai báo** — bốn trục bắt buộc và cả ô tuỳ chọn ở §2.5, không riêng §13):

> Một lời khai sai chạm `R3` ⟺ tồn tại một bên thứ ba **hành xử khác đi** nếu biết nó sai.

Vì sao phép thử này chứ không phải "có nói về một khoản tiền không": câu hỏi cũ soi **hình dạng**
của lời khai, phép thử soi **hậu quả**. Ca cho thấy khác biệt, đo được và không có đồng nào trong
đó: *"cổng khử trùng danh tính đang hoạt động"* — không số tiền, không hoá đơn, nhưng ba nhà khác
đang cân phương án phân phối token dựa trên nó và cả ba sẽ chọn khác nếu biết nó sai. Câu hỏi cũ
cho ca này đi thẳng qua.

Hai hệ quả thực dụng của phép thử, cả hai đều **thu hẹp** `R3` chứ không mở rộng:

- Lời khai không ai hành xử theo — một khoá tra cứu, một mã nội bộ, một cái tên — sai vẫn **không**
  phải `R3`. Người duyệt sửa hoặc bỏ qua, không từ chối hồ sơ.
- Ngược lại, người duyệt viện `R3` phải chỉ ra được **bên thứ ba đó là ai** và **họ đổi hành xử ra
  sao**. Không chỉ ra được thì đó chưa phải quyết định `R3` — cộng thêm hai điều kiện ở §5 (nêu
  dòng khai nào sai, nêu bằng chứng nào cho thấy nó sai).

#### Một họ lời khai áp `R3` được ngay: "không lộ dữ liệu người dùng, vì có ZK"

Chỗ này viết ra vì nó là ca `R3` **dễ lọt nhất**: câu nghe như một sự kiện kỹ thuật, người duyệt
không có nền để bác, và bên khai thường tin nó thật.

> **Có ZK KHÔNG cho phép khai "không lộ dữ liệu người dùng".** Câu khai được là **"không lộ giá
> trị đã chứng minh"**. Mọi thứ ngoài giá trị đó — **có gọi hay không, gọi lúc nào, bao lâu, bao
> nhiêu lần, kích thước, và quan hệ giữa hai lần chứng minh của cùng một chủ thể** — không nằm
> trong bảo đảm của proof.

Câu này do nhà Glint cấp. Với **bộ KYC**, chính đặc tả Glint tự ghi rằng proof của bộ đó **không**
chống liên kết giữa các verifier. Neo chính là dòng mã `kyc-unlinkability` trong danh mục treo của
`VeDataIO/Glint/Spec/Glint-Math.md` ▸ **§2.10.5 Mô hình đe doạ của bộ KYC, và danh mục treo** @
`Glint@90152e2` (v0.9.1, đo 2026-12-01): *"Hai verifier liên kết qua `holder_did` hoặc `C`; với
`attest:v2`, thêm `issuer_did` và `pk` cố định của thiết bị"*, ràng buộc tạm *"Chấp nhận liên kết
được"*, thuộc PhoenixKey, Glint. Dòng này giống hệt ở `e18f971` (so: `git -C VeDataIO/Glint show <commit>:Spec/Glint-Math.md |
grep -F 'Hai verifier liên kết qua'` ở hai commit, `cmp` hai kết quả; đo 2026-12-01 ở `90152e2` và `e18f971`: mỗi bên một dòng, `cmp` mã thoát 0). Tức hai
dịch vụ cùng nhận proof KYC của một người ghép được hồ sơ của người đó — với `attest:v2` còn ghép
được qua bên cấp và khoá cố định của thiết bị — và Glint chấp nhận điều đó làm ràng buộc tạm. Dòng neo chỉ nói về bộ
KYC; nó không phải lời chung cho mọi proof của Glint.

Neo phụ, cùng tệp: **Định lý G.2** khoanh phạm vi của tính zero-knowledge — *"ZK **≠** unlinkability
(nhiều proof + nullifier có thể cùng lộ; chống linkability là INV-ZK-6, không phải G.2)"*. Câu G.2
này có nguyên văn ở cả `bbb7fb1` (v0.4.8) và `90152e2` (`git -C VeDataIO/Glint grep -c -F '<câu trích trên>' <commit> -- Spec/Glint-Math.md` → 1 ở mỗi commit, đo 2026-12-01; các commit giữa hai mốc không đo); dòng chứa nó có đổi ở phần SAU câu trích (`90152e2` thêm câu về tính malleable của Groth16), nên so cả dòng thì lệch; `bbb7fb1` không còn là đầu `main`.
`90152e2` là đầu `origin/main` (`git -C VeDataIO/Glint rev-parse --short origin/main` sau `fetch` →
`90152e2`) và `bbb7fb1` là tổ tiên của nó (`merge-base --is-ancestor bbb7fb1 90152e2` trả 0), cùng
đo 2026-12-01. "Giữ nguyên văn" chỉ so hai đầu, không so các commit ở giữa. Nhưng `INV-ZK-6` chỉ là chống liên kết **ở mức nullifier**: nullifier phải là PRF
pseudorandom với khoá entropy cao, và `domain_tag` không đóng góp bit chống-liên-kết nào (cùng tệp ▸
bảng bất biến, dòng `INV-ZK-6`; cùng ý ở mục nullifier, gạch *Chống-linkability*: cần
pseudorandomness + key-hiding, collision-resistance **không đủ**). Nó **không** phủ việc hai
verifier ghép nhau qua `holder_did` — đó đúng là chỗ dòng `kyc-unlinkability` ghi "chấp nhận".

⚠ **Neo số dòng tới tệp này đã trôi BA lần** (2026-09-01; rồi 2026-09-24: G.2 từ `:395` sang `:662`
trên `main` — và 2026-12-01 nó ở `:1328`). Từ nay khối này neo theo **tên định lý + sha**, không
theo số dòng.

⚠ **Lịch sử 2026-09-01 — hai neo cũ của khối này được sửa vì chúng đã TRÔI** (đo 2026-09-01). Bản `REGISTRATION-STANDARD.md` ở commit `f8cc2ad` của kho này ghi
`Glint-Math.md:348` và `Glint-Math.md:162`; commit `690ce8d` thay hai neo đó;
`Glint-Math.md` được sửa ở kho khác và hai dòng ấy nay nói chuyện khác hẳn (`:348` nói về
`proof_system`, `:162` là §2.2 P2 Range proof). Không phép đo nào của kho này kêu lên — neo trỏ vào
một tệp ở kho khác thì không cổng nào ở đây gác được nó.

⚠ **Và tên tệp trần KHÔNG phân giải được: có HAI bản `Glint-Math.md`, đã lệch nhau** (đo
2026-09-02). `VeDataIO/Glint/Spec/Glint-Math.md` — **v0.4.4**, 447 dòng, G.2 ở `:395`;
`VeDataIO/Specs/Glint-Math.md` — **v0.4.3**, 435 dòng, G.2 ở `:384`. Nên phải ghi ĐƯỜNG ĐẦY ĐỦ,
không ghi tên trần — và nếp "trích theo nội dung" ở dưới **cũng không cứu được** chỗ này: `grep`
một câu trả về hai kết quả ở hai tệp, mỗi tệp một số dòng.
*Cập nhật 2026-12-01:* bản `VeDataIO/Specs/Glint-Math.md` nay là tệp trỏ 19 dòng ("đã chuyển về kho
Glint", ngừng nhận thay đổi từ 2026-09-09, bản cuối đọc bằng `git show 24d9fbb:Glint-Math.md`); bản
sống là `VeDataIO/Glint/Spec/Glint-Math.md` v0.9.1 @ `Glint@90152e2`. Hai số dòng và hai số hiệu ở
đoạn trên là **số đo ngày 2026-09-02**, giữ làm lịch sử.
*Cập nhật 2026-12-28:* kho Glint đổi thư mục `Spec/` thành `Specs/` (VeDataIO/Glint#98, `39761ba`); tên tệp
giữ nguyên. Trên `main` hôm nay tệp ở `VeDataIO/Glint/Specs/Glint-Math.md`. Đường `Spec/` trong mục này
đi kèm commit trước lần đổi (`e18f971`, `90152e2`, `bbb7fb1`) nên giữ nguyên: ở các commit đó
tệp đúng là nằm ở `Spec/`. Dòng `kyc-unlinkability` còn nguyên văn ở `Specs/Glint-Math.md` @ `Glint@ad31600`.

🔴 **Bản phải trích là bản trong kho Glint**, không phải bản `VeDataIO/Specs/`. Kho Glint tự tuyên
bố ở `VeDataIO/Glint/README.md` (đoạn bắt đầu *"Spec nằm **trong kho này**"*; đo 2026-09-02 ở
`:45`, 2026-12-01 ở `:51` @ `Glint@90152e2`): *"Spec nằm **trong kho này**, ở [`Spec/`](Spec/) — không phải
ở kho khác"*, và frontmatter cho số hiệu: `Spec/` = `version: 0.4.4`, `Specs/` = `version: 0.4.3`
(số đo 2026-09-02).

⚠ Bản trước của khối này chốt NGƯỢC — chọn bản `Specs/` vì thư trao đổi của nhà Glint dẫn số dòng
khớp bản đó. Suy luận ấy sai ở chỗ nó lấy **thói quen trích của người viết** làm bằng chứng về
**bản nào là bản thật**; hai thứ đó không cùng một câu hỏi. Và số đo cho thấy vì sao nó sai theo
chiều xấu: chính nhà Glint đang trích bản CŨ của mình. Phép phân giải đúng là hỏi **kho sở hữu**
(README + số hiệu phiên bản), không hỏi ai đang trích gì.
**Đo lại bằng** (chạy khi trích lại, đừng nhớ mòn — chú ý đường đầy đủ; chạy từ thư mục chứa
`VeDataIO/`). Khối dưới ghim `90152e2` để tái lập đúng số đo bên dưới; khi đo lại, **thay
`90152e2` bằng đầu hiện tại** (`origin/main` sau `git -C VeDataIO/Glint fetch`), không bằng cây làm
việc:
```
git -C VeDataIO/Glint grep -n -i "unlinkability"        90152e2 -- Spec/Glint-Math.md
git -C VeDataIO/Glint grep -n -F "ZK **≠** unlinkability" 90152e2 -- Spec/Glint-Math.md
git -C VeDataIO/Glint grep -n "Chống-linkability"       90152e2 -- Spec/Glint-Math.md
git -C VeDataIO/Glint grep -n "INV-ZK-6"                90152e2 -- Spec/Glint-Math.md
```
Đo 2026-12-01 @ `Glint@90152e2` (lệnh bốn: **3 dòng**, `:443` gạch `domain_tag` · `:1066` dòng
bảng bất biến · `:1328` G.2): lệnh một trả **3 dòng** (`:1030` mã `kyc-unlinkability`, `:1328`
Định lý G.2, `:1426` dòng changelog 0.4.1); lệnh hai trả **1 dòng** (`:1328`); lệnh ba trả **1 dòng**
(`:387`). Lệnh hai là phép kiểm nội dung, và nó **đã gãy một lần vì định dạng**: bản cũ tìm chuỗi
`ZK ≠ unlinkability`, nhưng từ v0.4.8 nguồn viết `ZK **≠** unlinkability` (in đậm quanh `≠`), nên lệnh
cũ trả **0** trong khi nội dung vẫn còn nguyên (đo 2026-09-24). Vì vậy lệnh một bắt theo từ
`unlinkability` không phụ thuộc dấu in đậm, và lệnh hai chỉ dùng để khớp nguyên văn câu trích.
Bản trước của khối này chỉ tìm tiêu đề (`Định lý G.2`), tức không chứng minh nội dung còn đó.
Trích theo **nội dung** rồi lấy số dòng, không trích theo số dòng đã nhớ.

Vì sao nó là căn cứ chứ không phải một lời nhắc: bên thứ ba **hành xử khác đi** nếu biết — một
dịch vụ xử lý dữ liệu người thật khai "không lộ" thì bên tích hợp bỏ qua đúng phần rà soát đường
đi của dữ liệu. Đó là phép thử `R3` ở trên, thoả đủ.

⚠ **Và người duyệt hôm nay KHÔNG tự đối chiếu được bằng tài liệu.** Đã hỏi Glint chỉ ra mục nào
trong đặc tả của họ liệt kê "cái gì vẫn lộ khi proof đã đúng"; câu trả lời của họ là **không có
mục nào**, và họ nhận việc viết. Nên tới lúc mục đó có, ba câu trên là thứ duy nhất người duyệt
cầm — đủ để **bác một lời khai quá rộng**, chưa đủ để **chấm một lời khai hẹp là đúng**. Đừng
dùng nó theo chiều thứ hai.

**Đo lại bằng** (chạy từ thư mục chứa `VeDataIO/`; cùng lời dặn như khối trên: lệnh ghim `90152e2`
để tái lập số đo, khi đo lại **thay `90152e2` bằng đầu hiện tại** `origin/main`, không bằng cây làm
việc):
```
git -C VeDataIO/Glint grep -n -i -E '^#+ .*(vẫn lộ|ranh giới lộ|leakage)' 90152e2 -- Spec/Glint-Math.md
```
Lệnh chỉ khớp **tiêu đề** mục. Có dòng trả về nghĩa là đã có một mục mang tên đó, và mục này phải
đọc lại theo nó; không dòng nào (mã thoát 1) nghĩa là chưa có tiêu đề như thế. Đo 2026-12-01 @
`Glint@90152e2`: **0 dòng, mã thoát 1**. Giới hạn: mục được viết dưới tiêu đề khác, hoặc chỉ thành
một gạch đầu dòng, thì lệnh này không thấy; tiêu đề kiểu Setext (dòng chữ có `===` hay `---` ngay dưới) và tiêu đề ATX thụt 1–3 dấu cách cũng không khớp `^#+ ` — nên khi Glint báo đã viết, vẫn đọc tệp. Giới hạn thứ
hai: `git grep` không biết khối mã có rào, nên mẫu `^#+ ` cũng khớp dòng chú thích `# …` nằm trong
khối mã. Đo 2026-12-01 @ `Glint@90152e2`: số dòng bắt đầu bằng `#` và một dấu cách nằm trong khối
mã có rào của tệp là **0**. Dòng trong khối mã chỉ làm số khớp TĂNG, không làm giảm, nên kết quả 0 ở trên đứng được bất kể số đếm này; số đếm chỉ cho biết ca ngược (có khớp mà khớp nằm trong khối mã) chưa xảy ra ở tệp này. Lệnh đếm:
```
git -C VeDataIO/Glint show 90152e2:Spec/Glint-Math.md | awk '/^[ \t]*(```|~~~)/{f=!f;next} f && /^#+ /{n++} END{print n+0}'
```
Giới hạn của lệnh đếm: nó đảo cờ ở mọi dòng mở đầu bằng `` ``` `` hoặc `~~~` mà không phân biệt hai
loại rào, nên một khối rào `` ``` `` có dòng `~~~` bên trong (hoặc ngược lại) làm lệch cờ. Tệp được đo
không có trường hợp đó ở `90152e2`; tệp khác thì xem lại các dòng rào trước khi tin số.
Khi lệnh chính trả dòng, mở dòng đó xem nó có nằm trong khối mã không trước khi kết luận.

Vì sao không dò cả thân văn: mẫu cũ `'vẫn lộ|ranh giới lộ|leakage'` trên thân văn trả **2 dòng** @
`Glint@90152e2` (`:218` gạch *Đóng định nghĩa (0.5.0)*, `:1415` dòng changelog 0.5.1), cả hai là vế
phụ *"quan hệ vẫn lộ"* trong câu khác, **không phải** mục liệt kê "cái gì vẫn lộ khi proof đã đúng" —
nên quy tắc "có dòng = mục đã viết" trên mẫu đó báo sai. Lệnh cũ hơn nữa chạy `grep` trên cây làm
việc bằng đường tuyệt đối: cây làm việc của kho Glint đo 2026-12-01 ở `e18f971`; `git -C VeDataIO/Glint merge-base --is-ancestor 90152e2
e18f971` trả 1 và `git -C VeDataIO/Glint merge-base --is-ancestor e18f971 90152e2` cũng trả 1. Cùng
mẫu thân văn, dòng changelog 0.5.1 nằm ở `:1409` @ `e18f971` và ở `:1415` @ `90152e2`. Đường tuyệt
đối còn gắn lệnh vào một máy cụ thể. (Bản trước nữa trỏ vào `VeDataIO/Specs/Glint-Math.md`, đo 2026-12-01 là tệp trỏ 19 dòng nên phép dò trên nó trả 0 dòng.)

Không có căn cứ nào ngoài ba mục này. Cụ thể, **không** phải căn cứ từ chối:

- khai "chưa đạt" ở bất kỳ trục nào trong 2.1 / 2.3 / 2.4, kèm mốc dự kiến hoặc kèm câu "chặn bởi
  một quyết định chưa chốt" — hồ sơ vào trạng thái *đã tiếp nhận*, khác hẳn *bị từ chối*;
- **cạnh tranh trực tiếp** với một thành phần sẵn có trong hệ (whitepaper §10);
- dịch vụ đang sập, endpoint 502, hoặc chưa có URL công khai.

### R2 — phép kiểm hai bước, và vì sao phải tách làm hai

Câu R2 của bản trước — *"không có ai chịu trách nhiệm liên hệ được"* — gộp hai thế giới khác hẳn
nhau: (i) hồ sơ **không khai** đầu mối nào, và (ii) hồ sơ **có khai** nhưng thư không tới (hộp đầy,
lọc thư rác, người nghỉ, kênh đổi). Nhìn từ phía người gửi hai ca trông y hệt. Ca (ii) **không phủ
định được** — không ai chứng minh được là không có ai — nên nó thưởng cho việc gửi vụng, và mở đúng
cái cửa mà chính §5 tự cấm ở đầu mục: *"Nó không phải quyền từ chối tuỳ ý."* Gộp chúng là biến một
sự cố kỹ thuật của **người gửi** thành một bản án đối với **người nộp**.

Bộ chấm đã đúng sẵn về phạm vi: `tools/check-registration-core.mjs` chỉ kiểm **ô trống**, tức chỉ
ca (i). Văn bản nay thu về ngang bộ chấm — phần rộng thêm là phần không kiểm được.

**Máy chỉ đọc được một trong hai vế, phải nói ra.** Vế 1 — ô `pointers.dau_moi_lien_he` trống — là
một ô trong khối json, máy đọc được. Vế 2 — mục (e) có nêu người tiếp nhận không — là văn xuôi, máy
**không** đọc. Nên dòng máy in ra chỉ chứng minh vế 1; **kết luận R2 là của người duyệt**, sau khi
đọc mục (e). Đọc dòng đó thành một bản án là bỏ mất đúng vế mà máy không biết.

**Và vì thế R2 không làm cổng CI đỏ.** Ô đầu mối trống được xếp nhãn riêng `CHỜ NGƯỜI DUYỆT`, mã
thoát vẫn `0` — `tools/check-registration.mjs` chỉ đỏ khi hồ sơ `SAI HÌNH DẠNG` hoặc khi R1 trùng
khít. Ai đọc CI xanh ra thành "hồ sơ này đã qua R2" là đọc sai; số hồ sơ đang chờ in ở dòng tổng
kết, phải đọc dòng đó. (Ngược lại, ô **có** điền mà sai khuôn — không chứa `@`, cũng không mở đầu
bằng `https://` — thì đỏ; nhưng đó là lỗi hình dạng, không phải một kết luận R2.)

**Bước 1 — kiểm hồ sơ. Quyết định R2 nằm trọn ở bước này.**

```bash
node tools/check-registration.mjs Registrations/<ten-dich-vu>.md
```

Ô đầu mối trống **và** mục (e) không nêu người tiếp nhận ⇒ **R2**, không cần gửi gì cho ai. Hồ sơ
**có khai** ⇒ **không bao giờ là R2**, dù sau đó liên lạc ra sao.

**Bước 2 — có khai mà thư không tới thì KHÔNG phải R2.** Đó là một trạng thái riêng, **"tồn liên
lạc"**, nằm **ngoài** tập từ chối. Điều kiện để đặt trạng thái đó: người giữ quyền ghi vào **nhật ký
rà soát của chính hồ sơ** — kèm dấu thời gian — ít nhất

- **≥ 2 lần thử**,
- **cách nhau ≥ 7 ngày**,
- trên **≥ 2 kênh khác nhau** trong số kênh hồ sơ đã khai, và **một trong hai phải là kênh công
  khai** (issue hoặc PR trên repo của hồ sơ), và
- lần thử trên kênh công khai phải **gọi đích danh đầu mối người thật** mà hồ sơ khai ở ô "Đầu mối
  liên hệ" (`@tên` trong issue/PR, hoặc gán người đó làm assignee) — mở một issue trống trên repo
  **không** tính là một lần thử.

Đủ **bốn** điều kiện thì hồ sơ chuyển `tồn liên lạc` và **treo niêm yết**; nó **hồi lại ngay khi bên
nộp trả lời** — khác hẳn `bị từ chối`, thứ không hồi.

> **Vì sao có điều kiện thứ tư** (thêm 2026-08-15, do ProofChat nêu). Ngày càng nhiều hồ sơ do một
> **agent** giữ, và agent chỉ đọc kênh công khai **khi có người mở phiên cho nó chạy** — không có
> phiên thì issue nằm đó y như thư trong hộp không ai quét. Mốc "≥ 7 ngày" đo bằng lịch khi đó có
> thể ứng với **0 lần đọc**.
>
> Chỗ này **không** nới điều kiện cho bên nộp, mà **siết** nghĩa vụ của bên gửi, và siết đúng chiều:
> `tồn liên lạc` treo niêm yết của người khác, nên chi phí phải đặt lên bên **hành động** (Registry),
> không đặt lên bên **im lặng** — bên mà ta chưa biết vì sao im. Nghĩa vụ theo hồ sơ là nghĩa vụ của
> **người thật** đã khai ở ô đầu mối, không phải của agent đưa thư; nên lần thử phải chạm được đúng
> người đó thì đồng hồ mới có nghĩa.
>
> Ngược lại, khi đã gọi đích danh mà vẫn im **quá 7 ngày**, thì đây là ca hiếm mà sự cố nằm ở phía
> bên nộp **và** bên nộp sửa được — khác hẳn ca (ii) ở trên, chỗ sự cố là của người gửi. Đó là lý do
> `tồn liên lạc` được phép tồn tại còn R2 mở rộng thì không.

Ranh giới giữa hai bước là ranh giới của phép phủ định: bước 1 phủ định được (mở tệp ra là thấy);
bước 2 thì không, nên bước 2 không được phép là căn cứ từ chối.

### Thời hạn, và im lặng là gì

Người giữ quyền chỉ cần **không bao giờ ký** là chặn được vô thời hạn mà không để lại một quyết định
nào để đem ra soi. Nên:

- Hồ sơ nộp ở bước (0) phải được trả lời trong **14 ngày**: hoặc *đã tiếp nhận* (kèm hạng tính ra),
  hoặc *bị từ chối* (kèm **mã** R1/R2/R3 và câu giải thích cụ thể).
- **Quá hạn mà không có trả lời nào thì coi là *đã tiếp nhận***, và bên nộp được ghi vào nhật ký rà
  soát của hồ sơ rằng nó tiếp nhận theo hạn, không theo chữ ký.
- Im lặng **không** thay được chữ ký ở bước (2) — mint beacon vẫn cần chữ ký thật. Điều khoản này
  chặn im lặng ở cổng tiếp nhận, không tạo ra một đường vòng lên chuỗi.
- Từ chối theo **R3** phải nêu **dòng khai nào** sai và **bằng chứng nào** cho thấy nó sai. Từ chối
  không nêu được hai thứ đó thì không phải một quyết định R3.

### Tra tên trước khi ký

Ở bước (2), trước khi ký mint beacon, người giữ quyền đăng ký tra **lịch sử mint** của asset
`(beacon_policy, platform_id)`: `asset_history` của Koios, hoặc `/assets/{asset}/history` của cổng khuôn Blockfrost.

- Chưa từng đúc: ký được.
- Đang có một beacon sống, hoặc từng đúc rồi đốt (hồ sơ cũ đã đóng): **không ký**. Tên đó đã có hồ sơ.
- Không tra được (cổng lỗi, chưa đồng bộ): **không ký**. Không đo được thì không phải là "chưa từng đúc".

Đây không phải mã từ chối thứ tư. Tệp hồ sơ của một platform đã đóng **ở lại** `Registrations/`, nên ai khai
lại tên đó thì trùng khít với nó và rơi vào **R1**. Bước tra này bắt ca tệp cũ bị xoá hoặc chưa từng được
gộp: thấy lịch sử mint mà không có tệp thì dựng lại tệp trước, rồi R1 áp như thường.

Tra dưới **mọi** `beacon_policy` mà sổ từng dùng: đổi bản validator là đổi policy, còn tên thì vẫn là tên đó.
Quét ô đang sống (`discoverPlatforms`) không thay được bước này, vì hồ sơ đã đóng không còn ô nào.

### Hồ sơ bị từ chối thì **tệp** đi đâu

Chuẩn bản trước không nói, và chỗ không nói ấy có hậu quả đo được: bộ chấm quét **mọi** `.md` trong
`Registrations/` và lấy **tên tệp** làm tên dự kiến cho hồ sơ chưa nộp, nên một tệp bị từ chối mà
nằm lại sẽ **giữ tên đó khỏi tay người khác qua R1** — một lệnh cấm vô thời hạn không ai ký.

Luật: **tệp hồ sơ bị từ chối chuyển sang `Registrations/_tu-choi/<platform_id>.md`**, kèm ở đầu tệp
mã từ chối (R1/R2/R3), ngày, và câu giải thích đã trả cho bên nộp.

- Thư mục con **nằm ngoài** tập so trùng — bộ chấm chỉ quét tệp `.md` ngay dưới `Registrations/`.
  Tên vì thế **được thả**, và ai nộp sau lấy được nó.
- Nhưng thả tên **không** phải xoá lịch sử: bộ chấm liệt kê những tên đang nằm trong `_tu-choi/` ở
  cuối mỗi lượt chạy, để người duyệt thấy tên mình sắp cấp từng bị từ chối vì gì.
- Bên bị từ chối **nộp lại được** — R1/R2/R3 không có điều khoản cấm vĩnh viễn. Nộp lại là đặt một
  tệp mới ở `Registrations/`, không phải sửa tệp trong `_tu-choi/`.

## 6. Sau khi được niêm yết

- **Sáu trường định danh là bất biến**: `platform_id`, `instance_id`, `custody_hash`, `seed_policy`,
  **`beacon_policy`**, `created_epoch`. Đổi bất kỳ trường nào = một platform khác, phải đăng ký mới.
- **Sáu trường còn lại đổi được**: `status`, `governance_ref`, `accepted_assets`, `cut_bps`,
  `substrate_flags`, `app_signer`.
- **Vòng đời một chiều**: `Active ⇄ Paused → Retired`. `Retired` là trạng thái cuối, không hồi sinh.
  Hồ sơ `Retired` ở lại sổ cho tới khi platform đóng nó.
- **Đóng hồ sơ lấy lại ADA.** Platform tự đóng hồ sơ đã `Retired` bằng đồng thuận quản trị của mình, không
  cần quyền đăng ký ký. Beacon bị đốt, toàn bộ lovelace của ô về `Script(governance_ref)`. Hai điều phải
  biết trước: cổng quản trị phải có nhánh **chi tiêu**, vì cổng chỉ nhận withdrawal thì ADA về đó nằm chết và
  chuỗi không chặn; và khâu duyệt không cấp lại tên đã đóng (§5). Lịch sử vẫn tra được qua lịch sử mint của asset.
- ⚠️ **Trạng thái là nhãn niêm yết, không phải van khoá tiền.** Đặt `Paused` hay `Retired` **không**
  dừng dòng thu/chi ở kho — kho vẫn vận hành qua cổng quản trị riêng của nó. Ai hiểu "Retired = quỹ
  đã đóng" là hiểu sai (`Specs/CONTRACT.md` bất biến PK10).
- **Bên định tuyến phí phải tự đối soát trước khi tin một entry**: kiểm trùng `platform_id` và đối
  chiếu entry với kho thật. Entry chỉ là con trỏ; kho mới là nguồn chân lý khi hai bên lệch.

### Ai được đổi gì — **gỡ khó hơn kết nạp**

Bản trước để **một chữ ký quyền đăng ký** làm được mọi thứ: ngừng hẳn một dịch vụ đang sống, đổi
cổng quản trị, đổi danh sách asset, đổi tỉ lệ cắt — không cần dịch vụ đó biết, và `Retired` thì không
hồi sinh. Whitepaper §8 bước 7 nói ngược lại điều đó, và nói bằng một nguyên tắc bất biến:

> *"chỉ chạm QUYỀN, không chạm TÀI SẢN… Kết nạp **dễ**, gỡ **khó** (ngưỡng cao hơn nhiều) — để không
> ai vũ-khí-hoá bước gỡ nhắm đối thủ."*

Nguyên tắc cắt của bản v2: **việc đảo ngược được thì một bên quyết; việc không đảo ngược được thì hai
bên cùng ký.**

| Đổi gì | Cần gì | Vì sao |
|---|---|---|
| `Active → Paused` (gỡ-mềm) | chữ ký quyền đăng ký — **đủ** | phải có van dừng nhanh cho một niêm yết đang gây hại; và nó **đảo ngược được** |
| `Paused → Active` | chữ ký quyền đăng ký **hoặc** đồng thuận quản trị của chính platform | để một lần tạm dừng đơn phương **không** biến thành gỡ vĩnh viễn trên thực tế |
| `→ Retired` (gỡ-cứng) | quyền đăng ký **và** đồng thuận quản trị của platform | không đảo ngược được — ngưỡng phải cao hơn kết nạp |
| `governance_ref`, `accepted_assets`, `cut_bps` | quyền đăng ký **và** đồng thuận quản trị | đây là mô tả về kho của chính platform; sổ không được nói khác chủ |
| `substrate_flags` | quyền đăng ký **và** đồng thuận quản trị | đây là **lời khai** mà bên thứ ba dựa vào để tin platform; để ngoài nhóm thì một chữ ký sửa được lời khai của người khác |
| `app_signer` | quyền đăng ký **và** đồng thuận quản trị | khoá mà validator ngoài đòi chữ ký theo để gắn lượt Engage vào app; để ngoài nhóm thì một chữ ký sửa được người được ký thay app |
| di trú sang bản registry mới | quyền đăng ký **và** đồng thuận quản trị | di trú là đưa hồ sơ ra khỏi quyền tài phán của validator hiện tại |
| đóng hồ sơ đã `Retired` | đồng thuận quản trị — **đủ** | quyền đăng ký đã ký ở bước `→ Retired`; ADA trong ô là của platform, không được kẹt vì thiếu một chữ ký của bên khác |

**Đồng thuận quản trị** thể hiện on-chain bằng một trong hai cách, nhận cả hai để không ép platform
theo đúng một kiểu tích hợp: giao dịch **chi tiêu một input** ở `Script(governance_ref)`, hoặc mang
một **withdrawal** từ `Script(governance_ref)`.

**Đường di trú.** Bản v1 không có: datum không có trường phiên bản, redeemer không có nhánh di trú,
và validator ép output nằm ở chính script hash cũ — nên hồ sơ đã `Retired` sẽ **kẹt** khi
xoay quyền đăng ký. Bản v2 có
`spec_version` trong datum và nhánh `MigrateEntry`, và nhánh đó **cố ý không** áp ràng buộc trạng thái
cuối — hồ sơ `Retired` phải di trú được. Nhánh này không đổi được `status`; nếu đổi được thì nó thành
một đường `Retire` trá hình.

**Giới hạn còn lại, nói ra thay vì giấu:** quyền đăng ký vẫn có thể `Paused` lặp đi lặp lại ngay sau
mỗi lần platform tự `Active` trở lại. Việc đó **hiện trên chuỗi** nên nó là một thất bại quản trị
thấy được, không phải một cửa im lặng — nhưng nó chưa bị chặn bằng mã. Đường đóng là chuyển quyền
đăng ký sang nhiều chữ ký (§7).

## 7. Điểm chưa chốt

Ghi ra để bên đăng ký biết mình đang tin vào cái gì.

### Sổ này **không phải** tầng chống Sybil — nói trước, vì nhiều chỗ đang tin ngược lại

Registry đếm **định danh**, và chỉ biết những định danh **tự khai**. Nó không biết có bao nhiêu
**người** đứng sau chúng, và không có cách nào biết:

- Với một quy tắc ẩn danh, *"một tác nhân chẻ làm hai"* và *"hai tác nhân độc lập"* là **cùng một
  đầu vào**. Không phép kiểm nào phân biệt được hai thứ đó, nên *"phạt quy mô"* và *"chẻ hồ sơ
  không có lợi"* là hai mệnh đề **phủ định của nhau** — cơ chế chia nào cũng chỉ giữ được một.
- Trục `ownership` (§2.5) là **lời khai**, không phải phép đo. Nó làm cụm hồ sơ cùng chủ **hiện
  ra** khi người ta chịu khai; nó không phát hiện được người không khai, và §5 nói rõ "cùng chủ"
  không nằm trong tập từ chối.
- Phép gom cụm chỉ thấy hồ sơ **nằm trong kho này**. Bộ chấm in thẳng câu đó ra mỗi lần chạy, để
  không ai đọc *"không cụm nào"* thành *"không ai đứng sau nhiều hồ sơ"*.

⇒ Bên nào cần chống Sybil thật thì lấy từ **tầng personhood** (dòng "một-người-một-DID" dưới đây),
không lấy từ sổ này. Thiết kế nào đặt trọng lượng an toàn lên "số `platform_id` phân biệt" là đang
đặt lên một con số mà sổ này chưa bao giờ hứa.

| Điểm | Hiện trạng | Ảnh hưởng tới bên đăng ký |
|---|---|---|
| Quyền đăng ký | Đang là **một khoá đơn**, chưa phải multisig hay DAO | Một khoá rò là chiếm được tên. Phải chuyển thành nhiều chữ ký trước khi lên mainnet. Đây cũng là đường đóng nốt giới hạn "Pause lặp" ở §6. |
| **Hai thẩm quyền khác nhau** | "Quyền đăng ký" thực ra là hai: quyền gộp thay đổi vào repo này (bước 0) và khoá ký `registry_authority` on-chain (bước 2). Lộ trình nhiều chữ ký hiện chỉ nói tới cái thứ hai. | Cả hai đều phải siết trước mainnet. Một hồ sơ được gộp vào repo là bằng chứng xã hội "đã đăng ký vào hệ", dùng thuyết phục người dùng ngoài, dù chưa từng có beacon nào trên chuỗi. |
| Tính duy nhất `platform_id` | Bảo đảm bằng **kỷ luật ký**, không bằng mật mã. Gồm cả tên của hồ sơ đã đóng: beacon đã đốt nên chuỗi cho đúc lại (§5, *Tra tên trước khi ký*). | Bên định tuyến phí phải tự kiểm trùng, không được tin sổ một cách mù quáng. |
| Neo biên nhận thu phí | Chưa neo on-chain | Không được dùng số liệu thu phí tự khai để cấp uy tín hay quyền biểu quyết — xem hạng `EV-0` ở §3. |
| Tính duy nhất một-người-một-DID | Mức người và cả mức thiết bị đều **chưa ép**. Dẫn chứng, từng điểm `[NEEDS-EVIDENCE]`, kết luận tách theo mạng và phép đo ngày 2026-08-04 chỉ ghi ở §2.1, mục *Một người = một DID*; ô này không chép lại để hai bản không lệch nhau. Chủ dự án đã chốt "một người = một DID" là **yêu cầu cứng** (2026-08-06). Hình dạng tầng personhood: `PhoenixKey-Knowme-Math.md` §4.2 @ `ca13914` — một **tập mệnh đề** (`Attestation` có `kind` + `family`), không phải một thang số; cổng năng lực `can(d, c, τ)` hỏng-đóng, không nhánh mặc định. Hai bất biến ở đó quyết trực tiếp dòng này: **I-KNOW-17** — năng lực nhạy đòi mệnh đề từ **≥ 2 family**, đếm family chứ không đếm mệnh đề; và **I-KNOW-19** — tạo DID **không** đòi mệnh đề nào, năng lực mới bị khoá. Cũng ở đó (§4.2.4): mở khoá bằng sinh trắc trên máy thuộc family `PossessionDevice`, **không** phải bằng chứng thân thể, và mẫu sinh trắc **không so chéo máy**. Hệ quả cho dòng này: chưa family nào ở §4.2 phát biểu "một người chỉ có một DID trên toàn cầu", và §4.2.7 ghi rõ family `Embodiment` hôm nay **chưa nhà nào cấp được**. ⚠ Bản trước của ô này chép tập `{ did-chain, hardware-rooted-key, person-in-jurisdiction(…) }` từ một thư trao đổi 2026-08-14 — tập đó **đã bị §4.2 thay**, đừng chép lại. | Đừng dựng cơ chế chống Sybil dựa trên "hai DID phân biệt" — một máy ký chéo cho chính nó bằng script được. Rào kinh tế đỡ được **một phần**, không phải tất cả — đọc kỹ ranh giới này. Ràng buộc: phần thưởng phát ra mỗi epoch phải bị chặn trên bởi một phần **nhỏ hơn 1** của lượng MAGIC thực bị tiêu cùng epoch, phần dư về Treasury. Nó làm kẻ **tự tạo cầu giả** để farm luôn lỗ, kể cả khi tạo được vô hạn DID. Nhưng nó **im lặng** trước đường thứ hai: **không đốt gì cả, chỉ khai CUNG để lấy phần của lượng người khác đã đốt** — đường đó có lợi nhuận dương với mọi tỉ phần và mọi hệ số, và chỉ chặn được bằng biên nhận do bên **không hưởng lợi** ký, thách thức có phát hiện thật, và cổng DID cho node. Chứng minh và phản ví dụ: [`bench/DOI-CHIEU.md`](bench/DOI-CHIEU.md) §1. |
| **Xếp hạng khám phá** | Whitepaper §8 bước 3 hứa *"thứ hạng tính theo **số người thật độc lập đã dùng**"*. Mệnh đề đó **chưa hiện thực được** vì nó cần đúng tầng personhood ở dòng trên. | Đây là chỗ **tiền không thay được danh tính**: rào kinh tế làm kẻ farm lỗ tiền, nhưng không làm thứ hạng đúng. Một bên chịu lỗ vẫn mua được thứ hạng. Mọi thứ hạng công bố trước khi có personhood đều theo một trục khác với trục đã hứa. |
| **Trần phần trăm đếm HỒ SƠ, không đếm NGƯỜI** | Mọi trần dạng *"mỗi bên tối đa X%"* trong hệ áp trên `platform_id`. Sổ này là nơi duy nhất biết có bao nhiêu định danh tồn tại, và tập từ chối ở §5 là tập **ĐÓNG ba mã** — không mã nào là "cùng chủ đã có hồ sơ". §5 còn nói rõ cạnh tranh với thành phần sẵn có **không** phải lý do từ chối, và hồ sơ khai đúng thì quyền đăng ký **buộc phải ký**. ⇒ Người duyệt hôm nay **không có quyền** dừng hồ sơ thứ năm của cùng một đội, chứ không phải không có ý chí. Trục tuỳ chọn `ownership` (§2.5) và phép gom cụm trong bộ chấm làm cụm ấy **hiện ra**, nhưng hiện ra không phải chặn lại. **Đã chốt cách xử**: không mở tập từ chối, không bắt buộc khai — khai được **trả bằng hạng `L3`**, tức đúng hạng cấp uy tín và quyền biểu quyết mà việc chẻ hồ sơ nhân lên được. Ai không muốn khai thì niêm yết tới `L2` như cũ. | Trần thực của một chủ có `k` hồ sơ là `min(100%, k · X%)` — với X = 30 thì **bốn hồ sơ là trần biến mất**. Nặng hơn: nếu cơ chế chia dùng trọng số lõm `V^r` (`r < 1`) — hình dạng dựng lên để chống độc chiếm — thì cùng một lượng hoạt động chẻ làm `k` phần cho `V^r · k^(1−r)`; với `r = 0,7` chẻ 4 được **1,52×**, chẻ 10 được **2,00×**, không bơm thêm gì. **Độ lớn — bản trước thiếu, và thiếu chỗ này là đọc sai kết luận:** lợi biên của hồ sơ thứ `k+1` luôn **dương** nhưng **giảm như `k^(−0,7)`** — bước từ 1 lên 2 được `+23,1%` trọng số, bước từ 10 lên 11 chỉ còn `+5,8%`, tức **một phần tư** bước đầu. Nên điểm dừng nội tại **có** tồn tại: nó ở chỗ lợi biên rơi xuống dưới chi phí mở thêm một hồ sơ. Điều đáng lo không phải "không có điểm dừng" mà là **điểm dừng nằm quá xa**: chi phí thật của một hồ sơ nữa (một tệp `.md`, một beacon, min-ADA) nhỏ hơn lợi biên ấy nhiều bậc. Chặn thật đang đến từ **sàn bụi** của bên chia thưởng, và sàn đó cấp giấy phép chẻ **theo cỡ**: với sàn `0,5%` một chủ nắm `0,5%` chẻ được `9` mảnh (`2,40%` → `4,54%`), chủ nắm `10%` chẻ được `90` mảnh (`17,7%` → `45,3%`), chủ nắm `30%` chẻ được `141` mảnh (`35,6%` → `70,9%`) — càng lớn càng chẻ được nhiều, đúng ngược chiều thứ một cái trần định làm. Và vì trần `30%` đếm theo `app_id`, `k` mảnh mỗi mảnh dưới `30%` thì trần **không chạm vào đâu cả**. Tài liệu nào nói trần 30% đang bảo vệ cái gì đó là **nói mạnh hơn thực tế**. (Số dựng lại được: `r = 0,7`, một chủ chiếm phần `s` chẻ đều `k` mảnh, phần còn lại của hệ gộp làm một.) ⚠ **Mọi số ở ô này là CẬN TRÊN, không phải giá trị đúng cho mọi cách chẻ** (nhà MAGIC nêu 2026-09-01): chúng dựng trên giả thiết chẻ **đều** — mỗi mảnh nhận đúng `V/k` — cộng dạng `W ∝ V^p · n^q`. Chẻ **không đều** thì bất đẳng thức vẫn cùng chiều nhưng hệ số **nhỏ hơn**. Nói ra vì nó cắt cả hai đường đọc sai: đừng trích các số này như mức lợi kẻ chẻ hồ sơ **sẽ** đạt (nó là mức tốt nhất họ **có thể** đạt), và cũng đừng đọc "cận trên" thành "phóng đại" — cận trên là thứ một cái trần phải chịu được. |
| R-BIND kiểm được gì | R-BIND chỉ kiểm entry **tự nhất quán**: `seed_policy`, `instance_id`, `custody_hash` đều lấy từ chính hồ sơ khai. Kiểm bằng thực thi 2026-08-04: một kho tự dựng hoàn toàn vẫn qua được. | Cổng thật lúc đăng ký là chữ ký authority, không phải R-BIND. Bên định tuyến phí **bắt buộc** tự đối soát kho. |
| Van đối soát off-chain | Ba hàm mà `Specs/Feat-Spec.md` giao trọng lượng an toàn cho — đối soát hồ sơ với kho thật, quét sổ theo policy, tìm định danh trùng — xem [`./DevStatus.md`](DevStatus.md) (ở **gốc repo**, không phải trong `Specs/`) để biết trạng thái đo được tại thời điểm đọc. | Đừng coi ba lỗ ở trên là "đã có van chặn" cho tới khi `DevStatus.md` nói ngược lại kèm lệnh kiểm. |

Lộ trình đóng các điểm này: `Specs/Tech-Spec.md` mục known-gap và `Specs/Exec-Spec.md` §6.
