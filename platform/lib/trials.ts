/**
 * T1 – Phòng chạy thử số. Dữ liệu chạy thử là MÔ PHỎNG (khách giả định). Mục tiêu H2: ≥ 6/8 lần chạy thử đạt (thuyết minh 3.6).
 * Gợi ý cấu hình cho khách mới là luật trên lịch sử chạy thử đạt (không phải mô hình học máy).
 */
import type { DB } from "./db/client";
import { FUNNEL_GOAL, pipeline } from "./ai/sales";

export const H2 = { trials: FUNNEL_GOAL.trials, minPass: 6 } as const;
export const QC_RULE = { moistureMax: 11, trashMax: 2 } as const; // ngưỡng QC đang dùng ở nhà máy (alert.rule)

export type TrialBale = { code: string; rawLot: string; source: string; grade: string; coop: string | null; region: string | null; moisture: number | null; trash: number | null; qcPass: boolean | null };
export type TrialView = {
  id: number; code: string; ts: string; prospect: string; prospectName: string; segment: string; region: string; blend: number; ne: number; partner: string; kg: number;
  recipe: string; result: "pass" | "fail"; reason: string | null; actor: string; bales: TrialBale[];
};

export function baleTrace(db: DB, code: string): TrialBale | null {
  const r = db.prepare(`SELECT b.code, r.code rawLot, r.source, g.grade, co.name coop, co.region || ', ' || co.province region, q.moisture_pct moisture, q.trash_pct trash, q.pass
    FROM bale b JOIN lot_link l ON l.child_code=b.code AND l.parent_type='raw_lot' JOIN raw_lot r ON r.code=l.parent_code
    JOIN grade_result g ON g.id=(SELECT id FROM grade_result WHERE raw_lot_id=r.id ORDER BY id DESC LIMIT 1)
    LEFT JOIN station s ON s.id=r.station_id LEFT JOIN cooperative co ON co.id=s.coop_id
    LEFT JOIN qc_result q ON q.id=(SELECT id FROM qc_result WHERE bale_id=b.id ORDER BY id DESC LIMIT 1) WHERE b.code=?`).get(code) as Record<string, unknown> | undefined;
  if (!r) return null;
  return { code: String(r.code), rawLot: String(r.rawLot), source: String(r.source), grade: String(r.grade), coop: (r.coop as string) ?? null, region: (r.region as string) ?? null,
    moisture: (r.moisture as number) ?? null, trash: (r.trash as number) ?? null, qcPass: r.pass == null ? null : r.pass === 1 };
}

export function trials(db: DB): TrialView[] {
  const rows = db.prepare(`SELECT t.*, p.code pcode, p.name pname, p.segment, p.region FROM trial t JOIN prospect p ON p.id=t.prospect_id
    WHERE t.id NOT IN (SELECT supersedes FROM trial WHERE supersedes IS NOT NULL) ORDER BY t.ts, t.id`).all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id), code: String(r.code), ts: String(r.ts), prospect: String(r.pcode), prospectName: String(r.pname), segment: String(r.segment), region: String(r.region),
    blend: Number(r.blend_pct), ne: Number(r.ne), partner: String(r.partner_fibre), kg: Number(r.kg), recipe: String(r.recipe), result: r.result as "pass" | "fail",
    reason: (r.reason as string) ?? null, actor: String(r.actor),
    bales: (JSON.parse(String(r.bales)) as string[]).map((c) => baleTrace(db, c)).filter((b): b is TrialBale => !!b),
  }));
}

export function h2Status(db: DB) {
  const ts = trials(db);
  const pass = ts.filter((t) => t.result === "pass").length;
  const done = ts.length;
  const remaining = Math.max(0, H2.trials - done);
  // ≥ 6/8 = tỷ lệ đạt ≥ 75% trên ít nhất 8 lần chạy thử
  const rate = done ? pass / done : 0;
  return { done, pass, fail: done - pass, rate, goal: H2.trials, minPass: H2.minPass, met: done >= H2.trials && rate >= H2.minPass / H2.trials, stillPossible: pass + remaining >= H2.minPass };
}

/** Nguyên nhân hỏng → việc phải làm trước khi gửi mẫu (luật). */
const FAILURE_RULES: { test: RegExp; label: string; check: string; owner: string; link: string }[] = [
  { test: /ẩm/i, label: "Độ ẩm lô thử cao", check: `Đo lại độ ẩm ngay trước khi đóng gói gửi mẫu; chỉ gửi kiện ẩm ≤ ${QC_RULE.moistureMax}% (QC nhà máy), bọc chống ẩm khi vận chuyển.`, owner: "QC", link: "/nha-may" },
  { test: /ngắn|đứt/i, label: "Xơ ngắn, đứt sợi", check: "Đo độ dài xơ của kiện mẫu; xem lại công thức chải (CT-CG) trước khi gửi lại.", owner: "Kỹ sư công nghệ", link: "/cong-thuc" },
];

/** Gợi ý cấu hình chạy thử cho khách mới: lấy cấu hình đã đạt ở cùng phân khúc, nếu chưa có thì cấu hình đạt phổ biến nhất. */
export function suggestTrial(db: DB, segment: string) {
  const ts = trials(db);
  const passed = ts.filter((t) => t.result === "pass");
  const same = passed.filter((t) => t.segment === segment);
  const basis = same.length ? same : passed;
  const key = (t: TrialView) => `${t.blend}|${t.ne}|${t.partner}`;
  const counts = new Map<string, TrialView[]>();
  for (const t of basis) counts.set(key(t), [...(counts.get(key(t)) ?? []), t]);
  const best = [...counts.values()].sort((a, b) => b.length - a.length)[0];
  const failures = ts.filter((t) => t.result === "fail");
  const checks = FAILURE_RULES.filter((r) => failures.some((f) => r.test.test(f.reason ?? ""))).map((r) => ({
    label: r.label, check: r.check, owner: r.owner, link: r.link, from: failures.filter((f) => r.test.test(f.reason ?? "")).map((f) => f.code),
  }));
  // kiện mẫu đề xuất: tồn kho đạt QC, ẩm thấp nhất (dữ liệu thật của kho số)
  const bales = db.prepare(`SELECT b.code, q.moisture_pct moisture, q.trash_pct trash, SUM(c.kg) kg FROM sliver_can c JOIN bale b ON b.id=c.bale_id
    JOIN qc_result q ON q.id=(SELECT id FROM qc_result WHERE bale_id=b.id ORDER BY id DESC LIMIT 1)
    WHERE q.pass=1 AND c.code NOT IN (SELECT parent_code FROM lot_link WHERE child_type='sales_order')
    GROUP BY b.code ORDER BY q.moisture_pct, b.code LIMIT 3`).all() as { code: string; moisture: number; trash: number; kg: number }[];
  return {
    segment, basis: same.length ? "cùng phân khúc" : "mọi phân khúc", n: best?.length ?? 0,
    config: best ? { blend: best[0].blend, ne: best[0].ne, partner: best[0].partner, refs: best.map((t) => t.code) } : null,
    checks, bales: bales.map((b) => ({ code: b.code, moisture: b.moisture, trash: b.trash, kg: b.kg })), // node:sqlite trả object null-prototype
  };
}

/** Khách đủ điều kiện ghi chạy thử: đã phản hồi tích cực, chưa có kết quả chạy thử. */
export function trialCandidates(db: DB) {
  return pipeline(db).filter((p) => p.stage === "positive").map((p) => ({ code: p.code, name: p.name, segment: p.segment, est: p.est_t_per_year }));
}

type Result<T> = ({ ok: true } & T) | { ok: false; status: number; error: string };

export function recordTrial(db: DB, a: { prospect: string; blend: number; ne: number; partner: string; kg: number; bale: string; result: "pass" | "fail"; reason?: string; actor: string }): Result<{ code: string }> {
  const cand = trialCandidates(db).find((c) => c.code === a.prospect);
  if (!cand) return { ok: false, status: 409, error: "Khách này chưa ở bước 'phản hồi tích cực' hoặc đã có kết quả chạy thử" };
  if (!(a.blend >= 5 && a.blend <= 50)) return { ok: false, status: 422, error: "Tỷ lệ pha xơ dứa phải trong 5–50%" };
  if (!(a.ne >= 6 && a.ne <= 60)) return { ok: false, status: 422, error: "Chi số sợi (Ne) phải trong 6–60" };
  if (!(a.kg >= 50 && a.kg <= 1000)) return { ok: false, status: 422, error: "Khối lượng mẫu phải trong 50–1.000 kg" };
  if (!["bông", "modal", "polyester tái chế"].includes(a.partner)) return { ok: false, status: 422, error: "Xơ pha không hợp lệ" };
  const b = baleTrace(db, a.bale);
  if (!b) return { ok: false, status: 404, error: `Không có kiện ${a.bale}` };
  if (!b.qcPass) return { ok: false, status: 422, error: `Kiện ${a.bale} chưa đạt QC – không dùng làm mẫu` };
  const reason = (a.reason ?? "").trim();
  if (a.result === "fail" && reason.length < 5) return { ok: false, status: 422, error: "Chạy thử không đạt phải ghi nguyên nhân" };
  const pid = (db.prepare("SELECT id FROM prospect WHERE code=?").get(a.prospect) as { id: number }).id;
  const ts = new Date().toISOString();
  const code = `TR-${a.prospect}`;
  const recipe = (db.prepare(`SELECT code || ' v' || version r FROM recipe WHERE code='CT-CG-AB' AND status='approved' ORDER BY version DESC LIMIT 1`).get() as { r: string }).r;
  db.exec("BEGIN");
  try {
    db.prepare(`INSERT INTO trial (code,prospect_id,ts,blend_pct,ne,partner_fibre,kg,bales,recipe,result,reason,actor) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(code, pid, ts, a.blend, a.ne, a.partner, a.kg, JSON.stringify([a.bale]), recipe, a.result, reason || "Đạt chỉ tiêu sợi của khách", a.actor);
    db.prepare("INSERT INTO prospect_event (prospect_id,ts,kind,kg,note,actor) VALUES (?,?,?,?,?,?)")
      .run(pid, ts, a.result === "pass" ? "trial_pass" : "trial_fail", a.kg, `Ne ${a.ne} pha ${a.blend}% với ${a.partner}${reason ? `; ${reason}` : ""}`, a.actor);
    db.prepare("INSERT INTO audit_log (ts,actor,action,entity,entity_code,payload) VALUES (?,?,?,?,?,?)")
      .run(ts, a.actor, "trial_record", "trial", code, JSON.stringify({ ...a, recipe }));
    db.exec("COMMIT");
  } catch (e) { db.exec("ROLLBACK"); throw e; }
  return { ok: true, code };
}

/** Báo cáo một lần chạy thử: truy xuất lô mẫu, đối chiếu QC nhà máy, việc tiếp theo theo luật. */
export function trialReport(db: DB, code: string) {
  const t = trials(db).find((x) => x.code === code);
  if (!t) return null;
  const b = t.bales[0] ?? null;
  const measured = t.reason?.match(/ẩm[^0-9]*(\d+(?:[.,]\d+)?)\s*%/i)?.[1];
  const moistureGap = measured && b?.moisture != null ? { customer: Number(measured.replace(",", ".")), factory: b.moisture } : null;
  const rules = t.result === "fail" ? FAILURE_RULES.filter((r) => r.test.test(t.reason ?? "")).map(({ label, check, owner, link }) => ({ label, check, owner, link })) : [];
  const next = t.result === "pass"
    ? [{ label: "Chào giá đơn nhỏ / hợp đồng khung", check: "Soạn thư chào giá theo người ra quyết định, bảng thông số điền từ thùng đạt QC; giám đốc kinh doanh duyệt.", owner: "Kinh doanh", link: "/ban-hang" }]
    : rules;
  return { trial: t, bale: b, moistureGap, next, qcRule: QC_RULE };
}
