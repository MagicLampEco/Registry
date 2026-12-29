// Registry · quét sổ theo policy từ utxos[] thuần (không cần chain thật) + BỐN VAN trước khi
// route phí: đối soát kho thật, tìm định danh trùng, cảnh báo hồ sơ ở script lạ.

import { readFileSync } from "node:fs";
import { Constr, Data } from "@lucid-evolution/lucid";
import { describe, it, expect } from "vitest";
import {
  discoverPlatforms, scanRegistry, filterByStatus, findPlatform, platformNftPresent,
  findDuplicatePlatformIds, verifyEntryAgainstCustody, safeToRouteFees,
  compareEntryWithCustodyDatum, type ComparableCustodyDatum, type QueryUtxo,
  type ShardSource,
} from "../offchain/src/registryQuery.js";
import { planRegister } from "../offchain/src/registrationBuilder.js";
import { platformEntryToCbor } from "../offchain/src/registryDatum.js";
import type { ShardDatum } from "../offchain/src/treasuryShapes.js";
import type { AssetKey, PlatformEntry } from "../offchain/src/types.js";
import { asciiToHex, LAMP_NAME } from "../offchain/src/encoding.js";
import { MS_PER_TIME_BUCKET } from "../offchain/src/types.js";

const BEACON = "12".repeat(28);
const CUSTODY_HASH = "34".repeat(28);
const SEED_POLICY  = "56".repeat(28);
const REGISTRY_HASH = "77".repeat(28);

/** Dựng UTxO hồ sơ mang beacon NFT + inline datum từ một PlatformEntry. */
function entryUtxo(entry: PlatformEntry, extraAssets: Record<string, bigint> = {}): QueryUtxo {
  const unit = BEACON + entry.platform_id;
  return {
    assets: { lovelace: 2_000_000n, [unit]: 1n, ...extraAssets },
    datum: platformEntryToCbor(entry),
    txHash: "aa".repeat(32),
    outputIndex: 0,
  };
}

function mkEntry(name: string, status: PlatformEntry["status"] = "Active"): PlatformEntry {
  const plan = planRegister({
    config: {
      platformId: asciiToHex(name),
      instanceId: asciiToHex(`${name}-inst`),
      acceptedAssets: [{ policy: "", name: "" }],
      buckets: [{ id: 0n, label: "ops" }],
      cutBps: 300n,
      governanceRef: "cc".repeat(28),
      substrateFlags: 0n,
      appSigner: { kind: "VerificationKey", hash: "ab".repeat(28) },
      msPerTimeBucket: MS_PER_TIME_BUCKET,
      reservedMinAda: 2_000_000n,
      registryAuthority: "ab".repeat(28),
      genesisRef: { transaction_id: "ff".repeat(32), output_index: 0n },
    },
    scripts: {
      registryAuthority: "ab".repeat(28),   // khớp config.registryAuthority (REG-AUTH).
      registryHash:      REGISTRY_HASH,
      beaconPolicy:      BEACON,
    },
    custodyHash: CUSTODY_HASH, seedPolicy: SEED_POLICY,
    createdEpoch: 1n,
    timeBucketWindow: { from: 1n, to: 1n },   // R-EPOCH nay vô điều kiện.
    // R-GOVLIVE: cổng quản trị chạy thật trong tx đăng ký (gương util.governance_consented).
    governanceProof: { spends: [{ scriptHash: "cc".repeat(28) }] },
    custodyUtxo: {
      value: { [`${SEED_POLICY}|${asciiToHex(`${name}-inst`)}`]: 1n, "|": 2_000_000n },
      scriptHash: CUSTODY_HASH,
    },
  });
  return { ...plan.entry, status };
}

describe("discoverPlatforms — quét sổ theo policy", () => {
  it("giải mã mọi ô hồ sơ mang beacon NFT", () => {
    const utxos: QueryUtxo[] = [
      entryUtxo(mkEntry("PhoenixKey")),
      entryUtxo(mkEntry("OriLife")),
      { assets: { lovelace: 5_000_000n }, datum: null },   // UTxO thường → bỏ qua.
    ];
    const found = discoverPlatforms(utxos, BEACON);
    expect(found.length).toBe(2);
    expect(found.map((p) => p.entry.platform_id).sort())
      .toEqual([asciiToHex("OriLife"), asciiToHex("PhoenixKey")].sort());
    expect(found[0]!.nftUnit.startsWith(BEACON)).toBe(true);
    expect(found[0]!.entry.spec_version).toBe(2n);
  });

  it("loại hồ sơ giả: datum.platform_id != NFT name", () => {
    const real = mkEntry("PhoenixKey");
    const fake: QueryUtxo = {
      assets: { lovelace: 2_000_000n, [BEACON + asciiToHex("PhoenixKey")]: 1n },
      datum: platformEntryToCbor({ ...real, platform_id: asciiToHex("OriLife") }),
    };
    expect(discoverPlatforms([fake], BEACON).length).toBe(0);
    expect(() => discoverPlatforms([fake], BEACON, { strict: true })).toThrow(/QUERY-004/);
  });

  it("strict: ô hồ sơ thiếu datum → ném QUERY-003", () => {
    const u: QueryUtxo = { assets: { lovelace: 2_000_000n, [BEACON + asciiToHex("X")]: 1n }, datum: null };
    expect(discoverPlatforms([u], BEACON).length).toBe(0);
    expect(() => discoverPlatforms([u], BEACON, { strict: true })).toThrow(/QUERY-003/);
  });

  it("bỏ qua policy khác (chỉ lọc đúng policy beacon)", () => {
    const u = entryUtxo(mkEntry("PhoenixKey"));
    expect(discoverPlatforms([u], "99".repeat(28)).length).toBe(0);
  });

  it("datum sai lược đồ (v1 9 trường) → bỏ qua; strict → ném", () => {
    // "d8799f..." tự dựng: Constr(0,[]) — không đủ trường v2.
    const u: QueryUtxo = {
      assets: { lovelace: 2_000_000n, [BEACON + asciiToHex("X")]: 1n },
      datum: "d87980",
    };
    expect(discoverPlatforms([u], BEACON).length).toBe(0);
    expect(() => discoverPlatforms([u], BEACON, { strict: true })).toThrow(/RDATUM-021/);
  });

  it("van bổ sung: datum tự khai beacon_policy khác policy quét → policyMismatch", () => {
    const e = mkEntry("PhoenixKey");
    const liar = { ...e, beacon_policy: "99".repeat(28) };
    const found = discoverPlatforms([entryUtxo(liar)], BEACON);
    expect(found.length).toBe(1);
    expect(found[0]!.policyMismatch).toBe(true);
    expect(discoverPlatforms([entryUtxo(e)], BEACON)[0]!.policyMismatch).toBe(false);
    expect(() => discoverPlatforms([entryUtxo(liar)], BEACON, { strict: true })).toThrow(/QUERY-005/);
  });
});

describe("scanRegistry — ô mang beacon không đọc được KHÔNG biến mất im lặng", () => {
  it("mỗi lý do loại một mã; hồ sơ tốt vẫn ra; strict không đổi", () => {
    const good = entryUtxo(mkEntry("PhoenixKey"));
    const real = mkEntry("OriLife");
    const fake: QueryUtxo = {
      assets: { lovelace: 2_000_000n, [BEACON + asciiToHex("OriLife")]: 1n },
      datum: platformEntryToCbor({ ...real, platform_id: asciiToHex("Khac") }),
    };
    const noDatum: QueryUtxo = { assets: { lovelace: 2_000_000n, [BEACON + asciiToHex("A")]: 1n }, datum: null };
    const badShape: QueryUtxo = { assets: { lovelace: 2_000_000n, [BEACON + asciiToHex("B")]: 1n }, datum: "d87980" };
    const twoTokens: QueryUtxo = {
      assets: { lovelace: 2_000_000n, [BEACON + asciiToHex("C")]: 1n, [BEACON + asciiToHex("D")]: 1n },
      datum: null,
    };
    const qty2: QueryUtxo = { assets: { lovelace: 2_000_000n, [BEACON + asciiToHex("E")]: 2n }, datum: null };
    const scan = scanRegistry([good, fake, noDatum, badShape, twoTokens, qty2], BEACON);
    expect(scan.platforms.map((p) => p.nftUnit)).toEqual([BEACON + asciiToHex("PhoenixKey")]);
    expect(scan.skipped.map((x) => x.code)).toEqual(["QUERY-004", "QUERY-003", "RDATUM-021", "QUERY-001", "QUERY-002"]);
    expect(scan.skipped[0]!.utxo).toBe(fake);
    // discoverPlatforms giữ hành vi cũ: chỉ trả hồ sơ đọc được.
    expect(discoverPlatforms([good, fake, badShape], BEACON).length).toBe(1);
    // UTxO không mang beacon của policy đang quét không phải "ô bị loại".
    expect(scanRegistry([good], "99".repeat(28)).skipped).toEqual([]);
  });

  it("sổ sạch ⟹ skipped rỗng", () => {
    const scan = scanRegistry([entryUtxo(mkEntry("PhoenixKey"))], BEACON);
    expect(scan.platforms.length).toBe(1);
    expect(scan.skipped).toEqual([]);
  });
});

describe("lọc + tìm + hiện diện NFT", () => {
  const utxos = [
    entryUtxo(mkEntry("PhoenixKey", "Active")),
    entryUtxo(mkEntry("OriLife", "Paused")),
  ];
  const found = discoverPlatforms(utxos, BEACON);

  it("filterByStatus", () => {
    expect(filterByStatus(found, "Active").length).toBe(1);
    expect(filterByStatus(found, "Active")[0]!.entry.platform_id).toBe(asciiToHex("PhoenixKey"));
  });
  it("findPlatform theo id", () => {
    expect(findPlatform(found, asciiToHex("OriLife"))!.entry.status).toBe("Paused");
    expect(findPlatform(found, asciiToHex("Nope"))).toBeUndefined();
  });
  it("platformNftPresent", () => {
    expect(platformNftPresent(utxos[0]!, BEACON, asciiToHex("PhoenixKey"))).toBe(true);
    expect(platformNftPresent(utxos[0]!, BEACON, asciiToHex("OriLife"))).toBe(false);
  });
});

describe("VAN #2 — định danh trùng (không im lặng chọn cái đầu)", () => {
  it("2 hồ sơ trùng platform_id → đánh dấu duplicate + findDuplicatePlatformIds bắt được", () => {
    const dup1 = mkEntry("PhoenixKey", "Active");
    const dup2 = mkEntry("PhoenixKey", "Paused");
    const uniq = mkEntry("OriLife", "Active");
    const utxos: QueryUtxo[] = [
      entryUtxo(dup1),
      { ...entryUtxo(dup2), txHash: "bb".repeat(32), outputIndex: 1 },
      entryUtxo(uniq),
    ];
    const found = discoverPlatforms(utxos, BEACON);
    expect(found.length).toBe(3);

    const pk = found.filter((p) => p.entry.platform_id === asciiToHex("PhoenixKey"));
    expect(pk.length).toBe(2);
    expect(pk.every((p) => p.duplicate)).toBe(true);
    expect(found.find((p) => p.entry.platform_id === asciiToHex("OriLife"))!.duplicate).toBe(false);

    const dups = findDuplicatePlatformIds(found);
    expect(dups.size).toBe(1);
    expect(dups.get(asciiToHex("PhoenixKey"))!.length).toBe(2);
    expect(dups.has(asciiToHex("OriLife"))).toBe(false);
  });

  it("không trùng → findDuplicatePlatformIds rỗng", () => {
    const found = discoverPlatforms(
      [entryUtxo(mkEntry("PhoenixKey")), entryUtxo(mkEntry("OriLife"))], BEACON,
    );
    expect(findDuplicatePlatformIds(found).size).toBe(0);
    expect(found.every((p) => !p.duplicate)).toBe(true);
  });
});

describe("VAN #3 — hồ sơ ở script lạ", () => {
  it("cấp registryScriptHash → hồ sơ ngoài registry thật bị đánh foreignScript", () => {
    const good: QueryUtxo = { ...entryUtxo(mkEntry("PhoenixKey")), scriptHash: REGISTRY_HASH };
    const foreign: QueryUtxo = { ...entryUtxo(mkEntry("OriLife")), scriptHash: "99".repeat(28) };
    const found = discoverPlatforms([good, foreign], BEACON, { registryScriptHash: REGISTRY_HASH });
    expect(found.find((p) => p.entry.platform_id === asciiToHex("PhoenixKey"))!.foreignScript).toBe(false);
    expect(found.find((p) => p.entry.platform_id === asciiToHex("OriLife"))!.foreignScript).toBe(true);
  });

  it("UTxO không có scriptHash mà lại đòi đối soát → coi là script lạ", () => {
    const found = discoverPlatforms([entryUtxo(mkEntry("PhoenixKey"))], BEACON,
      { registryScriptHash: REGISTRY_HASH });
    expect(found[0]!.foreignScript).toBe(true);
  });
});

describe("VAN #1 — đối soát hồ sơ với kho THẬT", () => {
  const entry = mkEntry("PhoenixKey");
  const instHex = asciiToHex("PhoenixKey-inst");

  it("kho mang đúng 1 NFT @ đúng script hash → ok", () => {
    const custody: QueryUtxo = {
      assets: { lovelace: 2_000_000n, [SEED_POLICY + instHex]: 1n },
      scriptHash: CUSTODY_HASH,
    };
    expect(verifyEntryAgainstCustody(entry, custody)).toEqual({ ok: true });
  });

  it("sai script hash → {ok:false, nêu custody_hash}", () => {
    const custody: QueryUtxo = {
      assets: { lovelace: 2_000_000n, [SEED_POLICY + instHex]: 1n },
      scriptHash: "00".repeat(28),
    };
    const r = verifyEntryAgainstCustody(entry, custody);
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/custody_hash/);
  });

  it("thiếu NFT authenticity → {ok:false, nêu NFT}", () => {
    const r = verifyEntryAgainstCustody(entry, { assets: { lovelace: 2_000_000n }, scriptHash: CUSTODY_HASH });
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/NFT/);
  });

  it("thiếu scriptHash (không đối soát được) → {ok:false}", () => {
    const r = verifyEntryAgainstCustody(entry, {
      assets: { lovelace: 2_000_000n, [SEED_POLICY + instHex]: 1n },
    });
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/scriptHash/);
  });

  it("kho TỰ DỰNG (đúng NFT, sai địa chỉ) vẫn bị chặn — R-BIND on-chain không bắt được ca này", () => {
    const fake: QueryUtxo = {
      assets: { lovelace: 2_000_000n, [SEED_POLICY + instHex]: 1n },
      scriptHash: "de".repeat(28),
    };
    expect(verifyEntryAgainstCustody(entry, fake).ok).toBe(false);
  });
});

describe("safeToRouteFees — gộp bốn van thành một lượt kiểm", () => {
  const instHex = asciiToHex("PhoenixKey-inst");
  const okCustody: QueryUtxo = {
    assets: { lovelace: 2_000_000n, [SEED_POLICY + instHex]: 1n },
    scriptHash: CUSTODY_HASH,
  };

  it("sạch cả bốn van + Active + kho khớp → ok", () => {
    const found = discoverPlatforms(
      [{ ...entryUtxo(mkEntry("PhoenixKey")), scriptHash: REGISTRY_HASH, stakeCredential: null }],
      BEACON, { registryScriptHash: REGISTRY_HASH },
    );
    expect(safeToRouteFees(found[0]!, okCustody)).toEqual({ ok: true, reasons: [] });
  });

  it("trùng id → chặn, nêu lý do", () => {
    const utxos = [
      { ...entryUtxo(mkEntry("PhoenixKey")), scriptHash: REGISTRY_HASH, stakeCredential: null },
      { ...entryUtxo(mkEntry("PhoenixKey", "Active")), scriptHash: REGISTRY_HASH, stakeCredential: null, outputIndex: 1 },
    ];
    const found = discoverPlatforms(utxos, BEACON, { registryScriptHash: REGISTRY_HASH });
    const r = safeToRouteFees(found[0]!, okCustody);
    expect(r.ok).toBe(false);
    expect(r.reasons.some((x) => /TRÙNG/.test(x))).toBe(true);
  });

  it("status Paused → chặn khi đòi Active; bỏ đòi hỏi thì qua", () => {
    const found = discoverPlatforms(
      [{ ...entryUtxo(mkEntry("PhoenixKey", "Paused")), scriptHash: REGISTRY_HASH, stakeCredential: null }],
      BEACON, { registryScriptHash: REGISTRY_HASH },
    );
    expect(safeToRouteFees(found[0]!, okCustody).ok).toBe(false);
    expect(safeToRouteFees(found[0]!, okCustody, { requireActive: false }).ok).toBe(true);
  });

  it("kho sai → chặn, nêu van #1", () => {
    const found = discoverPlatforms(
      [{ ...entryUtxo(mkEntry("PhoenixKey")), scriptHash: REGISTRY_HASH, stakeCredential: null }],
      BEACON, { registryScriptHash: REGISTRY_HASH },
    );
    const r = safeToRouteFees(found[0]!, { assets: { lovelace: 2_000_000n }, scriptHash: CUSTODY_HASH });
    expect(r.ok).toBe(false);
    expect(r.reasons.some((x) => /van #1/.test(x))).toBe(true);
  });

  // Cờ vắng mặt = van chưa chạy. Bản trước đọc nó thành "đã qua" và trả ok:true.
  it("không cấp registryScriptHash → chặn, nêu van #3 và #4 chưa đo", () => {
    const found = discoverPlatforms(
      [{ ...entryUtxo(mkEntry("PhoenixKey")), scriptHash: REGISTRY_HASH, stakeCredential: null }], BEACON,
    );
    const r = safeToRouteFees(found[0]!, okCustody);
    expect(r.ok).toBe(false);
    expect(r.reasons).toHaveLength(1);
    expect(r.reasons[0]).toMatch(/CHƯA ĐO van #3 và #4/);
  });

  it("stakeCredential là chuỗi rỗng → coi như chưa đo, không coi là enterprise", () => {
    const [p] = discoverPlatforms(
      [{ ...entryUtxo(mkEntry("PhoenixKey")), scriptHash: REGISTRY_HASH, stakeCredential: "" }],
      BEACON, { registryScriptHash: REGISTRY_HASH },
    );
    expect(p!.stakedVariant).toBeUndefined();
    const r = safeToRouteFees(p!, okCustody);
    expect(r.ok).toBe(false);
    expect(r.reasons.join()).toMatch(/CHƯA ĐO van #4/);
  });

  it("không cấp stakeCredential → chặn, nêu van #4 chưa đo", () => {
    const found = discoverPlatforms(
      [{ ...entryUtxo(mkEntry("PhoenixKey")), scriptHash: REGISTRY_HASH }],
      BEACON, { registryScriptHash: REGISTRY_HASH },
    );
    const r = safeToRouteFees(found[0]!, okCustody);
    expect(r.ok).toBe(false);
    expect(r.reasons).toHaveLength(1);
    expect(r.reasons[0]).toMatch(/CHƯA ĐO van #4/);
  });

  it("hồ sơ ở biến thể stake hoặc ở script lạ → chặn, chỉ nêu đúng van đó", () => {
    const at = (u: Partial<QueryUtxo>) => safeToRouteFees(discoverPlatforms(
      [{ ...entryUtxo(mkEntry("PhoenixKey")), ...u }], BEACON, { registryScriptHash: REGISTRY_HASH },
    )[0]!, okCustody).reasons;
    const staked = at({ scriptHash: REGISTRY_HASH, stakeCredential: "ee".repeat(28) });
    expect(staked).toHaveLength(1);
    expect(staked[0]).toMatch(/BIẾN THỂ STAKE/);
    const foreign = at({ scriptHash: "de".repeat(28), stakeCredential: null });
    expect(foreign).toHaveLength(1);
    expect(foreign[0]).toMatch(/van #3/);
  });
});

describe("compareEntryWithCustodyDatum — hồ sơ là bản sao, kho là chuẩn (PK7)", () => {
  const LAMP = "1a".repeat(28);
  const MAGIC = { policy: "2b".repeat(28), name: asciiToHex("MAGIC") };
  const ADA = { policy: "", name: "" };
  const entry: PlatformEntry = { ...mkEntry("PhoenixKey"), accepted_assets: [ADA, MAGIC] };
  const utxo: QueryUtxo = {
    assets: { lovelace: 2_000_000n, [SEED_POLICY + entry.instance_id]: 1n },
    scriptHash: CUSTODY_HASH,
    datum: "d87980",
  };
  const datum: ComparableCustodyDatum = {
    lamp_policy: LAMP, instance_id: entry.instance_id, accepted_assets: [ADA, MAGIC], cut_bps: 300n,
  };
  const compare = (
    e: Partial<PlatformEntry>, d: Partial<ComparableCustodyDatum>,
    opts?: { lampPolicy?: string; lampAssetName?: string },
  ) => compareEntryWithCustodyDatum(
    { ...entry, ...e }, utxo, () => ({ ...datum, ...d }), { lampPolicy: LAMP, ...opts },
  );

  it("khớp, kể cả khi khác thứ tự và khác hoa thường → ok, trả giá trị của kho", () => {
    const accepted = [{ policy: MAGIC.policy.toUpperCase(), name: MAGIC.name.toUpperCase() }, ADA];
    const r = compare({}, { accepted_assets: accepted });
    expect(r.reasons).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.custody!.cut_bps).toBe(300n);
  });

  it("giải mã đúng datum của UTxO kho đã đối soát", () => {
    const seen: string[] = [];
    compareEntryWithCustodyDatum(entry, utxo, (cbor) => { seen.push(cbor); return datum; });
    expect(seen).toEqual(["d87980"]);
  });

  it("lệch cut_bps và lệch hai chiều ở accepted_assets → nêu đủ cả ba", () => {
    const other = { policy: "3c".repeat(28), name: "" };
    const r = compare({}, { cut_bps: 500n, accepted_assets: [ADA, other] });
    expect(r.ok).toBe(false);
    expect(r.reasons).toHaveLength(3);
    expect(r.reasons[0]).toMatch(/hồ sơ 300, kho 500/);
    expect(r.reasons[1]).toMatch(/2b2b.*kho KHÔNG nhận/);
    expect(r.reasons[2]).toMatch(/3c3c.*hồ sơ không kê/);
    expect(r.custody!.cut_bps).toBe(500n);
  });

  it("hồ sơ kê LAMP, kho không kê: đúng token thì khớp, thiếu tên hoặc sai tên thì không", () => {
    const withLamp = { accepted_assets: [ADA, MAGIC, { policy: LAMP, name: LAMP_NAME }] };
    expect(compare(withLamp, {}, { lampAssetName: LAMP_NAME }).ok).toBe(true);
    const unnamed = compare(withLamp, {});
    expect(unnamed.ok).toBe(false);
    expect(unnamed.reasons[0]).toMatch(/chưa đo được/);
    const wrong = compare(withLamp, {}, { lampAssetName: asciiToHex("OTHER") });
    expect(wrong.ok).toBe(false);
    expect(wrong.reasons[0]).toMatch(/kho KHÔNG nhận/);
  });

  it("lampAssetName rỗng là chưa đo, kể cả khi hồ sơ hoặc kho kê token tên rỗng dưới policy LAMP", () => {
    const nameless = { accepted_assets: [ADA, MAGIC, { policy: LAMP, name: "" }] };
    for (const r of [
      compare(nameless, {}, { lampAssetName: "" }), compare({}, nameless, { lampAssetName: "" }),
    ]) {
      expect(r.ok).toBe(false);
      expect(r.reasons[0]).toMatch(/chưa đo được/);
    }
  });

  it.each([
    ["accepted_assets", undefined], ["accepted_assets", [{ policy: "" }]],
    ["cut_bps", 300], ["lamp_policy", undefined], ["instance_id", undefined],
  ])("bộ giải mã trả %s hỏng (%j) → từ chối như giải mã hỏng, không ném", (field, value) => {
    const r = compare({}, { [field]: value } as unknown as Partial<ComparableCustodyDatum>);
    expect(r.ok).toBe(false);
    expect(r.reasons[0]).toMatch(/không giải mã được datum kho/);
    expect(r.custody).toBeUndefined();
  });

  it("kho kê LAMP tường minh, hồ sơ không kê: cho kết quả như kho nhận LAMP ngầm", () => {
    const withLamp = { accepted_assets: [ADA, MAGIC, { policy: LAMP, name: LAMP_NAME }] };
    expect(compare({}, withLamp, { lampAssetName: LAMP_NAME }).ok).toBe(true);
    expect(compare({}, withLamp).reasons[0]).toMatch(/chưa đo được/);
    expect(compare({}, withLamp, { lampAssetName: asciiToHex("OTHER") }).reasons[0]).toMatch(/hồ sơ không kê/);
  });

  it("kho và hồ sơ cùng kê LAMP giả → lệch, dù hai danh sách trùng khít", () => {
    const FAKE = "4d".repeat(28);
    const both = { accepted_assets: [ADA, { policy: FAKE, name: LAMP_NAME }] };
    const r = compare(both, { ...both, lamp_policy: FAKE }, { lampAssetName: LAMP_NAME });
    expect(r.ok).toBe(false);
    expect(r.reasons).toHaveLength(1);
    expect(r.reasons[0]).toMatch(/kho khai 4d4d.*LAMP của mạng là 1a1a/);
    expect(r.custody).toBeUndefined();
  });

  it("thiếu lampPolicy của mạng, hoặc sai dạng → chưa đo, không cho qua", () => {
    const missing = /chưa cấp lampPolicy/;
    const malformed = /lampPolicy cấp vào .* không phải 28 byte hex/;
    const results = [
      [compareEntryWithCustodyDatum(entry, utxo, () => datum), missing],
      [compare({}, {}, { lampPolicy: "" }), missing],
      [compare({}, {}, { lampPolicy: "1a" }), malformed],
      [compare({}, {}, { lampPolicy: "zz".repeat(28) }), malformed],
    ] as const;
    for (const [r, reason] of results) {
      expect(r.ok).toBe(false);
      expect(r.reasons).toHaveLength(1);
      expect(r.reasons[0]).toMatch(reason);
      expect(r.custody).toBeUndefined();
    }
  });

  it("lampPolicy viết hoa, có 0x hoặc 0X vẫn khớp", () => {
    for (const prefix of ["", "0x", "0X"]) {
      expect(compare({}, {}, { lampPolicy: prefix + LAMP.toUpperCase() }).ok).toBe(true);
    }
  });

  it("chưa đo được lamp_policy vẫn báo tài sản lệch, nhưng không phán dòng LAMP", () => {
    const r = compare(
      { accepted_assets: [ADA, MAGIC, { policy: LAMP, name: LAMP_NAME }, { policy: "3c".repeat(28), name: "" }] },
      {}, { lampPolicy: "" },
    );
    expect(r.reasons).toHaveLength(2);
    expect(r.reasons[0]).toMatch(/^lamp_policy/);
    expect(r.reasons[1]).toMatch(/3c3c.*kho KHÔNG nhận/);
    expect(r.custody).toBeUndefined();
  });

  it("hồ sơ kê trùng một tài sản, lệch hoa thường → báo; kho kê trùng thì không", () => {
    const twice = { accepted_assets: [ADA, MAGIC, { policy: MAGIC.policy.toUpperCase(), name: MAGIC.name }] };
    const r = compare(twice, {});
    expect(r.reasons).toHaveLength(1);
    expect(r.reasons[0]).toMatch(/2b2b.*hồ sơ kê trùng/);
    expect(compare({}, twice).ok).toBe(true);
  });

  it("lamp_policy sai vẫn báo cả cut_bps lệch", () => {
    for (const r of [
      compare({}, { cut_bps: 500n }, { lampPolicy: "" }),
      compare({}, { cut_bps: 500n, lamp_policy: "4d".repeat(28) }),
    ]) {
      expect(r.custody).toBeUndefined();
      expect(r.reasons).toHaveLength(2);
      expect(r.reasons[0]).toMatch(/^cut_bps/);
      expect(r.reasons[1]).toMatch(/^lamp_policy/);
    }
  });

  it("policy rỗng mà tên khác rỗng không được coi là ADA", () => {
    const r = compare({ accepted_assets: [{ policy: "", name: "ff" }, MAGIC] }, {});
    expect(r.ok).toBe(false);
    expect(r.reasons).toHaveLength(2);
  });

  it("sai kho → từ chối và KHÔNG gọi bộ giải mã", () => {
    let called = false;
    const r = compareEntryWithCustodyDatum(
      entry, { ...utxo, scriptHash: "de".repeat(28) }, () => { called = true; return datum; },
    );
    expect(r.ok).toBe(false);
    expect(r.custody).toBeUndefined();
    expect(called).toBe(false);
  });

  it("thiếu datum, giải mã hỏng, instance_id lệch → từ chối, không trả giá trị kho", () => {
    const { datum: _omitted, ...bare } = utxo;
    const missing = compareEntryWithCustodyDatum(entry, bare, () => datum);
    const broken = compareEntryWithCustodyDatum(entry, utxo, () => { throw new Error("TDATUM-1"); });
    const swapped = compare({}, { instance_id: asciiToHex("khac") });
    for (const [r, reason] of [
      [missing, /datum trống/], [broken, /TDATUM-1/], [swapped, /instance_id/],
    ] as const) {
      expect(r.ok).toBe(false);
      expect(r.reasons[0]).toMatch(reason);
      expect(r.custody).toBeUndefined();
    }
  });
});

// Mẫu CBOR do bộ kiểm Aiken của Treasury ghim (LAMP `b86dae86`, Treasury/tests/fixtures/custody-shard-vectors.json).
// Bộ giải mã ở đây viết riêng theo thứ tự trường của mẫu, không nhập SDK Treasury.
describe("compareEntryWithCustodyDatum — kho đời asset-shards", () => {
  const fixture = JSON.parse(
    readFileSync(new URL("./fixtures/custody-shard-vectors.json", import.meta.url), "utf8"),
  ) as { inputs: Record<string, string>; vectors: Record<string, string> };
  const pick = (from: Record<string, string>, key: string): string => {
    const value = from[key];
    if (value === undefined) throw new Error(`mẫu thiếu ${key}`);
    return value;
  };
  const VAULT = pick(fixture.inputs, "seedPolicy");
  const INSTANCE = pick(fixture.inputs, "instanceId");
  const TOKEN = { policy: pick(fixture.inputs, "assetPolicy"), name: pick(fixture.inputs, "assetName") };
  const ADA = { policy: "", name: "" };
  const LAMP = "33".repeat(28);
  const SHARD_HASH = "9e".repeat(28);
  const OTHER_VAULT = "77".repeat(28);

  type Fields = Constr<Data>["fields"];
  const fieldsOf = (cbor: string): Fields => (Data.from(cbor) as Constr<Data>).fields;
  const assetOf = (d: Data): AssetKey => {
    const [policy, name] = (d as Constr<Data>).fields as [string, string];
    return { policy, name };
  };
  const decodeVault = (cbor: string): ComparableCustodyDatum => {
    const f = fieldsOf(cbor);
    if (f.length !== 11 && f.length !== 12) throw new Error(`datum kho ${f.length} trường`);
    return {
      lamp_policy: f[0] as string, instance_id: f[1] as string,
      accepted_assets: (f[2] as Data[]).map(assetOf), cut_bps: f[4] as bigint,
      next_shard_index: f.length === 12 ? f[11] as bigint : null,
    };
  };
  const decodeShardDatum = (cbor: string): ShardDatum => {
    const f = fieldsOf(cbor);
    if (f.length !== 8) throw new Error(`datum shard ${f.length} trường`);
    return {
      seed_policy: f[0] as string, instance_id: f[1] as string,
      shard_index: f[2] as bigint, asset: assetOf(f[3]!),
    };
  };
  const withFields = (cbor: string, changes: Record<number, Data>): string =>
    Data.to(new Constr(0, fieldsOf(cbor).map((v, i) => changes[i] ?? v)));

  const entry: PlatformEntry = {
    ...mkEntry("PhoenixKey"), seed_policy: VAULT, custody_hash: VAULT, instance_id: INSTANCE,
    cut_bps: 1000n, accepted_assets: [ADA, TOKEN],
  };
  const vault = (datum = pick(fixture.vectors, "custody_datum")): QueryUtxo => ({
    assets: { lovelace: 9_000_000n, [VAULT + INSTANCE]: 1n }, scriptHash: VAULT, datum,
  });
  /** Kho đã mở đúng `n` shard. */
  const opened = (n: bigint) => vault(withFields(pick(fixture.vectors, "custody_datum"), { 11: n }));
  const shardName = (seed: string, index: bigint) => seed + index.toString(16).padStart(8, "0");
  const shard = (index: bigint, asset: AssetKey = TOKEN, o: Partial<QueryUtxo> = {}, changes: Record<number, Data> = {}): QueryUtxo => ({
    assets: { lovelace: 2_000_000n, [SHARD_HASH + shardName(VAULT, index)]: 1n },
    scriptHash: SHARD_HASH, txHash: "a1".repeat(32), outputIndex: Number(index),
    datum: withFields(pick(fixture.vectors, "shard_datum"), {
      2: index, 3: new Constr(0, [asset.policy, asset.name]), ...changes,
    }),
    ...o,
  });
  const compare = (
    custodyUtxo: QueryUtxo, utxos: QueryUtxo[] | undefined, o: Partial<ShardSource> = {}, e: Partial<PlatformEntry> = {},
  ) => compareEntryWithCustodyDatum({ ...entry, ...e }, custodyUtxo, decodeVault, {
    lampPolicy: LAMP, lampAssetName: LAMP_NAME,
    ...(utxos === undefined ? {} : { shards: { scriptHash: SHARD_HASH, utxos, decodeShardDatum, ...o } }),
  });

  it("tên NFT trong mẫu của Treasury = seed_policy ‖ index 4 byte big-endian", () => {
    expect(pick(fixture.vectors, "shard_name")).toBe(shardName(VAULT, 0x102n));
  });

  it("đúng byte mẫu: kho 4 shard, shard 3 còn sống, ba shard kia đã đóng → khớp", () => {
    const datum = pick(fixture.vectors, "shard_datum");
    const r = compare(vault(), [shard(3n, TOKEN, { datum })], { closedIndexes: [0n, 1n, 2n] });
    expect(r.reasons).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.custody!.accepted_assets).toEqual([ADA]);
    expect(r.shards!.map((s) => [s.index, s.asset])).toEqual([[3n, TOKEN]]);
  });

  it("kho đời single-utxo, datum 11 trường: so như cũ, không đòi shards", () => {
    const f = fieldsOf(pick(fixture.vectors, "custody_datum")).slice(0, 11);
    f[2] = [ADA, TOKEN].map((a) => new Constr(0, [a.policy, a.name]));
    const r = compare(vault(Data.to(new Constr(0, f))), undefined);
    expect(r.reasons).toEqual([]);
    expect(r.shards).toBeUndefined();
  });

  it("kho mới chưa mở shard: chỉ ADA và LAMP, không cần shards", () => {
    const listed = { accepted_assets: [ADA, { policy: LAMP, name: LAMP_NAME }] };
    const r = compare(opened(0n), undefined, {}, listed);
    expect(r.reasons).toEqual([]);
    expect(r.shards).toEqual([]);
    expect(compare(opened(0n), undefined).reasons[0]).toMatch(/kho KHÔNG nhận/);
  });

  it("nhiều shard đưa vào lộn xộn, hai shard cùng tài sản → khớp, trả ra sắp theo index", () => {
    const second = { policy: "2c".repeat(28), name: "" };
    const r = compare(opened(3n), [shard(2n), shard(0n, second), shard(1n)], {}, { accepted_assets: [second, TOKEN, ADA] });
    expect(r.reasons).toEqual([]);
    expect(r.shards!.map((s) => s.index)).toEqual([0n, 1n, 2n]);
  });

  it("bộ giải mã trả hex hoa: tài sản của shard trả ra đã chuẩn hoá, so chuỗi được với hồ sơ", () => {
    const upper = (cbor: string): ShardDatum => {
      const d = decodeShardDatum(cbor);
      return { ...d, asset: { policy: d.asset.policy.toUpperCase(), name: d.asset.name.toUpperCase() } };
    };
    const token = { policy: "2c".repeat(28), name: "abcd" };
    const r = compare(opened(1n), [shard(0n, token)], { decodeShardDatum: upper }, { accepted_assets: [ADA, token] });
    expect(r.reasons).toEqual([]);
    expect(r.shards![0]!.asset).toEqual(token);
  });

  it("đọc sót shard → chỉ báo chưa đủ shard, không báo kho từ chối tài sản có thể nằm ở đó", () => {
    const missing = [expect.stringMatching(/thiếu 1 shard \(index 0\)/)];
    expect(compare(opened(1n), []).reasons).toEqual(missing);
    expect(compare(opened(1n), undefined).reasons).toEqual([expect.stringMatching(/chưa cấp shards/)]);
    // Đủ shard thì lại kết luận được.
    expect(compare(opened(1n), [], { closedIndexes: [0n] }).reasons)
      .toEqual([expect.stringMatching(/kho KHÔNG nhận/)]);
    // Chiều ngược không phụ thuộc shard chưa đọc: tài sản đã thấy ở kho mà hồ sơ không kê vẫn là lệch.
    expect(compare(opened(2n), [shard(0n)], {}, { accepted_assets: [ADA] }).reasons)
      .toEqual([expect.stringMatching(/thiếu 1 shard \(index 1\)/), expect.stringMatching(/kho nhận, hồ sơ không kê/)]);
  });

  it("shard giữ tài sản mà hồ sơ không kê → lệch", () => {
    const r = compare(opened(1n), [shard(0n)], {}, { accepted_assets: [ADA] });
    expect(r.reasons).toEqual([expect.stringMatching(/kho nhận, hồ sơ không kê/)]);
  });

  // Ca tấn công: ai cũng gửi được UTxO tới địa chỉ custody_shard với datum tự khai là shard của kho.
  it.each<[string, Record<string, bigint>]>([
    ["không NFT nào", { lovelace: 2_000_000n }],
    ["NFT đúng tên nhưng policy khác", { ["de".repeat(28) + shardName(VAULT, 0n)]: 1n }],
    ["NFT mang seed_policy của kho khác", { [SHARD_HASH + shardName(OTHER_VAULT, 0n)]: 1n }],
    ["seed_policy lệch byte cuối", { [SHARD_HASH + shardName(`${VAULT.slice(0, 54)}12`, 0n)]: 1n }],
  ])("shard giả, datum tự khai đúng kho, %s → tài sản KHÔNG được tính", (_label, assets) => {
    const fake = shard(0n, TOKEN, { assets });
    const r = compare(opened(0n), [fake]);
    expect(r.ok).toBe(false);
    expect(r.reasons).toEqual([expect.stringMatching(/hồ sơ kê, kho KHÔNG nhận/)]);
    expect(r.shards).toEqual([]);

    const masking = compare(opened(1n), [fake]);
    expect(masking.ok).toBe(false);
    expect(masking.reasons[0]).toMatch(/thiếu 1 shard \(index 0\)/);
  });

  it("rác và shard của kho khác ở cùng địa chỉ không làm hỏng phép so", () => {
    const r = compare(opened(1n), [
      { assets: { lovelace: 1n }, scriptHash: SHARD_HASH },
      { assets: { [SHARD_HASH + shardName(OTHER_VAULT, 0n)]: 1n }, scriptHash: SHARD_HASH, datum: "ff" },
      shard(0n),
    ]);
    expect(r.reasons).toEqual([]);
  });

  const twoNfts = { [SHARD_HASH + shardName(VAULT, 0n)]: 1n, [SHARD_HASH + shardName(VAULT, 1n)]: 1n };
  it.each<[string, QueryUtxo, RegExp]>([
    ["số lượng 2", shard(0n, TOKEN, { assets: { [SHARD_HASH + shardName(VAULT, 0n)]: 2n } }), /số lượng 1/],
    ["hai NFT trong một UTxO", shard(0n, TOKEN, { assets: twoNfts }), /phải đúng một/],
    ["tên thiếu phần index", shard(0n, TOKEN, { assets: { [SHARD_HASH + VAULT]: 1n } }), /tên 32 byte/],
    ["nằm ở script khác", shard(0n, TOKEN, { scriptHash: "de".repeat(28) }), /nằm ở script dede/],
    ["datum trống", shard(0n, TOKEN, { datum: "" }), /datum trống/],
    ["datum không giải mã được", shard(0n, TOKEN, { datum: "d87980" }), /không giải mã được datum: datum shard 0 trường/],
    ["datum khai kho khác", shard(0n, TOKEN, {}, { 0: OTHER_VAULT }), /datum khai \(7777/],
    ["datum khai instance khác", shard(0n, TOKEN, {}, { 1: "abce" }), /datum khai .*abce/],
    ["datum khai index khác", shard(0n, TOKEN, {}, { 2: 5n }), /datum khai .*NFT là shard 0/],
  ])("mang NFT của kho nhưng %s → báo và không tính", (_label, utxo, reason) => {
    const r = compare(opened(1n), [utxo]);
    expect(r.ok).toBe(false);
    expect(r.reasons[0]).toMatch(reason);
    expect(r.shards).toEqual([]);
  });

  it("index kho chưa mở, và trùng index → báo", () => {
    expect(compare(opened(1n), [shard(0n), shard(1n)]).reasons).toEqual([expect.stringMatching(/index 1 chưa được kho mở/)]);
    expect(compare(opened(1n), [shard(0n), shard(0n)]).reasons).toEqual([expect.stringMatching(/trùng index 0/)]);
  });

  it("thiếu shards, thiếu index, scriptHash sai dạng → chưa đo, không cho qua", () => {
    expect(compare(opened(1n), undefined).reasons[0]).toMatch(/đã mở 1 shard nhưng chưa cấp shards/);
    expect(compare(opened(1n), [shard(0n)], { scriptHash: "9e" }).reasons[0]).toMatch(/shards\.scriptHash không phải/);
    const r = compare(opened(9n), [shard(1n)]);
    expect(r.ok).toBe(false);
    expect(r.reasons).toEqual([expect.stringMatching(/thiếu 8 shard \(index 0, 2, 3, 4, 5, …\)/)]);
  });

  it("closedIndexes sai: NFT vẫn còn, hoặc index chưa mở → báo", () => {
    expect(compare(opened(1n), [shard(0n)], { closedIndexes: [0n] }).reasons[0]).toMatch(/NFT vẫn còn/);
    expect(compare(opened(1n), [shard(0n)], { closedIndexes: [7n] }).reasons[0]).toMatch(/kho chưa mở/);
  });

  it("next_shard_index khổng lồ hoặc âm không treo, chỉ báo", () => {
    expect(compare(opened(10n ** 18n), []).reasons[0]).toMatch(/thiếu 1000000000000000000 shard/);
    expect(compare(opened(-1n), []).reasons[0]).toMatch(/âm/);
  });

  it("lamp_policy sai thì không trả shards", () => {
    const r = compareEntryWithCustodyDatum(entry, opened(1n), decodeVault, {
      lampPolicy: "4d".repeat(28), shards: { scriptHash: SHARD_HASH, utxos: [shard(0n)], decodeShardDatum },
    });
    expect(r.ok).toBe(false);
    expect(r.shards).toBeUndefined();
  });
});
