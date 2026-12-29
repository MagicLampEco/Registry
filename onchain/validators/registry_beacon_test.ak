// Validator tests cho registry_beacon (minting policy — đăng ký Platform vào registry).
// Phủ: đăng ký đúng (pass); thiếu chữ ký authority (fail); mint qty 2 (fail);
//      mint 2 asset name (fail); output mang NFT ở SCRIPT LẠ (fail — ca từng lọt ở v1);
//      output ở ví thường (fail); entry.platform_id ≠ NFT name (fail);
//      beacon_policy khai sai (fail); spec_version ≠ 2 (fail); ô hồ sơ mang token lạ
//      (fail); created_epoch ngoài cửa sổ hiệu lực / range không gọn 1 epoch (fail);
//      entry KHÔNG well-formed các kiểu (fail); R-BIND (fail);
//      nhánh BurnBeacon: đốt đúng 1 (pass), đốt sai lượng / đúc qua nhánh đốt (fail).
//
// Phong cách mirror custody_seed_test.ak: mint test + self-ref NFT, placeholder tx,
// authority vkh đặt trong extra_signatories.

use aiken/collection/list
use aiken/interval.{Finite, Interval, IntervalBound}
use cardano/address.{Credential, Script, VerificationKey}
use cardano/assets
use cardano/transaction.{Input, Output, Transaction, ValidityRange, placeholder}
use magiclamp/registry/platform.{
  Active, BurnBeacon, Paused, PlatformEntry, RegisterPlatform,
}
use magiclamp/registry/types.{AssetKey}
use magiclamp/registry/util
use registry_beacon

// ── Hằng số test ──
const beacon_policy: assets.PolicyId =
  #"b3acb3acb3acb3acb3acb3acb3acb3acb3acb3acb3acb3acb3acb3ac"

// registry_authority (committee→DAO) — vkh ký mỗi đăng ký.
const authority: ByteArray = #"a07a01"

// script hash registry validator (entry UTxO PHẢI sống ở đây — R-OUT-1 v2).
const reg_sh: ByteArray =
  #"4e6f4e6f4e6f4e6f4e6f4e6f4e6f4e6f4e6f4e6f4e6f4e6f4e6f4e6f"

// stake credential dùng dựng BIẾN THỂ STAKE của `reg_sh` — cùng payment credential,
// khác địa chỉ (R-ADDR).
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

const lamp_policy: ByteArray =
  #"1a3b1a3b1a3b1a3b1a3b1a3b1a3b1a3b1a3b1a3b1a3b1a3b1a3b1a3b"

// Policy id ĐÚNG 28 byte nhưng KHÁC policy beacon thật. Cần một giá trị đúng độ dài để
// cô lập R-POLICY khỏi R-WF: R-WF ép `beacon_policy` dài 28 byte, nên một giá trị ngắn
// (vd #"dead") chết ở R-WF chứ không ở R-POLICY — bài khi đó mang tên một chốt mà canh
// một chốt khác.
const fake_beacon_policy: ByteArray =
  #"facefacefacefacefacefacefacefacefacefacefacefacefaceface"

const lamp_name: ByteArray = #"4c414d50"

// Ô THỜI GIAN đăng ký của entry mặc định — tx mặc định đặt validity_range GỌN trong ô này.
// (Tên trường datum vẫn là `created_epoch`, nhưng đơn vị là ô 5 ngày kể từ mốc Unix.)
const reg_epoch: Int = 5

// Khoá ký vận hành của app (`app_signer`): 28 byte = đúng hình dạng; 27 byte = sai.
const app_signer_hash: ByteArray =
  #"abababababababababababababababababababababababababababab"

const app_signer_hash_27: ByteArray =
  #"ababababababababababababababababababababababababababab"

const app_signer_script_hash: ByteArray =
  #"cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"

// governance_ref dài SAI (27 và 29 byte) — script hash Cardano luôn 28.
const gov_27: ByteArray =
  #"999999999999999999999999999999999999999999999999999999"

const gov_29: ByteArray =
  #"9999999999999999999999999999999999999999999999999999999999"

// Lời khai NỀN: bit 0 PhoenixKey · bit 1 MAGIC · bit 2 LampNet · bit 3 VeData.
const substrate_all_four: Int = 15

fn accepted() -> List<AssetKey> {
  [
    AssetKey { policy: #"", name: #"" },
    AssetKey { policy: lamp_policy, name: lamp_name },
  ]
}

// Entry well-formed mặc định (happy): spec_version v2, platform_id == NFT name,
// beacon_policy == policy thật, mọi định danh khác rỗng, cut_bps∈[0,10000],
// accepted khác [], status Active, created_epoch == epoch của tx.
fn entry() -> PlatformEntry {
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
    created_epoch: reg_epoch,
    status: Active,
    // Khai đủ BỐN nền (bit 0..3): PhoenixKey · MAGIC · LampNet · VeData.
    substrate_flags: substrate_all_four,
    app_signer: VerificationKey(app_signer_hash),
  }
}

// validity_range GỌN trong ô e (lower = e*ms, upper = (e+1)*ms − 1, CẢ HAI bao gồm) —
// đúng quy ước get_time_bucket_bounded.
fn bucket_range(e: Int) -> ValidityRange {
  interval.between(
    e * util.ms_per_time_bucket,
    ( e + 1 ) * util.ms_per_time_bucket - 1,
  )
}

// validity_range với biên trên LOẠI TRỪ tại mốc `hi` — đúng cách ledger mã hoá
// `invalid_hereafter`. Dùng cho các ca `is_inclusive`.
fn range_excl_upper(lo: Int, hi: Int) -> ValidityRange {
  Interval {
    lower_bound: IntervalBound { bound_type: Finite(lo), is_inclusive: True },
    upper_bound: IntervalBound { bound_type: Finite(hi), is_inclusive: False },
  }
}

// Mint beacon NFT name=name, qty.
fn beacon_mint(name: ByteArray, qty: Int) -> assets.Value {
  assets.add(assets.zero, beacon_policy, name, qty)
}

// Value entry mang beacon NFT (beacon_policy, name) qty 1 + min-ADA.
fn with_nft(name: ByteArray) -> assets.Value {
  assets.from_lovelace(2_000_000) |> assets.add(beacon_policy, name, 1)
}

// Output entry ở SCRIPT registry (đúng registry_hash) mang NFT name + datum.
fn entry_output(name: ByteArray, e: PlatformEntry) -> Output {
  util.mk_output(util.script_address(reg_sh), with_nft(name), e)
}

// Reference input custody (R-BIND): UTxO ở Script(sh) mang authenticity NFT
// (sp, iid) qty 1. Custody phải seed TRƯỚC đăng ký (onboard 2 bước).
fn custody_ref(sh: ByteArray, sp: ByteArray, iid: ByteArray) -> Input {
  let value = assets.from_lovelace(2_000_000) |> assets.add(sp, iid, 1)
  util.mk_input(
    util.mk_ref(9),
    util.mk_output_no_datum(util.script_address(sh), value),
  )
}

// Reference custody hợp lệ cho entry mặc định: Script(custody_hash) mang (seed_policy, instance_id).
fn custody_ref_ok() -> Input {
  custody_ref(custody_hash, seed_policy, instance_id)
}

// Input CHỨNG MINH cổng quản trị CHẠY ĐƯỢC (R-GOVLIVE): một UTxO ở Script(governance_ref)
// bị CHI TIÊU trong chính tx đăng ký. Đặt trong hàm dựng tx DÙNG CHUNG (không sửa từng
// test) — nếu không, MỌI ca pass cũ sẽ đỏ ngay khi thêm R-GOVLIVE và ta mất tính cô lập
// nguyên nhân của các ca fail cũ.
fn gov_input() -> Input {
  util.mk_input(
    util.mk_ref(7),
    util.mk_output_no_datum(
      util.script_address(governance_ref),
      assets.from_lovelace(2_000_000),
    ),
  )
}

// Dựng tx đăng ký: mint NFT, outputs, reference custody, ký authority, validity_range
// GỌN trong epoch đăng ký mặc định, kèm input chứng minh cổng quản trị chạy.
fn reg_tx(
  mint: assets.Value,
  outputs: List<Output>,
  refs: List<Input>,
  signers: List<ByteArray>,
) -> Transaction {
  reg_tx_in_range(mint, outputs, refs, signers, bucket_range(reg_epoch))
}

// Bản có kiểm soát validity_range (dùng cho các ca R-EPOCH).
fn reg_tx_in_range(
  mint: assets.Value,
  outputs: List<Output>,
  refs: List<Input>,
  signers: List<ByteArray>,
  range: ValidityRange,
) -> Transaction {
  reg_tx_full(mint, outputs, refs, signers, range, [gov_input()])
}

// Bản có kiểm soát CẢ tx.inputs (dùng cho các ca R-GOVLIVE).
fn reg_tx_full(
  mint: assets.Value,
  outputs: List<Output>,
  refs: List<Input>,
  signers: List<ByteArray>,
  range: ValidityRange,
  inputs: List<Input>,
) -> Transaction {
  Transaction {
    ..placeholder,
    inputs,
    outputs,
    reference_inputs: refs,
    mint,
    extra_signatories: signers,
    validity_range: range,
  }
}

fn run(tx: Transaction) -> Bool {
  registry_beacon.registry_beacon.mint(
    authority,
    reg_sh,
    RegisterPlatform,
    beacon_policy,
    tx,
  )
}

// ════════════════════════════════════════════════════════════
// 1. ĐĂNG KÝ ĐÚNG (pass) — authority ký, mint 1 NFT name=platform_id,
//    1 output Ở ĐÚNG Script(registry_hash) mang NFT + datum well-formed
//    (platform_id==name, beacon_policy==policy thật, spec_version==2,
//    created_epoch == epoch của tx).
// ════════════════════════════════════════════════════════════
test register_happy() {
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, entry())],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 2. THIẾU CHỮ KÝ AUTHORITY (fail) — extra_signatories không có vkh authority (R-SIG).
//    Canh R-SIG (registry_beacon.ak `expect list.has(tx.extra_signatories,
//    registry_authority)`). So với `register_happy` đổi ĐÚNG MỘT thứ: danh sách người ký.
//    ⚠ Bản trước bỏ luôn reference custody (`[]`) ⇒ bài chết ở R-BIND, không ở R-SIG: đo
//    bằng đột biến (thay dòng R-SIG bằng `expect True`) thì bài vẫn xanh. Giữ
//    `custody_ref_ok()` để mọi ràng buộc khác thoả.
// ════════════════════════════════════════════════════════════
test register_no_authority_sig() fail {
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, entry())],
      [custody_ref_ok()],
      [#"deadbeef"],
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 3. MINT QTY 2 (fail) — supply phải 1 (R-MINT-1).
// ════════════════════════════════════════════════════════════
test register_mint_two() fail {
  // output mang đủ 2 NFT để qua R-OUT-1 (count==1) → cô lập nguyên nhân = qty.
  let value =
    assets.from_lovelace(2_000_000) |> assets.add(beacon_policy, platform_id, 2)
  let out = util.mk_output(util.script_address(reg_sh), value, entry())
  let tx = reg_tx(beacon_mint(platform_id, 2), [out], [], [authority])
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 4. MINT 2 ASSET NAME CÙNG POLICY (fail) — dict.size > 1 (R-MINT-1).
// ════════════════════════════════════════════════════════════
test register_mint_two_names() fail {
  let mint =
    beacon_mint(platform_id, 1) |> assets.add(beacon_policy, #"ffff", 1)
  let tx = reg_tx(mint, [entry_output(platform_id, entry())], [], [authority])
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 5. R-OUT-1 (v2) — ô hồ sơ PHẢI ở đúng Script(registry_hash).
// ════════════════════════════════════════════════════════════
// 5a. Output mang NFT ở SCRIPT LẠ (fail). ĐÂY LÀ CA TỪNG LỌT Ở v1: cổng đúc chỉ ép
//     "không phải ví thường", nên hồ sơ đặt ở script bất kỳ vẫn qua — và khi đó
//     registry.ak không có quyền tài phán (không U-SIG, không U-ID, không U-NFT).
test register_output_foreign_script() fail {
  let foreign =
    util.mk_output(
      util.script_address(
        #"beefbeefbeefbeefbeefbeefbeefbeefbeefbeefbeefbeefbeefbeef",
      ),
      with_nft(platform_id),
      entry(),
    )
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [foreign],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// 5a'. Output mang NFT ở BIẾN THỂ STAKE của ĐÚNG registry hash (fail — R-ADDR).
//      Ca này lọt qua CẢ R-OUT-1 lẫn 5a: payment credential đúng là Script(reg_sh), nên
//      `is_at_script` xanh và "script lạ" không mô tả được nó. Cái khác là địa chỉ:
//      off-chain quét `utxosAt(<enterprise reg_sh>)` (`scriptAddress` @ `scripts/config.ts`) không
//      thấy ô này. Không có R-ADDR thì hồ sơ SINH RA đã tàng hình, và mọi bản vá ở
//      registry.ak về sau chỉ giữ nguyên chỗ nó đang nằm chứ không gọi nó về được.
test register_output_staked_variant() fail {
  let staked =
    util.mk_output(
      util.script_address_staked(reg_sh, stake_sh),
      with_nft(platform_id),
      entry(),
    )
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [staked],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// 5c. HAI output cùng mang beacon NFT (fail) — R-OUT-1 vế ĐẾM
//     (`count_outputs_with_token(...) == 1`). So với `register_happy` đổi ĐÚNG MỘT thứ:
//     danh sách output có thêm một bản sao Y HỆT ô hồ sơ.
//     Vì sao cần bài riêng: `output_with_token` lấy ô ĐẦU TIÊN mang NFT, nên bỏ vế đếm đi
//     thì mọi chốt sau đó vẫn đọc ô thứ nhất và đều thoả — sổ có HAI ô cùng khai một
//     platform_id, và bên quét sổ theo policy thấy hai hồ sơ cho một platform.
test register_two_entry_outputs_rejected() fail {
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, entry()), entry_output(platform_id, entry())],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// 5b. Output mang NFT ở VÍ THƯỜNG (fail) — giữ ca cũ.
test register_output_not_script() fail {
  let wallet_out =
    util.mk_output(util.vk_address(#"a0"), with_nft(platform_id), entry())
  let tx = reg_tx(beacon_mint(platform_id, 1), [wallet_out], [], [authority])
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 6. NFT NAME ≠ entry.platform_id (fail) — R-NAME.
//    Mint name=#"ffff" (output mang đúng nó qua R-OUT-1) nhưng datum.platform_id=#"706b".
//    Canh R-NAME (`expect entry.platform_id == platform_id`). So với `register_happy` đổi
//    ĐÚNG MỘT thứ: tên NFT được đúc (và ô hồ sơ mang đúng tên đó, để R-OUT-1/R-VALUE vẫn
//    thoả). ⚠ Bản trước bỏ reference custody ⇒ bài chết ở R-BIND; gỡ R-NAME ra vẫn xanh.
// ════════════════════════════════════════════════════════════
test register_name_mismatch() fail {
  let tx =
    reg_tx(
      beacon_mint(#"ffff", 1),
      [entry_output(#"ffff", entry())],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 6b. R-POLICY — beacon_policy trong datum khai SAI (fail).
//     registry.ak đọc beacon_policy TỪ DATUM để đối chiếu NFT; nếu lời tự khai không
//     bị ép khớp policy thật lúc đúc thì hồ sơ tự trỏ sang một policy tự chế.
//     Canh R-POLICY (`expect entry.beacon_policy == policy_id`). So với `register_happy`
//     đổi ĐÚNG MỘT thứ: trường `beacon_policy` trong datum.
//     ⚠ Bản trước khai #"dead" (2 byte) ⇒ bài chết ở R-WF (`entry_well_formed` ép
//     `beacon_policy` đúng 28 byte), không ở R-POLICY: gỡ R-POLICY ra vẫn xanh. Nay khai
//     một policy ĐÚNG ĐỘ DÀI nhưng sai giá trị, để R-WF thoả và R-POLICY là chốt duy nhất
//     bị vi phạm. Ca "beacon_policy sai độ dài" đã có chỗ khác canh (R-WF).
// ════════════════════════════════════════════════════════════
test register_beacon_policy_mismatch() fail {
  let e = PlatformEntry { ..entry(), beacon_policy: fake_beacon_policy }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 6c. R-VER — spec_version ≠ 2 lúc đăng ký (fail).
// ════════════════════════════════════════════════════════════
test register_spec_version_wrong() fail {
  let e = PlatformEntry { ..entry(), spec_version: 1 }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 6d. R-VALUE — ô hồ sơ mang thêm TOKEN LẠ (fail).
// ════════════════════════════════════════════════════════════
test register_output_extra_token() fail {
  let value = with_nft(platform_id) |> assets.add(#"f0f0", #"00", 7)
  let out = util.mk_output(util.script_address(reg_sh), value, entry())
  let tx =
    reg_tx(beacon_mint(platform_id, 1), [out], [custody_ref_ok()], [authority])
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 6e. R-EPOCH — created_epoch phải là epoch của CHÍNH tx đăng ký.
// ════════════════════════════════════════════════════════════
// 6e-1. created_epoch NGOÀI cửa sổ hiệu lực (fail) — entry khai epoch 5, tx hiệu lực ở
//       epoch 6. Ca kinh điển: khai 0 để ra vẻ platform lâu đời nhất hệ.
test register_epoch_outside_window() fail {
  let tx =
    reg_tx_in_range(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, entry())],
      [custody_ref_ok()],
      [authority],
      bucket_range(reg_epoch + 1),
    )
  run(tx)
}

// 6e-2. created_epoch = 0 (fail) — lời khai "lâu đời nhất hệ".
test register_epoch_zero_claim() fail {
  let e = PlatformEntry { ..entry(), created_epoch: 0 }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// 6e-3. validity_range VÔ HẠN (fail) — không suy ra được epoch tin cậy.
test register_epoch_unbounded_range() fail {
  let tx =
    reg_tx_in_range(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, entry())],
      [custody_ref_ok()],
      [authority],
      interval.everything,
    )
  run(tx)
}

// 6e-4. validity_range TRẢI QUA biên epoch (fail) — chống đặt lower ở epoch cũ rồi
//       submit muộn để đóng băng created_epoch.
test register_epoch_range_spans_two() fail {
  let tx =
    reg_tx_in_range(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, entry())],
      [custody_ref_ok()],
      [authority],
      interval.between(
        reg_epoch * util.ms_per_time_bucket,
        ( reg_epoch + 1 ) * util.ms_per_time_bucket,
      ),
    )
  run(tx)
}

// 6e-5. created_epoch ĐÚNG cửa sổ ở một epoch khác (pass) — xác nhận R-EPOCH không
//       khoá cứng vào một epoch cố định, chỉ đòi khớp tx.
test register_epoch_other_epoch_ok() {
  let e = PlatformEntry { ..entry(), created_epoch: 42 }
  let tx =
    reg_tx_in_range(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
      bucket_range(42),
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 7. ENTRY KHÔNG WELL-FORMED (fail) — R-WF, từng field vi phạm.
//    Mỗi ca giữ platform_id == NFT name (qua R-NAME) để cô lập nguyên nhân = R-WF.
// ════════════════════════════════════════════════════════════
// 7a. instance_id rỗng.
test register_not_wellformed_instance_empty() fail {
  let e = PlatformEntry { ..entry(), instance_id: #"" }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [],
      [authority],
    )
  run(tx)
}

// 7b. custody_hash rỗng.
test register_not_wellformed_custody_empty() fail {
  let e = PlatformEntry { ..entry(), custody_hash: #"" }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [],
      [authority],
    )
  run(tx)
}

// 7c. seed_policy rỗng.
test register_not_wellformed_seed_empty() fail {
  let e = PlatformEntry { ..entry(), seed_policy: #"" }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [],
      [authority],
    )
  run(tx)
}

// 7d. governance_ref rỗng.
test register_not_wellformed_gov_empty() fail {
  let e = PlatformEntry { ..entry(), governance_ref: #"" }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [],
      [authority],
    )
  run(tx)
}

// 7e. accepted_assets rỗng.
test register_not_wellformed_accepted_empty() fail {
  let e = PlatformEntry { ..entry(), accepted_assets: [] }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [],
      [authority],
    )
  run(tx)
}

// 7f. cut_bps âm.
test register_not_wellformed_cut_negative() fail {
  let e = PlatformEntry { ..entry(), cut_bps: -1 }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [],
      [authority],
    )
  run(tx)
}

// 7g. cut_bps > 10000.
test register_not_wellformed_cut_over() fail {
  let e = PlatformEntry { ..entry(), cut_bps: 10001 }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [],
      [authority],
    )
  run(tx)
}

// 7h. status ≠ Active (Paused) — entry_well_formed ép status == Active.
test register_not_wellformed_status_paused() fail {
  let e = PlatformEntry { ..entry(), status: Paused }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [],
      [authority],
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 8. Đốt bằng redeemer RegisterPlatform (fail) — R-MINT-1 đòi qty == 1. Đốt phải đi nhánh
//    BurnBeacon, và chỉ kèm CloseEntry ở registry.spend.
// ════════════════════════════════════════════════════════════
test register_burn_rejected() fail {
  // output mang NFT qty 1 để qua R-OUT-1 → cô lập nguyên nhân = qty == -1.
  let tx =
    reg_tx(
      beacon_mint(platform_id, -1),
      [entry_output(platform_id, entry())],
      [],
      [authority],
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 9. R-BIND — entry phải trỏ custody THẬT (reference input custody mang đúng
//    1 NFT authenticity (seed_policy, instance_id) ở Script(custody_hash)).
// ════════════════════════════════════════════════════════════
// 9a. KHÔNG có reference custody (fail) — đủ authority/mint/well-formed/epoch nhưng
//     reference_inputs rỗng → list.find không thấy → R-BIND fail.
test register_no_custody_ref() fail {
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, entry())],
      [],
      [authority],
    )
  run(tx)
}

// 9b. Custody mang đúng NFT nhưng SAI script hash (fail) — Script ≠ entry.custody_hash
//     → custody_h == entry.custody_hash fail.
test register_custody_wrong_hash() fail {
  let bad =
    custody_ref(
      #"deaddeaddeaddeaddeaddeaddeaddeaddeaddeaddeaddeaddeaddead",
      seed_policy,
      instance_id,
    )
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, entry())],
      [bad],
      [authority],
    )
  run(tx)
}

// 9c. Custody ở đúng hash nhưng value KHÔNG mang (seed_policy, instance_id) NFT (fail)
//     → list.find không thấy input nào quantity_of == 1 → R-BIND fail.
test register_custody_missing_nft() fail {
  // NFT khác policy/name (không khớp seed_policy/instance_id của entry).
  let no_auth =
    util.mk_input(
      util.mk_ref(9),
      util.mk_output_no_datum(
        util.script_address(custody_hash),
        assets.from_lovelace(2_000_000) |> assets.add(#"beef", #"00", 1),
      ),
    )
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, entry())],
      [no_auth],
      [authority],
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 10. MINT POLICY LẠ KÈM ĐĂNG KÝ (fail) — [F5 R-MINT-2] least-authority.
//   tx mint beacon NFT (đúng) + token policy NGOÀI (#"f0f0") trong CÙNG tx →
//   policies(tx.mint) = 2 ≠ 1 → R-MINT-2 chặn. Đăng ký beacon KHÔNG ngầm cho phép
//   đồng-mint token lạ (chống beacon "gánh" mint policy khác để né kiểm soát supply).
// ════════════════════════════════════════════════════════════
test register_mint_foreign_policy() fail {
  let mint = beacon_mint(platform_id, 1) |> assets.add(#"f0f0", #"00", 1)
  let tx =
    reg_tx(
      mint,
      [entry_output(platform_id, entry())],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 11. R-GOVSELF — hồ sơ khai cổng quản trị CHÍNH LÀ registry (fail).
//     KHOÁ LỖ: `governance_consented` quét tx.inputs tìm input ở Script(governance_ref),
//     mà ô hồ sơ đang chi tiêu LUÔN nằm ở Script(registry_hash) ⇒ khai
//     `governance_ref = registry_hash` biến đồng thuận quản trị thành hằng True vĩnh
//     viễn ⇒ authority một mình Retire / đổi cut_bps / di trú được. Trước bản vá, hồ sơ
//     này ĐƯỢC NHẬN (PoC `poc_register_with_self_gov_accepted` PASS).
//     Canh R-GOVSELF (`expect entry.governance_ref != registry_hash`). So với
//     `register_happy` đổi ĐÚNG MỘT thứ: giá trị `governance_ref` trong datum — và vì đổi
//     nó thì bằng chứng R-GOVLIVE phải trỏ theo, input quản trị đặt ở `Script(reg_sh)`.
//     ⚠ Bản trước dùng `reg_tx` (input quản trị luôn ở `Script(governance_ref)` mặc định)
//     ⇒ bài chết ở R-GOVLIVE, không ở R-GOVSELF: gỡ R-GOVSELF ra vẫn xanh.
//     Bản HIỆN TẠI (từ #33) đã sửa điều đó — đo đột biến 2026-12-21 (#54): thay dòng
//     R-GOVSELF bằng `expect True` ⇒ đúng bài này đỏ, 175/176. Bài dương sinh đôi là
//     `register_happy`: `gov_input()` ≡ `gov_input_at(governance_ref)`, chỉ khác giá trị ref.
// ════════════════════════════════════════════════════════════
test register_self_gov_rejected() fail {
  let e = PlatformEntry { ..entry(), governance_ref: reg_sh }
  let tx =
    reg_tx_full(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
      bucket_range(reg_epoch),
      [gov_input_at(reg_sh)],
    )
  run(tx)
}

// 11b. governance_ref dài 27 byte (fail) — script hash Cardano LUÔN 28 byte; giá trị rác
//      trỏ tới script không thể tồn tại ⇒ đồng thuận không bao giờ thoả ⇒ hồ sơ khoá chết.
test register_gov_ref_27_bytes() fail {
  let e = PlatformEntry { ..entry(), governance_ref: gov_27 }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// 11c. governance_ref dài 29 byte (fail) — chặn cả chiều dài hơn, không chỉ ngắn hơn.
test register_gov_ref_29_bytes() fail {
  let e = PlatformEntry { ..entry(), governance_ref: gov_29 }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 12. HẠNG KHÔNG KHO — dịch vụ không thu tiền vẫn lên sổ được (khép issue #5 mục 3).
//     Trước bản vá `entry_well_formed` đòi `accepted_assets != []` + mọi định danh khác
//     rỗng ⇒ hồ sơ không-kho KẸT VĨNH VIỄN ở cửa nộp.
// ════════════════════════════════════════════════════════════
// Hồ sơ KHÔNG KHO đúng hình dạng: instance_id/custody_hash/seed_policy rỗng,
// accepted rỗng, cut_bps 0 — nhưng governance_ref VẪN bắt buộc (để có bên đồng thuận).
fn entry_non_custodial() -> PlatformEntry {
  PlatformEntry {
    ..entry(),
    instance_id: #"",
    custody_hash: #"",
    seed_policy: #"",
    accepted_assets: [],
    cut_bps: 0,
  }
}

// 12a. Đăng ký hồ sơ KHÔNG KHO, KHÔNG có reference input kho (pass).
//      R-BIND không áp — ba giá trị đối chiếu đều rỗng, không có gì để đối chiếu.
test register_non_custodial_ok() {
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, entry_non_custodial())],
      [],
      [authority],
    )
  run(tx)
}

// 12b. NỬA VỜI — có custody_hash/seed_policy/instance_id nhưng accepted rỗng + cut 0
//      (fail). Không thuộc hạng nào: shape_custodial đòi accepted ≠ [],
//      shape_non_custodial đòi custody_hash rỗng.
test register_half_shape_custody_without_assets() fail {
  let e = PlatformEntry { ..entry(), accepted_assets: [], cut_bps: 0 }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// 12c. NỬA VỜI NGƯỢC LẠI — không kho (ba trường rỗng) nhưng vẫn khai accepted_assets
//      và cut_bps (fail).
test register_half_shape_assets_without_custody() fail {
  let e =
    PlatformEntry {
      ..entry(),
      instance_id: #"",
      custody_hash: #"",
      seed_policy: #"",
    }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [],
      [authority],
    )
  run(tx)
}

// 12d. Không kho mà governance_ref RỖNG (fail) — hồ sơ không có bên nào đồng thuận
//      được là hồ sơ authority một mình xoá vĩnh viễn được.
test register_non_custodial_gov_empty() fail {
  let e = PlatformEntry { ..entry_non_custodial(), governance_ref: #"" }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [],
      [authority],
    )
  run(tx)
}

// 12e. Không kho mà cut_bps ≠ 0 (fail) — không kho thì không có gì để cắt.
test register_non_custodial_cut_nonzero() fail {
  let e = PlatformEntry { ..entry_non_custodial(), cut_bps: 500 }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [],
      [authority],
    )
  run(tx)
}

// 12f. Có kho nhưng custody_hash dài SAI (27 byte) (fail) — script hash luôn 28 byte.
test register_custody_hash_wrong_length() fail {
  let e = PlatformEntry { ..entry(), custody_hash: gov_27 }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref(gov_27, seed_policy, instance_id)],
      [authority],
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 13. `is_inclusive` — sửa fail-closed quá tay (R-EPOCH).
//     Ledger mã hoá `invalid_hereafter` là biên LOẠI TRỪ. Bản đầu đọc thẳng `bound_type`
//     nên một tx đặt ttl ĐÚNG mốc biên — vốn nằm TRỌN trong ô — vẫn bị từ chối
//     (PoC `poc_epoch_exclusive_upper_at_boundary`). Không mất tiền, nhưng từ chối giao
//     dịch hợp lệ.
// ════════════════════════════════════════════════════════════
// 13a. upper LOẠI TRỪ đúng mốc biên ô (pass) — mốc thật là (e+1)*ms − 1, vẫn trong ô e.
test register_exclusive_upper_at_boundary() {
  let tx =
    reg_tx_in_range(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, entry())],
      [custody_ref_ok()],
      [authority],
      range_excl_upper(
        reg_epoch * util.ms_per_time_bucket,
        ( reg_epoch + 1 ) * util.ms_per_time_bucket,
      ),
    )
  run(tx)
}

// 13b. upper LOẠI TRỪ vượt mốc biên 1 ms (fail) — mốc thật rơi sang ô sau ⇒ range trải
//      hai ô. Xác nhận bản vá KHÔNG nới lỏng ràng buộc "gọn trong 1 ô".
test register_exclusive_upper_past_boundary() fail {
  let tx =
    reg_tx_in_range(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, entry())],
      [custody_ref_ok()],
      [authority],
      range_excl_upper(
        reg_epoch * util.ms_per_time_bucket,
        ( reg_epoch + 1 ) * util.ms_per_time_bucket + 1,
      ),
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 14. R-GOVLIVE — cổng quản trị phải CHẠY ĐƯỢC ngay trong tx đăng ký.
//     Ép 28 byte (R-WF) là guard CÚ PHÁP: 28 byte đúng độ dài vẫn có thể là hash của một
//     script không tồn tại, hoặc script không có nhánh nào chạy được. PoC trước bản vá
//     (`newC1` PASS): đăng ký với governance_ref như vậy ĐƯỢC NHẬN, rồi hồ sơ không sửa
//     được (đổi governance_ref cần đồng thuận từ chính nó), không Retire được, không di
//     trú được; authority đặt Paused rồi im lặng = "Paused vĩnh viễn" tái lập.
// ════════════════════════════════════════════════════════════
// 14a. Đăng ký KHÔNG có bằng chứng cổng quản trị chạy (fail) — mọi thứ khác hợp lệ.
test register_no_governance_consent() fail {
  let tx =
    reg_tx_full(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, entry())],
      [custody_ref_ok()],
      [authority],
      bucket_range(reg_epoch),
      [],
    )
  run(tx)
}

// 14b. Input ở MỘT SCRIPT KHÁC governance_ref (fail) — "có script nào đó chạy" không phải
//      bằng chứng; phải đúng cổng mà hồ sơ khai.
test register_governance_consent_wrong_script() fail {
  let other =
    util.mk_input(
      util.mk_ref(7),
      util.mk_output_no_datum(
        util.script_address(
          #"11111111111111111111111111111111111111111111111111111111",
        ),
        assets.from_lovelace(2_000_000),
      ),
    )
  let tx =
    reg_tx_full(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, entry())],
      [custody_ref_ok()],
      [authority],
      bucket_range(reg_epoch),
      [other],
    )
  run(tx)
}

// 14c. Bằng chứng qua WITHDRAWAL từ Script(governance_ref) (pass) — kiểu tích hợp thứ
//      hai; Registry không ép cổng quản trị phải giữ state UTxO.
test register_governance_consent_by_withdrawal() {
  let tx =
    Transaction {
      ..reg_tx_full(
        beacon_mint(platform_id, 1),
        [entry_output(platform_id, entry())],
        [custody_ref_ok()],
        [authority],
        bucket_range(reg_epoch),
        [],
      ),
      withdrawals: [Pair(Script(governance_ref), 0)],
    }
  run(tx)
}

// 14d. Hồ sơ KHÔNG KHO cũng phải chứng minh cổng quản trị chạy (fail) — R-GOVLIVE áp cho
//      CẢ HAI hạng, vì `governance_ref` bắt buộc ở cả hai (xem entry_well_formed).
test register_non_custodial_no_governance_consent() fail {
  let tx =
    reg_tx_full(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, entry_non_custodial())],
      [],
      [authority],
      bucket_range(reg_epoch),
      [],
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 15. GOV-DISTINCT — `governance_ref` trùng một định danh KHÁC của chính hồ sơ (fail).
//     Xem lý lẽ đầy đủ ở `platform.governance_ref_distinct`. Ba ca dưới đều dựng tx HỢP
//     LỆ MỌI ĐƯỜNG KHÁC (authority ký, mint đúng, R-BIND đủ, R-GOVLIVE có input ở đúng
//     Script(governance_ref)) ⇒ chúng cô lập đúng cổng mới. Trước bản vá cả ba ĐƯỢC NHẬN.
// ════════════════════════════════════════════════════════════
// Input chứng minh cổng quản trị chạy, đặt ở MỘT script hash tuỳ ý — cần khi hồ sơ khai
// `governance_ref` trùng custody/seed/beacon (R-GOVLIVE phải thoả thì bài mới cô lập được
// cổng mới, chứ không đỏ nhờ R-GOVLIVE).
fn gov_input_at(sh: ByteArray) -> Input {
  util.mk_input(
    util.mk_ref(7),
    util.mk_output_no_datum(
      util.script_address(sh),
      assets.from_lovelace(2_000_000),
    ),
  )
}

// 15a. governance_ref == custody_hash (fail). Ca ĐẮT NHẤT: kho Treasury có nhánh
//      `Collect` permissionless (đo: 0 lần `extra_signatories` trong custody.ak) ⇒ ai
//      cũng ghép được một input kho vào tx ⇒ `governance_consented` thành thủ tục rỗng ⇒
//      authority MỘT MÌNH Retire/đổi cut_bps/di trú được. Đây là cửa GIẢ MẠO đồng thuận,
//      không phải cửa tự khoá — nên nó nguy hơn hai ca kế.
test register_gov_ref_is_custody_hash_rejected() fail {
  let e = PlatformEntry { ..entry(), governance_ref: custody_hash }
  let tx =
    reg_tx_full(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
      bucket_range(reg_epoch),
      [gov_input_at(custody_hash)],
    )
  run(tx)
}

// 15b. governance_ref == seed_policy (fail) — cửa TỰ KHOÁ: seed_policy là minting policy,
//      script của nó không có nhánh spend ⇒ trên chuỗi thật không input nào ở địa chỉ đó
//      chi tiêu được ⇒ đồng thuận là hằng False vĩnh viễn. Trong bài này input đó dựng
//      được (mock), nên bài đỏ đúng nhờ cổng mới chứ không nhờ R-GOVLIVE.
test register_gov_ref_is_seed_policy_rejected() fail {
  let e = PlatformEntry { ..entry(), governance_ref: seed_policy }
  let tx =
    reg_tx_full(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
      bucket_range(reg_epoch),
      [gov_input_at(seed_policy)],
    )
  run(tx)
}

// 15c. governance_ref == beacon_policy (fail) — cùng cửa tự khoá, và ở đây chứng minh
//      được bằng mã ngay trong kho: `registry_beacon` có `else(_) { fail }` ⇒ MỌI input
//      đặt ở Script(beacon_policy) làm hỏng tx.
test register_gov_ref_is_beacon_policy_rejected() fail {
  let e = PlatformEntry { ..entry(), governance_ref: beacon_policy }
  let tx =
    reg_tx_full(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
      bucket_range(reg_epoch),
      [gov_input_at(beacon_policy)],
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 16. TRẦN `accepted_assets` (platform.max_accepted_assets = 32).
//     Không có trần, hồ sơ vài trăm asset làm MỌI đường cần đồng thuận (Retire, Migrate,
//     đổi ba trường quản trị — kể cả đường CỨU là rút ngắn chính danh sách) hết ngân sách
//     ex-unit chung với validator quản trị chạy cùng tx, trong khi đường chỉ-authority
//     (Pause) vẫn chạy ⇒ hồ sơ kẹt ở trạng thái một-bên. Số đo ở platform.ak.
// ════════════════════════════════════════════════════════════
fn many_assets(n: Int) -> List<AssetKey> {
  list.map(
    list.range(1, n),
    fn(_i) { AssetKey { policy: lamp_policy, name: lamp_name } },
  )
}

// 16a. accepted_assets dài ĐÚNG BẰNG trần (pass) — chứng minh bản vá không siết nhầm:
//      biên là "≤ 32", không phải "< 32".
test register_accepted_at_cap_ok() {
  let e =
    PlatformEntry {
      ..entry(),
      accepted_assets: many_assets(platform.max_accepted_assets),
    }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// 16b. Dài hơn trần đúng MỘT phần tử (fail) — biên chặn ở đúng chỗ, không lệch một nhịp.
test register_accepted_over_cap_rejected() fail {
  let e =
    PlatformEntry {
      ..entry(),
      accepted_assets: many_assets(platform.max_accepted_assets + 1),
    }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 17. `substrate_flags` — LỜI KHAI NỀN, kiểm HÌNH DẠNG ở cửa đúc (R-WF →
//     `entry_well_formed` → `mutable_fields_valid`).
//     ⚠ Ở đây CHỈ kiểm "không có bit lạ". KHÔNG có bài nào ép "phải khai đủ bốn nền" —
//     đó là SÀN HẠNG ở tầng off-chain, validator ghi nhận lời khai chứ không phán xử nó.
//     Bài 17a khoá đúng điều đó bằng thực thi: khai THIẾU VeData vẫn đăng ký được.
// ════════════════════════════════════════════════════════════

// 17a. Khai THIẾU một nền (bit 3 tắt, flags = 7) — PASS. Đây là bài chống-siết: nếu ai
//      đó thêm `== 15` vào validator, bài này đỏ ngay.
test register_substrate_flags_incomplete_ok() {
  let e = PlatformEntry { ..entry(), substrate_flags: 7 }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// 17b. ĐÚNG BẰNG trần (65535 — mọi bit trong 16 bit bật) — PASS. Biên là "≤", không "<";
//      và bit 4..15 để trống CÓ CHỦ Ý nên khai chúng phải hợp lệ ngay hôm nay, nếu không
//      thì "để dành cho nền tương lai" chỉ là lời nói.
test register_substrate_flags_at_max_ok() {
  let e =
    PlatformEntry { ..entry(), substrate_flags: platform.substrate_flags_max }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// 17c. VƯỢT trần đúng một nhịp (65536 = bit 16) — FAIL ở cửa đúc (R-WF).
test register_substrate_flags_over_max_rejected() fail {
  let e =
    PlatformEntry {
      ..entry(),
      substrate_flags: platform.substrate_flags_max + 1,
    }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// 17d. ÂM (−1) — FAIL. `Int` của Aiken có dấu, nên chiều dưới phải chặn riêng: chỉ ép
//      `<= max` thì −1 lọt, và một lời khai âm không có nghĩa nào trong hệ cờ bit.
test register_substrate_flags_negative_rejected() fail {
  let e = PlatformEntry { ..entry(), substrate_flags: -1 }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// ═════════════════════════════════════════════════
// 18. `app_signer` — KHOÁ KÝ VẬN HÀNH CỦA APP, kiểm HÌNH DẠNG ở cửa đúc (R-WF →
//     `entry_well_formed` → `mutable_fields_valid`). Bắt buộc cho cả hai hạng hồ sơ.
// ═════════════════════════════════════════════════

// 18a. `VerificationKey` hash 27 byte (fail) — đăng ký bị từ chối.
test register_app_signer_vk_27_bytes_rejected() fail {
  let e =
    PlatformEntry { ..entry(), app_signer: VerificationKey(app_signer_hash_27) }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// 18a'. `Script` hash 27 byte (fail) — hai biến thể của `Credential` cùng bị ép độ dài.
test register_app_signer_script_27_bytes_rejected() fail {
  let e = PlatformEntry { ..entry(), app_signer: Script(app_signer_hash_27) }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// 18b. `Script` credential 28 byte (pass).
test register_app_signer_script_28_bytes_ok() {
  let e =
    PlatformEntry { ..entry(), app_signer: Script(app_signer_script_hash) }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// ════════════════════════════════════════════════════════════
// 19. `app_signer = Script(h)` với `h` là script NỘI BỘ của Registry (#48). Beacon policy
//     và registry đều không có nhánh withdraw ⇒ khoá ký đó không bao giờ ký được. So với
//     `register_happy` đổi ĐÚNG MỘT thứ: giá trị `app_signer`. Bài 19c là đối chứng dương
//     (Script ngoài + VerificationKey cùng byte nội bộ đều qua).
// ════════════════════════════════════════════════════════════
fn reg_with_app_signer(signer: Credential) -> Bool {
  let e = PlatformEntry { ..entry(), app_signer: signer }
  let tx =
    reg_tx(
      beacon_mint(platform_id, 1),
      [entry_output(platform_id, e)],
      [custody_ref_ok()],
      [authority],
    )
  run(tx)
}

// 19a. `Script(beacon_policy)` (fail) — R-WF qua `platform.app_signer_valid`.
test register_app_signer_script_is_beacon_policy_rejected() fail {
  reg_with_app_signer(Script(beacon_policy))
}

// 19b. `Script(registry_hash)` (fail) — R-SIGNSELF.
test register_app_signer_script_is_registry_rejected() fail {
  reg_with_app_signer(Script(reg_sh))
}

// 19c. Đối chứng (pass).
test register_app_signer_external_or_vk_ok() {
  reg_with_app_signer(Script(app_signer_script_hash)) && reg_with_app_signer(
    VerificationKey(reg_sh),
  ) && reg_with_app_signer(VerificationKey(beacon_policy))
}

// 19d. `Script(custody_hash)` (fail) — R-WF: `custody` chỉ có `spend`, không nhánh withdraw.
test register_app_signer_script_is_custody_rejected() fail {
  reg_with_app_signer(Script(custody_hash))
}

// 19e. `Script(seed_policy)` (fail) — R-WF: `custody_seed` chỉ có `mint`.
test register_app_signer_script_is_seed_policy_rejected() fail {
  reg_with_app_signer(Script(seed_policy))
}

// 19f. Đối chứng của 19d/19e: cùng byte nhưng `VerificationKey` (pass).
test register_app_signer_vk_same_bytes_as_custody_ok() {
  reg_with_app_signer(VerificationKey(custody_hash)) && reg_with_app_signer(
    VerificationKey(seed_policy),
  )
}

// ════════════════════════════════════════════════════════════
// R-BURN — nhánh BurnBeacon chỉ cho đúng 1 token, lượng −1. Ai được đốt do script giữ
// beacon phán (xem mục 35 của registry_test.ak), nên ở đây không có chữ ký nào.
// ════════════════════════════════════════════════════════════
fn run_burn(mint: assets.Value, signers: List<ByteArray>) -> Bool {
  registry_beacon.registry_beacon.mint(
    authority,
    reg_sh,
    BurnBeacon,
    beacon_policy,
    reg_tx(mint, [], [], signers),
  )
}

test burn_one_ok() {
  run_burn(beacon_mint(platform_id, -1), [])
}

// Lượng dương qua nhánh đốt = đúc lậu, bỏ qua mọi chốt R-*.
test burn_redeemer_cannot_mint_rejected() fail {
  run_burn(beacon_mint(platform_id, 1), [authority])
}

test burn_two_of_one_name_rejected() fail {
  run_burn(beacon_mint(platform_id, -2), [])
}

test burn_two_names_rejected() fail {
  run_burn(
    beacon_mint(platform_id, -1) |> assets.add(beacon_policy, #"706c", -1),
    [],
  )
}

// Hai beacon trùng tên cùng vào tx, đốt một, bản còn lại ra ví.
test burn_with_duplicate_escaping_rejected() fail {
  registry_beacon.registry_beacon.mint(
    authority,
    reg_sh,
    BurnBeacon,
    beacon_policy,
    reg_tx(
      beacon_mint(platform_id, -1),
      [entry_output(platform_id, entry())],
      [],
      [],
    ),
  )
}

// Đốt một, đúc một trong cùng policy: đổi tên beacon không qua đăng ký.
test burn_and_mint_other_name_rejected() fail {
  run_burn(
    beacon_mint(platform_id, -1) |> assets.add(beacon_policy, #"706c", 1),
    [authority],
  )
}
