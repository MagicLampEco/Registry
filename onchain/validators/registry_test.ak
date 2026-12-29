// Validator tests cho registry (spend validator — cập nhật / di trú entry platform).
//
// Phủ (UpdateEntry): cập nhật đúng (pass); thiếu chữ ký authority (fail); đổi identity
//      bất biến kể cả beacon_policy (fail); out KHÔNG mang beacon NFT (fail); mint≠0
//      (fail); 2 entry input cùng script (fail); cut_bps>10000 (fail); out ở ví thường
//      (fail); Retired là cuối của đường Update (fail); tách quyền authority ↔ đồng
//      thuận quản trị (Paused tự quyết pass / Retire + đổi cut_bps thiếu đồng thuận
//      fail, đủ hai bên pass); spec_version đổi (fail); rút bớt token/ADA (fail).
// Phủ (MigrateEntry): di trú hồ sơ Retired (pass — chính lỗ đang vá); đổi status (fail);
//      new_spec_version không tiến (fail); thiếu đồng thuận quản trị (fail); đích trùng
//      chính mình (fail); đổi trường định danh (fail); đồng thuận qua withdrawal (pass);
//      đổi governance_ref khi di trú phải có đồng thuận CẢ ref cũ LẪN ref mới (M-GOV2:
//      thiếu vế mới fail, thiếu vế cũ fail, đủ hai bên pass, không đổi ref pass).
//
// Phong cách mirror custody_seed_test.ak: placeholder tx, beacon NFT trong value,
// authority vkh đặt trong extra_signatories.

use aiken/builtin
use aiken/collection/list
use cardano/address.{Credential, Script, VerificationKey}
use cardano/assets
use cardano/transaction.{
  Input, Output, OutputReference, Transaction, placeholder,
}
use magiclamp/registry/platform.{
  Active, CloseEntry, MigrateEntry, Paused, PlatformEntry, PlatformStatus,
  Retired, UpdateEntry,
}
use magiclamp/registry/types.{AssetKey}
use magiclamp/registry/util
use registry

// ── Hằng số test ──
const beacon_policy: assets.PolicyId =
  #"b3acb3acb3acb3acb3acb3acb3acb3acb3acb3acb3acb3acb3acb3ac"

const authority: ByteArray = #"a07a01"

// script hash registry validator (param own_ref trỏ vào input ở đây).
const reg_sh: ByteArray =
  #"4e6f4e6f4e6f4e6f4e6f4e6f4e6f4e6f4e6f4e6f4e6f4e6f4e6f4e6f"

// script hash registry validator MỚI (đích di trú).
const new_reg_sh: ByteArray =
  #"7e777e777e777e777e777e777e777e777e777e777e777e777e777e77"

// stake credential dùng dựng BIẾN THỂ STAKE của một script hash — cùng payment
// credential, khác địa chỉ (U-ADDR / M-ADDR).
const stake_sh: ByteArray =
  #"57a4e57a57a4e57a57a4e57a57a4e57a57a4e57a57a4e57a57a4e57a"

const platform_id: ByteArray = #"706b"

const instance_id: ByteArray = #"abcd"

const custody_hash: ByteArray =
  #"c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0c0"

const seed_policy: ByteArray =
  #"5eed5eed5eed5eed5eed5eed5eed5eed5eed5eed5eed5eed5eed5eed"

const governance_ref: ByteArray =
  #"99999999999999999999999999999999999999999999999999999999"

// Cổng quản trị MỚI (đích bàn giao ở U-GOV2).
const new_governance_ref: ByteArray =
  #"88888888888888888888888888888888888888888888888888888888"

const lamp_policy: ByteArray =
  #"1a3b1a3b1a3b1a3b1a3b1a3b1a3b1a3b1a3b1a3b1a3b1a3b1a3b1a3b"

const lamp_name: ByteArray = #"4c414d50"

// governance_ref dài SAI (27 và 29 byte) — script hash Cardano luôn 28.
const gov_27: ByteArray =
  #"999999999999999999999999999999999999999999999999999999"

const gov_29: ByteArray =
  #"9999999999999999999999999999999999999999999999999999999999"

// Khoá ký vận hành của app (`app_signer`): 28 byte = đúng hình dạng; 27 byte = sai.
const app_signer_hash: ByteArray =
  #"abababababababababababababababababababababababababababab"

const app_signer_hash_27: ByteArray =
  #"ababababababababababababababababababababababababababab"

const app_signer_script_hash: ByteArray =
  #"cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"

// Lời khai NỀN: bit 0 PhoenixKey · bit 1 MAGIC · bit 2 LampNet · bit 3 VeData.
// 15 = bốn nền đủ; 7 = thiếu VeData (một lời khai KHÁC, vẫn hợp hình dạng).
const substrate_all_four: Int = 15

const substrate_no_vedata: Int = 7

fn accepted() -> List<AssetKey> {
  [
    AssetKey { policy: #"", name: #"" },
    AssetKey { policy: lamp_policy, name: lamp_name },
  ]
}

// Entry input (đã đăng ký, status Active, lược đồ v2).
fn entry_in() -> PlatformEntry {
  PlatformEntry {
    spec_version: platform.spec_version_v2,
    platform_id,
    instance_id,
    custody_hash,
    seed_policy,
    beacon_policy,
    governance_ref,
    accepted_assets: accepted(),
    cut_bps: 1000,
    created_epoch: 5,
    status: Active,
    // Khai đủ BỐN nền (bit 0..3): PhoenixKey · MAGIC · LampNet · VeData.
    substrate_flags: substrate_all_four,
    app_signer: VerificationKey(app_signer_hash),
  }
}

// own_ref: tham chiếu UTxO entry đang spend.
fn own_ref() -> OutputReference {
  util.mk_ref(0)
}

// Value entry mang beacon NFT (beacon_policy, platform_id) qty 1 + min-ADA (U-NFT).
fn with_nft(name: ByteArray) -> assets.Value {
  assets.from_lovelace(2_000_000) |> assets.add(beacon_policy, name, 1)
}

// Input entry ở SCRIPT registry (mang beacon NFT + datum).
fn reg_input(ref: OutputReference, name: ByteArray, e: PlatformEntry) -> Input {
  util.mk_input(
    ref,
    util.mk_output(util.script_address(reg_sh), with_nft(name), e),
  )
}

// Output entry ở SCRIPT registry (mang beacon NFT + datum).
fn reg_output(name: ByteArray, e: PlatformEntry) -> Output {
  util.mk_output(util.script_address(reg_sh), with_nft(name), e)
}

// Output entry ở SCRIPT registry MỚI (đích di trú).
fn new_reg_output(name: ByteArray, e: PlatformEntry) -> Output {
  util.mk_output(util.script_address(new_reg_sh), with_nft(name), e)
}

// Input CHỨNG MINH đồng thuận quản trị: một UTxO ở Script(governance_ref) bị CHI TIÊU
// trong cùng tx ⇒ validator quản trị của platform đã chạy và cho phép.
fn gov_input() -> Input {
  util.mk_input(
    util.mk_ref(5),
    util.mk_output_no_datum(
      util.script_address(governance_ref),
      assets.from_lovelace(2_000_000),
    ),
  )
}

// Input CHỨNG MINH đồng thuận của cổng quản trị MỚI (vế thứ hai của bàn giao U-GOV2).
fn new_gov_input() -> Input {
  util.mk_input(
    util.mk_ref(6),
    util.mk_output_no_datum(
      util.script_address(new_governance_ref),
      assets.from_lovelace(2_000_000),
    ),
  )
}

// Input chứng minh "một script BẤT KỲ đã chạy trong tx" — đặt ở script hash tuỳ ý.
// Cần khi hồ sơ trỏ `governance_ref` vào một hash đặc biệt (registry đích, registry cũ):
// muốn cô lập chốt đang thử thì U-GOV2/M-GOV2 phải THOẢ, chứ không được là chỗ bài chết.
fn script_input(ix: Int, sh: ByteArray) -> Input {
  util.mk_input(
    util.mk_ref(ix),
    util.mk_output_no_datum(
      util.script_address(sh),
      assets.from_lovelace(2_000_000),
    ),
  )
}

// Hồ sơ NỬA VỜI: giữ nguyên ba trường định danh kho nhưng `accepted_assets` rỗng ⇒ KHÔNG
// thuộc hạng nào (`shape_custodial` sai vì accepted rỗng, `shape_non_custodial` sai vì
// instance_id/custody_hash/seed_policy khác rỗng). Chỉ dùng làm datum VÀO — validator
// không ép hình dạng của datum vào, nên trạng thái này biểu diễn được trên chuỗi.
fn entry_half_shape() -> PlatformEntry {
  PlatformEntry { ..entry_in(), accepted_assets: [] }
}

// Dựng tx cập nhật: inputs, outputs, mint, ký authority (extra_signatories).
fn upd_tx(
  inputs: List<Input>,
  outputs: List<Output>,
  mint: assets.Value,
  signers: List<ByteArray>,
) -> Transaction {
  Transaction {
    ..placeholder,
    inputs,
    outputs,
    mint,
    extra_signatories: signers,
  }
}

fn run(datum: PlatformEntry, tx: Transaction) -> Bool {
  registry.registry.spend(authority, Some(datum), UpdateEntry, own_ref(), tx)
}

fn run_migrate(
  datum: PlatformEntry,
  dest: ByteArray,
  new_version: Int,
  tx: Transaction,
) -> Bool {
  registry.registry.spend(
    authority,
    Some(datum),
    MigrateEntry { new_registry_hash: dest, new_spec_version: new_version },
    own_ref(),
    tx,
  )
}

// ════════════════════════════════════════════════════════════
// 1. CẬP NHẬT ĐÚNG (pass) — authority ký, 1 entry in + 1 out theo script hash,
//    beacon NFT bảo toàn in&out, identity bất biến, đổi status Active→Paused.
//    Active↔Paused ĐẢO NGƯỢC ĐƯỢC ⇒ authority tự quyết, KHÔNG cần đồng thuận quản trị.
// ════════════════════════════════════════════════════════════
test update_happy() {
  let e_out = PlatformEntry { ..entry_in(), status: Paused }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 2. THIẾU CHỮ KÝ AUTHORITY (fail) — U-SIG.
// ════════════════════════════════════════════════════════════
test update_no_authority_sig() fail {
  let e_out = PlatformEntry { ..entry_in(), status: Paused }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [#"deadbeef"],
    )
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 3. ĐỔI IDENTITY BẤT BIẾN (fail) — U-ID (identity_preserved).
//    Đổi instance_id ở out → identity_preserved fail.
//    Out vẫn mang beacon NFT name=platform_id (giữ U-NFT) để cô lập = U-ID.
// ════════════════════════════════════════════════════════════
test update_identity_tamper() fail {
  let e_out = PlatformEntry { ..entry_in(), instance_id: #"ffff" }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 3b. Đổi beacon_policy (trường định danh THỨ SÁU, mới ở v2) → fail.
//     Nếu không khoá, kẻ đổi được beacon_policy sẽ tự chọn policy mà U-NFT đối chiếu.
test update_identity_tamper_beacon_policy() fail {
  let e_out = PlatformEntry { ..entry_in(), beacon_policy: #"dead" }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 4. OUT KHÔNG MANG BEACON NFT (fail) — U-NFT (has_one_nft out).
//    Out ở đúng script hash + datum hợp lệ nhưng value KHÔNG có beacon NFT.
// ════════════════════════════════════════════════════════════
test update_drop_beacon_nft() fail {
  let e_out = PlatformEntry { ..entry_in(), status: Paused }
  let out =
    util.mk_output(
      util.script_address(reg_sh),
      assets.from_lovelace(2_000_000),
      e_out,
    )
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [out],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 4b. Ô hồ sơ KHÔNG MANG beacon NFT ở CẢ HAI ĐẦU (fail) — U-NFT, cặp `has_one_nft` vào+ra.
//     So với `update_happy` đổi ĐÚNG MỘT thứ: beacon NFT vắng mặt (value ở cả input lẫn
//     output chỉ còn min-ADA), nên U-VALUE vẫn thoả và cặp U-NFT là chốt duy nhất bị vi
//     phạm. Đây là ca "ô hồ sơ giả" — một UTxO tự dựng ở địa chỉ registry với datum bịa,
//     không mang beacon NFT thật; nếu đi qua được thì nó có quyền tài phán như hồ sơ thật.
//     ⚠ ĐỌC ĐÚNG SỨC MẠNH: bài này ghim CẶP, không ghim từng dòng. `identity_preserved`
//     (U-ID) ép `platform_id`/`beacon_policy` giống nhau hai đầu và `value_not_drained`
//     (U-VALUE) ép phần native asset hai đầu BẰNG NHAU ⇒ hai dòng `has_one_nft` tương
//     đương logic, không tx nào vi phạm dòng này mà thoả dòng kia. Bài 4
//     (`update_drop_beacon_nft`) bỏ NFT ở MỘT đầu nên nó chết ở U-VALUE khi cặp bị gỡ.
// ════════════════════════════════════════════════════════════
test update_no_beacon_nft_in_and_out() fail {
  let e_out = PlatformEntry { ..entry_in(), status: Paused }
  let bare = assets.from_lovelace(2_000_000)
  let in_bare =
    util.mk_input(
      own_ref(),
      util.mk_output(util.script_address(reg_sh), bare, entry_in()),
    )
  let out_bare = util.mk_output(util.script_address(reg_sh), bare, e_out)
  let tx = upd_tx([in_bare], [out_bare], assets.zero, [authority])
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 5. TX CÓ MINT ≠ 0 (fail) — U-MINT-0 (update không đụng beacon supply).
// ════════════════════════════════════════════════════════════
test update_mint_rejected() fail {
  let e_out = PlatformEntry { ..entry_in(), status: Paused }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [reg_output(platform_id, e_out)],
      assets.add(assets.zero, beacon_policy, #"ffff", 1),
      [authority],
    )
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 6. 2 ENTRY INPUT CÙNG SCRIPT HASH (fail) — U-SINGLE (count_inputs_at_script == 1).
// ════════════════════════════════════════════════════════════
test update_double_entry() fail {
  let e_out = PlatformEntry { ..entry_in(), status: Paused }
  let in1 = reg_input(own_ref(), platform_id, entry_in())
  let in2 = reg_input(util.mk_ref(1), platform_id, entry_in())
  let tx =
    upd_tx(
      [in1, in2],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 6b. 2 ENTRY OUTPUT CÙNG SCRIPT HASH (fail) — U-SINGLE vế RA
//     (`count_outputs_at_script(tx.outputs, own_hash) == 1`). So với `update_happy` đổi
//     ĐÚNG MỘT thứ: danh sách output có thêm một bản sao Y HỆT ô hồ sơ.
//     Vì sao cần bài riêng, tách khỏi bài 6 (vế VÀO): `output_at_script` lấy ô ĐẦU TIÊN,
//     nên bỏ vế đếm RA đi thì mọi chốt sau vẫn đọc ô thứ nhất và đều thoả — một lần chi
//     tiêu đẻ ra HAI ô hồ sơ ở registry, cả hai cùng khai một platform_id.
// ════════════════════════════════════════════════════════════
test update_double_entry_output() fail {
  let e_out = PlatformEntry { ..entry_in(), status: Paused }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [reg_output(platform_id, e_out), reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 7. MUTABLE INVALID (fail) — U-MUT (mutable_fields_valid): cut_bps > 10000 ở out.
//    Identity bất biến (giữ 6 field) để cô lập = U-MUT.
// ════════════════════════════════════════════════════════════
test update_mutable_invalid() fail {
  let e_out = PlatformEntry { ..entry_in(), cut_bps: 10001 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 8. ENTRY OUT Ở VÍ THƯỜNG (fail) — U-SINGLE.
//    Out mang beacon NFT + datum hợp lệ nhưng ở địa chỉ ví (VerificationKey).
//    count_outputs_at_script(reg_sh) == 0 → chặn (NFT không lạc khỏi registry).
// ════════════════════════════════════════════════════════════
test update_out_not_script() fail {
  let e_out = PlatformEntry { ..entry_in(), status: Paused }
  let out = util.mk_output(util.vk_address(#"a0"), with_nft(platform_id), e_out)
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [out],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 9. U-TERMINAL — Retired là trạng thái CUỐI của đường Update (chống revive).
// ════════════════════════════════════════════════════════════
// 9a. entry_in Retired → thử update (sang Active) FAIL — entry_in.status != Retired.
test update_retired_terminal() fail {
  let e_in = PlatformEntry { ..entry_in(), status: Retired }
  let e_out = PlatformEntry { ..entry_in(), status: Active }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in)],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(e_in, tx)
}

// 9b. entry_in Paused → out Active PASS — revive từ Paused vẫn cho phép
//     (chỉ Retired là cuối; Paused chưa terminal, và Paused↔Active không cần
//     đồng thuận quản trị vì đảo ngược được).
test update_paused_to_active() {
  let e_in = PlatformEntry { ..entry_in(), status: Paused }
  let e_out = PlatformEntry { ..entry_in(), status: Active }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in)],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(e_in, tx)
}

// ════════════════════════════════════════════════════════════
// 10. U-GOV — tách quyền: việc KHÔNG đảo ngược được đòi CẢ authority LẪN đồng thuận
//     quản trị của chính platform.
// ════════════════════════════════════════════════════════════
// 10a. Active → Retired CHỈ có chữ ký authority (fail). Đây là lỗ v1: một chữ ký là đủ
//      để khai tử vĩnh viễn một dịch vụ đang sống, không cần họ biết.
test update_retire_authority_only() fail {
  let e_out = PlatformEntry { ..entry_in(), status: Retired }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 10b. Active → Retired có CẢ HAI (pass) — đường retire hợp lệ.
test update_retire_with_consent() {
  let e_out = PlatformEntry { ..entry_in(), status: Retired }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 10c. Đổi cut_bps CHỈ có authority (fail) — tỉ lệ cắt là tiền của platform.
test update_cut_bps_authority_only() fail {
  let e_out = PlatformEntry { ..entry_in(), cut_bps: 2000 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 10d. Đổi cut_bps có CẢ HAI (pass).
test update_cut_bps_with_consent() {
  let e_out = PlatformEntry { ..entry_in(), cut_bps: 2000 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 10e. Đổi governance_ref có ĐỦ BA bên (pass) — authority + cổng quản trị CŨ (bên đương
//      nhiệm phải đồng ý cả khi bị thay) + cổng quản trị MỚI (U-GOV2: bàn giao hai chiều,
//      ref mới phải CHẠY ĐƯỢC ngay trong tx bàn giao). Trước đợt vá này chỉ cần ref CŨ.
test update_governance_ref_with_consent() {
  let e_out = PlatformEntry { ..entry_in(), governance_ref: new_governance_ref }
  let tx =
    upd_tx(
      [
        reg_input(own_ref(), platform_id, entry_in()),
        gov_input(),
        new_gov_input(),
      ],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 10f. Đồng thuận qua WITHDRAWAL từ Script(governance_ref) (pass) — kiểu tích hợp thứ
//      hai; Registry không ép platform phải giữ state UTxO mới quản trị được.
test update_retire_consent_by_withdrawal() {
  let e_out = PlatformEntry { ..entry_in(), status: Retired }
  let tx =
    Transaction {
      ..upd_tx(
        [reg_input(own_ref(), platform_id, entry_in())],
        [reg_output(platform_id, e_out)],
        assets.zero,
        [authority],
      ),
      withdrawals: [Pair(Script(governance_ref), 0)],
    }
  run(entry_in(), tx)
}

// 10g. Đồng thuận SAI ĐỊA CHỈ (fail) — input ở một script khác governance_ref không
//      chứng minh được gì.
test update_retire_wrong_governance() fail {
  let e_out = PlatformEntry { ..entry_in(), status: Retired }
  let fake =
    util.mk_input(
      util.mk_ref(5),
      util.mk_output_no_datum(
        util.script_address(
          #"11111111111111111111111111111111111111111111111111111111",
        ),
        assets.from_lovelace(2_000_000),
      ),
    )
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), fake],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 11. U-VER — UpdateEntry KHÔNG được đổi spec_version (nâng phiên bản phải đi
//     đường MigrateEntry, nơi có đồng thuận quản trị).
// ════════════════════════════════════════════════════════════
test update_spec_version_changed() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 12. U-VALUE — không rút bớt khỏi ô hồ sơ.
// ════════════════════════════════════════════════════════════
// 12a. Rút bớt ADA (fail).
test update_drain_lovelace() fail {
  let e_out = PlatformEntry { ..entry_in(), status: Paused }
  let out =
    util.mk_output(
      util.script_address(reg_sh),
      assets.from_lovelace(1_000_000)
        |> assets.add(beacon_policy, platform_id, 1),
      e_out,
    )
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [out],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 12b. Rút token khác khỏi ô hồ sơ (fail) — input có LAMP, output không.
//      Beacon NFT vẫn bảo toàn ⇒ cô lập nguyên nhân = U-VALUE, không phải U-NFT.
test update_drain_token() fail {
  let e_out = PlatformEntry { ..entry_in(), status: Paused }
  let in_val =
    with_nft(platform_id) |> assets.add(lamp_policy, lamp_name, 1_000)
  let inp =
    util.mk_input(
      own_ref(),
      util.mk_output(util.script_address(reg_sh), in_val, entry_in()),
    )
  let tx =
    upd_tx([inp], [reg_output(platform_id, e_out)], assets.zero, [authority])
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 13. MigrateEntry — đường di trú sang registry validator MỚI.
// ════════════════════════════════════════════════════════════
// 13a. Di trú một hồ sơ RETIRED (pass) — CHÍNH LÀ LỖ ĐANG VÁ: trước v2, hồ sơ Retired
//      kẹt ở validator cũ khi xoay quyền đăng ký.
test migrate_retired_ok() {
  let e_in = PlatformEntry { ..entry_in(), status: Retired }
  let e_out = PlatformEntry { ..e_in, spec_version: 3 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(e_in, new_reg_sh, 3, tx)
}

// 13b. Di trú hồ sơ Active (pass) — đường chung, không chỉ dành cho Retired.
test migrate_active_ok() {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 14. Di trú mà ĐỔI STATUS (fail) — M-STATUS: nếu không, di trú thành Retire trá hình
//     (né đúng cái cổng đồng thuận vừa dựng ở U-GOV).
test migrate_status_changed() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3, status: Retired }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 15. new_spec_version KHÔNG tiến (fail) — M-VER (bằng phiên bản cũ).
test migrate_version_not_forward() fail {
  let e_out = entry_in()
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, platform.spec_version_v2, tx)
}

// 15b. Datum out khai phiên bản KHÁC redeemer (fail) — M-VER vế sau.
test migrate_version_datum_mismatch() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 4 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 16. Di trú KHÔNG có đồng thuận quản trị (fail) — M-GOV.
test migrate_no_governance_consent() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 16b. Di trú thiếu chữ ký authority (fail) — M-SIG.
test migrate_no_authority_sig() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [#"deadbeef"],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 17. Đích di trú TRÙNG chính mình (fail) — M-DEST. Nếu cho phép, MigrateEntry thành
//     một đường Update KHÔNG có U-TERMINAL / U-VER.
test migrate_dest_is_self() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), reg_sh, 3, tx)
}

// 18. Di trú mà đổi MỘT trong sáu trường định danh (fail) — M-ID.
//     Chọn custody_hash (trỏ kho khác = platform khác).
test migrate_identity_tamper() fail {
  let e_out =
    PlatformEntry {
      ..entry_in(),
      spec_version: 3,
      custody_hash: #"deaddeaddeaddeaddeaddeaddeaddeaddeaddeaddeaddeaddeaddead",
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 18b. Di trú mà mint/burn (fail) — M-MINT-0.
test migrate_mint_rejected() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.add(assets.zero, beacon_policy, #"ffff", 1),
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 18c. Di trú mà output đích KHÔNG mang beacon NFT (fail) — M-NFT.
test migrate_drop_beacon_nft() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let out =
    util.mk_output(
      util.script_address(new_reg_sh),
      assets.from_lovelace(2_000_000),
      e_out,
    )
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [out],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 18c'. Di trú mà ô hồ sơ KHÔNG MANG beacon NFT ở CẢ HAI ĐẦU (fail) — M-NFT, cặp
//       `has_one_nft` vào+ra. So với `migrate_active_ok` đổi ĐÚNG MỘT thứ: beacon NFT vắng
//       mặt ở cả input lẫn output, nên M-VALUE vẫn thoả.
//       ⚠ Ghim CẶP, không ghim từng dòng — cùng lý do như bài 4b ở nhánh Update: M-ID ép
//       `platform_id`/`beacon_policy` giống nhau hai đầu và M-VALUE ép phần native asset
//       hai đầu bằng nhau ⇒ hai dòng `has_one_nft` tương đương logic. Bài 18c bỏ NFT ở MỘT
//       đầu nên khi cặp bị gỡ nó chết ở M-VALUE.
test migrate_no_beacon_nft_in_and_out() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let bare = assets.from_lovelace(2_000_000)
  let in_bare =
    util.mk_input(
      own_ref(),
      util.mk_output(util.script_address(reg_sh), bare, entry_in()),
    )
  let out_bare = util.mk_output(util.script_address(new_reg_sh), bare, e_out)
  let tx = upd_tx([in_bare, gov_input()], [out_bare], assets.zero, [authority])
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 18d. Di trú mà rút bớt ADA khỏi ô hồ sơ (fail) — M-VALUE.
test migrate_drain_lovelace() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let out =
    util.mk_output(
      util.script_address(new_reg_sh),
      assets.from_lovelace(1_000_000)
        |> assets.add(beacon_policy, platform_id, 1),
      e_out,
    )
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [out],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 18e. HAI hồ sơ cùng script trong một tx di trú (fail) — M-DEST vế "đúng 1 input"
//      (chống double satisfaction: một output đích thoả cho hai input).
test migrate_double_entry() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let in1 = reg_input(own_ref(), platform_id, entry_in())
  let in2 = reg_input(util.mk_ref(1), platform_id, entry_in())
  let tx =
    upd_tx(
      [in1, in2, gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 18f. HAI output ở registry ĐÍCH trong một tx di trú (fail) — M-DEST vế "đúng 1 output ở
//      đích" (`count_outputs_at_script(tx.outputs, new_registry_hash) == 1`). So với
//      `migrate_active_ok` đổi ĐÚNG MỘT thứ: thêm một bản sao Y HỆT ô hồ sơ đích.
//      Đối xứng bắt buộc với 18e (vế "đúng 1 input"): `output_at_script` lấy ô ĐẦU TIÊN,
//      nên bỏ vế đếm RA đi thì mọi chốt sau vẫn đọc ô thứ nhất và đều thoả — một hồ sơ đi
//      vào, hai hồ sơ hạ cánh ở registry mới.
test migrate_double_dest_output() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out), new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// ════════════════════════════════════════════════════════════
// 19. S-GOVSELF — hồ sơ khai `governance_ref` = chính registry ⇒ cổng đồng thuận TỰ
//     THOẢ. Ô hồ sơ đang chi tiêu LUÔN nằm ở Script(own_hash), nên
//     `governance_consented` thành hằng True vĩnh viễn và rào "hai bên" biến mất.
//     Ba PoC từng PASS trước bản vá: `poc_self_gov_retire_by_authority_alone`,
//     `poc_self_gov_migrate_by_authority_alone`, `poc_register_with_self_gov_accepted`.
// ════════════════════════════════════════════════════════════
// Hồ sơ độc: governance_ref == script hash của chính registry.
fn entry_self_gov() -> PlatformEntry {
  PlatformEntry { ..entry_in(), governance_ref: reg_sh }
}

// 19a. Retire CHỈ bằng chữ ký authority, không có input quản trị riêng nào (fail).
//      Trước bản vá: input hồ sơ ở Script(reg_sh) tự đóng vai "đồng thuận" ⇒ PASS.
test update_self_gov_retire_rejected() fail {
  let e_out = PlatformEntry { ..entry_self_gov(), status: Retired }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_self_gov())],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_self_gov(), tx)
}

// 19b. Đổi cut_bps CHỈ bằng chữ ký authority trên hồ sơ tự-quản-trị (fail).
test update_self_gov_cut_bps_rejected() fail {
  let e_out = PlatformEntry { ..entry_self_gov(), cut_bps: 9000 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_self_gov())],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_self_gov(), tx)
}

// 19c. Di trú CHỈ bằng chữ ký authority trên hồ sơ tự-quản-trị (fail) — M-GOV bị vô
//      hiệu hoá theo đúng cách trên.
test migrate_self_gov_rejected() fail {
  let e_out = PlatformEntry { ..entry_self_gov(), spec_version: 3 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_self_gov())],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_self_gov(), new_reg_sh, 3, tx)
}

// 19f. XOAY `governance_ref` RA KHỎI hồ sơ tự-quản-trị (fail) — canh ĐÚNG S-GOVSELF
//      (`expect entry_in.governance_ref != own_hash`), và là bài DUY NHẤT trong nhóm 19
//      làm được việc đó.
//      Vì sao 19a/19b/19c KHÔNG canh được S-GOVSELF: cả ba giữ `governance_ref = reg_sh`
//      Ở CẢ DATUM RA, nên gỡ S-GOVSELF đi thì chúng chết ở U-GOVSELF-OUT / M-GOVSELF-OUT
//      — vẫn đỏ, nhưng đỏ ở một chốt khác (đo bằng đột biến). Bài này ghi datum RA trỏ
//      sang một ref hợp lệ khác, nên hai chốt kia thoả.
//      Đòn thật: `governance_ref` vào == own_hash làm `governance_consented` tự thoả bằng
//      CHÍNH ô hồ sơ đang chi tiêu ⇒ U-GOV (đổi trường quản trị phải có đồng thuận) thành
//      thủ tục rỗng ⇒ authority MỘT MÌNH chỉ định cổng quản trị mới cho platform.
//      So với `update_happy` đổi ĐÚNG MỘT thứ về bản chất: `governance_ref` của datum VÀO
//      (kèm hai thứ bắt buộc đi theo — datum ra phải trỏ ref mới, và ref mới phải có bằng
//      chứng chạy được, nếu không bài lại chết ở U-GOV2 thay vì ở S-GOVSELF).
test update_self_gov_ref_rotation_rejected() fail {
  let e_out =
    PlatformEntry { ..entry_self_gov(), governance_ref: new_governance_ref }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_self_gov()), new_gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_self_gov(), tx)
}

// 19d/19e. governance_ref ở datum ĐÍCH dài sai (27 / 29 byte) → U-MUT chặn.
//     Giá trị rác trỏ tới script không thể tồn tại ⇒ đồng thuận không bao giờ thoả ⇒
//     hồ sơ khoá chết (không Retire được, không di trú tiếp được).
test update_gov_ref_27_bytes() fail {
  let e_out = PlatformEntry { ..entry_in(), governance_ref: gov_27 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

test update_gov_ref_29_bytes() fail {
  let e_out = PlatformEntry { ..entry_in(), governance_ref: gov_29 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 20. M-MUT — MigrateEntry KHÔNG được ghi ra hồ sơ TỰ KHOÁ CHẾT.
//     PoC từng PASS: `poc_migrate_writes_out_of_range_fields`. Nhánh Migrate sinh ra để
//     CỨU hồ sơ kẹt, mà lại tự tạo lại đúng cái kẹt đó.
// ════════════════════════════════════════════════════════════
test migrate_out_of_range_fields_rejected() fail {
  let e_out =
    PlatformEntry {
      ..entry_in(),
      spec_version: 3,
      governance_ref: #"",
      cut_bps: 99999,
      accepted_assets: [],
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 20b. Chỉ đổi cut_bps ra ngoài dải ở đích (fail) — cô lập vế cut_bps của M-MUT.
test migrate_cut_bps_out_of_range() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3, cut_bps: 99999 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// ════════════════════════════════════════════════════════════
// 21. M-DEST 28 byte — đích di trú phải là script hash THẬT.
//     PoC từng PASS: `poc_migrate_dest_hash_1_byte`. `is_at_script` chỉ so bytes ⇒ di trú
//     tới #"00" là "hợp lệ" ⇒ beacon NFT + min-ADA bay tới địa chỉ script KHÔNG TỒN TẠI
//     và KHÔNG THỂ tồn tại ⇒ mất beacon và ADA vĩnh viễn.
// ════════════════════════════════════════════════════════════
test migrate_dest_hash_1_byte() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let out =
    util.mk_output(util.script_address(#"00"), with_nft(platform_id), e_out)
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [out],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), #"00", 3, tx)
}

// ════════════════════════════════════════════════════════════
// 22. U-REVIVE — tách chiều `Active → Paused` và `Paused → Active`.
//     LỖ (đội đỏ, Nghiêm trọng): nếu cả hai chiều chỉ cần authority thì authority đặt
//     Paused rồi KHÔNG BAO GIỜ ký lại — platform không có cách tự đảo ngược. Hiệu ứng
//     thật = gỡ vĩnh viễn, mà KHÔNG đi qua rào "hai bên". Nguồn cao hơn:
//     Launch/Whitepaper-MagicLamp-Ecosystem-(Vi).md:201 §8 bước 7.
// ════════════════════════════════════════════════════════════
// 22a. Paused → Active CHỈ có đồng thuận quản trị, mọi trường khác Y HỆT (pass).
test update_revive_by_governance_only() {
  let e_in = PlatformEntry { ..entry_in(), status: Paused }
  let e_out = PlatformEntry { ..entry_in(), status: Active }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [],
    )
  run(e_in, tx)
}

// 22b. Hồi sinh KÈM đổi cut_bps, chỉ có đồng thuận (fail) — nếu lỏng, platform tự mở lại
//      kèm sửa tỉ lệ cắt, đi vòng qua đúng U-GOV vừa dựng.
test update_revive_with_cut_bps_change() fail {
  let e_in = PlatformEntry { ..entry_in(), status: Paused }
  let e_out = PlatformEntry { ..entry_in(), status: Active, cut_bps: 2000 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [],
    )
  run(e_in, tx)
}

// 22c. Hồi sinh KÈM đổi governance_ref, chỉ có đồng thuận (fail).
test update_revive_with_gov_ref_change() fail {
  let e_in = PlatformEntry { ..entry_in(), status: Paused }
  let e_out =
    PlatformEntry {
      ..entry_in(),
      status: Active,
      governance_ref: #"88888888888888888888888888888888888888888888888888888888",
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [],
    )
  run(e_in, tx)
}

// 22d. Hồi sinh KÈM đổi spec_version, chỉ có đồng thuận (fail) — U-VER chặn trước, và
//      pure_revive cũng không thoả.
test update_revive_with_spec_version_change() fail {
  let e_in = PlatformEntry { ..entry_in(), status: Paused }
  let e_out = PlatformEntry { ..entry_in(), status: Active, spec_version: 3 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [],
    )
  run(e_in, tx)
}

// 22e. Active → Paused CHỈ có đồng thuận quản trị, KHÔNG có authority (fail) —
//      chiều DỪNG vẫn là van của authority, ngoại lệ chỉ mở cho chiều HỒI SINH.
test update_pause_by_governance_only() fail {
  let e_out = PlatformEntry { ..entry_in(), status: Paused }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [],
    )
  run(entry_in(), tx)
}

// 22f. Paused → Retired CHỈ có đồng thuận (fail) — Retire luôn cần CẢ HAI bên.
test update_paused_to_retired_by_governance_only() fail {
  let e_in = PlatformEntry { ..entry_in(), status: Paused }
  let e_out = PlatformEntry { ..entry_in(), status: Retired }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [],
    )
  run(e_in, tx)
}

// 22g. Paused → Active không authority, không đồng thuận (fail) — ngoại lệ U-REVIVE đòi
//      ĐÚNG MỘT trong hai bên, không phải "miễn kiểm".
test update_revive_no_party() fail {
  let e_in = PlatformEntry { ..entry_in(), status: Paused }
  let e_out = PlatformEntry { ..entry_in(), status: Active }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in)],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [],
    )
  run(e_in, tx)
}

// ════════════════════════════════════════════════════════════
// 23. HẠNG KHÔNG KHO trên đường spend (khép issue #5 mục 3).
// ════════════════════════════════════════════════════════════
fn entry_non_custodial() -> PlatformEntry {
  PlatformEntry {
    ..entry_in(),
    instance_id: #"",
    custody_hash: #"",
    seed_policy: #"",
    accepted_assets: [],
    cut_bps: 0,
  }
}

// 23a. Cập nhật hồ sơ KHÔNG KHO (Active → Paused, authority) — pass. Hồ sơ không kho
//      không chỉ nộp được, mà còn sống được trên đường spend.
test update_non_custodial_happy() {
  let e_in = entry_non_custodial()
  let e_out = PlatformEntry { ..e_in, status: Paused }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in)],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(e_in, tx)
}

// 23b. Di trú hồ sơ KHÔNG KHO — pass.
test migrate_non_custodial_ok() {
  let e_in = entry_non_custodial()
  let e_out = PlatformEntry { ..e_in, spec_version: 3 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(e_in, new_reg_sh, 3, tx)
}

// 23c. UpdateEntry biến hồ sơ CÓ KHO thành KHÔNG KHO (fail) — chuyển hạng = đổi bản chất
//      dịch vụ, phải đăng ký mới. Chặn bởi U-ID (ba trường định danh bị xoá).
test update_shape_flip_to_non_custodial() fail {
  let e_out = entry_non_custodial()
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 23d. UpdateEntry chỉ XOÁ accepted_assets + cut_bps, giữ nguyên định danh kho (fail) —
//      trạng thái NỬA VỜI, chặn bởi U-MUT. Đây là ca U-ID KHÔNG bắt được.
test update_half_shape_clear_assets() fail {
  let e_out = PlatformEntry { ..entry_in(), accepted_assets: [], cut_bps: 0 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 23d'. Hồ sơ VÀO nửa vời được "chữa" thành CÓ KHO qua đường Update (fail) — canh ĐÚNG
//       U-SHAPE (`shape_custodial(entry_in) == shape_custodial(entry_out)`), và là bài duy
//       nhất trong nhóm 23 làm được việc đó.
//       Vì sao 23c/23d KHÔNG canh được U-SHAPE: 23c xoá ba trường định danh kho nên chết ở
//       U-ID; 23d ghi datum RA nửa vời nên chết ở U-MUT. Cả hai đều đỏ ở một chốt KHÁC —
//       gỡ U-SHAPE đi thì cả hai vẫn xanh (đo bằng đột biến).
//       Ca này lật chiều: datum VÀO là cái nửa vời (validator KHÔNG ép hình dạng datum
//       vào), datum RA hợp lệ hoàn toàn. U-ID thoả (ba trường định danh kho giữ nguyên),
//       U-MUT thoả (datum ra đúng hạng có kho) ⇒ U-SHAPE là chốt duy nhất bị vi phạm.
//       Đòn thật: một ô hồ sơ hỏng/nửa vời trên chuỗi được authority + một lần đồng thuận
//       nâng cấp lặng lẽ thành hồ sơ có kho, không đi qua cửa đăng ký.
test update_shape_repair_from_half_shape_rejected() fail {
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_half_shape()), gov_input()],
      [reg_output(platform_id, entry_in())],
      assets.zero,
      [authority],
    )
  run(entry_half_shape(), tx)
}

// 23e. MigrateEntry chuyển hạng (fail) — chặn bởi M-ID.
test migrate_shape_flip() fail {
  let e_out = PlatformEntry { ..entry_non_custodial(), spec_version: 3 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 23f. MigrateEntry xoá accepted_assets + cut_bps, giữ định danh kho (fail) — nửa vời,
//      chặn bởi M-MUT (ràng buộc MỚI của đợt này; trước đó Migrate không ép mutable).
test migrate_half_shape_clear_assets() fail {
  let e_out =
    PlatformEntry {
      ..entry_in(),
      spec_version: 3,
      accepted_assets: [],
      cut_bps: 0,
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 23f'. Hồ sơ VÀO nửa vời được "chữa" thành CÓ KHO qua đường DI TRÚ (fail) — canh ĐÚNG
//       M-SHAPE. Đối xứng bắt buộc với 23d': Migrate ghi được đúng những trường Update ghi
//       được, nên hở một cửa là hở cả hai (bài học M-GOV2).
//       23e chết ở M-ID, 23f chết ở M-MUT ⇒ gỡ M-SHAPE đi cả hai vẫn xanh.
test migrate_shape_repair_from_half_shape_rejected() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_half_shape()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_half_shape(), new_reg_sh, 3, tx)
}

// ════════════════════════════════════════════════════════════
// 24. U-GOVSELF-OUT / M-GOVSELF-OUT — nửa còn lại của S-GOVSELF: chặn ở datum RA.
//     Đợt trước chỉ chặn cửa nộp (R-GOVSELF) và datum VÀO (S-GOVSELF); datum RA chỉ bị
//     `mutable_fields_valid` ép ĐỘ DÀI 28 — mà own_hash/new_registry_hash dài đúng 28.
//     PoC tái lập trước bản vá (đã chạy, PASS): `poc_new_a1`, `poc_new_b`, `poc_new_b2`.
// ════════════════════════════════════════════════════════════
// 24a. Update ghi governance_ref = own_hash (fail). Đây là ca NGHIÊM TRỌNG: tx này chỉ
//      cần authority ký + platform đồng thuận MỘT LẦN, và sau nó ô hồ sơ KHÔNG spend được
//      bằng bất kỳ đường nào (Update, Migrate, Close đều chết ở S-GOVSELF trên datum VÀO)
//      ⇒ beacon NFT + min-ADA khoá vĩnh viễn.
//      ⚠ U-GOV2 KHÔNG bắt được ca này: entry input nằm ở Script(reg_sh) nên nó tự thoả
//      "đồng thuận của ref mới" — đúng lý do phải có một dòng riêng cho own_hash.
test update_gov_ref_to_own_hash_rejected() fail {
  let e_out = PlatformEntry { ..entry_in(), governance_ref: reg_sh }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 24b. Migrate ghi governance_ref = new_registry_hash (fail) — hồ sơ brick NGAY khi tới
//      registry mới, vì validator mới mang cùng ràng buộc S-GOVSELF.
//      Canh M-GOVSELF-OUT (`expect entry_out.governance_ref != new_registry_hash`). So với
//      `migrate_gov_ref_change_ok` đổi ĐÚNG MỘT thứ: ref mới là `new_reg_sh` thay vì một
//      hash bên thứ ba — và bằng chứng "ref mới chạy được" đi theo nó sang `Script(
//      new_reg_sh)`.
//      ⚠ Bản trước chỉ có `gov_input()` (ref cũ) ⇒ bài chết ở M-GOV2 ("ref mới phải chạy
//      được"), không ở M-GOVSELF-OUT: gỡ chốt ấy ra vẫn xanh (đo bằng đột biến).
test migrate_gov_ref_to_new_registry_rejected() fail {
  let e_out =
    PlatformEntry { ..entry_in(), spec_version: 3, governance_ref: new_reg_sh }
  let tx =
    upd_tx(
      [
        reg_input(own_ref(), platform_id, entry_in()),
        gov_input(),
        script_input(8, new_reg_sh),
      ],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 24c. Migrate ghi governance_ref = registry CŨ (fail) — không brick, nhưng biến "đồng
//      thuận quản trị" thành "có ai đó tiêu một ô hồ sơ bất kỳ ở registry cũ".
test migrate_gov_ref_to_old_registry_rejected() fail {
  let e_out =
    PlatformEntry { ..entry_in(), spec_version: 3, governance_ref: reg_sh }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 24d. Migrate ĐỔI governance_ref sang một ref hợp lệ khác, CÓ ĐỦ đồng thuận hai bên
//      (pass) — xác nhận bản vá M-GOVSELF-OUT chỉ chặn ĐÚNG hai giá trị
//      own_hash/new_registry_hash, không khoá cứng governance_ref.
//      ⚠ Ca này TRƯỚC ĐÂY chỉ có `gov_input()` (ref cũ) và vẫn PASS — đó chính là lỗ
//      M-GOV2. Nay phải kèm `new_gov_input()`; ca thiếu vế mới nằm ở 26a.
test migrate_gov_ref_change_ok() {
  let e_out =
    PlatformEntry {
      ..entry_in(),
      spec_version: 3,
      governance_ref: new_governance_ref,
    }
  let tx =
    upd_tx(
      [
        reg_input(own_ref(), platform_id, entry_in()),
        gov_input(),
        new_gov_input(),
      ],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// ════════════════════════════════════════════════════════════
// 25. U-GOV2 — BÀN GIAO HAI CHIỀU khi đổi governance_ref.
//     Ép 28 byte là guard CÚ PHÁP, không chứng minh script sống. PoC `newC4` PASS trước
//     bản vá: đổi governance_ref sang 28 byte bất kỳ chỉ cần đồng thuận ref CŨ ⇒ hồ sơ
//     treo vào một cổng chưa ai chứng minh chạy được ⇒ từ đó không sửa/gỡ/di trú được.
//     Ca ĐỦ HAI BÊN (pass) là test 10e `update_governance_ref_with_consent`.
// ════════════════════════════════════════════════════════════
// 25a. Thiếu đồng thuận ref MỚI (fail) — chỉ có authority + ref cũ (đúng luật CŨ).
test update_gov_ref_handover_missing_new() fail {
  let e_out = PlatformEntry { ..entry_in(), governance_ref: new_governance_ref }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 25b. Thiếu đồng thuận ref CŨ (fail) — bên đương nhiệm bị thay mà không được hỏi (U-GOV).
test update_gov_ref_handover_missing_old() fail {
  let e_out = PlatformEntry { ..entry_in(), governance_ref: new_governance_ref }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), new_gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 25c. Bàn giao qua WITHDRAWAL của ref mới (pass) — U-GOV2 nhận cả hai kiểu tích hợp,
//      không ép cổng quản trị mới phải giữ state UTxO.
test update_gov_ref_handover_new_by_withdrawal() {
  let e_out = PlatformEntry { ..entry_in(), governance_ref: new_governance_ref }
  let tx =
    Transaction {
      ..upd_tx(
        [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
        [reg_output(platform_id, e_out)],
        assets.zero,
        [authority],
      ),
      withdrawals: [Pair(Script(new_governance_ref), 0)],
    }
  run(entry_in(), tx)
}

// 25d. KHÔNG đổi governance_ref thì KHÔNG đòi thêm gì (pass) — Retire chỉ cần ref hiện
//      hành, U-GOV2 không phát sinh nghĩa vụ mới cho các thay đổi khác.
test update_retire_no_extra_consent_needed() {
  let e_out = PlatformEntry { ..entry_in(), status: Retired }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 26. M-GOV2 — BÀN GIAO HAI CHIỀU khi đổi governance_ref TRONG LÚC DI TRÚ.
//     CÙNG MỘT LỖ với U-GOV2, đi vòng qua cửa khác: M-GOV chỉ đòi ref CŨ, M-ID không gồm
//     `governance_ref`, M-MUT chỉ ép ĐỘ DÀI 28 ⇒ di trú ghi được một ref chưa ai chứng
//     minh là script sống. Hồ sơ tới registry mới rồi thì KHÔNG Retire được, KHÔNG di trú
//     tiếp được, KHÔNG đổi gov được. Bằng chứng thực thi trước bản vá: ca
//     `migrate_gov_ref_change_ok` (24d) PASS khi tx CHỈ có đồng thuận ref cũ.
//     Ca ĐỦ HAI BÊN (pass) là 24d sau khi sửa.
// ════════════════════════════════════════════════════════════
// 26a. Di trú + đổi governance_ref mà THIẾU đồng thuận ref MỚI (fail) — đúng hình dạng
//      của ca 24d cũ (chỉ có `gov_input()`), nay phải bị chặn.
test migrate_gov_ref_handover_missing_new() fail {
  let e_out =
    PlatformEntry {
      ..entry_in(),
      spec_version: 3,
      governance_ref: new_governance_ref,
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 26b. Di trú + đổi governance_ref mà THIẾU đồng thuận ref CŨ (fail) — M-GOV: bên đương
//      nhiệm bị thay ngay trong lúc hồ sơ rời quyền tài phán mà không được hỏi.
test migrate_gov_ref_handover_missing_old() fail {
  let e_out =
    PlatformEntry {
      ..entry_in(),
      spec_version: 3,
      governance_ref: new_governance_ref,
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), new_gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 26c. Bàn giao qua WITHDRAWAL của ref mới (pass) — M-GOV2 nhận cả hai kiểu tích hợp,
//      không ép cổng quản trị mới phải giữ state UTxO.
test migrate_gov_ref_handover_new_by_withdrawal() {
  let e_out =
    PlatformEntry {
      ..entry_in(),
      spec_version: 3,
      governance_ref: new_governance_ref,
    }
  let tx =
    Transaction {
      ..upd_tx(
        [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
        [new_reg_output(platform_id, e_out)],
        assets.zero,
        [authority],
      ),
      withdrawals: [Pair(Script(new_governance_ref), 0)],
    }
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 26d. KHÔNG đổi governance_ref khi di trú thì KHÔNG phát sinh nghĩa vụ nào (pass) —
//      chỉ ref CŨ (M-GOV) là đủ, M-GOV2 im lặng. Ca này chốt rằng bản vá không biến mọi
//      cuộc di trú thành phải-có-hai-cổng-cùng-chạy.
test migrate_gov_ref_unchanged_no_extra_consent() {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// ════════════════════════════════════════════════════════════
// 27. ĐỊA CHỈ Ô HỒ SƠ RA — U-ADDR / M-ADDR.
//
//     Loại lỗ này KHÔNG phải rút tiền (sổ không giữ giá trị — PK1) mà là TÀNG HÌNH.
//     U-SINGLE / M-DEST đếm theo PAYMENT hash (cố ý, chống double-satisfaction), nên
//     một ô ra ở biến thể stake CÙNG payment hash vẫn được đếm là "đúng 1 ô" và vẫn
//     mang beacon NFT — hợp lệ mọi đường, mà `utxosAt(<địa chỉ enterprise>)` mà
//     off-chain dựng (`scriptAddress` @ `scripts/config.ts`) KHÔNG thấy.
//
//     Hai ca dưới là phép đo cho chính bản vá: bỏ dòng `has_no_stake_part` ra thì cả
//     hai chuyển sang PASS, tức chúng không xanh nhờ một ràng buộc nào khác.
// ════════════════════════════════════════════════════════════

// 27a. Cập nhật, ô ra ở biến thể STAKE của chính registry (fail — U-ADDR).
test update_out_staked_variant() fail {
  let e_out = PlatformEntry { ..entry_in(), status: Paused }
  let staked_out =
    util.mk_output(
      util.script_address_staked(reg_sh, stake_sh),
      with_nft(platform_id),
      e_out,
    )
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [staked_out],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 27b. Di trú, ô ra ở biến thể STAKE của registry ĐÍCH (fail — M-ADDR). Nặng hơn 27a:
//      hồ sơ đã rời quyền tài phán này, nên không đường nào ở đây gọi nó về.
test migrate_out_staked_variant() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let staked_out =
    util.mk_output(
      util.script_address_staked(new_reg_sh, stake_sh),
      with_nft(platform_id),
      e_out,
    )
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [staked_out],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// ════════════════════════════════════════════════════════════
// 28. GOV-DISTINCT ở HAI CỬA SPEND — `governance_ref` trùng `custody_hash` (fail).
//     Cùng họ với mục 19 (S-GOVSELF) nhưng KHÁC giá trị và KHÁC hệ quả. Ở 19, cổng đồng
//     thuận tự thoả vì ô hồ sơ nằm ở chính `Script(reg_sh)`. Ở đây nó tự thoả vì kho
//     Treasury của platform có nhánh `Collect` PERMISSIONLESS — đo 2026-09-01:
//     `command grep -c "extra_signatories"` trên
//     `LAMP/Treasury/onchain/validators/custody.ak` → **0**, không nhánh nào đòi chữ ký
//     ⇒ AI CŨNG dựng được một input kho hợp lệ. Không cổng nào cũ cấm khai
//     `governance_ref = custody_hash`: `entry_well_formed` chỉ ép 28 byte, R-GOVSELF chỉ
//     cấm `== registry_hash`. Mà đó là nhầm lẫn rất tự nhiên — "kho của tôi gác luật của
//     tôi". Hai bài dưới dựng ĐÚNG tx tấn công đã có PoC: validator NHẬN nó trước bản vá.
// ════════════════════════════════════════════════════════════
// Hồ sơ khai cổng quản trị CHÍNH LÀ kho của mình.
fn entry_gov_is_custody() -> PlatformEntry {
  PlatformEntry { ..entry_in(), governance_ref: custody_hash }
}

// Input kho — trên chuỗi thật đây là một tx `Collect` mà bất kỳ ai cũng dựng được.
fn custody_input() -> Input {
  util.mk_input(
    util.mk_ref(8),
    util.mk_output_no_datum(
      util.script_address(custody_hash),
      assets.from_lovelace(2_000_000),
    ),
  )
}

// 28a. Retire bằng MỘT chữ ký authority + một input kho (fail). Đây là toàn bộ đòn: sau
//      Retire, U-TERMINAL khoá đường Update vĩnh viễn ⇒ gỡ niêm yết không đảo ngược được
//      mà không cần platform đồng ý lần nào.
test update_gov_ref_is_custody_hash_rejected() fail {
  let e_out = PlatformEntry { ..entry_gov_is_custody(), status: Retired }
  let tx =
    upd_tx(
      [
        reg_input(own_ref(), platform_id, entry_gov_is_custody()),
        custody_input(),
      ],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_gov_is_custody(), tx)
}

// 28b. Cùng lỗ ở cửa di trú (fail) — M-GOV đọc cùng `governance_ref` nên cùng bị vô hiệu.
//      Không có bài này thì bản vá mới nửa đường: nhánh anh em ghi được cùng trường.
test migrate_gov_ref_is_custody_hash_rejected() fail {
  let e_out = PlatformEntry { ..entry_gov_is_custody(), spec_version: 3 }
  let tx =
    upd_tx(
      [
        reg_input(own_ref(), platform_id, entry_gov_is_custody()),
        custody_input(),
      ],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_gov_is_custody(), new_reg_sh, 3, tx)
}

// ════════════════════════════════════════════════════════════
// 29. TRẦN `accepted_assets` ở cửa Update (platform.max_accepted_assets = 32).
//     Lý lẽ + số đo: `platform.max_accepted_assets`. Ràng ở đây là ràng ĐỐI XỨNG với cửa
//     đúc — nếu chỉ chặn lúc đăng ký thì `UpdateEntry` là cửa sau bơm danh sách dài.
// ════════════════════════════════════════════════════════════
fn many_assets(n: Int) -> List<AssetKey> {
  list.map(
    list.range(1, n),
    fn(_i) { AssetKey { policy: lamp_policy, name: lamp_name } },
  )
}

// 29a. Cập nhật lên ĐÚNG trần (pass) — không siết nhầm; biên là "≤ 32".
test update_accepted_at_cap_ok() {
  let e_out =
    PlatformEntry {
      ..entry_in(),
      accepted_assets: many_assets(platform.max_accepted_assets),
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 29b. Cập nhật vượt trần đúng MỘT phần tử (fail).
test update_accepted_over_cap_rejected() fail {
  let e_out =
    PlatformEntry {
      ..entry_in(),
      accepted_assets: many_assets(platform.max_accepted_assets + 1),
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 30. `substrate_flags` — LỜI KHAI NỀN (bit 0 PhoenixKey · 1 MAGIC · 2 LampNet · 3 VeData).
//     Hai nhóm bài, hai ràng buộc KHÁC NHAU, đừng gộp khi đọc:
//      · HÌNH DẠNG (30a–30d) — `mutable_fields_valid`, phủ CẢ BA cửa (R-WF ở cửa đúc,
//        U-MUT, M-MUT). Chỉ chặn bit lạ / giá trị âm, KHÔNG chặn "khai thiếu nền".
//      · QUYỀN ĐỔI (30e–30f) — `governed_fields_changed`: đổi lời khai nền đòi authority
//        ký VÀ đồng thuận quản trị của chính platform. Lý do: đây là thứ bên NGOÀI dựa
//        vào để tin platform (cổng MAGIC đọc bit 1), nên một bên không được tự sửa.
//      · ĐỊNH DANH (30g) — trường này KHÔNG bất biến: platform hôm nay chưa dùng VeData,
//        sang năm dùng thêm là tiến hoá hợp lệ, không phải platform khác.
// ════════════════════════════════════════════════════════════

// 30a. U-MUT: cập nhật với flags VƯỢT trần đúng một nhịp (bit 16) — fail.
test update_substrate_flags_over_max_rejected() fail {
  let e_out =
    PlatformEntry {
      ..entry_in(),
      substrate_flags: platform.substrate_flags_max + 1,
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 30b. U-MUT: flags ÂM (−1) — fail. `Int` Aiken có dấu ⇒ chiều dưới phải chặn riêng.
test update_substrate_flags_negative_rejected() fail {
  let e_out = PlatformEntry { ..entry_in(), substrate_flags: -1 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 30c. M-MUT: di trú ghi flags vượt trần — fail. Đối xứng bắt buộc với 30a: Migrate ghi
//      được đúng những trường Update ghi được, hở một cửa là hở cả hai (bài học M-GOV2).
test migrate_substrate_flags_over_max_rejected() fail {
  let e_out =
    PlatformEntry {
      ..entry_in(),
      spec_version: 3,
      substrate_flags: platform.substrate_flags_max + 1,
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 30d. M-MUT: di trú ghi flags ÂM — fail.
test migrate_substrate_flags_negative_rejected() fail {
  let e_out =
    PlatformEntry { ..entry_in(), spec_version: 3, substrate_flags: -1 }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 30e. U-GOV: đổi flags mà CHỈ có chữ ký authority (không có đồng thuận quản trị) — fail.
//      Không có ràng buộc này thì một chữ ký authority sửa được lời khai của người khác:
//      bật bit platform không dùng, hoặc tắt bit nó đang dùng ⇒ mọi validator đọc theo
//      lời khai đó xử sai, mà platform không biết.
test update_substrate_flags_authority_only_rejected() fail {
  let e_out =
    PlatformEntry { ..entry_in(), substrate_flags: substrate_no_vedata }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 30f. U-GOV: đổi flags có ĐỦ authority + đồng thuận quản trị — pass. Đường tiến hoá hợp
//      lệ (thêm/bớt một nền) phải ĐI ĐƯỢC, nếu không thì rào biến thành khoá chết.
test update_substrate_flags_with_consent_ok() {
  let e_out =
    PlatformEntry { ..entry_in(), substrate_flags: substrate_no_vedata }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 30g. `substrate_flags` KHÔNG nằm trong tập ĐỊNH DANH: hai hồ sơ chỉ khác đúng trường
//      này vẫn là CÙNG một platform. Bài thuần hàm — khẳng định thẳng vào
//      `identity_preserved`, không đi qua tx, nên nó đỏ ngay nếu ai thêm trường này vào
//      nhóm bất biến (và khi đó platform mất đường khai thêm nền, phải đăng ký lại từ đầu).
test substrate_flags_not_in_identity() {
  let a = entry_in()
  let b = PlatformEntry { ..a, substrate_flags: substrate_no_vedata }
  platform.identity_preserved(a, b) && platform.identity_preserved(b, a)
}

// 30h. Hệ quả đi được của 30g trên đường di trú: đổi flags KHI di trú vẫn qua M-ID
//      (đủ authority + đồng thuận). Nếu trường này bị xếp nhầm vào định danh thì bài này
//      đỏ, và đó là cách rẻ nhất để phát hiện.
test migrate_substrate_flags_change_ok() {
  let e_out =
    PlatformEntry {
      ..entry_in(),
      spec_version: 3,
      substrate_flags: substrate_no_vedata,
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 30i. Hồi sinh KHÔNG được dùng làm cửa sau để khai lại nền.
//
//      Lai lịch, giữ vì nó dạy chỗ phải quét chứ không chỉ dạy luật: bài này SINH RA
//      dưới dạng bài chứng minh một lỗ ĐANG MỞ, và nó XANH — `pure_revive`
//      (`registry.ak ▸ U-REVIVE`) liệt kê từng trường khả biến phải y hệt, nhưng liệt kê bằng
//      TAY: spec_version · governance_ref · accepted_assets · cut_bps. `substrate_flags`
//      là trường thứ 12, nằm ngoài danh sách ⇒ một tx `Paused → Active` vẫn được tính là
//      "hồi sinh thuần tuý" dù lời khai nền đã đổi, và ngoại lệ U-SIG khi đó nhận
//      `pure_revive && governance_consented(...)` ⇒ tx đi qua với `extra_signatories`
//      RỖNG. Platform một mình khai lại nền của chính nó, không cần authority — đúng
//      chiều mà 30e vừa cấm.
//
//      Vì sao vá chứ không để chủ nhân chốt: đây không phải một câu hỏi mở về quyền, mà
//      là MỘT TRƯỜNG CÓ HAI LUẬT. `governed_fields_changed` đã đòi authority + đồng thuận
//      cho `substrate_flags` ở đường Update; đường Revive thì chỉ đòi đồng thuận. Bên thứ
//      ba (cổng MAGIC) đọc lời khai này để quyết mức tin, nên đường lỏng hơn là đường
//      quyết định — tức luật chặt kia thành trang trí. Vá = cho hai đường khớp nhau.
//
//      Bài học mang đi: `pure_revive` là chỗ THỨ TƯ phải quét khi thêm trường khả biến.
//      Ba chỗ kia nhận trường mới qua phép so trên cả bản ghi; chỗ này không, và trình
//      biên dịch không kêu.
test revive_changes_substrate_flags_without_authority_rejected() fail {
  let e_in = PlatformEntry { ..entry_in(), status: Paused }
  let e_out =
    PlatformEntry {
      ..entry_in(),
      status: Active,
      substrate_flags: substrate_no_vedata,
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [],
    )
  run(e_in, tx)
}

// ═════════════════════════════════════════════════
// 31. `app_signer` — KHOÁ KÝ VẬN HÀNH CỦA APP (trường thứ 13, vị trí 12).
//     Registry chỉ GIỮ lời khai và ép HÌNH DẠNG; chữ ký do validator ngoài (MAGIC
//     `MintEngage`) đòi. Đổi nó thuộc nhóm đồng thuận quản trị (`governed_fields_changed`).
// ═════════════════════════════════════════════════

// 31a. Hash 27 byte ở cửa Update (fail) — hình dạng sai bị chặn ở `mutable_fields_valid`
//      (đáy chung của R-WF, U-MUT, M-MUT), dù đủ authority + đồng thuận.
test update_app_signer_wrong_length_rejected() fail {
  let e_out =
    PlatformEntry {
      ..entry_in(),
      app_signer: VerificationKey(app_signer_hash_27),
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 31b. Đổi sang `Script` credential 28 byte, đủ authority + đồng thuận (pass) — cả hai
//      biến thể của `Credential` đều hợp lệ.
test update_app_signer_script_credential_ok() {
  let e_out =
    PlatformEntry { ..entry_in(), app_signer: Script(app_signer_script_hash) }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 31c. Đổi `app_signer` mà CHỈ có chữ ký authority (fail) — thuộc nhóm đồng thuận.
test update_app_signer_authority_only_rejected() fail {
  let e_out =
    PlatformEntry { ..entry_in(), app_signer: Script(app_signer_script_hash) }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 31d. Đổi `app_signer` có authority + đồng thuận (pass) — xoay khoá phải đi được.
test update_app_signer_with_consent_ok() {
  let e_out =
    PlatformEntry {
      ..entry_in(),
      app_signer: VerificationKey(app_signer_script_hash),
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 31e. `app_signer` KHÔNG nằm trong tập ĐỊNH DANH (xoay khoá được, vẫn là platform đó).
test app_signer_not_in_identity() {
  let a = entry_in()
  let b = PlatformEntry { ..a, app_signer: Script(app_signer_script_hash) }
  platform.identity_preserved(a, b) && platform.identity_preserved(b, a)
}

// 31f. Hồi sinh KÈM đổi `app_signer`, không có authority (fail) — không còn là hồi sinh
//      thuần: `pure_revive` so cả bản ghi nên trường này tự nằm trong luật.
test revive_changes_app_signer_without_authority_rejected() fail {
  let e_in = PlatformEntry { ..entry_in(), status: Paused }
  let e_out =
    PlatformEntry {
      ..entry_in(),
      status: Active,
      app_signer: Script(app_signer_script_hash),
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [],
    )
  run(e_in, tx)
}

// 31g. Đối chứng của 31f: hồi sinh KÈM đổi `app_signer` có authority + đồng thuận (pass).
//      Khoá cả hai vế: bài 31f đỏ vì thiếu authority, không phải vì hồi sinh bị cấm hẳn.
test revive_changes_app_signer_with_authority_ok() {
  let e_in = PlatformEntry { ..entry_in(), status: Paused }
  let e_out =
    PlatformEntry {
      ..entry_in(),
      status: Active,
      app_signer: Script(app_signer_script_hash),
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(e_in, tx)
}

// ═════════════════════════════════════════════════
// 32. `app_signer = Script(h)` với `h` là script NỘI BỘ của Registry (#48).
//     Beacon policy và registry đều không có nhánh withdraw ⇒ khoá ký đó KHÔNG BAO GIỜ ký
//     được. Mỗi bài âm so với 31b (`update_app_signer_script_credential_ok`, cùng tx, cùng
//     authority + đồng thuận) đổi ĐÚNG MỘT thứ: hash bên trong `Script`. Bài dương 32c
//     đổi `Script` → `VerificationKey` với cùng byte: phân biệt "chặn Script" với "chặn
//     mọi hash trùng byte".
// ═════════════════════════════════════════════════

fn upd_app_signer(signer: Credential) -> Bool {
  let e_out = PlatformEntry { ..entry_in(), app_signer: signer }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// 32a. Update ghi `Script(beacon_policy)` (fail) — chặn ở `app_signer_valid` (U-MUT).
test update_app_signer_script_is_beacon_policy_rejected() fail {
  upd_app_signer(Script(beacon_policy))
}

// 32b. Update ghi `Script(own_hash)` (fail) — chặn ở U-SIGNSELF-OUT.
test update_app_signer_script_is_own_hash_rejected() fail {
  upd_app_signer(Script(reg_sh))
}

// 32c. Đối chứng: cùng byte nhưng `VerificationKey` (pass) — không gian băm khác.
test update_app_signer_vk_same_bytes_as_internal_ok() {
  upd_app_signer(VerificationKey(reg_sh)) && upd_app_signer(
    VerificationKey(beacon_policy),
  )
}

fn mig_app_signer(signer: Credential) -> Bool {
  let e_out =
    PlatformEntry { ..entry_in(), spec_version: 3, app_signer: signer }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

// 32d. Đối chứng di trú: đổi `app_signer` sang một Script bên ngoài (pass) — M-GOV vô
//      điều kiện nên đổi được; ba bài âm dưới đây so với bài này đổi đúng hash.
test migrate_app_signer_external_script_ok() {
  mig_app_signer(Script(app_signer_script_hash))
}

// 32e. Di trú ghi `Script(new_registry_hash)` (fail) — M-SIGNSELF-OUT vế MỚI.
test migrate_app_signer_script_is_new_registry_rejected() fail {
  mig_app_signer(Script(new_reg_sh))
}

// 32f. Di trú ghi `Script(own_hash)` (fail) — M-SIGNSELF-OUT vế CŨ.
test migrate_app_signer_script_is_own_hash_rejected() fail {
  mig_app_signer(Script(reg_sh))
}

// 32g. Di trú ghi `Script(beacon_policy)` (fail) — M-MUT qua `app_signer_valid`.
test migrate_app_signer_script_is_beacon_policy_rejected() fail {
  mig_app_signer(Script(beacon_policy))
}

// 32h. Update ghi `Script(custody_hash)` / `Script(seed_policy)` (fail) — U-MUT qua
//      `app_signer_valid`. Hai bài tách riêng để mỗi vế đỏ một mình.
test update_app_signer_script_is_custody_rejected() fail {
  upd_app_signer(Script(custody_hash))
}

test update_app_signer_script_is_seed_policy_rejected() fail {
  upd_app_signer(Script(seed_policy))
}

// 32i. Di trú ghi `Script(custody_hash)` / `Script(seed_policy)` (fail) — M-MUT.
test migrate_app_signer_script_is_custody_rejected() fail {
  mig_app_signer(Script(custody_hash))
}

test migrate_app_signer_script_is_seed_policy_rejected() fail {
  mig_app_signer(Script(seed_policy))
}

// 32j. Đối chứng của 32h/32i: cùng byte nhưng `VerificationKey` (pass) ở cả hai cửa.
test app_signer_vk_same_bytes_as_custody_ok() {
  upd_app_signer(VerificationKey(custody_hash)) && upd_app_signer(
    VerificationKey(seed_policy),
  ) && mig_app_signer(VerificationKey(custody_hash))
}

// ═════════════════════════════════════════════════
// 33. Đột biến nhánh hồi sinh (#48 mục 5a): hồi sinh thuần tuý bằng đồng thuận, KHÔNG
//     authority, đổi `app_signer` sang khoá KHÁC (VerificationKey → VerificationKey, để
//     không dựa vào việc đổi kind). Phải đỏ; bài đối chứng 33b giữ nguyên `app_signer` thì
//     xanh. Khác 31f ở chỗ chỉ đổi BYTE của hash, cùng kind.
// ═════════════════════════════════════════════════
test revive_rotates_app_signer_key_without_authority_rejected() fail {
  let e_in = PlatformEntry { ..entry_in(), status: Paused }
  let e_out =
    PlatformEntry {
      ..entry_in(),
      status: Active,
      app_signer: VerificationKey(app_signer_script_hash),
    }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [],
    )
  run(e_in, tx)
}

// 33b. Đối chứng: hồi sinh thuần (giữ `app_signer`), chỉ đồng thuận, không authority (pass).
test revive_keeps_app_signer_by_governance_ok() {
  let e_in = PlatformEntry { ..entry_in(), status: Paused }
  let e_out = PlatformEntry { ..entry_in(), status: Active }
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in), gov_input()],
      [reg_output(platform_id, e_out)],
      assets.zero,
      [],
    )
  run(e_in, tx)
}

// ════════════════════════════════════════════════════════════
// 33. M-DEST — đích di trú là một trong NĂM hash nằm sẵn trong hồ sơ. Cả năm đủ 28 byte và
//     khác own_hash. So với `migrate_active_ok` mỗi bài đổi ĐÚNG MỘT thứ: hash đích.
// ════════════════════════════════════════════════════════════
fn migrate_to(dest: ByteArray) -> Bool {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  let out =
    util.mk_output(util.script_address(dest), with_nft(platform_id), e_out)
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [out],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), dest, 3, tx)
}

// Chứng dương của khuôn: cùng khuôn, đích là registry mới ⇒ qua. Không có nó thì các bài dưới
// có thể đỏ vì khuôn hỏng chứ không vì M-DEST.
test migrate_dest_new_registry_ok() {
  migrate_to(new_reg_sh)
}

test migrate_dest_beacon_policy_rejected() fail {
  migrate_to(beacon_policy)
}

test migrate_dest_custody_hash_rejected() fail {
  migrate_to(custody_hash)
}

test migrate_dest_seed_policy_rejected() fail {
  migrate_to(seed_policy)
}

// Hai hash còn lại chỉ lọt khi di trú KÈM bàn giao: giá trị ở hồ sơ RA đã đổi nên
// M-GOVSELF-OUT / M-SIGNSELF-OUT không thấy trùng. Khuôn dưới bàn giao cả hai trường, cổng
// cũ và cổng mới đều chạy; mỗi bài chỉ đổi hash đích.
fn migrate_with_handover(dest: ByteArray, app_signer_in: Credential) -> Bool {
  let e_in = PlatformEntry { ..entry_in(), app_signer: app_signer_in }
  let e_out =
    PlatformEntry {
      ..e_in,
      spec_version: 3,
      governance_ref: new_governance_ref,
      app_signer: VerificationKey(app_signer_hash),
    }
  let out =
    util.mk_output(util.script_address(dest), with_nft(platform_id), e_out)
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, e_in), gov_input(), new_gov_input()],
      [out],
      assets.zero,
      [authority],
    )
  run_migrate(e_in, dest, 3, tx)
}

test migrate_dest_new_registry_with_handover_ok() {
  migrate_with_handover(new_reg_sh, Script(app_signer_script_hash))
}

test migrate_dest_old_governance_ref_rejected() fail {
  migrate_with_handover(governance_ref, Script(app_signer_script_hash))
}

test migrate_dest_old_app_signer_script_rejected() fail {
  migrate_with_handover(app_signer_script_hash, Script(app_signer_script_hash))
}

// Khoá (VerificationKey) trùng byte với đích thì qua: hai không gian băm khác nhau.
test migrate_dest_equals_app_signer_key_bytes_ok() {
  migrate_with_handover(new_reg_sh, VerificationKey(new_reg_sh))
}

// ════════════════════════════════════════════════════════════
// 34. M-FORWARD — datum đích có thêm trường ở ĐUÔI thì di trú được; mọi luật khác vẫn đọc
//     đúng 13 trường đầu.
// ════════════════════════════════════════════════════════════
fn entry_fields(e: PlatformEntry) -> List<Data> {
  let d: Data = e
  builtin.un_constr_data(d).2nd
}

fn migrate_raw_datum(datum_out: Data) -> Bool {
  let out =
    util.mk_output(
      util.script_address(new_reg_sh),
      with_nft(platform_id),
      datum_out,
    )
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in()), gov_input()],
      [out],
      assets.zero,
      [authority],
    )
  run_migrate(entry_in(), new_reg_sh, 3, tx)
}

fn extra_field() -> Data {
  builtin.b_data(#"5468752033")
}

// 34a. 14 trường (13 trường hiện hành + một trường nối đuôi) → qua.
test migrate_appended_field_ok() {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  migrate_raw_datum(
    builtin.constr_data(0, list.concat(entry_fields(e_out), [extra_field()])),
  )
}

// 34b. Thiếu trường cuối (12 trường) → từ chối.
test migrate_missing_field_rejected() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  migrate_raw_datum(builtin.constr_data(0, list.take(entry_fields(e_out), 12)))
}

// 34c. Sai constructor tag → từ chối: `entry_from_migrated` giữ nguyên tag của datum.
test migrate_wrong_constructor_rejected() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  migrate_raw_datum(builtin.constr_data(1, entry_fields(e_out)))
}

// 34d. Trường nối đuôi KHÔNG che được việc đổi định danh ở 13 trường đầu (M-ID).
test migrate_appended_field_identity_tamper_rejected() fail {
  let e_out =
    PlatformEntry { ..entry_in(), spec_version: 3, instance_id: #"ffff" }
  migrate_raw_datum(
    builtin.constr_data(0, list.concat(entry_fields(e_out), [extra_field()])),
  )
}

// 34e. Trường CHÈN Ở ĐẦU (không phải nối đuôi) làm lệch vị trí → từ chối.
test migrate_prepended_field_rejected() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  migrate_raw_datum(
    builtin.constr_data(0, [extra_field(), ..entry_fields(e_out)]),
  )
}

// 34g. Có trường nối đuôi nhưng trường thứ 13 (app_signer) sai kiểu → từ chối.
test migrate_appended_field_bad_prefix_type_rejected() fail {
  let e_out = PlatformEntry { ..entry_in(), spec_version: 3 }
  migrate_raw_datum(
    builtin.constr_data(
      0,
      list.concat(
        list.take(entry_fields(e_out), 12),
        [builtin.i_data(5), extra_field()],
      ),
    ),
  )
}

// 34f. Đường Update KHÔNG được nới: datum ra 14 trường ở chính registry này → từ chối, vì
//      lần chi tiêu sau ép kiểu datum VÀO theo đúng 13 trường và hồ sơ sẽ kẹt.
test update_appended_field_rejected() fail {
  let e_out = PlatformEntry { ..entry_in(), status: Paused }
  let datum_out: Data =
    builtin.constr_data(0, list.concat(entry_fields(e_out), [extra_field()]))
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, entry_in())],
      [
        util.mk_output(
          util.script_address(reg_sh),
          with_nft(platform_id),
          datum_out,
        ),
      ],
      assets.zero,
      [authority],
    )
  run(entry_in(), tx)
}

// ════════════════════════════════════════════════════════════
// 35. CloseEntry — hồ sơ Retired: đốt beacon, trả ADA về Script(governance_ref). Khuôn dưới
//     là đường xuôi; mỗi bài bác đổi ĐÚNG MỘT thứ so với `close_retired_ok`.
// ════════════════════════════════════════════════════════════
// Ô cổng quản trị (input của `gov_input`) tái tạo với `lovelace` tuỳ ca.
fn gov_return(lovelace: Int) -> Output {
  util.mk_output_no_datum(
    util.script_address(governance_ref),
    assets.from_lovelace(lovelace),
  )
}

fn gov_input_lovelace() -> Int {
  assets.lovelace_of(gov_input().output.value)
}

fn close_burn() -> assets.Value {
  assets.from_asset(beacon_policy, platform_id, -1)
}

fn retired_entry() -> PlatformEntry {
  PlatformEntry { ..entry_in(), status: Retired }
}

fn run_close(e_in: PlatformEntry, tx: Transaction) -> Bool {
  registry.registry.spend(authority, Some(e_in), CloseEntry, own_ref(), tx)
}

// Không chữ ký nào trong tx: C-GOV là cổng duy nhất, authority không cần có mặt.
fn close_with(
  e_in: PlatformEntry,
  inputs: List<Input>,
  outputs: List<Output>,
  mint: assets.Value,
) -> Bool {
  run_close(e_in, upd_tx(inputs, outputs, mint, []))
}

fn close_status(s: PlatformStatus) -> Bool {
  let e = PlatformEntry { ..entry_in(), status: s }
  close_with(
    e,
    [reg_input(own_ref(), platform_id, e), gov_input()],
    [gov_return(gov_input_lovelace() + 2_000_000)],
    close_burn(),
  )
}

fn close_outputs(outputs: List<Output>) -> Bool {
  close_with(
    retired_entry(),
    [reg_input(own_ref(), platform_id, retired_entry()), gov_input()],
    outputs,
    close_burn(),
  )
}

fn close_mint(mint: assets.Value) -> Bool {
  close_with(
    retired_entry(),
    [reg_input(own_ref(), platform_id, retired_entry()), gov_input()],
    [gov_return(gov_input_lovelace() + 2_000_000)],
    mint,
  )
}

test close_retired_ok() {
  close_status(Retired)
}

test close_active_rejected() fail {
  close_status(Active)
}

test close_paused_rejected() fail {
  close_status(Paused)
}

// Trả bằng một ô RIÊNG, ô cổng quản trị tái tạo nguyên giá trị: tổng ròng như nhau.
test close_return_in_separate_output_ok() {
  close_outputs([gov_return(gov_input_lovelace()), gov_return(2_000_000)])
}

// Cổng đồng thuận bằng withdrawal: không input nào ở cổng, ròng = ô trả.
fn close_by_withdrawal(returned: Int) -> Bool {
  let tx =
    upd_tx(
      [reg_input(own_ref(), platform_id, retired_entry())],
      [gov_return(returned)],
      close_burn(),
      [],
    )
  run_close(
    retired_entry(),
    Transaction { ..tx, withdrawals: [Pair(Script(governance_ref), 0)] },
  )
}

test close_by_withdrawal_ok() {
  close_by_withdrawal(2_000_000)
}

test close_return_short_one_lovelace_rejected() fail {
  close_by_withdrawal(1_999_999)
}

// C-GOV: chữ ký authority MỘT MÌNH không đóng được hồ sơ của platform.
test close_authority_only_rejected() fail {
  run_close(
    retired_entry(),
    upd_tx(
      [reg_input(own_ref(), platform_id, retired_entry())],
      [gov_return(2_000_000)],
      close_burn(),
      [authority],
    ),
  )
}

// C-RETURN tính RÒNG: ô cổng quản trị tái tạo nguyên giá trị (≥ 2 ADA) KHÔNG thay được khoản
// trả. Bỏ vế "ra − vào" thì bài này qua và ADA của hồ sơ về túi người dựng tx.
test close_governance_continuation_is_not_return_rejected() fail {
  let rich_gov =
    util.mk_input(
      util.mk_ref(9),
      util.mk_output_no_datum(
        util.script_address(governance_ref),
        assets.from_lovelace(5_000_000),
      ),
    )
  close_with(
    retired_entry(),
    [reg_input(own_ref(), platform_id, retired_entry()), rich_gov],
    [gov_return(5_000_000)],
    close_burn(),
  )
}

test close_return_to_wallet_rejected() fail {
  close_outputs(
    [
      gov_return(gov_input_lovelace()),
      util.mk_output_no_datum(
        util.vk_address(authority),
        assets.from_lovelace(2_000_000),
      ),
    ],
  )
}

test close_without_burn_rejected() fail {
  close_mint(assets.zero)
}

test close_mint_instead_of_burn_rejected() fail {
  close_mint(assets.from_asset(beacon_policy, platform_id, 1))
}

test close_burn_other_platform_id_rejected() fail {
  close_mint(assets.from_asset(beacon_policy, #"706c", -1))
}

// Đốt kèm một beacon THỨ HAI: hai hồ sơ đóng chung một khoản trả.
test close_burn_second_token_rejected() fail {
  close_mint(close_burn() |> assets.add(beacon_policy, #"706c", -1))
}

test close_with_foreign_mint_rejected() fail {
  close_mint(close_burn() |> assets.add(lamp_policy, lamp_name, 1))
}

// Ô vào không mang beacon của nó (ô rác ai đó gửi tới địa chỉ registry).
test close_input_without_beacon_rejected() fail {
  close_with(
    retired_entry(),
    [reg_input(own_ref(), #"706c", retired_entry()), gov_input()],
    [gov_return(gov_input_lovelace() + 2_000_000)],
    close_burn(),
  )
}

test close_two_entries_rejected() fail {
  close_with(
    retired_entry(),
    [
      reg_input(own_ref(), platform_id, retired_entry()),
      reg_input(util.mk_ref(7), #"706c", retired_entry()),
      gov_input(),
    ],
    [gov_return(gov_input_lovelace() + 4_000_000)],
    close_burn(),
  )
}

// `platform_id` bị đúc trùng, mỗi ô ở một đời registry, đóng chung một tx: C-SINGLE của từng
// validator chỉ thấy ô của mình, nên vế "không ô ra nào mang beacon" là thứ duy nhất chặn.
// Hai bài dưới chạy cùng một tx, mỗi bài ở vai một validator; bài `_ok` sau đó là bài sinh đôi.
fn close_duplicate_across_registries(spent: OutputReference) -> Bool {
  let dup_ref = util.mk_ref(7)
  let e = retired_entry()
  let tx =
    upd_tx(
      [
        reg_input(own_ref(), platform_id, e),
        util.mk_input(dup_ref, new_reg_output(platform_id, e)),
        gov_input(),
      ],
      [
        gov_return(gov_input_lovelace() + 2_000_000),
        util.mk_output_no_datum(
          util.vk_address(authority),
          assets.from_asset(beacon_policy, platform_id, 1),
        ),
      ],
      close_burn(),
      [],
    )
  registry.registry.spend(authority, Some(e), CloseEntry, spent, tx)
}

test close_duplicate_other_registry_old_side_rejected() fail {
  close_duplicate_across_registries(own_ref())
}

test close_duplicate_other_registry_new_side_rejected() fail {
  close_duplicate_across_registries(util.mk_ref(7))
}

// Bài sinh đôi: ô ra ở ví mang token KHÁC tên thì đóng được.
test close_with_unrelated_token_output_ok() {
  close_outputs(
    [
      gov_return(gov_input_lovelace() + 2_000_000),
      util.mk_output_no_datum(
        util.vk_address(authority),
        assets.from_asset(beacon_policy, #"706c", 1),
      ),
    ],
  )
}

// Đóng mà để lại một ô ở địa chỉ registry: hồ sơ ma không beacon.
test close_leaves_registry_output_rejected() fail {
  close_outputs(
    [
      gov_return(gov_input_lovelace() + 2_000_000),
      util.mk_output(
        util.script_address(reg_sh),
        assets.from_lovelace(2_000_000),
        retired_entry(),
      ),
    ],
  )
}

// Đốt beacon ở hai nhánh kia vẫn bị cấm (U-MINT-0 / M-MINT-0), kể cả với hồ sơ Retired.
test migrate_with_burn_rejected() fail {
  let e_out = PlatformEntry { ..retired_entry(), spec_version: 3 }
  run_migrate(
    retired_entry(),
    new_reg_sh,
    3,
    upd_tx(
      [reg_input(own_ref(), platform_id, retired_entry()), gov_input()],
      [new_reg_output(platform_id, e_out)],
      close_burn(),
      [authority],
    ),
  )
}
