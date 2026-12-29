// Kiểu MƯỢN của Treasury — khai lại TẠI CHỖ dưới dạng cấu trúc tối thiểu.
//
// VÌ SAO: Registry là sổ chỉ đường; nó KHÔNG được phụ thuộc lịch phát hành SDK của LAMP.
// Bản cũ (LAMP/PlatformKit) nhập thẳng `../../../Treasury/offchain/src/types.js` — repo
// Registry đứng một mình là hỏng typecheck. Ở đây chỉ khai HÌNH DẠNG cần dùng; TypeScript
// so cấu trúc nên giá trị thật do Treasury SDK sinh ra vẫn gán vào được, không cần import.
//
// Các kiểu dưới đây là hình dạng ĐỌC ĐƯỢC từ Treasury:
//   - LedgerEntry / CustodyDatum : datum kho, để dựng đầu vào cho hàm seed được tiêm.
//   - CollectItem                : một dòng thu phí, đầu ra của collectAdapter.
//   - ShardDatum                 : két con giữ một tài sản, chỉ có ở đời `asset-shards`.
// Cột mốc đối chiếu: `LedgerEntry`, `ConsumedProposal`, `CustodyDatum`, `ShardDatum`, `CollectItem` @
// LAMP/Treasury/offchain/src/types.ts, đọc ở LAMP `b86dae86` ngày 2026-12-29.
// Treasury đổi hình dạng mà không báo ⇒ đối soát lại file trên, KHÔNG đoán.

import type { AssetKey } from "./types.js";

/** Một dòng sổ kế toán trong kho: số dư của 1 asset trong 1 khoang. ADA: policy="" name="". */
export interface LedgerEntry {
  bucket_id : bigint;
  policy    : string;   // hex
  name      : string;   // hex
  amount    : bigint;
}

/** Một proposal đã chi, kèm hạn dùng của dấu chống chi lại. */
export interface ConsumedProposal {
  proposal_id  : string;   // hex
  expire_epoch : bigint;
}

/**
 * Đời script kho. `single-utxo`: mọi tài sản nằm trong UTxO kho, datum 11 trường. `asset-shards`:
 * UTxO kho (két gốc) chỉ giữ ADA và LAMP, mỗi tài sản khác nằm ở một két con (shard) riêng; datum
 * thêm trường thứ 12 `next_shard_index`. Cùng tên và nghĩa với `CustodyGeneration` của Treasury.
 */
export type CustodyGeneration = "single-utxo" | "asset-shards";

/**
 * Datum kho (Treasury custody): 11 trường ở đời `single-utxo`, 12 ở đời `asset-shards`. Registry chỉ ĐỌC/dựng, không tự ép bất biến của kho.
 *
 * `spend_policy` và `stake` để kiểu mờ (`object | null`): Registry không đọc bên trong hai trường
 * này, chỉ cần biết chúng có mặt. Đầu vào của bước seed siết cả hai về `null`, xem
 * `CustodyGenesisDatum`.
 */
export interface CustodyDatum {
  lamp_policy        : string;   // hex 28 byte; LAMP được kho nhận dù không kê ở accepted_assets
  instance_id        : string;
  accepted_assets    : AssetKey[];
  ledger             : LedgerEntry[];
  cut_bps            : bigint;
  governance_ref     : string;
  epoch              : bigint;
  consumed_proposals : ConsumedProposal[];
  buckets            : bigint[];        // khoang `Collect` được ghi vào, tăng nghiêm ngặt
  spend_policy       : object | null;   // cấu hình két Eco; null = kho thường
  stake              : object | null;   // phần stake của địa chỉ kho; null = địa chỉ enterprise
  /** Số shard đã mở, cũng là index của shard kế tiếp. `null` = đời `single-utxo`, không có trường này
   *  trên chuỗi. Treasury ném TDATUM-158 khi trường vắng mặt, nên kiểu bắt buộc phải ghi. */
  next_shard_index   : bigint | null;
}

/** Phần datum của một shard mà Registry đọc. Datum thật có 8 trường. */
export interface ShardDatum {
  seed_policy : string;   // hex 28 byte; seed_policy của kho mẹ
  instance_id : string;
  shard_index : bigint;
  asset       : AssetKey;
}

/**
 * Datum kho mà `onboardPlatform` dựng để đưa vào `planSeed`: kho thường ở địa chỉ enterprise.
 * Két Eco và kho có phần stake không dựng qua đường này; dựng kho bằng SDK Treasury rồi gọi
 * thẳng `planRegister`.
 */
export interface CustodyGenesisDatum extends CustodyDatum {
  spend_policy : null;
  stake        : null;
}

/**
 * Hai khoang Treasury giữ riêng: dòng nạp từ Reserve và phần thưởng stake. Chép từ
 * `RESERVE_INFLOW_BUCKET_ID`, `STAKE_REWARD_BUCKET_ID` @ LAMP/Treasury/offchain/src/constants.ts,
 * đọc ở LAMP `b86dae86` ngày 2026-12-29. Kho có một trong hai ở `buckets` thì không gieo được.
 */
export const TREASURY_RESERVED_BUCKET_IDS: readonly bigint[] = [1_000_000n, 1_000_001n];

/**
 * Hai trần kho ép lúc gieo. Chép từ `max_accepted_assets` @ LAMP/Treasury `accepted.ak` và
 * `max_ledger_lines` @ `ledger.ak`, đọc ở LAMP `b86dae86` ngày 2026-12-29. Trần tài sản của hồ sơ
 * Registry rộng hơn, nên hồ sơ hợp lệ vẫn có thể gieo hỏng.
 *
 * Trần tài sản chỉ áp cho đời `single-utxo`: két gốc đời `asset-shards` luôn kê đúng ADA, tài sản
 * khác mở shard sau.
 */
export const TREASURY_MAX_ACCEPTED_ASSETS = 16;
export const TREASURY_MAX_LEDGER_LINES = 20;

/** Một micro-collect (đã định giá ở app — Treasury KHÔNG định giá). */
export interface CollectItem {
  app_id   : string;   // hex — ai trả
  policy   : string;   // hex — asset
  name     : string;   // hex
  amount   : bigint;   // số đã định giá ở app
  category : bigint;   // bucket_id đích cho phần cut
}

/** Value map "policy|name" → số lượng (lovelace dùng khoá "|"). Gương AssetMap của Treasury. */
export type AssetMap = Record<string, bigint>;

/** Kết quả hàm dựng seed của Treasury — phần Registry thật sự đọc. */
export interface SeedPlanLike {
  datum:        CustodyDatum;
  custodyValue: AssetMap;
  seedPolicy:   string;
  nftName:      string;
}

/**
 * Hàm dựng seed kho, do BÊN GỌI tiêm vào (thường là `planSeed` của Treasury SDK).
 * Đây là phụ thuộc DUY NHẤT lúc chạy thật giữa Registry và Treasury — và nó đi vào bằng
 * tham số, không bằng đường dẫn nhập. Registry không cần Treasury có mặt trên đĩa để
 * typecheck hay chạy test.
 */
export type PlanSeedFn = (
  datumIn: CustodyGenesisDatum, seedPolicy: string, reservedMinAda: bigint,
) => SeedPlanLike;

/** Hình dạng tối thiểu tham số của hàm dựng tx Collect được tiêm (chỉ phần Registry chạm). */
export interface CollectTxParamsLike {
  items: CollectItem[];
}
