// Registry/scripts/04_e2e_preprod.ts — kịch bản E2E trên Preprod cho sổ đăng ký.
//
// Chạy:  npm run e2e-preprod              → CHỈ DỰNG: dựng cả chuỗi giao dịch nối nhau (chain),
//                                           đánh giá script cục bộ, KHÔNG ký, KHÔNG gửi.
//        npm run e2e-preprod -- --submit  → ký + gửi các bước HỢP LỆ, chờ xác nhận từng bước.
//
// Bước tấn công KHÔNG BAO GIỜ được gửi, ở cả hai chế độ: một tx trượt phase-2 mà lên chuỗi là
// mất collateral. Bằng chứng "bị từ chối" là lần đánh giá UPLC cục bộ khi dựng (`complete`),
// cùng bộ đánh giá với node. Mỗi bước tấn công là MỘT đột biến của một bước hợp lệ đã dựng
// xanh ngay trước nó ⇒ lần trượt là do đột biến đó, không phải lỗi dựng chung. Nó KHÔNG cho
// biết CHỐT nào từ chối: validator build không bật trace, lỗi chỉ ghi `Mint[0]`/`Spend[n]`.
// Cột `checkpoint` là chốt KỲ VỌNG, chưa được quy. Muốn ghim một chốt thì dùng bài aiken gỡ
// đúng chốt đó; một bước ở đây xanh KHÔNG chứng minh chốt khai còn sống.
//
// Phán quyết thứ hai — bộ đánh giá phía node: với cổng khuôn blockfrost và `--submit`, mỗi bước
// tấn công còn được gửi THÂN TX CHƯA KÝ tới `/utils/txs/evaluate/utxos` (KHÔNG BAO GIỜ tới
// `/tx/submit`). Node trả lỗi theo TỪNG redeemer (`mint:0`, `spend:1`…), nên tách được
// "Mint trượt" khỏi "Spend trượt" khi lucid cục bộ chỉ báo lỗi đầu tiên. Ghi vào cột `nodeEval`.
// Chế độ CHỈ DỰNG thì bỏ qua: các ô nối chuỗi chưa lên chuỗi, node không biết chúng.
//
// Bước "gap đã biết" (cũng không gửi): những việc mà sổ quyết định ghi là validator CỐ Ý không
// chặn (trùng `platform_id` khi authority ký, di trú tới một script không tiêu được) hoặc đang
// có issue mở. Kỳ vọng hiện tại là ĐƯỢC NHẬN; khi bản vá gộp thì kết quả lật thành GAP-CLOSED,
// và tệp kết quả ghi rõ lật chiều nào. (app_signer trỏ script nội bộ từng là gap #48; đóng ở #50,
// nay là bước tấn công A-R9…A-R11.)
//
// Kho giả (custody) và cổng quản trị giả: dựng bằng NATIVE script, không đụng Treasury thật.
// Lý do + R-BIND kiểm gì: scripts/README.md mục "E2E Preprod".
//
// Biến môi trường (trung tính, mã không biết khoá nằm ở đâu):
//   WALLET_SEED        ví trả phí + registry_authority (account 0) + khoá quản trị (account 1)
//   NETWORK            phải là Preprod (Preview/Mainnet bị từ chối)
//   CHAIN_API_*        xem config.ts
//   E2E_PLATFORM_ID    tuỳ chọn, ASCII, PHẢI bắt đầu bằng "e2e-test-", ≤ 24 ký tự (thêm `-custody` vẫn ≤ 32 byte tên asset). Mặc định e2e-test-1221.

import {
  Lucid, getAddressDetails, scriptFromNative, mintingPolicyToId, validatorToScriptHash,
  validatorToAddress, credentialToAddress, scriptHashToCredential, keyHashToCredential,
  walletFromSeed,
  type LucidEvolution, type UTxO, type Assets, type Script, type TxBuilder, type Native,
} from "@lucid-evolution/lucid";
import { writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import {
  NETWORK, WALLET_SEED, resolveChainApi, makeProvider, koiosAuthHeaders, blockfrostAuthHeaders,
  applyRegistry, explorerTx,
  txValidityForTimeBucket, validityFitsOneBucket, asciiToHex,
} from "./config.js";
import {
  planRegister, planUpdateEntry, type CustodyRef,
} from "../offchain/src/registrationBuilder.js";
import {
  platformEntryToCbor, platformEntryFromCbor, updateEntryRedeemerToCbor,
  migrateEntryRedeemerToCbor,
} from "../offchain/src/registryDatum.js";
import type { PlatformEntry, PlatformConfig, RegistryScripts, AppSigner } from "../offchain/src/types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const E2E_RESULT_PATH = resolve(__dirname, "e2e-preprod-result.json");

// ── Kết quả ────────────────────────────────────────────────────

type Expect = "pass" | "reject" | "gap-accept";
type Outcome =
  | "PASS-BUILT"          // hợp lệ, đã dựng + đánh giá xanh, CHƯA gửi
  | "PASS-SUBMITTED"      // hợp lệ, đã gửi + xác nhận
  | "REJECTED"            // tấn công bị đánh giá từ chối — đúng kỳ vọng
  | "GAP-ACCEPTED"        // gap đã biết, đánh giá NHẬN — đúng hiện trạng sổ quyết định
  | "GAP-CLOSED"          // gap đã biết, nay bị TỪ CHỐI — hiện trạng đã đổi, cập nhật sổ
  | "UNEXPECTED-ACCEPT"   // tấn công lọt — LỖI
  | "UNEXPECTED-REJECT"   // bước hợp lệ trượt — LỖI
  | "BUILD-ERROR"         // trượt nhưng KHÔNG phải ở script (thiếu tiền, mạng…) — không là bằng chứng
  | "SKIPPED";

interface StepResult {
  id: string;
  title: string;
  builder: string;
  signers: string[];
  expect: Expect;
  checkpoint: string;     // chốt validator KỲ VỌNG (hàm/nhãn trong .ak) — chưa quy: build không trace
  outcome: Outcome;
  txHash: string | null;
  link: string | null;
  error: string | null;
  nodeEval: string | null; // phán quyết bộ đánh giá phía node (chỉ bước tấn công/gap, chỉ khi --submit)
}

const results: StepResult[] = [];

// Lỗi đánh giá script của lucid mang một trong các dấu này. Không khớp ⇒ BUILD-ERROR: trượt vì
// lý do khác (thiếu UTxO, mạng) thì KHÔNG được ghi là "validator từ chối".
// Chữ "script" trơn KHÔNG đủ: lỗi thiếu tiền của lucid cũng nhắc "UTxOs with reference scripts".
const SCRIPT_FAIL_MARK = /failed script execution|evaluat(e|ion|ing)|uplc|phase.?2|exunits?\b|budget/i;

function errText(e: unknown): string {
  if (e instanceof Error) {
    const cause = (e as { cause?: unknown }).cause;
    const c = cause === undefined ? "" : ` | cause: ${typeof cause === "string" ? cause : safeJson(cause)}`;
    return `${e.name}: ${e.message}${c}`.slice(0, 1200);
  }
  return (typeof e === "string" ? e : safeJson(e)).slice(0, 1200);
}

function safeJson(x: unknown): string {
  try {
    return JSON.stringify(x, (_k, v) => (typeof v === "bigint" ? v.toString() : v));
  } catch {
    return String(x);
  }
}

// ── Tham số + kiểm đầu vào ─────────────────────────────────────

const SUBMIT = process.argv.includes("--submit");

function platformIdAscii(): string {
  const raw = (process.env.E2E_PLATFORM_ID ?? "").trim() || "e2e-test-1221";
  if (!raw.startsWith("e2e-test-")) {
    throw new Error(`E2E-ID: E2E_PLATFORM_ID phải bắt đầu bằng "e2e-test-" (nhận '${raw}') — không dùng id dịch vụ thật`);
  }
  // ≤ 24: instance_id = id + "-custody" (8 byte) phải vừa trần 32 byte của tên asset.
  if (!/^[a-z0-9-]{1,24}$/.test(raw)) {
    throw new Error(`E2E-ID: E2E_PLATFORM_ID chỉ gồm [a-z0-9-], ≤ 24 ký tự (nhận '${raw}')`);
  }
  return raw;
}

function pkhOf(address: string): string {
  const h = getAddressDetails(address).paymentCredential?.hash;
  if (!h) throw new Error(`không lấy được payment key hash từ ${address}`);
  return h;
}

function assetsToMap(a: Assets): Record<string, bigint> {
  const out: Record<string, bigint> = {};
  for (const [unit, q] of Object.entries(a)) {
    out[unit === "lovelace" ? "|" : `${unit.slice(0, 56)}|${unit.slice(56)}`] = q;
  }
  return out;
}

function findOut(utxos: UTxO[], pred: (u: UTxO) => boolean, what: string): UTxO {
  const u = utxos.find(pred);
  if (!u) throw new Error(`E2E-CHAIN: không thấy ${what} trong output của bước trước`);
  return u;
}

// ── Khung chạy bước ────────────────────────────────────────────

/**
 * Chờ tx có ≥1 xác nhận. Với cổng Koios, hỏi thẳng `/tx_status`: `awaitTx` của thư viện đọc
 * `/tx_info` theo một khuôn cũ và NÉM ParseError dù tx đã lên chuỗi (đo 2026-12-19: tx S1
 * có 19 xác nhận mà bước vẫn bị ghi BUILD-ERROR). Quá hạn ⇒ NÉM, không coi là đã xác nhận.
 */
async function awaitConfirmed(lucid: LucidEvolution, hash: string, timeoutMs = 10 * 60_000): Promise<void> {
  const api = resolveChainApi();
  if (api?.kind !== "koios") { await lucid.awaitTx(hash, 5000); return; }
  const deadline = Date.now() + timeoutMs;
  let lastTransient = "";
  while (Date.now() < deadline) {
    let res: Response;
    try {
      res = await fetch(`${api.baseUrl}/tx_status`, {
        method: "POST",
        headers: { "content-type": "application/json", ...koiosAuthHeaders() },
        body: JSON.stringify({ _tx_hashes: [hash] }),
        signal: AbortSignal.timeout(30_000),
      });
    } catch (e) {
      // Mạng treo/đứt: tx có thể đã lên chuỗi — hỏi lại tới hạn, không kết luận hỏng.
      lastTransient = `lỗi mạng: ${(e as Error).message}`;
      await new Promise((r) => setTimeout(r, 5000));
      continue;
    }
    if (res.status === 429 || res.status >= 500) {
      lastTransient = `HTTP ${res.status}`;
      await new Promise((r) => setTimeout(r, 5000));
      continue;
    }
    if (!res.ok) throw new Error(`KOIOS-TX-STATUS: HTTP ${res.status} khi hỏi ${hash}`);
    const body: unknown = await res.json();
    if (!Array.isArray(body) || body.length !== 1 || typeof body[0] !== "object" || body[0] === null) {
      throw new Error(`KOIOS-TX-STATUS: dáng trả về lạ cho ${hash}`);
    }
    const n = (body[0] as { num_confirmations?: unknown }).num_confirmations;
    if (typeof n === "number" && n >= 1) return;
    if (n !== null && n !== undefined && typeof n !== "number") {
      throw new Error(`KOIOS-TX-STATUS: num_confirmations không phải số cho ${hash}`);
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error(
    `KOIOS-TX-STATUS: quá ${timeoutMs / 1000}s chưa thấy ${hash} lên chuỗi`
    + (lastTransient ? ` (lần lỗi tạm gần nhất: ${lastTransient})` : ""),
  );
}

interface Ctx {
  lucid: LucidEvolution;
  govKey: string;          // khoá ký của cổng quản trị (account 1) — KHÔNG in
  walletKey: string;       // khoá thanh toán của ví (account 0) — KHÔNG in
}

/**
 * Bước HỢP LỆ: dựng bằng `chain()` để bước sau tiêu được output của nó mà không cần chờ chuỗi.
 * `--submit` ⇒ ký (ví + khoá quản trị nếu cần) + gửi + chờ xác nhận.
 * Trượt ⇒ NÉM: các bước sau phụ thuộc trạng thái này, chạy tiếp là dựng trên cát.
 */
async function positive(
  ctx: Ctx, meta: Omit<StepResult, "outcome" | "txHash" | "link" | "error" | "expect" | "nodeEval">,
  needsGovSig: boolean, build: () => TxBuilder,
): Promise<UTxO[]> {
  const row: StepResult = { ...meta, expect: "pass", outcome: "UNEXPECTED-REJECT", txHash: null, link: null, error: null, nodeEval: null };
  results.push(row);
  let derived: UTxO[];
  try {
    const [newWallet, outs, signer] = await build().chain();
    ctx.lucid.overrideUTxOs(newWallet);
    derived = outs;
    row.txHash = signer.toHash();
    if (SUBMIT) {
      // Ký thẳng bằng khoá ví, không qua sign.withWallet(): hàm đó chọn khoá cần ký theo danh
      // sách UTxO ví hỏi lại từ nhà cung cấp, và danh sách ấy trễ sau chuỗi (đo 2026-12-19:
      // S4 thiếu chữ ký ví, MissingVKeyWitnessesUTXOW, ngay sau S3 đã xác nhận).
      let s = signer.sign.withPrivateKey(ctx.walletKey);
      if (needsGovSig) s = s.sign.withPrivateKey(ctx.govKey);
      const signed = await s.complete();
      const hash = await signed.submit();
      if (hash !== row.txHash) throw new Error(`hash gửi ${hash} khác hash dựng ${row.txHash}`);
      console.log(`   … đã gửi ${hash}, chờ xác nhận`);
      await awaitConfirmed(ctx.lucid, hash);
      row.outcome = "PASS-SUBMITTED";
    } else {
      row.outcome = "PASS-BUILT";
    }
    row.link = explorerTx(row.txHash);
  } catch (e) {
    row.error = errText(e);
    row.outcome = SCRIPT_FAIL_MARK.test(row.error) ? "UNEXPECTED-REJECT" : "BUILD-ERROR";
    report(row);
    throw new Error(`bước hợp lệ ${row.id} trượt — dừng chuỗi`);
  }
  report(row);
  return derived;
}

// ── Bộ đánh giá phía node (chỉ bước tấn công/gap) ─────────────

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Phán quyết node gần nhất, do provider bọc ghi lại. Một biến vì probe chạy tuần tự. */
let nodeEvalCaptured: string | null = null;

/**
 * Gửi thân tx CHƯA KÝ tới `/utils/txs/evaluate/utxos` của cổng khuôn blockfrost. Chỉ đánh giá,
 * không bao giờ gửi. `additionalUtxoSet` rỗng: chỉ gọi khi `--submit`, lúc đó mọi ô tx tiêu đã
 * lên chuỗi. 429 ⇒ chờ đúng `Retry-After` rồi hỏi lại, không hỏi dồn.
 * Trả chuỗi tóm tắt cho cột `nodeEval`; dáng lạ thì trả nhãn KÊU TO kèm thân thô, không đoán.
 */
async function nodeEvaluate(cborHex: string): Promise<string> {
  const api = resolveChainApi();
  if (api?.kind !== "blockfrost") return "BỎ QUA: cổng không phải khuôn blockfrost";
  for (let attempt = 1; attempt <= 6; attempt++) {
    let res: Response;
    try {
      res = await fetch(`${api.baseUrl}/utils/txs/evaluate/utxos`, {
        method: "POST",
        headers: { "content-type": "application/json", ...blockfrostAuthHeaders() },
        body: JSON.stringify({ cbor: cborHex, additionalUtxoSet: [] }),
        signal: AbortSignal.timeout(60_000),
      });
    } catch (e) {
      return `KHÔNG ĐO ĐƯỢC: lỗi mạng ${(e as Error).message}`;
    }
    if (res.status === 429) {
      const ra = Number(res.headers.get("retry-after"));
      await sleep(Number.isFinite(ra) && ra > 0 ? ra * 1000 : 10_000);
      continue;
    }
    const text = await res.text();
    if (!res.ok) return `KHÔNG ĐO ĐƯỢC: HTTP ${res.status} ${text.slice(0, 400)}`;
    return summarizeNodeEval(text);
  }
  return "KHÔNG ĐO ĐƯỢC: 429 sáu lần liền";
}

function summarizeNodeEval(text: string): string {
  let body: { fault?: { string?: string }; result?: Record<string, unknown> };
  try {
    body = JSON.parse(text);
  } catch {
    return `DÁNG LẠ (không phải JSON): ${text.slice(0, 400)}`;
  }
  if (body.fault) return `NODE-FAULT: ${(body.fault.string ?? safeJson(body.fault)).slice(0, 400)}`;
  const result = body.result;
  if (result && typeof result === "object" && "EvaluationResult" in result) {
    return `NODE-ACCEPT (mọi redeemer chạy xanh): ${safeJson(result.EvaluationResult).slice(0, 400)}`;
  }
  const failure = result && typeof result === "object" ? (result as { EvaluationFailure?: unknown }).EvaluationFailure : undefined;
  const scriptFailures = failure && typeof failure === "object"
    ? (failure as { ScriptFailures?: Record<string, unknown> }).ScriptFailures : undefined;
  if (scriptFailures && typeof scriptFailures === "object") {
    return `NODE-REJECT [trượt: ${Object.keys(scriptFailures).join(", ")}] ${safeJson(scriptFailures).slice(0, 900)}`;
  }
  // Cổng Cnode (đo 2026-12-21) bọc lỗi Ogmios v6 thành
  // EvaluationFailure.CnodeOgmiosV6Error.data[] = { validator: { index, purpose }, error }.
  // Liệt kê ĐỦ mọi validator trượt: đối chứng A-R13/A-R13c cần biết mint có nằm trong danh sách không.
  const v6 = failure && typeof failure === "object"
    ? (failure as { CnodeOgmiosV6Error?: { data?: unknown } }).CnodeOgmiosV6Error : undefined;
  if (v6 && Array.isArray(v6.data)) {
    const failed = v6.data.map((d) => {
      const v = (d as { validator?: { index?: unknown; purpose?: unknown } }).validator;
      if (!v || typeof v.purpose !== "string" || typeof v.index !== "number") {
        return `DÁNG LẠ(${safeJson(d).slice(0, 120)})`;
      }
      return `${v.purpose}:${v.index}`;
    });
    return `NODE-REJECT [trượt: ${failed.join(", ")}]`;
  }
  return `DÁNG LẠ: ${text.slice(0, 600)}`;
}

/**
 * Bọc provider: `evaluateTx` không trả đơn vị thực thi cho lucid mà ghi phán quyết node vào
 * `nodeEvalCaptured` rồi NÉM ⇒ `complete({ localUPLCEval: false })` không bao giờ ra một tx
 * dùng được. Bước hợp lệ dùng đánh giá cục bộ (mặc định) nên không đi qua đây.
 */
function withNodeEvalCapture<P extends object>(provider: P): P {
  return new Proxy(provider, {
    get(target, prop, receiver) {
      if (prop === "evaluateTx") {
        return async (tx: string) => {
          nodeEvalCaptured = await nodeEvaluate(tx);
          throw new Error("NODE-EVAL-CAPTURED");
        };
      }
      const v = Reflect.get(target, prop, receiver);
      return typeof v === "function" ? v.bind(target) : v;
    },
  });
}

/** Bước TẤN CÔNG / GAP: chỉ dựng + đánh giá. Không bao giờ gửi. */
async function probe(
  meta: Omit<StepResult, "outcome" | "txHash" | "link" | "error" | "nodeEval">,
  build: () => TxBuilder,
): Promise<void> {
  const row: StepResult = { ...meta, outcome: "SKIPPED", txHash: null, link: null, error: null, nodeEval: null };
  results.push(row);
  try {
    const signer = await build().complete();
    row.txHash = signer.toHash();   // hash của tx ĐÃ DỰNG (không gửi) — để đối chiếu
    row.outcome = meta.expect === "gap-accept" ? "GAP-ACCEPTED" : "UNEXPECTED-ACCEPT";
  } catch (e) {
    row.error = errText(e);
    const scriptFail = SCRIPT_FAIL_MARK.test(row.error);
    if (!scriptFail) row.outcome = "BUILD-ERROR";
    else row.outcome = meta.expect === "gap-accept" ? "GAP-CLOSED" : "REJECTED";
  }
  // Phán quyết thứ hai, KHÔNG đổi `outcome` (kỳ vọng vẫn chấm theo đánh giá cục bộ như mọi lượt trước).
  if (!SUBMIT) row.nodeEval = "BỎ QUA: chế độ CHỈ DỰNG (ô nối chuỗi chưa lên chuỗi)";
  else if (resolveChainApi()?.kind !== "blockfrost") row.nodeEval = "BỎ QUA: cổng không phải khuôn blockfrost";
  else {
    nodeEvalCaptured = null;
    try {
      await build().complete({ localUPLCEval: false });
      row.nodeEval = "LẠ: dựng xong mà không qua evaluateTx";
    } catch (e) {
      row.nodeEval = nodeEvalCaptured ?? `KHÔNG TỚI NODE: ${errText(e).slice(0, 300)}`;
    }
  }
  report(row);
}

function report(r: StepResult): void {
  const ok = ["PASS-BUILT", "PASS-SUBMITTED", "REJECTED", "GAP-ACCEPTED"].includes(r.outcome);
  console.log(`${ok ? "✓" : "✗"} [${r.id}] ${r.title}`);
  console.log(`   kỳ vọng: ${r.expect} @ ${r.checkpoint}  →  ${r.outcome}${r.txHash ? `  tx ${r.txHash}` : ""}`);
  if (r.error) console.log(`   lỗi: ${r.error.slice(0, 300)}`);
  if (r.nodeEval) console.log(`   node: ${r.nodeEval.slice(0, 400)}`);
}

// ── Chương trình ───────────────────────────────────────────────

async function main(): Promise<void> {
  console.log(`=== Registry E2E Preprod — chế độ ${SUBMIT ? "GỬI THẬT (--submit)" : "CHỈ DỰNG (không ký, không gửi)"} ===\n`);

  if (NETWORK !== "Preprod") {
    throw new Error(`E2E-NET: kịch bản này chỉ chạy Preprod, NETWORK=${NETWORK}`);
  }
  const api = resolveChainApi();
  if (!api) throw new Error("E2E-API: chưa cấu hình CHAIN_API_KIND / CHAIN_API_BASE_URL / CHAIN_API_NETWORK");
  if (!WALLET_SEED) throw new Error("E2E-WALLET: thiếu WALLET_SEED");

  // Bọc provider: chỉ `evaluateTx` bị thay (đường đánh giá phía node của bước tấn công).
  const lucid = await Lucid(withNodeEvalCapture(makeProvider(api)), NETWORK);
  lucid.selectWallet.fromSeed(WALLET_SEED);
  const walletAddr = await lucid.wallet().address();
  const authPkh = pkhOf(walletAddr);

  // registry_authority của bản thử = khoá ví. Đặt REGISTRY_AUTHORITY khác thì DỪNG: đây là bản
  // triển khai thử riêng, không ký thay authority của ai.
  const envAuth = (process.env.REGISTRY_AUTHORITY ?? "").trim().toLowerCase();
  if (envAuth && envAuth !== authPkh) {
    throw new Error(`E2E-AUTH: REGISTRY_AUTHORITY (${envAuth}) khác khoá ví (${authPkh}) — bỏ biến đó cho E2E`);
  }

  const gov = walletFromSeed(WALLET_SEED, { network: NETWORK, addressType: "Enterprise", accountIndex: 1 });
  const govPkh = pkhOf(gov.address);
  const walletAcct = walletFromSeed(WALLET_SEED, { network: NETWORK, addressType: "Base", accountIndex: 0 });
  if (pkhOf(walletAcct.address) !== authPkh) {
    throw new Error("E2E-WALLET-KEY: khoá account 0 dẫn ra không khớp khoá ví đang chọn");
  }
  const ctx: Ctx = { lucid, govKey: gov.paymentKey, walletKey: walletAcct.paymentKey };

  // ── Script ─────────────────────────────────────────────────
  const r = await applyRegistry(authPkh);
  const scripts: RegistryScripts = {
    registryAuthority: authPkh, registryHash: r.registryHash, beaconPolicy: r.beaconPolicy,
  };
  const registrySpend: Script = r.registryScript;
  const beaconMint: Script = r.registryBeacon;

  // Kho giả + policy NFT kho + cổng quản trị: ba native script, ba hash KHÁC nhau (cấu trúc
  // khác nhau ⇒ CBOR khác ⇒ hash khác), đúng đòi hỏi GOV-DIST.
  const custodyNative: Native = { type: "all", scripts: [{ type: "sig", keyHash: authPkh }] };
  const seedNative: Native    = { type: "any", scripts: [{ type: "sig", keyHash: authPkh }] };
  const govNative: Native     = { type: "sig", keyHash: govPkh };
  const custodyScript = scriptFromNative(custodyNative);
  const seedScript = scriptFromNative(seedNative);
  const govScript = scriptFromNative(govNative);
  const custodyHash = validatorToScriptHash(custodyScript);
  const seedPolicy = mintingPolicyToId(seedScript);
  const govRef = validatorToScriptHash(govScript);
  const custodyAddr = validatorToAddress(NETWORK, custodyScript);
  const govAddr = validatorToAddress(NETWORK, govScript);
  const registryStakedAddr = credentialToAddress(
    NETWORK, scriptHashToCredential(r.registryHash), keyHashToCredential(authPkh),
  );

  const pidAscii = platformIdAscii();
  const platformId = asciiToHex(pidAscii);
  const instanceId = asciiToHex(`${pidAscii}-custody`);
  const beaconUnit = r.beaconPolicy + platformId;
  const seedUnit = seedPolicy + instanceId;

  console.log(`Ví (authority):     ${walletAddr}`);
  console.log(`authority pkh:      ${authPkh}`);
  console.log(`khoá quản trị pkh:  ${govPkh}  (account 1 của cùng ví)`);
  console.log(`registry hash:      ${r.registryHash}`);
  console.log(`registry address:   ${r.registryAddr}`);
  console.log(`beacon policy:      ${r.beaconPolicy}`);
  console.log(`kho giả (custody):  ${custodyHash}  @ ${custodyAddr}`);
  console.log(`policy NFT kho:     ${seedPolicy}`);
  console.log(`governance_ref:     ${govRef}  @ ${govAddr}`);
  console.log(`platform_id:        ${pidAscii} (${platformId})\n`);

  // Chạy lại sau một lần đã gửi thật thì đăng ký lần hai = beacon TRÙNG id (authority ký thì
  // validator nhận — xem G1). Chặn từ đây.
  const existing = await lucid.utxosAtWithUnit(r.registryAddr, beaconUnit);
  if (existing.length > 0) {
    throw new Error(
      `E2E-DUP: đã có ô hồ sơ mang beacon ${pidAscii} ở registry này (${existing[0]!.txHash}#${existing[0]!.outputIndex}). `
      + `Đặt E2E_PLATFORM_ID mới (vd e2e-test-<ngày>-2) thay vì đúc trùng.`,
    );
  }

  const A = `authority(${authPkh.slice(0, 8)}…)`;
  const G = `quản trị(${govPkh.slice(0, 8)}…)`;

  // ── S0: dựng kho giả + ô quản trị ─────────────────────────
  const s0 = await positive(ctx, {
    id: "S0", title: "Dựng kho giả (NFT kho → địa chỉ kho native) + ô cổng quản trị",
    builder: "lucid trực tiếp (native script)", signers: [A], checkpoint: "— (không chạm validator registry)",
  }, false, () => lucid.newTx()
    .mintAssets({ [seedUnit]: 1n })
    .attach.MintingPolicy(seedScript)
    .pay.ToAddress(custodyAddr, { lovelace: 2_000_000n, [seedUnit]: 1n })
    .pay.ToAddress(govAddr, { lovelace: 2_000_000n })
    // Ô PHỤ ở địa chỉ kho, chỉ ADA: A-R12 tiêu nó để thoả R-GOVLIVE khi governance_ref =
    // custody_hash, trong khi ô kho mang NFT vẫn là reference input cho R-BIND.
    .pay.ToAddress(custodyAddr, { lovelace: 2_000_000n })
    .addSignerKey(authPkh));
  const custodyUtxo = findOut(s0, (u) => (u.assets[seedUnit] ?? 0n) === 1n, "ô kho giả");
  const custodySpare = findOut(s0,
    (u) => u.address === custodyAddr && (u.assets[seedUnit] ?? 0n) === 0n, "ô phụ ở địa chỉ kho");
  let govUtxo = findOut(s0, (u) => u.address === govAddr, "ô quản trị");

  // ── Hồ sơ hợp lệ (dùng builder của SDK) ──────────────────
  const now = BigInt(Date.now());
  const validity = txValidityForTimeBucket(now - 60_000n, 3_600_000n);
  if (!validityFitsOneBucket(validity)) {
    throw new Error(`E2E-TTL: cửa sổ hiệu lực vắt qua biên ô thời gian — chạy lại sau ${validity.msLeftInBucket}ms`);
  }
  const appSigner0: AppSigner = { kind: "VerificationKey", hash: authPkh };
  const config: PlatformConfig = {
    platformId, instanceId,
    acceptedAssets: [{ policy: "", name: "" }],
    buckets: [],
    cutBps: 500n,
    governanceRef: govRef,
    seedPolicy,
    substrateFlags: 0n,
    appSigner: appSigner0,
    msPerTimeBucket: 432_000_000n,
    reservedMinAda: 2_000_000n,
    registryAuthority: authPkh,
    genesisRef: { transaction_id: custodyUtxo.txHash, output_index: BigInt(custodyUtxo.outputIndex) },
  };
  const custodyRef: CustodyRef = {
    value: assetsToMap(custodyUtxo.assets), scriptHash: custodyHash,
    txHash: custodyUtxo.txHash, outputIndex: custodyUtxo.outputIndex,
  };
  const plan = planRegister({
    config, scripts, custodyHash, seedPolicy,
    createdEpoch: validity.bucket,
    timeBucketWindow: { from: validity.bucket, to: validity.bucket },
    custodyUtxo: custodyRef,
    governanceProof: { spends: [{ scriptHash: govRef, txHash: govUtxo.txHash, outputIndex: govUtxo.outputIndex }] },
  });
  const goodEntry: PlatformEntry = plan.entry;

  /** Khuôn tx đăng ký; mọi đột biến đăng ký đi qua đây để đối chứng được với S1. */
  interface RegOpts {
    entry?: PlatformEntry; to?: string; signAuth?: boolean; consent?: boolean; readCustody?: boolean;
  }
  const registerTx = (o: RegOpts = {}): TxBuilder => {
    const e = o.entry ?? goodEntry;
    let t = lucid.newTx()
      .mintAssets({ [r.beaconPolicy + e.platform_id]: 1n }, plan.mintRedeemerCbor)
      .attach.MintingPolicy(beaconMint)
      .pay.ToAddressWithData(o.to ?? r.registryAddr, { kind: "inline", value: platformEntryToCbor(e) },
        { [r.beaconPolicy + e.platform_id]: 1n })
      .validFrom(Number(validity.validFrom))
      .validTo(Number(validity.validTo));
    if (o.signAuth ?? true) t = t.addSignerKey(authPkh);
    if (o.readCustody ?? true) t = t.readFrom([custodyUtxo]);
    if (o.consent ?? true) {
      t = t.collectFrom([govUtxo]).attach.SpendingValidator(govScript)
        .pay.ToAddress(govAddr, { lovelace: govUtxo.assets.lovelace ?? 2_000_000n })
        .addSignerKey(govPkh);
    }
    return t;
  };

  // ── Tấn công ở cửa đăng ký (trước S1) ─────────────────────
  await probe({ id: "A-R1", title: "Đúc beacon KHÔNG có chữ ký authority (chiếm dòng)", builder: "registerTx(signAuth=false)",
    signers: [G], expect: "reject", checkpoint: "registry_beacon.mint R-SIG `list.has(tx.extra_signatories, registry_authority)`" },
    () => registerTx({ signAuth: false }));
  await probe({ id: "A-R2", title: "Ô hồ sơ đặt ở địa chỉ lạ (địa chỉ kho giả)", builder: "registerTx(to=custodyAddr)",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-OUT-1 `util.is_at_script(entry_out.address, registry_hash)`" },
    () => registerTx({ to: custodyAddr }));
  await probe({ id: "A-R3", title: "Ô hồ sơ ở registry nhưng gắn stake credential", builder: "registerTx(to=registry+stake)",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-ADDR `util.has_no_stake_part`" },
    () => registerTx({ to: registryStakedAddr }));
  await probe({ id: "A-R4", title: "governance_ref = registry hash (tự đồng thuận vĩnh viễn)", builder: "registerTx(entry đột biến)",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-GOVLIVE (ô đồng thuận ở governance_ref cũ, không khớp hash mới). KHÔNG cô lập R-GOVSELF: gỡ chốt đó vẫn REJECTED. Bản R-GOVLIVE thoả: A-R13" },
    () => registerTx({ entry: { ...goodEntry, governance_ref: r.registryHash } }));
  await probe({ id: "A-R5", title: "governance_ref = custody_hash (giả mạo đồng thuận qua kho)", builder: "registerTx(entry đột biến)",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-GOVLIVE (ô kho chỉ được đọc, không tiêu). KHÔNG cô lập governance_ref_distinct: gỡ chốt đó vẫn REJECTED. Bản R-GOVLIVE thoả: A-R12" },
    () => registerTx({ entry: { ...goodEntry, governance_ref: custodyHash } }));
  await probe({ id: "A-R6", title: "created_epoch khai lùi một ô (giả vờ lâu đời)", builder: "registerTx(entry đột biến)",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-EPOCH `entry.created_epoch == util.current_time_bucket(tx)`" },
    () => registerTx({ entry: { ...goodEntry, created_epoch: goodEntry.created_epoch - 1n } }));
  await probe({ id: "A-R7", title: "Không có đồng thuận quản trị trong tx đăng ký", builder: "registerTx(consent=false)",
    signers: [A], expect: "reject", checkpoint: "registry_beacon.mint R-GOVLIVE `util.governance_consented`" },
    () => registerTx({ consent: false }));
  await probe({ id: "A-R8", title: "Hồ sơ CÓ KHO mà không đọc ô kho", builder: "registerTx(readCustody=false)",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-BIND `custody_bound`" },
    () => registerTx({ readCustody: false }));
  await probe({ id: "A-R9", title: "app_signer = Script(beacon_policy) — khoá ký chết", builder: "registerTx(entry đột biến)",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-WF `platform.app_signer_valid` (Script ≠ beacon_policy)" },
    () => registerTx({ entry: { ...goodEntry, app_signer: { kind: "Script", hash: r.beaconPolicy } } }));
  await probe({ id: "A-R10", title: "app_signer = Script(registry_hash) — khoá ký chết", builder: "registerTx(entry đột biến)",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-SIGNSELF `app_signer_not_script(registry_hash)`" },
    () => registerTx({ entry: { ...goodEntry, app_signer: { kind: "Script", hash: r.registryHash } } }));
  await probe({ id: "A-R11", title: "app_signer = Script(custody_hash) — khoá ký chết", builder: "registerTx(entry đột biến)",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-WF `platform.app_signer_valid` (Script ≠ custody_hash)" },
    () => registerTx({ entry: { ...goodEntry, app_signer: { kind: "Script", hash: custodyHash } } }));
  // #54 — bản CÔ LẬP của A-R5: R-GOVLIVE được THOẢ bằng một input tiêu từ chính Script(custody_hash)
  // (ô phụ ở địa chỉ kho native, authority ký), ô quản trị không có mặt. Khác S1 đúng hai chỗ:
  // giá trị `governance_ref` và input đồng thuận. Chốt so nằm trong R-WF (`entry_well_formed` →
  // `mutable_fields_valid` → `governance_ref_distinct`), chạy TRƯỚC R-GOVLIVE trong mã.
  await probe({ id: "A-R12", title: "governance_ref = custody_hash, R-GOVLIVE THOẢ bằng input tiêu từ địa chỉ kho",
    builder: "registerTx(entry đột biến, consent=false) + collectFrom(ô phụ ở địa chỉ kho)",
    signers: [A], expect: "reject",
    checkpoint: "registry_beacon.mint R-WF/R-GOVDIST `platform.governance_ref_distinct` (governance_ref ≠ custody_hash) — #54" },
    () => registerTx({ entry: { ...goodEntry, governance_ref: custodyHash }, consent: false })
      .collectFrom([custodySpare]).attach.SpendingValidator(custodyScript)
      .pay.ToAddress(custodyAddr, { lovelace: custodySpare.assets.lovelace ?? 2_000_000n }));

  // ── S1: đăng ký hợp lệ ────────────────────────────────────
  const s1 = await positive(ctx, {
    id: "S1", title: `Đăng ký ${pidAscii} (hồ sơ CÓ KHO, đồng thuận qua spend ô quản trị)`,
    builder: "planRegister → registerTx", signers: [A, G],
    checkpoint: "registry_beacon.mint: R-SIG · R-MINT-1/2 · R-OUT-1 · R-ADDR · R-NAME · R-POLICY · R-VER · R-WF · R-GOVSELF · R-GOVLIVE · R-VALUE · R-EPOCH · R-BIND",
  }, true, () => registerTx());
  let entryUtxo = findOut(s1, (u) => (u.assets[beaconUnit] ?? 0n) === 1n, "ô hồ sơ");
  govUtxo = findOut(s1, (u) => u.address === govAddr, "ô quản trị");

  // ── #54 — R-GOVSELF ở đường đúc, R-GOVLIVE THOẢ ───────────
  // governance_ref = Script(registry_hash) thì input đồng thuận phải ở địa chỉ registry. Ô duy
  // nhất ở đó là ô hồ sơ S1, tiêu bằng UpdateEntry giữ nguyên datum. GIỚI HẠN CẤU TRÚC: mọi
  // nhánh spend của registry cấm mint (U-MINT-0 `assets.is_zero(tx.mint)`, M-MINT-0) và chỉ cho
  // MỘT output ở registry (U-SINGLE); registry không có nhánh withdraw ⇒ KHÔNG có tx nào vừa
  // thoả R-GOVLIVE bằng Script(registry_hash) vừa để registry.spend xanh. Tx dưới vì thế trượt
  // CẢ ở Spend lẫn (kỳ vọng) Mint; lucid cục bộ chỉ báo redeemer trượt đầu tiên. Phán quyết node
  // (cột nodeEval, khi --submit) liệt kê TỪNG redeemer trượt; A-R13c là đối chứng cùng khuôn với
  // governance_ref hợp lệ — nếu ở đó node chỉ báo Spend mà A-R13 báo thêm Mint, thì lần trượt
  // Mint của A-R13 đến từ giá trị governance_ref (R-GOVLIVE thoả vì input registry có mặt).
  const pid2Ascii = `${pidAscii}-x`;   // id khác ⇒ beacon mới không đụng beacon S1 (R-OUT-1 đếm theo tên)
  const govSelfTx = (gref: string, withGovInput: boolean): TxBuilder => {
    const e: PlatformEntry = { ...goodEntry, platform_id: asciiToHex(pid2Ascii), governance_ref: gref };
    if (!entryUtxo.datum) throw new Error("E2E-CHAIN: ô hồ sơ không có inline datum");
    let t = lucid.newTx()
      .mintAssets({ [r.beaconPolicy + e.platform_id]: 1n }, plan.mintRedeemerCbor)
      .attach.MintingPolicy(beaconMint)
      .pay.ToAddressWithData(r.registryAddr, { kind: "inline", value: platformEntryToCbor(e) },
        { [r.beaconPolicy + e.platform_id]: 1n })
      .collectFrom([entryUtxo], updateEntryRedeemerToCbor())
      .attach.SpendingValidator(registrySpend)
      .pay.ToAddressWithData(r.registryAddr, { kind: "inline", value: entryUtxo.datum }, { ...entryUtxo.assets })
      .readFrom([custodyUtxo])
      .addSignerKey(authPkh)
      .validFrom(Number(validity.validFrom))
      .validTo(Number(validity.validTo));
    if (withGovInput) {
      t = t.collectFrom([govUtxo]).attach.SpendingValidator(govScript)
        .pay.ToAddress(govAddr, { lovelace: govUtxo.assets.lovelace ?? 2_000_000n })
        .addSignerKey(govPkh);
    }
    return t;
  };
  await probe({ id: "A-R13", title: "governance_ref = Script(registry_hash), R-GOVLIVE THOẢ bằng ô hồ sơ S1 tiêu cùng tx",
    builder: "govSelfTx(registry_hash): mint beacon mới + UpdateEntry ô hồ sơ S1",
    signers: [A], expect: "reject",
    checkpoint: "registry_beacon.mint R-GOVSELF `entry.governance_ref != registry_hash` — #54. "
      + "registry.spend CŨNG trượt (U-MINT-0/U-SINGLE): không dựng được tx cô lập, xem nodeEval" },
    () => govSelfTx(r.registryHash, false));
  await probe({ id: "A-R13c", title: "Đối chứng của A-R13: cùng khuôn, governance_ref hợp lệ + ô quản trị",
    builder: "govSelfTx(govRef) + ô quản trị",
    signers: [A, G], expect: "reject",
    checkpoint: "registry.spend U-MINT-0 / U-SINGLE (Spend trượt). Kỳ vọng node: Mint[0] KHÔNG nằm trong danh sách trượt" },
    () => govSelfTx(govRef, true));

  // ── Khuôn tx cập nhật ─────────────────────────────────────
  interface UpdOpts {
    out?: PlatformEntry; signAuth?: boolean; consent?: boolean; to?: string; dropNft?: boolean; burn?: boolean;
  }
  const curEntry = (): PlatformEntry => {
    if (!entryUtxo.datum) throw new Error("E2E-CHAIN: ô hồ sơ không có inline datum");
    return platformEntryFromCbor(entryUtxo.datum);
  };
  const updateTx = (o: UpdOpts): TxBuilder => {
    const out = o.out ?? curEntry();
    // Bỏ beacon khỏi output TRƯỚC khi gọi pay: builder chụp giá trị lúc gọi, xoá sau đó không có tác dụng.
    const keep: Assets = { ...entryUtxo.assets };
    if (o.dropNft || o.burn) delete keep[beaconUnit];
    let t = lucid.newTx()
      .collectFrom([entryUtxo], updateEntryRedeemerToCbor())
      .attach.SpendingValidator(registrySpend)
      .pay.ToAddressWithData(o.to ?? r.registryAddr, { kind: "inline", value: platformEntryToCbor(out) }, keep);
    if (o.dropNft) t = t.pay.ToAddress(walletAddr, { [beaconUnit]: 1n });
    if (o.burn) {
      t = t.mintAssets({ [beaconUnit]: -1n }, plan.mintRedeemerCbor).attach.MintingPolicy(beaconMint);
    }
    if (o.signAuth ?? true) t = t.addSignerKey(authPkh);
    if (o.consent ?? false) {
      t = t.collectFrom([govUtxo]).attach.SpendingValidator(govScript)
        .pay.ToAddress(govAddr, { lovelace: govUtxo.assets.lovelace ?? 2_000_000n })
        .addSignerKey(govPkh);
    }
    return t;
  };
  /** Đi qua builder của SDK để bước hợp lệ được kiểm gương off-chain trước khi dựng. */
  const planned = (changes: Parameters<typeof planUpdateEntry>[1], consent: boolean): PlatformEntry => {
    const v = assetsToMap(entryUtxo.assets);
    return planUpdateEntry(curEntry(), changes, scripts, {
      governanceConsent: consent,
      ...(consent ? { governanceProof: { spends: [{ scriptHash: govRef }] } } : {}),
      valueIn: v, valueOut: v,
    }).entryOut;
  };
  const advance = (outs: UTxO[]): void => {
    entryUtxo = findOut(outs, (u) => (u.assets[beaconUnit] ?? 0n) === 1n && u.address === r.registryAddr, "ô hồ sơ");
    const g = outs.find((u) => u.address === govAddr);
    if (g) govUtxo = g;
  };

  const newSigner: AppSigner = { kind: "VerificationKey", hash: govPkh };

  // ── (d) trường cần đồng thuận: app_signer ─────────────────
  await probe({ id: "A-U1", title: "Đổi app_signer KHÔNG có đồng thuận quản trị", builder: "updateTx(consent=false)",
    signers: [A], expect: "reject", checkpoint: "registry.spend UpdateEntry U-GOV `governed_fields_changed` ⇒ `governance_consented`" },
    () => updateTx({ out: { ...curEntry(), app_signer: newSigner } }));
  advance(await positive(ctx, {
    id: "S2", title: "Đổi app_signer CÓ đồng thuận (authority + quản trị)", builder: "planUpdateEntry → updateTx(consent)",
    signers: [A, G], checkpoint: "registry.spend UpdateEntry: U-SIG · U-GOV · U-ID · U-MUT · U-NFT · U-VALUE",
  }, true, () => updateTx({ out: planned({ app_signer: newSigner }, true), consent: true })));

  // ── (f) tấn công trên hồ sơ đang Active ───────────────────
  await probe({ id: "A-U2", title: "UpdateEntry (Pause) chỉ do khoá quản trị ký, không authority", builder: "updateTx(signAuth=false, consent)",
    signers: [G], expect: "reject", checkpoint: "registry.spend U-SIG (không phải pure_revive)" },
    () => updateTx({ out: { ...curEntry(), status: "Paused" }, signAuth: false, consent: true }));
  await probe({ id: "A-U3", title: "Rút beacon NFT ra khỏi ô hồ sơ (về ví)", builder: "updateTx(dropNft)",
    signers: [A, G], expect: "reject", checkpoint: "registry.spend U-NFT `has_one_nft(reg_out.value, …)`" },
    () => updateTx({ dropNft: true, consent: true }));
  await probe({ id: "A-U4", title: "Đốt beacon trong tx cập nhật", builder: "updateTx(burn)",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint `qty == 1` (redeemer đăng ký, số lượng -1). KHÔNG cô lập U-MINT-0" },
    () => updateTx({ burn: true, consent: true }));
  await probe({ id: "A-U5", title: "Ghi governance_ref = registry hash (khoá chết hồ sơ)", builder: "updateTx(consent)",
    signers: [A, G], expect: "reject", checkpoint: "registry.spend U-GOVSELF-OUT `entry_out.governance_ref != own_hash`" },
    () => updateTx({ out: { ...curEntry(), governance_ref: r.registryHash }, consent: true }));
  await probe({ id: "A-U6", title: "Retire KHÔNG có đồng thuận quản trị", builder: "updateTx(consent=false)",
    signers: [A], expect: "reject", checkpoint: "registry.spend U-GOV (`status → Retired` ⇒ needs_consent)" },
    () => updateTx({ out: { ...curEntry(), status: "Retired" } }));
  await probe({ id: "A-U7", title: "Đổi trường định danh (custody_hash)", builder: "updateTx(consent)",
    signers: [A, G], expect: "reject", checkpoint: "registry.spend U-ID `platform.identity_preserved`" },
    () => updateTx({ out: { ...curEntry(), custody_hash: govRef === seedPolicy ? custodyHash : seedPolicy }, consent: true }));
  await probe({ id: "A-U8", title: "Chuyển ô hồ sơ sang địa chỉ lạ (kho giả)", builder: "updateTx(to=custodyAddr)",
    signers: [A, G], expect: "reject", checkpoint: "registry.spend U-SINGLE `count_outputs_at_script(…, own_hash) == 1`" },
    () => updateTx({ to: custodyAddr, consent: true }));
  await probe({ id: "G1", title: "Đúc beacon TRÙNG platform_id, authority ký (gap đã biết)", builder: "registerTx()",
    signers: [A, G], expect: "gap-accept", checkpoint: "CONTRACT §3.2 — duy nhất bằng kỷ luật ký, không bằng state" },
    () => registerTx());
  await probe({ id: "G3", title: "Di trú tới Script(beacon_policy) — đích không tiêu được (gap đã biết)", builder: "lucid + migrateEntryRedeemerToCbor",
    signers: [A, G], expect: "gap-accept", checkpoint: "registry.ak M-DEST chỉ ép 28 byte (PoC newF)" },
    () => lucid.newTx()
      .collectFrom([entryUtxo], migrateEntryRedeemerToCbor(r.beaconPolicy, 3n))
      .attach.SpendingValidator(registrySpend)
      .pay.ToAddressWithData(
        credentialToAddress(NETWORK, scriptHashToCredential(r.beaconPolicy)),
        { kind: "inline", value: platformEntryToCbor({ ...curEntry(), spec_version: 3n }) },
        { ...entryUtxo.assets })
      .addSignerKey(authPkh)
      .collectFrom([govUtxo]).attach.SpendingValidator(govScript)
      .pay.ToAddress(govAddr, { lovelace: govUtxo.assets.lovelace ?? 2_000_000n })
      .addSignerKey(govPkh));

  // ── (c) cập nhật thường: Active → Paused, chỉ authority ───
  advance(await positive(ctx, {
    id: "S3", title: "Pause (Active → Paused), chỉ authority", builder: "planUpdateEntry → updateTx",
    signers: [A], checkpoint: "registry.spend U-SIG; không cần đồng thuận (đảo ngược được)",
  }, false, () => updateTx({ out: planned({ status: "Paused" }, false) })));

  // ── (e) hồi sinh ──────────────────────────────────────────
  await probe({ id: "A-V1", title: "Hồi sinh KÈM đổi app_signer, chỉ khoá quản trị ký", builder: "updateTx(signAuth=false, consent)",
    signers: [G], expect: "reject", checkpoint: "registry.spend U-SIG (`pure_revive` sai vì bản ghi khác ngoài status)" },
    () => updateTx({ out: { ...curEntry(), status: "Active", app_signer: appSigner0 }, signAuth: false, consent: true }));
  advance(await positive(ctx, {
    id: "S4", title: "Hồi sinh thuần tuý (Paused → Active) CHỈ bằng đồng thuận quản trị, không authority",
    builder: "planUpdateEntry → updateTx(signAuth=false, consent)", signers: [G],
    checkpoint: "registry.spend U-REVIVE `pure_revive && governance_consented`",
  }, true, () => updateTx({ out: planned({ status: "Active" }, true), signAuth: false, consent: true })));

  // ── Retire ────────────────────────────────────────────────
  advance(await positive(ctx, {
    id: "S5", title: "Retire CÓ đồng thuận (authority + quản trị)", builder: "planUpdateEntry → updateTx(consent)",
    signers: [A, G], checkpoint: "registry.spend U-GOV (→ Retired)",
  }, true, () => updateTx({ out: planned({ status: "Retired" }, true), consent: true })));
  await probe({ id: "A-T1", title: "Hồi sinh hồ sơ Retired (authority + quản trị đủ cả hai)", builder: "updateTx(consent)",
    signers: [A, G], expect: "reject", checkpoint: "registry.spend U-TERMINAL `entry_in.status != Retired` (PK9 — cố ý)" },
    () => updateTx({ out: { ...curEntry(), status: "Active" }, consent: true }));

  console.log("\nKhoá còn lại sau E2E (không tự thu hồi):");
  console.log(`   ô hồ sơ ${entryUtxo.txHash}#${entryUtxo.outputIndex}: ${entryUtxo.assets.lovelace ?? 0n} lovelace — `
    + "KHOÁ VĨNH VIỄN (beacon cấm đốt, Retired cấm Update; Migrate chỉ dời chỗ khoá)");
  console.log(`   ô kho giả: thu hồi được bằng chữ ký authority (native all[sig])`);
  console.log(`   ô quản trị: thu hồi được bằng khoá quản trị (native sig)`);
}

async function finish(fatal: string | null): Promise<void> {
  const bad = results.filter((x) => !["PASS-BUILT", "PASS-SUBMITTED", "REJECTED", "GAP-ACCEPTED"].includes(x.outcome));
  const out = {
    network: NETWORK,
    mode: SUBMIT ? "submit" : "build-only",
    ranAt: new Date().toISOString(),
    fatal,
    summary: {
      total: results.length,
      ok: results.length - bad.length,
      notOk: bad.map((x) => `${x.id}:${x.outcome}`),
    },
    steps: results,
  };
  await writeFile(E2E_RESULT_PATH, JSON.stringify(out, null, 2) + "\n", "utf8");
  console.log(`\nĐã ghi ${E2E_RESULT_PATH}`);
  console.log(`TỔNG KẾT: ${out.summary.ok}/${out.summary.total} bước đúng kỳ vọng`
    + (bad.length ? ` — lệch: ${out.summary.notOk.join(", ")}` : "")
    + (fatal ? ` — DỪNG: ${fatal}` : ""));
  if (fatal || bad.length) process.exitCode = 1;
}

main()
  .then(() => finish(null))
  .catch(async (e) => { await finish(errText(e)); });
