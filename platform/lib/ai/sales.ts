/**
 * Phễu bán hàng, "việc nên làm tiếp" và chính sách giá – LUẬT tất định, kiểm toán được.
 * AI chỉ soạn lời chào hàng dựa trên kết quả các luật này; con người duyệt.
 */
import type { DB } from "../db/client";
import { PRICE, THRESHOLDS, WASTE_REVENUE, PROCESSING, RAW_BUY, RAW_SELF, LOSS } from "../calc/constants";
import { kpiTree } from "../calc/kpi";

export const FUNNEL_GOAL = { samples: 20, trials: 8, contracts: 5, contractT: 250 } as const; // thuyết minh 3.6–3.7
export const FOLLOW_UP_DAYS = 21; // hành trình mua: thử nội bộ tuần 2–4 → quá 21 ngày chưa phản hồi thì gọi lại

export type Stage = "sample" | "positive" | "negative" | "trial_pass" | "trial_fail" | "small_order" | "offer" | "contract" | "lost";
export const STAGE_LABEL: Record<Stage, string> = {
  sample: "Đã gửi mẫu", positive: "Thử nội bộ đạt", negative: "Thử nội bộ không đạt", trial_pass: "Chạy thử đạt",
  trial_fail: "Chạy thử chưa đạt", small_order: "Đơn nhỏ", offer: "Đã chào giá HĐ khung", contract: "Đã ký HĐ khung", lost: "Mất",
};
/** Xác suất thắng theo giai đoạn – GIẢ ĐỊNH để xếp ưu tiên, cần hiệu chỉnh bằng dữ liệu thật. */
export const WIN_PROB: Record<Stage, number> = {
  sample: 0.1, positive: 0.25, negative: 0.03, trial_pass: 0.5, trial_fail: 0.15, small_order: 0.65, offer: 0.75, contract: 1, lost: 0,
};
const KIND_TO_STAGE: Record<string, Stage> = {
  sample_sent: "sample", feedback_positive: "positive", feedback_negative: "negative", trial_pass: "trial_pass", trial_fail: "trial_fail",
  small_order: "small_order", offer_sent: "offer", contract_signed: "contract", lost: "lost",
};

type EventRow = { id: number; prospect_id: number; ts: string; kind: string; kg: number | null; price_per_kg: number | null; t_per_year: number | null; note: string | null };
type ProspectRow = { id: number; code: string; name: string; segment: string; region: string; est_t_per_year: number; decision_maker: string };

export type Action = { title: string; why: string; channel: "call" | "visit" | "offer" | "engineering" | "wait" | "close"; urgent: boolean; draftable: boolean };
export type ProspectView = ProspectRow & {
  stage: Stage; stageLabel: string; lastTs: string; daysSince: number; events: EventRow[];
  weightedT: number; contractT: number; contractPrice: number | null; lastNote: string | null; action: Action; score: number;
};

const dayMs = 24 * 3600_000;
export const todayOf = (db: DB) => {
  const r = db.prepare("SELECT value FROM meta WHERE key='today'").get() as { value: string } | undefined;
  return r ? new Date(r.value) : new Date();
};

/** Luật "việc nên làm tiếp" cho từng giai đoạn. */
export function nextAction(stage: Stage, daysSince: number, p: { est: number; lastNote: string | null; dm: string }): Action {
  switch (stage) {
    case "sample":
      return daysSince > FOLLOW_UP_DAYS
        ? { title: "Gọi hỏi kết quả thử mẫu", why: `Đã ${daysSince} ngày chưa có phản hồi (chuẩn: thử nội bộ trong 2–4 tuần).`, channel: "call", urgent: true, draftable: true }
        : { title: "Chờ phản hồi thử mẫu", why: `Mới ${daysSince} ngày; hẹn gọi lại sau ngày thứ ${FOLLOW_UP_DAYS}.`, channel: "wait", urgent: false, draftable: false };
    case "positive":
      return { title: "Mời chạy thử 200–500 kg tại nhà máy khách", why: "Thử nội bộ đạt. Chạy thử có kỹ sư DứaTex và chuyên gia VietFiber là bước bắt buộc trước đơn hàng (H2).", channel: "visit", urgent: daysSince > 14, draftable: true };
    case "negative":
      return { title: "Hỏi rõ lý do, đóng hoặc giữ liên lạc", why: p.lastNote ?? "Thử nội bộ không đạt.", channel: "close", urgent: false, draftable: false };
    case "trial_pass":
      return { title: "Chào đơn nhỏ 1–2 t kèm giá hợp đồng khung", why: "Chạy thử đạt chỉ tiêu sợi. Đơn nhỏ giúp khách quen nguồn cung trước khi ký khung.", channel: "offer", urgent: daysSince > 7, draftable: true };
    case "trial_fail":
      return { title: "Cùng VietFiber chỉnh thông số, đề nghị chạy thử lại", why: `Lỗi lô thử: ${p.lastNote ?? "chưa ghi"}. Theo H2: chỉnh thông số bông hóa rồi thử lại.`, channel: "engineering", urgent: true, draftable: true };
    case "small_order":
      return { title: "Gửi chào giá hợp đồng khung 6–12 tháng", why: "Đã giao đơn nhỏ. Đây là ứng viên gần nhất cho mốc 5 hợp đồng khung.", channel: "offer", urgent: true, draftable: true };
    case "offer":
      return { title: "Chốt hợp đồng khung", why: `Chào giá đã gửi ${daysSince} ngày. ${p.lastNote ?? ""}`.trim(), channel: "call", urgent: true, draftable: true };
    case "contract":
      return { title: "Giao đúng kế hoạch, gửi gói dữ liệu lô mỗi lần giao", why: "Đã ký. Giữ chân bằng giao hàng đúng hạn và hồ sơ lô đầy đủ.", channel: "wait", urgent: false, draftable: false };
    case "lost":
      return { title: "Lưu lý do mất khách", why: p.lastNote ?? "", channel: "close", urgent: false, draftable: false };
  }
}

export function pipeline(db: DB): ProspectView[] {
  const today = todayOf(db);
  const ps = db.prepare("SELECT * FROM prospect ORDER BY id").all() as ProspectRow[];
  const evs = db.prepare("SELECT * FROM prospect_event ORDER BY ts, id").all() as EventRow[];
  return ps.map((p) => {
    const events = evs.filter((e) => e.prospect_id === p.id);
    const stageEvents = events.filter((e) => KIND_TO_STAGE[e.kind]);
    const last = stageEvents[stageEvents.length - 1];
    const stage = last ? KIND_TO_STAGE[last.kind] : "sample";
    const daysSince = last ? Math.floor((today.getTime() - new Date(last.ts).getTime()) / dayMs) : 0;
    const contract = events.filter((e) => e.kind === "contract_signed").pop();
    const lastNote = [...events].reverse().find((e) => e.note)?.note ?? null;
    const action = nextAction(stage, daysSince, { est: p.est_t_per_year, lastNote, dm: p.decision_maker });
    const weightedT = p.est_t_per_year * WIN_PROB[stage];
    const score = stage === "contract" || stage === "lost" ? 0 : Math.round(weightedT * 10 + (action.urgent ? 100 : 0));
    return {
      ...p, stage, stageLabel: STAGE_LABEL[stage], lastTs: last?.ts ?? "", daysSince, events, weightedT,
      contractT: contract?.t_per_year ?? 0, contractPrice: contract?.price_per_kg ?? null, lastNote, action, score,
    };
  });
}

export function funnel(db: DB) {
  const ps = pipeline(db);
  const has = (p: ProspectView, kinds: string[]) => p.events.some((e) => kinds.includes(e.kind));
  const samples = ps.filter((p) => has(p, ["sample_sent"])).length;
  const trials = ps.filter((p) => has(p, ["trial_pass", "trial_fail"])).length;
  const trialPass = ps.filter((p) => has(p, ["trial_pass"])).length;
  const signed = ps.filter((p) => p.stage === "contract");
  const contractT = signed.reduce((s, p) => s + p.contractT, 0);
  const avgPrice = contractT ? signed.reduce((s, p) => s + p.contractT * (p.contractPrice ?? 0), 0) / contractT : null;
  const openOffers = ps.filter((p) => p.stage === "offer");
  const gateMet = signed.length >= FUNNEL_GOAL.contracts && contractT >= FUNNEL_GOAL.contractT && (avgPrice ?? 0) >= THRESHOLDS.priceFloor;
  return {
    samples, trials, trialPass, contracts: signed.length, contractT, avgPrice, gateMet,
    openOfferT: openOffers.reduce((s, p) => s + p.est_t_per_year, 0),
    weightedOpenT: ps.reduce((s, p) => s + (p.stage === "contract" ? 0 : p.weightedT), 0),
    gap: { contracts: Math.max(0, FUNNEL_GOAL.contracts - signed.length), t: Math.max(0, FUNNEL_GOAL.contractT - contractT) },
    goal: FUNNEL_GOAL,
  };
}

/** Việc ưu tiên: điểm = sản lượng kỳ vọng × 10 (+100 nếu gấp). */
export const priorities = (db: DB, n = 8) => pipeline(db).filter((p) => p.score > 0).sort((a, b) => b.score - a.score).slice(0, n);

/** Chính sách giá: giá niêm yết 338.000; giảm theo sản lượng (giả định); không bao giờ dưới ngưỡng NPV = 0. */
export const PRICE_POLICY = {
  list: PRICE,
  floor: THRESHOLDS.priceFloor,
  tiers: [{ minT: 100, discount: 0.02 }, { minT: 200, discount: 0.04 }], // giả định – cần thống nhất trong đội
} as const;

export function recommendPrice(tPerYear: number) {
  const tier = [...PRICE_POLICY.tiers].reverse().find((t) => tPerYear >= t.minT);
  const raw = Math.round((PRICE_POLICY.list * (1 - (tier?.discount ?? 0))) / 1000) * 1000;
  return Math.max(PRICE_POLICY.floor, raw);
}

/** Số dư đảm phí/kg ở một mức giá, các tham số khác theo kế hoạch 2030. */
export function marginAt(price: number) {
  const t = kpiTree({ price, waste: WASTE_REVENUE, rawBuy: RAW_BUY, rawSelf: RAW_SELF, selfShare: 0.6, loss: LOSS, processing: PROCESSING });
  return { grossMargin: t.grossMargin, grossMarginPct: t.grossMarginPct };
}

export type PriceCheck = { ok: boolean; level: "ok" | "warn" | "block"; message: string; margin: number };
export function checkPrice(price: number, tPerYear: number): PriceCheck {
  const rec = recommendPrice(tPerYear);
  const margin = marginAt(price).grossMargin;
  if (price < PRICE_POLICY.floor)
    return { ok: false, level: "block", margin, message: `Giá ${price.toLocaleString("vi-VN")} đ/kg thấp hơn ngưỡng an toàn 304.400 đ/kg (NPV 5 năm = 0). Cần giám đốc duyệt kèm lý do.` };
  if (price < rec)
    return { ok: true, level: "warn", margin, message: `Thấp hơn giá khuyến nghị ${rec.toLocaleString("vi-VN")} đ/kg cho ${tPerYear} t/năm.` };
  return { ok: true, level: "ok", margin, message: `Trong chính sách giá (khuyến nghị ${rec.toLocaleString("vi-VN")} đ/kg).` };
}

/** Thùng cúi còn trong kho, chưa gắn đơn hàng và kiện gốc đạt QC (kết quả QC mới nhất) – chỉ lô đạt mới được gửi kèm chào hàng. */
export function stockCans(db: DB, limit = 12) {
  return db.prepare(`SELECT c.code, c.kg, c.ts, b.code bale FROM sliver_can c JOIN bale b ON b.id=c.bale_id
    WHERE c.code NOT IN (SELECT parent_code FROM lot_link WHERE child_type='sales_order')
      AND (SELECT q.pass FROM qc_result q WHERE q.bale_id=b.id ORDER BY q.id DESC LIMIT 1) = 1 ORDER BY c.ts DESC LIMIT ?`).all(limit) as { code: string; kg: number; ts: string; bale: string }[];
}
