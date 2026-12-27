// Registry off-chain types — gương onchain/lib/magiclamp/registry/platform.ak (lược đồ v2).
//
// PHẢI khớp byte-perfect với platform.ak. Constr index = thứ tự khai báo trong platform.ak
// (Aiken đánh số constructor từ 0 theo thứ tự xuất hiện).
//
// PlatformEntry (v2) = Constr(0, [
//     spec_version:int, platform_id:bytes, instance_id:bytes, custody_hash:bytes,
//     seed_policy:bytes, beacon_policy:bytes, governance_ref:bytes,
//     accepted_assets:List<AssetKey>, cut_bps:int, created_epoch:int, status:PlatformStatus,
//     substrate_flags:int, app_signer:Credential ])
// PlatformStatus : Active=Constr(0,[]), Paused=Constr(1,[]), Retired=Constr(2,[])
// AssetKey       = Constr(0, [policy:bytes, name:bytes])
// Credential     : VerificationKey(hash)=Constr(0,[bytes]), Script(hash)=Constr(1,[bytes])  (cardano/address)
// RegistryBeaconRedeemer : RegisterPlatform = Constr(0,[]), BurnBeacon = Constr(1,[])
// RegistryRedeemer       : UpdateEntry = Constr(0,[])
//                          MigrateEntry{new_registry_hash, new_spec_version} = Constr(1,[bytes,int])
//                          CloseEntry = Constr(2,[])
//
// ĐẢO CHIỀU PHỤ THUỘC (hướng B): Registry KHÔNG nhập kiểu nào từ repo LAMP. AssetKey khai
// tại chỗ — cùng HÌNH DẠNG cấu trúc với Treasury AssetKey nên gán qua lại vẫn hợp lệ
// (TypeScript so cấu trúc, không so tên). Kiểu mượn khác nằm ở ./treasuryShapes.ts.

/** Cặp (policy, name) định danh một asset. ADA = {policy:"", name:""}. Hex trần lowercase. */
export interface AssetKey {
  policy : string;   // hex
  name   : string;   // hex
}

/** Phiên bản lược đồ hồ sơ hiện hành. Gương `SPEC_VERSION_V2` trong platform.ak. */
export const SPEC_VERSION_V2 = 2n;

/**
 * Độ dài MỌI script hash / policy id Cardano: 28 byte (blake2b-224) = 56 ký tự hex.
 * Gương `platform.script_hash_len` (onchain/lib/magiclamp/registry/platform.ak ▸ script_hash_len, đọc 2026-08-14).
 * Off-chain giữ bytes dưới dạng HEX nên độ dài đối chiếu là 56 ký tự.
 */
export const SCRIPT_HASH_BYTES = 28;
export const SCRIPT_HASH_HEX_LEN = 56;

/**
 * Độ dài MỘT Ô THỜI GIAN của quy ước Registry = 5 ngày = 432_000_000 ms.
 *
 * ⚠ ĐÂY KHÔNG PHẢI ĐỘ DÀI EPOCH CARDANO, và KHÔNG phụ thuộc mạng. On-chain nó là HẰNG
 * (`util.ms_per_time_bucket`, onchain/lib/magiclamp/registry/util.ak ▸ ms_per_time_bucket, đọc 2026-08-14),
 * không phải tham số validator. `posix_ms / 432_000_000` là chỉ số "ô 5 ngày kể từ mốc Unix":
 * tại mốc Shelley hàm trả 3694, biên ô lật sớm hơn biên epoch thật ~251.091 s ≈ 2,9 ngày;
 * trên Preview (epoch 1 ngày) sai số là 5×.
 *
 * ⛔ LỖI CŨ ĐÃ VÁ: off-chain từng lấy giá trị THEO MẠNG (Preview/Preprod 86_400_000). Vì
 * on-chain là hằng 432_000_000 cho mọi mạng, mọi `created_epoch` tính trên Preview lệch 5×
 * so với `util.current_time_bucket(tx)` ⇒ R-EPOCH trượt 100% ở mạng thử.
 */
export const MS_PER_TIME_BUCKET = 432_000_000n;

/** Vòng đời một platform trong sổ — Constr theo thứ tự khai báo platform.ak. */
export type PlatformStatus = "Active" | "Paused" | "Retired";

/** Gương `Credential` của `cardano/address` — `VerificationKey(hash)` = Constr 0,
 *  `Script(hash)` = Constr 1. `hash` là HEX trần; on-chain ép đúng 28 byte. */
export interface AppSigner {
  kind : "VerificationKey" | "Script";
  hash : string;
}

/** Một hồ sơ trong sổ — trỏ platform_id → kho (Treasury custody instance) của platform.
 *  Mọi bytes là HEX trần (lowercase) để khớp Plutus bytes. */
export interface PlatformEntry {
  spec_version    : bigint;        // v2 = 2 — trường ĐẦU TIÊN, bất biến ở UpdateEntry
  platform_id     : string;        // hex — định danh platform (= beacon NFT name)
  instance_id     : string;        // hex — custody instance_id (= seed NFT name)
  custody_hash    : string;        // hex — script hash kho của platform
  seed_policy     : string;        // hex — policy NFT authenticity của kho
  beacon_policy   : string;        // hex — policy beacon NFT; tự khai, bị ép khớp lúc mint (R-POLICY)
  governance_ref  : string;        // hex — script hash cổng quản trị của platform
  accepted_assets : AssetKey[];    // assets platform thu (LAMP/ADA/token)
  cut_bps         : bigint;        // protocol_cut_bps ∈ [0,10000]
  created_epoch   : bigint;        // epoch đăng ký (bị ép nằm trong cửa sổ hiệu lực — R-EPOCH)
  status          : PlatformStatus;
  /** Cờ-bit LỜI KHAI nền hạ tầng — bit 0 PhoenixKey · 1 MAGIC · 2 LampNet · 3 VeData,
   *  bit 4..15 dự trữ. Trần `substrate_flags_max = 65535` (platform.ak).
   *  ⚠ Là LỜI KHAI, không phải quyền: validator chỉ ép HÌNH DẠNG (0 ≤ x ≤ 65535) và ép
   *  QUYỀN ĐỔI (authority + đồng thuận quản trị). Nó KHÔNG kiểm lời khai có đúng sự thật,
   *  và KHÔNG kiểm "đã khai đủ bốn nền" — đừng viết `== 15` hay `>= 15` ở bất cứ đâu. */
  substrate_flags : bigint;
  /** KHOÁ KÝ VẬN HÀNH của app (trường thứ 13, vị trí 12). Bên ngoài (validator MAGIC
   *  `MintEngage`) đòi chữ ký của nó: `VerificationKey` ⇒ hash có trong `extra_signatories`;
   *  `Script` ⇒ có withdrawal từ `Script(hash)`. ⚠ Registry KHÔNG kiểm chữ ký này — chỉ giữ
   *  lời khai và ép HÌNH DẠNG (hash đúng 28 byte). Thuộc nhóm đồng thuận quản trị; KHÔNG
   *  thuộc tập định danh (xoay khoá được). */
  app_signer      : AppSigner;
}

/**
 * BỘ BA SCRIPT của MỘT lần triển khai registry — đi cùng nhau, không tách rời.
 *
 * Ba giá trị này sinh ra trong CÙNG MỘT LƯỢT `applyRegistry` (`scripts/config.ts`), theo đúng
 * dây chuyền sau:
 *   `registryAuthority` ──apply──▶ `registry` validator ──hash──▶ `registryHash`
 *   (`registryAuthority`, `registryHash`) ──apply──▶ `registry_beacon` ──id──▶ `beaconPolicy`
 *
 * Tức `beaconPolicy` PHỤ THUỘC `registryHash`, và `registryHash` phụ thuộc `registryAuthority`.
 * Đổi một giá trị là đổi cả ba; hai giá trị lấy từ hai lần triển khai khác nhau KHÔNG BAO GIỜ
 * là một bộ hợp lệ.
 *
 * ⚠ VÌ SAO PHẢI LÀ MỘT KIỂU, KHÔNG PHẢI BA THAM SỐ RỜI: SDK trước đây nhận `beaconPolicy` và
 * `registryHash` là hai chuỗi rời, không đối chiếu gì với nhau. Đã đo: truyền `registryHash`
 * SAI mà vẫn đủ 28 byte thì gương R-GOVSELF **báo xanh** cho đúng ca on-chain cấm — vì nó chỉ
 * so `governance_ref` với cái chuỗi được truyền vào, chứ không biết chuỗi ấy có phải hash của
 * registry đang giữ hồ sơ không. Gói làm một bộ không tự nó chứng minh được quan hệ mật mã
 * (muốn chứng minh phải apply lại validator — việc của `scripts/config.ts`), nhưng nó khiến ba
 * giá trị ĐI CÙNG NHAU qua mọi lời gọi, nên một bộ tự mâu thuẫn phải được dựng ra CÓ CHỦ Ý
 * chứ không xảy ra vì quên một tham số.
 */
export interface RegistryScripts {
  /** payment key-hash 28-byte hex, ký mỗi đăng ký/cập nhật (registry_authority). */
  registryAuthority: string;
  /** script hash của registry validator (28-byte hex) — = `applyRegistry().registryHash`. */
  registryHash: string;
  /** policy id của beacon NFT — = `applyRegistry().beaconPolicy`, suy TỪ `registryHash`. */
  beaconPolicy: string;
}

/** Redeemer spend của validator `registry` (v2 — ba nhánh). */
export type RegistryRedeemer =
  | { kind: "UpdateEntry" }
  | { kind: "MigrateEntry"; new_registry_hash: string; new_spec_version: bigint }
  | { kind: "CloseEntry" };

/** Một khoang kế toán trong kho của platform (id + nhãn người đọc).
 *  bucket_id là Int dùng trong ledger của kho + category của CollectItem. */
export interface BucketSpec {
  id    : bigint;   // bucket_id (khớp ledger.category on-chain)
  label : string;   // nhãn người đọc (KHÔNG lên chain — chỉ tài liệu/SDK)
}

/** Tham chiếu UTxO genesis seed (one-shot). Gương OutputReference. */
export interface GenesisRef {
  transaction_id : string;   // hex tx hash
  output_index   : bigint;
}

/**
 * Toàn bộ tham số một platform — đầu vào của onboard/đăng ký.
 * platformId / instanceId là HEX trần (dùng asciiToHex để encode tên sang hex).
 * registryAuthority là payment key-hash (28-byte hex) ký mỗi đăng ký/cập nhật.
 */
export interface PlatformConfig {
  /** Định danh platform — = beacon NFT name (hex). Duy nhất (authority kiểm duyệt). */
  platformId: string;
  /** custody instance_id (hex) = seed NFT name. */
  instanceId: string;

  /** Assets platform chấp nhận thu (ADA = {policy:"",name:""}). */
  acceptedAssets: AssetKey[];
  /** Các khoang kế toán của kho (ops/community/... — id + nhãn). */
  buckets: BucketSpec[];

  /** protocol_cut_bps ∈ [0,10000] (vd 700 = 7%). */
  cutBps: bigint;
  /** script hash cổng quản trị của chính platform này (hex). */
  governanceRef: string;

  /** seed_policy nếu đã biết trước (hex). Trống → lấy từ tham số truyền vào lúc đăng ký. */
  seedPolicy?: string;

  /**
   * Cờ-bit LỜI KHAI nền hạ tầng — bit 0 PhoenixKey · 1 MAGIC · 2 LampNet · 3 VeData.
   *
   * BẮT BUỘC, và `0n` ("không khai nền nào") vẫn là giá trị hợp lệ. Ràng buộc ở đây không
   * phải "phải khai nền", mà là "phải QUYẾT ĐỊNH" — trường này đi thẳng lên chuỗi thành
   * lời khai mà bên thứ ba đọc để tin platform, nên nó không được sinh ra từ một giá trị
   * mặc định mà chưa ai chọn.
   *
   * ⚠ Bản trước để tuỳ chọn và đệm `?? 0n` ở chỗ dựng entry. Hệ quả: người gọi không truyền
   * thì hồ sơ lên chuỗi mang lời khai "không dùng nền nào" — một câu KHẲNG ĐỊNH mà không ai
   * phát ra. Sửa lại sau khi đăng ký thì đắt: `substrate_flags` nằm trong nhóm quản trị, nên
   * mỗi hồ sơ tốn một giao dịch riêng kèm đồng thuận quản trị của chính platform; khai đúng
   * lúc đăng ký giá 0.
   */
  substrateFlags: bigint;

  /**
   * KHOÁ KÝ VẬN HÀNH của app — lên chuỗi thành trường `app_signer` (trường thứ 13). BẮT BUỘC
   * cho cả hai hạng hồ sơ (có kho / không kho), không có giá trị mặc định: đây là lời khai mà
   * validator ngoài (MAGIC `MintEngage`) đòi chữ ký theo, nên không được sinh ra từ một giá
   * trị đệm chưa ai chọn. Hash đúng 28 byte (hex). Registry KHÔNG kiểm chữ ký này.
   */
  appSigner: AppSigner;

  /**
   * Độ dài một Ô THỜI GIAN theo ms — gương `util.ms_per_time_bucket` (HẰNG 432_000_000,
   * KHÔNG theo mạng, KHÔNG phải độ dài epoch Cardano). Bỏ trống → dùng `MS_PER_TIME_BUCKET`.
   * Trường này chỉ là ghi chú cấu hình: không hàm nào trong SDK đọc nó để tính ô thời gian
   * (dùng `timeBucketOf` trong registrationBuilder.ts, luôn theo hằng).
   */
  msPerTimeBucket?: bigint;

  /**
   * @deprecated TÊN CŨ NÓI SAI ĐƠN VỊ (không phải epoch Cardano — xem `MS_PER_TIME_BUCKET`).
   * Còn giữ vì `examples/**` vẫn khai theo tên này và thư mục đó nằm NGOÀI phạm vi ghi của
   * đợt sửa này. Xoá cùng lượt sửa `examples/` (4 file: phoenixkey, orilife, aladinwork,
   * _template).
   */
  msPerEpoch?: bigint;
  /** lovelace giữ cho min-UTxO seed (≥ 0, KHÔNG ghi sổ). */
  reservedMinAda: bigint;

  /** registry_authority payment key-hash (28-byte hex) — ký RegisterPlatform/UpdateEntry. */
  registryAuthority: string;

  /** UTxO genesis tiêu khi seed kho (one-shot). */
  genesisRef: GenesisRef;
}
