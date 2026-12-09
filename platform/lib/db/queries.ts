import type { DB } from "./client";
import { STAGE_LABEL, STAGES, type StageId, WASTE_REVENUE, PROCESSING, IMPLIED_TARIFF, ENV_DEFAULTS } from "../calc/constants";
import { kpiTree, evaluateAlerts, type KpiParams } from "../calc/kpi";
import { massBalance, type Grade } from "../calc/massBalance";
import { lotFootprint } from "../calc/co2";

type Row = Record<string, unknown>;
const all = <T = Row>(db: DB, sql: string, ...p: (string | number | null)[]) => db.prepare(sql).all(...p) as T[];
const one = <T = Row>(db: DB, sql: string, ...p: (string | number | null)[]) => db.prepare(sql).get(...p) as T | undefined;

export const meta = (db: DB) => Object.fromEntries(all<{ key: string; value: string }>(db, "SELECT key,value FROM meta").map((r) => [r.key, r.value]));

/** KPI thực tế từ dữ liệu vận hành → cây KPI (giá bán và xơ thô theo trọng số khối lượng). */
export function actualKpi(db: DB, weeks?: [number, number]) {
  const [w0, w1] = weeks ?? [1, 99];
  const raw = one<{ selfKg: number; selfCost: number; buyKg: number; buyCost: number }>(db, `
    SELECT COALESCE(SUM(CASE WHEN source='self' THEN kg END),0) selfKg, COALESCE(SUM(CASE WHEN source='self' THEN cost_total END),0) selfCost,
           COALESCE(SUM(CASE WHEN source='buy' THEN kg END),0) buyKg, COALESCE(SUM(CASE WHEN source='buy' THEN cost_total END),0) buyCost
    FROM raw_lot WHERE week BETWEEN ? AND ?`, w0, w1)!;
  const bal = one<{ inKg: number; outKg: number; kwh: number }>(db, `
    SELECT SUM(CASE WHEN ps.seq=1 THEN ps.in_kg END) inKg, SUM(CASE WHEN ps.seq=3 THEN ps.out_kg END) outKg, SUM(ps.kwh) kwh
    FROM process_step ps JOIN bale b ON b.id=ps.bale_id JOIN lot_link ll ON ll.child_code=b.code JOIN raw_lot r ON r.code=ll.parent_code
    WHERE r.week BETWEEN ? AND ?`, w0, w1)!;
  const sales = one<{ kg: number; rev: number }>(db, "SELECT COALESCE(SUM(kg),0) kg, COALESCE(SUM(kg*price_per_kg),0) rev FROM sales_order")!;
  const price = sales.kg ? sales.rev / sales.kg : 0;
  const selfShare = raw.selfKg / (raw.selfKg + raw.buyKg);
  const params: KpiParams = {
    price, waste: WASTE_REVENUE, rawBuy: raw.buyCost / raw.buyKg, rawSelf: raw.selfCost / raw.selfKg, selfShare,
    loss: (bal.inKg - bal.outKg) / bal.outKg, processing: PROCESSING,
  };
  const powerCostPerKg = (bal.kwh / bal.outKg) * IMPLIED_TARIFF;
  const nWeeks = Math.min(w1, Number(meta(db).weeks ?? 8)) - w0 + 1;
  const planOutKg = (540 * 0.9 * 1000 / 52) * nWeeks;
  return {
    params, tree: kpiTree(params), powerCostPerKg, outKg: bal.outKg, rawKg: raw.selfKg + raw.buyKg, soldKg: sales.kg,
    volumeShareOfPlan: bal.outKg / planOutKg,
    alerts: evaluateAlerts({ price, rawSelf: params.rawSelf, selfShare, plannedSelfShare: 0.6, loss: params.loss, powerCostPerKg, volumeShareOfPlan: bal.outKg / planOutKg }),
  };
}

export function stationWeeklyCost(db: DB) {
  return all<{ station: string; name: string; week: number; kg: number; costPerKg: number; lots: number }>(db, `
    SELECT s.code station, s.name, r.week, SUM(r.kg) kg, SUM(r.cost_total)*1.0/SUM(r.kg) costPerKg, COUNT(*) lots
    FROM raw_lot r JOIN station s ON s.id=r.station_id WHERE r.source='self' GROUP BY s.code, r.week ORDER BY s.code, r.week`);
}

export function alerts(db: DB, limit = 50) {
  return all<{ id: number; ts: string; kind: string; level: "warn" | "alert"; ref_type: string; ref_code: string; message: string; rule: string; acked: number }>(db, `
    SELECT a.*, (SELECT COUNT(*) FROM alert_ack k WHERE k.alert_id=a.id) acked FROM alert a ORDER BY a.ts DESC LIMIT ?`, limit);
}

export function ackAlert(db: DB, alertId: number, actor: string, action: string, note?: string) {
  const ts = new Date().toISOString();
  db.prepare("INSERT INTO alert_ack (alert_id,ts,actor,action,note) VALUES (?,?,?,?,?)").run(alertId, ts, actor, action, note ?? null);
  db.prepare("INSERT INTO audit_log (ts,actor,action,entity,entity_code,payload) VALUES (?,?,?,?,?,?)").run(ts, actor, "alert." + action, "alert", String(alertId), note ?? null);
}

/** Truy ngược phả hệ từ một mã bất kỳ (thùng cúi, kiện, lô xơ thô). */
export function ancestry(db: DB, code: string) {
  return all<{ parent_type: string; parent_code: string; child_type: string; child_code: string; kg: number; depth: number }>(db, `
    WITH RECURSIVE up(parent_type,parent_code,child_type,child_code,kg,depth) AS (
      SELECT parent_type,parent_code,child_type,child_code,kg,1 FROM lot_link WHERE child_code=?
      UNION ALL SELECT l.parent_type,l.parent_code,l.child_type,l.child_code,l.kg,up.depth+1 FROM lot_link l JOIN up ON l.child_code=up.parent_code)
    SELECT * FROM up ORDER BY depth`, code);
}

export function baleDetail(db: DB, baleCode: string) {
  const bale = one<{ id: number; code: string; ts: string; week: number; in_kg: number; signer: string }>(db, "SELECT * FROM bale WHERE code=?", baleCode);
  if (!bale) return null;
  const rawCode = one<{ parent_code: string }>(db, "SELECT parent_code FROM lot_link WHERE child_code=? AND parent_type='raw_lot'", baleCode)!.parent_code;
  const raw = one<{ id: number; code: string; source: string; station_id: number | null; ts: string; kg: number; cost_total: number; station_kwh: number; week: number }>(db, "SELECT * FROM raw_lot WHERE code=?", rawCode)!;
  const grade = one<{ suggested_grade: Grade; grade: Grade; decision: string; approved_by: string; note: string | null; brightness: number; yellowness: number; dark_share: number; rules_version: string }>(db, "SELECT * FROM grade_result WHERE raw_lot_id=? ORDER BY id DESC LIMIT 1", raw.id)!;
  const steps = all<{ id: number; seq: number; stage: StageId; machine_id: number; machine: string; ts: string; in_kg: number; out_kg: number; waste_kg: number; kwh: number; signer: string }>(db, `
    SELECT ps.*, m.name machine FROM process_step ps LEFT JOIN machine m ON m.id=ps.machine_id
    WHERE ps.bale_id=? AND ps.id NOT IN (SELECT supersedes FROM process_step WHERE supersedes IS NOT NULL) ORDER BY ps.seq`, bale.id);
  const balance = massBalance(steps.map((s) => ({ stage: s.stage, inKg: s.in_kg, outKg: s.out_kg, wasteKg: s.waste_kg, kwh: s.kwh })), grade.grade);
  const qc = one<{ moisture_pct: number; trash_pct: number; pass: number; ts: string }>(db, "SELECT * FROM qc_result WHERE bale_id=? ORDER BY id DESC LIMIT 1", bale.id);
  const cans = all<{ code: string; kg: number }>(db, "SELECT code,kg FROM sliver_can WHERE bale_id=? ORDER BY code", bale.id);
  const station = raw.station_id ? one<{ code: string; name: string; km_to_plant: number; coop: string; region: string; province: string }>(db, `
    SELECT s.code,s.name,s.km_to_plant,c.name coop,c.region,c.province FROM station s JOIN cooperative c ON c.id=s.coop_id WHERE s.id=?`, raw.station_id) : null;
  const kwh = steps.reduce((s, x) => s + x.kwh, 0);
  return { bale, raw, grade, steps, balance, qc, cans, station, kwh, powerCostPerKg: (kwh / steps[2].out_kg) * IMPLIED_TARIFF };
}

/** Hồ sơ lô CÔNG KHAI: chỉ HTX và vùng – không có tên hộ, SĐT, tài khoản, giá thành. */
export function publicLotProfile(db: DB, code: string) {
  const can = one<{ code: string; kg: number; ts: string; bale: string }>(db, "SELECT c.code,c.kg,c.ts,b.code bale FROM sliver_can c JOIN bale b ON b.id=c.bale_id WHERE c.code=?", code);
  if (!can) return null;
  const d = baleDetail(db, can.bale)!;
  const leaf = one<{ n: number; kg: number; t0: string; t1: string; plots: number; ha: number }>(db, `
    SELECT COUNT(*) n, SUM(lr.leaf_kg) kg, MIN(lr.ts) t0, MAX(lr.ts) t1, COUNT(DISTINCT lr.plot_id) plots, SUM(DISTINCT p.area_ha) ha
    FROM lot_link ll JOIN leaf_receipt lr ON lr.code=ll.parent_code JOIN plot p ON p.id=lr.plot_id WHERE ll.child_code=?`, d.raw.code)!;
  const outKg = d.steps[2].out_kg;
  const share = can.kg / outKg; // phân bổ theo khối lượng
  const env = lotFootprint({
    outKg, factoryKwh: d.kwh, stationKwh: d.raw.station_kwh,
    transportKm: d.station?.km_to_plant ?? 0, transportKg: d.raw.kg,
  });
  const order = one<{ code: string; ts: string }>(db, "SELECT o.code,o.ts FROM lot_link ll JOIN sales_order o ON o.code=ll.child_code WHERE ll.parent_code=?", code);
  return {
    schema: "duatex.lot-data-package/0.1",
    note: "Gói dữ liệu lô cho hộ chiếu sản phẩm số (DPP) của nhãn hàng. Xơ/cúi là sản phẩm trung gian, không tự mang DPP. Dữ liệu mô phỏng.",
    can: { code: can.code, kg: can.kg, packedAt: can.ts },
    composition: "100% xơ lá dứa (cúi ghép)",
    origin: d.station
      ? { cooperative: d.station.coop, region: `${d.station.region}, ${d.station.province}`, station: d.station.name, leafReceipts: leaf.n, plots: leaf.plots, leafKg: leaf.kg, harvest: [leaf.t0, leaf.t1] }
      : { cooperative: null, region: "Nhà cung cấp xơ thô (mua ngoài)", station: null, leafReceipts: 0, plots: 0, leafKg: 0, harvest: null },
    rawLot: { code: d.raw.code, grade: d.grade.grade, gradedBy: d.grade.decision === "accept" ? "Luật v0 gợi ý, trưởng trạm duyệt" : "Trưởng trạm điều chỉnh sau kiểm tra tay", rulesVersion: d.grade.rules_version },
    process: {
      plant: "Nhà máy DứaTex – Ninh Bình", bale: d.bale.code, technology: "Công nghệ cơ học, không dùng hóa chất (theo đơn sáng chế 1-2026-06654 đã công bố, đang thẩm định nội dung)",
      stages: d.balance.stages.map((s) => ({ stage: s.label, inKg: s.inKg, outKg: s.outKg, loss: s.loss, status: s.status })),
      totalLoss: d.balance.totalLoss,
    },
    qc: d.qc ? { moisturePct: d.qc.moisture_pct, trashPct: d.qc.trash_pct, pass: !!d.qc.pass } : null,
    environment: {
      kgCo2PerT: env.kgCo2PerT, kgCo2ForCan: env.kgCo2 * share, breakdownPerT: Object.fromEntries(Object.entries(env.breakdown).map(([k, v]) => [k, v / (outKg / 1000)])),
      waterM3PerT: env.waterM3PerT, method: env.method,
      reference: { vietfiberKgCo2PerT: ENV_DEFAULTS.vietfiberKgCo2PerT, cottonWaterM3PerT: ENV_DEFAULTS.cottonWaterM3PerT, burningAvoidedKgCo2PerT: ENV_DEFAULTS.burningKgCo2PerT },
      caveat: "Số đo theo lô từ kWh × hệ số lưới (giả định) chưa trùng số 246 kg CO₂/t của VietFiber – cần thẩm định độc lập trước khi công bố.",
    },
    shipped: order ? { order: order.code, at: order.ts } : null,
  };
}

export function machineSeries(db: DB, code: string, everyHours = 6) {
  const m = one<{ id: number; code: string; name: string; rated_current_a: number }>(db, "SELECT id,code,name,rated_current_a FROM machine WHERE code=?", code);
  if (!m) return null;
  const k = Math.max(1, Math.floor(everyHours));
  const pts = all<{ hour: number; a: number }>(db, `SELECT (hour/${k})*${k} hour, AVG(current_a) a FROM machine_reading WHERE machine_id=? GROUP BY hour/${k} ORDER BY 1`, m.id);
  return { ...m, points: pts };
}
export const machines = (db: DB) => all<{ id: number; code: string; name: string; stage: string }>(db, "SELECT id,code,name,stage FROM machine ORDER BY id");

export function networkKpi(db: DB) {
  return all<{ code: string; name: string; is_own: number; output_t: number; loss: number; downtime: number; qc_pass: number }>(db, `
    SELECT p.code,p.name,p.is_own, SUM(k.output_t) output_t, AVG(k.loss) loss, AVG(k.downtime) downtime, AVG(k.qc_pass) qc_pass
    FROM plant p JOIN plant_kpi_weekly k ON k.plant_id=p.id GROUP BY p.id ORDER BY p.id`);
}

export const stageList = () => STAGES.map((s) => ({ id: s, label: STAGE_LABEL[s] }));
export const recentBales = (db: DB, limit = 30) => all<{ code: string; week: number; in_kg: number; ts: string }>(db, "SELECT code,week,in_kg,ts FROM bale ORDER BY ts DESC LIMIT ?", limit);
