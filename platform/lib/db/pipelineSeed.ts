/**
 * Phễu bán hàng mô phỏng giai đoạn kiểm chứng (H1, H2 trong thuyết minh): 20 bộ mẫu → 8 chạy thử → ≥3 hợp đồng khung, tổng ≥250 t/năm.
 * Kịch bản viết tay, tất định (không dùng số ngẫu nhiên): đến "hôm nay" đã ký 2 hợp đồng (210 t/năm), 1 chào giá đang chờ.
 * Toàn bộ khách tiềm năng là GIẢ ĐỊNH; không có tên người, chỉ có vai trò người ra quyết định.
 */
import type { DB } from "./client";
import { PRICE } from "../calc/constants";

const HOUR = 3600_000;
export const iso7 = (d: Date) => new Date(d.getTime() + 7 * HOUR).toISOString().replace("Z", "+07:00").replace(".000", "");

type Ev = [day: number, kind: string, extra?: { kg?: number; price?: number; t?: number; note?: string }];
type P = { seg: string; kind: string; region: string; t: number; dm: string; ev: Ev[] };

const SEG = {
  knit: "Sợi pha cho dệt kim mặc sát người",
  sock: "Sợi pha cho tất",
  under: "Dệt kim đồ lót",
  towel: "Khăn",
  dist: "Phân phối nguyên liệu cho xuất khẩu",
};
const DM = { tech: "Trưởng phòng kỹ thuật", buy: "Mua hàng / phát triển đơn hàng", esg: "Phát triển bền vững của nhãn hàng" };
const LIST = PRICE;
const VOLUME_PRICE = 331_000; // giảm ~2% cho ≥100 t/năm – giả định

export const PIPELINE: P[] = [
  { seg: SEG.knit, kind: "Nhà máy sợi", region: "Miền Bắc", t: 120, dm: DM.tech, ev: [[1, "sample_sent"], [15, "feedback_positive"], [30, "trial_pass", { kg: 400, note: "Kéo Ne 30 pha 20%, đạt chỉ tiêu sợi của khách" }], [38, "small_order", { kg: 1500, price: LIST }], [44, "offer_sent", { price: VOLUME_PRICE, t: 120 }], [50, "contract_signed", { price: VOLUME_PRICE, t: 120, note: "Hợp đồng khung 12 tháng" }]] },
  { seg: SEG.sock, kind: "Nhà máy sợi", region: "Miền Nam", t: 90, dm: DM.buy, ev: [[2, "sample_sent"], [16, "feedback_positive"], [32, "trial_pass", { kg: 300 }], [40, "small_order", { kg: 1200, price: LIST }], [45, "offer_sent", { price: LIST, t: 90 }], [52, "contract_signed", { price: LIST, t: 90, note: "Hợp đồng khung 6 tháng" }]] },
  { seg: SEG.under, kind: "Xưởng dệt kim", region: "Miền Nam", t: 60, dm: DM.esg, ev: [[3, "sample_sent"], [18, "feedback_positive"], [34, "trial_pass", { kg: 300 }], [46, "small_order", { kg: 1000, price: LIST }], [53, "offer_sent", { price: LIST, t: 60, note: "Khách hỏi gói dữ liệu lô cho nhãn hàng EU" }]] },
  { seg: SEG.knit, kind: "Nhà máy sợi", region: "Miền Bắc", t: 80, dm: DM.tech, ev: [[3, "sample_sent"], [17, "feedback_positive"], [36, "trial_pass", { kg: 500 }], [49, "small_order", { kg: 1200, price: LIST }]] },
  { seg: SEG.towel, kind: "Xưởng khăn", region: "Miền Trung", t: 40, dm: DM.buy, ev: [[4, "sample_sent"], [19, "feedback_positive"], [40, "trial_pass", { kg: 200 }]] },
  { seg: SEG.knit, kind: "Nhà máy sợi", region: "Miền Nam", t: 100, dm: DM.tech, ev: [[5, "sample_sent"], [20, "feedback_positive"], [38, "trial_fail", { kg: 300, note: "Đứt sợi khi kéo Ne 30; xơ ngắn ở lô thử" }]] },
  { seg: SEG.dist, kind: "Nhà phân phối", region: "Miền Nam", t: 70, dm: DM.buy, ev: [[5, "sample_sent"], [22, "feedback_positive"], [41, "trial_fail", { kg: 250, note: "Độ ẩm lô thử 13%, cao hơn yêu cầu" }]] },
  { seg: SEG.sock, kind: "Nhà máy sợi", region: "Miền Bắc", t: 50, dm: DM.tech, ev: [[6, "sample_sent"], [21, "feedback_positive"], [47, "trial_pass", { kg: 300 }]] },
  { seg: SEG.under, kind: "Xưởng dệt kim", region: "Miền Bắc", t: 45, dm: DM.esg, ev: [[7, "sample_sent"], [28, "feedback_positive"]] },
  { seg: SEG.knit, kind: "Nhà máy sợi", region: "Miền Nam", t: 110, dm: DM.tech, ev: [[8, "sample_sent"], [30, "feedback_positive"]] },
  { seg: SEG.towel, kind: "Xưởng khăn", region: "Miền Trung", t: 30, dm: DM.buy, ev: [[9, "sample_sent"], [27, "feedback_negative", { note: "Máy dệt khăn hiện có chưa phù hợp sợi pha dứa" }]] },
  { seg: SEG.dist, kind: "Nhà phân phối", region: "Miền Nam", t: 60, dm: DM.buy, ev: [[10, "sample_sent"], [35, "lost", { note: "Chọn xơ tái chế giá thấp hơn" }]] },
  { seg: SEG.knit, kind: "Nhà máy sợi", region: "Miền Bắc", t: 70, dm: DM.tech, ev: [[12, "sample_sent"]] },
  { seg: SEG.sock, kind: "Nhà máy sợi", region: "Miền Nam", t: 40, dm: DM.buy, ev: [[14, "sample_sent"]] },
  { seg: SEG.under, kind: "Xưởng dệt kim", region: "Miền Nam", t: 55, dm: DM.esg, ev: [[16, "sample_sent"], [40, "feedback_positive"]] },
  { seg: SEG.knit, kind: "Nhà máy sợi", region: "Miền Bắc", t: 90, dm: DM.tech, ev: [[18, "sample_sent"]] },
  { seg: SEG.dist, kind: "Nhà phân phối", region: "Miền Nam", t: 80, dm: DM.buy, ev: [[36, "sample_sent"]] },
  { seg: SEG.towel, kind: "Xưởng khăn", region: "Miền Trung", t: 35, dm: DM.buy, ev: [[40, "sample_sent"]] },
  { seg: SEG.under, kind: "Xưởng dệt kim", region: "Miền Bắc", t: 50, dm: DM.esg, ev: [[44, "sample_sent"]] },
  { seg: SEG.knit, kind: "Nhà máy sợi", region: "Miền Nam", t: 65, dm: DM.tech, ev: [[48, "sample_sent"]] },
];

export function seedPipeline(db: DB, start: Date) {
  const day = (d: number) => new Date(start.getTime() + (d * 24 + 9) * HOUR);
  const insP = db.prepare("INSERT INTO prospect (code,name,segment,region,est_t_per_year,decision_maker) VALUES (?,?,?,?,?,?)");
  const insE = db.prepare("INSERT INTO prospect_event (prospect_id,ts,kind,kg,price_per_kg,t_per_year,note,actor) VALUES (?,?,?,?,?,?,?,?)");
  const insO = db.prepare(`INSERT INTO sales_offer (code,prospect_id,ts,price_per_kg,t_per_year,lang,cans,subject,body,datasheet,flags,status,ai_mode,approved_by)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  PIPELINE.forEach((p, i) => {
    const n = String(i + 1).padStart(2, "0");
    const code = `KTN-${n}`;
    const id = Number(insP.run(code, `${p.kind} mẫu ${n} (giả định)`, p.seg, p.region, p.t, p.dm).lastInsertRowid);
    for (const [d, kind, x] of p.ev) {
      insE.run(id, iso7(day(d)), kind, x?.kg ?? null, x?.price ?? null, x?.t ?? null, x?.note ?? null, "kinh doanh (mô phỏng)");
      if (kind === "offer_sent") {
        insO.run(`CH-${code}-1`, id, iso7(day(d)), x!.price!, x!.t!, "vi", "[]",
          `Chào giá hợp đồng khung cúi ghép xơ dứa – ${x!.t} t/năm`,
          "Bản chào giá lịch sử (dữ liệu mô phỏng).", "[]", "[]", "approved", "seed", "Giám đốc kinh doanh (mô phỏng)");
      }
    }
  });
}
