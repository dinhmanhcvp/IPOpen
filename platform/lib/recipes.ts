/**
 * M2 – Công thức máy. Giai đoạn hiện tại: thư viện công thức có phiên bản + luật v0 chỉ ra công thức nào cần xem lại
 * (từ dữ liệu thật: lệch định mức theo kiện, QC tạp, chạy thử hỏng). Học máy (gradient boosting + tối ưu Bayes)
 * chỉ bật khi có đủ cặp "thông số – kết quả" đã ghi; hiện chưa có nên KHÔNG gợi ý trị số tối ưu.
 * AI/luật gợi ý – kỹ sư đề xuất – chuyên gia duyệt; mọi bước ghi audit_log; bảng recipe chỉ thêm, không sửa.
 */
import type { DB } from "./db/client";
import { STAGE_LABEL, STAGE_NORM, type StageId } from "./calc/constants";
import { EXPERT, type Param } from "./db/recipeSeed";

export const REVIEWERS = [EXPERT] as const;
export const AUTHORS = ["Kỹ sư công nghệ DứaTex", "Quản đốc ca (mô phỏng)"] as const;

export type RecipeRow = {
  id: number; code: string; version: number; stage: StageId; grade_group: string; fibre: string; params: Param[]; rationale: string;
  evidence: { ref: string; text: string }[]; status: "proposed" | "approved" | "rejected"; author: string; reviewer: string | null; review_note: string | null; ts: string; supersedes: number | null;
};

const parse = (r: Record<string, unknown>): RecipeRow => ({ ...(r as unknown as RecipeRow), params: JSON.parse(String(r.params)), evidence: JSON.parse(String(r.evidence)) });

/** Phiên bản đang ban hành của mỗi công thức (bản duyệt có version lớn nhất). */
export function currentRecipes(db: DB): RecipeRow[] {
  return (db.prepare(`SELECT r.* FROM recipe r WHERE r.status='approved'
    AND r.version = (SELECT MAX(version) FROM recipe x WHERE x.code=r.code AND x.status='approved') ORDER BY r.stage='lam_mem_cat' DESC, r.stage='xe_loai_tap' DESC, r.code`).all() as Record<string, unknown>[]).map(parse);
}

/** Đề xuất đang chờ duyệt: chưa có dòng nào trỏ supersedes về nó. */
export function pendingProposals(db: DB): RecipeRow[] {
  return (db.prepare(`SELECT * FROM recipe WHERE status='proposed' AND id NOT IN (SELECT supersedes FROM recipe WHERE supersedes IS NOT NULL) ORDER BY id DESC`).all() as Record<string, unknown>[]).map(parse);
}

export function recipeHistory(db: DB, limit = 30): RecipeRow[] {
  return (db.prepare(`SELECT * FROM recipe WHERE status <> 'proposed' OR id NOT IN (SELECT supersedes FROM recipe WHERE supersedes IS NOT NULL) ORDER BY id DESC LIMIT ?`).all(limit) as Record<string, unknown>[]).map(parse);
}

export type Suggestion = {
  id: string; code: string; stage: StageId; group: string; title: string; why: string; evidence: { ref: string; text: string }[];
  direction: string; startPoint: { key: string; delta: number } | null; pending: boolean; resolvedBy?: string;
};

const groupOf = (grade: string) => (grade === "C" ? "C" : "A/B");
const codeFor = (stage: StageId, group: string) => `CT-${stage === "lam_mem_cat" ? "LMC" : stage === "xe_loai_tap" ? "XE" : "CG"}-${group === "C" ? "C" : "AB"}`;
const pct = (x: number) => (x * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + "%";

/** Luật v0: công thức nào cần xem lại, kèm bằng chứng tra được. Không đưa trị số tối ưu – chỉ điểm khởi đầu để chạy thử. */
export function reviewSuggestions(db: DB): Suggestion[] {
  const out: Suggestion[] = [];
  const pendingCodes = new Set(pendingProposals(db).map((p) => p.code));

  // R1 – kiện lệch định mức ≥ 2 điểm % ở một công đoạn (cùng ngưỡng với cảnh báo đỏ của cân bằng khối lượng)
  const steps = db.prepare(`SELECT b.code bale, ps.stage, ps.in_kg, ps.out_kg, g.grade, r.source FROM process_step ps
    JOIN bale b ON b.id=ps.bale_id JOIN lot_link l ON l.child_code=b.code AND l.parent_type='raw_lot' JOIN raw_lot r ON r.code=l.parent_code
    JOIN grade_result g ON g.id=(SELECT id FROM grade_result WHERE raw_lot_id=r.id ORDER BY id DESC LIMIT 1)
    WHERE ps.id NOT IN (SELECT supersedes FROM process_step WHERE supersedes IS NOT NULL)`).all() as { bale: string; stage: StageId; in_kg: number; out_kg: number; grade: string; source: string }[];
  const red = steps.map((s) => ({ ...s, loss: (s.in_kg - s.out_kg) / s.out_kg })).filter((s) => s.loss - STAGE_NORM[s.stage] >= 0.02);
  const byKey = new Map<string, typeof red>();
  for (const s of red) { const k = `${s.stage}|${groupOf(s.grade)}`; byKey.set(k, [...(byKey.get(k) ?? []), s]); }
  for (const [k, list] of byKey) {
    const [stage, group] = k.split("|") as [StageId, string];
    const code = codeFor(stage, group);
    const sameGroup = steps.filter((s) => s.stage === stage && groupOf(s.grade) === group);
    const avg = sameGroup.reduce((a, s) => a + (s.in_kg - s.out_kg) / s.out_kg, 0) / sameGroup.length;
    out.push({
      id: `R1-${code}`, code, stage, group, pending: pendingCodes.has(code),
      title: `${STAGE_LABEL[stage]} · cấp ${group}: ${list.length} kiện lệch đỏ`,
      why: `${list.map((s) => `${s.bale} mất ${pct(s.loss)}`).join(", ")} so định mức ${pct(STAGE_NORM[stage])}. Trung bình cả nhóm ${pct(avg)} (${sameGroup.length} kiện) vẫn trong định mức – lệch đơn lẻ, cần xác định do máy hay do công thức trước khi đổi.`,
      evidence: list.map((s) => ({ ref: s.bale, text: `${STAGE_LABEL[s.stage]} ${pct(s.loss)}, xơ thô cấp ${s.grade}` })),
      direction: list.length >= 3 ? "Lệch lặp lại: đề xuất thử công thức trên một kiện đối chứng." : "Lệch đơn lẻ: ưu tiên kiểm tra máy và lấy mẫu phế; chỉ đổi công thức nếu lặp lại ở ≥ 3 kiện.",
      startPoint: list.length >= 3 && stage === "xe_loai_tap" ? { key: "feed_kgh", delta: -5 } : null,
    });
  }

  // R2 – QC tạp > 2% lặp lại ≥ 3 kiện → xem lại khe lưới loại tạp
  const qc = db.prepare(`SELECT ref_code, message FROM alert WHERE kind='qc' AND message LIKE '%tạp%' ORDER BY ts`).all() as { ref_code: string; message: string }[];
  if (qc.length >= 3) {
    const code = "CT-XE-AB";
    out.push({
      id: `R2-${code}`, code, stage: "xe_loai_tap", group: "A/B", pending: pendingCodes.has(code),
      title: `QC tạp vượt 2% ở ${qc.length} kiện trong 8 tuần`,
      why: `Các kiện chỉ vượt sát ngưỡng (2,01–2,03%) nhưng lặp lại; thùng QC chưa đạt bị loại khỏi hồ sơ vay tồn kho và không bán được theo hợp đồng.`,
      evidence: qc.map((a) => ({ ref: a.ref_code, text: a.message })),
      direction: "Thử thu hẹp khe lưới loại tạp 1 mm trên một ca, so hao hụt và tạp với ca đối chứng.",
      startPoint: { key: "grid_mm", delta: -1 },
    });
  }

  // R3 – chạy thử hỏng ở khách vì xơ ngắn → xem lại công đoạn chải (giữ độ dài xơ). Lỗi độ ẩm thuộc QC/sấy, không phải công thức.
  const fails = db.prepare(`SELECT e.note, p.code FROM prospect_event e JOIN prospect p ON p.id=e.prospect_id WHERE e.kind='trial_fail'`).all() as { note: string; code: string }[];
  const short = fails.filter((f) => /ngắn|đứt/i.test(f.note));
  if (short.length) {
    const code = "CT-CG-AB";
    out.push({
      id: `R3-${code}`, code, stage: "chai_ghep", group: "A/B", pending: pendingCodes.has(code),
      title: `Chạy thử hỏng ở khách: xơ ngắn (${short.length} lần)`,
      why: `${short.map((f) => `${f.code}: "${f.note}"`).join("; ")}. Mỗi khách thêm ≈ 4,6 tỷ số dư đảm phí/năm, nên một lần chạy thử hỏng đắt hơn nhiều một ca thử công thức.`,
      evidence: short.map((f) => ({ ref: f.code, text: f.note })),
      direction: "Thử giảm tốc độ ra cúi máy chải trên lô gửi mẫu lại, đo độ dài xơ trước khi gửi.",
      startPoint: { key: "card_mpm", delta: -10 },
    });
  }
  const moist = fails.filter((f) => /ẩm/i.test(f.note));
  if (moist.length) out.push({
    id: "R3-QC", code: "", stage: "chai_ghep", group: "", pending: false,
    title: `Chạy thử hỏng vì độ ẩm (${moist.length} lần) – ngoài phạm vi công thức máy`,
    why: moist.map((f) => `${f.code}: "${f.note}"`).join("; ") + ". Chuyển cho QC: siết ngưỡng ẩm ≤ 11% trước khi xuất mẫu.",
    evidence: moist.map((f) => ({ ref: f.code, text: f.note })), direction: "Không đổi công thức.", startPoint: null,
  });
  // đã có phiên bản ban hành dựa trên cùng bằng chứng → đang theo dõi, không gợi ý lại
  const cur = new Map(currentRecipes(db).map((r) => [r.code, r]));
  for (const sg of out) {
    const r = cur.get(sg.code);
    if (r && r.version > 1 && r.evidence.some((e) => sg.evidence.some((x) => x.ref === e.ref))) sg.resolvedBy = `v${r.version}`;
  }
  return out;
}

type Result<T> = { ok: true } & T | { ok: false; status: number; error: string };

/** Kỹ sư tạo đề xuất phiên bản mới. Thông số phải nằm trong biên của công thức. */
export function proposeRecipe(db: DB, a: { code: string; values: Record<string, number>; rationale: string; evidence?: { ref: string; text: string }[]; author: string }): Result<{ id: number; version: number }> {
  if (!(AUTHORS as readonly string[]).includes(a.author)) return { ok: false, status: 403, error: "Chỉ kỹ sư công nghệ hoặc quản đốc được đề xuất công thức" };
  const cur = currentRecipes(db).find((r) => r.code === a.code);
  if (!cur) return { ok: false, status: 404, error: `Không có công thức ${a.code}` };
  if (pendingProposals(db).some((p) => p.code === a.code)) return { ok: false, status: 409, error: "Công thức này đã có đề xuất chờ duyệt" };
  const rationale = a.rationale.trim();
  if (rationale.length < 15) return { ok: false, status: 422, error: "Cần ghi lý do đề xuất (ít nhất 15 ký tự)" };
  const params: Param[] = [];
  for (const p of cur.params) {
    const v = Number(a.values[p.key] ?? p.value);
    if (!Number.isFinite(v) || v < p.min || v > p.max) return { ok: false, status: 422, error: `${p.label} phải trong khoảng ${p.min}–${p.max} ${p.unit}` };
    params.push({ ...p, value: v });
  }
  if (params.every((p, i) => p.value === cur.params[i].value)) return { ok: false, status: 422, error: "Đề xuất chưa thay đổi thông số nào" };
  const version = (db.prepare("SELECT MAX(version) v FROM recipe WHERE code=?").get(a.code) as { v: number }).v + 1;
  const ts = new Date().toISOString();
  const r = db.prepare(`INSERT INTO recipe (code,version,stage,grade_group,params,rationale,evidence,status,author,ts) VALUES (?,?,?,?,?,?,?,'proposed',?,?)`)
    .run(a.code, version, cur.stage, cur.grade_group, JSON.stringify(params), rationale.slice(0, 800), JSON.stringify((a.evidence ?? []).slice(0, 20)), a.author, ts);
  const id = Number(r.lastInsertRowid);
  db.prepare("INSERT INTO audit_log (ts,actor,action,entity,entity_code,payload) VALUES (?,?,?,?,?,?)")
    .run(ts, a.author, "recipe_propose", "recipe", `${a.code} v${version}`, JSON.stringify({ id, changes: params.filter((p, i) => p.value !== cur.params[i].value).map((p) => ({ key: p.key, from: cur.params.find((c) => c.key === p.key)!.value, to: p.value })) }));
  return { ok: true, id, version };
}

/** Chuyên gia duyệt hoặc từ chối. Người đề xuất không tự duyệt; từ chối phải ghi lý do. */
export function reviewRecipe(db: DB, a: { id: number; decision: "approve" | "reject"; reviewer: string; note?: string }): Result<{ id: number; status: string }> {
  if (!(REVIEWERS as readonly string[]).includes(a.reviewer)) return { ok: false, status: 403, error: "Chỉ chuyên gia công nghệ được duyệt công thức" };
  const p = pendingProposals(db).find((x) => x.id === a.id);
  if (!p) return { ok: false, status: 404, error: "Không tìm thấy đề xuất đang chờ duyệt" };
  if (p.author === a.reviewer) return { ok: false, status: 403, error: "Người đề xuất không tự duyệt" };
  const note = (a.note ?? "").trim();
  if (a.decision === "reject" && note.length < 5) return { ok: false, status: 422, error: "Từ chối cần ghi lý do" };
  const status = a.decision === "approve" ? "approved" : "rejected";
  const ts = new Date().toISOString();
  const r = db.prepare(`INSERT INTO recipe (code,version,stage,grade_group,params,rationale,evidence,status,author,reviewer,review_note,ts,supersedes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(p.code, p.version, p.stage, p.grade_group, JSON.stringify(p.params), p.rationale, JSON.stringify(p.evidence), status, p.author, a.reviewer, note.slice(0, 500) || null, ts, p.id);
  db.prepare("INSERT INTO audit_log (ts,actor,action,entity,entity_code,payload) VALUES (?,?,?,?,?,?)")
    .run(ts, a.reviewer, `recipe_${status}`, "recipe", `${p.code} v${p.version}`, JSON.stringify({ proposal: p.id, note }));
  return { ok: true, id: Number(r.lastInsertRowid), status };
}
