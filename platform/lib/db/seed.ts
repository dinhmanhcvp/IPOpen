/**
 * Dữ liệu mẫu TẤT ĐỊNH (cùng seed → cùng CSDL), sinh từ giả định của model/financial_model.py, thông số năm 2030:
 * – sản lượng 540 t × 90% = 486 t cúi/năm → 8 tuần ≈ 74,8 t cúi, ≈ 88,2 t xơ thô (× 1,18);
 * – xơ thô tự làm 60% khối lượng, giá thành BQ có trọng số đúng 170.000 đ/kg; mua ngoài 260.000 đ/kg;
 * – hao hụt toàn nhà máy đúng 18%; giá bán 338.000 đ/kg; lá 70 kg/kg xơ thô × 300 đ/kg.
 * Kịch bản cố ý: trạm B trượt giá 190k → 210k (vượt 200k từ tuần 5); 1 lô hao hụt 9% ở "Xé – loại tạp";
 * "Máy chải 2" dòng điện trôi lên từ tuần 7. Tên hộ, SĐT, tài khoản là dữ liệu giả.
 */
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { SCHEMA } from "./schema";
import type { DB } from "./client";
import { mulberry32, jitter } from "../calc/prng";
import {
  CAPACITY_T_PER_YEAR, IMPLIED_TARIFF, KWH_PER_KG_NORM, LEAF_KG_PER_KG_RAW, LEAF_PRICE_PER_KG, LOSS, PRICE, RAW_BUY, RAW_SELF,
  STAGES, STAGE_NORM, THRESHOLDS, type StageId,
} from "../calc/constants";
import { massBalance, type StageInput } from "../calc/massBalance";
import { detectAnomalies } from "../calc/anomaly";
import { RULES, RULES_VERSION, gradeFromMetrics, type Grade } from "../calc/grading";
import { seedPipeline } from "./pipelineSeed";
import { seedRecipes } from "./recipeSeed";
import { seedTrials } from "./trialSeed";

export const SEED = 20301218;
export const WEEKS = 8;
export const START = new Date("2026-10-12T00:00:00+07:00"); // thứ Hai
export const PLAN_UTIL_2030 = 0.9;
export const SELF_SHARE = 0.6;
export const N_SELF = 60, N_BUY = 40;
export const CAN_KG = 50;
export const MACHINE_DRIFT_FROM_WEEK = 7;
export const STATION_B_COST = { from: 190_000, to: 210_000 };
export const ANOMALY = { stationCode: "A", week: 6, nth: 2, stage: "xe_loai_tap" as StageId, loss: 0.09 };
export const HERO = { stationCode: "A", week: 8, nth: 3 };

const HOUR = 3600_000;
const iso = (d: Date) => new Date(d.getTime() + 7 * HOUR).toISOString().replace("Z", "+07:00").replace(".000", "");
const at = (week: number, dayFloat: number) => new Date(START.getTime() + ((week - 1) * 7 + dayFloat) * 24 * HOUR);
const r1 = (x: number) => Math.round(x * 10) / 10;
const p2 = (n: number) => String(n).padStart(2, "0");

export type SeedSummary = {
  rawKgTotal: number; selfKg: number; buyKg: number; selfCostTotal: number; outKgTotal: number;
  heroCan: string; heroBale: string; anomalyBale: string; driftMachine: string; driftAlertHour: number | null;
};

const FAMILY = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Vũ", "Đỗ", "Bùi", "Đinh", "Mai"];
const MIDDLE = ["Văn", "Thị", "Đức", "Minh", "Thu", "Ngọc", "Quang", "Hồng"];
const GIVEN = ["An", "Bình", "Cúc", "Dũng", "Hà", "Hải", "Hoa", "Hùng", "Lan", "Long", "Mai", "Nam", "Nga", "Phúc", "Sơn", "Tâm", "Thảo", "Tuấn", "Vân", "Xuân"];

export function generate(db: DB, seed = SEED): SeedSummary {
  const rnd = mulberry32(seed);
  const noise = (amp: number) => jitter(rnd, amp);
  const run = (sql: string) => db.prepare(sql);

  db.exec("BEGIN");
  try {
    // ---------- danh mục ----------
    const coops = [
      { code: "HTX-TD", name: "HTX mẫu Tam Điệp (mô phỏng)", region: "Tam Điệp", province: "Ninh Bình" },
      { code: "HTX-NT", name: "HTX mẫu Như Thanh (mô phỏng)", region: "Như Thanh", province: "Thanh Hóa" },
    ];
    const insCoop = run("INSERT INTO cooperative (code,name,region,province) VALUES (?,?,?,?)");
    coops.forEach((c) => insCoop.run(c.code, c.name, c.region, c.province));
    const stations = [
      { code: "A", name: "Trạm tách xơ A – Tam Điệp", coopId: 1, km: 15 },
      { code: "B", name: "Trạm tách xơ B – Như Thanh", coopId: 2, km: 60 },
    ];
    const insSt = run("INSERT INTO station (code,name,coop_id,km_to_plant) VALUES (?,?,?,?)");
    stations.forEach((s) => insSt.run(s.code, s.name, s.coopId, s.km));

    const insFarmer = run("INSERT INTO farmer (coop_id,name,phone,bank_bin,account) VALUES (?,?,?,?,?)");
    const insPlot = run("INSERT INTO plot (farmer_id,code,area_ha) VALUES (?,?,?)");
    const farmersByCoop: Record<number, { id: number; plotId: number }[]> = { 1: [], 2: [] };
    let fid = 0;
    for (const coopId of [1, 2]) for (let i = 0; i < 20; i++) {
      fid++;
      const name = `${FAMILY[(fid * 7) % FAMILY.length]} ${MIDDLE[(fid * 3) % MIDDLE.length]} ${GIVEN[(fid * 11) % GIVEN.length]}`;
      insFarmer.run(coopId, `${name} (giả)`, `0900${String(100000 + fid * 7919).slice(-6)}`, "970405", `DEMO${String(fid).padStart(8, "0")}`);
      insPlot.run(fid, `TH-${coopId}-${p2(i + 1)}`, r1(0.8 + rnd() * 1.6));
      farmersByCoop[coopId].push({ id: fid, plotId: fid });
    }

    const plants = [
      { code: "DTX", name: "Nhà máy DứaTex – Ninh Bình", own: 1, note: null },
      { code: "NMB", name: "Nhà máy B – giả định", own: 0, note: "Đề xuất lớp Mạng lưới, cần thống nhất với tác giả" },
      { code: "NMC", name: "Nhà máy C – giả định", own: 0, note: "Đề xuất lớp Mạng lưới, cần thống nhất với tác giả" },
    ];
    const insPlant = run("INSERT INTO plant (code,name,is_own,note) VALUES (?,?,?,?)");
    plants.forEach((p) => insPlant.run(p.code, p.name, p.own, p.note));
    const machines = [
      { code: "M1", name: "Máy làm mềm – cắt", stage: "lam_mem_cat", rated: 30 },
      { code: "M2", name: "Máy xé – loại tạp", stage: "xe_loai_tap", rated: 45 },
      { code: "M3", name: "Máy chải 1", stage: "chai_ghep", rated: 38 },
      { code: "M4", name: "Máy chải 2", stage: "chai_ghep", rated: 38 },
    ];
    const insM = run("INSERT INTO machine (code,name,plant_id,stage,rated_current_a) VALUES (?,?,1,?,?)");
    machines.forEach((m) => insM.run(m.code, m.name, m.stage, m.rated));
    const customers = [
      { code: "KH1", name: "Nhà máy sợi mẫu 1 (giả định)", segment: "Sợi pha cho dệt kim sát da" },
      { code: "KH2", name: "Nhà máy sợi mẫu 2 (giả định)", segment: "Sợi pha cho tất" },
      { code: "KH3", name: "Xưởng dệt mẫu 3 (giả định)", segment: "Khăn, đồ lót" },
    ];
    const insCus = run("INSERT INTO customer (code,name,segment) VALUES (?,?,?)");
    customers.forEach((c) => insCus.run(c.code, c.name, c.segment));

    // ---------- khối lượng xơ thô ----------
    const weeklyOutKg = (CAPACITY_T_PER_YEAR * PLAN_UTIL_2030 * 1000) / 52;
    const rawTotalTarget = weeklyOutKg * WEEKS * (1 + LOSS);
    const lotKg = rawTotalTarget / (N_SELF + N_BUY);
    const buyKgs = Array.from({ length: N_BUY }, () => Math.round(lotKg * (1 + noise(0.03))));
    if (buyKgs.reduce((a, b) => a + b, 0) % 2) buyKgs[N_BUY - 1] += 1;
    const buyKg = buyKgs.reduce((a, b) => a + b, 0);
    const selfKgTarget = (buyKg * SELF_SHARE) / (1 - SELF_SHARE); // = 1,5 × mua, số nguyên
    const selfKgs = Array.from({ length: N_SELF }, () => Math.round(lotKg * (1 + noise(0.03))));
    selfKgs[N_SELF - 1] += selfKgTarget - selfKgs.reduce((a, b) => a + b, 0);

    // ---------- lô xơ thô ----------
    type Lot = { code: string; source: "self" | "buy"; station?: "A" | "B"; week: number; nth: number; ts: Date; kg: number; costPerKg: number; costTotal: number; id?: number };
    const lots: Lot[] = [];
    const nthCounter: Record<string, number> = {};
    for (let j = 0; j < N_SELF; j++) {
      const week = Math.floor((j * WEEKS) / N_SELF) + 1;
      const station: "A" | "B" = j % 10 < 7 ? "A" : "B"; // 70% số lô ở trạm A
      const key = `${station}-${week}`;
      const nth = (nthCounter[key] = (nthCounter[key] ?? 0) + 1);
      const costPerKg = station === "B"
        ? STATION_B_COST.from + ((STATION_B_COST.to - STATION_B_COST.from) * (week - 1)) / (WEEKS - 1) * (1 + noise(0.003)) + 0
        : 155_000 * (1 + noise(0.03));
      lots.push({ code: `XT-${station}-${p2(week)}-${p2(nth)}`, source: "self", station, week, nth, ts: at(week, (nth - 1) * 0.9 + 0.3), kg: selfKgs[j], costPerKg, costTotal: 0 });
    }
    for (let k = 0; k < N_BUY; k++) {
      const week = Math.floor((k * WEEKS) / N_BUY) + 1;
      const key = `M-${week}`;
      const nth = (nthCounter[key] = (nthCounter[key] ?? 0) + 1);
      lots.push({ code: `XT-M-${p2(week)}-${p2(nth)}`, source: "buy", week, nth, ts: at(week, (nth - 1) * 1.3 + 0.6), kg: buyKgs[k], costPerKg: RAW_BUY, costTotal: 0 });
    }
    // Hiệu chỉnh trạm A để giá thành BQ có trọng số của xơ tự làm đúng 170.000 đ/kg
    const selfLots = lots.filter((l) => l.source === "self");
    const aLots = selfLots.filter((l) => l.station === "A");
    const bCost = selfLots.filter((l) => l.station === "B").reduce((s, l) => s + l.costPerKg * l.kg, 0);
    const aCostRaw = aLots.reduce((s, l) => s + l.costPerKg * l.kg, 0);
    const selfCostTarget = RAW_SELF * selfKgTarget;
    const f = (selfCostTarget - bCost) / aCostRaw;
    aLots.forEach((l) => (l.costPerKg *= f));
    lots.forEach((l) => (l.costTotal = Math.round(l.costPerKg * l.kg)));
    const resid = selfCostTarget - selfLots.reduce((s, l) => s + l.costTotal, 0);
    aLots[aLots.length - 1].costTotal += resid;
    lots.sort((a, b) => a.ts.getTime() - b.ts.getTime() || a.code.localeCompare(b.code));

    const insLot = run("INSERT INTO raw_lot (code,source,station_id,supplier,ts,week,kg,cost_total,station_kwh,signer) VALUES (?,?,?,?,?,?,?,?,?,?)");
    const insLeaf = run("INSERT INTO leaf_receipt (code,station_id,farmer_id,plot_id,ts,leaf_kg,price_per_kg,amount,signer) VALUES (?,?,?,?,?,?,?,?,?)");
    const insPay = run("INSERT INTO payment (leaf_receipt_id,ts,amount,method,ref) VALUES (?,?,?,?,?)");
    const insLink = run("INSERT INTO lot_link (parent_type,parent_code,child_type,child_code,kg) VALUES (?,?,?,?,?)");
    const insGrade = run("INSERT INTO grade_result (raw_lot_id,ts,suggested_grade,grade,brightness,yellowness,dark_share,rules_version,decision,approved_by,note) VALUES (?,?,?,?,?,?,?,?,?,?,?)");
    const insAudit = run("INSERT INTO audit_log (ts,actor,action,entity,entity_code,payload) VALUES (?,?,?,?,?,?)");
    let leafNo = 0;
    const gradeOf: Record<string, Grade> = {};
    let overrideDone = false;
    for (const l of lots) {
      const stationId = l.station === "A" ? 1 : l.station === "B" ? 2 : null;
      const stationKwh = l.source === "self" ? r1(l.kg * 1.0 * (1 + noise(0.03))) : 0; // điện trạm 3.000 đ/kg ÷ 3.000 đ/kWh (bottom-up, giả định)
      const res = insLot.run(l.code, l.source, stationId, l.source === "buy" ? "Nhà cung cấp xơ thô (giả định)" : null, iso(l.ts), l.week, l.kg, l.costTotal, stationKwh,
        l.source === "self" ? `Trưởng trạm ${l.station}` : "Thủ kho nhà máy");
      l.id = Number(res.lastInsertRowid);
      // phiếu lá: 70 kg lá / kg xơ thô, 300 đ/kg lá, trả tiền ≤ 24 h
      if (l.source === "self") {
        const coopId = stationId!;
        const pool = farmersByCoop[coopId];
        const n = 6 + Math.floor(rnd() * 4);
        const leafTotal = l.kg * LEAF_KG_PER_KG_RAW;
        const w = Array.from({ length: n }, () => 0.7 + rnd() * 0.6);
        const ws = w.reduce((a, b) => a + b, 0);
        let acc = 0;
        for (let i = 0; i < n; i++) {
          leafNo++;
          const kg = i === n - 1 ? r1(leafTotal - acc) : r1((leafTotal * w[i]) / ws);
          acc += kg;
          const fm = pool[(leafNo * 7) % pool.length];
          const ts = new Date(l.ts.getTime() - (2 + i * 3) * HOUR);
          const code = `PL-${l.station}-${String(leafNo).padStart(5, "0")}`;
          const amount = Math.round(kg * LEAF_PRICE_PER_KG);
          const rr = insLeaf.run(code, stationId, fm.id, fm.plotId, iso(ts), kg, LEAF_PRICE_PER_KG, amount, `Cân trạm ${l.station}`);
          insPay.run(Number(rr.lastInsertRowid), iso(new Date(ts.getTime() + (3 + rnd() * 18) * HOUR)), amount, "VietQR (mô phỏng)", `MP${String(leafNo).padStart(6, "0")}`);
          insLink.run("leaf_receipt", code, "raw_lot", l.code, kg);
        }
      }
      // phân cấp: luật gợi ý, người duyệt
      const u = rnd();
      const target: Grade = u < 0.3 ? "A" : u < 0.85 ? "B" : "C";
      const isHero = l.station === HERO.stationCode && l.week === HERO.week && l.nth === HERO.nth;
      const isAnom = l.station === ANOMALY.stationCode && l.week === ANOMALY.week && l.nth === ANOMALY.nth;
      const g: Grade = isHero ? "A" : isAnom ? "B" : target;
      const m = g === "A"
        ? { brightness: RULES.A.brightnessMin + 5 + rnd() * 30, yellowness: 15 + rnd() * 20, darkShare: rnd() * 0.015, fiberShare: 0.6 + rnd() * 0.2 }
        : g === "B"
          ? { brightness: RULES.B.brightnessMin + 3 + rnd() * 25, yellowness: 30 + rnd() * 25, darkShare: 0.025 + rnd() * 0.03, fiberShare: 0.6 + rnd() * 0.2 }
          : { brightness: 110 + rnd() * 25, yellowness: 50 + rnd() * 20, darkShare: 0.07 + rnd() * 0.05, fiberShare: 0.6 + rnd() * 0.2 };
      const sug = gradeFromMetrics(m).grade;
      let final = sug, decision = "accept", note: string | null = null;
      if (!overrideDone && sug === "C" && l.week >= 3) {
        final = "B"; decision = "override"; note = "Ảnh chụp thiếu sáng; kiểm tra tay đạt cấp B"; overrideDone = true;
      }
      gradeOf[l.code] = final;
      const gts = iso(new Date(l.ts.getTime() + 0.5 * HOUR));
      const approver = l.source === "self" ? `Trưởng trạm ${l.station}` : "QC nhà máy";
      insGrade.run(l.id, gts, sug, final, r1(m.brightness), r1(m.yellowness), Math.round(m.darkShare * 10000) / 10000, RULES_VERSION, decision, approver, note);
      insAudit.run(gts, approver, decision === "accept" ? "grade.accept" : "grade.override", "raw_lot", l.code, JSON.stringify({ suggested: sug, final }));
    }

    // ---------- nhà máy: kiện, công đoạn, thùng cúi ----------
    type BaleCalc = { lot: Lot; code: string; ts: Date; steps: StageInput[]; anomalous: boolean; hero: boolean };
    const bales: BaleCalc[] = lots.map((l) => {
      const anomalous = l.station === ANOMALY.stationCode && l.week === ANOMALY.week && l.nth === ANOMALY.nth;
      const hero = l.station === HERO.stationCode && l.week === HERO.week && l.nth === HERO.nth;
      let cur = l.kg;
      const steps = STAGES.map((stage) => {
        const loss = anomalous && stage === ANOMALY.stage ? ANOMALY.loss : hero ? STAGE_NORM[stage] * 0.97 : STAGE_NORM[stage] * (1 + noise(0.04));
        const out = r1(cur / (1 + loss));
        const s = { stage, inKg: cur, outKg: out, wasteKg: 0 };
        cur = out;
        return s;
      });
      return { lot: l, code: l.code.replace("XT-", "KB-"), ts: new Date(l.ts.getTime() + (20 + rnd() * 20) * HOUR), steps, anomalous, hero };
    });
    // Hao hụt toàn nhà máy đúng 18%: bù phần chênh vào công đoạn chải của các kiện bình thường
    const rawKgTotal = lots.reduce((s, l) => s + l.kg, 0);
    const outTarget = rawKgTotal / (1 + LOSS);
    const normal = bales.filter((b) => !b.anomalous && !b.hero);
    const outNow = () => bales.reduce((s, b) => s + b.steps[2].outKg, 0);
    const deficit = outTarget - outNow();
    const normalOut = normal.reduce((s, b) => s + b.steps[2].outKg, 0);
    normal.forEach((b) => (b.steps[2].outKg = r1(b.steps[2].outKg + (deficit * b.steps[2].outKg) / normalOut)));
    const last = normal[normal.length - 1];
    last.steps[2].outKg += outTarget - outNow();
    for (const b of bales) for (const s of b.steps) s.wasteKg = r1((s.inKg - s.outKg) * 0.85);

    const insBale = run("INSERT INTO bale (code,plant_id,ts,week,in_kg,signer) VALUES (?,1,?,?,?,?)");
    const insStep = run("INSERT INTO process_step (bale_id,seq,stage,machine_id,ts,in_kg,out_kg,waste_kg,kwh,signer) VALUES (?,?,?,?,?,?,?,?,?,?)");
    const insCan = run("INSERT INTO sliver_can (code,bale_id,ts,kg) VALUES (?,?,?,?)");
    const insQc = run("INSERT INTO qc_result (bale_id,ts,moisture_pct,trash_pct,pass,signer) VALUES (?,?,?,?,?,?)");
    const insAlert = run("INSERT INTO alert (ts,kind,level,ref_type,ref_code,message,rule) VALUES (?,?,?,?,?,?,?)");
    const stageKwhShare: Record<StageId, number> = { lam_mem_cat: 0.25, xe_loai_tap: 0.3, chai_ghep: 0.45 };
    const cans: { code: string; week: number; kg: number; ts: Date; bale: string }[] = [];
    let chaiToggle = 0;
    let heroCan = "", heroBale = "", anomalyBale = "";
    for (const b of bales) {
      const week = Math.min(WEEKS, Math.floor((b.ts.getTime() - START.getTime()) / (7 * 24 * HOUR)) + 1);
      const res = insBale.run(b.code, iso(b.ts), week, b.lot.kg, "Trưởng ca");
      const baleId = Number(res.lastInsertRowid);
      insLink.run("raw_lot", b.lot.code, "bale", b.code, b.lot.kg);
      const outKg = b.steps[2].outKg;
      const totalKwh = outKg * KWH_PER_KG_NORM * (b.hero ? 0.96 : 0.98 + noise(0.03)); // vận hành dưới định mức 2% (giả định)
      const chaiMachine = 3 + (chaiToggle++ % 2); // M3 / M4 luân phiên
      b.steps.forEach((s, i) => {
        const machineId = s.stage === "chai_ghep" ? chaiMachine : i + 1;
        let kwh = totalKwh * stageKwhShare[s.stage];
        if (machineId === 4 && week >= MACHINE_DRIFT_FROM_WEEK) kwh *= 1.08; // máy chải 2 tốn điện hơn khi dòng trôi
        insStep.run(baleId, i + 1, s.stage, machineId, iso(new Date(b.ts.getTime() + (i + 1) * 2 * HOUR)), s.inKg, s.outKg, s.wasteKg, r1(kwh), `Trưởng ca`);
      });
      const mb = massBalance(b.steps.map((s) => ({ ...s, inKg: s.inKg })), gradeOf[b.lot.code]);
      for (const st of mb.stages) if (st.status !== "ok")
        insAlert.run(iso(new Date(b.ts.getTime() + 8 * HOUR)), "mass_balance", st.status, "bale", b.code,
          `${st.label}: hao hụt ${(st.loss * 100).toFixed(1).replace(".", ",")}% so định mức ${(st.norm * 100).toFixed(1).replace(".", ",")}%`, "excess ≥ 2 điểm → đỏ; > 0,5 điểm → vàng");
      // QC
      const trash = b.hero ? 0.7 : 0.5 + rnd() * 1.53; // ≈ 2% kiện vượt 2% tạp
      const moisture = 8 + rnd() * 2;
      const pass = trash <= 2.0 && moisture <= 11 ? 1 : 0;
      insQc.run(baleId, iso(new Date(b.ts.getTime() + 9 * HOUR)), r1(moisture), Math.round(trash * 100) / 100, pass, "QC nhà máy");
      if (!pass) insAlert.run(iso(new Date(b.ts.getTime() + 9 * HOUR)), "qc", "warn", "bale", b.code, `QC không đạt: tạp ${trash.toFixed(2).replace(".", ",")}% > 2%`, "tạp ≤ 2%, ẩm ≤ 11%");
      // thùng cúi 50 kg
      let left = outKg, n = 0;
      while (left > 0.05) {
        n++;
        const kg = left >= CAN_KG * 1.5 ? CAN_KG : left;
        const code = `TC-${b.code.slice(3)}-${p2(n)}`;
        const ts = new Date(b.ts.getTime() + 10 * HOUR);
        insCan.run(code, baleId, iso(ts), Math.round(kg * 1000) / 1000);
        insLink.run("bale", b.code, "sliver_can", code, Math.round(kg * 1000) / 1000);
        cans.push({ code, week, kg, ts, bale: b.code });
        left -= kg;
      }
      if (b.hero) { heroBale = b.code; heroCan = `TC-${b.code.slice(3)}-01`; }
      if (b.anomalous) anomalyBale = b.code;
    }

    // ---------- đơn hàng: giao theo tuần; tuần cuối còn tồn kho ----------
    const insOrder = run("INSERT INTO sales_order (code,customer_id,ts,kg,price_per_kg) VALUES (?,?,?,?,?)");
    let orderNo = 0;
    for (let w = 1; w <= WEEKS; w++) {
      const wk = cans.filter((c) => c.week === w && !(w === WEEKS && c.ts.getTime() > at(WEEKS, 3.5).getTime()));
      for (let ci = 0; ci < customers.length; ci++) {
        const part = wk.filter((_, i) => i % customers.length === ci);
        if (!part.length) continue;
        orderNo++;
        const code = `DH-${String(orderNo).padStart(4, "0")}`;
        const kg = part.reduce((s, c) => s + c.kg, 0);
        insOrder.run(code, ci + 1, iso(at(w, 6)), Math.round(kg * 1000) / 1000, PRICE);
        for (const c of part) insLink.run("sliver_can", c.code, "sales_order", code, Math.round(c.kg * 1000) / 1000);
      }
    }

    // ---------- máy: dòng điện theo giờ, máy chải 2 trôi từ tuần 7 ----------
    const insRead = run("INSERT INTO machine_reading (machine_id,ts,hour,current_a) VALUES (?,?,?,?)");
    const hours = WEEKS * 7 * 24;
    const driftStart = (MACHINE_DRIFT_FROM_WEEK - 1) * 7 * 24;
    let driftAlertHour: number | null = null;
    machines.forEach((m, mi) => {
      const series: number[] = [];
      for (let h = 0; h < hours; h++) {
        const gauss = (rnd() + rnd() + rnd() - 1.5) * 0.6; // ≈ N(0; 0,3)
        let a = m.rated * 0.8 + gauss + 0.4 * Math.sin((2 * Math.PI * h) / 24);
        if (m.code === "M4" && h >= driftStart) a += 0.012 * (h - driftStart);
        series.push(Math.round(a * 100) / 100);
        insRead.run(mi + 1, iso(new Date(START.getTime() + h * HOUR)), h, series[h]);
      }
      const det = detectAnomalies(series, { baseline: 168, z: 3, consecutive: 3 });
      if (det.firstAlertIndex !== null) {
        if (m.code === "M4") driftAlertHour = det.firstAlertIndex;
        insAlert.run(iso(new Date(START.getTime() + det.firstAlertIndex * HOUR)), "machine", "alert", "machine", m.code,
          `${m.name}: dòng điện vượt nền ${det.z[det.firstAlertIndex].toFixed(1).replace(".", ",")}σ, 3 giờ liên tiếp – kiểm tra bạc đạn/kim chải`, "|z| > 3 trong 3 giờ liên tiếp, nền = tuần 1");
      }
    });

    // ---------- cảnh báo giá xơ thô theo trạm × tuần ----------
    for (const st of stations) for (let w = 1; w <= WEEKS; w++) {
      const ls = lots.filter((l) => l.station === st.code && l.week === w);
      if (!ls.length) continue;
      const avg = ls.reduce((s, l) => s + l.costTotal, 0) / ls.reduce((s, l) => s + l.kg, 0);
      if (avg > THRESHOLDS.rawSelfMilestone) {
        const level = avg > THRESHOLDS.rawSelfSafe ? "alert" : "warn";
        insAlert.run(iso(at(w, 6.9)), "raw_cost", level, "station", st.code,
          `${st.name}: giá thành xơ thô tuần ${w} là ${Math.round(avg).toLocaleString("vi-VN")} đ/kg > ${level === "alert" ? "217.500" : "200.000"} đ/kg`,
          "> 200.000 vàng (mốc giải ngân H3); > 217.500 đỏ (NPV = 0)");
      }
    }

    // ---------- mạng lưới: KPI tuần (DứaTex từ dữ liệu; B, C giả định) ----------
    const insKpi = run("INSERT INTO plant_kpi_weekly (plant_id,week,output_t,loss,downtime,qc_pass) VALUES (?,?,?,?,?,?)");
    for (let w = 1; w <= WEEKS; w++) {
      const bs = bales.filter((b) => Math.min(WEEKS, Math.floor((b.ts.getTime() - START.getTime()) / (7 * 24 * HOUR)) + 1) === w);
      const out = bs.reduce((s, b) => s + b.steps[2].outKg, 0);
      const inn = bs.reduce((s, b) => s + b.lot.kg, 0);
      insKpi.run(1, w, out / 1000, out ? (inn - out) / out : 0, 0.02 + (w >= MACHINE_DRIFT_FROM_WEEK ? 0.01 : 0), 0.94 + rnd() * 0.04);
      insKpi.run(2, w, 6.5 + rnd(), 0.21 + noise(0.005), 0.05 + noise(0.01), 0.86 + rnd() * 0.04);
      insKpi.run(3, w, 4.5 + rnd(), 0.185 + noise(0.004), 0.03 + noise(0.005), 0.91 + rnd() * 0.03);
    }

    const meta = run("INSERT INTO meta (key,value) VALUES (?,?)");
    const summary: SeedSummary = {
      rawKgTotal, selfKg: selfKgTarget, buyKg, selfCostTotal: selfCostTarget, outKgTotal: outTarget,
      heroCan, heroBale, anomalyBale, driftMachine: "M4", driftAlertHour,
    };
    meta.run("seed", String(seed));
    meta.run("start", iso(START));
    meta.run("weeks", String(WEEKS));
    meta.run("hero_can", heroCan);
    meta.run("hero_bale", heroBale);
    meta.run("anomaly_bale", anomalyBale);
    meta.run("tariff", String(IMPLIED_TARIFF));
    // ---------- phễu bán hàng (kịch bản viết tay, không dùng prng nên không đổi dữ liệu vận hành) ----------
    seedPipeline(db, START);
    seedRecipes(db, START);
    seedTrials(db);
    meta.run("today", iso(at(WEEKS, 7)));
    run("INSERT INTO ai_interaction (ts,feature,mode,actor,input,tools,output,ms) VALUES (?,?,?,?,?,?,?,?)")
      .run(iso(at(1, 0)), "system", "seed", "hệ thống", "khởi tạo", "[]", "Nhật ký AI bắt đầu. Mọi câu trả lời của trợ lý được ghi tại đây.", 0);
    meta.run("note", "Dữ liệu mô phỏng theo thông số năm 2030 của mô hình tài chính; tên hộ, SĐT, tài khoản là dữ liệu giả.");
    insAudit.run(iso(at(1, 0)), "hệ thống", "seed", "database", "duatex", JSON.stringify({ seed, weeks: WEEKS }));
    db.exec("COMMIT");
    return summary;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export function resetDatabase(file: string, seed = SEED): SeedSummary {
  // Đường dẫn chỉ biết lúc chạy → chú thích để Turbopack không đóng gói cả dự án vào hàm serverless.
  for (const f of [file, file + "-wal", file + "-shm"]) if (fs.existsSync(/*turbopackIgnore: true*/ f)) fs.rmSync(/*turbopackIgnore: true*/ f);
  fs.mkdirSync(/*turbopackIgnore: true*/ path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  const s = generate(db, seed);
  db.close();
  return s;
}
