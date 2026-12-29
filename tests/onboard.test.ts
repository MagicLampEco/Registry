// Registry · onboard 2 bước + TIÊM PHỤ THUỘC (hướng B).
//
// Điểm cốt lõi của bộ test này: nó chạy xanh mà KHÔNG cần repo LAMP có mặt trên đĩa. Hàm dựng
// kho đi vào bằng tham số (`planSeed`), không bằng đường dẫn nhập.

import { describe, it, expect } from "vitest";
import { custodyGenesisDatumFor, onboardPlatform } from "../offchain/src/onboard.js";
import { entryWellFormed } from "../offchain/src/registrationBuilder.js";
import { fakePlanSeed } from "./helpers/fakePlanSeed.js";
import { phoenixKeyConfig } from "../examples/phoenixkey.js";
import { oriLifeConfig } from "../examples/orilife.js";
import { exampleConfig, makeExamplePriceFn } from "../examples/_template.js";
import { eventToCollectItem } from "../offchain/src/collectAdapter.js";
import { ADA, asciiToHex, LAMP_NAME, lampNameFor, TLAMP_NAME } from "../offchain/src/encoding.js";
import { MS_PER_TIME_BUCKET } from "../offchain/src/types.js";

const seedPolicy = "56".repeat(28);
const LAMP_POLICY = "ab".repeat(28);

const cfg = phoenixKeyConfig({
  appSigner: { kind: "VerificationKey" as const, hash: "ab".repeat(28) },
  lampPolicy: "ab".repeat(28),
  lampName: TLAMP_NAME,
  registryAuthority: "ef".repeat(28),
  msPerEpoch: MS_PER_TIME_BUCKET,
  reservedMinAda: 2_000_000n,
  genesisRef: { transaction_id: "ff".repeat(32), output_index: 0n },
});

/**
 * BỘ BA script. `registryAuthority` PHẢI khớp `config.registryAuthority` — ONBOARD-AUTH ném
 * TRƯỚC bước seed nếu lệch, nên nó phải suy từ chính config chứ không gõ lại một hằng số.
 */
const scriptsFor = (config: typeof cfg) => ({
  registryAuthority: config.registryAuthority,
  registryHash:      "77".repeat(28),
  beaconPolicy:      "12".repeat(28),
});

const onboardArgs = (config: typeof cfg) => ({
  config,
  planSeed: fakePlanSeed,
  scripts: scriptsFor(config),
  custodyHash:  seedPolicy,   // script kho vừa giữ kho vừa đúc NFT của kho
  custodyGeneration: "single-utxo" as const,
  custodyPointerPolicy: "9a".repeat(28),
  lampPolicy: LAMP_POLICY,
  lampName: TLAMP_NAME,
  seedPolicy,
  createdEpoch: 7n,
  // R-EPOCH nay VÔ ĐIỀU KIỆN và được chuyển tiếp vô điều kiện xuống planRegister.
  timeBucketWindow: { from: 7n, to: 7n },
  // R-GOVLIVE: bước 2 (đăng ký) chỉ hợp lệ khi cổng quản trị của platform chạy thật trong
  // chính tx đó. `config.governanceRef` là placeholder của examples/ nên proof bám theo nó.
  governanceProof: { spends: [{ scriptHash: config.governanceRef }] },
});

/** ADA rồi tới n-1 token khác nhau, không cái nào mang tên LAMP. */
const manyAssets = (n: number) => [
  ADA, ...Array.from({ length: n - 1 }, (_, i) => ({ policy: "cd".repeat(28), name: (i + 16).toString(16) })),
];
const manyBuckets = (n: number) => Array.from({ length: n }, (_, i) => ({ id: BigInt(i), label: `b${i}` }));
const manyLines = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ bucket_id: BigInt(i), policy: "", name: "", amount: 1n }));

describe("onboardPlatform — 2 bước", () => {
  it("trả seed + register; hồ sơ well-formed v2; kho mang NFT authenticity", () => {
    const plan = onboardPlatform(onboardArgs(cfg));

    expect(plan.seed.datum.consumed_proposals).toEqual([]);
    expect(plan.seed.custodyValue[`${seedPolicy}|${cfg.instanceId}`]).toBe(1n);

    expect(entryWellFormed(plan.register.entry)).toBe(true);
    expect(plan.register.entry.spec_version).toBe(2n);
    expect(plan.register.entry.beacon_policy).toBe("12".repeat(28));
    expect(plan.register.entry.platform_id).toBe(asciiToHex("PhoenixKey"));
  });

  it("hai con trỏ khác nhau: kho giữ policy NFT con trỏ, hồ sơ giữ cổng đồng thuận", () => {
    const plan = onboardPlatform(onboardArgs(cfg));
    expect(plan.seed.datum.governance_ref).toBe("9a".repeat(28));
    expect(plan.register.entry.governance_ref).toBe(cfg.governanceRef.toLowerCase());
  });

  it.each([
    ["rỗng", ""],
    ["27 byte", "9a".repeat(27)],
    ["trùng cổng đồng thuận của hồ sơ", cfg.governanceRef],
    ["trùng cổng đồng thuận, viết hoa", cfg.governanceRef.toUpperCase()],
    ["trùng custodyHash và seedPolicy", seedPolicy],
    ["trùng registryHash", scriptsFor(cfg).registryHash],
    ["trùng beaconPolicy", scriptsFor(cfg).beaconPolicy],
    ["trùng lampPolicy", LAMP_POLICY],
  ])("ONBOARD-POINTER: con trỏ kho %s → ném TRƯỚC khi gọi planSeed", (_label, pointer) => {
    let called = false;
    expect(() => onboardPlatform({
      ...onboardArgs(cfg),
      custodyPointerPolicy: pointer,
      planSeed: (...args) => { called = true; return fakePlanSeed(...args); },
    })).toThrow(/ONBOARD-POINTER/);
    expect(called).toBe(false);
  });

  it("ONBOARD-POINTER: con trỏ kho trùng app_signer dạng Script → ném; dạng khoá trùng byte thì không", () => {
    const hash = "9a".repeat(28);   // = custodyPointerPolicy của onboardArgs
    let called = false;
    const planSeed: typeof fakePlanSeed = (...args) => { called = true; return fakePlanSeed(...args); };
    const asScript = { ...cfg, appSigner: { kind: "Script" as const, hash: hash.toUpperCase() } };
    expect(() => onboardPlatform({ ...onboardArgs(asScript), planSeed }))
      .toThrow(/ONBOARD-POINTER: custodyPointerPolicy == config\.appSigner/);
    expect(called).toBe(false);

    const asKey = { ...cfg, appSigner: { kind: "VerificationKey" as const, hash } };
    expect(() => onboardPlatform({ ...onboardArgs(asKey), planSeed })).not.toThrow();
    expect(called).toBe(true);
  });

  // Datum đưa vào planSeed phải đủ trường của kho Treasury hiện hành. Thiếu lamp_policy thì
  // planSeed thật ném SEED-007; bản giả từng không đòi nên bộ kiểm xanh trong khi đường thật hỏng.
  it("datum kho mang lamp_policy, buckets đã sắp thứ tự, spend_policy và stake rỗng", () => {
    let received: Parameters<typeof fakePlanSeed>[0] | undefined;
    const reversed = { ...cfg, buckets: [...cfg.buckets].reverse() };
    onboardPlatform({
      ...onboardArgs(reversed),
      lampPolicy: LAMP_POLICY.toUpperCase(),
      planSeed: (...args) => { received = args[0]; return fakePlanSeed(...args); },
    });
    expect(Object.keys(received!).sort()).toEqual([
      "accepted_assets", "buckets", "consumed_proposals", "cut_bps", "epoch", "governance_ref",
      "instance_id", "lamp_policy", "ledger", "next_shard_index", "spend_policy", "stake",
    ]);
    expect(received!.lamp_policy).toBe(LAMP_POLICY);
    const ids = cfg.buckets.map((b) => b.id).sort((a, b) => Number(a - b));
    expect(ids.length).toBeGreaterThan(1);
    expect(received!.buckets).toEqual(ids);
    expect(received!.spend_policy).toBeNull();
    expect(received!.stake).toBeNull();
  });

  // Kho đếm cửa sổ từ gốc riêng của mạng, Registry đếm từ mốc Unix. Ghi created_epoch vào datum kho
  // thì luật "cửa sổ hiện tại >= datum.epoch" của kho trượt hàng chục năm.
  it.each([
    ["Preprod", 1_654_041_600_000n],
    ["Mainnet", 1_506_203_091_000n],
  ])("epoch của datum kho không vượt cửa sổ hiện tại của kho trên %s", (_net, windowOriginMs) => {
    const nowMs = 1_798_329_600_000n;   // 2026-12-27T00:00:00Z
    const createdEpoch = nowMs / MS_PER_TIME_BUCKET;
    const custodyWindow = (nowMs - windowOriginMs) / MS_PER_TIME_BUCKET;
    const plan = onboardPlatform({
      ...onboardArgs(cfg), createdEpoch, timeBucketWindow: { from: createdEpoch, to: createdEpoch },
    });
    expect(createdEpoch).toBeGreaterThan(custodyWindow);
    expect(plan.register.entry.created_epoch).toBe(createdEpoch);
    expect(plan.seed.datum.epoch).toBeLessThanOrEqual(custodyWindow);
  });

  it("datum để băm trùng datum kho gieo, kể cả khi sổ genesis chưa sắp và có dòng 0", () => {
    // Khoang 2 và 10: sắp theo chuỗi ra [10, 2], kho từ chối. Phải sắp theo số.
    const args = {
      ...onboardArgs(cfg),
      config: { ...cfg, buckets: [0n, 1n, 2n, 10n].map((id) => ({ id, label: `b${id}` })) },
      genesisLedger: [
        { bucket_id: 10n, policy: "", name: "", amount: 7n },
        { bucket_id: 2n, policy: "", name: "", amount: 5n },
        { bucket_id: 1n, policy: "", name: "", amount: 0n },
        { bucket_id: 0n, policy: "", name: "", amount: 3n },
      ],
    };
    const toHash = custodyGenesisDatumFor(args);
    expect(toHash.ledger.map((l) => l.bucket_id)).toEqual([0n, 2n, 10n]);
    expect(onboardPlatform(args).seed.datum).toEqual(toHash);
  });

  it("dòng sổ trong datum chỉ có bốn trường, bỏ thuộc tính lạ của bên gọi", () => {
    const line = { bucket_id: 0n, policy: "0x", name: "", amount: 3n, note: "x" };
    expect(custodyGenesisDatumFor({ ...onboardArgs(cfg), genesisLedger: [line] }).ledger)
      .toStrictEqual([{ bucket_id: 0n, policy: "", name: "", amount: 3n }]);
  });

  it("datum để băm ghi tài sản bằng hex chữ thường", () => {
    const acceptedAssets = [ADA, { policy: LAMP_POLICY.toUpperCase(), name: TLAMP_NAME.toUpperCase() }];
    const datum = custodyGenesisDatumFor({ ...onboardArgs(cfg), config: { ...cfg, acceptedAssets } });
    expect(datum.accepted_assets).toEqual([ADA, { policy: LAMP_POLICY, name: TLAMP_NAME }]);
  });

  it("datum để băm ghi instance_id bằng hex trần chữ thường, trùng hồ sơ", () => {
    for (const prefix of ["0x", "0X"]) {
      const config = { ...cfg, instanceId: `${prefix}${cfg.instanceId.toUpperCase()}` };
      const plan = onboardPlatform({ ...onboardArgs(cfg), config });
      expect(plan.seed.datum.instance_id).toBe(cfg.instanceId.toLowerCase());
      expect(plan.register.entry.instance_id).toBe(plan.seed.datum.instance_id);
    }
  });

  it("dòng sổ ghi ADA bằng 0x vẫn ra datum mang policy và tên rỗng", () => {
    const { ledger } = custodyGenesisDatumFor({
      ...onboardArgs(cfg), genesisLedger: [{ bucket_id: 0n, policy: "0x", name: "0x", amount: 1n }],
    });
    expect(ledger).toEqual([{ bucket_id: 0n, policy: "", name: "", amount: 1n }]);
  });

  // Trần dòng sổ gộp cả khoang lẫn tài sản: khoang × (tài sản khác LAMP + 1) + 2 <= 20.
  it.each([
    ["16 tài sản, 1 khoang (19 dòng)", 16, 1],
    ["2 tài sản, 6 khoang (20 dòng)", 2, 6],
    ["chỉ ADA, 9 khoang (20 dòng)", 1, 9],
  ])("đúng trần của kho thì qua: %s, cut_bps 0 và 10000, instance_id 32 byte", (_label, assets, buckets) => {
    for (const cutBps of [0n, 10_000n]) {
      const { datum } = onboardPlatform({
        ...onboardArgs({
          ...cfg, cutBps, instanceId: "ab".repeat(32), acceptedAssets: manyAssets(assets), buckets: manyBuckets(buckets),
        }),
        genesisLedger: manyLines(buckets),
      }).seed;
      expect([datum.accepted_assets.length, datum.ledger.length, datum.cut_bps]).toEqual([assets, buckets, cutBps]);
      expect(datum.next_shard_index).toBeNull();
    }
  });

  describe("kho đời asset-shards", () => {
    const token = { policy: "cd".repeat(28), name: "10" };
    const lamp = { policy: LAMP_POLICY, name: TLAMP_NAME };
    const sharded = (acceptedAssets: typeof cfg.acceptedAssets, buckets = 3) => ({
      ...onboardArgs({ ...cfg, acceptedAssets, buckets: manyBuckets(buckets) }),
      custodyGeneration: "asset-shards" as const,
    });

    it("két gốc chỉ kê ADA, hồ sơ giữ đủ; tài sản khác ADA và LAMP vào shardsToOpen", () => {
      const plan = onboardPlatform(sharded([ADA, lamp, token]));
      expect(plan.seed.datum.accepted_assets).toEqual([ADA]);
      expect(plan.seed.datum.next_shard_index).toBe(0n);
      expect(plan.register.entry.accepted_assets).toEqual([ADA, lamp, token]);
      expect(plan.shardsToOpen).toEqual([token]);
      expect(plan.summary).toMatch(/mở shard cho 1 tài sản/);
    });

    it("chỉ ADA và LAMP: không phải mở shard; đời single-utxo không bao giờ phải mở", () => {
      const plan = onboardPlatform(sharded([ADA, lamp]));
      expect(plan.shardsToOpen).toEqual([]);
      expect(plan.summary).not.toMatch(/mở shard/);
      expect(onboardPlatform({ ...sharded([ADA, token]), custodyGeneration: "single-utxo" }).shardsToOpen).toEqual([]);
    });

    it("số tài sản không ăn vào trần của két gốc; 9 khoang qua, 10 khoang ném", () => {
      expect(onboardPlatform(sharded(manyAssets(17), 9)).shardsToOpen).toHaveLength(16);
      expect(() => onboardPlatform(sharded(manyAssets(17), 10))).toThrow(/ONBOARD-LINES: 10 khoang × 2 .* = 22 /);
    });

    it("hồ sơ không kê ADA → ném, vì két gốc luôn nhận ADA", () => {
      expect(() => onboardPlatform(sharded([token]))).toThrow(/ONBOARD-ASSETS: két gốc/);
    });
  });

  it("lampNameFor: Mainnet một tên, hai testnet một tên, mạng lạ thì ném", () => {
    expect(lampNameFor("Mainnet")).toBe("0014df104c414d50");
    expect(lampNameFor("Preprod")).toBe("0014df10744c414d50");
    expect(lampNameFor("Preview")).toBe("0014df10744c414d50");
    expect(() => lampNameFor("Custom")).toThrow(/LAMP-NAME/);
  });

  it("custodyHash trùng seedPolicy, như kho Treasury thật, dựng được cả hai bước, kể cả lệch hoa thường", () => {
    const { entry } = onboardPlatform({ ...onboardArgs(cfg), custodyHash: seedPolicy.toUpperCase() }).register;
    expect(entry.custody_hash).toBe(seedPolicy);
    expect(entry.seed_policy).toBe(seedPolicy);
  });

  it("custodyGenesisDatumFor trả đúng datum mà planSeed nhận, không phụ thuộc giờ đăng ký", () => {
    const args = onboardArgs({ ...cfg, buckets: [...cfg.buckets].reverse() });
    const before = custodyGenesisDatumFor(args);
    let received: unknown;
    onboardPlatform({
      ...args, createdEpoch: 9n, timeBucketWindow: { from: 9n, to: 9n },
      planSeed: (...a) => { received = a[0]; return fakePlanSeed(...a); },
    });
    expect(received).toEqual(before);
  });

  it.each<[string, RegExp, object]>([
    ["LAMP kê dưới policy khác lampPolicy", /ONBOARD-LAMP: config\.acceptedAssets/, { lampPolicy: "ac".repeat(28) }],
    ...[LAMP_NAME, TLAMP_NAME, asciiToHex("LAMP"), asciiToHex("tLAMP")].map((name) => [
      `token tên ${name} dưới policy lạ`, /ONBOARD-LAMP: config\.acceptedAssets kê LAMP/,
      { config: { ...cfg, acceptedAssets: [{ policy: "ac".repeat(28), name }] } },
    ] as [string, RegExp, object]),
    ["đúng lampPolicy mà tên thiếu nhãn CIP-68", /ONBOARD-LAMP: .* kê tên 4c414d50 /, {
      config: { ...cfg, acceptedAssets: [{ policy: LAMP_POLICY, name: asciiToHex("LAMP") }] },
    }],
    ["không tài sản nào", /ONBOARD-ASSETS/, { config: { ...cfg, acceptedAssets: [] } }],
    ["17 tài sản", /ONBOARD-ASSETS: .*17 tài sản/, { config: { ...cfg, acceptedAssets: manyAssets(17) } }],
    ["hai tài sản trùng sau chuẩn hoá", /ONBOARD-ASSETS: .*kê trùng/, {
      config: { ...cfg, acceptedAssets: [ADA, { policy: "0x", name: "" }] },
    }],
    ...[
      { policy: "", name: "aa" }, { policy: "cd".repeat(27), name: "aa" },
      { policy: "cd".repeat(28), name: "abc" }, { policy: "cd".repeat(28), name: "ab".repeat(33) },
    ].map((a) => [
      `tài sản sai dạng ${a.policy.length}|${a.name.length}`, /ONBOARD-ASSETS: .*sai dạng/,
      { config: { ...cfg, acceptedAssets: [a] } },
    ] as [string, RegExp, object]),
    ...["", "0x", "0X", "abc", "zz", "ab".repeat(33)].map((instanceId) => [
      `instance_id "${instanceId.slice(0, 6)}" dài ${instanceId.length}`, /ONBOARD-INSTANCE/, { config: { ...cfg, instanceId } },
    ] as [string, RegExp, object]),
    ...[-1n, 10_001n].map((cutBps) => [
      `cut_bps ${cutBps}`, /ONBOARD-CUT/, { config: { ...cfg, cutBps } },
    ] as [string, RegExp, object]),
    ["21 dòng sổ", /ONBOARD-LEDGER: .*21 dòng/, {
      config: { ...cfg, buckets: manyBuckets(21) }, genesisLedger: manyLines(21),
    }],
    ["sổ genesis có dòng token", /ONBOARD-LEDGER/, {
      genesisLedger: [{ bucket_id: 0n, policy: LAMP_POLICY, name: TLAMP_NAME, amount: 1n }],
    }],
    ["khoang nạp từ Reserve", /ONBOARD-BUCKETS: khoang id 1000000 /, { config: { ...cfg, buckets: [{ id: 1_000_000n, label: "a" }] } }],
    ["khoang thưởng stake", /ONBOARD-BUCKETS: khoang id 1000001 /, { config: { ...cfg, buckets: [{ id: 1_000_001n, label: "a" }] } }],
    ["lampPolicy rỗng", /ONBOARD-LAMP/, { lampPolicy: "" }],
    ["lampPolicy 27 byte", /ONBOARD-LAMP/, { lampPolicy: "ab".repeat(27) }],
    ["lampName là chữ trần không nhãn CIP-68", /ONBOARD-LAMP: lampName/, { lampName: "744c414d50" }],
    ["hồ sơ kê tên testnet khi lampName là của Mainnet", /ONBOARD-LAMP.*tên đúng của mạng này/, { lampName: LAMP_NAME }],
    ["sổ genesis có dòng âm", /ONBOARD-LEDGER/, {
      genesisLedger: [{ bucket_id: 0n, policy: "", name: "", amount: -1n }],
    }],
    ["sổ genesis hai dòng cùng khoang", /ONBOARD-LEDGER/, {
      genesisLedger: [
        { bucket_id: 0n, policy: "", name: "", amount: 1n },
        { bucket_id: 0n, policy: "", name: "", amount: 2n },
      ],
    }],
    ...[1_000_000n, 1_000_001n].map((bucket_id) => [
      `sổ genesis ghi vào khoang dành riêng ${bucket_id}`, /ONBOARD-LEDGER: .*dành riêng/,
      { genesisLedger: [{ bucket_id, policy: "", name: "", amount: 1n }] },
    ] as [string, RegExp, object]),
    ["sổ genesis ghi vào khoang không khai", /ONBOARD-LEDGER: .*khoang 999 /, {
      genesisLedger: [{ bucket_id: 999n, policy: "", name: "", amount: 1n }],
    }],
    ["sổ genesis có ADA mà hồ sơ không kê ADA", /ONBOARD-LEDGER: .*không kê ADA/, {
      config: { ...cfg, acceptedAssets: [{ policy: LAMP_POLICY, name: TLAMP_NAME }] },
      genesisLedger: [{ bucket_id: 0n, policy: "", name: "", amount: 1n }],
    }],
    ["custodyHash khác seedPolicy", /ONBOARD-SEED: .*!= custodyHash/, { custodyHash: "34".repeat(28) }],
    ...["", undefined, "sharded"].map((custodyGeneration) => [
      `đời kho ${JSON.stringify(custodyGeneration)}`, /ONBOARD-GENERATION/, { custodyGeneration },
    ] as [string, RegExp, object]),
    ["2 tài sản × 7 khoang, 23 dòng", /ONBOARD-LINES: 7 khoang × 3 .* = 23 /, {
      config: { ...cfg, acceptedAssets: manyAssets(2), buckets: manyBuckets(7) },
    }],
    ["không khoang nào", /ONBOARD-BUCKETS/, { config: { ...cfg, buckets: [] } }],
    ["hai khoang cùng id", /ONBOARD-BUCKETS/, {
      config: { ...cfg, buckets: [{ id: 1n, label: "a" }, { id: 0n, label: "b" }, { id: 1n, label: "c" }] },
    }],
  ])("%s → ném TRƯỚC khi gọi planSeed", (_label, code, override) => {
    let called = false;
    expect(() => onboardPlatform({
      ...onboardArgs(cfg), ...override,
      planSeed: (...args) => { called = true; return fakePlanSeed(...args); },
    })).toThrow(code);
    expect(called).toBe(false);
  });

  it("phụ thuộc: entry.seed_policy == seed_policy của kho; instance_id khớp", () => {
    const plan = onboardPlatform(onboardArgs(cfg));
    expect(plan.register.entry.seed_policy).toBe(seedPolicy);
    expect(plan.register.entry.instance_id).toBe(plan.seed.datum.instance_id.toLowerCase());
  });

  it("R-BIND: custodyRef suy từ bước seed (NFT authenticity @ Script(custodyHash))", () => {
    const plan = onboardPlatform({
      ...onboardArgs(cfg),
      custodyOutRef: { txHash: "ab".repeat(32), outputIndex: 2 },
    });
    const ref = plan.register.custodyRef!;
    expect(ref.value[`${seedPolicy}|${cfg.instanceId.toLowerCase()}`]).toBe(1n);
    expect(ref.scriptHash).toBe(seedPolicy);
    expect(ref.txHash).toBe("ab".repeat(32));
    expect(ref.outputIndex).toBe(2);
  });

  it("tóm tắt nêu rõ thứ tự BƯỚC 1 trước BƯỚC 2 + R-BIND", () => {
    const plan = onboardPlatform(onboardArgs(cfg));
    expect(plan.summary).toMatch(/BƯỚC 1 PHẢI SUBMIT trước BƯỚC 2/);
    expect(plan.summary).toMatch(/R-BIND/);
  });

  it("R-EPOCH chảy qua onboard: cửa sổ lệch epoch → ném REG-EPOCH", () => {
    expect(() => onboardPlatform({ ...onboardArgs(cfg), timeBucketWindow: { from: 8n, to: 8n } }))
      .toThrow(/REG-EPOCH/);
    const ok = onboardPlatform(onboardArgs(cfg));
    expect(ok.register.entry.created_epoch).toBe(7n);
  });

  it("R-GOVSELF chảy qua onboard — hai lối vào builder nay ép GIỐNG NHAU", () => {
    // ⚠ Bản trước `registryHash` là tuỳ chọn và onboard chuyển tiếp nó CÓ ĐIỀU KIỆN, nên đường
    // onboard bỏ qua R-GOVSELF trong khi đường `planRegister` thẳng thì kiểm. Nay bộ ba là
    // trường bắt buộc, không còn nhánh nào để rẽ.
    const tuThoa = { ...cfg, governanceRef: "77".repeat(28) };   // == scripts.registryHash.
    expect(() => onboardPlatform({
      ...onboardArgs(tuThoa),
      governanceProof: { spends: [{ scriptHash: "77".repeat(28) }] },
    })).toThrow(/REG-GOVSELF/);
  });

  it("ONBOARD-AUTH: config.registryAuthority lệch scripts.registryAuthority → ném TRƯỚC bước seed", () => {
    // Ca âm tính. Phải ném ở onboard chứ không đợi planRegister: bước SEED chạy trước, và hàm
    // `planSeed` được tiêm là mã của bên ngoài — không cho nó chạy với tham số đã sai.
    let seedDaChay = false;
    expect(() => onboardPlatform({
      ...onboardArgs(cfg),
      scripts: { ...scriptsFor(cfg), registryAuthority: "99".repeat(28) },
      planSeed: (d, sp, r) => { seedDaChay = true; return fakePlanSeed(d, sp, r); },
    })).toThrow(/ONBOARD-AUTH/);
    expect(seedDaChay, "planSeed đã chạy trước khi ONBOARD-AUTH ném").toBe(false);
  });

  it("ONBOARD-AUTH: khớp thì KHÔNG ném, người phải ký đúng giá trị đó (ca dương tính)", () => {
    const plan = onboardPlatform(onboardArgs(cfg));
    expect(plan.register.requiredSigner).toBe(cfg.registryAuthority.toLowerCase());
  });

  it("thiếu planSeed → ném ONBOARD-DEP (nêu rõ phải tiêm, không nhập)", () => {
    const { planSeed, ...rest } = onboardArgs(cfg);
    void planSeed;
    // @ts-expect-error — cố tình bỏ planSeed để kiểm thông điệp fail-fast.
    expect(() => onboardPlatform(rest)).toThrow(/ONBOARD-DEP/);
  });

  it("canh hàm tiêm: seed trả instance_id khác config → hỏng ngay (R-BIND bắt trước)", () => {
    // NFT authenticity của kho khi đó mang tên instance khác ⇒ gương R-BIND fail trước khi tới
    // bước kiểm chéo ONBOARD-INST. Cái nào bắt trước không quan trọng; quan trọng là KHÔNG lọt.
    expect(() => onboardPlatform({
      ...onboardArgs(cfg),
      planSeed: (d, sp, r) => fakePlanSeed({ ...d, instance_id: asciiToHex("instance-khac") }, sp, r),
    })).toThrow(/(ONBOARD-INST|REG-BIND)/);
  });

  it("canh hàm tiêm: seed tráo seed_policy khác yêu cầu → ném ONBOARD-SEED", () => {
    expect(() => onboardPlatform({
      ...onboardArgs(cfg),
      planSeed: (d, _sp, r) => fakePlanSeed(d, "99".repeat(28), r),
    })).toThrow(/ONBOARD-SEED/);
  });

  it("OriLife onboard cũng dựng plan hợp lệ", () => {
    const ori = oriLifeConfig({
      appSigner: { kind: "VerificationKey" as const, hash: "ab".repeat(28) },
      lampPolicy: "ab".repeat(28),
      lampName: TLAMP_NAME,
      registryAuthority: "ef".repeat(28),
      msPerEpoch: MS_PER_TIME_BUCKET,
      reservedMinAda: 2_000_000n,
      genesisRef: { transaction_id: "ee".repeat(32), output_index: 1n },
    });
    const plan = onboardPlatform({
      config: ori, planSeed: fakePlanSeed, scripts: scriptsFor(ori),
      custodyPointerPolicy: "9a".repeat(28), lampPolicy: LAMP_POLICY, lampName: TLAMP_NAME,
      custodyHash: seedPolicy, custodyGeneration: "single-utxo", seedPolicy, createdEpoch: 3n,
      timeBucketWindow: { from: 3n, to: 3n },
      governanceProof: { spends: [{ scriptHash: ori.governanceRef }] },
    });
    expect(entryWellFormed(plan.register.entry)).toBe(true);
    expect(plan.register.entry.cut_bps).toBe(700n);
  });

  // Khung mẫu (examples/_template.ts) — team copy & điền. Test này chứng minh khung typecheck
  // + dựng plan hợp lệ qua đúng SDK thật, để team có mốc chạy được.
  it("_template: exampleConfig dựng plan hợp lệ + PriceFn sinh CollectItem", () => {
    const tpl = exampleConfig({
      appSigner: { kind: "VerificationKey" as const, hash: "ab".repeat(28) },
      registryAuthority: "ef".repeat(28),
      msPerEpoch: MS_PER_TIME_BUCKET,
      reservedMinAda: 2_000_000n,
      genesisRef: { transaction_id: "dd".repeat(32), output_index: 0n },
    });
    const plan = onboardPlatform({
      config: tpl, planSeed: fakePlanSeed, scripts: scriptsFor(tpl),
      custodyPointerPolicy: "9a".repeat(28), lampPolicy: LAMP_POLICY, lampName: TLAMP_NAME,
      custodyHash: seedPolicy, custodyGeneration: "single-utxo", seedPolicy, createdEpoch: 1n,
      timeBucketWindow: { from: 1n, to: 1n },
      governanceProof: { spends: [{ scriptHash: tpl.governanceRef }] },
    });
    expect(entryWellFormed(plan.register.entry)).toBe(true);
    expect(plan.register.entry.platform_id).toBe(asciiToHex("ExamplePlatform"));

    const priceFn = makeExamplePriceFn({});
    const item = eventToCollectItem({ eventType: "example.action", payer: "11".repeat(28) }, priceFn);
    expect(item!.amount).toBe(1_000_000n);
    expect(item!.category).toBe(0n);
    expect(eventToCollectItem({ eventType: "nope", payer: "11".repeat(28) }, priceFn)).toBeNull();
  });
});
