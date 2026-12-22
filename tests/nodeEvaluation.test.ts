import { describe, it, expect } from "vitest";
import {
  clip, compareMintIsolation, describeNodeEvaluation, nodeUnmeasured, parseNodeEvaluation,
} from "../scripts/nodeEvaluation.js";

const v6Item = (purpose: string, index: number, code = 3012) => ({
  validator: { index, purpose }, error: { code, message: "m", data: { validationError: "e", traces: [] } },
});
/** Dáng cổng Cnode trả, chép khung từ lượt Preprod 2026-12-21. */
const v6 = (...data: unknown[]) => JSON.stringify({
  type: "jsonwsp/response", version: "1.0", servicename: "ogmios", methodname: "EvaluateTx",
  result: { EvaluationFailure: { CnodeOgmiosV6Error: { code: 3010, message: "Some scripts…", data } } },
});
const failed = (text: string) => parseNodeEvaluation(text).failures.map((f) => `${f.purpose}:${f.index}`);

describe("parseNodeEvaluation", () => {
  it("dáng v6 của cổng Cnode: liệt kê MỌI redeemer trượt", () => {
    const e = parseNodeEvaluation(v6(v6Item("spend", 0), v6Item("mint", 0)));
    expect(e.verdict).toBe("reject");
    expect(failed(v6(v6Item("spend", 0), v6Item("mint", 0)))).toEqual(["spend:0", "mint:0"]);
    expect(describeNodeEvaluation(e)).toBe("NODE-REJECT [trượt: spend:0(3012), mint:0(3012)]");
  });
  it("dáng v5 ScriptFailures", () => {
    expect(failed(JSON.stringify({ result: { EvaluationFailure: { ScriptFailures: { "mint:0": [], "spend:1": [] } } } })))
      .toEqual(["mint:0", "spend:1"]);
  });
  it("EvaluationResult là nhận, fault là lỗi giao thức", () => {
    expect(parseNodeEvaluation(JSON.stringify({ result: { EvaluationResult: { "mint:0": { memory: 1, steps: 2 } } } })).verdict).toBe("accept");
    expect(parseNodeEvaluation(JSON.stringify({ type: "jsonwsp/fault", fault: { string: "x" } })).verdict).toBe("fault");
  });
  it("dáng lạ KHÔNG thành từ chối hay nhận", () => {
    for (const t of [
      "<html>", "null", "[]", "{}", v6(), v6(v6Item("mint", 0), { error: {} }),
      v6({ validator: { index: "0", purpose: "mint" }, error: { code: 3012 } }),
      v6({ validator: { index: 0, purpose: "mint" } }),
      JSON.stringify({ result: { EvaluationResult: {} } }),
      JSON.stringify({ result: { EvaluationFailure: { ScriptFailures: {} } } }),
      JSON.stringify({ result: { EvaluationFailure: { CnodeOgmiosV6Error: { code: 3117, data: { unknown: [] } } } } }),
    ]) expect(parseNodeEvaluation(t).verdict, t).toBe("unknown-shape");
  });
  it("thân lạ dài hơn 600 ký tự vẫn giữ phần đuôi", () => {
    expect(parseNodeEvaluation(JSON.stringify({ pad: "x".repeat(2000), tail: "PHAN-DUOI" })).detail).toContain("PHAN-DUOI");
  });
  it("clip ghi rõ đã cắt bao nhiêu", () => {
    expect(clip("abcdef", 4)).toBe("abcd… [cắt 2 ký tự]");
    const long = nodeUnmeasured("x".repeat(50_000)).detail;
    expect(long.endsWith("… [cắt 30000 ký tự]")).toBe(true);
  });
});

describe("compareMintIsolation", () => {
  const p = (...d: unknown[]) => parseNodeEvaluation(v6(...d));
  const both = p(v6Item("spend", 0), v6Item("mint", 0));
  const spendOnly = p(v6Item("spend", 0));
  const mintOnly = p(v6Item("mint", 0));
  it("đòn trượt cả hai, đối chứng chỉ Spend: tách được", () => {
    expect(compareMintIsolation(both, spendOnly).verdict).toBe("isolated");
  });
  it("đối chứng cũng trượt Mint, đòn không trượt Mint, hoặc node chỉ báo một lỗi: không tách được", () => {
    expect(compareMintIsolation(both, both).verdict).toBe("not-isolated");
    expect(compareMintIsolation(spendOnly, spendOnly).verdict).toBe("not-isolated");
    expect(compareMintIsolation(mintOnly, spendOnly).verdict).toBe("not-isolated");
  });
  it("thiếu phán quyết hoặc mã lỗi không phải script trả lỗi: không đo được", () => {
    expect(compareMintIsolation(both, nodeUnmeasured("429")).verdict).toBe("unmeasured");
    expect(compareMintIsolation(p(v6Item("spend", 0), v6Item("mint", 0, 3011)), spendOnly).verdict).toBe("unmeasured");
  });
  it("dáng v5 không mang mã lỗi: không đo được, dù danh sách redeemer khớp", () => {
    const v5 = (m: unknown) => parseNodeEvaluation(JSON.stringify({ result: { EvaluationFailure: { ScriptFailures: m } } }));
    const attack = v5({ "mint:0": [{ missingRequiredDatums: {} }], "spend:0": [] });
    expect(attack.verdict).toBe("reject");
    expect(compareMintIsolation(attack, v5({ "spend:0": [] })).verdict).toBe("unmeasured");
  });
});
