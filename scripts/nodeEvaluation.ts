// Registry/scripts/nodeEvaluation.ts — đọc câu trả lời của bộ đánh giá script phía node.
//
// Tách khỏi 04_e2e_preprod.ts để có bài kiểm chạy không cần mạng (tests/nodeEvaluation.test.ts).
// Tệp này không nhập gì. Nguyên tắc: dáng lạ KHÔNG BAO GIỜ thành "từ chối" hay "nhận" — nó ra
// verdict `unknown-shape` kèm thân thô, vì mỗi verdict ở đây được dùng làm bằng chứng.

/** Mã Ogmios v6 cho "script chạy và trả về lỗi". Mã khác (thiếu redeemer…) không phải validator từ chối. */
export const OGMIOS_SCRIPT_FAILED = 3012;

export interface NodeFailure {
  purpose: string;
  index: number;
  /** Mã lỗi Ogmios v6; null với dáng v5 (`ScriptFailures`) vì dáng đó không mang mã. */
  code: number | null;
  detail: string;
}

export type NodeVerdict = "accept" | "reject" | "fault" | "unknown-shape" | "unmeasured" | "skipped";

export interface NodeEvaluation {
  verdict: NodeVerdict;
  /** MỌI redeemer trượt mà node liệt kê. Rỗng khi verdict khác `reject`. */
  failures: NodeFailure[];
  detail: string;
}

/** Trần cho thân thô ghi vào tệp kết quả. Cắt thì ghi rõ đã cắt bao nhiêu. */
const RAW_LIMIT = 20_000;

export function clip(text: string, limit = RAW_LIMIT): string {
  return text.length <= limit ? text : `${text.slice(0, limit)}… [cắt ${text.length - limit} ký tự]`;
}

const other = (verdict: NodeVerdict, detail: string): NodeEvaluation => ({ verdict, failures: [], detail });
export const nodeSkipped = (why: string): NodeEvaluation => other("skipped", why);
export const nodeUnmeasured = (why: string): NodeEvaluation => other("unmeasured", clip(why));

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

function reject(failures: NodeFailure[], raw: string): NodeEvaluation {
  return { verdict: "reject", failures, detail: clip(raw) };
}

/** `[{ validator: { index, purpose }, error: { code, … } }]`; một phần tử lạ là cả mảng lạ. */
function readV6Failures(data: unknown): NodeFailure[] | null {
  if (!Array.isArray(data) || data.length === 0) return null;
  const out: NodeFailure[] = [];
  for (const d of data) {
    if (!isRecord(d) || !isRecord(d.validator) || !isRecord(d.error)) return null;
    const { purpose, index } = d.validator;
    const code = d.error.code;
    if (typeof purpose !== "string" || typeof index !== "number" || typeof code !== "number") return null;
    out.push({ purpose, index, code, detail: clip(JSON.stringify(d.error), 2000) });
  }
  return out;
}

/** Dáng v5: khoá `"mint:0"`, `"spend:1"`. */
function readV5Failures(map: unknown): NodeFailure[] | null {
  if (!isRecord(map) || Object.keys(map).length === 0) return null;
  const out: NodeFailure[] = [];
  for (const [key, err] of Object.entries(map)) {
    const m = /^([a-z]+):(\d+)$/.exec(key);
    if (!m) return null;
    out.push({ purpose: m[1]!, index: Number(m[2]), code: null, detail: clip(JSON.stringify(err), 2000) });
  }
  return out;
}

/**
 * Đọc thân HTTP 200 của `/utils/txs/evaluate/utxos`. Ba dáng biết: `EvaluationResult`,
 * `EvaluationFailure.ScriptFailures` (Ogmios v5) và `EvaluationFailure.CnodeOgmiosV6Error`
 * (cổng Cnode bọc nguyên lỗi Ogmios v6: `{ code, message, data }`).
 */
export function parseNodeEvaluation(text: string): NodeEvaluation {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return other("unknown-shape", `không phải JSON: ${clip(text)}`);
  }
  if (!isRecord(body)) return other("unknown-shape", clip(text));
  if (body.fault) return other("fault", clip(JSON.stringify(body.fault)));
  const result = body.result;
  if (!isRecord(result)) return other("unknown-shape", clip(text));
  const accepted = result.EvaluationResult;
  if (isRecord(accepted) && Object.keys(accepted).length > 0 && !("EvaluationFailure" in result)) {
    return other("accept", clip(JSON.stringify(accepted)));
  }
  const failure = result.EvaluationFailure;
  if (isRecord(failure)) {
    const v5 = readV5Failures(failure.ScriptFailures);
    if (v5) return reject(v5, JSON.stringify(failure.ScriptFailures));
    const v6 = isRecord(failure.CnodeOgmiosV6Error) ? readV6Failures(failure.CnodeOgmiosV6Error.data) : null;
    if (v6) return reject(v6, JSON.stringify(failure.CnodeOgmiosV6Error));
  }
  return other("unknown-shape", clip(text));
}

/** Một dòng cho cột `nodeEval`. */
export function describeNodeEvaluation(e: NodeEvaluation): string {
  switch (e.verdict) {
    case "accept": return `NODE-ACCEPT (mọi redeemer chạy xanh): ${e.detail}`;
    case "reject":
      return `NODE-REJECT [trượt: ${e.failures.map((f) => `${f.purpose}:${f.index}${f.code === null ? "" : `(${f.code})`}`).join(", ")}]`;
    case "fault": return `NODE-FAULT: ${e.detail}`;
    case "unknown-shape": return `DÁNG LẠ: ${e.detail}`;
    case "unmeasured": return `KHÔNG ĐO ĐƯỢC: ${e.detail}`;
    case "skipped": return `BỎ QUA: ${e.detail}`;
  }
}

export interface MintIsolation {
  verdict: "isolated" | "not-isolated" | "unmeasured";
  detail: string;
}

/**
 * Tách phần Mint của một đòn tấn công mà Spend buộc phải trượt theo: so danh sách redeemer trượt
 * của đòn với một đối chứng cùng khuôn tx nhưng giá trị hợp lệ. `isolated` khi đòn trượt CẢ Mint
 * lẫn Spend, đối chứng CHỈ trượt Spend, và mọi lần trượt là script chạy ra lỗi.
 * Đòi đòn trượt cả Spend vì đó là bằng chứng node liệt kê ĐỦ chứ không dừng ở lỗi đầu tiên: node
 * chỉ báo lỗi đầu thì đối chứng "không có mint" không nói lên gì.
 * Dáng v5 không mang mã lỗi nên luôn ra `unmeasured`. So theo loại redeemer, không theo chỉ số: hai tx
 * có tập input khác nhau nên cùng một ô có thể mang chỉ số khác.
 */
export function compareMintIsolation(attack: NodeEvaluation, control: NodeEvaluation): MintIsolation {
  if (attack.verdict !== "reject" || control.verdict !== "reject") {
    return { verdict: "unmeasured", detail: `đòn: ${attack.verdict}, đối chứng: ${control.verdict} — cần cả hai là reject` };
  }
  const odd = [...attack.failures, ...control.failures].find((f) => f.code !== OGMIOS_SCRIPT_FAILED);
  if (odd) {
    return { verdict: "unmeasured", detail: `${odd.purpose}:${odd.index} trượt với ${odd.code === null ? "lỗi không mang mã (dáng v5)" : `mã ${odd.code}`}, không chứng minh được là script trả lỗi` };
  }
  const has = (e: NodeEvaluation, purpose: string): boolean => e.failures.some((f) => f.purpose === purpose);
  const list = `đòn ${describeNodeEvaluation(attack)}; đối chứng ${describeNodeEvaluation(control)}`;
  if (has(attack, "mint") && has(attack, "spend") && has(control, "spend") && !has(control, "mint")) {
    return { verdict: "isolated", detail: list };
  }
  return { verdict: "not-isolated", detail: list };
}
