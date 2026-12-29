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
// Bước "gap đã biết" (cũng không gửi, trừ S13: đăng ký lại tên đã di trú, gửi để đo bộ quét hai đời): những việc mà sổ quyết định ghi là validator CỐ Ý không
// chặn (trùng `platform_id` khi authority ký, hai hồ sơ khai chung một kho, di trú tới một script
// lạ ngoài năm hash nằm trong hồ sơ, đúc lại tên của hồ sơ đã đóng) hoặc đang có issue mở. Kỳ vọng hiện tại là ĐƯỢC NHẬN; khi bản vá gộp thì kết quả lật thành GAP-CLOSED,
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
//   E2E_GOVERNANCE_KEY tuỳ chọn, khoá bech32 (ed25519_sk / ed25519e_sk) đóng cổng quản trị của
//                      platform. Mặc định account 1 của ví.
//   E2E_SECOND_KEY     tuỳ chọn, cùng dạng: danh tính THỨ HAI. Đóng người giả chủ ở các bước tấn
//                      công, rồi đóng cổng quản trị mới ở bước bàn giao. Mặc định account 2 của ví.
//   E2E_PLATFORM_ID    tuỳ chọn, ASCII, PHẢI bắt đầu bằng "e2e-test-", ≤ 24 ký tự (thêm `-custody` vẫn ≤ 32 byte tên asset). Mặc định e2e-test-1221.

import {
  Lucid, getAddressDetails, scriptFromNative, mintingPolicyToId, validatorToScriptHash,
  validatorToAddress, credentialToAddress, scriptHashToCredential, keyHashToCredential,
  walletFromSeed, CML,
  Constr, Data, type LucidEvolution, type UTxO, type Assets, type Script, type TxBuilder, type Native,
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
  planRegister, planUpdateEntry, planMigrateEntry, planCloseEntry, type CustodyRef,
} from "../offchain/src/registrationBuilder.js";
import {
  platformEntryToCbor, platformEntryFromCbor, updateEntryRedeemerToCbor,
  migrateEntryRedeemerToCbor, closeEntryRedeemerToCbor, burnBeaconRedeemerToCbor,
  registerPlatformRedeemerToCbor,
} from "../offchain/src/registryDatum.js";
import { findDuplicatePlatformIds, scanRegistry, type QueryUtxo } from "../offchain/src/registryQuery.js";
import {
  classifyBlockfrostTx, classifyKoiosStatus, parseRetryAfterMs, waitForConfirmation,
  type ConfirmationProbe,
} from "./txConfirmation.js";
import {
  compareMintIsolation, describeNodeEvaluation, nodeSkipped, nodeUnmeasured, parseNodeEvaluation,
  type MintIsolation, type NodeEvaluation, type NodeFailure,
} from "./nodeEvaluation.js";
import type { PlatformEntry, PlatformConfig, RegistryScripts, AppSigner } from "../offchain/src/types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const E2E_RESULT_PATH = resolve(__dirname, "e2e-preprod-result.json");

// ── Kết quả ────────────────────────────────────────────────────

type Expect = "pass" | "reject" | "gap-accept" | "accept-unsent" | "check";
type Outcome =
  | "PASS-BUILT"          // hợp lệ, đã dựng + đánh giá xanh, CHƯA gửi
  | "PASS-SUBMITTED"      // hợp lệ, đã gửi + xác nhận
  | "REJECTED"            // tấn công bị đánh giá từ chối — đúng kỳ vọng
  | "ACCEPTED-UNSENT"     // hợp lệ, đánh giá NHẬN, cố ý không gửi (gửi thì ô kẹt ở đích)
  | "CHECK-OK"            // đọc lại chuỗi, đúng điều mong đợi
  | "CHECK-FAILED"        // đọc lại chuỗi, sai — LỖI
  | "GAP-ACCEPTED"        // gap đã biết, đánh giá NHẬN — đúng hiện trạng sổ quyết định
  | "GAP-CLOSED"          // gap đã biết, nay bị TỪ CHỐI — hiện trạng đã đổi, cập nhật sổ
  | "UNEXPECTED-ACCEPT"   // tấn công lọt — LỖI
  | "UNEXPECTED-REJECT"   // bước hợp lệ trượt — LỖI
  | "SUBMITTED-UNCONFIRMED" // đã gửi, hết hạn chờ: có thể vẫn lên chuỗi, tra `link`
  | "BUILD-ERROR"         // trượt nhưng KHÔNG phải ở script (thiếu tiền, mạng…) — không là bằng chứng
  | "SKIPPED";

const OK_OUTCOMES: Outcome[] = [
  "PASS-BUILT", "PASS-SUBMITTED", "REJECTED", "GAP-ACCEPTED", "ACCEPTED-UNSENT", "CHECK-OK",
];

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
  nodeFailures: NodeFailure[] | null; // MỌI redeemer node báo trượt; null khi node không từ chối
}

const results: StepResult[] = [];
/** So A-R13 với A-R13c ở phía node. null = chưa tới bước đó. */
let mintIsolation: MintIsolation | null = null;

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
 * Chờ tx có ≥1 xác nhận, tối đa 10 phút ở MỌI loại cổng (`awaitTx` của thư viện không có hạn chờ).
 * Koios hỏi thẳng `/tx_status`: `awaitTx` đọc `/tx_info` theo một khuôn cũ và NÉM ParseError dù tx
 * đã lên chuỗi (đo 2026-12-19: tx S1 có 19 xác nhận mà bước vẫn bị ghi BUILD-ERROR).
 */
async function awaitConfirmed(hash: string): Promise<void> {
  const api = resolveChainApi();
  if (!api) throw new Error("E2E-API: mất cấu hình cổng khi đang chờ xác nhận");
  const probe = async (): Promise<ConfirmationProbe> => {
    let status: number, text: string, retryAfter: string | null;
    try {
      const signal = AbortSignal.timeout(30_000);
      const res = api.kind === "koios"
        ? await fetch(`${api.baseUrl}/tx_status`, {
            method: "POST",
            headers: { "content-type": "application/json", ...koiosAuthHeaders() },
            body: JSON.stringify({ _tx_hashes: [hash] }),
            signal,
          })
        : await fetch(`${api.baseUrl}/txs/${hash}`, { headers: blockfrostAuthHeaders(), signal });
      status = res.status;
      retryAfter = res.headers.get("retry-after");
      text = await res.text();
    } catch (e) {
      // Mạng treo/đứt: tx có thể đã lên chuỗi — hỏi lại tới hạn, không kết luận hỏng.
      return { state: "transient", reason: `lỗi mạng: ${(e as Error).message}` };
    }
    return api.kind === "koios"
      ? classifyKoiosStatus(status, text, hash, retryAfter)
      : classifyBlockfrostTx(status, text, hash, retryAfter);
  };
  await waitForConfirmation({ hash, probe });
}

interface Ctx {
  lucid: LucidEvolution;
  govKey: string;          // khoá ký của cổng quản trị (account 1) — KHÔNG in
  walletKey: string;       // khoá thanh toán của ví (account 0) — KHÔNG in
}

/**
 * Bước HỢP LỆ: dựng bằng `chain()` để bước sau tiêu được output của nó mà không cần chờ chuỗi.
 * `--submit` ⇒ ký (ví, cộng `extraKeys`: true = khoá quản trị, hoặc danh sách khoá) + gửi + chờ xác nhận.
 * Trượt ⇒ NÉM: các bước sau phụ thuộc trạng thái này, chạy tiếp là dựng trên cát.
 */
async function positive(
  ctx: Ctx, meta: Omit<StepResult, "outcome" | "txHash" | "link" | "error" | "expect" | "nodeEval" | "nodeFailures">,
  extraKeys: boolean | string[], build: () => TxBuilder,
): Promise<UTxO[]> {
  const row: StepResult = { ...meta, expect: "pass", outcome: "UNEXPECTED-REJECT", txHash: null, link: null, error: null, nodeEval: null, nodeFailures: null };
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
      const extra = extraKeys === true ? [ctx.govKey] : extraKeys === false ? [] : extraKeys;
      for (const k of extra) s = s.sign.withPrivateKey(k);
      const signed = await s.complete();
      const hash = await signed.submit();
      if (hash !== row.txHash) throw new Error(`hash gửi ${hash} khác hash dựng ${row.txHash}`);
      console.log(`   … đã gửi ${hash}, chờ xác nhận`);
      // Ghi link trước khi chờ: hết hạn chờ thì tx vẫn có thể lên chuỗi, bản ghi phải tra lại được.
      row.link = explorerTx(hash);
      await awaitConfirmed(hash);
      row.outcome = "PASS-SUBMITTED";
    } else {
      row.outcome = "PASS-BUILT";
    }
    row.link = explorerTx(row.txHash);
  } catch (e) {
    row.error = errText(e);
    row.outcome = row.error.includes("TX-CONFIRM-TIMEOUT") ? "SUBMITTED-UNCONFIRMED"
      : SCRIPT_FAIL_MARK.test(row.error) ? "UNEXPECTED-REJECT" : "BUILD-ERROR";
    report(row);
    throw new Error(`bước hợp lệ ${row.id} trượt — dừng chuỗi`);
  }
  report(row);
  return derived;
}

// ── Bộ đánh giá phía node (chỉ bước tấn công/gap) ─────────────

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Phán quyết node gần nhất, do provider bọc ghi lại. Một biến vì probe chạy tuần tự. */
let nodeEvalCaptured: NodeEvaluation | null = null;

/**
 * Gửi thân tx CHƯA KÝ tới `/utils/txs/evaluate/utxos` của cổng khuôn blockfrost. Chỉ đánh giá,
 * không bao giờ gửi. `additionalUtxoSet` rỗng: chỉ gọi khi `--submit`, lúc đó mọi ô tx tiêu đã
 * lên chuỗi. 429 ⇒ chờ đúng `Retry-After` rồi hỏi lại, không hỏi dồn;
 * cổng đòi chờ quá 2 phút thì ghi KHÔNG ĐO ĐƯỢC.
 */
async function nodeEvaluate(cborHex: string): Promise<NodeEvaluation> {
  const api = resolveChainApi();
  if (api?.kind !== "blockfrost") return nodeSkipped("cổng không phải khuôn blockfrost");
  for (let attempt = 1; attempt <= 6; attempt++) {
    let res: Response, text: string;
    try {
      res = await fetch(`${api.baseUrl}/utils/txs/evaluate/utxos`, {
        method: "POST",
        headers: { "content-type": "application/json", ...blockfrostAuthHeaders() },
        body: JSON.stringify({ cbor: cborHex, additionalUtxoSet: [] }),
        signal: AbortSignal.timeout(60_000),
      });
      text = await res.text();
    } catch (e) {
      return nodeUnmeasured(`lỗi mạng ${(e as Error).message}`);
    }
    if (res.status === 429) {
      const waitMs = parseRetryAfterMs(res.headers.get("retry-after")) ?? 10_000;
      if (waitMs > 120_000) return nodeUnmeasured(`429, cổng đòi chờ ${waitMs / 1000}s`);
      await sleep(waitMs);
      continue;
    }
    if (!res.ok) return nodeUnmeasured(`HTTP ${res.status} ${text}`);
    return parseNodeEvaluation(text);
  }
  return nodeUnmeasured("429 sáu lần liền");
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
  meta: Omit<StepResult, "outcome" | "txHash" | "link" | "error" | "nodeEval" | "nodeFailures">,
  build: () => TxBuilder,
): Promise<NodeEvaluation> {
  const row: StepResult = { ...meta, outcome: "SKIPPED", txHash: null, link: null, error: null, nodeEval: null, nodeFailures: null };
  results.push(row);
  try {
    const signer = await build().complete();
    row.txHash = signer.toHash();   // hash của tx ĐÃ DỰNG (không gửi) — để đối chiếu
    row.outcome = meta.expect === "gap-accept" ? "GAP-ACCEPTED"
      : meta.expect === "accept-unsent" ? "ACCEPTED-UNSENT" : "UNEXPECTED-ACCEPT";
  } catch (e) {
    row.error = errText(e);
    const scriptFail = SCRIPT_FAIL_MARK.test(row.error);
    if (!scriptFail) row.outcome = "BUILD-ERROR";
    else row.outcome = meta.expect === "gap-accept" ? "GAP-CLOSED"
      : meta.expect === "accept-unsent" ? "UNEXPECTED-REJECT" : "REJECTED";
  }
  // Phán quyết thứ hai, KHÔNG đổi `outcome` (kỳ vọng vẫn chấm theo đánh giá cục bộ như mọi lượt trước).
  let node: NodeEvaluation;
  if (!SUBMIT) node = nodeSkipped("chế độ CHỈ DỰNG (ô nối chuỗi chưa lên chuỗi)");
  else if (resolveChainApi()?.kind !== "blockfrost") node = nodeSkipped("cổng không phải khuôn blockfrost");
  else {
    nodeEvalCaptured = null;
    try {
      await build().complete({ localUPLCEval: false });
      node = nodeUnmeasured("dựng xong mà không qua evaluateTx");
    } catch (e) {
      node = nodeEvalCaptured ?? nodeUnmeasured(`không tới node: ${errText(e)}`);
    }
  }
  row.nodeEval = describeNodeEvaluation(node);
  row.nodeFailures = node.verdict === "reject" ? node.failures : null;
  report(row);
  return node;
}

/** Đọc lại chuỗi sau khi gửi. Nhà cung cấp có thể trễ sau xác nhận ⇒ hỏi lại tối đa mười lần. */
async function check(id: string, title: string, checkpoint: string, fn: () => Promise<string | null>): Promise<void> {
  if (!SUBMIT) { console.log(`– [${id}] ${title}: bỏ qua ở chế độ CHỈ DỰNG`); return; }
  const row: StepResult = { id, title, builder: "scanRegistry", signers: [], expect: "check", checkpoint,
    outcome: "CHECK-FAILED", txHash: null, link: null, error: null, nodeEval: null, nodeFailures: null };
  results.push(row);
  for (let i = 0; i < 10; i++) {
    try { row.error = await fn(); } catch (e) { row.error = errText(e); }
    if (row.error === null) { row.outcome = "CHECK-OK"; break; }
    await sleep(15_000);
  }
  report(row);
}

function keyHashOf(bech32Key: string): string {
  return CML.PrivateKey.from_bech32(bech32Key).to_public().hash().to_hex();
}

function report(r: StepResult): void {
  const ok = OK_OUTCOMES.includes(r.outcome);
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

  const accountKey = (accountIndex: number): string =>
    walletFromSeed(WALLET_SEED, { network: NETWORK, addressType: "Enterprise", accountIndex }).paymentKey;
  const govKey = (process.env.E2E_GOVERNANCE_KEY ?? "").trim() || accountKey(1);
  const secondKey = (process.env.E2E_SECOND_KEY ?? "").trim() || accountKey(2);
  const govPkh = keyHashOf(govKey);
  const secondPkh = keyHashOf(secondKey);
  if (new Set([authPkh, govPkh, secondPkh]).size !== 3) {
    throw new Error("E2E-KEYS: authority, khoá quản trị và danh tính thứ hai phải là ba khoá khác nhau");
  }
  const walletAcct = walletFromSeed(WALLET_SEED, { network: NETWORK, addressType: "Base", accountIndex: 0 });
  if (pkhOf(walletAcct.address) !== authPkh) {
    throw new Error("E2E-WALLET-KEY: khoá account 0 dẫn ra không khớp khoá ví đang chọn");
  }
  const ctx: Ctx = { lucid, govKey, walletKey: walletAcct.paymentKey };

  // ── Script ─────────────────────────────────────────────────
  const r = await applyRegistry(authPkh);
  const scripts: RegistryScripts = {
    registryAuthority: authPkh, registryHash: r.registryHash, beaconPolicy: r.beaconPolicy,
  };
  // Registry THỨ HAI: cùng mã, authority khác ⇒ hash khác. Đích của mọi bước di trú; authority của
  // nó là khoá quản trị, để chứng minh sau di trú quyền ký đi theo registry mới.
  const dest = await applyRegistry(govPkh);
  if (dest.registryHash === r.registryHash) throw new Error("E2E-DEST: hai registry trùng hash");
  const destSpend: Script = dest.registryScript;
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
  // Cổng quản trị của danh tính thứ hai (bàn giao governance_ref) + policy beacon GIẢ do nó tự đúc.
  const secondScript = scriptFromNative({ type: "sig", keyHash: secondPkh });
  const secondRef = validatorToScriptHash(secondScript);
  const secondAddr = validatorToAddress(NETWORK, secondScript);
  const forgedScript = scriptFromNative({ type: "all", scripts: [{ type: "sig", keyHash: secondPkh }] });
  const forgedPolicy = mintingPolicyToId(forgedScript);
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
  console.log(`khoá quản trị pkh:  ${govPkh}`);
  console.log(`danh tính thứ hai:  ${secondPkh}`);
  console.log(`registry đích:      ${dest.registryHash}  @ ${dest.registryAddr}`);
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
  const X = `danh tính thứ hai(${secondPkh.slice(0, 8)}…)`;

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
    // Ô ở cổng quản trị của danh tính thứ hai: đồng thuận GIẢ ở A-I2, đồng thuận MỚI khi bàn giao.
    .pay.ToAddress(secondAddr, { lovelace: 2_000_000n })
    .addSignerKey(authPkh));
  const custodyUtxo = findOut(s0, (u) => (u.assets[seedUnit] ?? 0n) === 1n, "ô kho giả");
  const custodySpare = findOut(s0,
    (u) => u.address === custodyAddr && (u.assets[seedUnit] ?? 0n) === 0n, "ô phụ ở địa chỉ kho");
  let govUtxo = findOut(s0, (u) => u.address === govAddr, "ô quản trị");
  const secondUtxo = findOut(s0, (u) => u.address === secondAddr, "ô quản trị thứ hai");

  // ── Hồ sơ hợp lệ (dùng builder của SDK) ──────────────────
  const now = BigInt(Date.now());
  const validity = txValidityForTimeBucket(now - 60_000n, 10_800_000n);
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

  // ── Giả chủ + mint chéo ở cửa đăng ký ─────────────────────
  /** Khuôn đúc tự do: tên + số lượng token đúc, token đặt ở đâu, thêm ký/thêm mint. */
  const rawMint = (mint: Assets, outs: { to: string; entry?: PlatformEntry; assets: Assets }[], signer = authPkh): TxBuilder => {
    let t = lucid.newTx().mintAssets(mint, plan.mintRedeemerCbor).attach.MintingPolicy(beaconMint)
      .readFrom([custodyUtxo]).addSignerKey(signer)
      .collectFrom([govUtxo]).attach.SpendingValidator(govScript)
      .pay.ToAddress(govAddr, { lovelace: govUtxo.assets.lovelace ?? 2_000_000n }).addSignerKey(govPkh)
      .validFrom(Number(validity.validFrom)).validTo(Number(validity.validTo));
    for (const o of outs) {
      t = o.entry
        ? t.pay.ToAddressWithData(o.to, { kind: "inline", value: platformEntryToCbor(o.entry) }, o.assets)
        : t.pay.ToAddress(o.to, o.assets);
    }
    return t;
  };
  const otherId = asciiToHex(`${pidAscii}-b`);
  const otherUnit = r.beaconPolicy + otherId;
  await probe({ id: "A-I1", title: "Giả chủ: danh tính thứ hai ký thay authority để đăng ký", builder: "rawMint(signer=danh tính thứ hai)",
    signers: [X, G], expect: "reject", checkpoint: "registry_beacon.mint R-SIG" },
    () => rawMint({ [beaconUnit]: 1n }, [{ to: r.registryAddr, entry: goodEntry, assets: { [beaconUnit]: 1n } }], secondPkh));
  await probe({ id: "A-X1", title: "Mint chéo: beacon mang tên platform khác với platform_id trong hồ sơ", builder: "rawMint",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-NAME `entry.platform_id == platform_id`" },
    () => rawMint({ [otherUnit]: 1n }, [{ to: r.registryAddr, entry: goodEntry, assets: { [otherUnit]: 1n } }]));
  await probe({ id: "A-X2", title: "Mint chéo: hai beacon của hai platform trong một giao dịch", builder: "rawMint",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-MINT-1 `dict.size(own_tokens) == 1`" },
    () => rawMint({ [beaconUnit]: 1n, [otherUnit]: 1n }, [
      { to: r.registryAddr, entry: goodEntry, assets: { [beaconUnit]: 1n } },
      { to: r.registryAddr, entry: { ...goodEntry, platform_id: otherId }, assets: { [otherUnit]: 1n } }]));
  await probe({ id: "A-X3", title: "Đúc hai beacon cùng tên, giữ một cái ở ví", builder: "rawMint",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-MINT-1 `qty == 1`" },
    () => rawMint({ [beaconUnit]: 2n }, [
      { to: r.registryAddr, entry: goodEntry, assets: { [beaconUnit]: 1n } }, { to: walletAddr, assets: { [beaconUnit]: 1n } }]));
  await probe({ id: "A-X4", title: "Hồ sơ vào registry nhưng beacon về ví", builder: "rawMint",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-OUT-1 (output mang beacon phải ở registry)" },
    () => rawMint({ [beaconUnit]: 1n }, [
      { to: r.registryAddr, entry: goodEntry, assets: { lovelace: 3_000_000n } }, { to: walletAddr, assets: { [beaconUnit]: 1n } }]));
  await probe({ id: "A-X5", title: "Mint thêm một policy khác trong giao dịch đăng ký (NFT kho thứ hai)", builder: "rawMint + mint NFT kho",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-MINT-2 `list.length(assets.policies(tx.mint)) == 1`" },
    () => rawMint({ [beaconUnit]: 1n }, [{ to: r.registryAddr, entry: goodEntry, assets: { [beaconUnit]: 1n } }])
      .mintAssets({ [seedPolicy + otherId]: 1n }).attach.MintingPolicy(seedScript));
  await probe({ id: "A-X6", title: "Hồ sơ tự khai beacon_policy của policy giả", builder: "registerTx(entry đột biến)",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-POLICY `entry.beacon_policy == policy_id`" },
    () => registerTx({ entry: { ...goodEntry, beacon_policy: forgedPolicy } }));
  await probe({ id: "A-X7", title: "Khai kho mà ô tham chiếu không mang NFT của instance đó", builder: "registerTx(entry đột biến)",
    signers: [A, G], expect: "reject", checkpoint: "registry_beacon.mint R-BIND `custody_bound`" },
    () => registerTx({ entry: { ...goodEntry, platform_id: otherId, instance_id: asciiToHex(`${pidAscii}-b-vault`) } }));
  await probe({ id: "G2", title: "Platform khác khai CHUNG kho của platform này, authority ký (gap đã biết)", builder: "registerTx(entry platform_id khác)",
    signers: [A, G], expect: "gap-accept", checkpoint: "R-BIND chỉ đòi ô kho có thật; một kho cho hai hồ sơ là việc của khâu duyệt" },
    () => registerTx({ entry: { ...goodEntry, platform_id: otherId } }));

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
  const govSelfNode = await probe({ id: "A-R13", title: "governance_ref = Script(registry_hash), R-GOVLIVE THOẢ bằng ô hồ sơ S1 tiêu cùng tx",
    builder: "govSelfTx(registry_hash): mint beacon mới + UpdateEntry ô hồ sơ S1",
    signers: [A], expect: "reject",
    checkpoint: "registry_beacon.mint R-GOVSELF `entry.governance_ref != registry_hash` — #54. "
      + "registry.spend CŨNG trượt (U-MINT-0/U-SINGLE): không dựng được tx cô lập, xem nodeEval" },
    () => govSelfTx(r.registryHash, false));
  const govSelfControlNode = await probe({ id: "A-R13c", title: "Đối chứng của A-R13: cùng khuôn, governance_ref hợp lệ + ô quản trị",
    builder: "govSelfTx(govRef) + ô quản trị",
    signers: [A, G], expect: "reject",
    checkpoint: "registry.spend U-MINT-0 / U-SINGLE (Spend trượt). Kỳ vọng node: Mint[0] KHÔNG nằm trong danh sách trượt" },
    () => govSelfTx(govRef, true));
  mintIsolation = compareMintIsolation(govSelfNode, govSelfControlNode);
  console.log(`   A-R13 so A-R13c: ${mintIsolation.verdict} — ${mintIsolation.detail.slice(0, 400)}`);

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
      t = t.mintAssets({ [beaconUnit]: -1n }, burnBeaconRedeemerToCbor()).attach.MintingPolicy(beaconMint);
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

  // Dạng Script: A-M18 cần hồ sơ VÀO mang `app_signer` là script để thử chính hash đó làm đích di trú.
  const newSigner: AppSigner = { kind: "Script", hash: forgedPolicy };

  // ── (d) trường cần đồng thuận: app_signer ─────────────────
  await probe({ id: "A-U1", title: "Đổi app_signer KHÔNG có đồng thuận quản trị", builder: "updateTx(consent=false)",
    signers: [A], expect: "reject", checkpoint: "registry.spend UpdateEntry U-GOV `governed_fields_changed` ⇒ `governance_consented`" },
    () => updateTx({ out: { ...curEntry(), app_signer: newSigner } }));
  advance(await positive(ctx, {
    id: "S2", title: "Đổi app_signer từ khoá sang script, CÓ đồng thuận (authority + quản trị)", builder: "planUpdateEntry → updateTx(consent)",
    signers: [A, G], checkpoint: "registry.spend UpdateEntry: U-SIG · U-GOV · U-ID · U-MUT · U-NFT · U-VALUE",
  }, true, () => updateTx({ out: planned({ app_signer: newSigner }, true), consent: true })));

  // ── Giả chủ ở cửa cập nhật ────────────────────────────────
  await probe({ id: "A-I2", title: "Giả chủ: danh tính thứ hai đưa cổng CỦA MÌNH làm đồng thuận để đổi cut_bps", builder: "updateTx + ô quản trị thứ hai",
    signers: [A, X], expect: "reject", checkpoint: "registry.spend U-GOV `governance_consented` (input ở script khác governance_ref)" },
    () => updateTx({ out: { ...curEntry(), cut_bps: 9_999n } })
      .collectFrom([secondUtxo]).attach.SpendingValidator(secondScript)
      .pay.ToAddress(secondAddr, { lovelace: 2_000_000n }).addSignerKey(secondPkh));
  await probe({ id: "A-I3", title: "Giả chủ: danh tính thứ hai ký thay authority, có đồng thuận thật của cổng quản trị", builder: "updateTx(signAuth=false, consent) + chữ ký lạ",
    signers: [X, G], expect: "reject", checkpoint: "registry.spend U-SIG" },
    () => updateTx({ out: { ...curEntry(), cut_bps: 9_999n }, signAuth: false, consent: true }).addSignerKey(secondPkh));
  await probe({ id: "A-I4", title: "Chiếm cổng: đổi governance_ref sang cổng của danh tính thứ hai mà cổng mới không chạy", builder: "updateTx(consent)",
    signers: [A, G], expect: "reject", checkpoint: "registry.spend U-GOV2 (bàn giao hai chiều)" },
    () => updateTx({ out: { ...curEntry(), governance_ref: secondRef }, consent: true }));

  // ── (f) tấn công trên hồ sơ đang Active ───────────────────
  await probe({ id: "A-U2", title: "UpdateEntry (Pause) chỉ do khoá quản trị ký, không authority", builder: "updateTx(signAuth=false, consent)",
    signers: [G], expect: "reject", checkpoint: "registry.spend U-SIG (không phải pure_revive)" },
    () => updateTx({ out: { ...curEntry(), status: "Paused" }, signAuth: false, consent: true }));
  await probe({ id: "A-U3", title: "Rút beacon NFT ra khỏi ô hồ sơ (về ví)", builder: "updateTx(dropNft)",
    signers: [A, G], expect: "reject", checkpoint: "registry.spend U-NFT `has_one_nft(reg_out.value, …)`" },
    () => updateTx({ dropNft: true, consent: true }));
  await probe({ id: "A-U4", title: "Đốt beacon trong tx cập nhật", builder: "updateTx(burn)",
    signers: [A, G], expect: "reject", checkpoint: "registry.spend U-MINT-0 / U-NFT. Nhánh BurnBeacon nhận, nên kỳ vọng node: chỉ Spend trượt" },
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

  // ── Đóng: khuôn + tấn công (hồ sơ chưa Retired) ────────────
  interface Gate { utxo: UTxO; script: Script; address: string; pkh: string }
  interface CloseOpts {
    entry: UTxO; unit: string; spend: Script; gate: Gate;
    /** Lovelace cộng vào ô cổng quản trị ngoài phần cổng đã chi. Mặc định: toàn bộ lovelace ô hồ sơ. */
    returned?: bigint;
    consent?: boolean;        // mặc định true
    burnRedeemer?: string | null; // null = không đốt (beacon về ví)
    signer?: string;          // chữ ký thêm (authority)
  }
  /** Khuôn tx đóng hồ sơ. Beacon luôn thuộc policy của registry ĐÃ ĐÚC, kể cả sau di trú. */
  const closeTx = (o: CloseOpts): TxBuilder => {
    const gateLovelace = o.gate.utxo.assets.lovelace ?? 0n;
    const returned = o.returned ?? (o.entry.assets.lovelace ?? 0n);
    let t = lucid.newTx()
      .collectFrom([o.entry], closeEntryRedeemerToCbor()).attach.SpendingValidator(o.spend);
    if (o.burnRedeemer === null) t = t.pay.ToAddress(walletAddr, { [o.unit]: 1n });
    else t = t.mintAssets({ [o.unit]: -1n }, o.burnRedeemer ?? burnBeaconRedeemerToCbor()).attach.MintingPolicy(beaconMint);
    if (o.consent ?? true) {
      t = t.collectFrom([o.gate.utxo]).attach.SpendingValidator(o.gate.script)
        .pay.ToAddress(o.gate.address, { lovelace: gateLovelace + returned }).addSignerKey(o.gate.pkh);
    } else {
      t = t.pay.ToAddress(o.gate.address, { lovelace: returned });
    }
    if (o.signer) t = t.addSignerKey(o.signer);
    return t;
  };
  const govGate = (): Gate => ({ utxo: govUtxo, script: govScript, address: govAddr, pkh: govPkh });
  const currentClose = (): CloseOpts => ({ entry: entryUtxo, unit: beaconUnit, spend: registrySpend, gate: govGate(), signer: authPkh });
  await probe({ id: "A-C1", title: "Đóng hồ sơ đang Active (authority + quản trị đủ cả hai)", builder: "closeTx",
    signers: [A, G], expect: "reject", checkpoint: "registry.spend CloseEntry C-RETIRED" }, () => closeTx(currentClose()));

  // ── Di trú: khuôn + tấn công (hồ sơ đang Active) ──────────
  interface MigOpts {
    entry?: PlatformEntry;          // hồ sơ ghi ở đích (mặc định: hồ sơ hiện tại, spec_version 3)
    cbor?: string;                  // datum thô thay cho `entry` (đổi số trường)
    hash?: string; version?: bigint; to?: string;
    signAuth?: boolean; consent?: boolean; dropNft?: boolean; signer?: string;
  }
  const migrateTx = (o: MigOpts = {}): TxBuilder => {
    const hash = o.hash ?? dest.registryHash;
    const e = o.entry ?? { ...curEntry(), spec_version: 3n };
    const keep: Assets = { ...entryUtxo.assets };
    if (o.dropNft) delete keep[beaconUnit];
    let t = lucid.newTx()
      .collectFrom([entryUtxo], migrateEntryRedeemerToCbor(hash, o.version ?? 3n))
      .attach.SpendingValidator(registrySpend)
      .pay.ToAddressWithData(o.to ?? credentialToAddress(NETWORK, scriptHashToCredential(hash)),
        { kind: "inline", value: o.cbor ?? platformEntryToCbor(e) }, keep);
    if (o.dropNft) t = t.pay.ToAddress(walletAddr, { [beaconUnit]: 1n });
    if (o.signAuth ?? true) t = t.addSignerKey(o.signer ?? authPkh);
    if (o.consent ?? true) {
      t = t.collectFrom([govUtxo]).attach.SpendingValidator(govScript)
        .pay.ToAddress(govAddr, { lovelace: govUtxo.assets.lovelace ?? 2_000_000n })
        .addSignerKey(govPkh);
    }
    return t;
  };
  const next = (changes: Partial<PlatformEntry> = {}): PlatformEntry => ({ ...curEntry(), spec_version: 3n, ...changes });
  const migrateAttack = (id: string, title: string, signers: string[], checkpoint: string, o: MigOpts) =>
    probe({ id, title, builder: "migrateTx", signers, expect: "reject", checkpoint: `registry.spend MigrateEntry ${checkpoint}` },
      () => migrateTx(o));
  await migrateAttack("A-M1", "Di trú không có chữ ký authority", [G], "M-SIG", { signAuth: false });
  await migrateAttack("A-M2", "Di trú không có đồng thuận quản trị", [A], "M-GOV", { consent: false });
  await migrateAttack("A-M3", "Giả chủ: danh tính thứ hai ký thay authority để di trú", [X, G], "M-SIG", { signer: secondPkh });
  await migrateAttack("A-M4", "Đích là Script(beacon_policy), không tiêu được", [A, G], "M-DEST `migrate_destination_distinct`", { hash: r.beaconPolicy });
  await migrateAttack("A-M5", "Đích là Script(custody_hash)", [A, G], "M-DEST `migrate_destination_distinct`", { hash: custodyHash });
  await migrateAttack("A-M6", "Đích là Script(seed_policy)", [A, G], "M-DEST `migrate_destination_distinct`", { hash: seedPolicy });
  await migrateAttack("A-M18", "Đích là script đang làm app_signer của hồ sơ", [A, G], "M-DEST `migrate_destination_distinct` (app_signer dạng Script). Đối chứng cùng khuôn, hash khác: G3", { hash: forgedPolicy });
  await migrateAttack("A-M7", "Đích là chính registry đang giữ hồ sơ", [A, G], "M-DEST `new_registry_hash != own_hash`", { hash: r.registryHash });
  await migrateAttack("A-M8", "Redeemer khai registry đích nhưng ô hồ sơ về địa chỉ kho", [A, G], "M-DEST (đúng một output ở đích)", { to: custodyAddr });
  await migrateAttack("A-M9", "Ô ở registry đích gắn stake credential", [A, G], "M-ADDR", {
    to: credentialToAddress(NETWORK, scriptHashToCredential(dest.registryHash), keyHashToCredential(authPkh)) });
  await migrateAttack("A-M10", "Rút beacon về ví trong lúc di trú", [A, G], "M-NFT", { dropNft: true });
  await migrateAttack("A-M11", "spec_version giữ nguyên 2", [A, G], "M-VER (chỉ tiến)", { version: 2n, entry: next({ spec_version: 2n }) });
  await migrateAttack("A-M12", "Datum khai spec_version khác redeemer", [A, G], "M-VER (datum khớp redeemer)", { entry: next({ spec_version: 4n }) });
  await migrateAttack("A-M13", "Đổi platform_id khi di trú", [A, G], "M-ID", { entry: next({ platform_id: otherId }) });
  await migrateAttack("A-M14", "Retire trá hình qua di trú", [A, G], "M-STATUS", { entry: next({ status: "Retired" }) });
  await migrateAttack("A-M15", "Đổi governance_ref sang cổng thứ hai mà cổng mới không chạy", [A, G], "M-GOV2", { entry: next({ governance_ref: secondRef }) });
  await probe({ id: "A-M17", title: "Đích là cổng quản trị CŨ, kèm bàn giao sang cổng thứ hai (cả hai cổng đều chạy)",
    builder: "migrateTx + collectFrom(cổng thứ hai)", signers: [A, G, X], expect: "reject",
    // Ô quản trị trả về cùng Script(govRef) nên phép đếm output ở đích cũng từ chối: bước này không cô
    // lập được `migrate_destination_distinct`, bài `migrate_dest_old_governance_ref_rejected` canh nó.
    checkpoint: "registry.spend MigrateEntry M-DEST (`migrate_destination_distinct` với governance_ref vào, hoặc đúng một output ở đích)" },
    () => migrateTx({ hash: govRef, entry: next({ governance_ref: secondRef }) })
      .collectFrom([secondUtxo]).attach.SpendingValidator(secondScript)
      .pay.ToAddress(secondAddr, { lovelace: 2_000_000n }).addSignerKey(secondPkh));
  // Đọc lại từ CBOR, không lấy thẳng `Constr` của SDK: `scripts/` cài lucid riêng nên có hai bản lớp
  // `Constr`, và `Data.to` ở đây không nhận đối tượng của bản kia ("Unsupported type").
  const fields = (Data.from(platformEntryToCbor(next())) as Constr<Data>).fields;
  await migrateAttack("A-M16", "Datum đích thiếu trường cuối (12 trường)", [A, G], "M-FORWARD `entry_from_migrated`", {
    cbor: Data.to(new Constr(0, fields.slice(0, 12))) });
  await probe({ id: "F1", title: "Datum đích thêm trường thứ 14 ở đuôi: lược đồ sau di trú được", builder: "migrateTx(cbor 14 trường)",
    signers: [A, G], expect: "accept-unsent", checkpoint: "M-FORWARD. Không gửi: registry đích của bản thử đọc 13 trường nên ô sẽ kẹt" },
    () => migrateTx({ cbor: Data.to(new Constr(0, [...fields, 0n])) }));
  await probe({ id: "G3", title: "Di trú tới một script lạ ngoài năm hash của hồ sơ (gap đã biết)", builder: "migrateTx(hash=cổng của danh tính thứ hai)",
    signers: [A, G], expect: "gap-accept", checkpoint: "M-DEST không biết đích có phải registry không; hai bên ký tự so hash đích" },
    () => migrateTx({ hash: secondRef }));

  // ── (c) cập nhật thường: Active → Paused, chỉ authority ───
  advance(await positive(ctx, {
    id: "S3", title: "Pause (Active → Paused), chỉ authority", builder: "planUpdateEntry → updateTx",
    signers: [A], checkpoint: "registry.spend U-SIG; không cần đồng thuận (đảo ngược được)",
  }, false, () => updateTx({ out: planned({ status: "Paused" }, false) })));

  await probe({ id: "A-C2", title: "Đóng hồ sơ đang Paused (authority + quản trị đủ cả hai)", builder: "closeTx",
    signers: [A, G], expect: "reject", checkpoint: "registry.spend CloseEntry C-RETIRED" }, () => closeTx(currentClose()));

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

  // ── Ghi đè dòng đã thu hồi ────────────────────────────────
  await probe({ id: "A-T2", title: "Ghi đè hồ sơ Retired: đổi cut_bps, giữ status (đủ hai chữ ký)", builder: "updateTx(consent)",
    signers: [A, G], expect: "reject", checkpoint: "registry.spend U-TERMINAL" },
    () => updateTx({ out: { ...curEntry(), cut_bps: 1n }, consent: true }));
  await probe({ id: "A-T3", title: "Chi hồ sơ Retired với datum y nguyên", builder: "updateTx(consent)",
    signers: [A, G], expect: "reject", checkpoint: "registry.spend U-TERMINAL" },
    () => updateTx({ consent: true }));
  await probe({ id: "A-T4", title: "Danh tính thứ hai đúc lại beacon của dòng đã thu hồi", builder: "rawMint(signer=danh tính thứ hai)",
    signers: [X, G], expect: "reject", checkpoint: "registry_beacon.mint R-SIG" },
    () => rawMint({ [beaconUnit]: 1n }, [{ to: r.registryAddr, entry: goodEntry, assets: { [beaconUnit]: 1n } }], secondPkh));
  await probe({ id: "G4", title: "Authority đúc lại platform_id của dòng đã thu hồi (gap đã biết)", builder: "registerTx()",
    signers: [A, G], expect: "gap-accept", checkpoint: "CONTRACT §3.2 — như G1; bộ quét đánh dấu `duplicate`" },
    () => registerTx());
  await migrateAttack("A-T5", "Hồi sinh dòng đã thu hồi qua di trú", [A, G], "M-STATUS", { entry: next({ status: "Active" }) });

  // ── Platform thứ hai, hạng KHÔNG KHO: đăng ký → di trú KÈM bàn giao → sống tiếp ở registry mới ──
  const planB = planRegister({
    config: { ...config, platformId: otherId, instanceId: "", acceptedAssets: [], cutBps: 0n, seedPolicy: "" },
    scripts, custodyHash: "", seedPolicy: "", createdEpoch: validity.bucket,
    timeBucketWindow: { from: validity.bucket, to: validity.bucket },
    governanceProof: { spends: [{ scriptHash: govRef }] },
  });
  const s6 = await positive(ctx, {
    id: "S6", title: `Đăng ký ${pidAscii}-b (hồ sơ KHÔNG KHO)`, builder: "planRegister → registerTx(readCustody=false)",
    signers: [A, G], checkpoint: "registry_beacon.mint R-WF hạng KHÔNG KHO; R-BIND không áp",
  }, true, () => registerTx({ entry: planB.entry, readCustody: false }));
  const entryB = findOut(s6, (u) => (u.assets[otherUnit] ?? 0n) === 1n, "ô hồ sơ thứ hai");
  govUtxo = findOut(s6, (u) => u.address === govAddr, "ô quản trị");
  await probe({ id: "A-X8", title: "Chi hai ô hồ sơ của hai platform trong một giao dịch", builder: "migrateTx + collectFrom(hồ sơ thứ hai)",
    signers: [A, G], expect: "reject", checkpoint: "registry.spend (đúng một input ở registry)" },
    () => migrateTx().collectFrom([entryB], migrateEntryRedeemerToCbor(dest.registryHash, 3n))
      .pay.ToAddressWithData(dest.registryAddr,
        { kind: "inline", value: platformEntryToCbor({ ...planB.entry, spec_version: 3n }) }, { ...entryB.assets }));

  const valueB = assetsToMap(entryB.assets);
  const migB = planMigrateEntry({
    entryIn: planB.entry, scripts, newRegistryHash: dest.registryHash, newSpecVersion: 3n,
    governanceConsent: true, newGovernanceRef: secondRef,
    governanceProof: { spends: [{ scriptHash: govRef }, { scriptHash: secondRef }] },
    valueIn: valueB, valueOut: valueB,
  });
  const s7 = await positive(ctx, {
    id: "S7", title: "Di trú hồ sơ Active sang registry mới, bàn giao governance_ref cho danh tính thứ hai",
    builder: "planMigrateEntry → lucid", signers: [A, G, X], checkpoint: "registry.spend MigrateEntry: M-SIG · M-GOV · M-GOV2 · M-DEST · M-ID · M-VER · M-NFT",
  }, [govKey, secondKey], () => lucid.newTx()
    .collectFrom([entryB], migB.redeemerCbor).attach.SpendingValidator(registrySpend)
    .pay.ToAddressWithData(dest.registryAddr, { kind: "inline", value: migB.entryDatumCbor }, { ...entryB.assets })
    .addSignerKey(authPkh)
    .collectFrom([govUtxo]).attach.SpendingValidator(govScript)
    .pay.ToAddress(govAddr, { lovelace: govUtxo.assets.lovelace ?? 2_000_000n }).addSignerKey(govPkh)
    .collectFrom([secondUtxo])
    .attach.SpendingValidator(secondScript)
    .pay.ToAddress(secondAddr, { lovelace: 2_000_000n }).addSignerKey(secondPkh));
  const movedB = findOut(s7, (u) => (u.assets[otherUnit] ?? 0n) === 1n && u.address === dest.registryAddr, "hồ sơ thứ hai ở đích");
  govUtxo = findOut(s7, (u) => u.address === govAddr, "ô quản trị");
  const secondUtxo2 = findOut(s7, (u) => u.address === secondAddr, "ô quản trị thứ hai");

  /** Cập nhật ở registry ĐÍCH. Authority ở đó là khoá quản trị; cổng đồng thuận là danh tính thứ hai. */
  const destUpdate = (signer: string, gate: "old" | "new", out: PlatformEntry): TxBuilder => {
    const t = lucid.newTx()
      .collectFrom([movedB], updateEntryRedeemerToCbor()).attach.SpendingValidator(destSpend)
      .pay.ToAddressWithData(dest.registryAddr, { kind: "inline", value: platformEntryToCbor(out) }, { ...movedB.assets })
      .addSignerKey(signer);
    return gate === "old"
      ? t.collectFrom([govUtxo]).attach.SpendingValidator(govScript)
        .pay.ToAddress(govAddr, { lovelace: govUtxo.assets.lovelace ?? 2_000_000n }).addSignerKey(govPkh)
      : t.collectFrom([secondUtxo2]).attach.SpendingValidator(secondScript)
        .pay.ToAddress(secondAddr, { lovelace: 2_000_000n }).addSignerKey(secondPkh);
  };
  const retiredB: PlatformEntry = { ...migB.entryOut, status: "Retired" };
  await probe({ id: "A-D1", title: "Authority CŨ cập nhật hồ sơ đã sang registry mới", builder: "destUpdate",
    signers: [A, X], expect: "reject", checkpoint: "registry đích U-SIG" }, () => destUpdate(authPkh, "new", retiredB));
  await probe({ id: "A-D2", title: "Cổng quản trị CŨ đồng thuận sau khi đã bàn giao", builder: "destUpdate",
    signers: [G], expect: "reject", checkpoint: "registry đích U-GOV" }, () => destUpdate(govPkh, "old", retiredB));
  const s8 = await positive(ctx, {
    id: "S8", title: "Retire ở registry mới: authority mới + cổng quản trị mới", builder: "destUpdate",
    signers: [G, X], checkpoint: "registry đích UpdateEntry U-SIG · U-GOV",
  }, [govKey, secondKey], () => destUpdate(govPkh, "new", retiredB));

  // ── Di trú hồ sơ đã Retired ───────────────────────────────
  const valueA = assetsToMap(entryUtxo.assets);
  const migA = planMigrateEntry({
    entryIn: curEntry(), scripts, newRegistryHash: dest.registryHash, newSpecVersion: 3n,
    governanceConsent: true, governanceProof: { spends: [{ scriptHash: govRef }] }, valueIn: valueA, valueOut: valueA,
  });
  const s9 = await positive(ctx, {
    id: "S9", title: "Di trú hồ sơ Retired sang registry mới, giữ status", builder: "planMigrateEntry → migrateTx",
    signers: [A, G], checkpoint: "registry.spend MigrateEntry (không áp U-TERMINAL) · M-STATUS",
  }, true, () => migrateTx({ entry: migA.entryOut }));
  const movedA = findOut(s9, (u) => (u.assets[beaconUnit] ?? 0n) === 1n && u.address === dest.registryAddr, "hồ sơ Retired ở đích");
  govUtxo = findOut(s9, (u) => u.address === govAddr, "ô quản trị");

  // ── Ô hồ sơ GIẢ: ai cũng gửi được một ô vào địa chỉ registry ──
  const forgedUnit = forgedPolicy + platformId;
  await positive(ctx, {
    id: "S10", title: "Danh tính thứ hai gửi ô hồ sơ GIẢ (beacon tự đúc, trùng tên) vào địa chỉ registry",
    builder: "lucid trực tiếp", signers: [A, X], checkpoint: "— (gửi vào địa chỉ script không chạy validator; bộ quét phải loại)",
  }, [secondKey], () => lucid.newTx()
    .mintAssets({ [forgedUnit]: 1n }).attach.MintingPolicy(forgedScript).addSignerKey(secondPkh)
    .pay.ToAddressWithData(r.registryAddr, { kind: "inline", value: platformEntryToCbor(goodEntry) }, { [forgedUnit]: 1n }));
  const scanAt = async (address: string, registryScriptHash: string) => {
    const utxos: QueryUtxo[] = (await lucid.utxosAt(address)).map((u) => {
      const d = getAddressDetails(u.address);
      return { assets: u.assets, datum: u.datum ?? null, ...(d.paymentCredential ? { scriptHash: d.paymentCredential.hash } : {}),
        stakeCredential: d.stakeCredential?.hash ?? null, txHash: u.txHash, outputIndex: u.outputIndex };
    });
    return { utxos, scan: scanRegistry(utxos, r.beaconPolicy, { registryScriptHash }) };
  };
  await check("C1", "Registry cũ: ô giả nằm trên chuỗi nhưng bộ quét không trả nó, và không còn hồ sơ nào",
    "scanRegistry lọc theo beacon policy", async () => {
      const { utxos, scan } = await scanAt(r.registryAddr, r.registryHash);
      if (!utxos.some((u) => (u.assets[forgedUnit] ?? 0n) === 1n)) return "chưa thấy ô giả trên chuỗi";
      const left = scan.platforms.filter((p) => [platformId, otherId].includes(p.entry.platform_id));
      return left.length === 0 ? null : `còn ${left.length} hồ sơ ở registry cũ`;
    });
  await check("C2", "Registry mới: đúng hai hồ sơ, đều Retired, spec_version 3, không cờ lạ",
    "scanRegistry với beacon policy cũ (beacon đi theo hồ sơ)", async () => {
      const { scan } = await scanAt(dest.registryAddr, dest.registryHash);
      const got = scan.platforms.filter((p) => [platformId, otherId].includes(p.entry.platform_id));
      const bad = got.filter((p) => p.entry.status !== "Retired" || p.entry.spec_version !== 3n
        || p.duplicate || p.policyMismatch || p.foreignScript !== false || p.stakedVariant !== false);
      return got.length === 2 && bad.length === 0 ? null : `thấy ${got.length} hồ sơ, ${bad.length} sai`;
    });

  // ── Trùng tên ở hai đời registry: hồ sơ đầu đã sang đích, authority đúc lại tên đó ở registry cũ ──
  // Chuỗi nhận (G1, G4); người đọc chỉ thấy khi gộp hai địa chỉ. Bước này đặt cả hai ô lên chuỗi
  // thật để đo bộ quét, rồi thu hồi và đóng ô vừa đúc.
  advance(await positive(ctx, {
    id: "S13", title: "Đăng ký lại ở registry CŨ một tên đã di trú sang registry mới (gap đã biết)", builder: "registerTx",
    signers: [A, G], checkpoint: "CONTRACT §3.2 — duy nhất bằng kỷ luật ký, không bằng state",
  }, true, () => registerTx()));
  await check("C4", "Hai ô cùng tên ở hai registry: quét riêng từng nơi không thấy trùng, quét gộp thì thấy",
    "scanRegistry từng địa chỉ + findDuplicatePlatformIds trên danh sách gộp", async () => {
      const old = await scanAt(r.registryAddr, r.registryHash);
      const moved = await scanAt(dest.registryAddr, dest.registryHash);
      const ours = [old.scan, moved.scan].map((x) => x.platforms.filter((p) => p.entry.platform_id === platformId));
      if (ours[0]!.length !== 1 || ours[1]!.length !== 1) return `thấy ${ours[0]!.length} ô ở registry cũ, ${ours[1]!.length} ở registry mới`;
      if (ours.flat().some((p) => p.duplicate)) return "quét riêng mà đã có cờ trùng";
      const merged = scanRegistry([...old.utxos, ...moved.utxos], r.beaconPolicy);
      const flagged = merged.platforms.filter((p) => p.duplicate).map((p) => p.entry.platform_id);
      if (flagged.length !== 2 || flagged.some((id) => id !== platformId)) return `cờ trùng đặt sai: ${flagged.join(", ") || "không ô nào"}`;
      const dup = findDuplicatePlatformIds([...old.scan.platforms, ...moved.scan.platforms]);
      return dup.size === 1 && dup.get(platformId)?.length === 2 ? null : `findDuplicatePlatformIds trả ${[...dup.keys()].join(", ") || "rỗng"}`;
    });
  advance(await positive(ctx, {
    id: "S14", title: "Retire ô trùng tên ở registry cũ", builder: "planUpdateEntry → updateTx(consent)",
    signers: [A, G], checkpoint: "registry.spend U-GOV (→ Retired)",
  }, true, () => updateTx({ out: planned({ status: "Retired" }, true), consent: true })));
  const closePlanDup = planCloseEntry({
    entryIn: curEntry(), scripts, valueIn: assetsToMap(entryUtxo.assets),
    governanceProof: { spends: [{ scriptHash: govRef }] }, governanceInputLovelace: govUtxo.assets.lovelace ?? 0n,
  });
  const s15 = await positive(ctx, {
    id: "S15", title: "Đóng ô trùng tên: đốt đúng một beacon, ô cùng tên ở registry mới còn nguyên", builder: "planCloseEntry → closeTx",
    signers: [G], checkpoint: "registry.spend CloseEntry; registry_beacon.mint R-BURN",
  }, true, () => closeTx({ entry: entryUtxo, unit: beaconUnit, spend: registrySpend, gate: govGate(),
    returned: closePlanDup.returnLovelace, burnRedeemer: closePlanDup.burnRedeemerCbor }));
  govUtxo = findOut(s15, (u) => u.address === govAddr, "ô quản trị");
  await check("C5", "Sau khi đóng ô trùng: registry cũ hết ô mang tên đó, registry mới còn đúng một",
    "scanRegistry hai địa chỉ", async () => {
      const count = async (address: string, hash: string): Promise<number> =>
        (await scanAt(address, hash)).scan.platforms.filter((p) => p.entry.platform_id === platformId).length;
      const [o, m] = [await count(r.registryAddr, r.registryHash), await count(dest.registryAddr, dest.registryHash)];
      return o === 0 && m === 1 ? null : `registry cũ ${o}, registry mới ${m}`;
    });

  // ── Đóng hồ sơ Retired: đốt beacon, trả ADA về cổng quản trị ──
  // Hồ sơ B: authority của registry đích là khoá quản trị, cổng đồng thuận là danh tính thứ hai,
  // nên ở đây tách được "chỉ authority ký" khỏi "cổng quản trị đồng thuận".
  const closingB = findOut(s8, (u) => (u.assets[otherUnit] ?? 0n) === 1n && u.address === dest.registryAddr, "hồ sơ thứ hai đã Retired");
  const secondUtxo3 = findOut(s8, (u) => u.address === secondAddr, "ô quản trị thứ hai");
  const secondGate: Gate = { utxo: secondUtxo3, script: secondScript, address: secondAddr, pkh: secondPkh };
  const closeA = (): CloseOpts => ({ entry: movedA, unit: beaconUnit, spend: destSpend, gate: govGate() });
  const closeB = (): CloseOpts => ({ entry: closingB, unit: otherUnit, spend: destSpend, gate: secondGate });
  const lovelaceB = closingB.assets.lovelace ?? 0n;
  const closeAttack = (id: string, title: string, signers: string[], checkpoint: string, build: () => TxBuilder) =>
    probe({ id, title, builder: "closeTx", signers, expect: "reject", checkpoint }, build);
  await closeAttack("A-C3", "Đóng hồ sơ khi chỉ authority ký, cổng quản trị không chạy", [G], "registry.spend CloseEntry C-GOV",
    () => closeTx({ ...closeB(), consent: false, signer: govPkh }));
  await closeAttack("A-C4", "Giả chủ: đóng hồ sơ bằng cổng quản trị của platform khác, ADA về cổng đó", [G], "registry.spend CloseEntry C-GOV / C-RETURN",
    () => closeTx({ ...closeB(), gate: govGate() }));
  await closeAttack("A-C5", "Đóng nhưng ADA của ô hồ sơ về ví người dựng tx", [X], "registry.spend CloseEntry C-RETURN (tính ròng)",
    () => closeTx({ ...closeB(), returned: 0n }).pay.ToAddress(walletAddr, { lovelace: lovelaceB }));
  await closeAttack("A-C6", "Trả thiếu đúng 1 lovelace", [X], "registry.spend CloseEntry C-RETURN",
    () => closeTx({ ...closeB(), returned: lovelaceB - 1n }));
  await closeAttack("A-C7", "Đóng mà không đốt: rút beacon về ví", [X], "registry.spend CloseEntry C-BURN",
    () => closeTx({ ...closeB(), burnRedeemer: null }));
  await closeAttack("A-C8", "Đốt beacon nhưng để lại một ô ở địa chỉ registry", [X], "registry.spend CloseEntry C-SINGLE",
    () => closeTx(closeB()).pay.ToAddressWithData(dest.registryAddr,
      { kind: "inline", value: platformEntryToCbor(retiredB) }, { lovelace: 2_000_000n }));
  await closeAttack("A-C9", "Đúc kèm một token khác trong tx đóng", [A, X], "registry.spend CloseEntry C-BURN",
    () => closeTx(closeB()).mintAssets({ [seedPolicy + asciiToHex("extra")]: 1n })
      .attach.MintingPolicy(seedScript).addSignerKey(authPkh));
  await closeAttack("A-C10", "Đóng hai hồ sơ trong một giao dịch, đủ đồng thuận của cả hai cổng", [G, X],
    "registry.spend CloseEntry C-SINGLE", () => {
      const lovelaceA = movedA.assets.lovelace ?? 0n;
      return lucid.newTx()
        .collectFrom([movedA, closingB], closeEntryRedeemerToCbor()).attach.SpendingValidator(destSpend)
        .mintAssets({ [beaconUnit]: -1n, [otherUnit]: -1n }, burnBeaconRedeemerToCbor()).attach.MintingPolicy(beaconMint)
        .collectFrom([govUtxo]).attach.SpendingValidator(govScript)
        .pay.ToAddress(govAddr, { lovelace: (govUtxo.assets.lovelace ?? 0n) + lovelaceA }).addSignerKey(govPkh)
        .collectFrom([secondUtxo3]).attach.SpendingValidator(secondScript)
        .pay.ToAddress(secondAddr, { lovelace: (secondUtxo3.assets.lovelace ?? 0n) + lovelaceB }).addSignerKey(secondPkh);
    });
  await closeAttack("A-C11", "Đốt bằng redeemer đăng ký thay cho BurnBeacon, authority của policy cũng ký", [A, X], "registry_beacon.mint R-MINT-1 (`qty == 1`)",
    // Authority phải ký, nếu không `R-SIG` trượt trước và `R-MINT-1` không được chạy tới.
    () => closeTx({ ...closeB(), burnRedeemer: registerPlatformRedeemerToCbor(), signer: authPkh }));
  await probe({ id: "A-C12", title: "Đúc lậu một beacon qua nhánh BurnBeacon, authority cũng ký", builder: "lucid trực tiếp",
    signers: [A, X], expect: "reject",
    // Token vừa đúc luôn nằm ở một ô ra nên vế này trượt trước `qty == -1`; vế lượng do bài
    // `burn_redeemer_cannot_mint_rejected` canh.
    checkpoint: "registry_beacon.mint R-BURN (không ô ra nào còn mang beacon)" },
    () => lucid.newTx().mintAssets({ [otherUnit]: 1n }, burnBeaconRedeemerToCbor()).attach.MintingPolicy(beaconMint)
      .pay.ToAddress(walletAddr, { [otherUnit]: 1n }).addSignerKey(authPkh).addSignerKey(secondPkh));

  const closePlanB = planCloseEntry({
    entryIn: retiredB, scripts: { registryAuthority: govPkh, registryHash: dest.registryHash, beaconPolicy: dest.beaconPolicy },
    valueIn: assetsToMap(closingB.assets), governanceProof: { spends: [{ scriptHash: secondRef }] },
    governanceInputLovelace: secondUtxo3.assets.lovelace ?? 0n,
  });
  const s11 = await positive(ctx, {
    id: "S11", title: "Đóng hồ sơ thứ hai: đốt beacon, trả ADA; chỉ cổng quản trị ký, KHÔNG có authority",
    builder: "planCloseEntry → closeTx", signers: [X],
    checkpoint: "registry.spend CloseEntry C-RETIRED · C-GOV · C-SINGLE · C-NFT · C-BURN · C-RETURN; registry_beacon.mint R-BURN",
  }, [secondKey], () => closeTx({ ...closeB(), returned: closePlanB.returnLovelace, burnRedeemer: closePlanB.burnRedeemerCbor }));
  const closePlanA = planCloseEntry({
    entryIn: migA.entryOut, scripts: { registryAuthority: govPkh, registryHash: dest.registryHash, beaconPolicy: dest.beaconPolicy },
    valueIn: assetsToMap(movedA.assets), governanceProof: { spends: [{ scriptHash: govRef }] },
    governanceInputLovelace: govUtxo.assets.lovelace ?? 0n,
  });
  const s12 = await positive(ctx, {
    id: "S12", title: "Đóng hồ sơ đầu (có kho, đã di trú): đốt beacon dưới policy của registry CŨ, trả ADA",
    builder: "planCloseEntry → closeTx", signers: [G],
    checkpoint: "registry.spend CloseEntry; registry_beacon.mint R-BURN (policy của registry đã đúc)",
  }, true, () => closeTx({ ...closeA(), returned: closePlanA.returnLovelace, burnRedeemer: closePlanA.burnRedeemerCbor }));
  govUtxo = findOut(s12, (u) => u.address === govAddr, "ô quản trị");
  const secondFinal = findOut(s11, (u) => u.address === secondAddr, "ô quản trị thứ hai");
  await check("C3", "Registry mới không còn hồ sơ nào; hai cổng quản trị giữ đủ ADA được trả",
    "đọc lại chuỗi sau S11, S12", async () => {
      const { utxos } = await scanAt(dest.registryAddr, dest.registryHash);
      const left = utxos.filter((u) => (u.assets[beaconUnit] ?? 0n) > 0n || (u.assets[otherUnit] ?? 0n) > 0n);
      if (left.length > 0) return `còn ${left.length} ô mang beacon ở registry mới`;
      for (const [address, expected, min] of [
        [govAddr, govUtxo, closePlanA.minGovernanceOutputLovelace],
        [secondAddr, secondFinal, closePlanB.minGovernanceOutputLovelace],
      ] as const) {
        const u = (await lucid.utxosAt(address)).find((x) => x.txHash === expected.txHash && x.outputIndex === expected.outputIndex);
        if (!u) return `chưa thấy ô trả về ${expected.txHash}#${expected.outputIndex}`;
        if ((u.assets.lovelace ?? 0n) < min) return `ô trả về ${u.assets.lovelace} < ${min}`;
      }
      return null;
    });
  await probe({ id: "G5", title: "Authority đúc lại platform_id của hồ sơ đã ĐÓNG (gap đã biết)", builder: "registerTx()",
    signers: [A, G], expect: "gap-accept",
    checkpoint: "CONTRACT §3.2 — chuỗi không nhớ tên đã đóng; người duyệt tra lịch sử mint của asset" },
    () => registerTx());

  console.log("\nKhoá còn lại sau E2E (không tự thu hồi):");
  console.log("   ô hồ sơ GIẢ của S10 ở địa chỉ registry cũ: KHOÁ VĨNH VIỄN (beacon tự đúc không qua được U-NFT/M-NFT/C-NFT)");
  console.log(`   ô kho giả: thu hồi được bằng chữ ký authority (native all[sig])`);
  console.log(`   ô quản trị: thu hồi được bằng khoá quản trị (native sig)`);
}

async function finish(fatal: string | null): Promise<void> {
  const bad = results.filter((x) => !OK_OUTCOMES.includes(x.outcome));
  // Có hỏi node mà không tách được phần Mint của A-R13 thì lượt chạy KHÔNG xanh; chế độ không hỏi
  // node (CHỈ DỰNG, cổng Koios) thì không chấm mục này.
  const nodeAsked = SUBMIT && resolveChainApi()?.kind === "blockfrost";
  const isolationBad = nodeAsked && mintIsolation?.verdict !== "isolated";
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
    mintIsolation,
    steps: results,
  };
  await writeFile(E2E_RESULT_PATH, JSON.stringify(out, null, 2) + "\n", "utf8");
  console.log(`\nĐã ghi ${E2E_RESULT_PATH}`);
  console.log(`TỔNG KẾT: ${out.summary.ok}/${out.summary.total} bước đúng kỳ vọng`
    + (bad.length ? ` — lệch: ${out.summary.notOk.join(", ")}` : "")
    + (isolationBad ? ` — phần Mint của A-R13: ${mintIsolation?.verdict ?? "chưa tới bước"}` : "")
    + (fatal ? ` — DỪNG: ${fatal}` : ""));
  if (fatal || bad.length || isolationBad) process.exitCode = 1;
}

main()
  .then(() => finish(null))
  .catch(async (e) => { await finish(errText(e)); });
