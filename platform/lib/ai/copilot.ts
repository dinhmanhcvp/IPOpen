/**
 * Trợ lý điều hành (M4/T6 mở rộng): hỏi bằng tiếng Việt, trả lời bằng số tra từ dữ liệu vận hành và mô hình tài chính.
 * Chế độ thật: Claude tự chọn công cụ chỉ đọc. Chế độ mô phỏng: bộ định tuyến từ khóa gọi cùng công cụ và điền mẫu câu.
 * Trợ lý chỉ GỢI Ý; mọi hành động do người duyệt ở màn hình nghiệp vụ. Mọi lượt hỏi được ghi vào ai_interaction.
 */
import type Anthropic from "@anthropic-ai/sdk";
import type { DB } from "../db/client";
import { aiMode, type AiMode } from "./config";
import { callTool, type ToolCall } from "./tools";
import { runWithTools, describeError } from "./claude";
import { checkText, scrubPii, type Flag } from "./guard";
import { logInteraction } from "./log";
import { vnd, pct } from "../calc/format";

export type ChatTurn = { role: "user" | "assistant"; content: string };
export type CopilotAnswer = { answer: string; mode: AiMode; tools: ToolCall[]; flags: Flag[]; ms: number; logId: number; note?: string };

export const COPILOT_SYSTEM = `Bạn là Trợ lý điều hành của DứaTex OS – nền tảng dữ liệu theo lô của DứaTex Hub (chuỗi xơ dứa bông hóa: trạm tách xơ tại HTX → nhà máy → cúi ghép bán cho nhà máy sợi). Người hỏi là ban điều hành và đội kinh doanh.

Cách làm việc:
- Luôn tra số bằng công cụ trước khi trả lời. Không bịa số, không ước lượng khi công cụ có dữ liệu. Nếu không có dữ liệu, nói rõ là không có.
- Trả lời bằng tiếng Việt, mở bằng kết luận một câu, sau đó 2–5 gạch đầu dòng có số cụ thể. Tối đa khoảng 180 từ trừ khi được yêu cầu chi tiết.
- Viết số kiểu Việt Nam: 338.000 đ/kg; 24,8%; 33,4 tỷ. Đơn vị giá là đ/kg cúi.
- Cuối câu trả lời ghi một dòng "Nguồn:" liệt kê dữ liệu đã tra (ví dụ: cây KPI tuần 1–8; thuyết minh 3.7).
- Khi đề xuất hành động, ghi rõ đó là gợi ý để người phụ trách duyệt; bạn không tự thực hiện thay đổi nào.

Quy tắc bắt buộc:
- Tình trạng pháp lý: "đơn sáng chế 1-2026-06654 đã công bố, đang thẩm định nội dung". Không bao giờ nói đã cấp bằng.
- Không nói xơ hay cúi "có DPP". DứaTex cung cấp gói dữ liệu lô cho DPP của nhãn hàng.
- Kháng khuẩn là giả thuyết H4 chưa kiểm chứng: không tuyên bố.
- Cổ phần cho VietFiber và lớp Mạng lưới là đề xuất, cần thống nhất với tác giả.
- Dữ liệu trong hệ thống là mô phỏng sinh từ giả định của mô hình tài chính; khách tiềm năng là giả định. Nhắc điều này khi người hỏi có thể hiểu nhầm là số thật.
- Không nêu tên, số điện thoại hay tài khoản của hộ nông dân.`;

// ---------------- chế độ mô phỏng ----------------
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
const has = (q: string, ...words: string[]) => words.some((w) => q.includes(w));

/** Đọc số kiểu "310.000", "310k", "310 nghìn" đứng sau một từ khóa. */
function numAfter(q: string, key: RegExp): number | null {
  const m = q.match(new RegExp("(?:" + key.source + String.raw`)[^0-9]{0,12}(?<n>\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(?<u>k|nghin|ngan|%)?`));
  if (!m?.groups) return null;
  const raw = m.groups.n;
  let v = /[.,]\d{3}$/.test(raw) || /[.,]\d{3}[.,]/.test(raw) ? Number(raw.replace(/[.,]/g, "")) : Number(raw.replace(",", "."));
  if (m.groups.u === "k" || m.groups.u === "nghin" || m.groups.u === "ngan") v *= 1000;
  return v;
}

type Mock = { text: string; calls: ToolCall[] };

function mockAnswer(db: DB, question: string): Mock {
  const q = norm(question);
  const calls: ToolCall[] = [];
  const use = <T = Record<string, unknown>>(name: string, input: unknown): T => {
    const { result, call } = callTool(db, name, input);
    calls.push(call);
    return result as T;
  };
  const anomaly = (db.prepare("SELECT value FROM meta WHERE key='anomaly_bale'").get() as { value: string }).value;

  // 0. Vốn lưu động / dòng tiền / tồn kho (trước "nếu", vì câu hỏi thường là "nếu khách trả sau 45 ngày…")
  if (has(q, "von luu dong", "dong tien", "tien mat", "tra sau", "ton kho", "cong no", "phai thu", "vld", "ung bao nhieu", "ung them")) {
    const year = [2027, 2028, 2029, 2030, 2031].find((y) => q.includes(String(y))) ?? 2028;
    const ar = numAfter(q, /tra sau|phai thu|cong no/);
    const stock = numAfter(q, /ton kho/);
    const input = { year, ar_days: ar && ar <= 120 ? ar : 30, stock_days: stock && stock <= 120 ? stock : 30, ap_days: 30 };
    const c = use<{ start: string; need_ty: number; trough_week: number; first_cash_in_week: number; steady_wc: { months: number; ty: number; model_months: number; model_ty: number }; vs_default_terms_ty: number; funding_ty: { pilot_wc: number; credit_line: number }; inventory: { cans: number; cans_with_evidence: number; value_with_evidence_ty: number; cover_days: number } }>("cash_plan", input);
    const fit = c.need_ty <= c.funding_ty.credit_line ? `nằm trong hạn mức tín dụng ${vnd(c.funding_ty.credit_line)} tỷ` : `vượt hạn mức tín dụng ${vnd(c.funding_ty.credit_line)} tỷ khoảng ${vnd(c.need_ty - c.funding_ty.credit_line, 1)} tỷ – cần dòng tiền hoạt động hoặc vốn chủ bù`;
    return {
      calls,
      text: `**Năm ${year} cần ứng thêm khoảng ${vnd(c.need_ty, 1)} tỷ tiền mặt, thấp nhất ở tuần ${c.trough_week}; ${fit}.**\n` +
        `- Tình huống: ${c.start}; tồn kho ${input.stock_days} ngày, khách trả sau ${input.ar_days} ngày, trả nhà cung cấp ${input.ap_days} ngày (giả định – cần kiểm chứng). Tiền khách bắt đầu về từ tuần ${c.first_cash_in_week}.\n` +
        `- VLĐ ổn định ${vnd(c.steady_wc.months, 2)} tháng biến phí (${vnd(c.steady_wc.ty, 1)} tỷ); mô hình dùng ${vnd(c.steady_wc.model_months, 1)} tháng (${vnd(c.steady_wc.model_ty, 1)} tỷ).` +
        (c.vs_default_terms_ty ? ` So với điều khoản 30/30/30: ${c.vs_default_terms_ty > 0 ? "giải phóng" : "giam thêm"} ${vnd(Math.abs(c.vs_default_terms_ty), 1)} tỷ.` : "") + `\n` +
        `- Kho số: ${c.inventory.cans_with_evidence}/${c.inventory.cans} thùng cúi đạt QC và đủ chứng từ, trị giá ${vnd(c.inventory.value_with_evidence_ty, 2)} tỷ theo giá vốn – dùng làm hồ sơ vay bảo đảm bằng hàng tồn kho (tỷ lệ cho vay do ngân hàng quyết).\n` +
        `- Gợi ý (giám đốc tài chính duyệt): rút ngắn ngày phải thu bằng chiết khấu thanh toán sớm; mỗi 0,25 tháng VLĐ ở năm 2030 ≈ 2,6 tỷ.\n\nNguồn: mô hình tài chính (VLĐ = 1,5 tháng biến phí), kế hoạch tiền 13 tuần, kho số.`,
    };
  }

  // 1. Độ nhạy / kịch bản "nếu"
  if (has(q, "neu ", "do nhay", "kich ban", "npv", "irr", "hoan von")) {
    const price = numAfter(q, /gia( ban)?/) ?? 338_000;
    const rawSelf = numAfter(q, /xo tho( tu lam)?/) ?? 170_000;
    const lossPct = numAfter(q, /hao hut/);
    const util = numAfter(q, /cong suat/);
    const selfPct = numAfter(q, /ty le tu lam|tu lam/);
    const input = {
      price: price > 1000 ? price : 338_000, raw_self: rawSelf > 1000 ? rawSelf : 170_000,
      loss: lossPct ? lossPct / 100 : 0.18, util_mult: util ? util / 100 : 1, self_share_mult: selfPct && selfPct <= 100 ? selfPct / 60 : 1,
    };
    const r = use<{ npv_ty: number; irr: number | null; payback_years: number | null; gross_margin_2030_per_kg: number; plan: { npv_ty: number; irr: number } }>("sensitivity", input);
    const head = r.npv_ty <= 0 ? "Dự án không còn đạt ngưỡng" : r.npv_ty < 5 ? "Dự án chỉ còn sát ngưỡng hòa vốn" : "Dự án vẫn có lãi";
    return {
      calls,
      text: `**${head}: NPV ${vnd(r.npv_ty, 1)} tỷ** (kế hoạch ${vnd(r.plan.npv_ty, 1)} tỷ).\n` +
        `- Giả định chạy: giá ${vnd(input.price)} đ/kg; xơ thô tự làm ${vnd(input.raw_self)} đ/kg; hao hụt ${pct(input.loss)}; công suất ${pct(input.util_mult, 0)} kế hoạch.\n` +
        `- IRR ${r.irr === null ? "không xác định" : pct(r.irr, 0)} (kế hoạch ${pct(r.plan.irr, 0)}); hoàn vốn ${r.payback_years === null ? "quá 5 năm" : vnd(r.payback_years, 1) + " năm"}.\n` +
        `- Số dư đảm phí 2030: ${vnd(r.gross_margin_2030_per_kg)} đ/kg (kế hoạch 84.860).\n` +
        `- Ngưỡng an toàn từng biến: giá 304.400; xơ thô 217.500; công suất 48%.\n\nNguồn: mô hình tài chính 5 năm (NPV @12%, không tính giá trị cuối kỳ).`,
    };
  }

  // 1b. Pháp lý / vốn / giả thuyết
  if (has(q, "phap ly", "cap bang", "bang sang che", "sang che", "dieu kien", "dot 2", "von goi", "goi von", "gia thuyet", "vietfiber", "co phan")) {
    const topic = has(q, "phap ly", "cap bang", "sang che") ? "phap_ly" : has(q, "gia thuyet") ? "gia_thuyet" : has(q, "vietfiber", "co phan") ? "vietfiber" : "von";
    const f = use<{ text: string; source: string }[]>("plan_facts", { topic });
    return { calls, text: f.map((x) => `- ${x.text}`).join("\n") + `\n\nNguồn: ${[...new Set(f.map((x) => x.source))].join("; ")}.` };
  }

  // 2. Trạm / giá thành xơ thô
  if (has(q, "tram", "xo tho", "gia thanh", "200.000", "200000", "h3")) {
    const s = use<{ rows: { station: string; name: string; week: number; cost_per_kg: number; over_milestone: boolean }[] }>("station_costs", {});
    const byStation = new Map<string, typeof s.rows>();
    s.rows.forEach((r) => byStation.set(r.station, [...(byStation.get(r.station) ?? []), r]));
    // so sánh cùng một tuần: tuần gần nhất mà trạm nào cũng có số liệu đầy đủ
    const week = Math.min(...[...byStation.values()].map((rows) => rows[rows.length - 1].week));
    const lastOf = (rows: typeof s.rows) => [...rows].reverse().find((r) => r.week <= week) ?? rows[rows.length - 1];
    const lines = [...byStation.entries()].map(([, rows]) => {
      const last = lastOf(rows);
      const firstOver = rows.find((r) => r.over_milestone);
      return `- ${last.name}: tuần ${last.week} là **${vnd(last.cost_per_kg)} đ/kg**${firstOver ? ` – vượt mốc 200.000 từ tuần ${firstOver.week}` : " – dưới mốc 200.000"}.`;
    });
    const worst = [...byStation.values()].map(lastOf).sort((a, b) => b.cost_per_kg - a.cost_per_kg)[0];
    const sens = use<{ npv_ty: number; plan: { npv_ty: number } }>("sensitivity", { price: 338_000, raw_self: worst.cost_per_kg, loss: 0.18, util_mult: 1, self_share_mult: 1 });
    return {
      calls,
      text: `**${worst.name} đang kéo giá thành xơ thô lên ${vnd(worst.cost_per_kg)} đ/kg.**\n${lines.join("\n")}\n` +
        `- Nếu cả hai trạm ở mức này, NPV còn ${vnd(sens.npv_ty, 1)} tỷ (kế hoạch ${vnd(sens.plan.npv_ty, 1)} tỷ); ${worst.cost_per_kg > 217_500 ? "**vượt ngưỡng an toàn 217.500 (NPV < 0)**" : worst.cost_per_kg > 200_000 ? "vẫn dưới ngưỡng an toàn 217.500 nhưng **trượt mốc giải ngân H3 (≤200.000)**" : "vẫn trong mốc giải ngân H3 (≤200.000)"}.\n` +
        `- Gợi ý (cần quản lý trạm duyệt): kiểm tra tỷ lệ lá/xơ và công tách xơ của trạm này trong tuần gần nhất.\n\nNguồn: giá thành theo trạm × tuần; mô hình tài chính; thuyết minh 3.7.`,
    };
  }

  // 3. Lô bất thường / hao hụt / kiện
  const baleCode = question.toUpperCase().match(/KB-[A-Z0-9-]+/)?.[0];
  if (baleCode || has(q, "hao hut", "bat thuong", "kien nao", "kien xo", "can bang")) {
    const b = use<{ bale: string; stages: { stage: string; loss: number; norm: number; status: string }[]; total_loss: number; grade: string; station: string | null; qc: { pass: boolean } | null; worst_stage: string | null; excess_attribution_pct_points: { material: number; machine: number }; error?: string }>("bale_report", { code: baleCode ?? anomaly });
    if (b.error) return { calls, text: b.error };
    const worst = [...b.stages].sort((x, y) => (y.loss - y.norm) - (x.loss - x.norm))[0];
    return {
      calls,
      text: `**Kiện ${b.bale} hao hụt ${pct(b.total_loss)}, ${b.total_loss > 0.18 ? "vượt" : "trong"} định mức 18%.**\n` +
        b.stages.map((s) => `- ${s.stage}: ${pct(s.loss)} (định mức ${pct(s.norm)})${s.status !== "ok" ? " ⚠" : ""}`).join("\n") +
        `\n- Chỗ mất nhiều nhất: **${worst.stage}**. Xơ thô cấp ${b.grade}${b.station ? ` từ ${b.station}` : ""}; QC ${b.qc?.pass ? "đạt" : "chưa đạt"}.\n` +
        `- Gợi ý (quản đốc duyệt): kiểm tra máy xé – loại tạp và lấy mẫu phế để phân biệt do nguyên liệu hay do máy.\n\nNguồn: cân bằng khối lượng 3 cụm công đoạn của kiện.`,
    };
  }

  // 4. Máy
  if (/(^|[^a-z])may(?! moc)/.test(q.replace(/nha may/g, "")) || has(q, "m4", "chai 2", "bao tri", "dong dien", "rung")) {
    const ms = use<{ code: string; name: string; baseline_a: number; last24h_a: number; alert_since_hour: number | null }[]>("machine_status", {});
    const bad = ms.filter((m) => m.alert_since_hour !== null);
    return {
      calls,
      text: `**${bad.length ? `${bad.map((m) => m.name).join(", ")} cần bảo trì sớm` : "Các máy đang chạy trong nền bình thường"}.**\n` +
        ms.map((m) => `- ${m.name}: 24 giờ qua ${vnd(m.last24h_a, 1)} A, nền tuần 1 là ${vnd(m.baseline_a, 1)} A${m.alert_since_hour !== null ? ` – cảnh báo từ giờ thứ ${m.alert_since_hour}` : ""}.`).join("\n") +
        `\n- Gợi ý (tổ bảo trì duyệt): dừng có kế hoạch để kiểm tra bạc đạn, kim chải trước khi hỏng; mục tiêu dừng máy ngoài kế hoạch <3%.\n\nNguồn: dòng điện theo giờ, luật |z| > 3 trong 3 giờ liên tiếp.`,
    };
  }

  // 5. Bán hàng / phễu / khách / giá chào
  if (has(q, "ban hang", "khach", "pheu", "hop dong", "chao", "doanh so", "giai ngan", "uu tien", "lam gi")) {
    const s = use<{ funnel: { samples: number; trials: number; trialPass: number; contracts: number; contractT: number; gap: { contracts: number; t: number }; openOfferT: number }; priorities: { name: string; stage: string; action: string; why: string; est_t_per_year: number; recommended_price: number }[] }>("sales_pipeline", { top: 3 });
    const f = s.funnel;
    return {
      calls,
      text: `**Còn thiếu ${f.gap.contracts} hợp đồng khung và ${vnd(f.gap.t)} t/năm để đạt điều kiện (1) giải ngân đợt 2.**\n` +
        `- Phễu: ${f.samples}/20 mẫu đã gửi → ${f.trials}/8 chạy thử (${f.trialPass} đạt) → ${f.contracts}/5 hợp đồng, ${vnd(f.contractT)} t/năm.\n` +
        s.priorities.map((p, i) => `- Ưu tiên ${i + 1}: **${p.name}** (${p.stage}, ~${p.est_t_per_year} t/năm) – ${p.action}. Giá khuyến nghị ${vnd(p.recommended_price)} đ/kg.`).join("\n") +
        `\n- Mở màn Bán hàng AI để soạn thư chào giá; giám đốc kinh doanh duyệt trước khi gửi.\n\nNguồn: phễu bán hàng (khách tiềm năng giả định, mô phỏng); thuyết minh 3.6–3.7.`,
    };
  }

  // 6. Hồ sơ lô
  const canCode = question.toUpperCase().match(/TC-[A-Z0-9-]+/)?.[0];
  // 6a. CO₂ theo lô / không đốt (T4–T5)
  if (!canCode && has(q, "co2", "phat thai", "246", "khong dot", "dot la", "so xanh")) {
    const g = use<{ self_made_kg_per_t: number; bought_kg_per_t: number; parts_self_kg_per_t: { factory: number; station: number; transport: number }; reference_kg_per_t: number; ratio: number; grid_ef: number; to_match: { ef_needed: number; kwh_per_kg_needed: number; kwh_per_kg_measured: number }; leaf_collected_t: number }>("co2_method", {});
    return {
      calls,
      text: `**Lô tự làm xơ thô: ${vnd(g.self_made_kg_per_t)} kg CO₂/t cúi, gấp ${vnd(g.ratio, 1)} lần số ${g.reference_kg_per_t} của VietFiber–CCS – chưa khớp, cần thẩm định.**\n` +
        `- Điện nhà máy ${vnd(g.parts_self_kg_per_t.factory)} · điện trạm ${vnd(g.parts_self_kg_per_t.station)} · vận chuyển ${vnd(g.parts_self_kg_per_t.transport)} kg/t (hệ số lưới ${vnd(g.grid_ef, 2)} – giả định).\n` +
        `- Muốn chạm ${g.reference_kg_per_t} với ${vnd(g.to_match.kwh_per_kg_measured, 2)} kWh/kg đo được: hệ số điện ≤ ${vnd(g.to_match.ef_needed, 3)} kg/kWh, hoặc điện tiêu thụ ≤ ${vnd(g.to_match.kwh_per_kg_needed, 2)} kWh/kg.\n` +
        `- Lô mua ngoài ${vnd(g.bought_kg_per_t)} kg/t nhưng chưa gồm phát thải ở nhà cung cấp.\n- Không đốt: ${vnd(g.leaf_collected_t)} t lá đã thu về trạm; vệ tinh chỉ là tín hiệu, ảnh tại thửa là bằng chứng chính.\n\nNguồn: phương pháp CO₂ v0 (trang Số xanh), dữ liệu lô mô phỏng.`,
    };
  }
  if (canCode || has(q, "ho so lo", "co2", "nuoc", "truy xuat", "dpp")) {
    if (has(q, "dpp") && !canCode) {
      const f = use<{ text: string; source: string }[]>("plan_facts", { topic: "dpp" });
      return { calls, text: `**${f[0].text}**\n\nNguồn: ${f[0].source}.` };
    }
    const hero = (db.prepare("SELECT value FROM meta WHERE key='hero_can'").get() as { value: string }).value;
    const p = use<{ can?: { code: string; kg: number }; origin?: { cooperative: string | null; region: string }; qc?: { pass: boolean; moisturePct: number } | null; environment?: { kgCo2PerT: number; waterM3PerT: number }; error?: string }>("lot_profile", { code: canCode ?? hero });
    if (p.error || !p.can) return { calls, text: p.error ?? "Không có dữ liệu" };
    return {
      calls,
      text: `**Thùng ${p.can.code} (${vnd(p.can.kg, 1)} kg) truy được tới ${p.origin?.cooperative ?? "nhà cung cấp mua ngoài"}, ${p.origin?.region}.**\n` +
        `- QC: ${p.qc?.pass ? "đạt" : "chưa đạt"}, độ ẩm ${vnd(p.qc?.moisturePct ?? 0, 1)}%.\n- CO₂ theo lô: ${vnd(p.environment?.kgCo2PerT ?? 0)} kg/t (gồm điện trạm; cần thẩm định độc lập). Nước chế biến: ${vnd(p.environment?.waterM3PerT ?? 0)} m³/t.\n` +
        `- Đây là gói dữ liệu lô để nhãn hàng đưa vào DPP của sản phẩm cuối; cúi không tự mang DPP.\n\nNguồn: hồ sơ lô công khai.`,
    };
  }

  // 8. Số dư đảm phí / tổng quan (mặc định)
  const k = use<{ gross_margin_per_kg: number; gross_margin_pct: number; price: number; raw_self: number; self_share: number; loss: number; power_cost_per_kg: number; volume_share_of_plan: number; alerts: { level: string; branch: string; message: string }[] }>("kpi_summary", { week_from: 1, week_to: 8 });
  const late = use<{ gross_margin_per_kg: number; raw_self: number; alerts: { message: string }[] }>("kpi_summary", { week_from: 7, week_to: 8 });
  const open = use<unknown[]>("list_alerts", { only_open: true });
  const delta = late.gross_margin_per_kg - k.gross_margin_per_kg;
  return {
    calls,
    text: `**Số dư đảm phí 8 tuần ${vnd(k.gross_margin_per_kg)} đ/kg (${pct(k.gross_margin_pct)}), khớp kế hoạch 84.860; 2 tuần gần nhất ${delta < 0 ? "giảm" : "tăng"} còn ${vnd(late.gross_margin_per_kg)} đ/kg.**\n` +
      `- Nguyên nhân chính: xơ thô tự làm tuần 7–8 là ${vnd(late.raw_self)} đ/kg (8 tuần: ${vnd(k.raw_self)}).\n` +
      `- Hao hụt ${pct(k.loss)}; điện ${vnd(k.power_cost_per_kg)} đ/kg (định mức 5.021); sản lượng ${pct(k.volume_share_of_plan, 0)} kế hoạch.\n` +
      `- ${open.length} cảnh báo chưa xử lý${k.alerts.length ? `; nhánh vượt ngưỡng: ${k.alerts.map((a) => a.branch).join(", ")}` : ""}.\n` +
      `- Có thể hỏi tiếp: "Trạm nào làm giá xơ thô tăng?", "Nếu giá bán 310.000 thì NPV ra sao?", "Tuần này nên ưu tiên khách nào?"\n\nNguồn: cây KPI tuần 1–8 và 7–8; danh sách cảnh báo.`,
  };
}

// ---------------- điểm vào ----------------
export async function askCopilot(db: DB, question: string, history: ChatTurn[] = [], actor = "điều hành (demo)"): Promise<CopilotAnswer> {
  const t0 = Date.now();
  let mode: AiMode = aiMode();
  let text = "";
  let tools: ToolCall[] = [];
  let note: string | undefined;
  if (mode === "live") {
    try {
      const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [
        ...history.slice(-8).map((h) => ({ role: h.role, content: h.content })),
        { role: "user", content: question },
      ];
      const r = await runWithTools(db, { system: COPILOT_SYSTEM, messages, effort: "medium" });
      tools = r.tools;
      if (!r.text) throw new Error(r.stopReason === "refusal" ? "Claude từ chối trả lời câu này" : "Claude không trả về nội dung");
      text = r.text;
    } catch (e) {
      note = `Chuyển sang mô phỏng: ${describeError(e)}`;
      mode = "mock";
    }
  }
  if (mode === "mock") {
    const m = mockAnswer(db, question);
    text = m.text;
    tools = [...tools, ...m.calls];
  }
  text = scrubPii(text);
  const flags = checkText(text);
  const ms = Date.now() - t0;
  const logId = logInteraction(db, { feature: "copilot", mode, actor, input: question, tools, output: text, ms });
  return { answer: text, mode, tools, flags, ms, logId, note };
}
