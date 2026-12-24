// Registry · codec PlatformEntry/PlatformStatus/RegistryRedeemer — lược đồ v2.
// Đảm bảo byte-perfect: mã hoá → CBOR → giải mã == gốc; Constr index + THỨ TỰ TRƯỜNG khớp
// platform.ak. Thứ tự trường là hợp đồng chung với validator — lệch một chỗ là hỏng.

import { describe, it, expect } from "vitest";
import { Constr, Data } from "@lucid-evolution/lucid";
import {
  platformEntryToCbor, platformEntryFromCbor,
  encodePlatformEntry, decodePlatformEntry, encodeAppSigner, decodeAppSigner,
  encodePlatformStatus, decodePlatformStatus,
  encodeRegisterPlatformRedeemer, encodeUpdateEntryRedeemer, encodeMigrateEntryRedeemer,
  registryRedeemerToCbor, registryRedeemerFromCbor, decodeRegistryRedeemer,
  burnBeaconRedeemerToCbor, closeEntryRedeemerToCbor,
  PLATFORM_STATUS, REGISTRY_BEACON_REDEEMER, REGISTRY_REDEEMER, PLATFORM_ENTRY_FIELDS,
} from "../offchain/src/registryDatum.js";
import type { AppSigner, PlatformEntry } from "../offchain/src/types.js";
import { SPEC_VERSION_V2 } from "../offchain/src/types.js";
import { asciiToHex } from "../offchain/src/encoding.js";

const sampleEntry = (): PlatformEntry => ({
  spec_version:   SPEC_VERSION_V2,
  platform_id:    asciiToHex("PhoenixKey"),
  instance_id:    asciiToHex("phoenixkey-custody-v1"),
  custody_hash:   "aa".repeat(28),
  seed_policy:    "bb".repeat(28),
  beacon_policy:  "12".repeat(28),
  governance_ref: "cc".repeat(28),
  accepted_assets: [
    { policy: "", name: "" },
    { policy: "dd".repeat(28), name: asciiToHex("LAMP") },
  ],
  cut_bps:       500n,
  created_epoch: 42n,
  status:        "Active",
  // KHÔNG dùng 15n (đủ bốn nền): mẫu phải là ca THƯỜNG, và ca thường là khai thiếu.
  // Lấy 15n làm mẫu thì mọi bài vòng-tròn chạy trên một giá trị mà bit nào cũng bật —
  // hoán vị bit sai vẫn cho cùng kết quả.
  substrate_flags: 5n,   // bit 0 (PhoenixKey) + bit 2 (LampNet)
  app_signer:     { kind: "VerificationKey", hash: "ee".repeat(28) },
});

describe("PlatformEntry v2 — mã hoá/giải mã", () => {
  it("mã hoá → giải mã bảo toàn mọi trường", () => {
    const e = sampleEntry();
    const back = platformEntryFromCbor(platformEntryToCbor(e));
    expect(back).toEqual(e);
  });

  // Vì sao ghim con số bằng CHỮ bên cạnh một hằng đã có: `toBe(PLATFORM_ENTRY_FIELDS)` một
  // mình luôn xanh — nó so hằng với chính nó. Số viết tay là nửa thứ hai của phép kiểm kép,
  // và nó buộc mỗi lần đổi arity phải là một lần SỬA CÓ Ý THỨC. Đã làm đúng việc của nó
  // 2026-09-02: đổi 11 → 12 (`substrate_flags`) và bài này đỏ ngay, một mình; 2026-12-01: 12 → 13
  // (`app_signer`), cùng cách.
  it("là Constr(0) đúng 13 trường, ĐÚNG THỨ TỰ (spec_version đầu, beacon_policy sau seed_policy)", () => {
    const c = encodePlatformEntry(sampleEntry());
    expect(c.index).toBe(0);
    expect(c.fields.length).toBe(PLATFORM_ENTRY_FIELDS);
    expect(PLATFORM_ENTRY_FIELDS).toBe(13);
    expect(c.fields[0]).toBe(2n);                          // spec_version
    expect(c.fields[1]).toBe(asciiToHex("PhoenixKey"));    // platform_id
    expect(c.fields[2]).toBe(asciiToHex("phoenixkey-custody-v1"));
    expect(c.fields[3]).toBe("aa".repeat(28));             // custody_hash
    expect(c.fields[4]).toBe("bb".repeat(28));             // seed_policy
    expect(c.fields[5]).toBe("12".repeat(28));             // beacon_policy — NGAY SAU seed_policy
    expect(c.fields[6]).toBe("cc".repeat(28));             // governance_ref
    expect(Array.isArray(c.fields[7])).toBe(true);         // accepted_assets
    expect(c.fields[8]).toBe(500n);                        // cut_bps
    expect(c.fields[9]).toBe(42n);                         // created_epoch
    expect(c.fields[10]).toBeInstanceOf(Constr);           // status
    expect(c.fields[11]).toBe(5n);                         // substrate_flags
    // app_signer — CUỐI đuôi, vị trí 12: VerificationKey = Constr(0,[hash])
    const signer = c.fields[12] as Constr<Data>;
    expect(signer).toBeInstanceOf(Constr);
    expect(signer.index).toBe(0);
    expect(signer.fields).toEqual(["ee".repeat(28)]);
  });

  it("app_signer: VerificationKey = Constr 0, Script = Constr 1, vòng tròn bảo toàn kind + hash", () => {
    const vk = encodeAppSigner({ kind: "VerificationKey", hash: "AB".repeat(28) });
    expect(vk.index).toBe(0);
    expect(vk.fields).toEqual(["ab".repeat(28)]);
    const sc = encodeAppSigner({ kind: "Script", hash: "cd".repeat(28) });
    expect(sc.index).toBe(1);
    expect(sc.fields).toEqual(["cd".repeat(28)]);
    for (const kind of ["VerificationKey", "Script"] as const) {
      const e = { ...sampleEntry(), app_signer: { kind, hash: "12".repeat(28) } };
      expect(platformEntryFromCbor(platformEntryToCbor(e)).app_signer).toEqual({ kind, hash: "12".repeat(28) });
    }
  });

  it("app_signer hình dạng lạ → NÉM, không nuốt (Constr index 2 · số trường ≠ 1 · hash không phải bytes)", () => {
    expect(() => decodeAppSigner(new Constr(2, ["ee".repeat(28)]))).toThrow(/RDATUM-042/);
    expect(() => decodeAppSigner(new Constr(0, []))).toThrow(/RDATUM-041/);
    expect(() => decodeAppSigner(new Constr(0, ["ee", "ff"]))).toThrow(/RDATUM-041/);
    expect(() => decodeAppSigner(new Constr(1, [5n]))).toThrow(/RDATUM-001/);
    expect(() => decodeAppSigner(5n)).toThrow(/RDATUM-000/);
    expect(() => encodeAppSigner({ kind: "Other", hash: "ee" } as unknown as AppSigner)).toThrow(/RDATUM-040/);
  });

  it("datum 12 trường (lược đồ trước 2026-12-01) bị TỪ CHỐI — thiếu app_signer", () => {
    const c = encodePlatformEntry(sampleEntry());
    const twelve = new Constr(0, c.fields.slice(0, 12));
    expect(() => decodePlatformEntry(twelve)).toThrow(/RDATUM-021/);
  });

  it("giải mã lấy đúng trường theo vị trí (không lẫn seed_policy với beacon_policy)", () => {
    const e = sampleEntry();
    const back = platformEntryFromCbor(platformEntryToCbor(e));
    expect(back.seed_policy).toBe("bb".repeat(28));
    expect(back.beacon_policy).toBe("12".repeat(28));
    expect(back.spec_version).toBe(2n);
  });

  it("mã hoá → giải mã cho cả 3 status", () => {
    for (const s of ["Active", "Paused", "Retired"] as const) {
      const e = { ...sampleEntry(), status: s };
      expect(platformEntryFromCbor(platformEntryToCbor(e)).status).toBe(s);
    }
  });

  it("datum v1 (9 trường) bị TỪ CHỐI — không đọc nhầm lược đồ cũ", () => {
    const v1 = new Constr(0, [
      asciiToHex("PhoenixKey"), asciiToHex("inst"), "aa".repeat(28), "bb".repeat(28),
      "cc".repeat(28), [], 500n, 42n, new Constr(0, []),
    ]);
    expect(() => decodePlatformEntry(v1)).toThrow(/RDATUM-021/);
  });

  it("Constr index khác 0 → ném RDATUM-020", () => {
    expect(() => decodePlatformEntry(new Constr(1, []))).toThrow(/RDATUM-020/);
  });
});

describe("PlatformStatus Constr index khớp platform.ak", () => {
  it("Active=0, Paused=1, Retired=2", () => {
    expect(encodePlatformStatus("Active").index).toBe(0);
    expect(encodePlatformStatus("Paused").index).toBe(1);
    expect(encodePlatformStatus("Retired").index).toBe(2);
    expect(PLATFORM_STATUS).toEqual({ Active: 0, Paused: 1, Retired: 2 });
  });
  it("giải mã lại đúng nhãn", () => {
    expect(decodePlatformStatus(new Constr(0, []))).toBe("Active");
    expect(decodePlatformStatus(new Constr(1, []))).toBe("Paused");
    expect(decodePlatformStatus(new Constr(2, []))).toBe("Retired");
  });
  it("Constr lạ → ném lỗi", () => {
    expect(() => decodePlatformStatus(new Constr(3, []))).toThrow(/unknown/);
    expect(() => decodePlatformStatus(new Constr(0, ["x"]))).toThrow(/0 fields/);
  });
});

describe("RegistryRedeemer v2 — ba nhánh", () => {
  it("RegisterPlatform = Constr(0,[]) (CBOR d87980)", () => {
    expect(encodeRegisterPlatformRedeemer().index).toBe(0);
    expect(encodeRegisterPlatformRedeemer().fields.length).toBe(0);
    expect(Data.to(encodeRegisterPlatformRedeemer())).toBe("d87980");
  });

  it("BurnBeacon = Constr(1,[]) (CBOR d87a80) ; CloseEntry = Constr(2,[]) (CBOR d87b80)", () => {
    expect(REGISTRY_BEACON_REDEEMER).toEqual({ RegisterPlatform: 0, BurnBeacon: 1 });
    expect(burnBeaconRedeemerToCbor()).toBe("d87a80");
    expect(closeEntryRedeemerToCbor()).toBe("d87b80");
    expect(registryRedeemerFromCbor(registryRedeemerToCbor({ kind: "CloseEntry" }))).toEqual({ kind: "CloseEntry" });
    expect(() => decodeRegistryRedeemer(new Constr(2, [1n]))).toThrow(/RDATUM-034/);
  });

  it("UpdateEntry = Constr(0,[]) ; MigrateEntry = Constr(1,[bytes,int])", () => {
    expect(REGISTRY_REDEEMER).toEqual({ UpdateEntry: 0, MigrateEntry: 1, CloseEntry: 2 });
    expect(encodeUpdateEntryRedeemer().index).toBe(0);
    const m = encodeMigrateEntryRedeemer("ff".repeat(28), 3n);
    expect(m.index).toBe(1);
    expect(m.fields).toEqual(["ff".repeat(28), 3n]);
  });

  it("MigrateEntry mã hoá → giải mã bảo toàn hash + version", () => {
    const cbor = registryRedeemerToCbor({
      kind: "MigrateEntry", new_registry_hash: "AB".repeat(28), new_spec_version: 3n,
    });
    expect(registryRedeemerFromCbor(cbor)).toEqual({
      kind: "MigrateEntry", new_registry_hash: "ab".repeat(28), new_spec_version: 3n,
    });
  });

  it("UpdateEntry mã hoá → giải mã", () => {
    expect(registryRedeemerFromCbor(registryRedeemerToCbor({ kind: "UpdateEntry" })))
      .toEqual({ kind: "UpdateEntry" });
  });

  it("new_spec_version ≤ 0 → ném; Constr lạ → ném", () => {
    expect(() => encodeMigrateEntryRedeemer("ff".repeat(28), 0n)).toThrow(/RDATUM-030/);
    expect(() => decodeRegistryRedeemer(new Constr(7, []))).toThrow(/RDATUM-033/);
    expect(() => decodeRegistryRedeemer(new Constr(1, ["ff"]))).toThrow(/RDATUM-032/);
  });
});
