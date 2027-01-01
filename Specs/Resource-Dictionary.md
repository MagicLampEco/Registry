# Từ điển tài nguyên — mẫu số chung để so giá giữa các dịch vụ

> Phiên bản: **v0.3**. Ngày: 2026-09-02 (v0.2: 2026-08-17).
> Người duyệt: **chưa ai duyệt**.
> Phạm vi: Registry giữ **đơn vị đo**, KHÔNG giữ **đơn giá**.
> v0.3 rà lại các module mà v0.2 chưa chạm. **Không mã nào được cấp thêm** — và ba mã bị rút lại:
> **10 `IDENTITY_RESOLVE` và 12 `MESSAGE_DELIVERED` thu hồi, 11 `VERIFY_PROOF` treo** (§2.2). Và
> **sáu mã đổi SỐ, không đổi nghĩa**: `STORAGE_GIBH` · `BANDWIDTH_GIB` · bốn mã `AI_TOKEN_*` dời từ
> 3–8 xuống **13–18**, nhường số cho các mã đã nối vào mã chạy — §2.
>
> Chi tiết: §2.1.1 (điều kiện mở khoá COMPUTE bị nêu **sai** ở v0.2 — đơn vị đã có sẵn, cái thiếu là
> RD-2) · §2.2 (ba mã không đứng được trước module thật, và bài học chung của cả ba) · §3.4 (`epoch`
> nay có **năm** nghĩa; nghĩa thứ tư nằm trong cùng một tệp với nghĩa thứ nhất, lệch 7.200 lần) ·
> §3.5 (xung đột thứ tư: `byte·ngày` với `GiB·giờ`, không quy đổi chẵn được) · §5 (bảy dòng mới
> trong danh sách hở, gồm cả **hosting** — thứ v0.2 không hề nhắc tới).
>
> 🔴 **Nặng nhất, đọc trước hết: khối cảnh báo đầu §2.** MAGIC đã có sổ `op_type` riêng chốt trước
> v0.2 và cấp sẵn số 3–8 với nghĩa khác; neo bằng chứng của v0.2 trỏ nhầm dòng; và **chưa mã nào
> lên mạng thật**, kể cả 1 và 2. Việc đánh số của tệp này đang chờ chủ nhân chốt ai giữ sổ.
> Đọc kèm: [CONTRACT §PK1](./CONTRACT.md) · [Feat-Spec §0.3](./Feat-Spec.md) · [Math-Spec §13](./Math-Spec.md)

---

## 0. Vì sao Registry giữ tệp này — và vì sao nó KHÔNG phải bảng giá

`Feat-Spec.md:64` đã chốt: **"Định giá phí (bò ≠ gà — `animal_fee`), quy đổi LAMP↔USD/ADA | App
(OriLife/PhoenixKey) + Oracle, NGOÀI Registry"**. Tệp này không bác dòng đó — nó đứng ở phía bên kia
của cùng một ranh giới.

Tách hai thứ hay bị gộp:

| | Định nghĩa | Ai giữ | Vì sao |
|---|---|---|---|
| **Đơn vị đo** | "1 GiB·giờ nghĩa là gì, đo bằng cách nào" | **Registry** | Phải giống nhau ở mọi dịch vụ, nếu không thì không so được |
| **Đơn giá** | "1 GiB·giờ giá bao nhiêu MAGIC" | **Từng platform**, ở beacon riêng | Phải khác nhau, nếu không thì không có cạnh tranh |

Registry giữ **cái mét**, không giữ **giá một mét**. Một cơ quan chốt giá là cơ quan định giá tập
trung — mâu thuẫn PK1 (Registry không giữ giá trị) và mâu thuẫn lời hứa "cổng mở" ở
`Launch/Whitepaper-MagicLamp-Ecosystem-(Vi).md:231-233` §10 (*"Bất kỳ ai cũng đăng ký vào hệ được,
không phải xin phép"*). Whitepaper còn đi xa hơn ở `:186-188` §7: cổng đăng ký là **độc quyền có
chủ đích** — một cổng duy nhất đặt chuẩn — nhưng *"nội dung bên trong registry (ai được liệt vào)
thì hoàn toàn mở"*. Giữ **cái mét** là đúng vế đầu; chốt **giá** là phạm vế sau. Nhưng nếu
**không ai** giữ cái mét thì hai
dịch vụ cùng bán "1 task" lại bán hai thứ khác nhau, và người mua không có cách nào biết bên nào
đắt. Cổng đăng ký là nơi duy nhất mọi dịch vụ đều đi qua, nên nó là nơi tự nhiên để giữ cái mét.

**Phép thử ranh giới**: một thay đổi thuộc tệp này ⟺ nó đổi *nghĩa của con số*, không đổi *độ lớn của
con số*. Đổi `GB → GiB` thuộc tệp này. Đổi `1 → 2 µLAMP` thì không.

---

## 1. Bất biến

| Mã | Bất biến | Vì sao — và cái gì hỏng nếu bỏ |
|---|---|---|
| **RD-1** | Mỗi `op_type` gắn ĐÚNG MỘT bộ ba `(lớp, đơn vị, quy ước đo)`, bất biến sau khi công bố. Và một mã đề xuất **trùng lớp + đo cùng đại lượng vật lý** với mã đang lưu hành thì **bị từ chối**, dù nó tự thân hợp mọi bất biến khác | Đổi nghĩa một mã đang lưu hành = đổi giá im lặng ở mọi platform đang dùng mã đó. Cần nghĩa mới thì cấp **mã mới**, không sửa mã cũ. Vế sau chặn hướng ngược: xin `STORAGE_GIB_DAY` cạnh `STORAGE_GIBH` (mã 13) là hợp lệ từng điều nhưng chẻ thị trường làm hai nhóm phải quy đổi qua tay — phá đúng mục tiêu "mẫu số chung" mà RD-1 sinh ra để giữ. **Luật khai vector** không phải đổi nghĩa: đó là luật nói cái gì gộp vào một lần làm tròn, thế nào là một lần lưu, loài nào được khai, lượng nào đã trả qua mã khác, và nhiều bên cùng trả cho một đối tượng thì mỗi bên khai phần nào. Nó không đổi lớp, đơn vị, hay cách đo một đơn vị; nó lấp chỗ quy ước đo trước để ngỏ (dòng mã 13 trước đây chỉ ghi "làm tròn xuống", không nói trên phạm vi nào). **Phép thử**: một vector khai đúng theo chữ trước đó mà `op_count` đổi theo luật khai mới thì luật đó không áp ngược — nó áp từ ngày ghi trong mục ChangeLog công bố nó (mục 2026-12-01 cho hai luật ở dòng mã 13 và mã 3), hoặc từ ngày mục đó vào nhánh chính nếu muộn hơn — luật không áp trước khi người khai đọc được nó. Mục công bố câu chữ mà ghi rõ là chưa áp thì chưa mở ngày áp nào: luật áp theo mục ChangeLog ghi ngày áp của nó, cũng lấy ngày mục đó vào nhánh chính nếu muộn hơn. Ngày tính theo UTC; ngày vào nhánh chính đọc ở `mergedAt` của PR gộp mục đó. Lượt phủ khoảng trước ngày áp giữ cách khai cũ; lượt có khoảng vắt qua ngày áp tách ở ngày áp: phần trước khai cũ, phần sau khai mới. Không vector nào đổi thì luật áp ngay |
| **RD-2** | Đơn vị phải **đo được bởi bên thứ ba** — không phụ thuộc lời khai của bên bán. **RD-2 chặn ở bước cấp DÒNG GIÁ**, như nhau cho mã tài nguyên và mã phí: mã chưa thoả RD-2, kể cả *thoả một phần*, không được mang dòng giá hay khoá giá. Ở bước cấp **số**, mã tài nguyên bị RD-5 bước (1) chặn; dòng §5 nào nêu RD-2 cạnh lý do chưa cấp số thì RD-2 ở đó báo trước chỗ chặn ở dòng giá. **Phạm vi theo thời gian**: RD-2 chặn dòng giá MỚI cấp từ 2026-12-01, hoặc từ ngày mục ChangeLog công bố luật đó vào nhánh chính nếu muộn hơn (RD-1), tính theo ngày xét, không theo ngày nộp đơn. Ở bước dòng giá sổ không xét gì (§4, dòng giá do bên giữ khoá bảng giá ConsumeMAGIC thêm), nên ngày xét của một dòng giá là **ngày `op_type` đó lần đầu có mặt trên datum của beacon giá ấy**, đọc trên chuỗi. Mỗi lần cập nhật datum là đăng lại cả danh sách `op_prices` (RD-6); dòng được đăng lại mà giữ nguyên giá thì giữ ngày xét cũ, nên không thành dòng giá mới. Tám dòng giá có trước — mã **1, 2, 3, 4, 7, 8, 13, 20**, cùng tập đóng ở RD-5 — là tập ĐÓNG, đếm được, **đếm theo `op_type`, không theo beacon**: một beacon giá mới mang dòng cho một mã trong tập này không phải dòng giá mới; dòng cho mã ngoài tập thì là. Không dòng nào trong đó được dùng làm tiền lệ cho dòng giá mới. Hệ quả, ghi thẳng: dòng mã 7, 8, 13 lên một beacon giá sau ngày này, kể cả lần đầu lên chuỗi, **không** qua RD-2 hay RD-5 — cái giá của việc đếm theo `op_type`. **Khe giữa 2026-12-01 và ngày áp thực tế.** Tập đóng cố định tám mã từ 2026-12-01, còn ngày áp có thể muộn hơn (ngày mục ChangeLog vào nhánh chính, RD-1). Trong khe, RD-2 và RD-5 chưa chặn dòng giá nào. Một dòng giá cho mã ngoài tập đóng — **9, 11, 14–19**, mã phí **21**, hay số cấp sau — lên datum beacon giá trong khe có trạng thái sau, đọc theo chữ luật chứ không do sổ tự quyết. (a) Không bị RD-2 hay RD-5 chặn, vì cả hai chỉ chặn dòng giá có ngày xét từ ngày áp (phạm vi theo thời gian, ở trên và ở RD-5). (b) Không thuộc tập đóng, nên không phải "dòng có trước" và không làm tiền lệ cho dòng nào. (c) Sổ ghi nó là *lên trong khe*, kèm ngày đọc trên chuỗi, và tính vào trần RD-6 như mọi dòng. (d) Mức thoả RD-2 và RD-5 của nó **chưa đánh giá**: lên chuỗi trong khe không có nghĩa là đạt. (e) Từ ngày áp, luật không có cơ chế gỡ dòng đó, nên nó nằm lại; dòng giá MỚI cho mã ngoài tập đóng chịu RD-2 và RD-5 như thường. Đăng lại dòng lên trong khe mà giữ nguyên giá — kể cả khi lần cập nhật datum là để đổi giá mã khác trên cùng beacon — không làm nó thành dòng giá mới, nên cũng không chặn lần cập nhật ấy. Số của mã tài nguyên cấp trong khe mà chưa đủ (a)(b) xử ở RD-5 (câu về 9, 11, 14–19), không ở đây. Chủ dự án có muốn chặn hay gỡ dòng lên trong khe không, và một dòng đã lên trong khe mà đổi giá sau ngày áp có tính là "dòng giá mới" không: chưa có quyết định, `[NEEDS-EVIDENCE]`. Miễn theo ngày không có nghĩa là đạt. Mỗi dòng trong tập đó còn mức thoả RD-2 riêng, **chưa đánh giá**; nhận xét RD-2 ở dòng mã 1 và mã 20 là nhận xét về đơn vị, chưa phải kết quả đánh giá đó | Đơn vị chỉ bên bán đo được thì giá không kiểm được, và "so giá" thành so hai lời khai. Đặt RD-2 ở một bước, cho mọi loại mã, thì người xét đơn không chọn được bước theo bên xin |
| **RD-3** | Đơn vị phải **cộng được**: đo 2 lần rồi cộng = đo 1 lần gộp | `required = base_price × op_count` chỉ đúng khi `op_count` cộng được. Đơn vị không cộng được (vd "một phiên") làm phép nhân vô nghĩa |
| **RD-4** | Đơn vị phải **đơn thứ nguyên** — không gói nhiều tài nguyên vào một số | "1 task" gói CPU + RAM + thời gian + I/O. Hai task cùng đếm 1 có thể lệch chi phí 100×, nên giá per-task không nói gì về chi phí |
| **RD-5** | Registry **không** cấp số **mã tài nguyên** cho thứ chưa có cách đo; mã phí cấp số theo RD-10. **Một chuẩn cho MỌI mã**: "có cách đo" = (a) mã đếm (hoặc mã dò, khi tính chất chỉ thấy được từ ngoài) đã đẩy, kèm bài kiểm, kèm SHA; và (b) mẫu số đo thật từ một nút đang chạy — testnet được, và không cần nằm trên chuỗi. Dữ liệu trên chuỗi đếm lại được là phần của RD-2, **không** thay cho (a) và (b). Chuẩn áp theo **LOẠI mã**, không theo bên xin, qua hai bước: **(1) mã tài nguyên** chỉ được **cấp số** khi đủ (a)(b); chưa đủ thì ghi vào §5 (danh sách hở), không cấp số. **(2) mã phí** (RD-10) được **cấp số** khi chủ dự án chốt, nhưng chỉ được mang **dòng giá** hay **khoá giá** khi đủ (a)(b). **"Chủ dự án chốt" đòi bản ghi, cho MỌI mã phí**: quyết định phải có bản ghi mà sổ dẫn được — tệp trong kho này, hoặc văn bản kho khác neo theo tên + sha — nêu ngày và nội dung chốt. Lời chuyển lại trong đơn của bên xin, hay của bên thứ ba, không đủ. Chưa có bản ghi thì số chỉ **giữ chỗ**: không bên nào khai mã đó hay nối khoá giá cho nó. Luật này áp cho mọi mã phí kê ở RD-10, không riêng một mã. Luật bản ghi có cùng phạm vi theo thời gian dưới đây, nên áp cho số cấp từ ngày áp. Mã 20 cấp 2026-10-09, trước ngày áp, nên là ngoại lệ có tên theo NGÀY CẤP và không rơi về giữ chỗ — căn cứ là ngày cấp, không phải tập đóng của dòng giá; nơi dòng mã 20 trỏ cho quyết định của nó là `ConsumeMAGIC/CONTRACT.md` §A, chưa neo sha — `[NEEDS-EVIDENCE]`. Lưu NÓNG, lưu theo byte, MCS là mã tài nguyên ⟹ bước (1): chưa đủ (a)(b) nên chưa cấp số; có số rồi thì RD-2 vẫn chặn ở dòng giá. Mã 21 là mã phí ⟹ bước (2): số đang giữ chỗ, cấp chính thức khi RD-10 được duyệt (`[NEEDS-EVIDENCE]`), chưa đủ (a)(b), và RD-2 mới thoả một phần (điều kiện thoả ghi ở dòng mã 21) — nên dòng giá của nó bị chặn bởi **cả** RD-5 bước (2) **lẫn** RD-2. **Phạm vi theo thời gian**: chuẩn này đặt 2026-12-01 và áp cho việc **cấp số mã tài nguyên**, **cấp số mã phí** (luật bản ghi ở bước (2)) và **cấp dòng giá mới** từ 2026-12-01, hoặc từ ngày mục ChangeLog công bố luật đó vào nhánh chính nếu muộn hơn (RD-1) — tính theo ngày xét, không theo ngày nộp đơn (đơn lưu theo byte nộp 2026-10-19 xét theo bước (1)); với dòng giá, ngày xét là ngày dòng **lần đầu** lên datum beacon giá (RD-2). Tập dòng giá có trước — đúng tám mã **1, 2, 3, 4, 7, 8, 13, 20**, đếm ở `priceParam` @ `MagicLampEco/MAGIC@9181020e` `scripts/deploy/09_deploy_consume.ts` — là tập ĐÓNG; có dòng trong script **không** có nghĩa là đạt RD-5, và tình trạng (a)(b) của từng mã trong tập đó là `[NEEDS-EVIDENCE]` cho tới khi chỉ ra được mã đếm kèm bài kiểm. Mã tài nguyên có số từ trước chuẩn này, chưa chỉ ra được mã đếm và chưa có dòng giá — 9, 11, 14–19 — không bị rút số (luật bia mộ, §2.2), nhưng không được thêm dòng giá mới cho tới khi đủ (a)(b) — câu này chỉ chặn từ ngày áp; trạng thái của dòng lên trong khe trước ngày áp ghi ở RD-2 (*Khe giữa 2026-12-01 và ngày áp thực tế*). **Số cấp trong khe cho mã tài nguyên chưa đủ (a)(b)** cùng nhóm với 9, 11, 14–19, không có trạng thái riêng: số không bị rút (luật bia mộ, §2.2; RD-1), nhưng từ ngày áp nó không được thêm dòng giá mới và sổ không kê nó là đã đạt (a)(b) cho tới khi đủ; dòng giá nó đã mang lên chuỗi trong khe xử theo RD-2 (*Khe giữa 2026-12-01 và ngày áp thực tế*), luật này không đổi chúng. "Ghi nhận, chưa cấp số" (dòng MCS ở §5) là trạng thái của đề xuất CHƯA có số; số đã cấp rồi thì không quay về đó, vì rút số trái luật bia mộ. Hôm nay nhóm này không có mã nào thêm: ChangeLog 2026-12-01 chỉ giữ chỗ số 21, là mã phí. Mã 13 cũng chưa chỉ ra được mã đếm, nhưng đã có dòng trong tập đóng ở trên, nên không thuộc câu này | Cấp mã cho thứ chưa đo được = cấp giấy phép định giá một đơn vị không tồn tại. Hai chuẩn cho hai đơn thì người xét đơn chọn được chuẩn theo bên xin — đúng thứ sổ này phải không làm được |
| **RD-6** | Trần số dòng giá áp cho **mỗi beacon giá**, dùng chung cho mọi platform dùng beacon đó — không phải hạn mức riêng của mỗi platform. Cấp **số** thì không có trần; cấp **dòng giá** thì có | Mỗi beacon giá mang **một** datum `PriceParam` với **một** danh sách `op_prices` (`MAGIC/ConsumeMAGIC/onchain/lib/magiclamp/consume/types.ak` ▸ `pub type PriceParam` @ `MagicLampEco/MAGIC@9181020e`), và hằng `max_op_prices` (`pricing.ak`) chặn độ dài danh sách đó. Một cụm có **nhiều** beacon giá, một cho mỗi **bản** consume đã triển khai: cụm Preprod gen 10 có sáu — ba bản đời v7 (`consume_instant`, `consume_schedule`, `consume_prepaid`) và ba bản đời v8 thêm 2026-11-28, trong khi ba bản đời v7 vẫn sống — mỗi bản một `price_beacon_utxo` và `price_nft_policy` riêng (`scripts/DEPLOYED.md` @ `MagicLampEco/MAGIC@9181020e`, khối JSON của GEN 10 và mục *consume v8 trên cụm gen 10*). Mã nào nền tảng cần khai qua một bản consume thì phải có dòng trên beacon của bản đó, nên ngân sách dòng đếm theo beacon; mã cần trên mọi bản chiếm một dòng ở mỗi beacon. Luật nào tính theo beacon (như mốc chuyển ở dòng mã 21) phải đọc **mọi** beacon giá mà một lượt có thể dùng, không chỉ beacon của đời mới nhất — kể cả beacon của các đời và các cụm trước nếu chúng còn phục vụ (`scripts/DEPLOYED.md` có cả gen 9 và các cụm cũ mang nhãn phục vụ; còn phục vụ thật hay không: `[NEEDS-EVIDENCE]`). **Đọc trần ở hằng đó, đừng đọc ở đây**: trần là con số ConsumeMAGIC đo từ chi phí MEM của phép kiểm bảng giá, và nó sẽ **giảm** khi mỗi dòng mang thêm trường (`ConsumeMAGIC/CONTRACT.md` ▸ `CC-LOAD-COUNT-UNIT`). Giá trị đo 2026-12-01 trên `MagicLampEco/MAGIC@9181020e` (`max_op_prices`, `pricing.ak`): 16. ⚠ Bản trước của dòng này ghi *"trần áp cho mỗi platform"* — **sai**, đọc nhầm một trần kích thước datum thành một hạn mức riêng. Hệ quả của bản sai: người giữ sổ tưởng dòng giá dồi dào, cấp mã theo đơn thay vì theo ngân sách dòng — §2 khối *"Số thì thừa, dòng giá thì thiếu"* |
| **RD-7** | Trong bảng giá, `op_type` phải **tăng ngặt** (sắp tăng, không trùng) | Ép bởi `sorted_strict_op_types`, gọi trong `valid_param` @ `MagicLampEco/MAGIC@9181020e` `ConsumeMAGIC/onchain/lib/magiclamp/consume/pricing.ak`. Trùng mã thì on-chain lấy dòng ĐẦU (`lookup_row`, `list.find`) còn off-chain viết bằng map lấy dòng CUỐI ⇒ hai phía lệch giá im lặng (chú thích của `lookup_row`, cùng tệp, cùng sha) |
| **RD-8** | Chữ **"epoch"** KHÔNG được dùng làm đơn vị thời gian trong từ điển. Dùng **giờ (h)** | Chữ này mang **ba** nghĩa khác nhau trong cùng hệ sinh thái, và đã có hai lần trả giá thật — §3.4 |
| **RD-9** | Vector phân rã của một service phải **TRỌN VẸN**: mọi tài nguyên mà bên bán đang thu tiền của bên mua đều phải có mặt trong vector, kể cả khi nó nằm trong một khoản gộp tên là "phí dịch vụ" | Không có điều này thì "so được" (so vector, §4) chỉ đúng cho phần bên bán **muốn** cho so. Bên bán khai đúng một mã rẻ nhất, thắng mọi bảng so sánh, rồi dồn chi phí thật vào khoản ngoài vector — khai đúng luật mà vẫn lừa. Xem §4.1 |
| **RD-10** | Từ điển cấp mã cho **tài nguyên**. Ngoại lệ là **mã phí** — mã mà đơn vị không phải một tài nguyên. Danh sách mã phí kê đủ ở đây, hôm nay: mã 20, mã 21 (số 21 giữ chỗ; cấp chính thức khi luật này được duyệt và bản ghi quyết định 2026-11-07 có trong kho — điều kiện bản ghi là luật chung của RD-5 bước (2), không riêng mã 21). Mã kế thừa 7, 8 cấp trước luật này và **chưa xếp loại**: đơn vị là sự kiện trên DID, phép thử đã rút mã 5, 6 chưa chạy cho chúng; xếp loại khi đánh giá RD-2 cho tập đóng (RD-2), tới đó chúng không làm tiền lệ cho mã nào. Luật này sổ đặt ngày 2026-12-01, hoặc từ ngày mục ChangeLog công bố luật đó vào nhánh chính nếu muộn hơn (RD-1); chủ dự án duyệt hay chưa: `[NEEDS-EVIDENCE]`. Mã 21 có tên trong danh sách này là theo chính luật này, nên treo vào cùng lần duyệt: chủ dự án bác RD-10 thì mã 21 bị rút như mã 5, 6 — số để trống vĩnh viễn, không cấp lại (RD-1), vì nó không qua phép thử đã rút hai mã đó nên không phải mã tài nguyên để rơi về bước (1) (dòng mã 21). Thêm một mã phí = thêm vào danh sách này, và chỉ khi chủ dự án chốt có bản ghi (RD-5 bước (2)). **Hệ quả chung nếu chủ dự án bác RD-10** (chỗ duy nhất ghi hệ quả này; đoạn mở §5, dòng `geo_dispatch` và dòng *Thao tác vòng đời DID — phần CÒN LẠI* ở §5 trỏ về đây): không còn loại mã phí. Mã 21 bị rút, như đã ghi trên. Chỗ nào dùng thứ tự "RD-10 xếp loại trước" thì mất nhánh mã phí: một thứ không phải tài nguyên không còn đường cấp mã nào, còn một thứ là tài nguyên vẫn đi RD-5 bước (1) như cũ. Mã 20 đã cấp từ 2026-10-09 và nằm trong tập đóng nên không rơi theo đường của mã 21; số phận của nó khi RD-10 bị bác chưa có luật, `[NEEDS-EVIDENCE]`. Mã phí chỉ mang phần phí không phải tài nguyên (tài nguyên đi mã của nó — RD-4, RD-9), vẫn chịu RD-1 tới RD-4 như mọi mã, và chịu RD-5 ở bước (2): cấp số khi chủ dự án chốt, mang dòng giá hay khoá giá chỉ khi đủ (a)(b) | Mở phạm vi ngầm thì mỗi đơn "sự kiện nghiệp vụ" lại thành một lần cãi lại phép thử đã rút mã 5, 6. Ghi thành luật để ngoại lệ có danh sách đếm được |

---

## 2. Bảng `op_type` — đơn vị đo và quy ước đo

🔴 **ĐỌC KHỐI NÀY TRƯỚC BẢNG. Tiền đề đánh số của v0.2 SAI, và sai theo cách tự nó không kêu.**
Tìm 2026-09-02. Ba việc rời nhau, cộng lại thì bảng dưới đây **đụng số với một sổ đã chốt trước
nó**:

**(1) MAGIC đã có sổ `op_type` riêng, chốt TRƯỚC ngày v0.2 ra đời, và tự xưng là sổ duy nhất.**
`MAGIC/ConsumeMAGIC/CONTRACT.md:38-49` — tiêu đề nguyên văn: *"Sổ op_type chuẩn (CHỐT — **MAGIC là
registrar duy nhất**; base_price là governance param, DAO chốt)"*, cấp sẵn tám số, còn *"8/16
dòng"*. Đối chiếu với bảng dưới:

| Số | v0.2 của tệp này cấp | MAGIC đã chốt cùng số | Mức độ |
|---|---|---|---|
| 3 | `STORAGE_GIBH` — GiB·**giờ**, tích phân theo thời gian | `recognition_storage_mb` — 1 **MB**, sự kiện rời rạc | cùng lớp `storage`, **khác đại lượng** |
| 4 | `BANDWIDTH_GIB` — lớp `bandwidth` | `recognition_compute_mb` — tính toán | **khác cả lớp** |
| 5–8 | `AI_TOKEN_IN/OUT/CACHE_W/CACHE_R` | `job_post` · `contract_settle` · `did.rotate` · `did.transfer` | khác hoàn toàn |

**(2) Neo bằng chứng của chính v0.2 trỏ nhầm dòng.** v0.2 viết *"mã 1 và 2 đã lưu hành — chúng có
mặt trong script triển khai thật (`09_deploy_consume.ts:168-169`)"*. Mở ra: dòng `:166-171` là
`priceNftPolicy` · `burnBatchConstr` · `msPerEpoch` — **không có `op_type` nào**. Bảng giá thật ở
`:196-199`, và nó có **BỐN** dòng, không phải hai: `op_type` 1, 2, **3 (lưu trữ /MB)**, **4 (tính
toán/MB)**, kèm chú thích ngay trên: *"Giá lấy từ sổ op_type chuẩn ở ConsumeMAGIC/CONTRACT.md §A"*.
⟹ đúng cái tệp được viện dẫn để chứng minh "3 trở lên còn trống" lại là tệp **đang dùng 3 và 4**.

**(3) Và không mã nào đang lưu hành thật — kể cả 1 và 2.** `ConsumeMAGIC/EXEC.md:218-220` @ `MagicLampEco/MAGIC@9181020e` ghi
thẳng: *"e2e Preview chưa chạy live … **chưa submit tx thật lên Preview**"*. Có trong script
triển khai ≠ đã lên mạng.

**Hệ quả, và nó cứu chứ không giết:** RD-1 khoá **mã đang lưu hành**, mà chưa mã nào lưu hành ⟹
**RD-1 chưa kích hoạt cho bất kỳ số nào**, nên bảng này còn sửa được với chi phí 0. Nếu phát hiện
muộn hơn một nhịp — sau lần submit đầu — thì hai sổ đụng số vĩnh viễn, và triệu chứng sẽ là các
platform tính đúng công thức trên sai đại lượng mà không cổng nào kêu.

🟢 **ĐÃ CHỐT — chủ nhân quyết 2026-09-02: REGISTRY giữ sổ `op_type`.** Câu *"MAGIC là registrar duy
nhất"* ở `ConsumeMAGIC/CONTRACT.md:38` do đó **hết đúng** kể từ ngày này. Đã gửi thư báo nhà MAGIC.
Ai đọc dòng đó trong repo MAGIC mà chưa thấy đính chính thì đối chiếu về đây.

**Và giữ sổ KHÔNG có nghĩa là số của Registry thắng.** Việc của người giữ sổ là **một quyển sổ không
đụng số**, không phải thắng một cuộc tranh. Nên luật đánh số chốt theo đúng chi phí thật:

> **Số đã nối vào mã chạy thì giữ nguyên nghĩa. Định nghĩa chưa nối vào đâu thì nhường số.**

Áp vào ca này: số **1–8** đã nằm trong `ConsumeMAGIC/CONTRACT.md §A`, số 3 và 4 còn có `base_price`
thật trong `09_deploy_consume.ts:196-199` và các fixture/test bám theo. Sáu định nghĩa của v0.2 ở
các số ấy thì **chưa một dòng mã nào dùng**. Đổi bên nào rẻ hơn là rõ ⟹ **v0.2 nhường, dời xuống
13–18** (bảng dưới). Không mã nào mất nghĩa, chỉ đổi số, và đổi trong lúc còn 0 đồng.

🔴 **Số thì thừa, dòng giá thì thiếu — bản trước của khối này nói ngược vế sau.** Bản trước ghi *"Sổ
KHÔNG sắp hết chỗ"* và *"16 chặn số dòng MỘT PLATFORM khai"*. Vế đầu đúng, vế sau sai, và vế sau
mới là vế quyết định (đính chính 2026-09-24, MAGIC đo và báo; nhà này đọc lại kiểu datum):

- **Số `op_type` không có trần.** `op_type` là `Int` thường, hàm tra là `list.find` tuyến tính
  (`lookup_row` @ `MagicLampEco/MAGIC@9181020e`, `pricing.ak`). Nên **không bao giờ tiết kiệm số, và không bao giờ tái dùng số** —
  đó là hành vi nguy hiểm nhất với một quyển sổ (§2.2, luật bia mộ).
- **Dòng giá có trần, và trần đó tính theo từng beacon giá, chung cho mọi platform.** `PriceParam` là một datum mang một danh sách
  `op_prices`; hằng `max_op_prices` chặn độ dài danh sách đó. Không có bảng riêng cho từng platform; một cụm có nhiều beacon giá, một cho mỗi bản consume đã triển khai (RD-6).
- **Đếm ngân sách dòng** (đếm lại 2026-12-01, từ bảng dưới): số còn sống đã cấp = 1, 2, 3, 4, 7,
  8, 9, 11, 13–20, cộng số 21 đang giữ chỗ (RD-10) = **17** — tức đã **vượt** trần nếu mỗi số cần một dòng giá trên cùng một beacon. Trần đo cùng ngày:
  `max_op_prices` = 16 @ `MagicLampEco/MAGIC@9181020e` (`pricing.ak`). "Mỗi số cần một dòng" chỉ
  là cận trên. Số dòng mỗi beacon thật sự chiếm đọc ở datum của beacon đó (RD-6), không ở đây. Kịch bản deploy
  bên ConsumeMAGIC đặt **8/16** dòng — mã 1, 2, 3, 4, 7, 8, 13, 20 (`priceParam` @ `MagicLampEco/MAGIC@9181020e`
  `scripts/deploy/09_deploy_consume.ts`; mã 13 và 20 vào qua `ANCHOR_OP_TYPE`,
  `PLATFORM_FEE_OP_TYPE`). Có dòng trong script **không** có nghĩa là đạt RD-5: tám dòng này là
  tập có trước chuẩn RD-5, tình trạng (a)(b) của từng mã là `[NEEDS-EVIDENCE]` (§1). Mã 21 có đơn
  kèm giá nhưng **chưa đủ RD-5** bước (2) và RD-2 mới thoả một phần, nên chưa được mang dòng; khi đủ
  cả hai thì mỗi beacon giá cần mã 21 thêm một dòng (beacon đã mang đủ tám dòng trên ⟹ 9/16, còn 7). Trong lúc chưa có dòng thì không khai mã 21 — luật tạm ở dòng mã 21.
  `lineage.write` dùng lại mã 2 và 3, không cần dòng — §5. Lưu trữ NÓNG chưa cấp số, không vào
  phép đếm này. Mã có số mà chưa chỉ ra được bên đếm: 7, 8, 9, 11, 13–19, 21 (mã 7, 8, 13 có dòng
  giá, nhưng dòng giá không phải mã đếm; mã 19 có wasmtime đếm, nhưng Dhost chưa trả `fuel_used`
  ở nhánh lỗi, nên bên đếm chưa phủ hết đơn vị). Trong đó chín mã chưa có dòng — 9, 11, 14–19, 21 — nếu cùng xin
  dòng thì 8 + 9 = **17 > 16**: đó là lúc bàn hình dạng tách bảng giá, không phải trước.
  Trần sẽ giảm khi mỗi dòng mang thêm trường (RD-6); đếm lại ở hằng, đừng đọc số ở đây.
- **Ràng buộc đang áp khi xét đơn:** cấp **số** vẫn cấp; kèm theo số **không** có cam kết nào về
  dòng giá hay mốc thời gian có dòng giá. Dòng giá do bảng giá bên ConsumeMAGIC quyết.

Hệ quả cho người xét đơn: **cấp số ≠ cấp dòng giá.** Một mã có số mà chưa có dòng giá thì chưa thu
được đồng nào — nó chỉ giữ chỗ cho nghĩa. Đổi trần (nâng `max_op_prices`, hay nhiều bảng) là việc
thiết kế của validator bên MAGIC, không phải việc của sổ này.

Kiểm chéo mã 1 và 2 vẫn đứng: `MAGIC/ConsumeMAGIC/tests/codec.test.ts:27-28`.

> ⚠ **Chỉ CON SỐ được thống nhất, TÊN thì không.** Hai cái tên `MEDIA_IMAGE` và `ANCHOR_CID`
> **không tồn tại ở đâu trong repo MAGIC** — ở đó chúng chỉ có chú thích tiếng Việt `ảnh` và `CID`
> đứng cạnh con số. Ghi ra vì người đọc grep tên trong MAGIC sẽ không thấy gì và dễ kết luận từ
> điển bịa số. RD-1 khoá **nghĩa** của mã, không khoá tên gọi.
>
> ⚠ **Và đọc cột "Trạng thái" cho đúng.** *"Đã vào script triển khai"* nghĩa là có mặt trong
> `09_deploy_consume.ts` kèm giá — **không** nghĩa là đã lên mạng. Bản v0.2 của bảng này ghi
> "Lưu hành" cho mã 1 và 2; đó là chỗ sai đã sửa ở v0.3. Câu v0.3 *"chưa mã nào lên mạng"*
> (`ConsumeMAGIC/EXEC.md:218-220`) nay chỉ còn đúng cho **mainnet**: từ 2026-09-23/24 các cụm Preprod
> của MAGIC đã có beacon giá mang dòng — mục *Preprod — 2026-09-23/24 · cụm consume tách theo
> loại vault* của `scripts/DEPLOYED.md` @ `MagicLampEco/MAGIC@9181020e`, khối *Trạng thái
> on-chain, đo 2026-09-25*: hai beacon giải ra cùng bảng giá 4 dòng, mã 1–4. Dòng mã 20 vào sau,
> theo `scripts/DEPLOYED.md` (mục *Preprod — 2026-10-10 · cụm phục vụ ĐỜI 3*, cùng sha); datum
> beacon chưa đọc trực tiếp (dòng mã 20 bên dưới). Đọc cột này là "có trong script", không phải "đã lưu hành thật".

| `op_type` | Tên | Lớp | Đơn vị (`op_count` đếm cái gì) | Quy ước đo — phải đo đúng thế này | Trạng thái |
|---|---|---|---|---|---|
| **1** | `MEDIA_IMAGE` (MAGIC gọi: `ảnh`) | media | 1 ảnh **đã nhúng** | Đếm ảnh mà dịch vụ đã tính xong vector nhúng (embedding). Với video, đếm **khung đã nhúng**. Ảnh nhận về mà không nhúng thì **không** đếm. ⚠ Bản trước ghi *"ảnh nhận thành công tại biên"* — lệch với bên đếm duy nhất đang chạy: OriLife Core truyền số vector đã nhúng vào `image_count` (`declare_ops` @ `OriLife-Core/MasterIdentify/core/magic_ops.py`, `origin/main` `32f2479`; các lượt gọi truyền `len(embs)`, `n_embedded`, `n_fruit_embedded`). Theo luật đánh số ở khối đầu §2 (*nghĩa đã nối vào mã chạy thì giữ*), lời tả theo mã, không phải ngược lại. Không đổi giá, không đổi số. Lượng này đo lại được ở bên nhận bằng số vector trả về (RD-2). **Vẫn vi phạm RD-4** (một ảnh 200 KB và một ảnh 20 MB cùng đếm 1) — §5 dòng *MEDIA theo dung lượng* | Đã vào script triển khai |
| **2** | `ANCHOR_CID` (MAGIC gọi: `CID`) | anchor | 1 CID được neo | Đếm CID **khác nhau** ghi vào một giao dịch đã lên chuỗi. Retry cùng CID không cộng thêm. Mọi bên neo bằng chứng **dùng lại mã này, KHÔNG xin mã mới** (`ConsumeMAGIC/CONTRACT.md:42`) | Đã vào script triển khai |
| **3** | `recognition_storage_event` (bản trước: `recognition_storage_mb`) | storage | 1 **lần lưu** | ⚠ **KẾ THỪA** từ `ConsumeMAGIC/CONTRACT.md §A`, cấp cho OriLife; `base_price` DAO chốt. Bản trước ghi đơn vị **1 MB** — **sai với mã**: `required_for` nhân thẳng `op_count`, không chỗ nào quy đổi byte (`pricing.ak` ▸ `required_for`); MAGIC đổi tên sang `_event` 2026-09-21. Nghĩa của mã không đổi — chỉ lời tả được sửa cho khớp. **Vi phạm RD-4** cùng kiểu mã 1: lưu 1 KB và lưu 1 GB cùng đếm 1. Không cùng đại lượng với mã 13. **Luật loại trừ với mã 13 — luật khai vector**: giá mã 3 đã gồm một lượng lưu có trần kích thước và có hạn thời gian — chú thích dòng mã 3 ở `priceParam` @ `MagicLampEco/MAGIC@9181020e` `scripts/deploy/09_deploy_consume.ts`, đo 2026-12-01: *"lưu ≤64 KiB × 1024 ngày lạnh /lần"*. Luật (cùng ngày áp với dòng mã 13; phép thử ở RD-1 — lần lưu trước mốc đó vẫn tính phần đã gồm từ ngày lưu, và chỉ phần của nó rơi vào khoảng từ ngày áp được trừ khỏi tích luỹ mã 13, vì tích luỹ mở từ mốc đó): với một đối tượng đã khai mã 3, mã 13 chỉ đếm phần byte·giờ **vượt** phần giá mã 3 đã gồm. Phần đã gồm = min(kích thước, 64 KiB) × min(thời gian lưu, 1024 ngày), tính từ lần lưu. Trần cả phần đó là 64 KiB × 1024 ngày = **1,5 GiB·giờ mỗi lần lưu** (2^16 byte × 24.576 giờ = 1,5 × 2^30 byte·giờ). Trừ phần đã gồm trước khi làm tròn xuống theo quy ước đo của mã 13. Luật áp **đồng nhất cho mọi kích thước**: đối tượng ≤ 64 KiB giữ trong 1024 ngày thì mã 13 bằng 0, giữ tiếp thì phần sau đi mã 13; đối tượng lớn hơn thì phần ngoài 64 KiB đầu đi mã 13 ngay từ đầu. Luật loại trừ không tạo bước nhảy ở 64 KiB: phần vượt tăng liên tục từ 0. Bước còn lại là độ mịn 1 GiB·giờ của chính mã 13 (làm tròn xuống, dòng mã 13), có cả ở đối tượng không khai mã 3 — với một cặp chỉ lưu một đối tượng, giữ đủ 1024 ngày, đơn vị đầu tiên của mã 13 xuất hiện khi kích thước vượt khoảng 64 KiB + 2^30/24.576 byte ≈ 106,67 KiB, bất kể bên khai chia khoảng đó thành bao nhiêu lượt (phần lẻ mang sang — dòng mã 13). Không byte·giờ nào bị thu hai lần. Mã 13 là tích phân theo thời gian đã lưu, nên phần vượt do giữ quá 1024 ngày khai ở lượt phủ khoảng đó, không trả trước. Lưu lại cùng một đối tượng: lần lưu nào đã khai mã 3 là một luồng byte·giờ riêng, phần đã gồm chỉ trừ trên luồng của chính nó, và phần vượt của mỗi luồng chặn sàn ở 0. Lần "lưu" không tạo bản giữ mới (cùng CID, đã có bản đang được **chính cặp đó** trả phí; cặp khác lưu cùng CID là một lần lưu mới và khai mã 3) không phải một lần lưu: không khai mã 3, và không sinh luồng — khai mã 3 cho nó là thu hai lần cho một bản. Luật này không đổi nghĩa mã 3 (RD-1): đơn vị vẫn là 1 lần lưu; nó chỉ nói thế nào không phải một lần lưu. Hai số 64 KiB và 1024 ngày do **chính sổ này ghim** ở đây; chú thích dòng mã 3 ở `priceParam` @ `MagicLampEco/MAGIC@9181020e` `scripts/deploy/09_deploy_consume.ts` (lưu ≤ 64 KiB × 1024 ngày lạnh mỗi lần) là nơi chúng được lấy ra, không phải nơi chúng hiệu lực — chú thích đổi, beacon khác, sha khác đều không tự đổi hai số này. Đổi chúng là đổi luật khai vector: phải có một mục ChangeLog mới, và số mới chỉ áp cho các lần lưu từ ngày của mục đó; lần lưu trước giữ số cũ. **Chỗ hở của luật với RD-2**: kích thước đối tượng không nằm trên chuỗi. Bên thứ ba chỉ kiểm được phần trừ khi lượt khai mang CID của đối tượng trong attribution, để tải lại và đo lại kích thước. Luật này hôm nay chưa đòi điều đó, nên phần trừ vẫn là lời khai của bên bán. Đây là luật khai vector, không đổi nghĩa mã nào (RD-1): đơn vị mã 3 vẫn là 1 lần lưu, đơn vị mã 13 vẫn là GiB·giờ | Đã vào script triển khai |
| **4** | `recognition_compute_event` (bản trước: `recognition_compute_mb`) | compute | 1 **lần tính** | ⚠ **KẾ THỪA**, cấp cho OriLife; `base_price` DAO chốt. Cùng đính chính với mã 3: đếm **lần**, không đếm MB. **Vi phạm RD-4** — một lần tính nhỏ và một lần tính lớn cùng đếm 1. §2.1 giải thích vì sao "compute" toàn hệ chưa đo được; dòng này là đơn vị nội bộ của một app, không gỡ được điều đó | Đã vào script triển khai |
| **5** | ~~`job_post`~~ | ~~marketplace~~ | — | ⛔ **RÚT 2026-09-21** theo đề nghị của chính AladinWork, bên đã xin nó; chưa từng lên chuỗi. **Số để TRỐNG vĩnh viễn, không cấp lại** — `pricePerOp(5, …)` ở kho AladinWork đã trả một giá hợp lệ suốt 45 ngày, nên cấp lại số 5 cho nghĩa khác là để mọi bản sao còn sót trả giá của một mã khác mà không bản nào tự khai. Lý do rút: mã tả một **sự kiện nghiệp vụ của nền tảng**, không tả một nghiệp vụ hạ tầng (§5, dòng `geo_dispatch`) | Thu hồi |
| **6** | ~~`contract_settle`~~ | ~~marketplace~~ | — | ⛔ **RÚT 2026-09-21**, cùng lý do và cùng luật bia mộ với mã 5 | Thu hồi |
| **7** | `did.rotate` | identity | 1 lần xoay khoá DID | ⚠ **KẾ THỪA**, cấp cho PhoenixKey. Là **thao tác an ninh** — đặt giá cao ở đây khoá được người dùng khỏi tự bảo vệ mình, nên nó không cùng loại với các dòng thương mại. **Giá cố định**: dòng giá của mã này phải có `demand_mult` đúng bằng `Q` — validator ép (`fixed_price_op_types` @ `MagicLampEco/MAGIC@9181020e` `ConsumeMAGIC/onchain/lib/magiclamp/consume/pricing.ak`, đo 2026-12-01: `[7, anchor_op_type, platform_fee_op_type]`). Đổi tập mã giá cố định là đổi mã Aiken bên ConsumeMAGIC, không phải đổi dòng giá | Đã vào script triển khai |
| **8** | `did.transfer` | identity | 1 lần chuyển DID | ⚠ **KẾ THỪA**, cấp cho PhoenixKey. Thương mại — chịu hệ số cầu là đúng. Bảng giá khởi tạo của script triển khai vẫn đặt `demand_mult = Q` cho dòng này, nhưng mã 8 **không** nằm trong `fixed_price_op_types` — keeper co giãn được (`scripts/deploy/09_deploy_consume.ts` ▸ `priceParam` @ `MagicLampEco/MAGIC@9181020e`) | Đã vào script triển khai |
| **9** | `SENSING_READING` | sensing | 1 lần đọc cảm biến **đã được tiêu thụ** | Đếm ở phía **hạ nguồn** (bên đọc dữ liệu), không đếm ở phía cảm biến. Cảm biến tự đếm thì đếm bao nhiêu cũng được — vi phạm RD-2 | Mới |
| **10** | ~~`IDENTITY_RESOLVE`~~ | identity | ~~1 lần phân giải DID~~ | ⛔ **THU HỒI v0.3** — đo được là PhoenixKey **không** thu phí phân giải; tiền nằm ở thao tác vòng đời DID. §2.2 | Thu hồi |
| **11** | ⚠ `VERIFY_PROOF` | verify | 1 chứng minh đã kiểm — ⛔ **vi phạm RD-4, phát hiện v0.3**, phải tách theo hệ chứng minh trước khi dùng. §2.2 | Đếm lần chạy trọn phép kiểm, **kể cả khi kết quả là "không hợp lệ"** — chi phí đã tiêu rồi. Nhưng **mỗi chứng minh chỉ đếm MỘT lần**: kiểm lại cùng một chứng minh không cộng thêm, và phép kiểm do chính bên bán khởi phát (không đến từ yêu cầu bên mua) **không đếm** — cùng luật chống đếm lặp với mã 2 | Mới |
| **12** | ~~`MESSAGE_DELIVERED`~~ | message | ~~1 tin đã giao tới người nhận~~ | ⛔ **THU HỒI v0.3** — không phải "chưa đủ chuẩn xác thực", mà **chưa có đường sống nào để đo**: đường ghi `DELIVERED` bị chú thích chết nguyên khối. §2.2 | Thu hồi |
| **13** | `STORAGE_GIBH` | storage | 1 **GiB·giờ** | *(dời từ số 3 — §2)* `GiB = 2^30 byte` (**không** phải 10^9). Tích phân dung lượng theo thời gian, lấy mẫu ≥ 1 lần/giờ. **Làm tròn xuống trên phần TÍCH LUỸ của MỖI CẶP (nền tảng, Engage mà lượt tiêu)** — Engage nhận diện bằng thread NFT của nó, không bằng UTxO (UTxO tạo lại mỗi lượt; `types.ak` @ `MagicLampEco/MAGIC@9181020e`, thread token một lần gắn UTxO Engage; `Consume`/`BindDID` ép thread token ra bằng vào): `op_count` của cặp trong một lượt = ⌊tích luỹ của cặp tới cuối khoảng lượt phủ⌋ − ⌊tích luỹ của cặp tới đầu khoảng đó⌋; tích luỹ tính bằng GiB·giờ, cộng mọi đối tượng cặp đó lưu trả phí, kể từ lần lưu đầu tiên của cặp hoặc từ ngày áp luật này, lấy mốc muộn hơn (ngày áp: 2026-12-01, hoặc ngày mục ChangeLog công bố nó vào nhánh chính nếu muộn hơn — RD-1; cùng mốc với RD-2, RD-5, RD-10; tích luỹ mở bằng 0 ở mốc đó, khoảng trước giữ cách khai cũ — phép thử ở RD-1), mỗi đối tượng đã trừ phần giá mã 3 gồm (dòng mã 3). Phần lẻ mang sang lượt sau, không mất. Các khoảng lượt mang mã 13 của một cặp phải nối liền và không chồng nhau; lượt không mang mã 13 (kể cả lượt định danh) không phủ khoảng nào. Ngưỡng có mặt **không** phụ thuộc độ dài lượt, và **không** phụ thuộc cách bên bán chia byte thành đối tượng. Không làm tròn theo từng lượt (lượt một tháng thì dưới 2^30/730 byte ≈ 1,40 MiB ra 0 mãi mãi), không theo từng giờ hay từng mẫu, và **không theo từng đối tượng**: làm tròn từng đối tượng thì 1 GiB chia thành 2^20 đối tượng 1 KiB, mỗi cái giữ một năm chỉ ≈ 0,0084 GiB·giờ, ra 0 đơn vị cho cả năm thay vì 8760. Cặp do nền tảng và Engage cố định, không phải cách gộp bên khai chọn từng lượt — khác ca gộp mà mã 19 cấm. Giới hạn còn lại, ghi thẳng: mỗi cặp thu thiếu dưới 1 GiB·giờ trong cả đời cặp, tức dưới 114.156 nanogic, bất kể bao nhiêu đối tượng; mỗi Engage mở thêm chỉ né thêm dưới 1 GiB·giờ. Đây là luật khai vector, không đổi đơn vị (RD-1): đơn vị vẫn là 1 GiB·giờ, và tổng `op_count` cả đời cặp lệch tích phân thật dưới 1 đơn vị. Phép làm tròn này đòi bên đọc lại có danh sách đối tượng của cặp (CID, kích thước, lúc lưu, lúc xoá); vector chỉ mang tổng `op_count`, nên bên thứ ba không kiểm được từ giao dịch — chỗ hở RD-2 chưa có đường vá. **Nhiều bên cùng trả cho một CID — luật khai vector, CHƯA ÁP**. **Người giữ** là một mục mà mạng lưu trữ ghi cho một CID: ai đang yêu cầu giữ nó. **Bên trả** là một người giữ đã gắn việc trả phí CID đó với một cặp. Tại một thời điểm mỗi người giữ chỉ gắn một cặp cho một CID; gắn cặp khác là thay cặp cũ, không thành bên trả thứ hai. Đếm theo người giữ, không theo cặp: một cặp có hai người cùng giữ CID là hai bên trả và nhận tổng hai phần. Mã 3 thì loại lần lưu lặp theo cặp; hai luật đếm hai thứ khác nhau (lần lưu, và phần byte·giờ), nên không phải khớp số. **Phạm vi**: các bên cùng trả cho một CID trong cùng một mạng lưu trữ. "Mạng lưu trữ" ở đây là hệ tính dung lượng của một CID đúng một lần, dù bao nhiêu người giữ nó. Hai nền tảng tự ghim hai bản riêng của cùng một CID thì mỗi bên khai trọn bản của mình, không chia, kể cả khi dùng chung một giao thức như IPFS. Chỉ trong phạm vi đó luật này là luật khai vector: mỗi byte·giờ đã lưu được đếm đúng một lần. Chia giữa các bản riêng là đổi quy ước đo, RD-1 cấm. **Cửa sổ chia** dài một số nguyên giờ, cùng biên cho mọi bên trả của CID. Với một CID được giữ trọn cửa sổ, `B` = kích thước (byte) × số giờ của cửa sổ, là số nguyên. `B` chia đều cho `n` bên trả: mỗi bên nhận `B div n`, và `B mod n` bên đầu nhận thêm 1, nên tổng các phần đúng bằng `B`. Thứ tự xếp để chia phần dư phải tất định: ai có danh sách bên trả cũng tính ra cùng một thứ tự, và hạt giống của thứ tự lấy từ dữ liệu trên chuỗi chỉ có sau khi cửa sổ đóng. Phần của các bên cộng vào tích luỹ của cặp; chia cho 2^30 chỉ ở bước làm tròn tích luỹ nêu trên. Khi luật áp, "tích phân thật" của một cặp là trọn byte·giờ ở khoảng trước ngày áp cộng phần cặp đó được chia từ ngày áp. Luật này áp từ ngày ghi trong một mục ChangeLog riêng, chỉ viết khi có đủ: mã đếm đã đẩy kèm bài kiểm, mẫu đo thật, và lời giải cho năm điểm chưa chốt sau. (1) Bên vào hoặc rời giữa cửa sổ tính thế nào. (2) Phần giá mã 3 đã gồm trừ trước hay sau khi chia. (3) Cửa sổ dài bao nhiêu giờ và mốc gốc ở đâu. (4) Lượt có đầu hoặc cuối khoảng nằm giữa cửa sổ tính thế nào, vì phần chia chỉ biết sau khi cửa sổ đóng. (5) Bên khai lấy `n` và danh sách bên trả, gồm cả bên ở nền tảng khác, từ đâu; và bằng chứng nào chặn việc dựng thêm hay giấu bớt người giữ để đổi phần của bên khác. Trước ngày đó mỗi cặp khai trọn byte·giờ của CID nó trả phí. Luật không đổi cách lấy mẫu và không đổi luật mã 3 (cặp khác lưu cùng CID vẫn là một lần lưu mới của mã 3). Chỗ hở RD-2 nói trên còn nguyên, và luật thêm một đại lượng vào đó: `n` cùng danh sách bên trả chưa nằm trên chuỗi, nên chừng nào chưa có bằng chứng bên thứ ba đọc được thì `n` là lời khai. Đếm byte **đã lưu**, không đếm byte đã cấp phát. 🔒 **NEO GIÁ của MAGIC** (mã 13 thành dòng neo từ 2026-11-10, ngày gộp MagicLampEco/MAGIC#293 `ca1df422`, ở thang **ngày**; định nghĩa thang **năm** ghi dưới đây hiệu lực trong mã từ 2026-11-12, ngày gộp MagicLampEco/MAGIC#295 — ngày gộp là ngày tính, vì sổ đo theo mã, không theo ngày chốt): *1 MAGIC = 1 GiB lưu lạnh giữ 1 năm* = 8760 đơn vị mã này. Validator ghim dòng giá của mã này ở `base_price = anchor_base_price = 114_156` nanogic (⌈10⁹/8760⌉) và `demand_mult = Q` — `anchor_op_type = 13`, `anchor_base_price`, `fixed_price_op_types = [7, anchor_op_type, platform_fee_op_type]` @ `MagicLampEco/MAGIC@9181020e` `ConsumeMAGIC/onchain/lib/magiclamp/consume/pricing.ak`, đo 2026-12-01; thang năm vào ở MagicLampEco/MAGIC#295 (gộp `1915d48e`, 2026-11-12), thay thang ngày của MagicLampEco/MAGIC#293. Hệ quả RD-1 nặng hơn mọi mã khác: **đổi nghĩa mã 13 là đổi định nghĩa của 1 MAGIC**. Chữ "lạnh" **không** phải nghĩa thêm vào: quy ước đo trên chưa từng hứa độ trễ truy cập nào, và lưu không kèm cam kết truy cập chính là lưu lạnh. Mã này vẫn đếm **MỌI** byte·giờ đã lưu, kể cả byte ở tầng nóng — trừ phần mà giá mã 3 đã gồm (luật loại trừ ở dòng mã 3; luật khai vector, không đổi quy ước đo trên). Mã nóng tương lai (§5 dòng *Lưu trữ NÓNG*) chỉ định giá **phần phụ trội** trên các GiB·giờ qua được phép dò độ trễ. Hai mã **cộng dồn, không thay nhau**: mã 13 đo dung lượng × thời gian, mã nóng đo phần cam kết truy cập. Một GiB·giờ dò đạt có mặt ở cả hai mã — cố ý; RD-1 chỉ giữ khi mã nóng phân biệt được bằng bản ghi dò (§5 dòng *Lưu trữ NÓNG*) | Đã vào script triển khai |
| **14** | `BANDWIDTH_GIB` | bandwidth | 1 **GiB** đã truyền | *(dời từ số 4)* Byte rời khỏi biên dịch vụ tới bên thứ ba, đo ở tầng ứng dụng (payload), **không** tính header/retransmit | Mới |
| **15** | `AI_TOKEN_IN` | ai | 1000 token **đầu vào mới** | *(dời từ số 5)* `usage.input_tokens` của khung `result`. **Không** gộp cache — §3.2. Token thô của **một** model, nêu tên model khi khai; luật này áp cho cả mã 16–18 — §3.2.1 | Mới |
| **16** | `AI_TOKEN_OUT` | ai | 1000 token **đầu ra** | *(dời từ số 6)* `usage.output_tokens`. Nêu model khi khai; API khác đọc ở §3.2.1 | Mới |
| **17** | `AI_TOKEN_CACHE_W` | ai | 1000 token **ghi cache** | *(dời từ số 7)* `usage.cache_creation_input_tokens`. Nêu model khi khai; API khác đọc ở §3.2.1 | Mới |
| **18** | `AI_TOKEN_CACHE_R` | ai | 1000 token **đọc cache** | *(dời từ số 8)* `usage.cache_read_input_tokens`. Nêu model khi khai; API khác đọc ở §3.2.1 | Mới |
| **19** | `CAVE_FUEL_K` | cave | 1000 **fuel** của runtime Cave (wasmtime) | Cấp 2026-09-24 cho Dhost; chủ dự án chốt đơn vị. **`op_count = ⌈fuel_used / 1000⌉`, làm tròn lên MỖI JOB** — không gộp theo giao dịch hay theo lô, vì cách gộp do bên ký giao dịch chọn. `fuel_used = fuel_limit − fuel còn lại` do wasmtime đếm. **Job lỗi vẫn đếm**, vì chi phí đã tiêu rồi (cùng tiền lệ mã 11): hết fuel thì đếm trọn `fuel_limit`; quá hạn hoặc bẫy thì đếm số fuel đã tiêu tới lúc dừng. ⚠ Hôm nay Dhost **chưa** trả `fuel_used` ở nhánh lỗi — phải sửa trước khi nối giá. **Không phải mã COMPUTE chung** (§2.1): fuel chỉ so được trong cùng một bảng tính fuel của runtime. Đổi bản wasmtime mà cách tính fuel đổi theo thì phải cấp mã mới (RD-1). Lệch RD-3 có trần: tối đa 999 fuel mỗi job | Mới |
| **20** | `platform_fee_unit` | fee | 1 đơn vị phí = **10⁶ nanogic** (0,001 MAGIC) | Cấp 2026-10-09 theo đề nghị của MAGIC (một mã **dùng chung** cho phí của mọi nền tảng; chủ dự án chốt 2026-09-26 phí nền tảng định giá bằng MAGIC và đi qua ConsumeMAGIC — `ConsumeMAGIC/CONTRACT.md` §A). `op_count` = phí nền tảng chia cho 10⁶ nanogic; nền tảng tính mỗi khoản phí bằng nanogic; khoản nào không chẵn bội 10⁶ thì làm tròn lên theo luật dưới đây — luật chung cho **mọi** khoản đi mã 20, gồm phí theo đầu cây theo luật tạm ở dòng mã 21, phần trên giá mã 2 + mã 3 ở dòng `lineage.write` (§5) và phần chênh theo loài ở dòng mã 21. Một lượt — tức một redeemer tiêu thụ (`Consume` hoặc `ConsumeMany`) trên **một** input Engage; một giao dịch tiêu được nhiều input Engage, mỗi input một redeemer và một `op_count` riêng (`enforce_engagement` cộng trên mọi input Engage, `MagicLampEco/MAGIC@9181020e` `ConsumeMAGIC/onchain/validators/consume.ak`), nên mỗi input là một lượt — có nhiều khoản phí cùng đi mã 20 thì cộng các khoản (tính bằng nanogic) rồi mới chia cho 10⁶, làm tròn lên **một lần**. Chia các khoản ra nhiều lượt (nhiều input Engage, hay nhiều giao dịch) thì mỗi lượt làm tròn riêng; tổng `op_count` khi đó chỉ lớn hơn hoặc bằng, không nhỏ hơn, tổng làm tròn một lần, nên cách gộp do bên ký chọn không cho bên ký trả thiếu. Chiều ngược thì có: bên dựng giao dịch là bên thu phí thì chia các khoản ra n lượt thu thừa tới n − 1 đơn vị (tới (n − 1) · 10⁶ nanogic) so với làm tròn một lần, và không chốt nào trên chuỗi bắt được; bên trả tự kiểm bằng cách cộng các khoản trước khi ký — trong một lượt `op_type` tăng ngặt nên mỗi mã chỉ có một dòng (`valid_pairs` @ `MagicLampEco/MAGIC@9181020e` `ConsumeMAGIC/onchain/lib/magiclamp/consume/pricing.ak`). Bên thu phí đọc ở attribution và `beneficiary` của quỹ, **không** đọc ở số mã. ⚠ **Mã này không đo một tài nguyên**: đơn vị của nó là tiền. Đây là mã phí theo RD-10 (mã 21 là mã phí thứ hai — đơn vị của nó là đầu cây, cũng không phải tài nguyên). Đơn vị của nó đọc lại được trên giao dịch (RD-2; mức thoả chính thức của tám dòng cũ vẫn chưa đánh giá, §1), RD-3, RD-4 — nhưng vì vậy mà phải có hai ràng buộc riêng: **(a)** `base_price` của dòng này **là một phần định nghĩa đơn vị**, phải đúng bằng 10⁶ nanogic, và `demand_mult` phải đúng bằng `Q`; đổi một trong hai là đổi nghĩa của `op_count` (RD-1). Validator **đã ép cả hai** từ MagicLampEco/MAGIC#175 (gộp `d567d5d6`, 2026-10-10): `fixed_price_op_types = [7, platform_fee_op_type]` và `platform_fee_base_price = 1_000_000` lúc gộp; hôm nay đọc ở `platform_fee_op_type`, `platform_fee_base_price`, `fixed_price_op_types`, `base_price_pinned_if_unit` @ `MagicLampEco/MAGIC@9181020e` `ConsumeMAGIC/onchain/lib/magiclamp/consume/pricing.ak` (danh sách nay là `[7, anchor_op_type, platform_fee_op_type]`). ⚠ **Đính chính 2026-12-01**: bản trước ghi lần ép này *"chưa áp lên chuỗi tính đến 2026-10-31"* — sai so với sổ triển khai của MAGIC. Cụm Preprod đời 3 dựng 2026-10-10 từ `MAGIC@d3bfd6ad` (*"có mã 20 `platform_fee_unit` giá cố định"*, và `d3bfd6ad` chứa lần ép `d567d5d6`), với *"Bảng giá khởi tạo có dòng mã 20"* (`scripts/DEPLOYED.md` ▸ mục *Preprod — 2026-10-10 · cụm phục vụ ĐỜI 3* @ `MagicLampEco/MAGIC@9181020e`); bảng giá của script triển khai hiện hành cũng mang dòng này (`scripts/deploy/09_deploy_consume.ts` ▸ `priceParam`, cùng sha). Chỉ testnet; datum beacon đang sống chưa đọc trực tiếp. **Bên dùng**: OriLife-Core, khoá `tree.merge` (phí gộp hai hồ sơ cây trùng, quy ra đơn vị 10⁶ nanogic) — `TASK_OPS` @ `OriLifeTrace/OriLife-Core@f4d8b48f` `MasterIdentify/core/magic_ops.py`, vào main ở OriLife-Core#1240 (`93a0b22f`). Đổi nghĩa hay hệ số của mã này phải báo OriLife trước. **Bên dùng TẠM**: phí theo đầu cây trong lúc mã 21 chưa có dòng giá — luật tạm ở dòng mã 21. **(b)** Mã này chỉ mang **phần phí không phải tài nguyên**. Tài nguyên nào đã có mã thì phải khai ở mã của nó, không gộp vào dòng phí — nếu không, đây chính là khoản gộp mà RD-9 cấm | Đã vào script triển khai |
| **21** | `ENTITY_IDENTIFY` | entity | 1 **cây được định danh lần đầu** | Giữ chỗ số 21 từ 2026-12-01 (hoặc ngày mục ChangeLog công bố nó vào nhánh chính nếu muộn hơn — RD-1) theo đơn của MAGIC; quyết định của chủ dự án ngày 2026-11-07 theo lời chuyển lại trong đơn MAGIC cùng ngày (bản ghi gốc `[NEEDS-EVIDENCE]`): *"định danh sầu riêng dùng mã op mới, giá 2·10⁷ nanogic/cây"* — giá là việc của bảng giá MAGIC, sổ không ghim. **Phạm vi**: quyết định nêu **sầu riêng**. Sổ đặt đơn vị là **cây** — cách đọc của sổ, không phải chữ của quyết định: loài là phạm vi **dùng**, không đổi thứ được đếm (một cây là một cây), nên giới hạn theo loài là luật khai trên cùng đơn vị, nới hay siết không cần mã mới. Quả, lô, con vật thì đổi thứ được đếm — vì vậy hai bước nới không đối xứng. Chủ dự án có giới hạn mã 21 cho sầu riêng hay không: `[NEEDS-EVIDENCE]`; tới khi có chữ, nền tảng chỉ khai mã 21 cho sầu riêng. Đơn xin rộng hơn (*"cây, lô, con vật"*); áp mã này cho con vật, quả, lô: `[NEEDS-EVIDENCE]` — chưa có quyết định chủ dự án phủ tới đó, và RD-1 khoá nghĩa từ lúc công bố, nên mở rộng sau phải đi mã mới. `op_count` = số mã cây **khác nhau** được ghi vào sổ của nền tảng **lần đầu** trong lượt đó. Định danh lại, thêm góc ảnh, xác minh lại một cây đã có mã thì **không** đếm; retry cùng mã cây không cộng thêm (cùng luật chống đếm lặp với mã 2). Đếm theo **sổ của từng nền tảng**: một cây đăng ở hai nền tảng thì đếm 2 — đó là hành vi theo định nghĩa (mỗi nền tảng làm một lượt định danh của riêng nó), không phải lỗi đếm. Thao tác phả hệ trong `lineage.write` — kể cả tách và niêm lô — **không** khai mã 21 (§5 dòng `lineage.write`). **Mã phí theo RD-10.** Phép thử đã rút mã 5, 6 — *"nghiệp vụ hạ tầng bên tiêu thụ MAGIC chạy, hay sự kiện nghiệp vụ của nền tảng?"* — xếp mã 21 vào phía **sự kiện nghiệp vụ**: phần hạ tầng của lượt định danh (ảnh, neo, lưu, tính) đã có mã 1–4. Mã 20 không qua phép thử theo cùng cách: đơn vị của nó là tiền, không phải một sự kiện; nó là mã phí theo RD-10. Theo đúng phép thử đã rút mã 5, 6 (dòng mã 5: mã tả một sự kiện nghiệp vụ của nền tảng), mã 21 cũng không qua. Căn cứ duy nhất để mã 21 đứng là quyết định của chủ dự án đi **một mã op mới** (ngày 2026-11-07), cộng đường mã phí của RD-10 (phê duyệt RD-10: `[NEEDS-EVIDENCE]`). Xếp mã 21 vào danh sách mã phí của RD-10 là **phân loại của sổ** theo phép thử trên, không phải lời của chủ dự án. RD-10 là luật sổ đặt ngày 2026-12-01; chủ dự án duyệt hay chưa: `[NEEDS-EVIDENCE]`. Số 21 hôm nay chỉ **giữ chỗ**, chưa cấp chính thức. Theo RD-5 bước (2) mã phí được cấp số khi chủ dự án chốt, và chủ dự án chốt định danh sầu riêng đi một mã op mới ngày 2026-11-07. Trong kho này quyết định đó chỉ có ở dạng lời chuyển lại; bản ghi gốc `[NEEDS-EVIDENCE]`. Hai căn cứ (duyệt RD-10, bản ghi quyết định) đều chưa kiểm, nên số chỉ giữ chỗ: không bên nào nối khoá giá hay khai mã 21 cho tới khi cả hai có bằng chứng. Số đứng trên nhãn mã phí: bỏ RD-10 thì mã 21 bị rút như mã 5, 6, số để trống vĩnh viễn — nó không phải mã tài nguyên nên không có bước (1) để rơi về. Xét lại không đụng tới tiền: mã 21 chưa có dòng giá, nên chưa lượt nào khai được nó; cái mất nếu cấp số không đứng là một số bị giữ vĩnh viễn (RD-1). Lợi ích đo được so với dồn cùng số tiền vào mã 20 chỉ có một: `op_count` mã 21 đếm **số cây**, tách khỏi **số tiền** ở mã 20, nên đọc được số cây đã định danh mà không phải chia ngược từ tiền. Không phải lợi ích so giá giữa hai nền tảng: dòng giá mã 21 nằm ở bảng giá ConsumeMAGIC, không ở nền tảng, nên nền tảng không tự đặt giá mã 21. Các beacon giá trong một cụm có bị ép mang cùng dòng hay không: `[NEEDS-EVIDENCE]` — mã 21 không nằm trong `fixed_price_op_types` (`pricing.ak`), nên validator không ghim giá nó như mã 13, 20. **RD-2: thoả MỘT PHẦN.** Mã cây do chính bên bán tạo, nên đếm số mã khác nhau chỉ là đọc lại lời khai — cùng dạng cảm biến tự đếm ở mã 9 và nhãn "nóng" tự gắn ở §5 dòng *Lưu trữ NÓNG*. Lỗ cụ thể: tách một cây thành hai mã thì thu hai lần, phép đếm không bắt được. Lỗ này có trong vận hành thật: OriLife-Core có khoá `tree.merge` để gộp hai hồ sơ cây trùng (`TASK_OPS` @ `OriLifeTrace/OriLife-Core@f4d8b48f` `MasterIdentify/core/magic_ops.py`). Điều kiện để thoả: (i) mã cây là **băm của bản ghi định danh**, bản ghi đó neo bằng mã 2 trong cùng lượt, để bên thứ ba tải lại và tính lại mã — chặn mã bịa không có bản ghi. Mã cây cố định từ bản ghi định danh **đầu tiên**: lượt định danh lại, thêm góc ảnh tham chiếu mã đó, không băm bản ghi mới thành mã mới. Phép băm chạy trên dạng chuẩn hoá của bản ghi, **loại** trường thời gian và mọi trường có thứ tự không tất định; hoặc retry phải gửi lại **đúng** bản ghi đã băm, cùng byte. Không vậy thì retry ra băm mới, tức mã cây mới, và bị đếm thêm — trái luật "retry không cộng thêm" ở trên; (ii) bản ghi mang đủ dữ liệu (vd vector nhúng) để bên thứ ba dò được hai bản ghi cùng một cây. Có (i) mà thiếu (ii) thì vẫn chỉ thoả một phần. **RD-5: CHƯA đủ**, bước (2) (§1) — chưa có mã đếm đã đẩy kèm bài kiểm, chưa có mẫu số đo. Số đang **giữ chỗ**; chưa được mang **dòng giá** hay **khoá giá** cho tới khi đủ (a)(b). Dòng giá còn bị **RD-2** chặn: RD-2 chặn ở bước dòng giá cho mọi mã (§1), và mã này mới thoả một phần (ở trên). **Luật TẠM — chừng nào datum của beacon giá mà lượt dùng chưa có dòng mã 21**: không nền tảng nào khai `op_type` 21 trong vector. Validator từ chối mã không có dòng giá: `expect Some(required) = pricing.required_for(pp, op_type, op_count)` trong `consume_charge`, nhánh `ConsumeMany` cũng `expect Some(..)` qua `required_for_pairs` (`MagicLampEco/MAGIC@9181020e` `ConsumeMAGIC/onchain/validators/consume.ak`). Phí theo đầu cây trong thời gian đó, nếu thu, đi **mã 20** với `op_count` = (phí theo đầu cây của lượt, tính bằng nanogic, theo bảng giá MAGIC) ÷ `base_price` của mã 20 (10⁶ nanogic, phần định nghĩa đơn vị của mã 20), **làm tròn lên**. Lượt có khoản phí khác cũng đi mã 20 thì cộng mọi khoản trước khi chia, làm tròn lên một lần (dòng mã 20). Luật tạm không vá lỗ tách cây ở RD-2 trên: tách một cây thành hai mã thì lượt khai 40 đơn vị mã 20 thay vì 20 (ở giá ví dụ dưới), và không chốt nào trên chuỗi hay trong sổ này bắt được — `op_count` mã 20 là số tiền, validator không biết số cây. Trong thời gian tạm, bên mua chỉ có phép đối chiếu của chính mình (đếm cây thật nhận được); luật tạm chỉ quy định cách tính, không phải phép kiểm. Ví dụ, không phải luật: với giá chủ dự án chốt hôm nay, 2·10⁷ nanogic/cây, thương đó là 20 cho mỗi cây. Giá đổi ở bảng giá MAGIC thì `op_count` đổi theo, sổ không sửa. Đây là TẠM. **Mốc chuyển — tính theo từng beacon giá, đọc trên chuỗi**: lượt dùng beacon giá nào mà datum của beacon đó có dòng mã 21 thì phí theo đầu cây đi mã 21 và bỏ phần này khỏi mã 20; beacon chưa có dòng thì vẫn đi mã 20. Có dòng trong script triển khai **không** đủ: validator tra dòng trong datum beacon đang sống (`consume_charge` ở trên), và một cụm có nhiều beacon giá (`scripts/DEPLOYED.md` @ `MagicLampEco/MAGIC@9181020e`: cụm Preprod gen 10 có sáu mục `price_beacon_utxo` — ba của đời v7, ba của đời v8, mỗi bản consume một mục, RD-6; mốc chuyển đọc riêng từng beacon trong đó). **Ai thi hành chốt RD-2, RD-5 ở bước dòng giá**: không có chốt máy. Dòng giá do bên giữ khoá bảng giá ConsumeMAGIC thêm; sổ này không giữ khoá giá (§4), nên chỉ ghi được một dòng thêm khi chưa đủ điều kiện là vi phạm RD-2/RD-5, không chặn được nó. Chốt này chỉ là lời khai, không phải cổng. Mốc chuyển vẫn theo datum, vì nền tảng khai theo thứ validator nhận — nhưng chỉ khi số 21 đã cấp chính thức. Số 21 còn giữ chỗ mà datum đã mang dòng mã 21 (dòng ghi trái luật, xem trên) thì luật giữ chỗ thắng: dòng đó không phải mốc chuyển, nền tảng vẫn khai phần phí này ở mã 20. Qua mốc, phần phí này đổi từ giá cố định (mã 20 nằm trong `fixed_price_op_types`) sang giá co giãn (mã 21 không nằm trong tập đó), tức hệ số cầu bắt đầu áp lên nó. Đó là **lệch** so với quyết định 2026-11-07, vốn nêu một giá cố định 2·10⁷ nanogic/cây: qua mốc, phí mỗi cây thực trả là `base_price` nhân hệ số cầu, trôi theo cầu. Giữ đúng giá cố định thì mã 21 phải vào `fixed_price_op_types` — đổi mã on-chain của ConsumeMAGIC; đó là quyết định của chủ dự án, chưa có. Sổ ghi lệch này, không tự chọn bên nào. Trong thời gian tạm thì **mất** lợi ích đếm cây nêu trên: `op_count` mã 20 đếm tiền, không đếm cây, nên số cây phải chia ngược từ tiền, và lẫn với phí khác đi mã 20 cùng lượt. **RD-4 — điều kiện cấp, không phải chú thích**: mã này **chỉ mang phần phí theo đầu cây**, không mang tài nguyên. Ảnh, neo, lưu, tính của lượt định danh khai ở mã 1, 2, 3, 4; vector của một lượt định danh cây là **{1, 2, 3, 4, 21}**, mã 2 chỉ khi lượt neo bản ghi (cuối dòng này) — sau mốc chuyển; trong thời gian tạm là {1, 2, 3, 4, 20} (luật tạm ở trên). Mã 13 cho **chính đối tượng vừa định danh** không có trong vector của lượt định danh: lúc đó phần tích luỹ của đối tượng đó là 0. Đối tượng lưu lớn hơn 64 KiB, hoặc giữ quá khoảng mà giá mã 3 đã gồm (1024 ngày), thì phần byte·giờ vượt đi mã 13 ở **lượt lưu định kỳ** về sau — lượt bên lưu khai cho thời gian đã giữ, tách khỏi lượt định danh (luật khai: lượt định danh không mang mã 13; phần lưu của mọi đối tượng cùng cặp, kể cả đối tượng khác, khai ở lượt lưu định kỳ) — và chỉ ở lượt mà phần nguyên của tích luỹ của cặp (nền tảng, Engage) tăng ít nhất 1 (`op_count >= 1`; cách tính ở dòng mã 13; luật loại trừ ở dòng mã 3). Gộp tài nguyên vào dòng này thì nó thành đúng "1 task" mà RD-4 cấm, và là khoản gộp mà RD-9 cấm — cùng ràng buộc (b) của mã 20. ⚠ Cửa đăng ký cây hôm nay chưa mang mã 2 và chưa mang mã 21: `TASK_OPS["tree.register"]` là `{OP_IMAGE, OP_STORAGE, OP_COMPUTE}` = {1, 3, 4} (cùng tệp, cùng sha); `OP_CID` chỉ có ở `tree.anchor` (neo mốc dòng thời gian, sự kiện, vườn) và `lineage.write` — không cửa nào neo bản ghi định danh. Tức cửa này **chưa đáp điều kiện (i) của RD-2** ở trên. Đó không phải lỗi khai vector: RD-9 chỉ đòi khai tài nguyên thật bị dùng, nên mã 2 chỉ khai khi lượt thật sự neo bản ghi. (`animal.enroll`, `fruit.register` cùng dạng {1, 3, 4}, nhưng nằm ngoài phạm vi mã 21 ở trên.) Khi phạm vi mã 21 được nới cho loài khác, nền tảng muốn giá khác theo loài thì phần chênh **dương** đi mã 20. Tới lúc nới, phí theo đầu cây cho loài khác sầu riêng, nếu thu, đi **mã 20** cả trước lẫn sau mốc chuyển — cùng cách tính của luật tạm ở trên — không đi mã 21. Phần chênh **âm** — giá thấp hơn dòng mã 21 — **không** đi được mã 20: `op_count` không âm (`op_count >= 1` ở `pricing.ak` và `consume.ak` @ `MagicLampEco/MAGIC@9181020e`), nên sổ hôm nay không có đường cho giá thấp hơn dòng chung. Lớp **`entity`** là lớp mới vì không lớp sẵn có nào tả "một thực thể": `identity` là thao tác vòng đời DID (mã 7, 8), `fee` là đơn vị tiền (mã 20). Đó là lý do **phân loại**, không phải lý do giá — đoạn ngay dưới bảng | **Giữ chỗ** số 21 (mã phí theo RD-10); cấp chính thức khi RD-10 được duyệt và bản ghi quyết định 2026-11-07 có trong kho, cả hai `[NEEDS-EVIDENCE]` — RD-10 bị bác: hệ quả ghi ở RD-10; chưa đủ RD-5 bước (2), RD-2 thoả một phần; chưa có dòng giá — chưa khai được, phí đi mã 20 theo luật tạm |

Lớp (`class`) là nhãn **phân loại** của sổ. Bản trước của đoạn này ghi lớp là khoá của hệ số cầu
per-platform per-class (PC-5, bản nháp cơ chế phí), nên hai `op_type` cùng lớp thì cùng chịu một hệ
số cầu. Bảng giá on-chain hôm nay **không** đi theo câu đó: `demand_mult` là trường của từng dòng
`OpPrice` (chú thích đầu tệp và `priceParam` của `scripts/deploy/09_deploy_consume.ts` @
`MagicLampEco/MAGIC@9181020e`; `CC-LOAD-COUNT-UNIT`), và cùng một lớp đã có dòng giá cố định cạnh
dòng co giãn — `identity`: mã 7 cố định, mã 8 co giãn; `storage`: mã 13 cố định, mã 3 co giãn
(`fixed_price_op_types`, `pricing.ak`, cùng sha). PC-5 có còn dùng lớp làm khoá hay không:
[NEEDS-EVIDENCE] — sổ này chưa đo bản PC-5 đang hiệu lực.

### 2.1 Vì sao **không** có mã cho COMPUTE

Đây là quyết định, không phải sót.

`LampNet` đang định giá compute theo `task-unit`: `BASE_PRICE_COMPUTE = 10` µLAMP mỗi task-unit
(`LampNetCloud/lampnet-hivemind/lampnet-reward/src/types.rs:354`), và task-unit lấy từ
`ComputeEvidence.task_units` do quorum Splash ký (`.../src/metering.rs:168-178` — cổng quorum ở `:171-172`, ngưỡng `THETA_MIN_COMPUTE_TASKS` ở `:174`). Nhưng **không có
định nghĩa vật lý nào cho 1 task-unit** trong repo đó — nó là con số quorum đồng ý với nhau.

`OriLife` cũng có "compute", nhưng ở đó nó là **tỉ lệ chia bps** của tổng phí
(`OriLifeTrace/orilife-fee/src/params.ts:38`, `compute = 3500`), không phải kết quả đo.

`TigerAgent` AaaS liệt `per-compute-unit` như một `PricingSpec.unit`
(`TigerAgent/Specs/private/agent-as-a-service/AaaS-3-reward-as-service.md:132`), cũng không định nghĩa.

Ba hệ, ba nghĩa, **không so được với nhau**. Cấp một mã `COMPUTE` chung lúc này chỉ tạo ảo giác so
được: hai platform khai cùng mã, người mua tưởng cùng thứ, thực ra không. Vi phạm RD-4 và RD-5.

#### 2.1.1 Rà lại 2026-09-02 — kết luận giữ nguyên, **lý do thì sai**

Bản v0.2 viết: *"Việc phải làm trước khi cấp mã: chốt một đơn vị đơn thứ nguyên đo được — ứng viên
là vCPU·giây ở tần số chuẩn hoá, và GPU tách riêng thành mã khác."*

**Việc đó đã xong rồi, từ trước khi tệp này được viết.** `TaskReceipt.NodeMetrics` của Splash định
nghĩa sẵn chín trường, đơn thứ nguyên và cộng được (`Splash/Spec/Splash/Splash-Math.md:685-693`),
kèm bảng đơn vị ở `:1767-1775`:

| Trường | Đơn vị | Nghĩa |
|---|---|---|
| `gpu_seconds` | GPU·s | wall-clock GPU active |
| `cpu_seconds` | CPU·s | wall-clock CPU active |
| `vram_gb_seconds` · `ram_gb_seconds` | GB·s | tích phân dung lượng cấp phát theo thời gian |
| `flops_fp16` · `flops_fp8` | TFLOP · TOP | phép tính theo độ chính xác, **đã tách sẵn** |
| `energy_wh` | Wh | năng lượng tiêu thụ |

Đây đúng là thứ §2.1 đang chờ, và nó tách GPU khỏi CPU sẵn. Nên **cái thiếu không phải tên đơn
vị.**

**Cái thiếu là RD-2 trên chính con số đó** — và trong mã thật, hai đường đang mỗi đường giữ một
nửa, chưa đường nào giữ cả hai:

| Đường | Có gì | Thiếu gì |
|---|---|---|
| `task_units` (đường đang tính thưởng thật) | Chữ ký quorum Ed25519 **thật**, verify **fail-closed**: thiếu khoá thì compute reward về 0, không phải bỏ qua (`lampnet-hivemind/lampnet-reward/src/metering.rs:163-180`; `lampnet-hivemind/lampnet-splash/src/quorum.rs:38-48`) | Con số được ký **không có định nghĩa vật lý nào**. Đo: `command grep -rn "task_unit" Splash/ Splash-MathFormal/` → **0 dòng**. Tức nhánh đặc tả sinh ra `TaskReceipt` chưa bao giờ nhắc tới đơn vị mà nhánh tính thưởng đang dùng |
| `gpu_seconds` / `cpu_seconds` | Nghĩa vật lý rõ, đơn thứ nguyên, cộng được | **Chưa có mã nào thu thập**. Đo: `command grep -rn "gpu_seconds\|cpu_seconds" --include="*.rs" Splash/` → **0 dòng** |
| Cave `actual_gpu_cycles` | Đọc bộ đếm phần cứng thật (`MathSpecs/Cave-Math.md:483-491`) | Đọc **trên chính node thực thi** — bên bán tự đo mình. Cơ chế đối chứng `k_ref` kiểm **kết quả đúng/sai**, không đo lại chu kỳ GPU |

Chính mã của LampNet nói ra loại lỗi này gọn hơn tệp này nói được —
`lampnet-hivemind/lampnet-join/src/attestation.rs:28-33`, về bốn trường phần cứng đã được ký kín:

> *"ký kín 4 trường `hw_*` chỉ chặn NGƯỜI KHÁC sửa trên đường truyền. Nó **không** chặn chính thiết
> bị tự khai số giả — chữ ký chỉ chứng minh "ai nói", không chứng minh "nói thật"."*

⟹ **Điều kiện mở khoá được viết lại**: không phải "chốt đơn vị" (đã chốt), mà là **nối chữ ký quorum
đang chạy thật vào đúng các trường vật lý đã có sẵn trong `TaskReceipt`**, thay vì ký lên
`task_units` mù. Đó là việc nối dây giữa hai thứ đều đã tồn tại — không phải phát minh đơn vị mới.

⚠ Và nói trước một lập luận nghe rất hợp lý nhưng sai, vì nó sẽ được nêu ra: *"đơn vị đã định nghĩa
rồi, vậy cấp mã đi."* Không. RD-5 đòi **có cách đo**, không đòi **có tên gọi**. Một đơn vị định
nghĩa đẹp trong đặc tả mà không ai thu thập được thì cấp mã cho nó chính là "cấp giấy phép định giá
một đơn vị không tồn tại" — đúng câu RD-5 sinh ra để chặn.

### 2.2 Ba mã của v0.2 không đứng được trước module thật — thu hồi hai, treo một

v0.2 cấp mười mã mới, đánh số 3–12 (sáu trong đó nay mang số 13–18 — §2). Bảy mã dựng từ phép đo có
thật. **Ba mã còn lại — 10, 11, 12, và ba số này KHÔNG đổi — thì
không**: chúng được suy ra từ chỗ *"hệ này chắc phải bán thứ đó"*, và lượt rà 2026-09-02 mở đúng ba
module ấy ra thì cả ba đều không đỡ nổi định nghĩa.

Chỗ này được phép sửa, và phải nói rõ vì sao: **RD-1 khoá nghĩa của mã ĐANG LƯU HÀNH**, mà theo
khối 🔴 ở đầu §2 thì **chưa mã nào lưu hành** — `MAGIC/ConsumeMAGIC/EXEC.md:218-220` xác nhận chưa
có giao dịch Consume nào submit thật. Thu hồi bây giờ tốn 0 giao dịch; để tới sau lần submit đầu
thì vĩnh viễn không sửa được.

**Mở rộng RD-1 — số đã thu hồi KHÔNG tái dùng.** Mã 10 và 12 chết vĩnh viễn ở đúng số đó. Cấp lại
số 12 cho một tài nguyên khác thì mọi bên tích hợp còn giữ bảng cũ sẽ tính đúng công thức trên sai
đại lượng, và **không phép đo nào kêu** — đúng thứ RD-1 sinh ra để chặn.

#### Mã 10 `IDENTITY_RESOLVE` — thu hồi: đặt sai chỗ có tiền

PhoenixKey **không** thu phí phân giải DID. Bảng phí đầy đủ (`PhoenixKeyDID/PhoenixKey-Specs/PhoenixKey-Math.md:3512-3524`)
liệt mười ba thao tác chịu phí — `create_person_did` (=0, ưu đãi ra mắt) · `create_non_person_did` ·
`rotate` · `transfer_service` · `update_guardians` · bốn mức `init_recovery` · `cancel_recovery` ·
`finalize_recovery` · `mint_magic` · `issue_vc_anchor` — và **không dòng nào tên "resolve"**. Chú
thích ngay trên bảng (`:3505`) xếp resolve vào nhóm đọc thuần: *"All interactions are pull-based
(resolve) or push-based (sign)"*.

⟹ mã 10 đang đo một lời gọi đọc miễn phí. Thứ có tiền là **thao tác vòng đời DID**, và mỗi thao tác
là một giao dịch on-chain rời rạc — cùng hình dạng đo với mã 2, tức bên thứ ba xác nhận được bằng
chính chuỗi. Ghi vào §5 làm ứng viên, **không cấp mã ngay**: cần chốt trước là tách theo loại thao
tác hay gộp một mã, mà lệch giá giữa `update_guardians` (0,5 ADA) và `transfer_service` (5 ADA) là
**10×** — gộp một mã là vi phạm RD-4 ngay từ dòng đầu.

#### Mã 11 `VERIFY_PROOF` — treo: vi phạm RD-4, và VeData đã tự vá đúng lỗi này ở chỗ khác

`VeDataIO/Specs` ▸ `VeData-Metering-Feat-Spec.md` §3.7 (đọc ở v0.6.0 @ `316c98e`; các trích dẫn khác
của tệp này trong mục cũng ở bản đó) gộp **ba** phép kiểm khác chi phí xa nhau vào một giá
`query_resolve` = 548 nanogic: *"verify Merkle proof (MMR/SMT/Lazy-MMR …) + verify Mithril
stake-quorum certificate + D9 privacy gate"*.

Và phạm vi gộp còn rộng hơn ba thứ đó — chính VeData nói ra ở mục kế bên, khi giải thích vì sao
`zk_proof` được tách thành một dịch vụ riêng (§3.8):

> *"chi phí verify nằm trong `query_resolve`, chi phí **sinh** tách riêng ở đây."*

⟹ ranh giới VeData đang cắt là **sinh** proof so với **kiểm** proof, chứ không phải nặng so với nhẹ.
Mọi phép kiểm — từ một chữ ký Merkle tới một chứng minh zero-knowledge — cùng nằm trong đúng một
dòng giá. Đó chính xác là điều mã 11 sẽ chép lại nếu giữ nguyên "1 chứng minh đã kiểm".

Điều làm ca này **chắc chắn** chứ không phải suy đoán: **chính VeData đã vá đúng lớp lỗi này một
lần rồi.** Bảng dịch vụ của họ tách `mosaic_anchor_cid` (neo theo lô, 27_398 nanogic) khỏi
`immediate_anchor_cid` (neo tức thì, 684_950 nanogic). Lý do ghi ở khối `[I1]` (§3.2) và §3.3a: neo tức
thì tốn 195_313 lovelace mỗi CID, lô đầy 69 bản ghi tốn 7_602. Lệch **khoảng 25 lần** thì họ tách; cùng
đội, cùng bảng, phép verify vẫn còn gộp. (Tách thành hai **dịch vụ** không có nghĩa là hai mã CID: phần
chênh đo bằng đơn vị nào thì xem dòng *Giao dịch neo riêng* ở §5.)

⟹ mã 11 **giữ số nhưng không dùng được** cho tới khi tách theo hệ chứng minh. Registry không tự
chốt cách tách — đó là việc của VeData, và họ đã có sẵn tiền lệ của chính mình để noi theo.

#### Mã 12 `MESSAGE_DELIVERED` — thu hồi, và vì lý do nặng hơn dự đoán

Dự đoán khi rà là *"chắc ProofChat chỉ có ACK hạ tầng, chưa có biên nhận ký bằng khoá người nhận"*.
Thực tế nặng hơn: **cả đường ACK cũng chưa sống.** Hai phép đo, cùng chiều:

1. `command grep -rn "markDelivered" --include="*.ts" BE/src/ | grep -v "\.spec\."` trả về đúng
   **một** dòng — `BE/src/modules/messages/messages.service.ts:361`, tức **chính định nghĩa hàm**.
   Không nơi nào gọi nó.
2. Khối xử lý sự kiện `message.delivered` bị **chú thích chết nguyên khối**, kèm đúng một dòng
   `// TODO: Implement delivery confirmation logic`
   (`ProofChat/BE/src/modules/queue/message-processor.service.ts:190-219`).

⚠ Ghi lại vì nó suýt lọt: một lượt rà đọc thấy bảng `message_delivery_status` có thật trong lược đồ
và có mã ghi vào nó, rồi kết luận đường này **đang chạy**. Cả hai vế đều đúng — bảng có thật, hàm
ghi có thật — nhưng **không ai gọi hàm đó**. "Có mã làm việc X" và "X có xảy ra" là hai mệnh đề khác
nhau, và phép grep phân biệt được chúng chỉ khi đếm **nơi gọi**, không đếm nơi định nghĩa.

⟹ RD-5, không phải RD-2. Điều kiện mở khoá có **hai** bước, và làm mỗi bước một thì vẫn hỏng: (1)
nối lại đường gọi `markDelivered` cho nó sống; (2) thêm chữ ký bằng khoá riêng của **người nhận**.
Chỉ làm (1) thì được một ACK do hạ tầng bên bán tự sinh — vẫn vi phạm RD-2, cùng dạng với cảm biến
tự đếm ở mã 9.

⚠ **Bài học chung của ba ca, đắt hơn cả ba mã cộng lại.** Tám mã sống đều dựng từ *"đã thấy chỗ này
đo cái gì"*. Ba mã chết đều dựng từ *"hệ này hẳn phải bán cái gì"*. Hai lối làm ra hai thứ trông
giống hệt nhau trên trang giấy — cùng có tên, có lớp, có đơn vị, có quy ước đo viết rất kỹ — và
**không phép đo hình thức nào phân biệt được**. Chỉ mở module ra mới biết. Từ v0.3, một mã đề xuất
phải kèm neo `file:line` tới chỗ **module thật đang đếm đại lượng đó**, không phải tới chỗ nó được
mô tả.

---

## 3. Đối chiếu các hệ — bốn xung đột đo được

> v0.2 đối chiếu **bốn** hệ (LampNet · OriLife · AladinWork · TigerAgent) và tìm ra ba xung đột.
> v0.3 rà thêm **Dhost · Cave · Cnode · Splash · PhoenixKey · VeData/Glint · ProofChat · DecenPage ·
> Loom · CheckFarm · AffiSo**, thêm một xung đột (§3.5) và hai nghĩa `epoch` (§3.4). Bảng §3.1 dưới
> đây vẫn là bảng của v0.2 — các hệ mới nằm ở §2.2 và §5, vì phần lớn phát hiện của lượt sau là
> *"chưa đo được"*, không phải *"đo khác nhau"*.

Bảng dưới không phải khảo sát cho vui: mỗi dòng "lệch" là một chỗ hai dịch vụ đang khai cùng một
chữ mà ra hai con số khác nghĩa.

### 3.1 Bảng hiện trạng

| Hệ | Tài nguyên đo **thật** trong mã | Neo | Khớp từ điển? |
|---|---|---|---|
| **LampNet** | storage theo byte + PoR bond | `lampnet-reward/src/metering.rs:120-159` | Khớp mã **13** sau khi chốt GiB (§3.3) |
| | compute theo `task_units` + quorum Splash | `.../metering.rs:163-178` | **Không có mã** — §2.1 |
| | bandwidth | — | **Chưa đo được**: chỉ có đặc tả `LampNetCloud/Specs/Beam/Beam-Math.md:100-151`, không có module. Chính tài liệu kinh tế tự nhận "dung lượng neo được; lưu lượng thì không" (`Dhost/Specs/05-Economics.md:121-125`) |
| | sensing (Probe) | — | **Chưa đo được**: có khai báo `LampNetCloud/Specs/ResourceBudget.md:46-48`, không có mã reward |
| **OriLife** | phí theo tác vụ (9 loại, base USD) | `orilife-fee/src/tasks.ts:29-75` | Là **service**, không phải resource — phải phân rã, §4 |
| | storage/compute/bandwidth | `orilife-fee/src/params.ts:35-40` | **Không phải metering**: là tỉ lệ chia bps cố định của tổng phí, không đo tiêu thụ từng người |
| | anchor theo tier | `orilife-fee/src/tasks.ts` (`defaultAnchorTier`) | Khớp mã **2** |
| **AladinWork** | token LLM, **tách 4 loại** + USD thật | `Core/budget.js:470-472` | Khớp mã **15–18** |
| | phí job (nullifier chống thu 2 lần) | `Core/fee-snapshot.js` | Là **service**, §4 |
| **TigerAgent** | token LLM, **cộng gộp 4 loại thành 1** | `start_run` (đoạn đọc `usage` rồi gọi `accounts.add_usage`) trong `Runtime/crates/tiger-console/src/main.rs` @ `TigerAgent/Runtime@03aca73` | **Lệch** — §3.2 |
| | số phiên chạy đồng thời | trần `MAX_CONCURRENT` / `MAX_CONCURRENT_USER` (`runslots::RunSlots`) trong `.../main.rs` @ `03aca73` | Không phải tài nguyên tính phí: là trần bảo vệ hạ tầng |

### 3.2 Xung đột 1 — token LLM: một hệ tách, một hệ gộp

Hai hệ đọc **cùng một khung `result`** của **cùng một CLI**, ra hai con số khác nghĩa:

- `AladinWork/Core/budget.js:470-472` giữ riêng bốn trường: `inputTokens`, `outputTokens`,
  `cacheCreationTokens`, `cacheReadTokens`, kèm `costUsd`.
- `start_run` trong `TigerAgent/Runtime/crates/tiger-console/src/main.rs` @ `TigerAgent/Runtime@03aca73` cộng thẳng cả bốn
  trước khi gọi `accounts.add_usage`:
  `g("input_tokens") + g("output_tokens") + g("cache_creation_input_tokens") + g("cache_read_input_tokens")`.

Bốn loại token này **không cùng giá** — token đọc-cache rẻ hơn token đầu vào mới nhiều lần
(bảng giá nhà cung cấp: `TigerAgent/Bench/research/04-benchmark-pricing.md:19` — Gemini *"cache read
= 10% giá input"*; `:52` — Anthropic Fable 5 *"cache read ~0.1x"*). Cộng gộp là
phép cộng táo với cam: con số gộp **không quy ra tiền được**.

Với mục đích riêng của TigerAgent thì không sai — nó dùng số gộp để so với **trần** tự đặt
(`Account::token_limit` — trần token mỗi cửa sổ 5 giờ — và `Account::weekly_limit` — trần token mỗi tuần — trong `crates/tiger-console/src/accounts.rs` @ `TigerAgent/Runtime@84e8ff1`), mà trần thì đếm gộp cũng được. Cái sai chỉ xuất hiện khi con số đó bước ra
ngoài để so với hệ khác.

**Chốt:** từ điển cấp **bốn mã riêng** (15, 16, 17, 18), không cấp mã gộp. Hệ nào chỉ cần trần thì cứ
cộng nội bộ; nhưng khi khai ra hệ, phải khai bốn số.

#### 3.2.1 Bốn mã đếm token thô, và một vector chỉ nói về một model

Giá mỗi token lệch nhau nhiều chục lần giữa các model, còn bốn mã 15–18 không có chiều model. Sổ xử như sau:

- **Nghĩa của bốn mã giữ nguyên: số token thô.** Sổ không đổi đơn vị thành "token quy đổi theo một model
  tham chiếu". Tỷ lệ quy đổi là tỷ lệ **giá**, nên mỗi lần một nhà cung cấp đổi giá thì cùng một lượt gọi
  ra `op_count` khác: nghĩa của mã đổi theo bảng giá (RD-1). Số đã nhân tỷ lệ giá là một số tiền viết
  dưới tên token, không còn là lượng tài nguyên (§0).
- **Luật khai vector.** Vector mang mã 15–18 phải nêu model đã chạy ở trường `model` cạnh `service_id` (§4),
  dạng `<nhà cung cấp>/<tên và phiên bản model>`. Dịch vụ dùng nhiều model thì khai nhiều vector cùng
  `service_id`, mỗi model một vector: mỗi model tách từ theo cách riêng, nên token của hai model không cộng
  được với nhau (RD-3). So lượng chỉ có nghĩa khi hai vector cùng model. Hồ sơ đăng ký chưa có ô khai vector
  (§6 mục 4), nên luật này có hiệu lực cùng lúc với ô đó; trước lúc ấy chưa hồ sơ nào bị coi là khai thiếu.
- **Làm tròn về 1000 token: chưa chốt.** Làm tròn lên ở từng vector thì hai model, mỗi model 300 token, ra 2
  đơn vị cho 600 token thật; làm tròn xuống thì ra 0. Trong một lượt `op_type` tăng ngặt (`valid_pairs`, dòng mã 20), nên hai
  model cũng không có hai dòng cùng mã. Hai điểm này phải chốt trước khi bốn mã xin dòng giá (RD-5).
- **Đọc `usage` của nhà cung cấp khác.** Tên trường ở §2 là của API Anthropic, nơi `input_tokens` không gồm
  phần đệm. Hai API sau gộp phần đệm vào số đầu vào, nên phải trừ ra trước khi khai mã 15; không trừ thì
  phần đó bị đếm hai lần. Đọc trên tài liệu của nhà cung cấp, 2027-01-01:

  | API | Mã 15 | Mã 16 | Mã 17 | Mã 18 |
  |---|---|---|---|---|
  | OpenAI Responses | `input_tokens − input_tokens_details.cached_tokens − input_tokens_details.cache_write_tokens` | `output_tokens` | `input_tokens_details.cache_write_tokens`, có model không báo | `input_tokens_details.cached_tokens` |
  | Gemini | `promptTokenCount − cachedContentTokenCount + toolUsePromptTokenCount` | `candidatesTokenCount + thoughtsTokenCount` | đệm tạo bằng lệnh riêng: `usageMetadata.totalTokenCount` của `CachedContent`; đệm ngầm: không báo | `cachedContentTokenCount` |

  Nguồn: [OpenAI, prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching) ·
  [Gemini, `UsageMetadata`](https://aistudio.google.com/api-reference/generate-content) ·
  [Gemini, `CachedContent`](https://aistudio.google.com/api-reference/caching). Trừ ô `CachedContent`, mọi trường ở
  bảng nằm trong `usage` (OpenAI) hoặc `usageMetadata` của lượt sinh nội dung (Gemini). Ở Gemini, `promptTokenCount`,
  `toolUsePromptTokenCount`, `candidatesTokenCount` và `thoughtsTokenCount` không chồng nhau, vì tài liệu ghi
  `totalTokenCount` là tổng của bốn số đó; `promptTokenCount` đã gồm phần đệm.
- **Loại token API không báo.** `unreported` (§4) xét trên cả vector, tức một dịch vụ với một model: ghi mã vào đó khi
  có phần lượng của mã mà API không báo. Trường vắng thì coi bằng 0 trong phép trừ ở mã 15, nên phần ghi đệm không
  được báo nằm lại trong số của mã 15. Mã được báo một phần thì vừa có dòng, chỉ gồm phần được báo, vừa có tên trong
  `unreported`: ví dụ mã 17 của dịch vụ dùng cả đệm ngầm lẫn đệm tạo bằng lệnh riêng của Gemini. Mã vắng dòng và
  không có trong `unreported` nghĩa là số đơn vị sau làm tròn bằng 0.
- **Đệm Gemini tạo bằng lệnh riêng** không nằm trong số đầu vào của lượt sinh nội dung, nên bỏ nó khỏi mã 17 là khai
  thiếu. Khai một lần, ở vector của dịch vụ đã gọi lệnh tạo; dịch vụ khác đọc lại đệm đó chỉ khai mã 18. Phí giữ đệm
  theo thời gian chưa có mã nào nhận.
- **Mã khác 15–18 khi có nhiều vector.** Lượng của mã đó chỉ khai ở một vector của `service_id`, không lặp lại ở
  vector của model khác: cộng các vector phải ra đúng lượng của cả dịch vụ.

Thu tiền theo từng model là một việc khác với đo. Đơn vị cho việc đó chưa có mã: §5, dòng *Phí gọi model theo
bảng giá từng model*.

### 3.3 Xung đột 2 — GiB hay GB: lệch 7,4%

`LampNet` đặt `BYTES_PER_GIB = 1_073_741_824` (= 2^30, đúng GiB) tại `types.rs:349`, và
`BASE_PRICE_STORAGE` chú thích "µLAMP / GiB-epoch" (`types.rs:351`). Chú thích ngay trên nó cũng viết
đúng: *"`MAX_METERED_BYTES_NEWBIE` = 10 × 2^30 (10 GiB)"* (`types.rs:348`). Nhưng chính dòng khai hằng
số ghi `MAX_METERED_BYTES_NEWBIE: u64 = 10_737_418_240; // 10 GB` (`types.rs:362`) — con số **đúng**
(10 × 2^30) nhưng chú thích cuối dòng viết **"GB"**, ngược với chú thích cách đó 14 dòng.

Số đúng, chữ sai. Đây là loại lệch sống sót rất lâu vì không có test nào bắt được chữ trong chú
thích. Nó chỉ nổ khi một hệ khác đọc chữ "GB" rồi cài `10^9` — sai **7,4%** ở mọi hoá đơn.

**Chốt:** mã **13** và **14** dùng **GiB = 2^30**, viết đúng chữ "GiB". Đề nghị LampNet sửa chú thích
`types.rs:362` cho khớp `:348` (đề nghị, không phải yêu cầu — repo đó không thuộc quyền sửa của
Registry).

### 3.4 Xung đột 3 — "epoch" mang **sáu** nghĩa, và đã trả giá hai lần

Ba nghĩa dưới đây là bản v0.2; **ba nghĩa nữa** tìm được 2026-09-02, ghi ở cuối mục. Nghĩa thứ tư
là ca nặng nhất, vì hai nghĩa nằm trong cùng một tệp.

| Nghĩa | Độ dài | Mốc gốc | Neo |
|---|---|---|---|
| Epoch **Cardano** | 5 ngày | mốc riêng của chuỗi | thứ người đọc **mặc định tưởng** khi thấy chữ này trong một repo Cardano |
| **Ô 5 ngày kể từ mốc UNIX** — nghĩa thật của `created_epoch` | 5 ngày | `posix_ms / 432_000_000` | `onchain/lib/magiclamp/registry/util.ak ▸ ms_per_time_bucket` (`ms_per_time_bucket = 432_000_000`) |
| Epoch **LampNet** | 1 giờ | — | `LampNetCloud/lampnet-hivemind/lampnet-reward/src/types.rs:13` (`EPOCH_DURATION_SECS = 3600`) |

Hai nghĩa đầu **cùng độ dài nhưng khác biên ô** — loại lệch tệ nhất, vì phép thử "5 ngày đúng
chưa?" trả lời đúng trong khi biên ô vẫn lệch. Registry đã đổi tên hằng nội bộ thành
`ms_per_time_bucket` đúng vì lý do đó, và giữ tên trường datum `created_epoch` vì đổi tên trường =
đổi lược đồ (chú thích cạnh `MS_PER_TIME_BUCKET` @ `scripts/config.ts`).

**Hai lần trả giá thật, không phải rủi ro giả định:**

1. Chú thích cạnh `MS_PER_TIME_BUCKET` @ `scripts/config.ts` ghi lại: bản trước khai `MS_PER_EPOCH_BY_NETWORK` = Preview/Preprod
   `86_400_000`, Mainnet `432_000_000` — **lệch 5 lần**. Nặng hơn bình thường vì `created_epoch` là
   trường **bất biến** (PK4): khai sai một lần là sai vĩnh viễn trong sổ, `UpdateEntry` không sửa
   được.
2. Cùng họ lỗi vừa xảy ra ở LAMP: `Utils/src/index.ts` `MS_PER_EPOCH` Preprod sai 5 lần, **chưa vá**
   tại thời điểm viết (nguồn: thư `LAMP → Registry` 2026-08-16, mục 5).

**Nghĩa thứ TƯ, tìm được 2026-09-02 — và nó nằm trong CÙNG MỘT TỆP với nghĩa thứ nhất.**
`MathSpecs/Cave-Math.md` neo chữ này rất tử tế ở hai chỗ:

> `:46` — `epoch_slots = 432,000 (= 5 ngày)`
> `:677` — *"Recalculation: once per epoch (432,000 slots = 5 days)"*

Rồi ở dòng `:672` — **cách dòng `:677` đúng năm dòng, trong cùng một khối `Measurement`** — nó viết:

> *"flops_fp16: standardized benchmark task (FP16 matmul, **1 epoch, ~60 slots**)"*

432.000 slot và ~60 slot, **lệch 7.200 lần**, cùng một chữ, cùng một tệp, cùng một mục. Và con số
này không nằm ở chỗ vô hại: nó là độ dài phép đo chuẩn sinh ra `flops_fp16_measured`, thành phần
nặng nhất (0,40) của `hardware_score` (`:658-667`).

Vì sao ca này nguy hơn ba ca trên: ba ca kia là **hai tệp khác nhau, hai đội khác nhau** — còn có
ranh giới để nghi ngờ. Ca này ở trong tầm mắt một người đọc, nên người đọc **không nghi ngờ gì cả**;
họ thấy `:677` neo chặt rồi mặc định `:672` cũng thế. Không phép đo tự động nào kêu, vì cả hai dòng
đều hợp lệ về hình thức. Đây là bằng chứng rõ nhất cho RD-8: chữ này hỏng **kể cả khi tác giả đã cẩn
thận neo nó**, chỉ cần một dòng quên neo là đủ.

⚠ Registry **không** kết luận dòng nào đúng — đó là việc của đội Cave. Từ điển chỉ ghi nhận là ở đó
có mâu thuẫn, và một `hardware_score` tính từ hai độ dài lệch 7.200 lần thì không so được giữa các
node.

**Nghĩa thứ NĂM — và nó không phải thời gian gì cả.** ProofChat dùng chữ này theo nghĩa MLS
(RFC 9420): `E_i` là **thế hệ khoá nhóm**, đổi khi thành viên vào/ra, không có độ dài
(`ProofChat/Spec/ProofChat-Math.md:323-327`). Nghĩa này *đúng chuẩn* trong địa hạt của nó, nên
không có gì để sửa ở ProofChat — ghi ra vì nó là chỗ nguy hiểm nhất cho một phép rà tự động: bốn
nghĩa kia đều là **thời lượng** nên còn so được với nhau, nghĩa này là một **bộ đếm**. Một công
thức phí nhân với "số epoch" mà gặp phải nó thì cho ra một số vô nghĩa nhưng vẫn có kiểu đúng.

**Nghĩa thứ SÁU — và nó ở cùng kho với nghĩa thứ năm.** Cũng ProofChat: cửa sổ gộp lô của Strata là
**600 giây** — `ProofChat/Spec/ProofChat-Feat.md:195`, *"Batch profile Strata (`epoch 600s,
max_entries 4096`)"*. Tức trong **một kho**, chữ này vừa là bộ đếm thế hệ khoá không có độ dài, vừa
là một cửa sổ 10 phút. Cộng với ca Cave ở trên, đây là **kho thứ hai** mang hai nghĩa nội bộ. Mẫu
hình đủ rõ để phát biểu thành luật: chữ này hỏng **trong phạm vi một kho**, không chỉ giữa các kho —
nên phép rà "mỗi đội thống nhất một nghĩa" không đủ, phải rà tới từng chỗ dùng.

**Chốt:** từ điển dùng **giờ**. Mã 13 là `GIBH` (GiB·giờ), không phải "GiB·epoch". Bên trong LampNet
giữ chữ gì là việc của LampNet; ranh giới đổi chữ nằm ở chỗ khai ra hệ.

### 3.5 Xung đột 4 — `byte·ngày` và `GiB·giờ`: cùng chiều đo, và **không quy đổi chẵn được**

Tìm 2026-09-02. Đây **không** phải lệch nghĩa — cả hai đo đúng một đại lượng (dung lượng × thời
gian), nên RD-1 không bị đụng. Nó là lệch **thang**, và cái đắt nằm ở chỗ ít ai kiểm.

LampNet neo đơn vị lưu trữ là **byte·ngày**, và neo nó thẳng vào giá:
`Specs/_shared/Resource-Usage-Metering.md:38` — *"lưu trữ = **byte·ngày** — khớp đơn vị neo
1 nanogic = 1 byte·ngày"* (còn nguyên chữ đó ở `LampNetCloud/Specs@e24df17`, đo 2026-12-01). Mã
**13** của từ điển là **GiB·giờ** (bản trước ghi "mã 3" — số cũ trước lần dời số ở §2).

⚠ **Mốc "1 nanogic = 1 byte·ngày" không còn là neo của MAGIC** (đính chính 2026-12-01). Từ
2026-11-12 (ngày gộp MagicLampEco/MAGIC#295 — ngày hiệu lực trong mã của thang năm; mã 13 đã là
dòng neo từ 2026-11-10 ở thang ngày, MagicLampEco/MAGIC#293), MAGIC tự định nghĩa bằng **chính mã 13**: *1 MAGIC = 1 GiB lưu lạnh giữ 1 năm* =
8760 GiB·giờ, dòng giá ghim ở `anchor_base_price = 114_156` nanogic/GiB·giờ (`anchor_op_type`,
`anchor_base_price` @ `MagicLampEco/MAGIC@9181020e` `ConsumeMAGIC/onchain/lib/magiclamp/consume/pricing.ak`;
MagicLampEco/MAGIC#295, gộp `1915d48e` 2026-11-12). Phép quy đổi dưới đây là **minh hoạ**, để thấy cỡ lệch; nguồn giá là `pricing.ak` ở sha trên, không phải tệp này (§0). Quy theo neo đó:

```
1 GiB·năm (8760 GiB·giờ) = 114.156 × 8760 = 1.000.006.560 nanogic
                         ≈ 1 MAGIC (= 10⁹ nanogic), làm tròn: lệch +6,56·10⁻⁶ (+6.560 nanogic),
                         vì mỗi GiB·giờ làm tròn LÊN ⌈10⁹/8760⌉
1 nanogic = 2^30 × 365 / 1.000.006.560 ≈ 391,9 byte·ngày ≈ 1,07 byte·năm
```

Tức câu trích của LampNet lệch neo hiện hành **≈ 392 lần** về độ lớn — khác loại với lệch thang dưới
đây: lệch thang là chuyện đơn vị, lệch này là chuyện **giá**, và giá không thuộc tệp này (§0). Từ
điển chỉ ghi nhận rằng câu trích đã cũ; sửa nó là việc của LampNet. Phần quy đổi đơn vị ngay dưới
không phụ thuộc giá nên vẫn đúng.

Quy đổi:

```
1 GiB·giờ = 2^30 byte × (1/24) ngày = 1.073.741.824 / 24 = 44.739.242,666… byte·ngày
```

**Không chẵn.** Hệ số là một phân số vô hạn tuần hoàn, nên mọi phép quy đổi trong số học số nguyên
đều phải làm tròn, và **chiều làm tròn quyết định ai chịu sai số**. Quy đổi hai chiều liên tiếp
không trả về giá trị ban đầu.

Đây đúng họ với xung đột 2 (GiB hay GB, lệch 7,4% — §3.3), nhưng khó thấy hơn một bậc: ở đó hai bên
dùng **cùng tên** với hai độ lớn, nên phép thử "GiB hay GB?" hỏi được. Ở đây hai bên dùng **hai tên
khác nhau** cho cùng một đại lượng, nên không có phép thử nào tự nhiên đặt ra câu hỏi — người tích
hợp chỉ thấy hai đơn vị lạ và tự nhân một hệ số mình tự tính.

**Chốt:** từ điển **giữ `GiB·giờ`** (RD-8: dùng giờ; và GiB đã chốt ở §3.3). Bên nào khai ra hệ
bằng byte·ngày thì tự quy đổi ở biên, **làm tròn xuống**, và công bố hệ số mình dùng. Registry
không đổi mã 13 — đổi nghĩa một mã để chiều lòng một hệ chính là thứ RD-1 cấm.

**Việc còn nợ của chính Registry** (không đẩy sang ai): `util.ak ▸ ms_per_time_bucket` tự khai rằng mệnh đề
"Registry và Treasury dùng cùng thang thời gian" **chưa kiểm** — `ms_per_epoch` bên Treasury là
tham số validator (`LAMP/Treasury/onchain/validators/custody.ak:50`), giá trị `432_000_000` chỉ xuất
hiện trong test. Mệnh đề chỉ đúng nếu bên triển khai truyền đúng số đó. Chưa có bằng chứng deploy
nào chứng minh.

---

## 4. `resource` khác `service` — và chỗ Registry thật sự kiểm

Phân biệt này là gốc của mọi thứ ở trên:

- **`resource`** = thứ **đo được**. Là mẫu số. Từ điển §2 chỉ chứa resource.
- **`service`** = thứ **bán được**. Là tử số. Provider tự bó, tự đặt tên, tự định giá.

Một service phân rã thành **vector** các resource:

```json
{
  "service_id": "photo.search_index",
  "decomposition": [
    { "op_type": 1,  "op_count": 3 },
    { "op_type": 2,  "op_count": 1 },
    { "op_type": 13, "op_count": 720 }
  ]
}
```

Vector mang mã 15–18 có thêm trường `model` (bắt buộc) và `unreported` (khi API không báo một loại token) —
luật ở §3.2.1:

```json
{
  "service_id": "text.summarize",
  "model": "example-provider/example-model-1.0",
  "unreported": [17],
  "decomposition": [
    { "op_type": 15, "op_count": 12 },
    { "op_type": 16, "op_count": 2 },
    { "op_type": 18, "op_count": 30 }
  ]
}
```

**Registry SẼ validate bốn điều, và chỉ bốn điều:**

1. Mọi `op_type` trong vector có trong từ điển §2 (RD-1).
2. Vector sắp **tăng ngặt** theo `op_type`, không trùng (RD-7), và độ dài ≤ 16 (RD-6).
3. `op_count ≥ 1`, nguyên.
4. Vector có mã 15–18, dù ở `decomposition` hay chỉ ở `unreported`, thì có `model` khác rỗng; hai vector như vậy
   cùng `service_id` thì khác `model`. Mã trong `unreported` thuộc 15–18, tăng ngặt; mã đó vẫn được có dòng trong
   `decomposition` khi API báo một phần (§3.2.1). Registry không kiểm model khai có đúng model đã chạy không, không kiểm API có thật sự
   không báo mã nằm trong `unreported`, và không kiểm mã khác có bị khai lặp giữa các vector không (§4.1).

> ⚠ **Thì tương lai, cố ý.** Bốn phép trên là *đặc tả*, chưa phải *hành vi đang chạy*. Tính tới
> 2026-08-17, hồ sơ đăng ký **không có ô nào để khai vector này**: `grep -c 'op_type\|op_count' `
> `../Registrations/template.md ../Registrations/codes.json` trả về `0`. Không có ô thì không có
> gì để validate, và RD-9 — "khai đúng nhưng khai THIẾU vẫn là R3" — hiện là một luật chưa có bề
> mặt thi hành. Xem §6 mục 4. Đừng đọc đoạn này thành "cổng đăng ký đang chặn vector sai".

**Registry KHÔNG validate** — và phải nói to điều này để không ai hiểu nhầm cổng đăng ký thành cơ
quan bảo chứng:

- **Không** kiểm `op_count` khai có đúng với tiêu thụ thật không. Đó là lời khai của provider.
  Registry chỉ bảo đảm *con số ấy nói về cái gì*, không bảo đảm *con số ấy đúng*.
- **Không** kiểm `base_price` cao hay thấp. Giá nằm ở bảng giá ConsumeMAGIC (mã 13, 20 do validator ghim, dòng mã 13 và mã 20); Registry không kiểm.
- **Không** giữ beacon, không giữ khoá giá, không ngồi trong committee định giá.

Hệ quả kiểm được: hai platform cùng khai `op_type: 13, op_count: 720` thì người mua **so được
lượng** — cả hai đang nói về 720 GiB·giờ đo cùng một cách — với một điều kiện: từ ngày áp luật trừ mã 3 (dòng mã 3), với những đối tượng nền tảng đã khai mã 3 ở lượt lưu (thường là lượt trước) thì 720 tính trên phần **vượt** phần giá mã 3 đã gồm, không khai mã 3 thì 720 là tổng; nên so lượng phải so trên lịch sử lượt của cả cặp (các lượt mang mã 3 cùng các lượt mang mã 13), không so vector của riêng một lượt. Khi luật chia đều ở dòng mã 13 có ngày áp thì thêm một điều kiện: với CID nhiều bên cùng trả, 720 chỉ gồm phần cặp đó được chia, không phải trọn dung lượng × thời gian của CID. Đơn giá thì không có gì để so: dòng giá
mã 13 ghim như nhau trên mọi beacon có dòng mã 13 (mã 13 trong `fixed_price_op_types`; validator ép `base_price` và `demand_mult` — dòng mã 13). Thứ so
được giữa hai nền tảng là vector phân rã của cùng một service; service có nhiều vector (§3.2.1) thì mã 15–18 so theo
từng model, mã khác so trên tổng các vector. Đó là toàn bộ giá trị tệp này tạo
ra, không hơn.

### 4.1 RD-9 — vì sao "khai đủ các điều hình thức" chưa đủ

Các điều trên đều là điều kiện về **hình dạng** của vector. Không điều nào hỏi vector có **đủ** không.
Lỗ đó dựng lại được thành một nước đi cụ thể:

> Một dịch vụ trợ lý AI thật sự tiêu bốn loại token, cộng lưu trữ, cộng băng thông. Bên bán chỉ khai
> đúng `op_type: 18` (`AI_TOKEN_CACHE_R`) — loại rẻ nhất theo mọi nhà cung cấp thật (§3.2) — đặt
> `base_price` sát đáy, và dồn toàn bộ phần còn lại vào một khoản "phí dịch vụ" nằm ngoài vector.
> Hồ sơ qua mọi điều kiểm. Bảng so giá công khai cho thấy bên này rẻ nhất hệ. Hoá đơn thật thì
> không.

Việc tách bốn mã token AI (§3.2) là **đúng** về đo lường, nhưng nó cũng trao cho bên bán **bốn núm
vặn độc lập** thay vì một — công thức phí tính riêng từng mã (`required_for` @ `MagicLampEco/MAGIC@9181020e`, `pricing.ak`). Có bốn núm mà
không buộc khai đủ thì tách mã là mở cửa cho **giá mồi**. RD-9 là chỗ đóng cửa đó; nó không đòi gộp
mã lại.

`unreported` (§4) là một lời khai cùng loại: bên bán bỏ dòng mã 16 rồi ghi 16 vào `unreported`, dù API có báo số
đó, thì hồ sơ vẫn qua phép kiểm hình dạng. Chỉ được ghi mã mà API thật sự không báo, hoặc chỉ báo một phần, cho model của
vector đó. Ghi sai, hay khai lặp một lượng ở hai vector, là khai sai sự thật, xử như khai thiếu ở dưới.

**RD-9 hôm nay là gì, và không là gì.** Registry vẫn **không** đo được tiêu thụ thật, nên RD-9
không phải một phép kiểm — nó là một **lời khai**. Giá trị của nó nằm ở chỗ đổi hạng của việc giấu:
trước RD-9, khai thiếu là im lặng hợp lệ; sau RD-9, khai thiếu là **khai sai sự thật**, tức rơi thẳng
vào **R3** — một trong ba căn cứ từ chối của tập đóng (`../REGISTRATION-STANDARD.md` §5). Không dựng
căn cứ thứ tư, chỉ nối một hành vi vào căn cứ đã có.

Nối được thành phép kiểm thật thì phải qua biên nhận `T-RECEIPT` (`Math-Spec.md` §13) — mà
**L8 hiện còn mở, chưa thi công gì** (`Math-Spec.md:677-680`). Ghi ra để không ai đọc RD-9 rồi tưởng
đã có lưới đỡ.

---

## 5. Danh sách hở — thứ CHƯA cấp mã, và điều kiện để cấp

RD-5 bước (1) cấm cấp số cho **mã tài nguyên** chưa có cách đo — tức chưa đủ (a) mã đếm (hoặc mã dò) đã đẩy, kèm bài kiểm, kèm SHA, và (b) mẫu số đo thật từ một nút đang chạy (§1). Đòi hỏi phép đo bên thứ ba kiểm được là RD-2, và RD-2 chặn ở **dòng giá**, như nhau cho mã tài nguyên và mã phí (§1). Dưới đây là hàng chờ, kèm điều kiện mở khoá. Thứ đã xếp loại là mã phí (RD-10) không vào hàng chờ này: nó được cấp số khi chủ dự án chốt, và RD-5 bước (2) cùng RD-2 chặn nó ở dòng giá — mã 21 là ca đó. Thứ chưa xếp được loại thì nằm ở đây cho tới khi xếp: xếp loại theo RD-10 đi **trước**, RD-5 bước (1) chỉ áp khi kết quả là mã tài nguyên (dòng `geo_dispatch`). Chủ dự án bác RD-10 thì căn cứ thứ tự này mất nhánh mã phí: hệ quả chung ghi ở RD-10.

| Thứ | Vì sao chưa cấp | Điều kiện để cấp mã |
|---|---|---|
| **COMPUTE** | Ba hệ ba nghĩa — §2.1. ⚠ **Cột này đã được sửa 2026-09-02**: bản trước ghi lý do là "không cái nào đơn thứ nguyên", sai — `TaskReceipt.NodeMetrics` có sẵn chín trường đơn thứ nguyên (`Splash/Spec/Splash/Splash-Math.md:685-693`). Lý do thật là **RD-2**: đường có chữ ký thì ký một số vô nghĩa vật lý, đường có nghĩa vật lý thì chưa ai thu thập — §2.1.1. Theo hai bước của RD-5: chưa ai thu thập đơn vị có nghĩa vật lý ⟹ chưa có mã đếm cho nó, nên chặn ở bước **cấp số** là RD-5 bước (1); RD-2 chặn tiếp ở bước dòng giá | ~~Chốt đơn vị vCPU·giây chuẩn hoá~~ (đã có sẵn). Việc còn lại: **nối chữ ký quorum Splash vào đúng trường `gpu_seconds`/`cpu_seconds` của `TaskReceipt`** thay vì ký lên `task_units`. GPU vẫn tách mã riêng — và đặc tả đã tách sẵn |
| **`hardware_score` của Cave** | Không phải tài nguyên: là **hệ số/tier**. Công thức `flops×0,40 + memory_bw×0,30 + network_bw×0,20 + uptime×0,10`, chuẩn hoá theo median động (`MathSpecs/Cave-Math.md:658-677`) | Không cấp. Nó gộp bốn đại lượng khác thứ nguyên vào một số — đúng ví dụ mà RD-4 dựng ra để chặn — và ra điểm **tương đối theo percentile**, nên cộng dồn không có nghĩa tiêu thụ. Ghi ở đây vì một cái tên có chữ "score" rất dễ bị lôi vào công thức phí như hệ số nhân |
| **Đồng thuận / chạy node (Cnode)** | Chưa đo được, và spec tự nhận: `Cnode/specs/Cnode-Exec.md:50` xếp "Công thức reward, settlement (hệ token MagicLamp)" vào cột **"Cnode KHÔNG (spec khác)"** (đầu bảng ở `:45`); `:291` ghi "Nối metering đơn-vị-reward (chờ dependency ngoài)" | Chờ chính Cnode chốt đơn vị. Đây là dòng duy nhất trong danh sách hở mà bên sở hữu đã tự đánh dấu là việc treo của họ — đừng cấp mã hộ |
| **HOSTING — site tĩnh** | ⚠ **Không cần mã mới, và đây là kết luận chứ không phải sót.** Bóc Dhost ra thì "hosting một site" = dung lượng-thời gian (đã có mã 13) + **hai khoản phẳng không đo được**: phí tên site `r(G)=r₀+r₁G` (`Dhost/Specs/05-Economics.md:153-160`) và phí "khả-đạt" gateway (`:214-221`, spec tự nói nó **không đo một byte lưu lượng nào**) | Không cấp. Hai khoản phẳng kia là **lệ phí**, không phải tiêu thụ tài nguyên — nhưng theo **RD-9** chúng vẫn phải có mặt trong vector phân rã của service, nếu không bên bán khai đúng mã 13 rẻ nhất rồi dồn chi phí thật vào hai khoản ngoài vector |
| **HOSTING — thuê node (MCS)** | **Trục thật sự mới**, không mã nào ở §2 chạm tới: chủ pool Cardano **tiêu MAGIC** để thuê relay + data-node Dolos; bên cung (vận hành relay / data-node) nhận RING (tên cũ CARP, đổi 2026-11-13; `LampNetCloud/Specs` ▸ `_shared/LampNet-MCS-NodeService.md` @ `73ca121` `:29`, `:104` — đo ở thời điểm sớm hơn chỗ §3.5 trích `e24df17`, nên hai chỗ neo hai sha; phía cầu đổi từ CARP sang MAGIC ở v0.2, LampNetCloud/Specs#33, gộp 2026-10-19). Spec tự đòi đúng RD-2: đo tài nguyên đo được, xác thực từng node `M14-AUTH-02`, **không theo tự khai** (`:101`). Chưa đạt mốc kích hoạt Phase A (`:63`), và spec tự đóng cổng bán khi chưa có mã (ND-MCS-9, `:226`) — thiếu mã thì không ai bị thu sai | **Hai mã, không một** (LampNet đề xuất 2026-10-13; Registry ghi nhận đề xuất đơn vị, **chưa cấp số**): `relay·giờ` và `data-node·giờ`. Gộp thành `node-instance·giờ` là vi phạm RD-4 — relay dùng chung mức RAM của block-producer (24 GB khi InMemory, `:87`), Dolos chỉ "một phần nhỏ RAM/CPU của full node" (`:84`). Đơn vị **giờ**, không epoch (RD-8); hợp đồng tính theo epoch là việc của service, vector phân rã ra giờ. Một giờ được đếm khi phép dò **từ ngoài** đạt: relay — bắt tay node-to-node thành công và tip không trễ quá ngưỡng; data-node — truy vấn mẫu trả đúng. Phép dò theo thời điểm không chạy lại được sau giờ đó, nên thứ bên thứ ba kiểm là **bản ghi dò đã ký** — bên dò ký kết quả từng lượt dò, bên thứ ba đọc lại được (RD-2). Bên dò không phải bên bán. Nó có thể là **bên mua** (vd. chính block-producer của pool thuê), có động cơ báo trượt để trả ít hơn; hoặc một **bên dò độc lập**, không đứng ở hai đầu giao dịch — đơn chưa nêu ai chọn và ai trả công bên dò đó. RD-2 hôm nay chỉ chặn lời khai của bên bán; ai chặn lời khai của bên dò khi bên dò là bên mua là **câu hỏi MỞ**, sổ chưa chốt. Phần lưu lịch sử chuỗi trong gói, nếu có, đi **mã 13** — không cần mã mới. Cấp khi có mã dò chạy được và mẫu số đo thật (RD-5); bên xin gửi kèm đường mã + SHA đã đẩy |
| **Thao tác vòng đời DID — phần CÒN LẠI** | Thay chỗ cho mã 10 đã thu hồi (§2.2). ⚠ **Hai thao tác đã có số rồi**: `did.rotate` = mã 7, `did.transfer` = mã 8 (§2). Phần hở là những thao tác còn lại trong bảng phí PhoenixKey — `create_non_person_did` · bốn mức `init_recovery` · `cancel_recovery` · `finalize_recovery` · `issue_vc_anchor` (`PhoenixKeyDID/PhoenixKey-Specs/PhoenixKey-Math.md:3512-3524`) | PhoenixKey chốt: **cấp mã riêng cho từng thao tác, hay gộp một mã "thao tác ghi DID"**. Gộp là vi phạm RD-4 ngay từ dòng đầu — `update_guardians` 0,5 ADA so với `transfer_service` 5 ADA đã lệch **10×**. Theo luật hiện hành, **RD-10 xếp loại trước** (cùng thứ tự dòng `geo_dispatch`): mỗi thao tác là mã tài nguyên hay mã phí, và mã phí chỉ cấp khi chủ dự án chốt. Nếu RD-10 bị bác thì nhánh mã phí biến mất: hệ quả chung ghi ở RD-10. Qua bước đó rồi, mỗi thao tác một số — vì RD-4, không phải vì mã 7/8 (RD-10: hai mã đó chưa làm tiền lệ cho mã nào). ⚠ Riêng nhóm `recovery` phải tách khỏi nhóm thương mại, cùng lý do mã 7 đã ghi: đặt giá cao lên một thao tác an ninh là khoá người dùng khỏi tự cứu mình |
| **Tách `VERIFY_PROOF` theo hệ chứng minh** | Mã 11 giữ số nhưng không dùng được cho tới khi tách (§2.2) | VeData chốt cách tách, theo đúng tiền lệ của chính họ: tách neo tức thì khỏi neo theo lô vì lệch khoảng 25 lần (khối `[I1]` ở §3.2 và §3.3a, `VeData-Metering-Feat-Spec.md` @ `VeDataIO/Specs@316c98e`). Tối thiểu phải tách chữ ký thường khỏi ZK; trong ZK còn phải cân Groth16 với PLONK/Halo2 |
| **Giao dịch neo riêng** (neo tức thì: gửi ngay, không chờ gom lô — VeData hỏi 2026-12-28, `VeData-Metering-Feat-Spec.md` ▸ OQ-8 @ `VeDataIO/Specs@316c98e`) | **Không có mã "CID neo tức thì"**: nó cùng lớp và đếm cùng đại lượng với mã 2, nên RD-1 vế sau từ chối. Neo tức thì **vẫn khai mã 2** cho CID của nó. Phần đắt hơn là phí của **giao dịch**, không phải của CID: giao dịch chở một CID tốn 195_313 lovelace, lô đầy 69 CID tốn 524_477, tức 7_602 mỗi CID, lệch khoảng 25 lần (§3.3, cùng tệp). Đại lượng đó khác mã 2 nên đứng được thành mã riêng, và nhờ tách ra mà mã 2 không phải gói hai mức chi phí (RD-4). Là mã **tài nguyên**, nên RD-5 bước (1) chặn cấp số: bên xin chưa chỉ ra mã đếm kèm bài kiểm và SHA | Đơn vị ghi nhận, **chưa cấp số**: 1 **giao dịch** neo tức thì đã lên chuỗi, **bất kể chở mấy CID**. Không giới hạn ở giao dịch một CID: phần phí cố định 178_197 lovelace mỗi giao dịch (§3.3) vẫn còn khi chở hai CID, nên giới hạn thế thì gom hai CID là thoát phần phí đó. Cấp số khi đủ (a)(b) của RD-5, và khi metadata có dấu để bên thứ ba phân biệt giao dịch neo tức thì với lô gom chưa đầy (RD-2); **dấu đó chưa có**, số CID trong giao dịch không thay được. **Luật loại trừ với mã 2**: VeData chốt gộp phí L1 vào giá mã 2 (OQ-11, cùng tệp), nên giá của mã này chỉ gồm phần phí **chưa** nằm trong giá mã 2. Lô gom chưa đầy không khai mã này: bên mua không yêu cầu gửi ngay. Trong lúc chưa có số, phần phí này không đi mã 20 được: phí L1 là tài nguyên (dòng mã 20, ràng buộc (b)) |
| **Giao tin nhắn** | Thay chỗ cho mã 12 đã thu hồi (§2.2) | **Hai bước, làm một bước vẫn hỏng**: (1) nối lại đường gọi `markDelivered` cho nó sống; (2) ký biên nhận bằng khoá riêng **người nhận**. Chỉ (1) thì được một ACK do hạ tầng bên bán tự sinh — vẫn vi phạm RD-2 |
| **MEDIA theo dung lượng** | Mã **1** đếm ảnh, vi phạm RD-4 | Không sửa mã 1 (RD-1). Cấp mã mới đếm **MiB ảnh đã nhận**; mã 1 xuống trạng thái "kế thừa". ⚠ Trong lúc hai mã cùng sống, mã 1 hở về **phía bên mua**: tải toàn ảnh sát ngưỡng cổng kích thước thì rút tối đa dung lượng với giá "1 ảnh" cố định. Bên nào còn dùng mã 1 tự đặt `base_price` bù rủi ro cỡ-tối-đa — đây là việc của platform, không phải lỗ của từ điển |
| **`geo_dispatch`** (ghép việc theo vị trí — MAGIC xin hộ AladinWork, 2026-09-14) | Theo luật hiện hành, theo thứ tự: **(1) RD-10 xếp loại trước** — từ điển cấp mã cho tài nguyên; mã cho một sự kiện nghiệp vụ chỉ đứng được như mã phí, tức phải vào danh sách mã phí của RD-10 và chỉ khi chủ dự án chốt. Nếu RD-10 bị bác thì nhánh này biến mất: hệ quả chung ghi ở RD-10. Phép thử MAGIC nêu khi rút mã 5, 6 (2026-09-21) — *"mã tả một nghiệp vụ hạ tầng bên tiêu thụ MAGIC chạy, hay một sự kiện nghiệp vụ của nền tảng cắm vào?"* — là phép xếp loại đó. `geo_dispatch` đứng ở phía nào chưa ai chỉ ra; sổ ghi lại, không tự chốt. **(2) Nếu là mã tài nguyên: RD-5 bước (1) chặn cấp số** — đơn tự khai *"neo mã thật đang đếm: chưa có"*, nên chưa đủ (a)(b). Nếu là mã phí: cấp số chỉ khi chủ dự án chốt, và RD-5 bước (2) chặn dòng giá cho tới khi đủ (a)(b). **(3) RD-2 chặn dòng giá**, cho cả hai loại — bên đếm "lượt nhận" là bên vận hành sổ ghép việc; nếu đó là chính bên bán thì là tự khai. Riêng về số: đơn xin số **9** vì bản sổ bên xin chỉ thấy 1–8, nhưng số 9 là `SENSING_READING` ở §2 từ 2026-09-02; đây là va chạm giữa hai bản chép của cùng một sổ, không phải lỗi của bên xin | Có mã đếm lượt nhận, đếm ở phía **không phải** bên bán (hoặc có biên nhận người nhận việc ký), và xếp được loại theo RD-10: là tài nguyên thì qua RD-5 bước (1); là sự kiện nghiệp vụ thì cần chủ dự án chốt nó thành mã phí. Khi đủ thì cấp **số kế tiếp chưa ai giữ**, không cấp 9. ⚠ Cấp số thì không có trần; dòng giá thì có — xem RD-6 |
| **Lưu trữ theo BYTE, đếm một lần** (MAGIC xin hộ OriLife 2026-09-27, OriLife rút 2026-10-02; **LampNet xin lại 2026-10-19** cho lưu vĩnh viễn) | **RD-5** — bên xin tự khai mã đếm cho đơn lưu vĩnh viễn chưa viết. Lưu theo byte là mã **tài nguyên**, nên theo RD-5 bước (1) chưa có mã đếm thì chưa cấp số. Không bị RD-1 chặn: byte một lần khác đại lượng với GiB·giờ của mã 13 (thiếu chiều thời gian) và khác mã 3 (đếm lần). Câu hỏi "vì sao không mã 13" đã có trả lời: lưu vĩnh viễn là **tiền nền trả một lần** — chi phí theo thời gian nằm ở vế CHI (Treasury chi RING định kỳ cho nút giữ mảnh), không ở vế THU; đơn lưu vĩnh viễn không có lựa chọn giữ một giờ. Lưu **có thời hạn** vẫn đi mã 13 — trừ phần giá mã 3 đã gồm khi đối tượng đã khai mã 3 (luật loại trừ ở dòng mã 3). **Loại trừ với mã 3**, cùng lý do: giá mã 3 đã gồm 1024 ngày đầu của tối đa 64 KiB (chú thích dòng mã 3, đo 2026-12-01), còn mã này gồm mọi thời gian. Nên đối tượng lưu vĩnh viễn, ở **mọi** kích thước, không khai **cả** mã 3 lẫn mã này — khai cả hai là thu phần mã 3 đã gồm hai lần; mã này không có chiều thời gian, nên không trừ được phần chồng như mã 13 | Đơn vị **MiB đã lưu (2^20 byte)**, không viết "MB" — cùng lý do §3.3, mã 13 đã đo bằng GiB. Làm tròn LÊN theo từng đối tượng, đếm một lần — không gộp theo lượt hay theo giao dịch, vì cách gộp do bên ký chọn (cùng lý do mã 19). **Lệch RD-3, có trần tuyệt đối nhưng KHÔNG có trần tương đối**: tối đa 2^20 − 1 byte mỗi đối tượng; một đối tượng 1 KiB đếm 1 MiB, tức lệch 1024×. Nên đơn phải kèm phân bố kích thước đối tượng trong mẫu số đo (điều 3); phần lớn đối tượng nhỏ hơn nhiều 1 MiB thì MiB sai cỡ, phải hạ đơn vị (vd KiB) trước khi cấp. Ngưỡng "nhỏ hơn nhiều" là câu hỏi mở, sổ chưa chốt. Cấp **số kế tiếp chưa ai giữ** khi đủ ba điều: (1) mã đếm đã đẩy, có bài kiểm ở biên (đúng 1 MiB → 1; 1 MiB + 1 byte → 2; 0 byte → vector không có dòng mã này, vì `op_count >= 1` (`consume_charge` @ `MagicLampEco/MAGIC@9181020e` `ConsumeMAGIC/onchain/validators/consume.ak`)); (2) mỗi lượt đếm mang CID của đối tượng trong attribution, để bên thứ ba tải lại và đo lại kích thước (RD-2); (3) mẫu số đo thật từ một nút đang nhận tải lên — testnet được, không đòi prod. Ghim giá và việc vào `fixed_price_op_types` là việc của ConsumeMAGIC/Feecover, không phải của sổ |
| **Lưu trữ NÓNG** (tầng truy cập dày — MAGIC xin 2026-11-10, đơn chưa nêu bên đếm; MAGIC báo LampNet/Mirage sẽ xin) | Chặn ở bước **cấp số** bởi **RD-5** bước (1); có số rồi vẫn bị **RD-2** chặn ở bước dòng giá (§1). Đơn vị đề nghị — 1 GiB·giờ ở tầng nóng — đo cùng đại lượng với mã 13, nên chỉ đứng tách được nếu "nóng" là một **tài nguyên khác đo được**, như GPU·giây tách khỏi CPU·giây (§2.1.1), chứ không phải một nhãn chất lượng bên bán tự gắn. Đơn chưa nêu cách nào để bên thứ ba biết một GiB đang ở tầng nóng; thiếu phép đó thì bên bán dán nhãn "nóng" cho lưu lạnh và thu tới 1000× (dải `tierQ`, `ConsumeMAGIC/CONTRACT.md` §A.1 @ `MagicLampEco/MAGIC@9181020e`) — cùng dạng cảm biến tự đếm ở mã 9, và cùng lý do sổ hạ RD-2 của mã 21 xuống *thoả một phần* (§2). **RD-5 chưa thoả** theo cùng chuẩn §1 áp cho mọi mã: chưa có mã dò đã đẩy, chưa có mẫu số đo. Lưu NÓNG là mã **tài nguyên**, nên theo RD-5 bước (1) chưa đủ (a)(b) thì chưa cấp số. Mã 21 giữ chỗ số theo đường của mã phí: nó nằm trong danh sách mã phí của RD-10, nên chịu RD-5 bước (2) — cấp số khi chủ dự án chốt — và theo lời chuyển lại trong đơn MAGIC, chủ dự án đã chốt đi một mã op mới (quyết định 2026-11-07, bản ghi gốc `[NEEDS-EVIDENCE]`, dòng mã 21). Đường đó treo vào RD-10, mà RD-10 chủ dự án duyệt hay chưa là `[NEEDS-EVIDENCE]`; ca bị bác ghi ở RD-10. Lưu NÓNG là mã tài nguyên, không có đường đó. Ở bước dòng giá hai ca chịu cùng luật: mã 21 cũng bị RD-5 bước (2) và RD-2 chặn. Riêng ca này, tính chất phân biệt nó với mã 13 là độ trễ, nên phép đo bắt buộc là phép dò từ ngoài | Đơn vị **GiB·giờ, GiB = 2^30**, cùng thang mã 13 để so được (không GiB·ngày — RD-1 vế sau). Một GiB·giờ được đếm khi giờ đó có phép dò **từ ngoài** đạt phủ GiB đó, theo tần suất dò mà đơn phải ghi (câu hỏi MỞ ở cuối dòng này — chưa chốt thì chưa có cách đọc nào là đúng, kể cả cách đọc "một lần dò cho cả kho"): đọc lại một khối do bên dò chọn ngẫu nhiên, byte đầu về trong ngưỡng độ trễ đã công bố; mã 13 vẫn đếm mọi GiB·giờ đã lưu, kể cả giờ dò đạt (trừ phần giá mã 3 đã gồm — dòng mã 3); mã nóng chỉ đếm thêm các GiB·giờ dò đạt, để định giá phần phụ trội. Giờ dò trượt không có mã nóng. Hai mã cộng dồn, không thay nhau: một GiB·giờ dò đạt có mặt ở **cả hai** mã, và đó là cố ý — mã 13 định giá dung lượng × thời gian, mã nóng định giá phần cam kết truy cập. Phân biệt với mã 13 bằng **bản ghi dò**, không bằng đơn vị: `op_count` mã nóng ≤ số GiB·giờ của đối tượng đang được lưu trả phí trong lượt — tức `op_count` mã 13 cộng phần mà giá mã 3 đã gồm (luật loại trừ ở dòng mã 3; phần đó mã 13 không đếm). Khi luật chia đều ở dòng mã 13 có ngày áp thì vế phải còn phải cộng phần byte·giờ của CID dùng chung đã chia cho bên khác. Phép so đọc trên phần **tích luỹ**, không trên `op_count` từng lượt: mã 13 làm tròn xuống theo tích luỹ của cặp, nên một lượt có thể mang `op_count` mã 13 bằng 0 trong khi GiB·giờ thật lớn hơn 0; cách làm tròn của mã nóng chưa định, và chừng nào chưa định thì so từng lượt có thể báo vi phạm giả. Để tính được từ vector — vector của các lượt đã khai mã 3 cho đối tượng còn lưu, không chỉ vector của lượt đang xét — phần mã 3 đã gồm quy ra **1,5 GiB·giờ** (64 KiB × 1024 ngày, trần hôm nay) cho mỗi lần lưu đã khai mã 3 mà khoảng 1024 ngày của nó còn phủ lượt đang xét. Đây là cận trên, và lỏng với đối tượng nhỏ: một đối tượng 1 KiB giữ 1024 ngày thật chỉ chiếm 1/64 trần đó, nên phép kiểm chỉ dựa vector để lọt tới 64 lần; chặt hơn thì đơn mã nóng phải ghi kích thước đối tượng cạnh CID. Cả khoảng của một lần lưu chỉ gồm tối đa 1,5 GiB·giờ, nên phép kiểm qua nhiều lượt phải trừ phần đã dùng ở lượt trước — và mỗi GiB·giờ của mã nóng phải chỉ ra được một lượt dò đạt mà bên thứ ba đọc lại được. Không có bản ghi dò thì mã nóng đo **cùng đại lượng** với mã 13, và RD-1 vế sau từ chối nó. **Tần suất dò tối thiểu — câu hỏi MỞ, sổ chưa chốt**: dò một khối mỗi giờ cho cả kho thì một GiB nóng che được cho cả nghìn GiB lạnh; đơn phải ghi số phép dò trên mỗi GiB·giờ (hoặc tỷ lệ lấy mẫu kèm xác suất bắt được GiB lạnh), và con số đó là một phần định nghĩa đơn vị như ngưỡng độ trễ. Phép dò theo thời điểm không chạy lại được, nên thứ bên thứ ba kiểm là **bản ghi dò đã ký** do một bên không phải bên bán ký, bên thứ ba đọc lại được (RD-2), cùng khuôn dòng MCS ở trên — và cùng câu hỏi MỞ ở đó: bên dò có thể là bên mua, có động cơ báo trượt, mà RD-2 hôm nay chỉ chặn lời khai của bên bán. **Ngưỡng độ trễ là một phần định nghĩa đơn vị** — đổi ngưỡng là cấp mã mới (RD-1), nên đơn phải ghi số. Cấp **số kế tiếp chưa ai giữ** khi đủ bốn điều: (1) mã dò đã đẩy, kèm SHA và bài kiểm; (2) mẫu số đo thật từ một nút đang phục vụ — testnet được; (3) ngưỡng độ trễ có số; (4) tần suất dò có số. Bên xin nên là bên vận hành tầng nóng, không xin hộ. Dòng THƯỜNG (co giãn theo cầu), không vào `fixed_price_op_types` — theo chính đơn; khi cấp cần một dòng ở mỗi beacon giá cần mã đó (khối ngân sách §2) |
| **`lineage.write`** (ghi phả hệ thực thể — MAGIC xin hộ OriLife 2026-11-08) | **Không cấp — đã có mã.** Bốn cửa (gắn quả vào cây, tách, nâng quả lên DID, niêm lô) đều là một lượt đẩy bản ghi lên LampNet rồi neo CID: đúng mã 2 (*mọi bên neo bằng chứng dùng lại mã này*) cộng mã 3 (một lần lưu). OriLife-Core **đã khai đúng như vậy**: `TASK_OPS["lineage.write"] = {OP_CID, OP_STORAGE}` @ `OriLifeTrace/OriLife-Core@f4d8b48f` `MasterIdentify/core/magic_ops.py`. Một mã `anchor` mới đếm "một lượt ghi phả hệ" đo cùng đại lượng với mã 2 ⟹ RD-1 vế sau từ chối. Cũng không phải mã 21: ghi phả hệ nối các thực thể **đã có mã**, không định danh lần đầu một cây — kể cả tách và niêm lô cũng **không** khai mã 21 | Không cấp. Giá MAGIC dự kiến (10⁶ nanogic/lượt) là việc của bảng giá: phần trên giá mã 2 + mã 3, nếu nền tảng muốn thu, đi **mã 20** (phần phí không phải tài nguyên), làm tròn lên theo dòng mã 20. Phần đó là hiệu tại lượt, không phải hằng — giá mã 2 và mã 3 đọc ở datum của beacon giá mà chính lượt đó dùng: mã 2 và mã 3 đều co giãn theo hệ số cầu (cả hai không nằm trong `fixed_price_op_types`, `pricing.ak` cùng sha). Ví dụ, không phải luật: với dòng mã 2 = 27.398 và mã 3 = 171.233 nanogic trong `priceParam` @ `MagicLampEco/MAGIC@9181020e` `scripts/deploy/09_deploy_consume.ts` và hệ số cầu 1, hiệu là 801.369 nanogic, làm tròn lên thành 1 đơn vị mã 20 — tổng 27.398 + 171.233 + 10⁶ = 1.198.631 nanogic, vượt giá dự kiến 10⁶ khoảng 20%. Hiệu ≤ 0 — hệ số cầu đủ cao để mã 2 + mã 3 đạt 10⁶, tức khoảng 5,03 ở hai giá trên — thì không khai mã 20, và giá dự kiến không giữ được ở mức dưới mã 2 + mã 3: `op_count` không âm, cùng lý do chênh âm ở dòng mã 21. Hệ quả: quanh hệ số cầu 5,03 giá không đơn điệu theo cầu — ngay dưới, mã 2 + mã 3 gần 10⁶ cộng 1 đơn vị mã 20, tổng gần 2·10⁶; ngay trên, tổng khoảng 10⁶. Luật làm tròn lên không giữ được một giá tổng nhắm sẵn. Không cửa phả hệ nào khai mã 21: mã 21 chỉ đếm lượt định danh lần đầu một cây (§2), và lượt đó đi cửa đăng ký cây, không đi `lineage.write`. Muốn mã riêng thì đơn mới phải chỉ ra một đại lượng mà mã 2 và 3 **không** đo |
| **Phí gọi model theo bảng giá từng model** (MAGIC hỏi 2026-12-29) | Bốn mã 15–18 đếm token thô và không có chiều model (§3.2.1), và chưa được thêm dòng giá (RD-5). Cấp mã riêng cho từng model thì chạm trần dòng giá: mỗi model cần bốn dòng, một beacon có 16 dòng (RD-6), mà beacon theo kịch bản deploy đã mang 8 (§2), nên hai model là hết chỗ. Đơn vị gom được mọi model là **tiền**: tổng của token thô nhân giá từng loại, tính bằng nanogic. Đơn vị đó chưa có chỗ đứng trong luật hiện hành: nó không phải một lượng tài nguyên, còn mã phí thì RD-10 chỉ cho mang phần phí không phải tài nguyên, mà đây là tiền của tài nguyên đã có mã. Vì cùng lý do đó, khoản này **không đi mã 20** (ràng buộc (b) của mã 20) | Đủ cả bốn: **(1)** chủ dự án chốt, có bản ghi, và cùng lần đó RD-10 được sửa để nêu ngoại lệ này; không sửa RD-10 thì không cấp được. **(2)** Mã đếm đã đẩy kèm bài kiểm và SHA, cùng mẫu số đo từ một lượt gọi thật (RD-5). **(3)** Biên nhận mỗi lượt ghi model, bốn số token thô và phiên bản bảng giá đã dùng; bảng giá công khai, phiên bản cũ không sửa, để bên thứ ba tính lại ra đúng số tiền. Bên bán tự đếm token thì phép tính lại đó chỉ kiểm được phép nhân, chưa kiểm được số token, nên RD-2 mới thoả một phần và dòng giá vẫn bị chặn. **(4)** Nêu chỗ làm tròn: cộng mọi khoản của một lượt rồi mới làm tròn lên một lần |
| **COORDINATION** (điều phối nhiều agent) | Không phải resource — nó là **service vector**, đã có §4 phục vụ | Không cấp. Nếu ai đòi mã riêng, hỏi họ nó đo bằng gì |
| **Giữ chỗ / cọc** (AladinWork `holdDeposit`) | Chưa cài; spec tự đánh dấu `[PARAM]` chưa chốt (`AladinWork/Specs/Task/Task-Schedule-ExtraFee-JobTypeGov-v2.md:7,138-149`) | Cọc **không phải** tiêu thụ tài nguyên — nó là tài sản hoàn lại. Thuộc Treasury, không thuộc từ điển |
| **Phụ phí thời-giá** (`surchargeIndex`) | Chưa cài (cùng nguồn trên) | Là **hệ số nhân**, không phải tài nguyên. Thuộc PC-5 (hệ số cầu), không thuộc từ điển |
| **`personhood_level`** | Hiện chỉ là cờ nhị phân `personhood_ok`, và bị **gán cứng `true`** tại `AladinWork/Core/server.js:319` | Không phải tài nguyên. Ghi ở đây vì nó hay bị lôi vào công thức phí như một hệ số nhân — mà một cờ gán cứng thì nhân vào không có nghĩa |

---

## 6. Cái tệp này KHÔNG làm được

Viết ra để không ai trích dẫn nó quá tay:

1. **Không làm cho lời khai thành sự thật.** Từ điển chốt *nghĩa* của `op_count`, không chốt *tính
   đúng*. Provider khai vống thì từ điển không bắt được — đó là việc của biên nhận (Math-Spec §13),
   nơi bên chịu thiệt chính là bên đã kiểm.
2. **Không có số nào ở đây là giá.** Mọi con số trong tệp này là hằng đơn vị (2^30, 1000 token,
   3600 giây) hoặc trần kỹ thuật (`max_op_prices`, RD-6), không phải tiền.
3. **Không ràng buộc được repo khác.** Ba đề nghị ở §3.2–3.4 (LampNet sửa chú thích GB, TigerAgent
   tách bốn số khi khai ra hệ) là **đề nghị**. Registry chỉ ràng buộc được thứ đi qua cổng đăng ký.
4. **Chưa có bộ kiểm, và chưa cả có Ô ĐỂ KHAI.** `tools/check-registration.mjs` chưa validate
   vector §4 — nhưng thiếu sót đứng trước nó nặng hơn: `Registrations/template.md` và
   `Registrations/codes.json` không có trường nào cho `op_type` / `op_count`, nên một đội muốn khai
   đúng RD-9 cũng không biết viết vào đâu. Trình tự vá là **ô trước, phép kiểm sau**. Việc còn nợ,
   đã ghi ở `../DevStatus.md` mục "Việc còn treo".
5. **Không biết ai bấm nút cấp mã.** RD-1 và RD-5 nói mã nào **được** cấp, không nói **ai** cấp và
   theo quy trình nào. `../REGISTRATION-STANDARD.md` §5 chỉ gác việc duyệt **platform**, không gác việc
   cấp **`op_type`**. Chừng nào chỗ trống đó còn, vế "từ chối mã trùng nghĩa" của RD-1 là một luật
   không có người thi hành. Việc còn nợ, và nó thuộc chuẩn đăng ký chứ không thuộc tệp này.

---

_Registry agent_
