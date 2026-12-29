// Hàm dựng kho GIẢ dùng trong test — chứng minh việc tiêm phụ thuộc (hướng B) chạy được mà
// KHÔNG cần SDK Treasury có mặt trên đĩa.
//
// Nó gương đúng phần hợp đồng mà Registry thật sự dựa vào (`PlanSeedFn`): sổ genesis rỗng
// consumed_proposals, NFT authenticity (seed_policy, instance_id) qty 1 trong value kho, ADA
// giữ min-UTxO. Nó KHÔNG thay Treasury: mọi bất biến của kho vẫn do validator kho ép, ở repo
// khác. Bên gọi thật truyền `planSeed` của Treasury SDK vào đúng chỗ này.

import {
  TREASURY_MAX_ACCEPTED_ASSETS, TREASURY_MAX_LEDGER_LINES, TREASURY_RESERVED_BUCKET_IDS, type AssetMap, type PlanSeedFn,
} from "../../offchain/src/treasuryShapes.js";

const LOVELACE_KEY = "|";

function assetKey(policy: string, name: string): string {
  const p = policy.toLowerCase();
  if (p === "") return LOVELACE_KEY;
  return `${p}|${name.toLowerCase()}`;
}

export const fakePlanSeed: PlanSeedFn = (datumIn, seedPolicy, reservedMinAda) => {
  if (reservedMinAda < 0n) throw new Error("FAKE-SEED-002: reserved_min_ada < 0");

  // Sổ canonical tối giản: bỏ dòng 0, sắp theo khoá; genesis chưa chi proposal nào. Khoang so theo
  // SỐ như `sortLedger` của Treasury: so theo chuỗi thì khoang 10 đứng trước khoang 2.
  const ledger = [...datumIn.ledger]
    .filter((l) => l.amount !== 0n)
    .sort((a, b) => {
      if (a.bucket_id !== b.bucket_id) return a.bucket_id < b.bucket_id ? -1 : 1;
      const ka = `${a.policy}|${a.name}`;
      const kb = `${b.policy}|${b.name}`;
      return ka < kb ? -1 : ka > kb ? 1 : 0;
    });
  for (const l of ledger) {
    if (l.amount < 0n) throw new Error("FAKE-SEED-003: dòng sổ âm");
  }

  // Gương SEED-007 và S-BUCKETS-* của Treasury: thiếu trường nào là hàm thật cũng ném.
  if (!/^[0-9a-f]{56}$/.test(datumIn.lamp_policy)) throw new Error("FAKE-SEED-007: lamp_policy sai");
  if (datumIn.buckets.length === 0
      || datumIn.buckets.some((id, i) => i > 0 && id <= datumIn.buckets[i - 1]!)) {
    throw new Error("FAKE-SEED-001: buckets rỗng hoặc không tăng nghiêm ngặt");
  }
  if (datumIn.buckets.some((id) => TREASURY_RESERVED_BUCKET_IDS.includes(id))) {
    throw new Error("FAKE-SEED-001: buckets chứa khoang Treasury dành riêng");
  }

  // Gương TDATUM-158, shardVaultSeedOk và SEED-008 của Treasury.
  if (datumIn.next_shard_index === undefined) throw new Error("FAKE-TDATUM-158: thiếu next_shard_index");
  if (datumIn.next_shard_index !== null) {
    const [only, ...rest] = datumIn.accepted_assets;
    if (datumIn.next_shard_index !== 0n || rest.length > 0 || only?.policy !== "" || only.name !== "") {
      throw new Error("FAKE-SEED-001: két gốc asset-shards phải kê đúng ADA và next_shard_index = 0");
    }
  }
  const nonLampAssets = datumIn.accepted_assets.filter((a) => a.policy !== datumIn.lamp_policy).length;
  if (datumIn.buckets.length * (nonLampAssets + 1) + 2 > TREASURY_MAX_LEDGER_LINES) {
    // Đời asset-shards kiểm trần này trong `seedDatumOk` (S-LINES-BOUND), nên hàm thật ném SEED-001.
    const code = datumIn.next_shard_index === null ? "SEED-008" : "SEED-001";
    throw new Error(`FAKE-${code}: sổ không đủ chỗ cho mọi cặp khoang và tài sản`);
  }

  if (datumIn.accepted_assets.length === 0) throw new Error("FAKE-SEED-001: accepted_assets rỗng");
  if (datumIn.accepted_assets.length > TREASURY_MAX_ACCEPTED_ASSETS) throw new Error("FAKE-SEED-001: quá trần tài sản");
  if (ledger.length > TREASURY_MAX_LEDGER_LINES) throw new Error("FAKE-SEED-001: quá trần dòng sổ");
  if (datumIn.cut_bps < 0n || datumIn.cut_bps > 10_000n) throw new Error("FAKE-SEED-001: cut_bps ngoài khoảng");
  if (ledger.some((l) => l.policy !== "" || l.name !== "")) {
    throw new Error("FAKE-SEED-001: sổ genesis chỉ được có ADA");
  }

  const datum = { ...datumIn, ledger, consumed_proposals: [] };
  const nftName = datum.instance_id.toLowerCase();

  const custodyValue: AssetMap = {};
  if (reservedMinAda > 0n) custodyValue[LOVELACE_KEY] = reservedMinAda;
  for (const l of ledger) {
    const k = assetKey(l.policy, l.name);
    custodyValue[k] = (custodyValue[k] ?? 0n) + l.amount;
  }
  custodyValue[assetKey(seedPolicy, nftName)] = 1n;

  return { datum, custodyValue, seedPolicy: seedPolicy.toLowerCase(), nftName };
};
