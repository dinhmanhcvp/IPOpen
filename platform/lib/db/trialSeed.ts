/**
 * Hồ sơ chạy thử (T1) cho 8 lần chạy thử trong phễu bán hàng mô phỏng. Cấu hình pha/chi số là MÔ PHỎNG
 * (trong khoảng pha 10–30% của thuyết minh 1.8); lô mẫu lấy từ kiện thật trong CSDL demo, đạt QC, đóng trước ngày gửi ≥ 3 ngày.
 */
import type { DB } from "./client";

/** Cấu hình theo mã khách (mô phỏng). */
export const TRIAL_CONFIG: Record<string, { blend: number; ne: number; partner: string }> = {
  "KTN-01": { blend: 20, ne: 30, partner: "bông" },
  "KTN-02": { blend: 30, ne: 20, partner: "bông" },
  "KTN-03": { blend: 20, ne: 30, partner: "modal" },
  "KTN-04": { blend: 20, ne: 30, partner: "bông" },
  "KTN-05": { blend: 30, ne: 16, partner: "bông" },
  "KTN-06": { blend: 20, ne: 30, partner: "bông" },
  "KTN-07": { blend: 20, ne: 30, partner: "bông" },
  "KTN-08": { blend: 30, ne: 20, partner: "bông" },
};

export function seedTrials(db: DB) {
  const evs = db.prepare(`SELECT e.prospect_id, e.ts, e.kind, e.kg, e.note, p.code FROM prospect_event e JOIN prospect p ON p.id=e.prospect_id
    WHERE e.kind IN ('trial_pass','trial_fail') ORDER BY e.ts, e.id`).all() as { prospect_id: number; ts: string; kind: string; kg: number; note: string | null; code: string }[];
  const pick = db.prepare(`SELECT b.code FROM bale b JOIN qc_result q ON q.id=(SELECT id FROM qc_result WHERE bale_id=b.id ORDER BY id DESC LIMIT 1)
    WHERE q.pass=1 AND b.ts < ? AND b.code NOT IN (SELECT value FROM trial, json_each(trial.bales)) ORDER BY b.ts DESC, b.code LIMIT 1`);
  const ins = db.prepare(`INSERT INTO trial (code,prospect_id,ts,blend_pct,ne,partner_fibre,kg,bales,recipe,result,reason,actor) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const e of evs) {
    const c = TRIAL_CONFIG[e.code];
    if (!c) continue;
    const before = new Date(Date.parse(e.ts) - 3 * 86_400_000).toISOString();
    const bale = (pick.get(before) as { code: string } | undefined)?.code;
    if (!bale) continue;
    ins.run(`TR-${e.code}`, e.prospect_id, e.ts, c.blend, c.ne, c.partner, e.kg, JSON.stringify([bale]), "CT-CG-AB v1",
      e.kind === "trial_pass" ? "pass" : "fail", e.note ?? (e.kind === "trial_pass" ? "Đạt chỉ tiêu sợi của khách" : null), "kỹ thuật bán hàng (mô phỏng)");
  }
}
