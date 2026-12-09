/**
 * Bán hàng AI: soạn thư chào giá / thư theo dõi cho từng khách tiềm năng.
 * Nguyên tắc: SỐ LIỆU do hệ thống điền từ dữ liệu lô (bảng thông số); AI chỉ viết lời. Giá dưới 304.400 bị chặn trừ khi giám đốc ghi lý do.
 * Bản nháp và bản duyệt đều là bản ghi append-only trong sales_offer; duyệt xong ghi sự kiện vào phễu và audit_log.
 */
import type { DB } from "../db/client";
import { publicLotProfile } from "../db/queries";
import { vnd, pct } from "../calc/format";
import { aiMode, type AiMode } from "./config";
import { runJson, describeError } from "./claude";
import { checkText, hasBlock, scrubPii, type Flag } from "./guard";
import { logInteraction } from "./log";
import { pipeline, checkPrice, recommendPrice, type ProspectView, type PriceCheck } from "./sales";

export type Lang = "vi" | "en";
export type DatasheetRow = { label: string; value: string };
export type OfferDraft = { subject: string; body: string; talking_points: string[]; next_step: string };
export type DraftRequest = { prospect: string; cans: string[]; price?: number; tPerYear?: number; lang: Lang; overrideReason?: string };
export type DraftResult =
  | { ok: true; offerId: number; code: string; purpose: "offer" | "followup"; draft: OfferDraft; datasheet: DatasheetRow[]; flags: Flag[]; price: PriceCheck | null; mode: AiMode; ms: number; note?: string; prospect: ProspectView }
  | { ok: false; status: number; error: string; price?: PriceCheck };

/** Nỗi lo và nhu cầu của từng người ra quyết định (thuyết minh 3.6). */
const PERSONA: Record<string, { fear: string; pitch: string; pitchEn: string }> = {
  "Trưởng phòng kỹ thuật": { fear: "xơ mới làm tắc máy chải, lẫn xơ, dừng máy vệ sinh", pitch: "cúi ghép đã chải sẵn nên đưa thẳng vào máy kéo sợi; lô thử 200–500 kg có kỹ sư DứaTex và chuyên gia VietFiber có mặt", pitchEn: "the sliver is already carded and drawn, so it goes straight to spinning; a 200–500 kg trial lot with DứaTex and VietFiber engineers on site" },
  "Mua hàng / phát triển đơn hàng": { fear: "nguồn cung không đều, giá biến động, thiếu chứng từ", pitch: "hợp đồng khung giữ giá 6–12 tháng, tồn kho đệm và gói dữ liệu lô theo từng lần giao", pitchEn: "a framework contract with a fixed price for 6–12 months, buffer stock and a lot data package with every delivery" },
  "Phát triển bền vững của nhãn hàng": { fear: "bị cáo buộc tẩy xanh", pitch: "hồ sơ lô truy tới HTX và vùng trồng, số CO₂ và nước theo lô với phương pháp tính công bố – dữ liệu để nhãn hàng đưa vào hộ chiếu số sản phẩm của họ", pitchEn: "lot records traced to the cooperative and growing region, per-lot CO₂ and water figures with a published method – data the brand can use in its own digital product passport" },
};

export const OFFER_SYSTEM = `Bạn soạn thư bán hàng B2B cho DứaTex Hub – nhà sản xuất cúi ghép xơ lá dứa bông hóa, bán cho nhà máy kéo sợi và xưởng dệt kim.

Bạn chỉ viết LỜI. Số liệu kỹ thuật đã nằm trong bảng thông số đính kèm do hệ thống điền.
- Chỉ dùng số có trong DỮ LIỆU. Không thêm số, ngày giao, chứng nhận hay khách hàng nào khác.
- Nếu là thư chào giá: nêu đúng một mức giá được giao và sản lượng; giá theo đ/kg cúi.
- Viết cho đúng người ra quyết định: gỡ đúng nỗi lo của họ (có trong DỮ LIỆU).
- Thư ngắn: tối đa 200 từ, đoạn ngắn, giọng kỹ thuật – lịch sự, kết bằng một đề nghị cụ thể. Ký "Phòng Kinh doanh DứaTex Hub".
- Viết bằng ngôn ngữ được yêu cầu (vi = tiếng Việt, en = English).

Bắt buộc:
- Pháp lý: "đơn sáng chế 1-2026-06654 đã công bố, đang thẩm định nội dung" (en: "patent application 1-2026-06654, published, under substantive examination"). Không bao giờ nói đã cấp bằng.
- Không nói xơ/cúi có DPP. Nói: gói dữ liệu lô để nhãn hàng đưa vào hộ chiếu số sản phẩm (DPP) của họ.
- Không tuyên bố kháng khuẩn (đang kiểm nghiệm).
- Số CO₂ theo lô cần thẩm định độc lập: nếu nhắc phải nói rõ.
- Không nêu tên cá nhân, số điện thoại.`;

const OFFER_SCHEMA = {
  type: "object",
  properties: {
    subject: { type: "string", description: "Tiêu đề thư, ≤ 90 ký tự" },
    body: { type: "string", description: "Nội dung thư, ≤ 200 từ" },
    talking_points: { type: "array", items: { type: "string" }, description: "3–4 ý để nói khi gọi điện" },
    next_step: { type: "string", description: "Một việc cụ thể tiếp theo cho người bán" },
  },
  required: ["subject", "body", "talking_points", "next_step"],
  additionalProperties: false,
};

/** Bảng thông số do hệ thống điền từ dữ liệu – không qua AI. */
export function buildDatasheet(db: DB, cans: string[], lang: Lang): DatasheetRow[] {
  const profiles = cans.map((c) => publicLotProfile(db, c)).filter((p): p is NonNullable<typeof p> => !!p);
  const en = lang === "en";
  const rows: DatasheetRow[] = [
    { label: en ? "Product" : "Sản phẩm", value: en ? "Pineapple-leaf fibre sliver (cotonised), for blending on cotton spinning lines" : "Cúi ghép xơ lá dứa bông hóa, dùng pha trên dây chuyền kéo sợi bông" },
    { label: en ? "Technology" : "Công nghệ", value: en ? "Mechanical, chemical-free; patent application 1-2026-06654 (published, under substantive examination)" : "Cơ học, không hóa chất; đơn sáng chế 1-2026-06654 (đã công bố, đang thẩm định nội dung)" },
  ];
  if (!profiles.length) return rows;
  const kg = profiles.reduce((s, p) => s + p.can.kg, 0);
  const coops = [...new Set(profiles.map((p) => p.origin.cooperative ? `${p.origin.cooperative} – ${p.origin.region}` : (en ? "purchased raw fibre" : "xơ thô mua ngoài")))];
  const qc = profiles.filter((p) => p.qc);
  const avg = (f: (p: (typeof profiles)[number]) => number) => profiles.reduce((s, p) => s + f(p), 0) / profiles.length;
  rows.push(
    { label: en ? "Sample lots" : "Lô gửi kèm", value: `${profiles.map((p) => p.can.code).join(", ")} (${vnd(kg, 1)} kg)` },
    { label: en ? "Origin" : "Nguồn gốc", value: coops.join("; ") },
    { label: en ? "QC" : "Kiểm tra chất lượng", value: `${qc.filter((p) => p.qc!.pass).length}/${qc.length} ${en ? "passed" : "đạt"}; ${en ? "moisture" : "độ ẩm"} ${vnd(avg((p) => p.qc?.moisturePct ?? 0), 1)}%; ${en ? "trash" : "tạp chất"} ${vnd(avg((p) => p.qc?.trashPct ?? 0), 1)}%` },
    { label: en ? "Process loss" : "Hao hụt chế biến", value: `${pct(avg((p) => p.process.totalLoss))} (${en ? "norm" : "định mức"} 18%)` },
    { label: en ? "Process water" : "Nước chế biến", value: `${vnd(avg((p) => p.environment.waterM3PerT))} m³/t` },
    { label: en ? "CO₂ per lot" : "CO₂ theo lô", value: `${vnd(avg((p) => p.environment.kgCo2PerT))} kg/t – ${en ? "measured from lot kWh incl. station power; independent verification pending" : "đo từ kWh của lô, gồm điện trạm; chờ thẩm định độc lập"}` },
    { label: en ? "Data package" : "Gói dữ liệu", value: en ? "Per-lot data package (QR) for the brand's digital product passport; the fibre itself carries no DPP" : "Gói dữ liệu lô qua QR để nhãn hàng đưa vào hộ chiếu số sản phẩm; bản thân xơ không mang DPP" },
  );
  return rows;
}

function mockDraft(p: ProspectView, purpose: "offer" | "followup", price: number, t: number, lang: Lang, cans: string[]): OfferDraft {
  const persona = PERSONA[p.decision_maker] ?? PERSONA["Mua hàng / phát triển đơn hàng"];
  const en = lang === "en";
  if (purpose === "offer") {
    return en ? {
      subject: `Framework offer – pineapple-leaf sliver, ${t} t/year at ${vnd(price)} VND/kg`,
      body: `Dear ${p.decision_maker} team,\n\nThank you for running our sliver${p.events.some((e) => e.kind === "trial_pass") ? " through your trial" : ""}. We propose a framework contract for ${t} t/year at ${vnd(price)} VND/kg, price fixed for 12 months.\n\nWhat this means for you: ${persona.pitchEn}.\n\nThe attached datasheet covers lots ${cans.join(", ") || "on request"}. The technology is protected by patent application 1-2026-06654 (published, under substantive examination).\n\nCould we agree the delivery schedule in a 30-minute call this week?\n\nDứaTex Hub Sales`,
      talking_points: [`Price ${vnd(price)} VND/kg fixed 12 months for ${t} t/year`, persona.pitchEn, "Per-lot data package with every delivery", "Engineer support for the first deliveries"],
      next_step: "Call to agree delivery schedule and send the framework contract draft",
    } : {
      subject: `Chào giá hợp đồng khung cúi ghép xơ dứa – ${t} t/năm, ${vnd(price)} đ/kg`,
      body: `Kính gửi ${p.decision_maker},\n\nCảm ơn Quý công ty đã ${p.events.some((e) => e.kind === "trial_pass") ? "chạy thử" : "thử"} cúi ghép xơ dứa của DứaTex. Chúng tôi xin chào giá hợp đồng khung ${t} t/năm với giá ${vnd(price)} đ/kg, giữ giá 12 tháng.\n\nĐiều Quý công ty nhận được: ${persona.pitch}.\n\nBảng thông số đính kèm ghi số liệu của các lô ${cans.join(", ") || "theo yêu cầu"}. Công nghệ theo đơn sáng chế 1-2026-06654 (đã công bố, đang thẩm định nội dung).\n\nChúng tôi đề nghị một cuộc gọi 30 phút trong tuần này để chốt lịch giao hàng.\n\nPhòng Kinh doanh DứaTex Hub`,
      talking_points: [`Giá ${vnd(price)} đ/kg giữ 12 tháng cho ${t} t/năm`, persona.pitch, "Gói dữ liệu lô theo từng lần giao", "Kỹ sư hỗ trợ các lần giao đầu"],
      next_step: "Gọi chốt lịch giao và gửi dự thảo hợp đồng khung",
    };
  }
  const act = p.action.title.toLowerCase();
  return en ? {
    subject: `Follow-up on pineapple-leaf sliver – next step`,
    body: `Dear ${p.decision_maker} team,\n\nWe are following up on the sliver sample sent on ${p.lastTs.slice(0, 10)}. ${p.lastNote ? `We noted: "${p.lastNote}". ` : ""}Our proposal: ${p.action.title}.\n\n${persona.pitchEn}.\n\nWould a short call this week suit you?\n\nDứaTex Hub Sales`,
    talking_points: [p.action.why, persona.pitchEn, "Trial support at no cost to production"],
    next_step: p.action.title,
  } : {
    subject: `DứaTex – về mẫu cúi ghép xơ dứa: đề nghị bước tiếp theo`,
    body: `Kính gửi ${p.decision_maker},\n\nDứaTex xin hỏi thăm kết quả với mẫu cúi ghép gửi ngày ${p.lastTs.slice(0, 10)}. ${p.lastNote ? `Chúng tôi ghi nhận: "${p.lastNote}". ` : ""}Đề nghị của chúng tôi: ${act}.\n\nĐiều này giúp Quý công ty yên tâm vì ${persona.pitch}.\n\nQuý công ty có thể dành 15 phút trao đổi trong tuần này không?\n\nPhòng Kinh doanh DứaTex Hub`,
    talking_points: [p.action.why, persona.pitch, "Chạy thử không ảnh hưởng sản xuất của khách"],
    next_step: p.action.title,
  };
}

export async function draftOffer(db: DB, req: DraftRequest, actor = "kinh doanh (demo)"): Promise<DraftResult> {
  const t0 = Date.now();
  const p = pipeline(db).find((x) => x.code === req.prospect);
  if (!p) return { ok: false, status: 404, error: "Không có khách tiềm năng này" };
  const purpose: "offer" | "followup" = p.action.channel === "offer" || p.stage === "offer" || p.stage === "small_order" || p.stage === "trial_pass" ? "offer" : "followup";
  const t = req.tPerYear ?? p.est_t_per_year;
  const price = Math.round(req.price ?? recommendPrice(t));
  const priceCheck = purpose === "offer" ? checkPrice(price, t) : null;
  const override = req.overrideReason?.trim();
  if (priceCheck?.level === "block" && (!override || override.length < 10))
    return { ok: false, status: 422, error: priceCheck.message, price: priceCheck };
  const cans = req.cans.filter((c) => /^TC-[A-Z0-9-]{3,24}$/.test(c)).slice(0, 6);
  const datasheet = buildDatasheet(db, cans, req.lang);

  let mode: AiMode = aiMode();
  let note: string | undefined;
  let draft: OfferDraft | null = null;
  if (mode === "live") {
    try {
      const persona = PERSONA[p.decision_maker];
      const context = {
        purpose: purpose === "offer" ? "thư chào giá hợp đồng khung" : "thư theo dõi / đề nghị bước tiếp theo",
        lang: req.lang,
        prospect: { segment: p.segment, region: p.region, decision_maker: p.decision_maker, fear: persona?.fear, what_we_offer: persona?.pitch, stage: p.stageLabel, days_since_last_contact: p.daysSince, last_note: p.lastNote, est_t_per_year: p.est_t_per_year },
        recommended_action: p.action,
        offer: purpose === "offer" ? { price_vnd_per_kg: price, t_per_year: t, price_valid_months: 12 } : null,
        datasheet,
      };
      const r = await runJson<OfferDraft>({ system: OFFER_SYSTEM, prompt: `DỮ LIỆU:\n${JSON.stringify(context, null, 1)}\n\nHãy soạn thư.`, schema: OFFER_SCHEMA, effort: "medium" });
      if (!r.data) throw new Error(r.stopReason === "refusal" ? "Claude từ chối soạn thư này" : "Không đọc được kết quả JSON");
      draft = r.data;
    } catch (e) {
      note = `Chuyển sang mẫu soạn sẵn: ${describeError(e)}`;
      mode = "mock";
    }
  }
  if (!draft) draft = mockDraft(p, purpose, price, t, req.lang, cans);
  draft = { ...draft, subject: scrubPii(draft.subject).slice(0, 160), body: scrubPii(draft.body), talking_points: draft.talking_points.slice(0, 5).map(scrubPii), next_step: scrubPii(draft.next_step) };
  const flags = checkText([draft.subject, draft.body, ...draft.talking_points].join("\n"));

  const n = (db.prepare("SELECT COUNT(DISTINCT code) n FROM sales_offer WHERE prospect_id=?").get(p.id) as { n: number }).n + 1;
  const code = `CH-${p.code}-${n}`;
  const offerId = Number(db.prepare(`INSERT INTO sales_offer (code,prospect_id,ts,price_per_kg,t_per_year,lang,cans,subject,body,datasheet,flags,status,ai_mode,override_reason)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(code, p.id, new Date().toISOString(), purpose === "offer" ? price : 0, t, req.lang, JSON.stringify(cans),
    draft.subject, draft.body, JSON.stringify(datasheet), JSON.stringify(flags), "draft", mode, priceCheck?.level === "block" ? override ?? null : null).lastInsertRowid);
  const ms = Date.now() - t0;
  logInteraction(db, { feature: "offer_draft", mode, actor, input: `${p.code} · ${purpose} · ${price} đ/kg · ${t} t · ${req.lang}`, tools: [], output: `${draft.subject}\n${draft.body}`, ms });
  return { ok: true, offerId, code, purpose, draft, datasheet, flags, price: priceCheck, mode, ms, note, prospect: p };
}

type OfferRow = { id: number; code: string; prospect_id: number; price_per_kg: number; t_per_year: number; lang: string; cans: string; subject: string; body: string; datasheet: string; status: string; ai_mode: string; override_reason: string | null };

/** Người duyệt chỉnh sửa (nếu cần) rồi duyệt: thêm bản ghi mới, không sửa bản nháp. */
export function approveOffer(db: DB, req: { offerId: number; approver: string; subject?: string; body?: string }):
  { ok: true; id: number; code: string } | { ok: false; status: number; error: string; flags?: Flag[] } {
  const d = db.prepare("SELECT * FROM sales_offer WHERE id=?").get(req.offerId) as OfferRow | undefined;
  if (!d) return { ok: false, status: 404, error: "Không có bản nháp" };
  if (d.status !== "draft") return { ok: false, status: 409, error: "Bản này đã được duyệt" };
  if (db.prepare("SELECT 1 FROM sales_offer WHERE supersedes=?").get(d.id)) return { ok: false, status: 409, error: "Bản nháp đã có bản mới hơn" };
  const subject = (req.subject ?? d.subject).trim().slice(0, 160);
  const body = (req.body ?? d.body).trim().slice(0, 6000);
  if (!subject || !body) return { ok: false, status: 400, error: "Tiêu đề và nội dung không được trống" };
  const flags = checkText(`${subject}\n${body}`);
  if (hasBlock(flags)) return { ok: false, status: 422, error: "Nội dung vi phạm rào chắn – sửa trước khi duyệt", flags };
  if (d.price_per_kg > 0 && d.price_per_kg < 304_400 && !d.override_reason) return { ok: false, status: 422, error: "Giá dưới ngưỡng an toàn chưa có lý do duyệt" };
  const approver = req.approver.trim().slice(0, 80) || "Giám đốc kinh doanh (demo)";
  const ts = new Date().toISOString();
  db.exec("BEGIN");
  try {
    const id = Number(db.prepare(`INSERT INTO sales_offer (code,prospect_id,ts,price_per_kg,t_per_year,lang,cans,subject,body,datasheet,flags,status,ai_mode,approved_by,override_reason,supersedes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(d.code, d.prospect_id, ts, d.price_per_kg, d.t_per_year, d.lang, d.cans, subject, body, d.datasheet, JSON.stringify(flags), "approved", d.ai_mode, approver, d.override_reason, d.id).lastInsertRowid);
    const edited = subject !== d.subject || body !== d.body;
    if (d.price_per_kg > 0)
      db.prepare("INSERT INTO prospect_event (prospect_id,ts,kind,price_per_kg,t_per_year,note,actor) VALUES (?,?,?,?,?,?,?)").run(d.prospect_id, ts, "offer_sent", d.price_per_kg, d.t_per_year, `Chào giá ${d.code}`, approver);
    else
      db.prepare("INSERT INTO prospect_event (prospect_id,ts,kind,note,actor) VALUES (?,?,?,?,?)").run(d.prospect_id, ts, "note", `Đã gửi thư theo dõi ${d.code}`, approver);
    db.prepare("INSERT INTO audit_log (ts,actor,action,entity,entity_code,payload) VALUES (?,?,?,?,?,?)").run(ts, approver, "offer.approve", "sales_offer", d.code,
      JSON.stringify({ draft_id: d.id, approved_id: id, ai_mode: d.ai_mode, edited_by_human: edited, price: d.price_per_kg, override_reason: d.override_reason }));
    db.exec("COMMIT");
    return { ok: true, id, code: d.code };
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export function offerHistory(db: DB, limit = 10) {
  return db.prepare(`SELECT o.id,o.code,o.ts,o.price_per_kg,o.t_per_year,o.status,o.ai_mode,o.approved_by,o.subject,p.name prospect
    FROM sales_offer o JOIN prospect p ON p.id=o.prospect_id ORDER BY o.id DESC LIMIT ?`).all(limit) as
    { id: number; code: string; ts: string; price_per_kg: number; t_per_year: number; status: string; ai_mode: string; approved_by: string | null; subject: string; prospect: string }[];
}

/** Người bán ghi nhận đã ký hợp đồng khung (hành động của con người, không phải AI). */
export function recordContract(db: DB, req: { prospect: string; price: number; tPerYear: number; approver: string; note?: string }):
  { ok: true } | { ok: false; status: number; error: string } {
  const p = db.prepare("SELECT id FROM prospect WHERE code=?").get(req.prospect) as { id: number } | undefined;
  if (!p) return { ok: false, status: 404, error: "Không có khách tiềm năng này" };
  if (!Number.isFinite(req.price) || req.price < 304_400) return { ok: false, status: 422, error: "Giá hợp đồng dưới ngưỡng an toàn 304.400 đ/kg" };
  if (!Number.isFinite(req.tPerYear) || req.tPerYear <= 0 || req.tPerYear > 600) return { ok: false, status: 400, error: "Sản lượng không hợp lệ" };
  if (db.prepare("SELECT 1 FROM prospect_event WHERE prospect_id=? AND kind='contract_signed'").get(p.id)) return { ok: false, status: 409, error: "Khách này đã có hợp đồng khung" };
  const ts = new Date().toISOString();
  const actor = req.approver.trim().slice(0, 80) || "Giám đốc kinh doanh (demo)";
  db.prepare("INSERT INTO prospect_event (prospect_id,ts,kind,price_per_kg,t_per_year,note,actor) VALUES (?,?,?,?,?,?,?)")
    .run(p.id, ts, "contract_signed", Math.round(req.price), req.tPerYear, req.note?.slice(0, 200) ?? "Hợp đồng khung (ghi nhận trong demo)", actor);
  db.prepare("INSERT INTO audit_log (ts,actor,action,entity,entity_code,payload) VALUES (?,?,?,?,?,?)")
    .run(ts, actor, "contract.record", "prospect", req.prospect, JSON.stringify({ price: req.price, t_per_year: req.tPerYear }));
  return { ok: true };
}
