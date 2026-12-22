// Registry/scripts/txConfirmation.ts — chờ một giao dịch lên chuỗi, LUÔN có hạn chờ.
//
// Tách khỏi 04_e2e_preprod.ts để có bài kiểm chạy không cần mạng, ví hay lucid
// (tests/txConfirmation.test.ts). Tệp này không nhập gì.
//
// Ba kết cục của một lần hỏi, không gộp: đã lên chuỗi · chưa lên · hỏng tạm (429, 5xx, đứt mạng).
// Mọi dáng khác thì NÉM: coi một câu trả lời lạ là "chưa lên" sẽ biến lỗi cổng thành hết hạn chờ.

export type ConfirmationProbe =
  | { state: "confirmed" }
  | { state: "pending" }
  | { state: "transient"; reason: string; retryAfterMs?: number };

/** `Retry-After` dạng số giây. Thiếu hoặc dạng ngày ⇒ undefined (dùng nhịp hỏi mặc định). */
export function parseRetryAfterMs(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === "") return undefined;
  const s = Number(raw);
  return Number.isFinite(s) && s > 0 ? s * 1000 : undefined;
}

function transientStatus(status: number, retryAfter: string | null): ConfirmationProbe | null {
  if (status !== 429 && status < 500) return null;
  const ms = parseRetryAfterMs(retryAfter);
  return { state: "transient", reason: `HTTP ${status}`, ...(ms === undefined ? {} : { retryAfterMs: ms }) };
}

function parseJson(text: string, what: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${what}: thân trả về không phải JSON`);
  }
}

/** Koios `POST /tx_status`: mảng một phần tử, `num_confirmations` null khi chưa lên chuỗi. */
export function classifyKoiosStatus(
  status: number, text: string, hash: string, retryAfter: string | null = null,
): ConfirmationProbe {
  const t = transientStatus(status, retryAfter);
  if (t) return t;
  if (status !== 200) throw new Error(`KOIOS-TX-STATUS: HTTP ${status} khi hỏi ${hash}`);
  const body = parseJson(text, "KOIOS-TX-STATUS");
  if (!Array.isArray(body) || body.length !== 1 || typeof body[0] !== "object" || body[0] === null) {
    throw new Error(`KOIOS-TX-STATUS: dáng trả về lạ cho ${hash}`);
  }
  const n = (body[0] as { num_confirmations?: unknown }).num_confirmations;
  if (n === null || n === undefined) return { state: "pending" };
  if (typeof n !== "number") throw new Error(`KOIOS-TX-STATUS: num_confirmations không phải số cho ${hash}`);
  return n >= 1 ? { state: "confirmed" } : { state: "pending" };
}

/** Khuôn blockfrost `GET /txs/{hash}`: 200 = đã vào khối, 404 = chưa thấy. */
export function classifyBlockfrostTx(
  status: number, text: string, hash: string, retryAfter: string | null = null,
): ConfirmationProbe {
  const t = transientStatus(status, retryAfter);
  if (t) return t;
  if (status === 404) return { state: "pending" };
  if (status !== 200) throw new Error(`BLOCKFROST-TX: HTTP ${status} khi hỏi ${hash}`);
  const body = parseJson(text, "BLOCKFROST-TX");
  if (typeof body !== "object" || body === null || (body as { hash?: unknown }).hash !== hash) {
    throw new Error(`BLOCKFROST-TX: thân trả về không mang đúng hash ${hash}`);
  }
  return { state: "confirmed" };
}

export interface WaitOptions {
  hash: string;
  /** Hỏi cổng MỘT lần. Lỗi mạng phải được đổi thành `transient`; NÉM = dừng hẳn. */
  probe: () => Promise<ConfirmationProbe>;
  timeoutMs?: number;
  pollMs?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

/** Quá hạn ⇒ NÉM kèm lần lỗi tạm gần nhất; không bao giờ coi hết hạn là đã xác nhận. */
export async function waitForConfirmation(o: WaitOptions): Promise<void> {
  const timeoutMs = o.timeoutMs ?? 10 * 60_000;
  const pollMs = o.pollMs ?? 5000;
  const now = o.now ?? Date.now;
  const sleep = o.sleep ?? ((ms: number) => new Promise<void>((r) => { setTimeout(r, ms); }));
  const deadline = now() + timeoutMs;
  let asked = 0;
  let lastTransient = "";
  let gaveUp = "";
  for (;;) {
    const p = await o.probe();
    asked++;
    if (p.state === "confirmed") return;
    const left = deadline - now();
    if (left <= 0) break;
    let wait = pollMs;
    if (p.state === "transient") {
      lastTransient = p.reason;
      wait = Math.max(pollMs, p.retryAfterMs ?? 0);
    }
    // Cổng đòi chờ (`Retry-After`) lâu hơn phần còn lại ⇒ không còn lần hỏi nào hợp lệ, dừng ngay.
    if (p.state === "transient" && (p.retryAfterMs ?? 0) > left) {
      gaveUp = `, dừng sớm vì cổng đòi chờ ${p.retryAfterMs! / 1000}s mà chỉ còn ${left / 1000}s`;
      break;
    }
    // Ngủ tới hạn rồi vẫn hỏi lần chót, để tx lên chuỗi trong lần ngủ cuối không bị báo là chưa lên.
    await sleep(Math.min(wait, left));
  }
  throw new Error(
    `TX-CONFIRM-TIMEOUT: hạn chờ ${timeoutMs / 1000}s, hỏi ${asked} lần chưa thấy ${o.hash} lên chuỗi${gaveUp}`
    + (lastTransient ? ` (lần lỗi tạm gần nhất: ${lastTransient})` : ""),
  );
}
