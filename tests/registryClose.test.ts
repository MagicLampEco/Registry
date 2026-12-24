// Registry · planCloseEntry (C-RETIRED/C-GOV/C-NFT/C-BURN/C-RETURN) — đóng hồ sơ đã Retired.

import { describe, it, expect } from "vitest";
import { planCloseEntry, type CloseParams } from "../offchain/src/registrationBuilder.js";
import { registryRedeemerFromCbor, burnBeaconRedeemerToCbor } from "../offchain/src/registryDatum.js";
import { SPEC_VERSION_V2, type PlatformEntry, type RegistryScripts } from "../offchain/src/types.js";
import { asciiToHex } from "../offchain/src/encoding.js";

const BEACON_POLICY = "12".repeat(28);
const OWN_HASH      = "77".repeat(28);
const GOV_REF       = "cc".repeat(28);
const PLATFORM_ID   = asciiToHex("TestPlat");
const NFT_KEY       = `${BEACON_POLICY}|${PLATFORM_ID}`;

const SCRIPTS: RegistryScripts = {
  registryAuthority: "ab".repeat(28), registryHash: OWN_HASH, beaconPolicy: BEACON_POLICY,
};

const entry = (over: Partial<PlatformEntry> = {}): PlatformEntry => ({
  spec_version: SPEC_VERSION_V2,
  platform_id: PLATFORM_ID,
  instance_id: asciiToHex("test-instance-v1"),
  custody_hash: "34".repeat(28),
  seed_policy: "56".repeat(28),
  beacon_policy: BEACON_POLICY,
  governance_ref: GOV_REF,
  accepted_assets: [{ policy: "", name: "" }],
  cut_bps: 300n,
  created_epoch: 10n,
  status: "Retired",
  substrate_flags: 0n,
  app_signer: { kind: "VerificationKey", hash: "ab".repeat(28) },
  ...over,
});

const params = (over: Partial<CloseParams> = {}): CloseParams => ({
  entryIn: entry(),
  scripts: SCRIPTS,
  valueIn: { [NFT_KEY]: 1n, "|": 2_400_000n },
  governanceProof: { spends: [{ scriptHash: GOV_REF }] },
  governanceInputLovelace: 2_000_000n,
  ...over,
});

describe("planCloseEntry — đường xuôi", () => {
  it("đốt đúng một beacon, trả ròng toàn bộ lovelace của ô hồ sơ", () => {
    const plan = planCloseEntry(params());
    expect(registryRedeemerFromCbor(plan.redeemerCbor)).toEqual({ kind: "CloseEntry" });
    expect(plan.burnRedeemerCbor).toBe(burnBeaconRedeemerToCbor());
    expect(plan.nftUnit).toBe(BEACON_POLICY + PLATFORM_ID);
    expect(plan.mint).toEqual({ [plan.nftUnit]: -1n });
    expect(plan.returnLovelace).toBe(2_400_000n);
    expect(plan.governanceRef).toBe(GOV_REF);
  });

  it("output tối thiểu ở cổng = lovelace cổng đã chi + lovelace ô hồ sơ (tính RÒNG)", () => {
    expect(planCloseEntry(params()).minGovernanceOutputLovelace).toBe(4_400_000n);
  });

  it("hồ sơ đã di trú: đốt dưới policy ghi trong HỒ SƠ, không dưới policy của registry đang giữ", () => {
    const plan = planCloseEntry(params({ scripts: { ...SCRIPTS, beaconPolicy: "99".repeat(28) } }));
    expect(plan.burnPolicy).toBe(BEACON_POLICY);
  });

  it("đồng thuận bằng withdrawal: nhận khi người gọi khai cổng tiêu được", () => {
    const plan = planCloseEntry(params({
      governanceProof: { withdrawals: [{ scriptHash: GOV_REF, amountLovelace: 0n }] },
      governanceInputLovelace: 0n, governanceSpendable: true,
    }));
    expect(plan.minGovernanceOutputLovelace).toBe(2_400_000n);
  });
});

describe("planCloseEntry — từ chối", () => {
  it.each(["Active", "Paused"] as const)("C-RETIRED: hồ sơ %s", (status) => {
    expect(() => planCloseEntry(params({ entryIn: entry({ status }) }))).toThrow(/CLS-RETIRED/);
  });

  it("C-GOV: không cổng nào chạy, hoặc cổng khác chạy", () => {
    expect(() => planCloseEntry(params({ governanceProof: {} }))).toThrow(/CLS-GOV:/);
    expect(() => planCloseEntry(params({
      governanceProof: { spends: [{ scriptHash: "dd".repeat(28) }] },
    }))).toThrow(/CLS-GOV:/);
  });

  it("S-GOVSELF: governance_ref là chính registry", () => {
    expect(() => planCloseEntry(params({ entryIn: entry({ governance_ref: OWN_HASH }) }))).toThrow(/CLS-GOVSELF/);
  });

  it("C-NFT: ô không mang beacon của nó", () => {
    expect(() => planCloseEntry(params({ valueIn: { "|": 2_400_000n } }))).toThrow(/CLS-NFT/);
  });

  it("C-RETURN: valueIn thiếu lovelace; đồng thuận spend mà khai input cổng bằng 0 hoặc âm", () => {
    expect(() => planCloseEntry(params({ valueIn: { [NFT_KEY]: 1n } }))).toThrow(/CLS-RETURN/);
    expect(() => planCloseEntry(params({ governanceInputLovelace: 0n }))).toThrow(/CLS-RETURN/);
    expect(() => planCloseEntry(params({ governanceInputLovelace: -1n }))).toThrow(/CLS-RETURN/);
  });

  it("withdrawal mà không khai cổng tiêu được", () => {
    expect(() => planCloseEntry(params({
      governanceProof: { withdrawals: [{ scriptHash: GOV_REF }] }, governanceInputLovelace: 0n,
    }))).toThrow(/CLS-SPENDABLE/);
  });
});
