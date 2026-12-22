import { describe, it, expect } from "vitest";
import {
  classifyBlockfrostTx, classifyKoiosStatus, parseRetryAfterMs, waitForConfirmation,
  type ConfirmationProbe,
} from "../scripts/txConfirmation.js";

const HASH = "ab".repeat(32);

/** Đồng hồ giả: `sleep` đẩy giờ, nên bài hết hạn chạy tức thì và đo được đúng số ms đã chờ. */
function clock() {
  let t = 0;
  const slept: number[] = [];
  return { now: () => t, slept, sleep: async (ms: number) => { slept.push(ms); t += ms; } };
}

function sequence(...items: ConfirmationProbe[]) {
  let i = 0;
  return { calls: () => i, probe: async () => items[Math.min(i++, items.length - 1)]! };
}

describe("classifyBlockfrostTx", () => {
  it("200 mang đúng hash là đã lên chuỗi, 404 là chưa", () => {
    expect(classifyBlockfrostTx(200, JSON.stringify({ hash: HASH }), HASH)).toEqual({ state: "confirmed" });
    expect(classifyBlockfrostTx(404, "{}", HASH)).toEqual({ state: "pending" });
  });
  it("429 và 5xx là hỏng tạm, giữ Retry-After", () => {
    expect(classifyBlockfrostTx(429, "", HASH, "7")).toEqual({ state: "transient", reason: "HTTP 429", retryAfterMs: 7000 });
    expect(classifyBlockfrostTx(503, "", HASH)).toEqual({ state: "transient", reason: "HTTP 503" });
  });
  it("403, thân không phải JSON và hash khác đều NÉM", () => {
    expect(() => classifyBlockfrostTx(403, "", HASH)).toThrow(/HTTP 403/);
    expect(() => classifyBlockfrostTx(200, "<html>", HASH)).toThrow(/không phải JSON/);
    expect(() => classifyBlockfrostTx(200, JSON.stringify({ hash: "cd".repeat(32) }), HASH)).toThrow(/đúng hash/);
  });
});

describe("classifyKoiosStatus", () => {
  const body = (n: unknown) => JSON.stringify([{ tx_hash: HASH, num_confirmations: n }]);
  it("đọc num_confirmations", () => {
    expect(classifyKoiosStatus(200, body(1), HASH)).toEqual({ state: "confirmed" });
    expect(classifyKoiosStatus(200, body(0), HASH)).toEqual({ state: "pending" });
    expect(classifyKoiosStatus(200, body(null), HASH)).toEqual({ state: "pending" });
  });
  it("dáng lạ NÉM, 429 là hỏng tạm", () => {
    expect(() => classifyKoiosStatus(200, "[]", HASH)).toThrow(/dáng trả về lạ/);
    expect(() => classifyKoiosStatus(200, body("3"), HASH)).toThrow(/không phải số/);
    expect(() => classifyKoiosStatus(404, "", HASH)).toThrow(/HTTP 404/);
    expect(classifyKoiosStatus(429, "", HASH)).toEqual({ state: "transient", reason: "HTTP 429" });
  });
});

describe("waitForConfirmation", () => {
  it("chờ qua lần chưa lên và lần hỏng tạm rồi trả về", async () => {
    const c = clock();
    const s = sequence({ state: "pending" }, { state: "transient", reason: "HTTP 502" }, { state: "confirmed" });
    await waitForConfirmation({ hash: HASH, probe: s.probe, pollMs: 10, timeoutMs: 1000, now: c.now, sleep: c.sleep });
    expect(s.calls()).toBe(3);
  });
  it("không bao giờ lên chuỗi thì NÉM đúng hạn, kèm lỗi tạm gần nhất", async () => {
    const c = clock();
    const s = sequence({ state: "transient", reason: "HTTP 502" }, { state: "pending" });
    await expect(waitForConfirmation({ hash: HASH, probe: s.probe, pollMs: 300, timeoutMs: 1000, now: c.now, sleep: c.sleep }))
      .rejects.toThrow(/TX-CONFIRM-TIMEOUT.*5 lần.*HTTP 502/);
    expect(c.now()).toBe(1000);
  });
  it("tx lên chuỗi trong lần ngủ cuối vẫn được thấy nhờ lần hỏi chót", async () => {
    const c = clock();
    const probe = async () => ({ state: c.now() >= 950 ? "confirmed" as const : "pending" as const });
    await waitForConfirmation({ hash: HASH, probe, pollMs: 300, timeoutMs: 1000, now: c.now, sleep: c.sleep });
    expect(c.now()).toBe(1000);
  });
  it("tôn trọng Retry-After; cổng đòi chờ quá phần còn lại thì ném ngay, không ngủ", async () => {
    const c = clock();
    const s = sequence({ state: "transient", reason: "HTTP 429", retryAfterMs: 400 }, { state: "transient", reason: "HTTP 429", retryAfterMs: 9_999 });
    await expect(waitForConfirmation({ hash: HASH, probe: s.probe, pollMs: 100, timeoutMs: 1000, now: c.now, sleep: c.sleep }))
      .rejects.toThrow(/TX-CONFIRM-TIMEOUT.*dừng sớm vì cổng đòi chờ 9.999s mà chỉ còn 0.6s/);
    expect(c.slept).toEqual([400]);
    expect(s.calls()).toBe(2);
  });
  it("lỗi hẳn từ phép hỏi đi thẳng ra ngoài", async () => {
    await expect(waitForConfirmation({ hash: HASH, probe: async () => { throw new Error("BLOCKFROST-TX: HTTP 403"); } }))
      .rejects.toThrow(/HTTP 403/);
  });
});

describe("parseRetryAfterMs", () => {
  it("chỉ nhận số giây dương", () => {
    expect(parseRetryAfterMs("3")).toBe(3000);
    for (const v of [null, "", "0", "-1", "Wed, 21 Oct 2026 07:28:00 GMT"]) expect(parseRetryAfterMs(v)).toBeUndefined();
  });
});
