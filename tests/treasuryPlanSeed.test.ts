// Registry · so datum kho do `onboardPlatform` dựng với `planSeed` THẬT của Treasury.
//
// `helpers/fakePlanSeed.ts` là bản gương viết tay: Treasury thêm chốt mà bản gương không theo thì mọi
// bài kiểm khác vẫn xanh. Bài này chỉ chạy khi có biến `TREASURY_SDK` = đường tuyệt đối tới
// `Treasury/offchain/src` của kho LAMP (kho này không được phụ thuộc kho LAMP, xem
// `noExternalImports.test.ts`), nên CI BỎ QUA nó. Chạy tay sau mỗi lần Treasury đổi:
//   TREASURY_SDK=<đường>/Treasury/offchain/src npx vitest run tests/treasuryPlanSeed.test.ts

import { describe, it, expect } from "vitest";
import { onboardPlatform } from "../offchain/src/onboard.js";
import { compareEntryWithCustodyDatum, type ShardSource } from "../offchain/src/registryQuery.js";
import {
  TREASURY_MAX_LEDGER_LINES, TREASURY_RESERVED_BUCKET_IDS,
  type CustodyDatum, type CustodyGeneration, type PlanSeedFn,
} from "../offchain/src/treasuryShapes.js";
import { ADA, lampAsset, TLAMP_NAME } from "../offchain/src/encoding.js";
import { MS_PER_TIME_BUCKET, type PlatformConfig } from "../offchain/src/types.js";
import { phoenixKeyConfig } from "../examples/phoenixkey.js";
import { oriLifeConfig } from "../examples/orilife.js";
import { aladinWorkConfig } from "../examples/aladinwork.js";
import { fakePlanSeed } from "./helpers/fakePlanSeed.js";

const sdk = (process.env.TREASURY_SDK ?? "").trim().replace(/\/$/, "");
if (sdk === "") console.warn("treasuryPlanSeed: BỎ QUA, chưa đặt TREASURY_SDK; planSeed thật CHƯA được so.");

const VAULT = "56".repeat(28);
const LAMP_POLICY = "ab".repeat(28);
const TOKEN = { policy: "cd".repeat(28), name: "10" };
const common = {
  appSigner: { kind: "VerificationKey" as const, hash: "ab".repeat(28) },
  lampPolicy: LAMP_POLICY, lampName: TLAMP_NAME, registryAuthority: "ef".repeat(28),
  msPerEpoch: MS_PER_TIME_BUCKET, reservedMinAda: 2_000_000n,
  genesisRef: { transaction_id: "ff".repeat(32), output_index: 0n },
};
const examples: [string, PlatformConfig][] = [
  ["PhoenixKey", phoenixKeyConfig(common)], ["OriLife", oriLifeConfig(common)], ["AladinWork", aladinWorkConfig(common)],
];
const generations: CustodyGeneration[] = ["single-utxo", "asset-shards"];
const cases = examples.flatMap(([name, config]) => generations.map((g) => [name, g, config] as const));

const onboard = (config: PlatformConfig, custodyGeneration: CustodyGeneration, planSeed: PlanSeedFn) => onboardPlatform({
  config, custodyGeneration, planSeed,
  scripts: { registryAuthority: config.registryAuthority, registryHash: "77".repeat(28), beaconPolicy: "12".repeat(28) },
  custodyHash: VAULT, seedPolicy: VAULT, custodyPointerPolicy: "9a".repeat(28),
  lampPolicy: LAMP_POLICY, lampName: TLAMP_NAME, createdEpoch: 7n, timeBucketWindow: { from: 7n, to: 7n },
  governanceProof: { spends: [{ scriptHash: config.governanceRef }] },
});

/** `onboardPlatform` với chốt ONBOARD-LINES bị bỏ qua: đưa datum vượt trần thẳng vào `planSeed`. */
const overflow = (seed: PlanSeedFn, datum: CustodyDatum, buckets: number) =>
  seed({ ...datum, buckets: Array.from({ length: buckets }, (_, i) => BigInt(i)) } as Parameters<PlanSeedFn>[0], VAULT, 2_000_000n);

describe.skipIf(sdk === "")("planSeed thật của Treasury", async () => {
  const load = async (file: string) => (sdk === "" ? {} : await import(/* @vite-ignore */ `${sdk}/${file}`)) as Record<string, unknown>;
  const planSeed = (await load("seedBuilder.js")).planSeed as PlanSeedFn;
  const datum = await load("datum.js");
  const constants = await load("constants.js");

  it.each(cases)("%s, đời %s: nhận datum, ra cùng kế hoạch với bản gương, đọc lại khớp hồ sơ", (_name, generation, base) => {
    const config = { ...base, acceptedAssets: [ADA, lampAsset(LAMP_POLICY, TLAMP_NAME)] };
    const plan = onboard(config, generation, planSeed);
    expect(plan.seed.datum).toEqual(onboard(config, generation, fakePlanSeed).seed.datum);

    const cbor = (datum.custodyDatumToCbor as (d: unknown) => string)(plan.seed.datum);
    const decode = (hex: string) =>
      (datum.custodyDatumFromCbor as (h: string, g: CustodyGeneration) => CustodyDatum)(hex, generation);
    const r = compareEntryWithCustodyDatum(
      plan.register.entry,
      { assets: { lovelace: 2_000_000n, [VAULT + config.instanceId.toLowerCase()]: 1n }, scriptHash: VAULT, datum: cbor },
      decode, { lampPolicy: LAMP_POLICY, lampAssetName: TLAMP_NAME },
    );
    expect(r.reasons).toEqual([]);
  });

  it.each(generations)("đời %s: bản gương và bản thật ném cùng chỗ khi vượt trần dòng sổ", (generation) => {
    const config = { ...examples[0]![1], acceptedAssets: [ADA, TOKEN] };
    const seeded = onboard(config, generation, planSeed).seed.datum as CustodyDatum;
    const last = generation === "asset-shards" ? 9 : 6;   // 9×2+2 và 6×3+2 đều bằng 20
    const code = generation === "asset-shards" ? /SEED-001/ : /SEED-008/;
    for (const seed of [planSeed, fakePlanSeed]) {
      expect(() => overflow(seed, seeded, last)).not.toThrow();
      expect(() => overflow(seed, seeded, last + 1)).toThrow(code);
    }
  });

  it("hằng chép tay còn bằng hằng của Treasury", () => {
    expect(constants.MAX_LEDGER_LINES).toBe(TREASURY_MAX_LEDGER_LINES);
    expect([constants.RESERVE_INFLOW_BUCKET_ID, constants.STAKE_REWARD_BUCKET_ID]).toEqual(TREASURY_RESERVED_BUCKET_IDS);
  });

  it("bộ giải mã shard thật cắm thẳng được vào ShardSource", async () => {
    const decodeShardDatum = datum.shardDatumFromCbor as ShardSource["decodeShardDatum"];
    const { default: fixture } = await import("./fixtures/custody-shard-vectors.json");
    const shard = decodeShardDatum(fixture.vectors.shard_datum);
    expect(shard).toMatchObject({
      seed_policy: fixture.inputs.seedPolicy, instance_id: fixture.inputs.instanceId, shard_index: 3n,
      asset: { policy: fixture.inputs.assetPolicy, name: fixture.inputs.assetName },
    });
  });
});
