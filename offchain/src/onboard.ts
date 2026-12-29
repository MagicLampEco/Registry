// Registry onboard — điều phối cấp cao: đưa một platform vào sổ.
//
// onboardPlatform(params) trả PLAN 2 BƯỚC (đúng thứ tự + phụ thuộc):
//   BƯỚC 1 (SEED): dựng kho (Treasury custody instance) → mint NFT authenticity
//     (seed_policy, instance_id) + output kho mang datum genesis. seed_policy suy từ bước này.
//   BƯỚC 2 (ĐĂNG KÝ): planRegister → mint beacon NFT (name=platform_id) + ô hồ sơ ở địa chỉ
//     registry mang datum PlatformEntry well-formed.
//
// ĐẢO CHIỀU PHỤ THUỘC (hướng B — chốt, đừng bàn lại):
//   Registry KHÔNG nhập SDK Treasury. Hàm dựng kho đi vào bằng THAM SỐ `planSeed` (tiêm phụ
//   thuộc). Bên gọi nào có Treasury SDK thì truyền `planSeed` của Treasury vào; bên gọi nào
//   chỉ cần đăng ký (kho đã dựng sẵn) thì dùng thẳng `planRegister`. Lý do: Registry là sổ chỉ
//   đường, nó không được phụ thuộc lịch phát hành SDK của LAMP. Nhờ vậy repo này typecheck +
//   chạy test xanh mà không cần repo LAMP có mặt trên đĩa.
//
// PHỤ THUỘC THỨ TỰ: bước 2 cần seed_policy (kết quả bước 1) + instance_id phải khớp giữa datum
//   kho và hồ sơ ⇒ BƯỚC 1 PHẢI SUBMIT trước BƯỚC 2 (R-BIND: bước 2 readFrom UTxO kho của bước
//   1). Bên gọi điền `custodyOutRef` (txHash#index) sau khi submit bước 1.

import { LAMP_NAME, normHex, TLAMP_NAME } from "./encoding.js";
import type { AssetKey, PlatformConfig, RegistryScripts } from "./types.js";
import {
  TREASURY_MAX_ACCEPTED_ASSETS, TREASURY_MAX_LEDGER_LINES, TREASURY_RESERVED_BUCKET_IDS,
} from "./treasuryShapes.js";
import type {
  CustodyGeneration, CustodyGenesisDatum, LedgerEntry, PlanSeedFn, SeedPlanLike,
} from "./treasuryShapes.js";
import {
  isScriptHash28, planRegister, repeatedAsset, type CustodyRef, type TimeBucketWindow, type RegisterPlan,
  type GovernanceProof,
} from "./registrationBuilder.js";

export interface OnboardParams {
  config: PlatformConfig;

  /**
   * Hàm dựng kho, TIÊM từ bên gọi (thường là `planSeed` của Treasury SDK). Đây là phụ thuộc
   * DUY NHẤT lúc chạy thật giữa Registry và Treasury — và nó đi vào bằng tham số.
   */
  planSeed: PlanSeedFn;

  /**
   * BỘ BA script của lần triển khai registry đang đăng ký vào (xem `RegistryScripts`).
   * Thay cho hai tham số rời `beaconPolicy` + `registryHash?` của bản trước — `registryHash`
   * từng tuỳ chọn, nên đường onboard BỎ QUA R-GOVSELF trong khi đường `planRegister` thẳng
   * thì kiểm: hai lối vào cùng một builder mà ép khác nhau.
   */
  scripts: RegistryScripts;
  /** script hash kho của platform. Vào entry.custody_hash + địa chỉ output bước seed. */
  custodyHash: string;
  /**
   * Đời script kho đứng sau `custodyHash`. Hai đời có số trường datum khác nhau và gieo khác nhau
   * (xem `CustodyGeneration`); khai nhầm là script kho không đọc được datum, nên không có mặc định.
   */
  custodyGeneration: CustodyGeneration;
  /**
   * Policy id của NFT con trỏ quản trị của KHO — vào `CustodyDatum.governance_ref`.
   *
   * KHÔNG phải `config.governanceRef` (script hash cổng đồng thuận, vào
   * `PlatformEntry.governance_ref`). Hai trường trùng tên nhưng khác nghĩa: `custody.ak` đòi
   * `datum.governance_ref == pointer_policy` ở mọi nhánh chi và giữ trường đó bất biến, nên ghi
   * nhầm cổng đồng thuận vào kho là dựng một kho không bao giờ chi được.
   */
  custodyPointerPolicy: string;
  /**
   * Policy LAMP của mạng đang dùng — vào trường 0 của datum kho (`CustodyDatum.lamp_policy`).
   * Kho nhận LAMP theo trường này dù `accepted_assets` không kê. Bất biến sau khi kho lên chuỗi,
   * nên không có giá trị mặc định.
   */
  lampPolicy: string;
  /**
   * Tên token LAMP của mạng đang dùng, lấy bằng `lampNameFor(network)`. Không vào datum; dùng để
   * chặn hồ sơ kê tên của mạng khác. Đừng lấy lại từ `config`, làm vậy là so một giá trị với chính nó.
   */
  lampName: string;
  /** seed_policy = policy id của script `custody` đã apply đủ tham số (trùng `custodyHash`). */
  seedPolicy: string;
  /** ô thời gian đăng ký (vào trường `created_epoch` của HỒ SƠ, không vào datum kho) ≥ 0. */
  createdEpoch: bigint;
  /**
   * Cửa sổ ô thời gian của tx đăng ký (R-EPOCH) — BẮT BUỘC, chuyển thẳng xuống `planRegister`.
   *
   * ⚠ Ràng buộc on-chain vô điều kiện. Trường này từng để trống được, và khi trống thì việc
   * chuyển tiếp cũng bị bỏ qua ⇒ đường onboard dựng ra hồ sơ có `created_epoch` chưa ai đối
   * chiếu với `validity_range` của chính tx, mà trường đó BẤT BIẾN.
   */
  timeBucketWindow: TimeBucketWindow;

  /**
   * R-GOVLIVE — bằng chứng cổng quản trị của platform CHẠY THẬT trong tx BƯỚC 2 (đăng ký).
   * BẮT BUỘC: ràng buộc on-chain vô điều kiện, thiếu là tx đăng ký bị từ chối 100%.
   */
  governanceProof: GovernanceProof;

  /** Sổ kế toán genesis (thường rỗng — kho bắt đầu trống, chỉ có ADA giữ min-UTxO). */
  genesisLedger?: LedgerEntry[];

  /** Tham chiếu UTxO kho của bước SEED (chỉ biết SAU khi submit bước 1). */
  custodyOutRef?: { txHash: string; outputIndex: number };
}

export interface OnboardPlan {
  /** BƯỚC 1 — dựng kho. PHẢI confirm trước bước 2. */
  seed: SeedPlanLike;
  /** BƯỚC 2 — đăng ký hồ sơ vào sổ. Phụ thuộc seed.seedPolicy. */
  register: RegisterPlan;
  /**
   * Tài sản hồ sơ niêm yết mà kho CHƯA nhận sau bước 1: đời `asset-shards` phải mở shard
   * (`OpenShard`, SDK Treasury) cho từng cái. Rỗng ở đời `single-utxo`.
   */
  shardsToOpen: AssetKey[];
  /** Tóm tắt 2 bước + phụ thuộc, cho người đọc. */
  summary: string;
}

/** Phần của `OnboardParams` quyết định datum genesis của kho. */
export type CustodyGenesisParams =
  Pick<OnboardParams, "config" | "custodyGeneration" | "custodyPointerPolicy" | "lampPolicy" | "lampName" | "genesisLedger">;

/**
 * Bốn dạng tên "LAMP"/"tLAMP", chữ trần hoặc mang nhãn CIP-68 FT (333). Dùng để nhận ra token giả
 * danh; dạng khác (nhãn NFT, chữ thường) không bị bắt. Chặn cả token của bên khác trùng tên LAMP, có chủ ý: người đọc sổ không phân biệt được hai bên.
 */
const LOOKS_LIKE_LAMP = /^(0014df10)?(74)?4c414d50$/;

/** Tên token trên Cardano: tối đa 32 byte, hex trần chữ thường. */
const ASSET_NAME_HEX = /^([0-9a-f]{2}){0,32}$/;

/**
 * Datum genesis của kho, đúng bản mà `onboardPlatform` đưa vào `planSeed`.
 *
 * Script kho nhận băm datum này làm tham số, nên phải có datum TRƯỚC khi apply script. Gọi hàm này
 * rồi băm theo `genesis_view` của Treasury (`custody_genesis.ak`: che `lamp_policy` và `stake`
 * trước khi băm, KHÔNG băm datum thô), sau đó gọi `onboardPlatform` với cùng tham số; tự gõ lại
 * datum mà lệch thứ tự khoang là giao dịch gieo bị từ chối. Sổ trả ra đã bỏ dòng 0 và sắp theo khoang,
 * đúng bản `planSeed` ghi lên chuỗi. Datum không phụ thuộc thời điểm đăng ký.
 *
 * `epoch` = 0, như Treasury tự gieo kho của mình (`genesisCustodyDatum`). KHÔNG ghi `created_epoch`
 * vào đây: kho đếm cửa sổ từ gốc riêng của từng mạng, còn Registry đếm từ mốc Unix, số lớn hơn
 * hàng nghìn. Kho đòi cửa sổ hiện tại >= `datum.epoch` ở mọi nhánh chi, nên ghi nhầm thang là kho
 * đứng yên hàng chục năm.
 */
export function custodyGenesisDatumFor(params: CustodyGenesisParams): CustodyGenesisDatum {
  const { config, custodyGeneration } = params;
  if (custodyGeneration !== "single-utxo" && custodyGeneration !== "asset-shards") {
    throw new Error(
      `ONBOARD-GENERATION: custodyGeneration (${String(custodyGeneration) || "(rỗng)"}) phải là `
      + "single-utxo hoặc asset-shards",
    );
  }
  const sharded = custodyGeneration === "asset-shards";
  // instance_id là tên NFT của kho; kho ép khác rỗng.
  const instanceId = normHex(config.instanceId);
  if (instanceId === "" || !ASSET_NAME_HEX.test(instanceId)) {
    throw new Error(
      `ONBOARD-INSTANCE: config.instanceId (${instanceId || "(rỗng)"}) phải là hex của 1 đến 32 byte`,
    );
  }
  if (config.cutBps < 0n || config.cutBps > 10_000n) {
    throw new Error(`ONBOARD-CUT: config.cutBps (${config.cutBps}) phải nằm trong 0 đến 10000`);
  }
  const pointerPolicy = normHex(params.custodyPointerPolicy);
  if (!isScriptHash28(pointerPolicy)) {
    throw new Error(
      `ONBOARD-POINTER: custodyPointerPolicy (${pointerPolicy || "(rỗng)"}) không phải policy id `
      + "28 byte hex",
    );
  }
  if (pointerPolicy === normHex(config.governanceRef)) {
    throw new Error(
      `ONBOARD-POINTER: custodyPointerPolicy == config.governanceRef (${pointerPolicy}). Một bên là `
      + "policy NFT con trỏ quản trị của kho, một bên là script hash cổng đồng thuận của hồ sơ; "
      + "dùng chung một giá trị là khai nhầm một trong hai",
    );
  }

  const lampPolicy = normHex(params.lampPolicy);
  if (!isScriptHash28(lampPolicy)) {
    throw new Error(
      `ONBOARD-LAMP: lampPolicy (${lampPolicy || "(rỗng)"}) không phải policy id 28 byte hex`,
    );
  }
  const lampName = normHex(params.lampName ?? "");
  if (lampName !== LAMP_NAME && lampName !== TLAMP_NAME) {
    throw new Error(
      `ONBOARD-LAMP: lampName (${lampName || "(rỗng)"}) phải là ${LAMP_NAME} (Mainnet) hoặc `
      + `${TLAMP_NAME} (testnet)`,
    );
  }
  // Policy LAMP khai ở hai nguồn: tham số này và dòng LAMP trong accepted_assets. Lệch nhau thì
  // kho nhận một token còn hồ sơ niêm yết token khác, và lamp_policy không sửa được về sau.
  const otherLamp = config.acceptedAssets.find(
    (a) => LOOKS_LIKE_LAMP.test(normHex(a.name)) && normHex(a.policy) !== lampPolicy,
  );
  if (otherLamp !== undefined) {
    throw new Error(
      `ONBOARD-LAMP: config.acceptedAssets kê LAMP dưới policy ${normHex(otherLamp.policy)}, khác `
      + `lampPolicy (${lampPolicy})`,
    );
  }
  // Chiều kia: đúng policy mà sai tên là kê một token không tồn tại.
  const misnamedLamp = config.acceptedAssets.find(
    (a) => normHex(a.policy) === lampPolicy && normHex(a.name) !== lampName,
  );
  if (misnamedLamp !== undefined) {
    throw new Error(
      `ONBOARD-LAMP: config.acceptedAssets kê tên ${normHex(misnamedLamp.name) || "(rỗng)"} dưới `
      + `lampPolicy; tên đúng của mạng này là ${lampName}`,
    );
  }

  // Script kho chỉ nhận sổ genesis toàn ADA, và danh sách tài sản khác rỗng.
  if (config.acceptedAssets.length === 0) {
    throw new Error("ONBOARD-ASSETS: config.acceptedAssets rỗng, kho không nhận được tài sản nào");
  }
  if (!sharded && config.acceptedAssets.length > TREASURY_MAX_ACCEPTED_ASSETS) {
    throw new Error(
      `ONBOARD-ASSETS: config.acceptedAssets có ${config.acceptedAssets.length} tài sản, kho chỉ nhận `
      + `tối đa ${TREASURY_MAX_ACCEPTED_ASSETS} lúc gieo`,
    );
  }
  const acceptedAssets = config.acceptedAssets.map(
    (a) => ({ policy: normHex(a.policy), name: normHex(a.name) }),
  );
  const malformed = acceptedAssets.find(
    (a) => a.policy === "" ? a.name !== "" : !isScriptHash28(a.policy) || !ASSET_NAME_HEX.test(a.name),
  );
  if (malformed !== undefined) {
    throw new Error(
      `ONBOARD-ASSETS: config.acceptedAssets có tài sản sai dạng (${malformed.policy}|${malformed.name})`,
    );
  }
  // Kho không ép điều này lúc gieo; dòng trùng ăn vào trần số tài sản và không có ích gì.
  const duplicate = repeatedAsset(acceptedAssets);
  if (duplicate !== undefined) {
    throw new Error(`ONBOARD-ASSETS: config.acceptedAssets kê trùng tài sản ${duplicate}`);
  }
  if (sharded && !acceptedAssets.some((a) => a.policy === "")) {
    throw new Error(
      "ONBOARD-ASSETS: két gốc đời asset-shards luôn nhận ADA, config.acceptedAssets phải kê ADA",
    );
  }
  const rawLedger = params.genesisLedger ?? [];
  if (rawLedger.some((l) => normHex(l.policy) !== "" || normHex(l.name) !== "")) {
    throw new Error("ONBOARD-LEDGER: genesisLedger chỉ được có dòng ADA lúc gieo kho");
  }
  if (rawLedger.some((l) => l.amount < 0n)) {
    throw new Error("ONBOARD-LEDGER: genesisLedger có dòng âm");
  }
  // `planSeed` chuẩn hoá sổ trước khi gieo. Băm bản chưa chuẩn hoá là băm lệch với datum lên chuỗi.
  // Chỉ có dòng ADA nên khoá sắp còn lại là khoang.
  const ledger = rawLedger
    .filter((l) => l.amount !== 0n)
    .map((l) => ({ bucket_id: l.bucket_id, policy: "", name: "", amount: l.amount }))
    .sort((a, b) => (a.bucket_id < b.bucket_id ? -1 : a.bucket_id > b.bucket_id ? 1 : 0));
  if (ledger.some((l, i) => i > 0 && l.bucket_id === ledger[i - 1]!.bucket_id)) {
    throw new Error("ONBOARD-LEDGER: genesisLedger có hai dòng cùng khoang");
  }
  if (ledger.some((l) => TREASURY_RESERVED_BUCKET_IDS.includes(l.bucket_id))) {
    throw new Error("ONBOARD-LEDGER: genesisLedger có dòng ở khoang Treasury dành riêng");
  }
  if (ledger.length > TREASURY_MAX_LEDGER_LINES) {
    throw new Error(
      `ONBOARD-LEDGER: genesisLedger có ${ledger.length} dòng, kho chỉ nhận tối đa ${TREASURY_MAX_LEDGER_LINES}`,
    );
  }
  if (ledger.length > 0 && !acceptedAssets.some((a) => a.policy === "" && a.name === "")) {
    throw new Error("ONBOARD-LEDGER: genesisLedger có dòng ADA nhưng config.acceptedAssets không kê ADA");
  }

  // Danh sách khoang: kho ép khác rỗng và tăng nghiêm ngặt, không nhánh nào sửa được về sau.
  // Sắp thứ tự hộ bên gọi thì vô hại; trùng id thì không, vì đó là hai khoang khai chung một số.
  const buckets = config.buckets.map((b) => b.id).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  if (buckets.length === 0) {
    throw new Error("ONBOARD-BUCKETS: config.buckets rỗng — kho không có khoang nào để ghi sổ");
  }
  const repeated = buckets.find((id, i) => i > 0 && id === buckets[i - 1]);
  if (repeated !== undefined) {
    throw new Error(`ONBOARD-BUCKETS: hai khoang cùng id ${repeated} trong config.buckets`);
  }
  const reserved = buckets.find((id) => TREASURY_RESERVED_BUCKET_IDS.includes(id));
  if (reserved !== undefined) {
    throw new Error(
      `ONBOARD-BUCKETS: khoang id ${reserved} là khoang Treasury dành riêng, platform không khai được`,
    );
  }
  // Gương SEED-008 của Treasury: sổ phải còn chỗ cho mọi cặp (khoang, tài sản) cộng hai khoang dành
  // riêng, nếu không kho tới lúc đầy sổ là không thu được nữa. LAMP luôn chiếm một tài sản dù không kê.
  const vaultAssetCount = 1 + (sharded ? 1 : acceptedAssets.filter((a) => a.policy !== lampPolicy).length);
  const linesNeeded = buckets.length * vaultAssetCount + TREASURY_RESERVED_BUCKET_IDS.length;
  if (linesNeeded > TREASURY_MAX_LEDGER_LINES) {
    throw new Error(
      `ONBOARD-LINES: ${buckets.length} khoang × ${vaultAssetCount} tài sản (kể cả LAMP) + `
      + `${TREASURY_RESERVED_BUCKET_IDS.length} dòng dành riêng = ${linesNeeded} dòng sổ, kho chỉ chứa `
      + `${TREASURY_MAX_LEDGER_LINES}`,
    );
  }
  // Kho không ép điều này lúc gieo, nên khai nhầm khoang sẽ lên chuỗi trót lọt.
  const undeclared = ledger.find((l) => !buckets.includes(l.bucket_id));
  if (undeclared !== undefined) {
    throw new Error(
      `ONBOARD-LEDGER: genesisLedger ghi vào khoang ${undeclared.bucket_id} không có trong config.buckets`,
    );
  }

  return {
    lamp_policy:     lampPolicy,
    instance_id:     instanceId,
    accepted_assets: sharded ? [{ policy: "", name: "" }] : acceptedAssets,
    ledger,
    cut_bps:         config.cutBps,
    governance_ref:  pointerPolicy,
    epoch:           0n,
    consumed_proposals: [],
    buckets,
    spend_policy:    null,
    stake:           null,
    next_shard_index: sharded ? 0n : null,
  };
}

/**
 * Dựng plan onboard đầy đủ một platform. KHÔNG submit — trả plan + tự kiểm gương validator
 * (hàm seed được tiêm tự kiểm phần kho; planRegister kiểm phần hồ sơ). Ném lỗi fail-fast nếu
 * bất kỳ gương nào hỏng.
 */
export function onboardPlatform(params: OnboardParams): OnboardPlan {
  const { config, scripts, custodyHash, seedPolicy, createdEpoch } = params;

  if (typeof params.planSeed !== "function") {
    throw new Error(
      "ONBOARD-DEP: thiếu tham số `planSeed`. Registry KHÔNG nhập SDK Treasury — bên gọi phải "
      + "tiêm hàm dựng kho vào. Chỉ cần đăng ký (kho đã có) thì dùng thẳng planRegister.",
    );
  }

  // ONBOARD-AUTH: `registry_authority` khai ở HAI nguồn — hồ sơ platform (`config`) và bộ
  // script đã triển khai (`scripts`). Phải là cùng một sự thật; `planRegister` cũng ném ở
  // REG-AUTH, nhưng ở đây phải ném SỚM HƠN: bước SEED chạy TRƯỚC bước đăng ký, nên nếu để tới
  // đó mới hỏng thì hàm `planSeed` do bên ngoài tiêm đã chạy xong với một bộ tham số sai.
  if (config.registryAuthority.toLowerCase() !== scripts.registryAuthority.toLowerCase()) {
    throw new Error(
      `ONBOARD-AUTH: config.registryAuthority (${config.registryAuthority.toLowerCase()}) != `
      + `scripts.registryAuthority (${scripts.registryAuthority.toLowerCase()}). Hai chỗ này `
      + `khai CÙNG MỘT sự thật — key-hash mà validator đòi chữ ký; bộ script (registryHash, `
      + `beaconPolicy) được apply từ giá trị thứ hai còn plan khai người phải ký theo giá trị `
      + `thứ nhất. Ném TRƯỚC bước seed để hàm planSeed được tiêm không chạy oan`,
    );
  }

  // Dựng datum kho TRƯỚC bước seed: các chốt ONBOARD-POINTER/LAMP/BUCKETS nằm trong hàm này, và
  // datum kho không sửa được sau khi lên chuỗi.
  const custodyDatumIn = custodyGenesisDatumFor(params);
  const pointerPolicy = custodyDatumIn.governance_ref;
  // Các hash khác bên gọi cầm sẵn trên tay; cái nào cũng không phải policy NFT con trỏ quản trị.
  const otherHashes: [string, string][] = [
    ["custodyHash", params.custodyHash],
    ["seedPolicy", params.seedPolicy],
    ["scripts.registryHash", scripts.registryHash],
    ["scripts.beaconPolicy", scripts.beaconPolicy],
    ["lampPolicy", custodyDatumIn.lamp_policy],
  ];
  // app_signer dạng Script cũng là một script hash đã có nghĩa khác. Dạng khoá thì không so:
  // key hash và policy id là hai không gian, trùng byte không nói lên điều gì.
  if (config.appSigner.kind === "Script") {
    otherHashes.push(["config.appSigner (Script)", config.appSigner.hash]);
  }
  for (const [name, hash] of otherHashes) {
    if (pointerPolicy === normHex(hash)) {
      throw new Error(
        `ONBOARD-POINTER: custodyPointerPolicy == ${name} (${pointerPolicy}) — đó không phải policy `
        + "NFT con trỏ quản trị, kho dựng ra sẽ không bao giờ chi được",
      );
    }
  }

  // NFT của kho do chính script kho đúc, nên hai giá trị này luôn bằng nhau. Lệch là hồ sơ trỏ vào
  // một địa chỉ mà NFT của kho không thể có mặt.
  if (normHex(seedPolicy) !== normHex(custodyHash)) {
    throw new Error(
      `ONBOARD-SEED: seedPolicy (${normHex(seedPolicy)}) != custodyHash (${normHex(custodyHash)}); `
      + "script kho vừa giữ kho vừa đúc NFT của kho",
    );
  }

  // ── BƯỚC 1: dựng kho ──────────────────────────────────────────────────────
  const seed = params.planSeed(custodyDatumIn, seedPolicy, config.reservedMinAda);

  // Canh hàm được tiêm: nó phải trả về ĐÚNG seed_policy đã yêu cầu. Hàm tiêm là mã của bên
  // ngoài — nó tráo policy thì hồ sơ trỏ vào một kho khác hẳn mà không ai thấy.
  if (seed.seedPolicy.toLowerCase() !== seedPolicy.toLowerCase()) {
    throw new Error(
      `ONBOARD-SEED: hàm planSeed trả seed_policy (${seed.seedPolicy}) khác seed_policy yêu cầu `
      + `(${seedPolicy})`,
    );
  }

  // R-BIND: UTxO kho mà bước ĐĂNG KÝ readFrom chính là output kho của bước SEED. value =
  // seed.custodyValue (mang NFT authenticity qty 1); địa chỉ = Script(custodyHash).
  const custodyUtxo: CustodyRef = {
    value:      seed.custodyValue,
    scriptHash: custodyHash,
    ...(params.custodyOutRef !== undefined
      ? { txHash: params.custodyOutRef.txHash, outputIndex: params.custodyOutRef.outputIndex }
      : {}),
  };

  // ── BƯỚC 2: đăng ký hồ sơ ─────────────────────────────────────────────────
  // Chuyển tiếp VÔ ĐIỀU KIỆN. Bản trước bọc `timeBucketWindow` và `registryHash` trong hai
  // nhánh `!== undefined`, nên hai gương R-EPOCH + R-GOVSELF chỉ chạy khi bên gọi nhớ truyền —
  // một cổng vào cùng builder mà ép lỏng hơn cổng kia. Nay cả hai là trường bắt buộc của
  // `OnboardParams`, không còn nhánh nào để rẽ.
  const register = planRegister({
    config,
    scripts,
    custodyHash,
    seedPolicy: seed.seedPolicy,   // <-- phụ thuộc từ bước 1
    createdEpoch,
    custodyUtxo,                   // <-- R-BIND: kho từ bước SEED
    governanceProof: params.governanceProof,   // <-- R-GOVLIVE
    timeBucketWindow: params.timeBucketWindow, // <-- R-EPOCH
  });

  // Kiểm chéo: entry.instance_id phải khớp instance_id của kho (cùng một instance).
  if (register.entry.instance_id !== seed.datum.instance_id.toLowerCase()) {
    throw new Error(
      `ONBOARD-INST: entry.instance_id (${register.entry.instance_id}) != instance_id của kho `
      + `(${seed.datum.instance_id}) — hồ sơ phải trỏ đúng instance đã dựng`,
    );
  }
  // Kiểm chéo: entry.seed_policy phải khớp seed_policy của kho (NFT authenticity).
  if (register.entry.seed_policy !== seed.seedPolicy.toLowerCase()) {
    throw new Error(
      `ONBOARD-SEED: entry.seed_policy (${register.entry.seed_policy}) != seed_policy của kho `
      + `(${seed.seedPolicy})`,
    );
  }

  const shardsToOpen = params.custodyGeneration === "asset-shards"
    ? register.entry.accepted_assets.filter(
      (a) => a.policy !== "" && a.policy !== custodyDatumIn.lamp_policy,
    )
    : [];

  const seedSummary = [
    `Đời kho:     ${params.custodyGeneration}`,
    `Instance:    ${seed.datum.instance_id}`,
    `Seed policy: ${seed.seedPolicy}`,
    `NFT:         ${seed.seedPolicy}${seed.nftName} (qty 1)`,
    `Cut bps:     ${seed.datum.cut_bps}`,
    `Reserved:    ${config.reservedMinAda} lovelace`,
    `Sổ:          ${seed.datum.ledger.length} dòng`,
  ].join("\n");

  const summary = [
    `╔══════════════════════════════════════════════════════╗`,
    `║  ONBOARD PLATFORM: ${config.platformId}`,
    `╚══════════════════════════════════════════════════════╝`,
    ``,
    `BƯỚC 1 — dựng kho (hàm planSeed do bên gọi tiêm):`,
    seedSummary.split("\n").map((l) => "  " + l).join("\n"),
    ``,
    ...(shardsToOpen.length > 0
      ? [
        `SAU BƯỚC 1 — mở shard cho ${shardsToOpen.length} tài sản (OpenShard, SDK Treasury). Chưa mở thì kho CHƯA nhận:`,
        ...shardsToOpen.map((a) => `  ${a.policy}.${a.name || "(tên rỗng)"}`),
        ``,
      ]
      : []),
    `        ↓ (chờ confirm — hồ sơ bước 2 trỏ vào instance này)`,
    ``,
    `BƯỚC 2 — đăng ký hồ sơ (registry_beacon):`,
    register.summary.split("\n").map((l) => "  " + l).join("\n"),
    ``,
    `THỨ TỰ: BƯỚC 1 PHẢI SUBMIT trước BƯỚC 2.`,
    `Lý do:  entry.seed_policy + entry.instance_id trỏ vào kho đã dựng.`,
    `        Đăng ký trước khi dựng kho = hồ sơ trỏ vào instance KHÔNG tồn tại.`,
    `R-BIND: BƯỚC 2 readFrom UTxO kho của BƯỚC 1 (NFT authenticity @ Script(custody_hash)).`,
    `        → điền custodyOutRef (txHash#idx) sau khi submit BƯỚC 1.`,
  ].join("\n");

  return { seed, register, shardsToOpen, summary };
}
