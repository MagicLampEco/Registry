// Registry · quét sổ theo policy từ utxos[] thuần (không cần chain thật) + BỐN VAN trước khi
// route phí: đối soát kho thật, tìm định danh trùng, cảnh báo hồ sơ ở script lạ.

import { describe, it, expect } from "vitest";
import {
  discoverPlatforms, scanRegistry, filterByStatus, findPlatform, platformNftPresent,
  findDuplicatePlatformIds, verifyEntryAgainstCustody, safeToRouteFees,
  compareEntryWithCustodyDatum, type ComparableCustodyDatum, type QueryUtxo,
} from "../offchain/src/registryQuery.js";
import { planRegister } from "../offchain/src/registrationBuilder.js";
import { platformEntryToCbor } from "../offchain/src/registryDatum.js";
import type { PlatformEntry } from "../offchain/src/types.js";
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
    const results = [
      compareEntryWithCustodyDatum(entry, utxo, () => datum),
      ...["", "1a", "zz".repeat(28)].map((lampPolicy) => compare({}, {}, { lampPolicy })),
    ];
    for (const r of results) {
      expect(r.ok).toBe(false);
      expect(r.reasons).toHaveLength(1);
      expect(r.reasons[0]).toMatch(/chưa cấp lampPolicy/);
      expect(r.custody).toBeUndefined();
    }
  });

  it("lampPolicy viết hoa, có 0x hoặc 0X vẫn khớp", () => {
    for (const prefix of ["", "0x", "0X"]) {
      expect(compare({}, {}, { lampPolicy: prefix + LAMP.toUpperCase() }).ok).toBe(true);
    }
  });

  it("dừng ở lamp_policy vẫn báo cả cut_bps lệch", () => {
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
