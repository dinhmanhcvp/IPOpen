import { beforeAll, describe, expect, it } from "vitest";
import { createDb, type DB } from "@/lib/db/client";
import { generate, type SeedSummary } from "@/lib/db/seed";
import { APPEND_ONLY_TABLES } from "@/lib/db/schema";
import { actualKpi, ancestry, baleDetail, publicLotProfile, stationWeeklyCost, machineSeries, networkKpi } from "@/lib/db/queries";
import { benchmark } from "@/lib/calc/network";

let db: DB;
let s: SeedSummary;
const q = <T = Record<string, number>>(sql: string, ...p: (string | number)[]) => db.prepare(sql).get(...p) as T;

beforeAll(() => {
  db = createDb();
  s = generate(db);
});

describe("dữ liệu mẫu bám mô hình tài chính", () => {
  it("cây KPI thực tế 8 tuần ra 84.860 đ/kg (±1 đ)", () => {
    const k = actualKpi(db);
    expect(Math.abs(k.tree.grossMargin - 84_860)).toBeLessThan(1);
    expect(k.params.price).toBe(338_000);
    expect(k.params.rawBuy).toBe(260_000);
    expect(k.params.rawSelf).toBeCloseTo(170_000, 6);
    expect(k.params.selfShare).toBeCloseTo(0.6, 9);
    expect(k.params.loss).toBeCloseTo(0.18, 6);
  });
  it("sản lượng ≈ kế hoạch 2030 (486 t/năm), không kích cảnh báo cấp nhà máy", () => {
    const k = actualKpi(db);
    expect(k.volumeShareOfPlan).toBeGreaterThan(0.98);
    expect(k.volumeShareOfPlan).toBeLessThan(1.02);
    expect(k.alerts.filter((a) => a.level !== "ok").map((a) => a.key)).toEqual([]);
  });
  it("điện/kg quanh định mức 5.021 đ/kg (±3%)", () => {
    const k = actualKpi(db);
    expect(Math.abs(k.powerCostPerKg / 5021 - 1)).toBeLessThan(0.03);
  });
  it("tất định: chạy lại cùng seed ra cùng dữ liệu", () => {
    const db2 = createDb();
    const s2 = generate(db2);
    expect(s2).toEqual(s);
    const h = (d: DB) => JSON.stringify(d.prepare("SELECT code,kg,cost_total FROM raw_lot ORDER BY code").all());
    expect(h(db2)).toBe(h(db));
  });
});

describe("kịch bản cố ý cho demo", () => {
  it("trạm A rẻ, trạm B vượt 200.000 đ/kg từ tuần 5", () => {
    const rows = stationWeeklyCost(db);
    const B = rows.filter((r) => r.station === "B");
    expect(B.filter((r) => r.week < 5).every((r) => r.costPerKg < 200_000)).toBe(true);
    expect(B.filter((r) => r.week >= 5).every((r) => r.costPerKg > 200_000)).toBe(true);
    expect(rows.filter((r) => r.station === "A").every((r) => r.costPerKg < 160_000)).toBe(true);
    const aShare = rows.filter((r) => r.station === "A").reduce((t, r) => t + r.kg, 0) / s.selfKg;
    expect(aShare).toBeCloseTo(0.7, 1);
  });
  it("cảnh báo giá xơ thô đúng 4 tuần của trạm B", () => {
    const a = db.prepare("SELECT ref_code FROM alert WHERE kind='raw_cost'").all() as { ref_code: string }[];
    expect(a.length).toBe(4);
    expect(a.every((x) => x.ref_code === "B")).toBe(true);
  });
  it("đúng một lô báo đỏ cân bằng khối lượng, ở công đoạn Xé – loại tạp", () => {
    const a = db.prepare("SELECT ref_code,message,level FROM alert WHERE kind='mass_balance'").all() as { ref_code: string; message: string; level: string }[];
    expect(a.filter((x) => x.level === "alert").map((x) => x.ref_code)).toEqual([s.anomalyBale]);
    expect(a.filter((x) => x.level === "warn")).toEqual([]);
    const d = baleDetail(db, s.anomalyBale)!;
    expect(d.balance.worstStage).toBe("xe_loai_tap");
    expect(d.balance.attribution.machine).toBeGreaterThan(0.02);
  });
  it("chỉ máy chải 2 báo bất thường, trong tuần 7", () => {
    const a = db.prepare("SELECT ref_code FROM alert WHERE kind='machine'").all() as { ref_code: string }[];
    expect(a.map((x) => x.ref_code)).toEqual(["M4"]);
    expect(s.driftAlertHour!).toBeGreaterThanOrEqual(6 * 168);
    expect(s.driftAlertHour!).toBeLessThan(7 * 168);
    expect(machineSeries(db, "M4")!.points.length).toBe((8 * 168) / 6);
  });
  it("QC không đạt ít (≤ 5% kiện)", () => {
    const r = q("SELECT AVG(pass) p FROM qc_result");
    expect(r.p).toBeGreaterThanOrEqual(0.95);
  });
  it("có đúng một quyết định người duyệt sửa gợi ý của luật, và có nhật ký", () => {
    expect(q("SELECT COUNT(*) n FROM grade_result WHERE decision='override'").n).toBe(1);
    expect(q("SELECT COUNT(*) n FROM audit_log WHERE action='grade.override'").n).toBe(1);
    expect(q("SELECT COUNT(*) n FROM grade_result").n).toBe(q("SELECT COUNT(*) n FROM audit_log WHERE action LIKE 'grade.%'").n);
  });
});

describe("phả hệ và tính toàn vẹn", () => {
  it("mỗi lô tự làm có phiếu lá đúng 70 kg lá/kg xơ, 300 đ/kg, đã trả ≤ 24 h", () => {
    const r = db.prepare(`SELECT r.code, r.kg, SUM(ll.kg) leaf FROM raw_lot r JOIN lot_link ll ON ll.child_code=r.code AND ll.parent_type='leaf_receipt' GROUP BY r.code`).all() as { kg: number; leaf: number }[];
    expect(r.length).toBe(60);
    r.forEach((x) => expect(Math.abs(x.leaf / x.kg - 70)).toBeLessThan(0.01));
    expect(q("SELECT COUNT(*) n FROM leaf_receipt WHERE price_per_kg<>300").n).toBe(0);
    const late = q(`SELECT COUNT(*) n FROM payment p JOIN leaf_receipt l ON l.id=p.leaf_receipt_id WHERE (julianday(p.ts)-julianday(l.ts))*24 > 24 OR p.amount<>l.amount`);
    expect(late.n).toBe(0);
  });
  it("khối lượng thùng cúi cộng lại bằng ra của kiện; vào kiện bằng lô xơ thô", () => {
    const bad = q(`SELECT COUNT(*) n FROM bale b JOIN process_step ps ON ps.bale_id=b.id AND ps.seq=3
      WHERE ABS(ps.out_kg - (SELECT SUM(kg) FROM sliver_can c WHERE c.bale_id=b.id)) > 0.01`);
    expect(bad.n).toBe(0);
    expect(q(`SELECT COUNT(*) n FROM bale b JOIN lot_link ll ON ll.child_code=b.code JOIN raw_lot r ON r.code=ll.parent_code WHERE r.kg<>b.in_kg`).n).toBe(0);
    expect(q(`SELECT COUNT(*) n FROM process_step a JOIN process_step b2 ON a.bale_id=b2.bale_id AND b2.seq=a.seq+1 WHERE ABS(a.out_kg-b2.in_kg)>1e-9`).n).toBe(0);
  });
  it("truy ngược thùng cúi → kiện → lô xơ thô → phiếu lá", () => {
    const a = ancestry(db, s.heroCan);
    expect(a[0].parent_type).toBe("bale");
    expect(a[1].parent_type).toBe("raw_lot");
    expect(a.filter((x) => x.parent_type === "leaf_receipt").length).toBeGreaterThan(5);
  });
  it("đơn hàng chỉ gồm thùng đã đóng, giá 338.000", () => {
    expect(q("SELECT COUNT(*) n FROM sales_order WHERE price_per_kg<>338000").n).toBe(0);
    expect(q("SELECT COUNT(*) n FROM lot_link WHERE child_type='sales_order' AND parent_code NOT IN (SELECT code FROM sliver_can)").n).toBe(0);
    const sold = q("SELECT SUM(kg) kg FROM sales_order").kg, made = q("SELECT SUM(kg) kg FROM sliver_can").kg;
    expect(sold).toBeLessThan(made);
    expect(sold / made).toBeGreaterThan(0.9);
  });
  it("bản ghi append-only: UPDATE/DELETE bị chặn ở mọi bảng sản xuất", () => {
    db.prepare("INSERT INTO alert_ack (alert_id,ts,actor,action) VALUES (1,'2026-12-01','test','ack')").run();
    for (const t of APPEND_ONLY_TABLES) expect(q(`SELECT COUNT(*) n FROM ${t}`).n, t).toBeGreaterThan(0);
    for (const t of APPEND_ONLY_TABLES) {
      expect(() => db.exec(`UPDATE ${t} SET rowid = rowid WHERE 1=0 OR 1=1`), t).toThrow(/append-only/);
      expect(() => db.exec(`DELETE FROM ${t}`), t).toThrow(/append-only/);
    }
  });
  it("sửa số cân = thêm bản ghi mới thay thế (supersedes), bản cũ vẫn còn", () => {
    const old = db.prepare("SELECT * FROM process_step WHERE seq=1 ORDER BY id LIMIT 1").get() as Record<string, number | string>;
    db.prepare("INSERT INTO process_step (bale_id,seq,stage,machine_id,ts,in_kg,out_kg,waste_kg,kwh,signer,supersedes) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
      .run(old.bale_id, 1, old.stage, old.machine_id, String(old.ts), old.in_kg, old.out_kg, old.waste_kg, old.kwh, "Trưởng ca (sửa)", old.id);
    const code = (db.prepare("SELECT code FROM bale WHERE id=?").get(old.bale_id) as { code: string }).code;
    const d = baleDetail(db, code)!;
    expect(d.steps.length).toBe(3);
    expect(d.steps[0].signer).toBe("Trưởng ca (sửa)");
    expect(q("SELECT COUNT(*) n FROM process_step WHERE id=?", Number(old.id)).n).toBe(1);
  });
});

describe("hồ sơ lô công khai", () => {
  it("chỉ có HTX và vùng – không lộ tên hộ, SĐT, tài khoản, giá thành", () => {
    const p = publicLotProfile(db, s.heroCan)!;
    const json = JSON.stringify(p);
    expect(p.origin.cooperative).toContain("HTX");
    expect(p.origin.region).toBe("Tam Điệp, Ninh Bình");
    expect(json).not.toMatch(/\(giả\)|0900\d|DEMO\d|cost|giá thành/);
    const names = db.prepare("SELECT name FROM farmer").all() as { name: string }[];
    names.forEach((n) => expect(json).not.toContain(n.name));
  });
  it("không tự nhận DPP; ghi đúng tình trạng đơn sáng chế", () => {
    const p = publicLotProfile(db, s.heroCan)!;
    expect(p.note).toContain("Gói dữ liệu lô");
    expect(p.note).toContain("không tự mang DPP");
    expect(p.process.technology).toContain("đang thẩm định nội dung");
    expect(JSON.stringify(p)).not.toContain("đã cấp bằng");
  });
  it("lô trình diễn: cấp A, đạt QC, mọi công đoạn trong định mức, nước chế biến 0", () => {
    const p = publicLotProfile(db, s.heroCan)!;
    expect(p.rawLot.grade).toBe("A");
    expect(p.qc!.pass).toBe(true);
    expect(p.process.stages.every((x) => x.status === "ok")).toBe(true);
    expect(p.environment.waterM3PerT).toBe(0);
    // điện nhà máy ≈ 1,6 kWh/kg + điện trạm ≈ 1,18 kWh/kg cúi, × 0,66 → ≈ 1.800 kg/t (khác xa 246 của VietFiber – cần thẩm định)
    expect(p.environment.kgCo2PerT).toBeGreaterThan(1500);
    expect(p.environment.kgCo2PerT).toBeLessThan(2100);
    expect(p.shipped).toBeNull(); // lô tuần 8 còn trong kho để demo quét
  });
  it("mã không tồn tại → null", () => expect(publicLotProfile(db, "TC-KHONG-CO")).toBeNull());
});

describe("mạng lưới", () => {
  it("DứaTex tốt hơn trung vị về hao hụt; nhà máy B bị gắn cờ", () => {
    const n = networkKpi(db);
    expect(n.length).toBe(3);
    const b = benchmark(n.map((x) => ({ plantId: x.code, outputT: x.output_t, loss: x.loss, downtime: x.downtime, qcPass: x.qc_pass })), "DTX");
    expect(b[0].metrics.loss.rank).toBe(1);
    expect(b[1].metrics.loss.flag).toBe(true);
    expect(n[0].output_t).toBeCloseTo(s.outKgTotal / 1000, 0);
  });
});
