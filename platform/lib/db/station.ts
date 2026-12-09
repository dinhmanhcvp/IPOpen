import type { DB } from "./client";
import { LEAF_KG_PER_KG_RAW, LEAF_PRICE_PER_KG } from "../calc/constants";
import { RULES_VERSION, type Grade } from "../calc/grading";

export type LeafInput = { farmerId: number; plotId: number; leafKg: number; ts: string };
export type StationLotInput = {
  code: string; // sinh tại máy trạm để in QR ngay cả khi mất mạng
  station: "A" | "B";
  ts: string;
  rawKg: number;
  stationKwh?: number;
  leaves: LeafInput[];
  grade: { suggested: Grade; final: Grade; brightness: number; yellowness: number; darkShare: number; note?: string };
  signer: string;
};
export type CreateResult = { ok: true; code: string; created: boolean; costPerKgEstimate: number; leafCodes: string[] } | { ok: false; errors: string[] };

export const CODE_RE = /^XT-[AB]-[0-9A-Z]{2,12}(-[0-9A-Z]{1,6})?$/;
const GRADES = ["A", "B", "C"];

export function validateStationLot(i: StationLotInput): string[] {
  const e: string[] = [];
  if (!CODE_RE.test(i.code ?? "")) e.push("Mã lô không hợp lệ");
  if (i.station !== "A" && i.station !== "B") e.push("Trạm không hợp lệ");
  if (!(i.rawKg > 0 && i.rawKg <= 5000)) e.push("Khối lượng xơ thô phải trong (0; 5.000] kg");
  if (!Array.isArray(i.leaves) || i.leaves.length === 0) e.push("Cần ít nhất một phiếu lá");
  else {
    i.leaves.forEach((l, k) => { if (!(l.leafKg > 0 && l.leafKg <= 50_000)) e.push(`Phiếu lá ${k + 1}: khối lượng không hợp lệ`); });
    const ratio = i.leaves.reduce((s, l) => s + l.leafKg, 0) / i.rawKg;
    // tỷ lệ lá/xơ 70 (±40%) – ngoài khoảng là nghi nhập sai
    if (i.rawKg > 0 && (ratio < LEAF_KG_PER_KG_RAW * 0.6 || ratio > LEAF_KG_PER_KG_RAW * 1.4)) e.push(`Tỷ lệ lá/xơ ${ratio.toFixed(0)} lệch xa định mức ${LEAF_KG_PER_KG_RAW} – kiểm tra số cân`);
  }
  if (!i.grade || !GRADES.includes(i.grade.suggested) || !GRADES.includes(i.grade.final)) e.push("Thiếu kết quả phân cấp");
  else if (i.grade.final !== i.grade.suggested && !(i.grade.note && i.grade.note.trim().length >= 5)) e.push("Sửa cấp so với gợi ý phải ghi lý do");
  if (!i.signer?.trim()) e.push("Thiếu người ký");
  if (Number.isNaN(Date.parse(i.ts))) e.push("Thời điểm không hợp lệ");
  return e;
}

/** Ghi lô từ ứng dụng trạm. Idempotent theo mã lô: đồng bộ lại hàng đợi offline không tạo bản trùng. */
export function createStationLot(db: DB, i: StationLotInput): CreateResult {
  const errors = validateStationLot(i);
  if (errors.length) return { ok: false, errors };
  const existing = db.prepare("SELECT code, cost_total*1.0/kg c FROM raw_lot WHERE code=?").get(i.code) as { code: string; c: number } | undefined;
  if (existing) {
    const codes = (db.prepare("SELECT parent_code FROM lot_link WHERE child_code=? ORDER BY parent_code").all(i.code) as { parent_code: string }[]).map((r) => r.parent_code);
    return { ok: true, code: i.code, created: false, costPerKgEstimate: existing.c, leafCodes: codes };
  }
  const st = db.prepare("SELECT id, coop_id FROM station WHERE code=?").get(i.station) as { id: number; coop_id: number };
  for (const l of i.leaves) {
    const ok = db.prepare("SELECT 1 FROM farmer f JOIN plot p ON p.farmer_id=f.id WHERE f.id=? AND p.id=? AND f.coop_id=?").get(l.farmerId, l.plotId, st.coop_id);
    if (!ok) return { ok: false, errors: [`Hộ ${l.farmerId} / thửa ${l.plotId} không thuộc HTX của trạm`] };
  }
  // Giá thành ước tính = BQ 4 tuần gần nhất của trạm; giá thực chốt cuối tháng (bản ghi mới, không sửa).
  const est = (db.prepare(`SELECT SUM(cost_total)*1.0/SUM(kg) c FROM raw_lot WHERE station_id=? AND source='self'
    AND week > (SELECT MAX(week) FROM raw_lot WHERE station_id=? AND source='self') - 4`).get(st.id, st.id) as { c: number | null }).c ?? 170_000;
  const week = ((db.prepare("SELECT MAX(week) w FROM raw_lot").get() as { w: number | null }).w ?? 0) + 1;
  const leafCodes: string[] = [];
  db.exec("BEGIN");
  try {
    db.prepare("INSERT INTO raw_lot (code,source,station_id,supplier,ts,week,kg,cost_total,station_kwh,signer) VALUES (?,?,?,?,?,?,?,?,?,?)")
      .run(i.code, "self", st.id, null, i.ts, week, i.rawKg, Math.round(est * i.rawKg), i.stationKwh ?? i.rawKg, i.signer);
    const rawId = Number((db.prepare("SELECT id FROM raw_lot WHERE code=?").get(i.code) as { id: number }).id);
    i.leaves.forEach((l, k) => {
      const code = `${i.code.replace("XT-", "PL-")}-${String(k + 1).padStart(2, "0")}`;
      const amount = Math.round(l.leafKg * LEAF_PRICE_PER_KG);
      db.prepare("INSERT INTO leaf_receipt (code,station_id,farmer_id,plot_id,ts,leaf_kg,price_per_kg,amount,signer) VALUES (?,?,?,?,?,?,?,?,?)")
        .run(code, st.id, l.farmerId, l.plotId, l.ts, l.leafKg, LEAF_PRICE_PER_KG, amount, i.signer);
      db.prepare("INSERT INTO lot_link (parent_type,parent_code,child_type,child_code,kg) VALUES ('leaf_receipt',?,'raw_lot',?,?)").run(code, i.code, l.leafKg);
      leafCodes.push(code);
    });
    const g = i.grade;
    const decision = g.final === g.suggested ? "accept" : "override";
    db.prepare("INSERT INTO grade_result (raw_lot_id,ts,suggested_grade,grade,brightness,yellowness,dark_share,rules_version,decision,approved_by,note) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
      .run(rawId, i.ts, g.suggested, g.final, g.brightness, g.yellowness, g.darkShare, RULES_VERSION, decision, i.signer, g.note ?? null);
    db.prepare("INSERT INTO audit_log (ts,actor,action,entity,entity_code,payload) VALUES (?,?,?,?,?,?)")
      .run(i.ts, i.signer, `grade.${decision}`, "raw_lot", i.code, JSON.stringify({ suggested: g.suggested, final: g.final, note: g.note ?? null }));
    db.prepare("INSERT INTO audit_log (ts,actor,action,entity,entity_code,payload) VALUES (?,?,?,?,?,?)")
      .run(i.ts, i.signer, "raw_lot.create", "raw_lot", i.code, JSON.stringify({ rawKg: i.rawKg, leaves: i.leaves.length }));
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  return { ok: true, code: i.code, created: true, costPerKgEstimate: est, leafCodes };
}
