/**
 * Công cụ CHỈ ĐỌC mà trợ lý được gọi. Cùng một bộ công cụ cho chế độ Claude thật và chế độ mô phỏng theo luật.
 * Không công cụ nào truy vấn bảng farmer: tên hộ, SĐT, tài khoản không bao giờ đi vào mô hình.
 */
import { z } from "zod";
import { footprintSummary, leafCollected } from "../green";
import type { DB } from "../db/client";
import { actualKpi, alerts, baleDetail, machineSeries, machines, publicLotProfile, stationWeeklyCost, networkKpi } from "../db/queries";
import { run as runFinance } from "../calc/finance";
import { kpiTree } from "../calc/kpi";
import { THRESHOLDS, PRICE, RAW_SELF, RAW_BUY, LOSS, WASTE_REVENUE, PROCESSING } from "../calc/constants";
import { detectAnomalies } from "../calc/anomaly";
import { factsFor } from "./facts";
import { cashPlan, cashReleased, DEFAULT_TERMS, FUNDING, MODEL_WC_MONTHS, prevBasis, workingCapital, yearBasis } from "../calc/cash";
import { inventorySummary } from "../inventory";
import { funnel, priorities, recommendPrice, checkPrice, stockCans, PRICE_POLICY } from "./sales";

const r0 = (x: number) => Math.round(x);
const r1 = (x: number) => Math.round(x * 10) / 10;
const r3 = (x: number) => Math.round(x * 1000) / 1000;

export type ToolDef<S extends z.ZodType = z.ZodType> = {
  name: string;
  label: string; // tên hiển thị tiếng Việt trong "đã tra cứu"
  description: string;
  schema: S;
  run: (db: DB, input: z.infer<S>) => unknown;
};
const def = <S extends z.ZodType>(t: ToolDef<S>) => t as unknown as ToolDef;

export const TOOLS: ToolDef[] = [
  def({
    name: "kpi_summary", label: "Cây KPI từ dữ liệu vận hành",
    description: "Số dư đảm phí/kg thực tế và từng nhánh (giá bán, giá xơ thô tự làm/mua, tỷ lệ tự làm, hao hụt, điện/kg, sản lượng so kế hoạch) trong khoảng tuần, kèm các cảnh báo vượt ngưỡng. Dùng cho câu hỏi về lãi, chi phí, hiệu quả vận hành.",
    schema: z.object({ week_from: z.number().int().min(1).max(8).default(1).describe("Tuần bắt đầu, 1–8 (mặc định 1)"), week_to: z.number().int().min(1).max(8).default(8).describe("Tuần kết thúc, 1–8 (mặc định 8)") }),
    run: (db, { week_from, week_to }) => {
      const k = actualKpi(db, [Math.min(week_from, week_to), Math.max(week_from, week_to)]);
      return {
        weeks: [week_from, week_to],
        gross_margin_per_kg: r0(k.tree.grossMargin), gross_margin_pct: r3(k.tree.grossMarginPct), plan_gross_margin_per_kg: 84_860,
        price: r0(k.params.price), raw_self: r0(k.params.rawSelf), raw_buy: r0(k.params.rawBuy), self_share: r3(k.params.selfShare),
        raw_avg: r0(k.tree.rawAvg), loss: r3(k.params.loss), power_cost_per_kg: r0(k.powerCostPerKg),
        output_t: r1(k.outKg / 1000), volume_share_of_plan: r3(k.volumeShareOfPlan),
        alerts: k.alerts.filter((a) => a.level !== "ok").map((a) => ({ level: a.level, branch: a.label, message: a.message })),
        unit: "đ/kg cúi; tỷ lệ là số thập phân",
      };
    },
  }),
  def({
    name: "station_costs", label: "Giá thành xơ thô theo trạm",
    description: "Giá thành xơ thô tự làm theo trạm và tuần, so với mốc giải ngân 200.000 và ngưỡng an toàn 217.500 đ/kg.",
    schema: z.object({}),
    run: (db) => ({
      milestone: THRESHOLDS.rawSelfMilestone, safe: THRESHOLDS.rawSelfSafe,
      rows: stationWeeklyCost(db).map((r) => ({ station: r.station, name: r.name, week: r.week, kg: r0(r.kg), cost_per_kg: r0(r.costPerKg), over_milestone: r.costPerKg > THRESHOLDS.rawSelfMilestone })),
    }),
  }),
  def({
    name: "list_alerts", label: "Danh sách cảnh báo",
    description: "Cảnh báo tự động gần nhất (giá xơ thô, hao hụt theo lô, máy) và đã có người xử lý hay chưa.",
    schema: z.object({ only_open: z.boolean().default(true).describe("true = chỉ cảnh báo chưa ai xử lý") }),
    run: (db, { only_open }) => alerts(db, 50).filter((a) => !only_open || !a.acked).slice(0, 15)
      .map((a) => ({ id: a.id, ts: a.ts.slice(0, 16), kind: a.kind, level: a.level, ref: `${a.ref_type}:${a.ref_code}`, message: a.message, rule: a.rule, handled: !!a.acked })),
  }),
  def({
    name: "bale_report", label: "Cân bằng khối lượng của kiện",
    description: "Báo cáo một kiện xơ (mã KB-…): hao hụt từng cụm công đoạn so định mức, cấp xơ thô, QC, điện/kg, trạm nguồn. Dùng để giải thích lô bất thường.",
    schema: z.object({ code: z.string().regex(/^KB-[A-Z0-9-]{3,20}$/).describe("Mã kiện, ví dụ KB-A-06-02") }),
    run: (db, { code }) => {
      const d = baleDetail(db, code);
      if (!d) return { error: `Không tìm thấy kiện ${code}` };
      return {
        bale: d.bale.code, week: d.bale.week, raw_lot: d.raw.code, source: d.raw.source === "self" ? "tự làm" : "mua ngoài",
        station: d.station ? `${d.station.name} (${d.station.coop})` : null, grade: d.grade.grade, grade_decision: d.grade.decision,
        stages: d.balance.stages.map((s) => ({ stage: s.label, in_kg: r1(s.inKg), out_kg: r1(s.outKg), loss: r3(s.loss), norm: r3(s.norm), status: s.status })),
        total_loss: r3(d.balance.totalLoss), total_norm: r3(d.balance.totalNorm), worst_stage: d.balance.worstStage, excess_attribution_pct_points: { material: r3(d.balance.attribution.material), machine: r3(d.balance.attribution.machine) }, qc: d.qc ? { moisture_pct: d.qc.moisture_pct, trash_pct: d.qc.trash_pct, pass: !!d.qc.pass } : null,
        power_cost_per_kg: r0(d.powerCostPerKg), cans: d.cans.map((c) => c.code),
      };
    },
  }),
  def({
    name: "lot_profile", label: "Hồ sơ lô công khai",
    description: "Hồ sơ công khai của một thùng cúi (mã TC-…): HTX, vùng, công đoạn, QC, CO₂ và nước theo lô. Chỉ có HTX và vùng, không có tên hộ.",
    schema: z.object({ code: z.string().regex(/^TC-[A-Z0-9-]{3,24}$/).describe("Mã thùng cúi, ví dụ TC-A-08-03-01") }),
    run: (db, { code }) => publicLotProfile(db, code) ?? { error: `Không tìm thấy thùng cúi ${code}` },
  }),
  def({
    name: "machine_status", label: "Tình trạng máy",
    description: "Dòng điện các máy so với nền tuần 1 và máy nào đang trôi (bảo trì trước khi hỏng).",
    schema: z.object({}),
    run: (db) => machines(db).map((m) => {
      const s = machineSeries(db, m.code, 1)!;
      const series = s.points.map((p) => p.a);
      const det = detectAnomalies(series, { baseline: 168, z: 3, consecutive: 3 });
      const last24 = series.slice(-24);
      return {
        code: m.code, name: m.name, rated_a: s.rated_current_a, baseline_a: r1(series.slice(0, 168).reduce((a, b) => a + b, 0) / 168),
        last24h_a: r1(last24.reduce((a, b) => a + b, 0) / last24.length), alert_since_hour: det.firstAlertIndex,
      };
    }),
  }),
  def({
    name: "sensitivity", label: "Độ nhạy NPV/IRR",
    description: "Chạy lại mô hình tài chính 5 năm với giả định khác (giá bán, giá xơ thô tự làm, hao hụt, hệ số công suất, hệ số tỷ lệ tự làm). Trả NPV, IRR, hoàn vốn và số dư đảm phí/kg 2030.",
    schema: z.object({
      price: z.number().min(200_000).max(450_000).default(338_000).describe("Giá bán đ/kg, kế hoạch 338000"),
      raw_self: z.number().min(100_000).max(300_000).default(170_000).describe("Giá thành xơ thô tự làm đ/kg, kế hoạch 170000"),
      loss: z.number().min(0.05).max(0.4).default(0.18).describe("Hao hụt, kế hoạch 0.18"),
      util_mult: z.number().min(0.3).max(1.2).default(1).describe("Hệ số công suất so kế hoạch, kế hoạch 1"),
      self_share_mult: z.number().min(0).max(1.6).default(1).describe("Hệ số tỷ lệ tự làm xơ thô, kế hoạch 1"),
    }),
    run: (_db, a) => {
      const r = runFinance({ price: a.price, rawSelf: a.raw_self, loss: a.loss, utilMult: a.util_mult, selfShareMult: a.self_share_mult });
      const gm = kpiTree({ price: a.price, waste: WASTE_REVENUE, rawBuy: RAW_BUY, rawSelf: a.raw_self, selfShare: Math.min(1, 0.6 * a.self_share_mult), loss: a.loss, processing: PROCESSING });
      const base = runFinance();
      return {
        input: a, npv_ty: r1(r.npv / 1000), irr: r.irr === null ? null : r3(r.irr), payback_years: r.payback === null ? null : r1(r.payback),
        gross_margin_2030_per_kg: r0(gm.grossMargin), net_income_2030_ty: r1(r.years[3].ni / 1000),
        plan: { npv_ty: r1(base.npv / 1000), irr: r3(base.irr ?? 0), payback_years: r1(base.payback ?? 0), price: PRICE, raw_self: RAW_SELF, loss: LOSS },
        unit: "NPV @12% 5 năm, tỷ đồng; không tính giá trị cuối kỳ",
      };
    },
  }),
  def({
    name: "cash_plan", label: "Vốn lưu động và tiền 13 tuần",
    description: "Kế hoạch tiền 13 tuần khi tăng quy mô (2027 mở thí điểm; 2028, 2029, 2030, 2031 tăng từ năm trước): tiền phải ứng thêm ở đáy, tuần tiền khách bắt đầu về, VLĐ ổn định theo điều khoản thanh toán so với 1,5 tháng biến phí của mô hình, cùng tồn kho cúi có chứng từ. Điều khoản mặc định 30/30/30 ngày là giả định.",
    schema: z.object({
      year: z.number().int().min(2027).max(2031).default(2028).describe("Năm của mô hình"),
      stock_days: z.number().min(0).max(120).default(DEFAULT_TERMS.stockDays).describe("Ngày tồn kho xơ thô + cúi"),
      ar_days: z.number().min(0).max(120).default(DEFAULT_TERMS.arDays).describe("Ngày khách trả sau"),
      ap_days: z.number().min(0).max(120).default(DEFAULT_TERMS.apDays).describe("Ngày trả nhà cung cấp xơ mua ngoài và dịch vụ"),
    }),
    run: (db, a) => {
      const terms = { stockDays: a.stock_days, arDays: a.ar_days, apDays: a.ap_days };
      const b = yearBasis(a.year), prev = prevBasis(a.year);
      const plan = cashPlan(b, terms, prev);
      const wc = workingCapital(b, terms), wc0 = workingCapital(b, DEFAULT_TERMS);
      const inv = inventorySummary(db);
      return {
        year: a.year, terms, start: prev ? `tăng từ mức ${a.year - 1}` : "mở dây chuyền từ kho và công nợ bằng 0",
        need_ty: r1(-plan.trough / 1000), trough_week: plan.troughWeek, first_cash_in_week: plan.firstInWeek,
        steady_wc: { months: r3(wc.months), ty: r1(wc.trieu / 1000), model_months: MODEL_WC_MONTHS, model_ty: r1(b.modelWc / 1000) },
        vs_default_terms_ty: r1(cashReleased(b, wc0.months - wc.months) / 1000),
        funding_ty: { pilot_wc: FUNDING.pilotWc / 1000, credit_line: FUNDING.creditLine / 1000 },
        inventory: { cans: inv.nCans, cans_with_evidence: inv.nFull, value_with_evidence_ty: r3(inv.fullValueTrieu / 1000), cover_days: r1(inv.coverDays) },
        note: "Điều khoản thanh toán là giả định – cần kiểm chứng; tiền lá vẫn trả ≤24 giờ. Đơn vị tỷ đồng.",
      };
    },
  }),
  def({
    name: "co2_method",
    label: "CO₂ theo lô và đối chiếu số 246",
    description: "CO₂ theo lô (T4) tính từ kWh đo được × hệ số lưới + vận chuyển: trung bình lô tự làm và mua ngoài, phần do điện nhà máy/trạm/vận chuyển, so với số 246 kg CO₂/t của VietFiber–CCS và điều kiện để khớp; cùng tấn lá đã thu (không đốt). Tham số là giả định.",
    schema: z.object({}),
    run: (db) => {
      const s = footprintSummary(db);
      const leafT = leafCollected(db).reduce((a, c) => a + c.leafT, 0);
      return {
        self_made_kg_per_t: Math.round(s.self.kgCo2PerT), bought_kg_per_t: Math.round(s.buy?.kgCo2PerT ?? 0),
        parts_self_kg_per_t: { factory: Math.round(s.self.perT.factory), station: Math.round(s.self.perT.station), transport: Math.round(s.self.perT.transport) },
        reference_kg_per_t: s.ref, ratio: r1(s.gap.ratio), grid_ef: s.gridEf,
        to_match: { ef_needed: r3(s.gap.efNeeded), kwh_per_kg_needed: r3(s.gap.kwhNeededPerKg), kwh_per_kg_measured: r3(s.gap.kwhPerKg) },
        leaf_collected_t: Math.round(leafT),
        note: "Hệ số lưới và xe tải là giả định; số 246 tính cùng CCS, ranh giới chưa rõ – cần thẩm định độc lập. Không đốt: ảnh tại thửa là bằng chứng chính, vệ tinh chỉ là tín hiệu.",
      };
    },
  }),
  def({
    name: "sales_pipeline", label: "Phễu bán hàng và việc ưu tiên",
    description: "Phễu bán hàng so mục tiêu 20 mẫu → 8 chạy thử → 5 hợp đồng khung (≥250 t/năm), khoảng cách tới mốc giải ngân và danh sách việc nên làm tiếp theo thứ tự ưu tiên. Khách là giả định (mô phỏng).",
    schema: z.object({ top: z.number().int().min(1).max(20).default(5).describe("Số việc ưu tiên cần lấy") }),
    run: (db, { top }) => ({
      funnel: funnel(db),
      priorities: priorities(db, top).map((p) => ({ code: p.code, name: p.name, segment: p.segment, stage: p.stageLabel, est_t_per_year: p.est_t_per_year, days_since: p.daysSince, action: p.action.title, why: p.action.why, urgent: p.action.urgent, recommended_price: recommendPrice(p.est_t_per_year) })),
      price_policy: { list: PRICE_POLICY.list, floor: PRICE_POLICY.floor, tiers: PRICE_POLICY.tiers, note: "Bậc giảm giá là giả định" },
      stock_cans: stockCans(db, 6).map((c) => c.code),
    }),
  }),
  def({
    name: "price_check", label: "Kiểm tra giá chào",
    description: "Kiểm tra một mức giá chào cho một sản lượng: so ngưỡng 304.400, giá khuyến nghị theo bậc và số dư đảm phí/kg tại giá đó.",
    schema: z.object({ price: z.number().min(100_000).max(500_000), t_per_year: z.number().min(1).max(600) }),
    run: (_db, { price, t_per_year }) => ({ ...checkPrice(price, t_per_year), recommended: recommendPrice(t_per_year) }),
  }),
  def({
    name: "network_benchmark", label: "So sánh mạng lưới",
    description: "KPI các nhà máy trong mạng lưới chuyển giao (B, C là giả định; lớp Mạng lưới là đề xuất, cần thống nhất với tác giả).",
    schema: z.object({}),
    run: (db) => networkKpi(db).map((p) => ({ plant: p.is_own ? p.name : `${p.code} (ẩn danh, giả định)`, output_t: r1(p.output_t), loss: r3(p.loss), downtime: r3(p.downtime), qc_pass: r3(p.qc_pass) })),
  }),
  def({
    name: "plan_facts", label: "Sự thật trong kế hoạch",
    description: "Sự thật đã chốt trong thuyết minh (pháp lý, DPP, giá, ngưỡng, vốn, giả thuyết H1–H5, môi trường) kèm nguồn. Luôn tra trước khi nói về pháp lý, DPP, vốn hoặc tuyên bố với khách.",
    schema: z.object({ topic: z.string().max(40).default("").describe("Một trong: phap_ly, dpp, gia, lai_gop, xo_tho, hao_hut, dien, san_luong, hieu_qua, von, gia_thuyet, phieu_ban_hang, moi_truong, vietfiber; để trống lấy tất cả") }),
    run: (_db, { topic }) => factsFor(topic || undefined),
  }),
];

export const toolByName = (name: string) => TOOLS.find((t) => t.name === name);

export type ToolCall = { name: string; label: string; input: unknown; ok: boolean };

/** Chạy một công cụ với đầu vào chưa tin cậy: kiểm tra schema trước. */
export function callTool(db: DB, name: string, input: unknown): { result: unknown; call: ToolCall } {
  const t = toolByName(name);
  if (!t) return { result: { error: `Không có công cụ ${name}` }, call: { name, label: name, input, ok: false } };
  const parsed = t.schema.safeParse(input ?? {});
  if (!parsed.success) return { result: { error: "Đầu vào không hợp lệ", issues: parsed.error.issues.map((i) => i.message) }, call: { name, label: t.label, input, ok: false } };
  try {
    return { result: t.run(db, parsed.data), call: { name, label: t.label, input: parsed.data, ok: true } };
  } catch (e) {
    return { result: { error: (e as Error).message }, call: { name, label: t.label, input, ok: false } };
  }
}
