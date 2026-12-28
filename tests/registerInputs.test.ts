import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  policyLiveParams, assertAuthorityMatchesSnapshot, type ResolvedHex,
} from "../scripts/registerInputs.js";

const real = (b: string): ResolvedHex => ({ value: b.repeat(28), source: "env" });
const sample = (b: string): ResolvedHex => ({ value: b.repeat(28), source: "placeholder" });
const blocked = (p: ReturnType<typeof policyLiveParams>) =>
  p.filter((x) => x.placeholder).map((x) => x.name);

describe("policy của accepted_assets đi qua van chế độ THẬT", () => {
  it("thiếu LAMP: chặn", () => {
    expect(blocked(policyLiveParams(sample("11")))).toEqual(["lamp_policy"]);
  });
  it("đủ LAMP: không chặn", () => {
    expect(blocked(policyLiveParams(real("aa")))).toEqual([]);
  });
});

// Hai hàm trên chỉ gác được khi bước 3 thật sự gọi chúng. Tệp bước 3 nhập lucid + dotenv (chỉ có
// trong scripts/node_modules) nên không nạp được ở đây; bài này đọc mã nguồn. Nó ghim rằng lời gọi
// còn đó và nằm đúng chỗ, KHÔNG ghim được hành vi lúc chạy.
describe("bước 3 gọi hai chốt đầu vào", () => {
  const src = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "../scripts/03_register_platform.ts"), "utf8",
  );
  // Bỏ chú thích và dòng import: tên hàm còn trong import hay trong chú thích không phải lời gọi.
  const code = src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/^import[\s\S]*?;$/gm, "");

  it("policy của accepted_assets nằm TRONG danh sách đưa cho evaluateLiveGuards", () => {
    const guards = code.match(/evaluateLiveGuards\(\[([\s\S]*?)\n  \]\)/);
    expect(guards, "không tìm thấy lời gọi evaluateLiveGuards([...])").not.toBeNull();
    expect(guards![1]).toMatch(/\.\.\.policyLiveParams\(lamp\)/);
  });

  it("REG-AUTH-SNAPSHOT so biến môi trường với registry.json, TRƯỚC van chế độ THẬT", () => {
    const call = code.search(
      /assertAuthorityMatchesSnapshot\(\s*\{ value: envAuthority\.authority, source: envAuthority\.source \}, registry\.registryAuthority,\s*\)/,
    );
    expect(call).toBeGreaterThan(-1);
    expect(call).toBeLessThan(code.indexOf("evaluateLiveGuards(["));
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
