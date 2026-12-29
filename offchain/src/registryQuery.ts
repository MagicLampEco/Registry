// Registry registryQuery — quét sổ: "tất cả platform" = tập UTxO mang beacon NFT dưới
// policy của registry_beacon. Mỗi platform = 1 beacon NFT (name = platform_id).
//
// THUẦN (không cần chain thật): nhận utxos[] (bên gọi đã lấy từ provider) → lọc UTxO mang
// token của policy beacon → giải mã inline datum PlatformEntry → trả danh sách platform.
//
// ─── BỐN VAN TRƯỚC KHI ROUTE PHÍ (đọc kỹ; Feat-Spec §3.4 đặt trọng lượng an toàn ở đây) ───
// Quét sổ CHỈ đọc datum. Datum có thể khai `seed_policy/instance_id/custody_hash/beacon_policy`
// BẤT KỲ. Vì vậy quét là CHỈ-MỤC ĐỂ TÌM, KHÔNG phải bằng chứng đủ để GỬI TIỀN. Ai định gửi
// giá trị tới kho của một platform PHẢI qua bốn van:
//   1. `verifyEntryAgainstCustody(entry, custodyUtxo)` — đối soát với UTxO kho THẬT. Đừng hiểu
//      nhầm R-BIND on-chain: nó chỉ kiểm hồ sơ TỰ NHẤT QUÁN (mọi trường đều do người đăng ký
//      khai), nên KHÔNG chứng minh kho đó là kho thật. Chưa đối soát → KHÔNG route phí.
//   2. `findDuplicatePlatformIds(...)` / cờ `duplicate` — on-chain KHÔNG ép platform_id duy
//      nhất (beacon không one-shot). Có trùng → KHÔNG im lặng chọn cái đầu.
//   3. Cờ `foreignScript` (cấp `registryScriptHash`) — beacon NFT nằm ngoài registry validator
//      thật thì bỏ qua hoặc soi kỹ. Kèm cờ `policyMismatch`: datum tự khai beacon_policy khác
//      policy đang quét (hồ sơ tự dựng — trơ nhưng vẫn tồn tại được).
//   4. Cờ `stakedVariant` (cấp `registryScriptHash` VÀ `stakeCredential` mỗi UTxO) — hồ sơ ở
//      ĐÚNG registry hash nhưng ở BIẾN THỂ STAKE của nó. Van #3 xanh với ca này: payment
//      credential đúng. Cái khác là ĐỊA CHỈ — và bên đọc bằng `utxosAt(<địa chỉ enterprise>)`
//      không thấy hồ sơ đó. Bộ quét này thấy, vì nó tìm theo beacon NFT chứ không theo địa chỉ,
//      nên nó là chỗ DUY NHẤT trong SDK phát hiện được sự bất đồng giữa hai đường đọc.
//      Gương của R-ADDR/U-ADDR/M-ADDR on-chain (Math-Spec §8 T16).
//      ⚠ `undefined` = CHƯA ĐO, không phải "sạch". Kiểm bằng `=== false`, đừng dùng `!`.
//      `safeToRouteFees` từ chối khi van #3 hoặc #4 chưa đo.
//
// Bốn van trả lời "kho này có đúng là kho hồ sơ trỏ tới không". Chúng KHÔNG so nội dung: `cut_bps`
// và `accepted_assets` trong hồ sơ là bản sao niêm yết, kho mới là chuẩn (PK7). Cần con số thật thì
// gọi `compareEntryWithCustodyDatum`.
//
// ⛔ Đây là VAN SDK. SDK KHÔNG ép được — người tích hợp PHẢI tự gọi trước khi route phí.

import { Data } from "@lucid-evolution/lucid";
import type { PlatformEntry, PlatformStatus } from "./types.js";
import type { AssetKey } from "./types.js";
import type { CustodyDatum, ShardDatum } from "./treasuryShapes.js";
import { normHex } from "./encoding.js";
import { decodePlatformEntry } from "./registryDatum.js";
import { isScriptHash28, shapeNonCustodial } from "./registrationBuilder.js";

/** Hình dạng UTxO tối thiểu (tập con của lucid UTxO) — đủ để quét thuần. */
export interface QueryUtxo {
  /** value: unit (policyId‖assetNameHex, "lovelace" cho ADA) → số lượng. */
  assets: Record<string, bigint>;
  /** inline datum CBOR hex (undefined/null nếu không có). */
  datum?: string | null;
  /** script hash của payment credential địa chỉ UTxO (hex 28-byte). Tuỳ chọn — cấp để đối
   *  soát van #3 và để `verifyEntryAgainstCustody` so với entry.custody_hash. */
  scriptHash?: string;
  /** phần STAKE của địa chỉ UTxO. `null` = đã đo, địa chỉ enterprise (không phần stake); chuỗi
   *  khác rỗng = có phần stake; `undefined` hoặc chuỗi rỗng = chưa đo. Cấp để đối soát van #4.
   *
   *  ⚠ `undefined` ở đây nghĩa là "bên gọi KHÔNG cấp", không phải "đã đo và không có". Van #4
   *  vì thế chỉ chạy khi bên gọi cấp `registryScriptHash`, và nó đọc `undefined` là chưa đo —
   *  xem chú thích ở `stakedVariant`. */
  stakeCredential?: string | null;
  /** ngữ cảnh tham chiếu (tuỳ chọn — bên gọi giữ để chi tiêu sau). */
  txHash?: string;
  outputIndex?: number;
}

/** Một platform đã quét ra: hồ sơ đã giải mã + UTxO gốc (để chi tiêu khi cập nhật). */
export interface DiscoveredPlatform {
  entry: PlatformEntry;
  /** unit beacon NFT mang hồ sơ này (policy‖platform_id). */
  nftUnit: string;
  utxo: QueryUtxo;
  /** TRUE nếu platform_id này xuất hiện ≥2 lần trong lô quét (van #2 — không tin mù). */
  duplicate: boolean;
  /** TRUE nếu datum tự khai beacon_policy KHÁC policy đang quét (hồ sơ tự dựng). */
  policyMismatch: boolean;
  /** TRUE nếu có cấp registryScriptHash VÀ utxo.scriptHash != registryScriptHash (van #3). */
  foreignScript?: boolean;
  /** VAN #4 — hồ sơ ở ĐÚNG registry hash nhưng ở BIẾN THỂ STAKE của nó (van #3 xanh, địa chỉ
   *  khác). Gương của R-ADDR/U-ADDR/M-ADDR on-chain.
   *
   *  Vì sao chỉ bộ quét này thấy được: nó tìm theo BEACON NFT, nên nó tìm ra hồ sơ ở mọi địa
   *  chỉ. Bên đọc bằng `utxosAt(<địa chỉ enterprise>)` thì KHÔNG — với họ hồ sơ đó không tồn
   *  tại. Cờ này là chỗ duy nhất trong SDK phát hiện được sự bất đồng ấy.
   *
   *  `undefined` = CHƯA ĐO (bên gọi không cấp `stakeCredential`), KHÔNG phải "sạch". Đọc
   *  `!p.stakedVariant` thành "an toàn" là sai — phải kiểm `p.stakedVariant === false`. */
  stakedVariant?: boolean;
}

/** Số lượng của (policy, name) trong value UTxO. unit = policy‖name (hex). */
function quantityOf(assets: Record<string, bigint>, policy: string, name: string): bigint {
  const unit = normHex(policy) + normHex(name);
  return assets[unit] ?? 0n;
}

/** Mọi token (name → qty) dưới một policy trong value UTxO. */
function tokensOfPolicy(assets: Record<string, bigint>, policy: string): Map<string, bigint> {
  const pol = normHex(policy);
  const out = new Map<string, bigint>();
  for (const [unit, amt] of Object.entries(assets)) {
    if (unit === "lovelace") continue;
    if (unit.slice(0, 56).toLowerCase() === pol) {
      out.set(unit.slice(56).toLowerCase(), amt);
    }
  }
  return out;
}

/**
 * Quét toàn bộ platform từ một lô UTxO theo policy beacon.
 * Lọc UTxO mang đúng 1 token của policy này (name = platform_id) + có inline datum → giải mã
 * PlatformEntry. Ô mang beacon mà không đọc được (không datum / datum sai lược đồ / cấu trúc lạ):
 * `strict` = ném lỗi; không strict = KHÔNG có trong kết quả — muốn thấy chúng thì gọi
 * `scanRegistry` (trả thêm `skipped`).
 *
 * KIỂM toàn vẹn: entry.platform_id PHẢI khớp NFT name (như R-NAME on-chain). Lệch → loại.
 *
 * Van #2 (duplicate): sau khi gom, đánh dấu MỌI hồ sơ trùng platform_id `duplicate=true`.
 * Van #3 (script lạ): cấp `opts.registryScriptHash` → hồ sơ mà utxo.scriptHash khác registry
 * thật bị đánh `foreignScript=true`.
 * Van #4 (biến thể stake): cấp THÊM `stakeCredential` mỗi UTxO → hồ sơ ở đúng registry hash mà
 * địa chỉ có phần stake bị đánh `stakedVariant=true`. Không cấp ⇒ khoá VẮNG MẶT (chưa đo).
 * Ngoài ra luôn đánh `policyMismatch` khi datum tự khai beacon_policy khác policy đang quét.
 */
export function discoverPlatforms(
  utxos: QueryUtxo[], beaconPolicy: string,
  opts: { strict?: boolean; registryScriptHash?: string } = {},
): DiscoveredPlatform[] {
  return scanRegistry(utxos, beaconPolicy, opts).platforms;
}

/** Một UTxO mang beacon NFT của policy đang quét nhưng KHÔNG thành hồ sơ được. */
export interface SkippedUtxo {
  utxo: QueryUtxo;
  /** mã lý do, cùng bộ mã với lỗi ở chế độ `strict` (QUERY-001…004, RDATUM-…). */
  code: string;
  message: string;
}

/** Kết quả quét đầy đủ: hồ sơ đọc được + ô mang beacon mà KHÔNG đọc được. */
export interface RegistryScan {
  platforms: DiscoveredPlatform[];
  /** Rỗng = mọi ô mang beacon đều đọc được. Khác rỗng = sổ có ô bên đọc không hiểu (datum sai
   *  lược đồ — vd arity khác sau một lần đổi lược đồ — hoặc cấu trúc lạ). Đừng coi danh sách
   *  `platforms` là trọn sổ khi mảng này khác rỗng. */
  skipped: SkippedUtxo[];
}

/**
 * Như `discoverPlatforms`, nhưng ô mang beacon mà không đọc được KHÔNG bị bỏ im lặng: nó đi vào
 * `skipped` kèm mã lý do. `discoverPlatforms` (non-strict) chỉ trả `platforms` — một hồ sơ giải mã
 * hỏng biến mất khỏi kết quả mà không ai biết; bên route phí nên gọi hàm này.
 */
export function scanRegistry(
  utxos: QueryUtxo[], beaconPolicy: string,
  opts: { strict?: boolean; registryScriptHash?: string } = {},
): RegistryScan {
  const strict = opts.strict ?? false;
  const skipped: SkippedUtxo[] = [];
  const skip = (utxo: QueryUtxo, code: string, message: string): void => {
    skipped.push({ utxo, code, message });
  };
  const regHash = opts.registryScriptHash !== undefined ? normHex(opts.registryScriptHash) : undefined;
  const pol = normHex(beaconPolicy);
  const out: DiscoveredPlatform[] = [];

  for (const u of utxos) {
    const tokens = tokensOfPolicy(u.assets, pol);
    if (tokens.size === 0) continue;                  // không mang beacon NFT → không phải hồ sơ.

    // Mỗi ô hồ sơ mang đúng 1 beacon NFT (R-MINT-1/R-OUT-1). Nếu >1 → cấu trúc lạ, bỏ/ném.
    if (tokens.size !== 1) {
      const msg = `QUERY-001: UTxO mang ${tokens.size} token beacon (kỳ vọng 1)`;
      if (strict) throw new Error(msg);
      skip(u, "QUERY-001", msg);
      continue;
    }
    const [nftName, qty] = [...tokens.entries()][0]!;
    if (qty !== 1n) {
      const msg = `QUERY-002: beacon NFT '${nftName}' qty ${qty} (kỳ vọng 1)`;
      if (strict) throw new Error(msg);
      skip(u, "QUERY-002", msg);
      continue;
    }
    if (!u.datum) {
      const msg = `QUERY-003: ô hồ sơ '${nftName}' thiếu inline datum`;
      if (strict) throw new Error(msg);
      skip(u, "QUERY-003", msg);
      continue;
    }

    let entry: PlatformEntry;
    try {
      entry = decodePlatformEntry(Data.from(u.datum));
    } catch (e) {
      if (strict) throw e;
      const msg = e instanceof Error ? e.message : String(e);
      const m = /^([A-Z]+-\d+)/.exec(msg);
      skip(u, m ? m[1]! : "DECODE", msg);
      continue;
    }

    // Gương R-NAME: entry.platform_id == NFT name. Lệch = hồ sơ giả → loại.
    if (normHex(entry.platform_id) !== nftName) {
      const msg = `QUERY-004: entry.platform_id (${entry.platform_id}) != NFT name (${nftName})`;
      if (strict) throw new Error(msg);
      skip(u, "QUERY-004", msg);
      continue;
    }

    // Gương R-POLICY: lời tự khai beacon_policy phải khớp policy thật đang quét.
    const policyMismatch = normHex(entry.beacon_policy) !== pol;
    if (policyMismatch && strict) {
      throw new Error(
        `QUERY-005: entry.beacon_policy (${normHex(entry.beacon_policy)}) != policy quét (${pol})`,
      );
    }

    const base = { entry, nftUnit: pol + nftName, utxo: u, duplicate: false, policyMismatch };
    if (regHash !== undefined) {
      const foreignScript = u.scriptHash === undefined || normHex(u.scriptHash) !== regHash;
      // Van #4: chỉ có nghĩa khi hồ sơ Ở ĐÚNG registry (van #3 xanh) — script lạ thì câu
      // "biến thể stake của registry" không phát biểu được. Và chỉ kết khi bên gọi ĐÃ CẤP
      // `stakeCredential`; không cấp = chưa đo, để `undefined` chứ không để `false`.
      //
      // `exactOptionalPropertyTypes` bật ⇒ "chưa đo" phải là KHÔNG CÓ KHOÁ, không phải khoá
      // mang `undefined`. Hợp với ngữ nghĩa: cờ vắng mặt = van này chưa chạy.
      // Chuỗi rỗng cũng là chưa đo: enterprise phải ghi rõ `null`, còn "" thường là giải mã hỏng.
      if (foreignScript || u.stakeCredential === undefined || u.stakeCredential === "") {
        out.push({ ...base, foreignScript });
      } else {
        const stakedVariant = u.stakeCredential !== null;
        out.push({ ...base, foreignScript, stakedVariant });
      }
    } else {
      out.push(base);
    }
  }

  // Van #2: đánh dấu MỌI hồ sơ có platform_id trùng (≥2 lần) trong lô — không tin mù.
  const counts = new Map<string, number>();
  for (const p of out) {
    const id = normHex(p.entry.platform_id);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  for (const p of out) {
    if ((counts.get(normHex(p.entry.platform_id)) ?? 0) > 1) p.duplicate = true;
  }

  return { platforms: out, skipped };
}

/**
 * VAN #2 — trả map platform_id (hex) → các hồ sơ TRÙNG (≥2). Rỗng = sạch.
 * Ai route phí PHẢI kiểm map này rỗng trước khi tin `findPlatform` (findPlatform trả cái ĐẦU
 * — không an toàn khi có trùng). Nguồn trùng: authority ký nhầm/bị lậm.
 */
export function findDuplicatePlatformIds(
  platforms: DiscoveredPlatform[],
): Map<string, DiscoveredPlatform[]> {
  const groups = new Map<string, DiscoveredPlatform[]>();
  for (const p of platforms) {
    const id = normHex(p.entry.platform_id);
    const g = groups.get(id) ?? [];
    g.push(p);
    groups.set(id, g);
  }
  const dups = new Map<string, DiscoveredPlatform[]>();
  for (const [id, g] of groups) {
    if (g.length > 1) dups.set(id, g);
  }
  return dups;
}

/**
 * VAN #1 — ĐỐI SOÁT hồ sơ với UTxO kho THẬT. Quét sổ chỉ đọc datum → KHÔNG đủ tin: hồ sơ có
 * thể khai custody_hash/seed_policy/instance_id BẤT KỲ. Hàm này kiểm hồ sơ trỏ đúng kho thật:
 *   1. quantity_of(custodyUtxo.value, entry.seed_policy, entry.instance_id) == 1  (NFT authenticity)
 *   2. script hash địa chỉ kho == entry.custody_hash                              (đúng địa chỉ)
 * Trả {ok, reason}. CHƯA đối soát → KHÔNG route phí tới kho đó.
 */
export function verifyEntryAgainstCustody(
  entry: PlatformEntry, custodyUtxo: QueryUtxo,
): { ok: boolean; reason?: string } {
  // Hạng KHÔNG KHO: ba trường custody rỗng HẾT ⇒ không có kho để đối soát, và cũng không có
  // chỗ nào để route phí tới. Nói thẳng lý do, đừng để người đọc tưởng "kho sai NFT".
  if (shapeNonCustodial(entry)) {
    return {
      ok: false,
      reason: "hồ sơ KHÔNG KHO (instance_id/custody_hash/seed_policy rỗng, accepted_assets rỗng, "
        + "cut_bps=0) — dịch vụ này KHÔNG thu asset qua hệ, không có kho để route phí tới",
    };
  }
  const qty = quantityOf(custodyUtxo.assets, entry.seed_policy, entry.instance_id);
  if (qty !== 1n) {
    return {
      ok: false,
      reason: `UTxO kho mang ${qty} NFT authenticity (seed_policy=${normHex(entry.seed_policy)}, `
        + `instance_id=${normHex(entry.instance_id)}) — kỳ vọng đúng 1 (R-BIND #1)`,
    };
  }
  if (custodyUtxo.scriptHash === undefined) {
    return {
      ok: false,
      reason: "custodyUtxo.scriptHash trống — không đối soát được với entry.custody_hash (R-BIND #2)",
    };
  }
  if (normHex(custodyUtxo.scriptHash) !== normHex(entry.custody_hash)) {
    return {
      ok: false,
      reason: `script hash địa chỉ kho (${normHex(custodyUtxo.scriptHash)}) != `
        + `entry.custody_hash (${normHex(entry.custody_hash)}) — hồ sơ trỏ kho SAI (R-BIND #2)`,
    };
  }
  return { ok: true };
}

/**
 * Phần datum kho mà phép so đọc. Bộ giải mã trả thừa trường thì không sao. `next_shard_index` vắng
 * hoặc `null` = kho đời `single-utxo`; bộ giải mã đọc được đời `asset-shards` phải trả số.
 */
export type ComparableCustodyDatum =
  Pick<CustodyDatum, "lamp_policy" | "instance_id" | "accepted_assets" | "cut_bps">
  & Partial<Pick<CustodyDatum, "next_shard_index">>;

/** Các UTxO shard bên gọi đọc được, để phép so biết kho đời `asset-shards` nhận tài sản nào. */
export interface ShardSource {
  /** Script hash của `custody_shard`, cũng là policy của NFT shard. Lấy từ bản triển khai của
   *  Treasury, KHÔNG lấy từ hồ sơ hay datum. */
  scriptHash: string;
  /** MỌI UTxO có payment credential `Script(custody_shard)`. Shard giữ phần stake của kho, nên kho có
   *  stake thì shard ở địa chỉ base (`shardAddress` của SDK Treasury), không ở địa chỉ enterprise. Kho
   *  nào cũng dùng chung script này và ai cũng gửi được UTxO tới đó: cứ đưa nguyên lô, hàm tự lọc theo NFT. */
  utxos: QueryUtxo[];
  /** Bộ giải mã datum shard, TIÊM từ SDK Treasury (`shardDatumFromCbor`). */
  decodeShardDatum: (cborHex: string) => ShardDatum;
  /** Index của các shard đã đóng (NFT đã đốt, tra từ lịch sử chuỗi). Không khai thì index khuyết
   *  báo là chưa đo, vì hàm không phân biệt được "đã đóng" với "bên gọi đọc sót". */
  closedIndexes?: bigint[];
}

/** Một shard đã qua phép kiểm NFT và datum: nơi nạp `asset` vào kho này. */
export interface CustodyShard {
  index: bigint;
  asset: AssetKey;
  utxo: QueryUtxo;
}

export interface CustodyComparison {
  /** TRUE = kho đúng là kho của hồ sơ VÀ hồ sơ khớp kho ở `cut_bps`, `accepted_assets`. */
  ok: boolean;
  /** Mọi chỗ lệch hoặc không đo được, không dừng ở chỗ đầu. */
  reasons: string[];
  /** Giá trị ràng buộc, đọc từ UTxO kho (PK7). Vắng mặt khi chưa đọc được datum của đúng kho, hoặc
   *  `lamp_policy` chưa đo được hay sai. Kho đời `asset-shards`: `accepted_assets` ở đây chỉ có ADA,
   *  tài sản khác đọc ở `shards`. */
  custody?: ComparableCustodyDatum;
  /** Các shard của kho, sắp theo index. Có mặt cùng `custody` và chỉ ở đời `asset-shards`. */
  shards?: CustodyShard[];
}

function assetLabel(a: AssetKey): string {
  const policy = normHex(a.policy);
  const name = normHex(a.name);
  // Policy rỗng mà tên khác rỗng không phải ADA: giữ nguyên cặp để nó lộ ra là lệch.
  return policy === "" && name === "" ? "ADA" : `${policy}.${name}`;
}

/** Tên NFT shard = `seed_policy` (28 byte) ‖ index (4 byte, big-endian). */
const SHARD_NAME_HEX_LENGTH = 64;
/** Số index khuyết in ra trong một lý do; phần còn lại chỉ đếm. */
const MISSING_SHARDS_SHOWN = 5;

/**
 * Lọc shard của đúng kho này trong lô UTxO, kèm mọi chỗ không khớp.
 *
 * Bằng chứng là NFT, không phải địa chỉ hay datum: `custody_shard` chỉ đúc tên mang `seed_policy` của
 * một kho trong giao dịch tiêu chính kho đó, còn UTxO và datum ở địa chỉ shard thì ai cũng gửi được.
 * UTxO không mang NFT tiền tố `seed_policy` này là shard của kho khác hoặc rác: bỏ qua, không báo
 * lỗi, nếu không ai cũng làm hỏng được phép so của mọi kho bằng một UTxO rác.
 */
function shardsOfVault(
  entry: PlatformEntry, nextIndex: bigint, source: ShardSource | undefined,
): { shards: CustodyShard[]; reasons: string[] } {
  if (nextIndex < 0n) return { shards: [], reasons: [`next_shard_index của kho âm (${nextIndex})`] };
  if (nextIndex === 0n) return { shards: [], reasons: [] };
  const shardHash = normHex(source?.scriptHash ?? "");
  if (source === undefined || !isScriptHash28(shardHash)) {
    return {
      shards: [],
      reasons: [
        `kho đã mở ${nextIndex} shard nhưng ${source === undefined ? "chưa cấp shards" : "shards.scriptHash không phải 28 byte hex"}`
        + ", chưa đo được kho nhận tài sản nào ngoài ADA và LAMP",
      ],
    };
  }

  const reasons: string[] = [];
  const found = new Map<bigint, CustodyShard>();
  const seedPolicy = normHex(entry.seed_policy);
  for (const utxo of source.utxos) {
    const names = [...tokensOfPolicy(utxo.assets, shardHash)].filter(([name]) => name.startsWith(seedPolicy));
    if (names.length === 0) continue;
    const at = utxo.txHash === undefined ? names[0]![0] : `${utxo.txHash}#${utxo.outputIndex ?? "?"}`;
    const reject = (why: string): void => { reasons.push(`shard ${at}: ${why}`); };
    const [name, quantity] = names[0]!;
    if (names.length !== 1 || quantity !== 1n || name.length !== SHARD_NAME_HEX_LENGTH) {
      reject("NFT shard của kho phải đúng một, số lượng 1, tên 32 byte");
      continue;
    }
    if (utxo.scriptHash === undefined || normHex(utxo.scriptHash) !== shardHash) {
      reject(`mang NFT shard nhưng nằm ở script ${utxo.scriptHash ?? "(chưa cấp scriptHash)"}`);
      continue;
    }
    if (!utxo.datum) { reject("datum trống"); continue; }
    let datum: ShardDatum;
    try {
      datum = source.decodeShardDatum(utxo.datum);
      if (typeof datum?.seed_policy !== "string" || typeof datum.instance_id !== "string"
        || typeof datum.shard_index !== "bigint"
        || typeof datum.asset?.policy !== "string" || typeof datum.asset.name !== "string") {
        throw new Error("bộ giải mã trả datum thiếu trường hoặc sai kiểu");
      }
    } catch (e) {
      reject(`không giải mã được datum: ${e instanceof Error ? e.message : String(e)}`);
      continue;
    }
    const index = BigInt(`0x${name.slice(seedPolicy.length)}`);
    if (normHex(datum.seed_policy) !== seedPolicy || normHex(datum.instance_id) !== normHex(entry.instance_id)
      || datum.shard_index !== index) {
      reject(
        `datum khai (${normHex(datum.seed_policy)}, ${normHex(datum.instance_id)}, ${datum.shard_index}), `
        + `NFT là shard ${index} của kho này`,
      );
      continue;
    }
    if (index >= nextIndex) {
      reject(`index ${index} chưa được kho mở (next_shard_index = ${nextIndex}); đọc lại UTxO kho và shard cùng lúc`);
      continue;
    }
    if (found.has(index)) { reject(`trùng index ${index}`); continue; }
    found.set(index, {
      index, asset: { policy: normHex(datum.asset.policy), name: normHex(datum.asset.name) }, utxo,
    });
  }

  const closed = new Set(source.closedIndexes ?? []);
  for (const index of closed) {
    if (found.has(index)) reasons.push(`shard ${index}: khai đã đóng nhưng NFT vẫn còn trong lô`);
    else if (index < 0n || index >= nextIndex) reasons.push(`shard ${index}: khai đã đóng nhưng kho chưa mở`);
  }
  const accountedFor = (index: bigint): boolean => found.has(index) || closed.has(index);
  const accountedCount = [...new Set([...found.keys(), ...closed])].filter((i) => i >= 0n && i < nextIndex).length;
  const missingCount = nextIndex - BigInt(accountedCount);
  if (missingCount > 0n) {
    // Dừng ở số in ra: `next_shard_index` là số bên ngoài khai, không lặp hết theo nó.
    const shown: bigint[] = [];
    for (let i = 0n; i < nextIndex && shown.length < MISSING_SHARDS_SHOWN; i++) {
      if (!accountedFor(i)) shown.push(i);
    }
    reasons.push(
      `thiếu ${missingCount} shard (index ${shown.join(", ")}${missingCount > BigInt(shown.length) ? ", …" : ""}): `
      + "chưa đọc được hoặc đã đóng, chưa đo được; shard đã đóng thì khai ở closedIndexes",
    );
  }
  return { shards: [...found.values()].sort((a, b) => (a.index < b.index ? -1 : 1)), reasons };
}

/**
 * So `(cut_bps, accepted_assets)` niêm yết trong hồ sơ với datum của kho THẬT (PK7). Kho là chuẩn:
 * lệch thì dùng giá trị ở `custody`, và platform nên cập nhật hồ sơ.
 *
 * `decodeCustodyDatum` do bên gọi TIÊM (SDK Treasury có `custodyDatumFromCbor(cbor, generation)`;
 * tham số đời phải khớp script của kho, sai đời thì nó ném): Registry không nhập SDK Treasury. Hàm tự
 * lấy datum từ chính `custodyUtxo` đã qua `verifyEntryAgainstCustody`, thay vì nhận datum đã giải mã,
 * để datum không thể là của một UTxO khác.
 *
 * Hai đời kho. `single-utxo`: tập tài sản là `accepted_assets` của kho. `asset-shards`
 * (`next_shard_index` khác `null`): tập tài sản là của két gốc CỘNG tài sản của từng shard. Kho đã mở
 * shard mà thiếu `opts.shards`, hoặc còn index chưa thấy, thì báo "chưa đo", không cho qua. Tài sản
 * của UTxO không mang NFT shard của kho này không được tính, dù datum của nó tự khai đúng kho.
 *
 * `accepted_assets` so theo TẬP: kho chỉ nối đuôi nên thứ tự được phép khác. Hồ sơ kê trùng một tài
 * sản thì báo; kho nhận trùng (hai shard cùng tài sản) thì không, kho được phép. Kho nhận LAMP qua
 * `lamp_policy` dù không kê, nên hồ sơ kê LAMP còn kho không kê thì KHÔNG lệch; muốn nhận ra đúng
 * token đó phải cấp `lampAssetName` (từ `lampNameFor(network)`, KHÔNG lấy từ chính hồ sơ), thiếu hoặc
 * rỗng thì báo "chưa đo được" chứ không đoán.
 *
 * Chiều ngược lại không báo: kho luôn nhận LAMP qua `lamp_policy`, nên hồ sơ không kê LAMP thì hàm
 * im, dù kho có kê LAMP trong `accepted_assets` hay không (có kê thì cần `lampAssetName` để đo).
 *
 * `lampPolicy` là policy LAMP của mạng, lấy từ cấu hình mạng chứ KHÔNG lấy từ hồ sơ hay datum kho: ai
 * cũng gieo được kho khai `lamp_policy` của token giả, rồi kê đúng token đó trong hồ sơ. Thiếu, sai
 * dạng, hoặc lệch thì báo và không trả `custody`; các tài sản khác vẫn được so, riêng dòng LAMP thì
 * không, vì chưa biết token nào là LAMP.
 * Phép so này đọc lời khai trong datum: nó lọc kho khai sai `lamp_policy`, KHÔNG chứng minh script ở
 * `custody_hash` là script kho chuẩn của Treasury.
 *
 * Hàm tin `custodyUtxo` và `shards.utxos` do bên gọi đưa: ai cũng dựng được một kho mang NFT đúng tên,
 * nên phải đọc UTxO từ chuỗi và nối hồ sơ về đúng sổ (`safeToRouteFees`) trước khi dùng `custody`.
 *
 * KHÔNG so `governance_ref`: hai trường trùng tên nhưng khác nghĩa (CONTRACT §2).
 */
export function compareEntryWithCustodyDatum(
  entry: PlatformEntry,
  custodyUtxo: QueryUtxo,
  decodeCustodyDatum: (cborHex: string) => ComparableCustodyDatum,
  opts: { lampPolicy?: string; lampAssetName?: string; shards?: ShardSource } = {},
): CustodyComparison {
  const bind = verifyEntryAgainstCustody(entry, custodyUtxo);
  if (!bind.ok) return { ok: false, reasons: [`không phải kho của hồ sơ: ${bind.reason}`] };
  if (!custodyUtxo.datum) {
    return { ok: false, reasons: ["custodyUtxo.datum trống — không có gì để so"] };
  }

  let custody: ComparableCustodyDatum;
  try {
    custody = decodeCustodyDatum(custodyUtxo.datum);
    if (typeof custody?.lamp_policy !== "string" || typeof custody.instance_id !== "string"
      || typeof custody.cut_bps !== "bigint" || !Array.isArray(custody.accepted_assets)
      || custody.accepted_assets.some((a) => typeof a?.policy !== "string" || typeof a.name !== "string")
      || (custody.next_shard_index != null && typeof custody.next_shard_index !== "bigint")) {
      throw new Error("bộ giải mã trả datum thiếu trường hoặc sai kiểu");
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, reasons: [`không giải mã được datum kho: ${msg}`] };
  }

  const reasons: string[] = [];
  if (normHex(custody.instance_id) !== normHex(entry.instance_id)) {
    // Kho thật ép instance_id == tên NFT, nên lệch ở đây nghĩa là datum không đáng tin.
    return {
      ok: false,
      reasons: [
        `datum kho khai instance_id ${normHex(custody.instance_id)}, hồ sơ trỏ `
        + `${normHex(entry.instance_id)}`,
      ],
    };
  }
  if (custody.cut_bps !== entry.cut_bps) {
    reasons.push(`cut_bps: hồ sơ ${entry.cut_bps}, kho ${custody.cut_bps} (kho là chuẩn)`);
  }

  const lampPolicy = normHex(custody.lamp_policy);
  const networkLampPolicy = normHex(opts.lampPolicy ?? "");
  let lampTrusted = false;
  if (networkLampPolicy === "") {
    reasons.push("lamp_policy: chưa cấp lampPolicy của mạng, chưa đo được kho có nhận đúng LAMP không");
  } else if (!isScriptHash28(networkLampPolicy)) {
    reasons.push(
      `lamp_policy: lampPolicy cấp vào (${networkLampPolicy}) không phải 28 byte hex, chưa đo được kho có `
      + "nhận đúng LAMP không",
    );
  } else if (lampPolicy !== networkLampPolicy) {
    reasons.push(`lamp_policy: kho khai ${lampPolicy || "(rỗng)"}, LAMP của mạng là ${networkLampPolicy}`);
  } else {
    lampTrusted = true;
  }

  const sharded = custody.next_shard_index != null;
  const { shards, reasons: shardReasons } = shardsOfVault(entry, custody.next_shard_index ?? 0n, opts.shards);
  reasons.push(...shardReasons);
  const vaultAssets = [...custody.accepted_assets, ...shards.map((s) => s.asset)];

  const listed = new Set(entry.accepted_assets.map(assetLabel));
  const accepted = new Set(vaultAssets.map(assetLabel));
  if (listed.size !== entry.accepted_assets.length) {
    const labels = entry.accepted_assets.map(assetLabel);
    const repeated = new Set(labels.filter((l, i) => labels.indexOf(l) !== i));
    for (const label of repeated) reasons.push(`${label}: hồ sơ kê trùng`);
  }
  // Tên rỗng là bên gọi chưa đọc được tên token, không phải token LAMP mang tên rỗng.
  const lampAssetName = normHex(opts.lampAssetName ?? "");
  const compareSide = (assets: Set<string>, other: Set<string>, mismatch: string): void => {
    for (const label of assets) {
      if (other.has(label)) continue;
      const [policy, name] = label === "ADA" ? ["", ""] : label.split(".") as [string, string];
      if (policy !== "" && (policy === lampPolicy || policy === networkLampPolicy)) {
        // Chưa biết token nào là LAMP thì lý do lamp_policy ở trên đã nói đủ.
        if (!lampTrusted) continue;
        if (lampAssetName === "") {
          reasons.push(`${label}: cùng policy LAMP của kho nhưng chưa cấp lampAssetName, chưa đo được`);
          continue;
        }
        if (name === lampAssetName) continue;
      }
      // Tài sản có thể nằm ở shard chưa đọc được: lý do về shard ở trên đã nói đủ. ADA luôn ở két gốc.
      if (assets === listed && label !== "ADA" && shardReasons.length > 0) continue;
      reasons.push(`${label}: ${mismatch}`);
    }
  };
  compareSide(listed, accepted, "hồ sơ kê, kho KHÔNG nhận");
  compareSide(accepted, listed, "kho nhận, hồ sơ không kê");
  return {
    ok: reasons.length === 0, reasons,
    ...(lampTrusted ? { custody, ...(sharded ? { shards } : {}) } : {}),
  };
}

/**
 * Gộp bốn van thành một lượt kiểm cho MỘT platform trước khi route phí.
 * Trả {ok:false, reasons:[...]} nếu bất kỳ van nào chưa qua, KỂ CẢ van chưa đo: quét mà không cấp
 * `registryScriptHash` thì van #3 và #4 chưa chạy, không cấp `stakeCredential` (địa chỉ enterprise
 * phải ghi rõ `null`) thì van #4 chưa chạy. Đây là tiện ích — nó KHÔNG thay
 * bên tích hợp quyết định; nó chỉ khiến việc bỏ qua van thành cố ý chứ không phải vì quên.
 *
 * Hàm không đọc datum kho nên không xét `lamp_policy`, `cut_bps`, `accepted_assets`; gọi thêm
 * `compareEntryWithCustodyDatum` cho phần đó.
 */
export function safeToRouteFees(
  p: DiscoveredPlatform, custodyUtxo: QueryUtxo,
  opts: { requireActive?: boolean } = {},
): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (p.duplicate) reasons.push("platform_id TRÙNG trong lô quét (van #2) — phải chọn bằng đối soát kho hoặc từ chối");
  if (p.foreignScript === true) reasons.push("beacon NFT nằm ngoài registry validator thật (van #3)");
  if (p.foreignScript === undefined) {
    reasons.push("CHƯA ĐO van #3 và #4 — quét lại với `registryScriptHash`");
  }
  if (p.foreignScript === false && p.stakedVariant === undefined) {
    reasons.push(
      "CHƯA ĐO van #4 — cấp `stakeCredential` cho mỗi UTxO (địa chỉ enterprise thì ghi `null`)",
    );
  }
  if (p.stakedVariant === true) {
    reasons.push(
      "hồ sơ ở BIẾN THỂ STAKE của registry (van #4) — đúng payment credential, khác địa chỉ; " +
      "bên đọc bằng utxosAt(<địa chỉ enterprise>) KHÔNG thấy hồ sơ này",
    );
  }
  if (p.policyMismatch) reasons.push("datum tự khai beacon_policy khác policy đang quét");
  if ((opts.requireActive ?? true) && p.entry.status !== "Active") {
    reasons.push(`status = ${p.entry.status} (không phải Active)`);
  }
  const bind = verifyEntryAgainstCustody(p.entry, custodyUtxo);
  if (!bind.ok) reasons.push(`đối soát kho thất bại (van #1): ${bind.reason}`);
  return { ok: reasons.length === 0, reasons };
}

/** Lọc platform theo status (vd chỉ Active để route phí). */
export function filterByStatus(
  platforms: DiscoveredPlatform[], status: PlatformStatus,
): DiscoveredPlatform[] {
  return platforms.filter((p) => p.entry.status === status);
}

/** Tìm 1 platform theo platform_id (hex). undefined nếu không có. */
export function findPlatform(
  platforms: DiscoveredPlatform[], platformId: string,
): DiscoveredPlatform | undefined {
  const id = normHex(platformId);
  return platforms.find((p) => normHex(p.entry.platform_id) === id);
}

/** Tiện ích: beacon NFT của 1 platform có mặt trong UTxO không. */
export function platformNftPresent(
  u: QueryUtxo, beaconPolicy: string, platformId: string,
): boolean {
  return quantityOf(u.assets, beaconPolicy, platformId) === 1n;
}
