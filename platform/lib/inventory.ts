/**
 * T6 – Kho số: tồn kho cúi ghép theo thùng, kèm bằng chứng (cân, QC, người ký, phả hệ tới HTX).
 * Định giá theo giá vốn chuẩn của mô hình (biến phí/kg năm 2030) – không phải giá bán.
 */
import type { DB } from "./db/client";
import { standardCostPerKg } from "./calc/cash";

export type StockCan = {
  code: string; kg: number; packedAt: string; bale: string; rawLot: string; source: string; coop: string | null; region: string | null;
  qcPass: boolean | null; moisture: number | null; trash: number | null; qcSigner: string | null; baleSigner: string;
  evidence: { weighed: boolean; qc: boolean; signed: boolean; genealogy: boolean };
};

export function stockCans(db: DB): StockCan[] {
  const rows = db.prepare(`
    SELECT c.code, c.kg, c.ts packedAt, b.code bale, b.signer baleSigner, r.code rawLot, r.source,
           co.name coop, co.region || ', ' || co.province region,
           q.pass, q.moisture_pct moisture, q.trash_pct trash, q.signer qcSigner
    FROM sliver_can c
    JOIN bale b ON b.id = c.bale_id
    JOIN lot_link l ON l.child_code = b.code AND l.parent_type = 'raw_lot'
    JOIN raw_lot r ON r.code = l.parent_code
    LEFT JOIN station s ON s.id = r.station_id
    LEFT JOIN cooperative co ON co.id = s.coop_id
    LEFT JOIN qc_result q ON q.id = (SELECT id FROM qc_result WHERE bale_id = b.id ORDER BY id DESC LIMIT 1)
    WHERE c.code NOT IN (SELECT parent_code FROM lot_link WHERE child_type = 'sales_order')
    ORDER BY c.ts DESC, c.code`).all() as Record<string, unknown>[];
  return rows.map((r) => {
    const qcPass = r.pass == null ? null : r.pass === 1;
    return {
      code: String(r.code), kg: Number(r.kg), packedAt: String(r.packedAt), bale: String(r.bale), rawLot: String(r.rawLot), source: String(r.source),
      coop: (r.coop as string) ?? null, region: (r.region as string) ?? null,
      qcPass, moisture: (r.moisture as number) ?? null, trash: (r.trash as number) ?? null, qcSigner: (r.qcSigner as string) ?? null, baleSigner: String(r.baleSigner),
      evidence: { weighed: Number(r.kg) > 0, qc: qcPass !== null, signed: !!r.baleSigner && !!r.qcSigner, genealogy: r.source !== "self" || !!r.coop },
    };
  });
}

export function inventorySummary(db: DB) {
  const cans = stockCans(db);
  const cost = standardCostPerKg(2030);
  const pass = cans.filter((c) => c.qcPass);
  const full = cans.filter((c) => c.qcPass && Object.values(c.evidence).every(Boolean));
  const kg = cans.reduce((s, c) => s + c.kg, 0);
  const passKg = pass.reduce((s, c) => s + c.kg, 0);
  const fullKg = full.reduce((s, c) => s + c.kg, 0);
  // tốc độ xuất kho: cúi đã bán trong dữ liệu 8 tuần
  const sold = db.prepare("SELECT SUM(kg) kg, MIN(ts) t0, MAX(ts) t1 FROM sales_order").get() as { kg: number; t0: string; t1: string };
  const days = Math.max(1, (Date.parse(sold.t1) - Date.parse(sold.t0)) / 86_400_000 + 7);
  const soldPerDay = sold.kg / days;
  return {
    cans, cost, kg, passKg, fullKg, nCans: cans.length, nPass: pass.length, nFull: full.length,
    valueTrieu: (kg * cost) / 1e6, fullValueTrieu: (fullKg * cost) / 1e6,
    soldPerDay, coverDays: kg / soldPerDay,
  };
}

/** Gói chứng từ tồn kho cho ngân hàng (mẫu) – chỉ thùng đạt QC và đủ bằng chứng; không có dữ liệu cá nhân nông dân. */
export function bankPackage(db: DB) {
  const s = inventorySummary(db);
  return {
    schema: "duatex.inventory-evidence/0.1",
    note: "Mẫu hồ sơ tồn kho để xin tài trợ vốn lưu động bảo đảm bằng hàng tồn kho. Dữ liệu mô phỏng. Tỷ lệ cho vay do ngân hàng quyết định.",
    valuation: { basis: "Giá vốn chuẩn = biến phí/kg năm 2030 của mô hình tài chính", costPerKg: Math.round(s.cost), currency: "VND" },
    totals: { cans: s.nFull, kg: Math.round(s.fullKg * 10) / 10, valueVnd: Math.round(s.fullKg * s.cost) },
    excluded: { cans: s.nCans - s.nFull, reason: "QC chưa đạt hoặc thiếu chứng từ" },
    items: s.cans.filter((c) => c.qcPass && Object.values(c.evidence).every(Boolean)).map((c) => ({
      can: c.code, kg: c.kg, packedAt: c.packedAt, bale: c.bale, rawLot: c.rawLot, origin: c.coop ? `${c.coop} · ${c.region}` : "xơ thô mua ngoài",
      qc: { pass: true, moisturePct: c.moisture, trashPct: c.trash, signer: c.qcSigner }, baleSigner: c.baleSigner,
    })),
  };
}
