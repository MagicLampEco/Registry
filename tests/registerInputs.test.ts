import { describe, it, expect } from "vitest";
import {
  policyLiveParams, assertAuthorityMatchesSnapshot, type ResolvedHex,
} from "../scripts/registerInputs.js";

const real = (b: string): ResolvedHex => ({ value: b.repeat(28), source: "env" });
const sample = (b: string): ResolvedHex => ({ value: b.repeat(28), source: "placeholder" });
const blocked = (p: ReturnType<typeof policyLiveParams>) =>
  p.filter((x) => x.placeholder).map((x) => x.name);

describe("policy của accepted_assets đi qua van chế độ THẬT", () => {
  it("phoenixkey thiếu policy: chặn cả LAMP lẫn MAGIC", () => {
    expect(blocked(policyLiveParams("phoenixkey", sample("11"), sample("22"))))
      .toEqual(["lamp_policy", "magic_policy"]);
  });
  it("phoenixkey có LAMP, thiếu MAGIC: vẫn chặn", () => {
    expect(blocked(policyLiveParams("phoenixkey", real("aa"), sample("22")))).toEqual(["magic_policy"]);
  });
  it("phoenixkey đủ hai policy: không chặn", () => {
    expect(blocked(policyLiveParams("phoenixkey", real("aa"), real("bb")))).toEqual([]);
  });
  it.each(["orilife", "aladinwork"])("%s: đòi LAMP, không đòi MAGIC", (name) => {
    expect(blocked(policyLiveParams(name, sample("11"), sample("22")))).toEqual(["lamp_policy"]);
    expect(blocked(policyLiveParams(name, real("aa"), sample("22")))).toEqual([]);
  });
});

describe("REG-AUTH-SNAPSHOT", () => {
  it("biến khác registry.json: ném", () => {
    expect(() => assertAuthorityMatchesSnapshot(real("cd"), "ab".repeat(28))).toThrow(/REG-AUTH-SNAPSHOT/);
  });
  it("biến trùng registry.json, kể cả khác hoa thường: qua", () => {
    expect(() => assertAuthorityMatchesSnapshot(real("ab"), "AB".repeat(28))).not.toThrow();
  });
  it("không đặt biến: dùng registry.json", () => {
    expect(() => assertAuthorityMatchesSnapshot(sample("00"), "ab".repeat(28))).not.toThrow();
  });
});
