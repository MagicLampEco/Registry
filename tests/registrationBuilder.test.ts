// Registry · planRegister (R-WF/R-NAME/R-POLICY/R-VER/R-EPOCH/R-BIND) + planUpdateEntry
// (U-ID sáu trường, U-MUT, U-VER, U-TERMINAL, U-VALUE, và TÁCH QUYỀN U-GOV).

import { describe, it, expect } from "vitest";
import {
  planRegister, planUpdateEntry, entryWellFormed,
  identityPreserved, mutableFieldsValid, verifyCustodyBinding,
  valuePreserved, timeBucketInWindow, changesRequireGovernance,
  shapeCustodial, shapeNonCustodial, entryShapeValid, isScriptHash28,
  governanceRefNotSelf, timeBucketOf, txValidityForTimeBucket, validityFitsOneBucket,
  type EntryChanges, type UpdateOptions,
} from "../offchain/src/registrationBuilder.js";
import { decodePlatformEntry } from "../offchain/src/registryDatum.js";
import { Data } from "@lucid-evolution/lucid";
import type { PlatformConfig, PlatformEntry, RegistryScripts } from "../offchain/src/types.js";
import { SPEC_VERSION_V2, MS_PER_TIME_BUCKET } from "../offchain/src/types.js";
import { asciiToHex } from "../offchain/src/encoding.js";

const BEACON_POLICY = "12".repeat(28);
const CUSTODY_HASH  = "34".repeat(28);
const SEED_POLICY   = "56".repeat(28);
const AUTHORITY     = "ab".repeat(28);
const GOV_REF       = "cc".repeat(28);
const REGISTRY_HASH = "77".repeat(28);

/** BỘ BA của lần triển khai giả định — ba giá trị đi cùng nhau qua mọi lời gọi. */
const SCRIPTS: RegistryScripts = {
  registryAuthority: AUTHORITY,
  registryHash:      REGISTRY_HASH,
  beaconPolicy:      BEACON_POLICY,
};

/** Cửa sổ ô thời gian khớp `createdEpoch: 10n` — R-EPOCH nay vô điều kiện. */
const WINDOW_10 = { from: 10n, to: 10n };

/** Value ô hồ sơ giữ nguyên ⇒ U-VALUE (nay vô điều kiện) đi qua. */
const entryVal = (platformIdHex: string) =>
  ({ [`${BEACON_POLICY}|${platformIdHex}`]: 1n, "|": 2_000_000n });

/**
 * R-GOVLIVE: tx đăng ký PHẢI làm cổng quản trị chạy thật. Mọi ca đăng ký hợp lệ dưới đây đều
 * mang bằng chứng này — thiếu nó thì validator từ chối, nên "plan dựng được" mà không có nó
 * là lời khai sai.
 */
const GOV_PROOF = { spends: [{ scriptHash: GOV_REF, txHash: "ee".repeat(32), outputIndex: 0 }] };

const baseConfig = (over: Partial<PlatformConfig> = {}): PlatformConfig => ({
  platformId: asciiToHex("TestPlat"),
  instanceId: asciiToHex("test-instance-v1"),
  acceptedAssets: [{ policy: "", name: "" }],
  buckets: [{ id: 0n, label: "ops" }],
  cutBps: 300n,
  governanceRef: GOV_REF,
  msPerTimeBucket: MS_PER_TIME_BUCKET,
  reservedMinAda: 2_000_000n,
  registryAuthority: AUTHORITY,
  genesisRef: { transaction_id: "ff".repeat(32), output_index: 0n },
  substrateFlags: 0n,
  appSigner: { kind: "VerificationKey", hash: "ab".repeat(28) },
  ...over,
});

/** UTxO kho HỢP LỆ cho R-BIND: đúng 1 NFT (seedPolicy, instanceId) @ Script(custodyHash). */
const okCustody = (cfg: PlatformConfig) => ({
  value: { [`${SEED_POLICY}|${cfg.instanceId.toLowerCase()}`]: 1n, "|": 2_000_000n },
  scriptHash: CUSTODY_HASH,
  txHash: "dd".repeat(32),
  outputIndex: 0,
});

const regParams = (cfg: PlatformConfig) => ({
  config: cfg,
  scripts: SCRIPTS,
  custodyHash: CUSTODY_HASH,
  seedPolicy: SEED_POLICY,
  createdEpoch: 10n,
  timeBucketWindow: WINDOW_10,
  custodyUtxo: okCustody(cfg),
  governanceProof: GOV_PROOF,
});

/** `opts` nay bắt buộc — mặc định là ca U-VALUE GIỮ NGUYÊN; bài kiểm U-VALUE đè lên. */
const upd = (
  e: PlatformEntry, changes: EntryChanges, opts: Partial<UpdateOptions> = {},
) => planUpdateEntry(e, changes, SCRIPTS, {
  valueIn:  entryVal(e.platform_id),
  valueOut: entryVal(e.platform_id),
  ...opts,
});

describe("planRegister — đường xuôi", () => {
  it("dựng hồ sơ well-formed v2 + NFT name == platform_id + datum giải mã lại đúng", () => {
    const cfg = baseConfig();
    const plan = planRegister(regParams(cfg));
    expect(entryWellFormed(plan.entry)).toBe(true);
    expect(plan.entry.spec_version).toBe(SPEC_VERSION_V2);
    expect(plan.entry.beacon_policy).toBe(BEACON_POLICY);
    expect(plan.nftName).toBe(asciiToHex("TestPlat"));
    expect(plan.entry.platform_id).toBe(plan.nftName);
    expect(plan.entry.status).toBe("Active");
    expect(plan.entryValue[`${BEACON_POLICY}|${asciiToHex("TestPlat")}`]).toBe(1n);
    expect(plan.requiredSigner).toBe(AUTHORITY);
    const back: PlatformEntry = decodePlatformEntry(Data.from(plan.entryDatumCbor));
    expect(back).toEqual(plan.entry);
    expect(plan.custodyRef!.scriptHash).toBe(CUSTODY_HASH);
    expect(plan.custodyRef!.txHash).toBe("dd".repeat(32));
  });

  it("config.seedPolicy ưu tiên hơn tham số seedPolicy", () => {
    const cfg = baseConfig({ seedPolicy: "99".repeat(28) });
    const plan = planRegister({
      ...regParams(cfg),
      custodyUtxo: {
        value: { [`${"99".repeat(28)}|${cfg.instanceId.toLowerCase()}`]: 1n, "|": 2_000_000n },
        scriptHash: CUSTODY_HASH,
      },
    });
    expect(plan.entry.seed_policy).toBe("99".repeat(28));
  });
});

describe("planRegister — R-WF từ chối", () => {
  it("cut_bps > 10000 → REG-WF", () => {
    expect(() => planRegister(regParams(baseConfig({ cutBps: 10001n })))).toThrow(/REG-WF/);
  });
  it("accepted_assets rỗng → REG-WF", () => {
    expect(() => planRegister(regParams(baseConfig({ acceptedAssets: [] })))).toThrow(/REG-WF/);
  });
  // Chuỗi không cấm kê trùng; builder chặt hơn, vì dòng trùng chỉ làm phí byte và gây hiểu nhầm.
  it("accepted_assets kê trùng, lệch hoa thường → REG-ASSETS; cùng policy khác tên thì qua", () => {
    const token = { policy: "ab".repeat(28), name: "10" };
    const other = { ...token, name: "11" };
    const twice = [token, { policy: token.policy.toUpperCase(), name: "0x10" }];
    expect(() => planRegister(regParams(baseConfig({ acceptedAssets: twice })))).toThrow(/REG-ASSETS/);
    expect(() => planRegister(regParams(baseConfig({ acceptedAssets: [token, other] })))).not.toThrow();
  });
  it("governance_ref rỗng → REG-WF", () => {
    expect(() => planRegister(regParams(baseConfig({ governanceRef: "" })))).toThrow(/REG-WF/);
  });
  it("platform_id rỗng → REG-WF", () => {
    expect(() => planRegister(regParams(baseConfig({ platformId: "" })))).toThrow(/REG-WF/);
  });

  it("REG-SIGNER: thiếu appSigner ⟹ ném có mã, không TypeError trơn", () => {
    const cfg = baseConfig();
    delete (cfg as Partial<PlatformConfig>).appSigner;
    expect(() => planRegister(regParams(cfg))).toThrow(/REG-SIGNER/);
  });

  it("REG-SIGNER: hash toàn số không (giá trị giữ chỗ của ví dụ) ⟹ từ chối", () => {
    expect(() => planRegister(regParams(baseConfig({ appSigner: { kind: "VerificationKey", hash: "00".repeat(28) } })))).toThrow(/REG-SIGNER/);
  });
  it("seed_policy rỗng → REG-WF", () => {
    expect(() => planRegister({ ...regParams(baseConfig()), seedPolicy: "" })).toThrow(/REG-WF/);
  });
  it("beacon_policy rỗng → REG-WF (trường mới v2 cũng phải khác rỗng)", () => {
    expect(() => planRegister({
      ...regParams(baseConfig()), scripts: { ...SCRIPTS, beaconPolicy: "" },
    })).toThrow(/REG-WF/);
  });
  it("entryWellFormed từ chối spec_version != 2", () => {
    const cfg = baseConfig();
    const e = planRegister(regParams(cfg)).entry;
    expect(entryWellFormed({ ...e, spec_version: 1n })).toBe(false);
    expect(entryWellFormed({ ...e, spec_version: 3n })).toBe(false);
  });
});

describe("planRegister — R-EPOCH (created_epoch == epoch của CHÍNH tx đăng ký)", () => {
  it("cửa sổ gọn trong đúng epoch đó → qua", () => {
    const plan = planRegister({ ...regParams(baseConfig()), timeBucketWindow: { from: 10n, to: 10n } });
    expect(plan.entry.created_epoch).toBe(10n);
  });
  it("khai epoch 0 để ra vẻ lâu đời nhất hệ → REG-EPOCH (lỗ cũ đã bịt)", () => {
    expect(() => planRegister({
      ...regParams(baseConfig()), createdEpoch: 0n, timeBucketWindow: { from: 10n, to: 10n },
    })).toThrow(/REG-EPOCH/);
  });
  it("validity_range trải qua biên epoch → REG-EPOCH (không cho đóng băng epoch)", () => {
    expect(() => planRegister({
      ...regParams(baseConfig()), timeBucketWindow: { from: 9n, to: 11n },
    })).toThrow(/REG-EPOCH/);
  });
  it("timeBucketInWindow: chỉ đúng khi cửa sổ gọn 1 ô VÀ ô bằng đúng nó", () => {
    expect(timeBucketInWindow(10n, { from: 10n, to: 10n })).toBe(true);
    expect(timeBucketInWindow(10n, { from: 9n, to: 11n })).toBe(false);
    expect(timeBucketInWindow(10n, { from: 11n, to: 9n })).toBe(false);
    expect(timeBucketInWindow(9n, { from: 10n, to: 10n })).toBe(false);
  });
});

describe("planRegister — R-BIND từ chối (ràng buộc kho)", () => {
  it("thiếu custodyUtxo → REG-BIND", () => {
    const cfg = baseConfig();
    const { custodyUtxo, ...rest } = regParams(cfg);
    void custodyUtxo;
    // custodyUtxo nay TUỲ CHỌN ở kiểu (hồ sơ KHÔNG KHO không cần) — nhưng hồ sơ CÓ KHO thiếu
    // nó vẫn phải hỏng ngay.
    expect(() => planRegister(rest)).toThrow(/REG-BIND/);
  });

  it("UTxO kho thiếu NFT authenticity → REG-BIND", () => {
    const cfg = baseConfig();
    expect(() => planRegister({
      ...regParams(cfg), custodyUtxo: { value: { "|": 2_000_000n }, scriptHash: CUSTODY_HASH },
    })).toThrow(/REG-BIND/);
  });

  it("NFT sai instance_id → REG-BIND", () => {
    const cfg = baseConfig();
    expect(() => planRegister({
      ...regParams(cfg),
      custodyUtxo: {
        value: { [`${SEED_POLICY}|${asciiToHex("other-instance")}`]: 1n }, scriptHash: CUSTODY_HASH,
      },
    })).toThrow(/REG-BIND/);
  });

  it("script hash địa chỉ kho != custody_hash → REG-BIND", () => {
    const cfg = baseConfig();
    expect(() => planRegister({
      ...regParams(cfg), custodyUtxo: { ...okCustody(cfg), scriptHash: "00".repeat(28) },
    })).toThrow(/REG-BIND/);
  });

  it("verifyCustodyBinding trả {ok:false, reason} khi sai hash (không ném)", () => {
    const cfg = baseConfig();
    const r = verifyCustodyBinding(
      { ...okCustody(cfg), scriptHash: "00".repeat(28) }, SEED_POLICY, cfg.instanceId, CUSTODY_HASH,
    );
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/custody_hash/);
  });
});

describe("planUpdateEntry — quyền một bên (đảo ngược được)", () => {
  const entryIn = (): PlatformEntry => planRegister(regParams(baseConfig())).entry;

  it("Active → Paused chỉ cần chữ ký authority", () => {
    const plan = upd(entryIn(), { status: "Paused" });
    expect(plan.entryOut.status).toBe("Paused");
    expect(plan.needsGovernanceConsent).toBe(false);
    expect(identityPreserved(entryIn(), plan.entryOut)).toBe(true);
    expect(plan.entryValue[`${BEACON_POLICY}|${asciiToHex("TestPlat")}`]).toBe(1n);
  });

  it("Paused → Active cũng chỉ cần authority (gỡ niêm yết đảo ngược được)", () => {
    const paused: PlatformEntry = { ...entryIn(), status: "Paused" };
    const plan = upd(paused, { status: "Active" });
    expect(plan.entryOut.status).toBe("Active");
    expect(plan.needsGovernanceConsent).toBe(false);
  });

  it("spec_version giữ nguyên qua UpdateEntry (U-VER)", () => {
    const plan = upd(entryIn(), { status: "Paused" });
    expect(plan.entryOut.spec_version).toBe(entryIn().spec_version);
  });
});

describe("planUpdateEntry — TÁCH QUYỀN: việc không đảo ngược được cần hai bên (U-GOV)", () => {
  const entryIn = (): PlatformEntry => planRegister(regParams(baseConfig())).entry;

  it("→ Retired chỉ có authority → UPD-GOV", () => {
    expect(() => upd(entryIn(), { status: "Retired" }))
      .toThrow(/UPD-GOV/);
  });

  it("→ Retired có cả đồng thuận quản trị → qua, NFT vẫn giữ (không đốt)", () => {
    const plan = upd(
      entryIn(), { status: "Retired" }, { governanceConsent: true },
    );
    expect(plan.entryOut.status).toBe("Retired");
    expect(plan.needsGovernanceConsent).toBe(true);
    expect(plan.entryValue[`${BEACON_POLICY}|${asciiToHex("TestPlat")}`]).toBe(1n);
  });

  it("đổi cut_bps chỉ có authority → UPD-GOV; có đồng thuận → qua", () => {
    expect(() => upd(entryIn(), { cut_bps: 800n }))
      .toThrow(/UPD-GOV/);
    const plan = upd(
      entryIn(), { cut_bps: 800n }, { governanceConsent: true },
    );
    expect(plan.entryOut.cut_bps).toBe(800n);
  });

  it("đổi governance_ref hoặc accepted_assets cũng đòi đồng thuận", () => {
    expect(() => upd(
      entryIn(), { governance_ref: "dd".repeat(28) },
    )).toThrow(/UPD-GOV/);
    expect(() => upd(
      entryIn(), { accepted_assets: [{ policy: "ee".repeat(28), name: asciiToHex("LAMP") }] },
    )).toThrow(/UPD-GOV/);
  });

  it("danh sách mới kê trùng → UPD-ASSETS; hồ sơ cũ lỡ kê trùng vẫn đổi được trường khác", () => {
    const token = { policy: "ee".repeat(28), name: asciiToHex("LAMP") };
    const twice = [token, { ...token, policy: token.policy.toUpperCase() }];
    expect(() => upd(entryIn(), { accepted_assets: twice }, { governanceConsent: true })).toThrow(/UPD-ASSETS/);
    const plan = upd({ ...entryIn(), accepted_assets: [token, token] }, { status: "Paused" });
    expect(plan.entryOut.accepted_assets).toEqual([token, token]);
  });

  it("changesRequireGovernance: Paused không cần, Retired/cut/gov/assets thì cần", () => {
    const a = entryIn();
    expect(changesRequireGovernance(a, { ...a, status: "Paused" })).toBe(false);
    expect(changesRequireGovernance(a, { ...a, status: "Retired" })).toBe(true);
    expect(changesRequireGovernance(a, { ...a, cut_bps: 1n })).toBe(true);
    expect(changesRequireGovernance(a, { ...a, governance_ref: "ee".repeat(28) })).toBe(true);
    expect(changesRequireGovernance(a, { ...a, accepted_assets: [] })).toBe(true);
  });
});

describe("planUpdateEntry — các van còn lại", () => {
  const entryIn = (): PlatformEntry => planRegister(regParams(baseConfig())).entry;

  it("U-TERMINAL: hồ sơ đã Retired không cập nhật/hồi sinh được", () => {
    const retired: PlatformEntry = { ...entryIn(), status: "Retired" };
    expect(() => upd(retired, { status: "Active" },
      { governanceConsent: true })).toThrow(/UPD-TERMINAL/);
    expect(() => upd(retired, { cut_bps: 500n },
      { governanceConsent: true })).toThrow(/UPD-TERMINAL/);
  });

  it("U-MUT: cut_bps > 10000 → UPD-MUT", () => {
    expect(() => upd(entryIn(), { cut_bps: 10001n },
      { governanceConsent: true })).toThrow(/UPD-MUT/);
  });
  it("U-MUT: accepted rỗng → UPD-MUT", () => {
    expect(() => upd(entryIn(), { accepted_assets: [] },
      { governanceConsent: true })).toThrow(/UPD-MUT/);
  });

  it("U-VALUE: rút token khỏi ô hồ sơ → UPD-VALUE", () => {
    const nft = `${BEACON_POLICY}|${asciiToHex("TestPlat")}`;
    expect(() => upd(entryIn(), { status: "Paused" }, {
      valueIn:  { [nft]: 1n, "|": 5_000_000n },
      valueOut: { [nft]: 1n, "|": 3_000_000n },
    })).toThrow(/UPD-VALUE/);
  });

  it("U-VALUE: giữ nguyên token, thêm ADA → qua", () => {
    const nft = `${BEACON_POLICY}|${asciiToHex("TestPlat")}`;
    const plan = upd(entryIn(), { status: "Paused" }, {
      valueIn:  { [nft]: 1n, "|": 2_000_000n },
      valueOut: { [nft]: 1n, "|": 2_500_000n },
    });
    expect(plan.entryOut.status).toBe("Paused");
  });
});

describe("bất biến thuần (dùng lại được ở nơi khác)", () => {
  const entryIn = (): PlatformEntry => planRegister(regParams(baseConfig())).entry;

  it("identityPreserved bắt sửa lén custody_hash / created_epoch / beacon_policy", () => {
    const a = entryIn();
    expect(identityPreserved(a, { ...a, custody_hash: "00".repeat(28) })).toBe(false);
    expect(identityPreserved(a, { ...a, created_epoch: a.created_epoch + 1n })).toBe(false);
    expect(identityPreserved(a, { ...a, beacon_policy: "00".repeat(28) })).toBe(false);
    expect(identityPreserved(a, { ...a, seed_policy: "00".repeat(28) })).toBe(false);
    expect(identityPreserved(a, { ...a, instance_id: asciiToHex("khac") })).toBe(false);
    expect(identityPreserved(a, { ...a, platform_id: asciiToHex("khac") })).toBe(false);
  });

  it("identityPreserved KHÔNG tính spec_version (nó có luật riêng)", () => {
    const a = entryIn();
    expect(identityPreserved(a, { ...a, spec_version: 3n })).toBe(true);
  });

  it("mutableFieldsValid biên cut_bps 0 và 10000", () => {
    const a = entryIn();
    expect(mutableFieldsValid({ ...a, cut_bps: 0n })).toBe(true);
    expect(mutableFieldsValid({ ...a, cut_bps: 10000n })).toBe(true);
    expect(mutableFieldsValid({ ...a, cut_bps: 10001n })).toBe(false);
    expect(mutableFieldsValid({ ...a, cut_bps: -1n })).toBe(false);
  });

  it("valuePreserved: token phải bằng nhau, lovelace chỉ được tăng", () => {
    const nft = "aa|bb";
    expect(valuePreserved({ [nft]: 1n, "|": 2n }, { [nft]: 1n, "|": 2n })).toBe(true);
    expect(valuePreserved({ [nft]: 1n, "|": 2n }, { [nft]: 1n, "|": 3n })).toBe(true);
    expect(valuePreserved({ [nft]: 1n, "|": 2n }, { [nft]: 1n, "|": 1n })).toBe(false);
    expect(valuePreserved({ [nft]: 1n }, {})).toBe(false);
    expect(valuePreserved({}, { [nft]: 1n })).toBe(false);
  });
});
