// PoC ARITY — câu hỏi phải trả lời TRƯỚC hồ sơ đầu tiên lên chuỗi.
//
// Phép ép kiểu `expect e: PlatformEntry = d` của Aiken kiểm ĐÚNG số trường. Nhánh
// `MigrateEntry` mà ép kiểu thẳng datum ĐÍCH thì validator phiên bản HIỆN TẠI từ chối mọi
// lược đồ SAU có thêm trường, và di trú là đường nâng lược đồ DUY NHẤT.
//
// ⇒ Nhánh di trú đọc datum đích qua `platform.entry_from_migrated`: 13 trường đầu theo vị
// trí, trường thêm nằm ở đuôi. Bài 34a–34g trong `registry_test.ak` ghim luật đó. Đường đúc
// và đường Update giữ phép ép kiểu đúng-số-trường.
//
// Hai bài dưới đây đo hai chiều. Chúng KHÔNG khẳng định hành vi nào là đúng — chúng ghi
// lại hành vi THẬT của `aiken v1.1.21`, và sẽ đỏ nếu một bản Aiken sau đổi hành vi đó.
// Đỏ ở đây có nghĩa: đọc lại kết luận trước khi tin nó.

use aiken/builtin
use aiken/collection/list
use cardano/address.{Credential, VerificationKey}
use magiclamp/registry/platform.{
  Active, PlatformEntry, PlatformStatus, entry_field_count, entry_from_migrated,
}
use magiclamp/registry/types.{AssetKey}

const gov: ByteArray =
  #"9019019019019019019019019019019019019019019019019019019a"

const hash28: ByteArray =
  #"c05dc05dc05dc05dc05dc05dc05dc05dc05dc05dc05dc05dc05dc05d"

// Lược đồ GIẢ ĐỊNH của một phiên bản sau: y hệt `PlatformEntry` v2, thêm ĐÚNG MỘT
// trường ở CUỐI. Thêm ở cuối là cách thêm ít phá nhất (Plutus Data đọc theo vị trí),
// nên nếu ngay cách này cũng không qua được thì mọi cách khác cũng không.
type PlatformEntryV3 {
  spec_version: Int,
  platform_id: ByteArray,
  instance_id: ByteArray,
  custody_hash: ByteArray,
  seed_policy: ByteArray,
  beacon_policy: ByteArray,
  governance_ref: ByteArray,
  accepted_assets: List<AssetKey>,
  cut_bps: Int,
  created_epoch: Int,
  status: PlatformStatus,
  substrate_flags: Int,
  app_signer: Credential,
  display_name: ByteArray,
}

// Lược đồ giả định THIẾU một trường — chiều ngược lại, để biết phép kiểm chặt ở đâu.
// (Thiếu ĐÚNG trường cuối của lược đồ hiện hành: `app_signer`.)
type PlatformEntryThieu {
  spec_version: Int,
  platform_id: ByteArray,
  instance_id: ByteArray,
  custody_hash: ByteArray,
  seed_policy: ByteArray,
  beacon_policy: ByteArray,
  governance_ref: ByteArray,
  accepted_assets: List<AssetKey>,
  cut_bps: Int,
  created_epoch: Int,
  status: PlatformStatus,
  substrate_flags: Int,
}

fn v3_mau() -> PlatformEntryV3 {
  PlatformEntryV3 {
    spec_version: 3,
    platform_id: #"7468752d6c33",
    instance_id: #"696e73742d3031",
    custody_hash: hash28,
    seed_policy: hash28,
    beacon_policy: hash28,
    governance_ref: gov,
    accepted_assets: [],
    cut_bps: 250,
    created_epoch: 4000,
    status: Active,
    substrate_flags: 15,
    app_signer: VerificationKey(hash28),
    display_name: #"5468752033",
  }
}

fn entry_mau() -> PlatformEntry {
  PlatformEntry {
    spec_version: 2,
    platform_id: #"7468752d6c33",
    instance_id: #"696e73742d3031",
    custody_hash: hash28,
    seed_policy: hash28,
    beacon_policy: hash28,
    governance_ref: gov,
    accepted_assets: [],
    cut_bps: 250,
    created_epoch: 4000,
    status: Active,
    substrate_flags: 15,
    app_signer: VerificationKey(hash28),
  }
}

fn thieu_mau() -> PlatformEntryThieu {
  PlatformEntryThieu {
    spec_version: 3,
    platform_id: #"7468752d6c33",
    instance_id: #"696e73742d3031",
    custody_hash: hash28,
    seed_policy: hash28,
    beacon_policy: hash28,
    governance_ref: gov,
    accepted_assets: [],
    cut_bps: 250,
    created_epoch: 4000,
    status: Active,
    substrate_flags: 15,
  }
}

/// CHỨNG DƯƠNG — bắt buộc có, nếu không thì hai bài dưới vô nghĩa: một `if is` luôn trả
/// `False` vì lý do nào khác cũng cho ra đúng kết quả "đo được" ấy. Bài này khoá rằng phép
/// ép kiểm mềm CHẤP NHẬN khi hình dạng khớp.
test arity_khop_thi_qua() {
  let d: Data = entry_mau()
  if d is PlatformEntry {
    True
  } else {
    False
  }
}

/// ĐO ĐƯỢC (aiken v1.1.21, 2026-08-27): datum có ĐÚNG cấu trúc `PlatformEntry` cộng MỘT
/// trường thừa ở cuối **bị từ chối**. Tức phép ép kiểu mềm kiểm SỐ TRƯỜNG, không chỉ kiểm
/// constructor tag và bóc theo vị trí.
///
/// Đây là lý do nhánh `MigrateEntry` đọc datum đích bằng `platform.entry_from_migrated`
/// thay vì ép kiểu thẳng.
///
/// Bài này là **bài gác**: nó đỏ nếu một bản Aiken sau nới phép kiểm. Đỏ = đọc lại kết luận
/// trên trước khi tin nó, đừng sửa bài cho xanh.
test arity_thua_mot_truong_bi_tu_choi() {
  let d: Data = v3_mau()
  !if d is PlatformEntry {
    True
  } else {
    False
  }
}

/// Chiều ngược lại, cùng ngày đo: thiếu một trường cũng bị từ chối. Hai chiều cùng bị chặn
/// ⇒ phép kiểm là "khớp đúng arity", không phải "đủ tối thiểu theo vị trí".
test arity_thieu_mot_truong_bi_tu_choi() {
  let d: Data = thieu_mau()
  !if d is PlatformEntry {
    True
  } else {
    False
  }
}

/// `entry_field_count` phải bằng số trường thật của `PlatformEntry`. Lệch một thì di trú
/// hoặc luôn hỏng (nhỏ hơn hay lớn hơn đều bị ép kiểu từ chối) mà không ai biết tới lúc cần.
test entry_field_count_matches_schema() {
  let d: Data = entry_mau()
  list.length(builtin.un_constr_data(d).2nd) == entry_field_count
}

/// Datum lược đồ SAU (14 trường) đọc được thành hồ sơ hiện hành, đúng từng trường.
test entry_from_migrated_reads_appended_schema() {
  let d: Data = v3_mau()
  entry_from_migrated(d) == PlatformEntry { ..entry_mau(), spec_version: 3 }
}
