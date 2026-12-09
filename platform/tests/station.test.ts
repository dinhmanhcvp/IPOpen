import { beforeEach, describe, expect, it } from "vitest";
import { createDb, type DB } from "@/lib/db/client";
import { generate } from "@/lib/db/seed";
import { createStationLot, validateStationLot, type StationLotInput } from "@/lib/db/station";
import { actualKpi } from "@/lib/db/queries";

let db: DB;
beforeEach(() => { db = createDb(); generate(db); });
const farmerA = () => db.prepare("SELECT f.id, p.id plotId FROM farmer f JOIN plot p ON p.farmer_id=f.id WHERE f.coop_id=1 LIMIT 1").get() as { id: number; plotId: number };
const input = (o: Partial<StationLotInput> = {}): StationLotInput => {
  const f = farmerA();
  return {
    code: "XT-A-D0001", station: "A", ts: "2026-12-17T08:00:00+07:00", rawKg: 300, signer: "Trưởng trạm A",
    leaves: [{ farmerId: f.id, plotId: f.plotId, leafKg: 21_000, ts: "2026-12-17T06:00:00+07:00" }],
    grade: { suggested: "A", final: "A", brightness: 210, yellowness: 20, darkShare: 0.01 }, ...o,
  };
};

describe("tạo lô từ ứng dụng trạm", () => {
  it("tạo lô, phiếu lá, phả hệ, phân cấp, nhật ký", () => {
    const r = createStationLot(db, input());
    expect(r.ok && r.created).toBe(true);
    if (!r.ok) return;
    expect(r.costPerKgEstimate).toBeLessThan(160_000);
    expect(r.leafCodes).toEqual(["PL-A-D0001-01"]);
    expect((db.prepare("SELECT amount FROM leaf_receipt WHERE code='PL-A-D0001-01'").get() as { amount: number }).amount).toBe(6_300_000);
    expect((db.prepare("SELECT COUNT(*) n FROM audit_log WHERE entity_code='XT-A-D0001'").get() as { n: number }).n).toBe(2);
  });
  it("đồng bộ lại cùng mã không tạo bản trùng", () => {
    createStationLot(db, input());
    const r2 = createStationLot(db, input());
    expect(r2.ok && !r2.created).toBe(true);
    expect((db.prepare("SELECT COUNT(*) n FROM raw_lot WHERE code='XT-A-D0001'").get() as { n: number }).n).toBe(1);
  });
  it("lô demo mới không làm lệch KPI 8 tuần", () => {
    createStationLot(db, input());
    expect(Math.abs(actualKpi(db, [1, 8]).tree.grossMargin - 84_860)).toBeLessThan(1);
  });
  it("sửa cấp phải có lý do và ghi override", () => {
    expect(validateStationLot(input({ grade: { suggested: "C", final: "B", brightness: 150, yellowness: 50, darkShare: 0.07 } }))).toContain("Sửa cấp so với gợi ý phải ghi lý do");
    const r = createStationLot(db, input({ grade: { suggested: "C", final: "B", brightness: 150, yellowness: 50, darkShare: 0.07, note: "Ảnh thiếu sáng" } }));
    expect(r.ok).toBe(true);
    expect((db.prepare("SELECT decision FROM grade_result ORDER BY id DESC LIMIT 1").get() as { decision: string }).decision).toBe("override");
  });
  it("từ chối số liệu bất thường", () => {
    expect(validateStationLot(input({ rawKg: 300, leaves: [{ ...input().leaves[0], leafKg: 5_000 }] })).join()).toContain("Tỷ lệ lá/xơ");
    expect(validateStationLot(input({ code: "abc" }))).toContain("Mã lô không hợp lệ");
    expect(validateStationLot(input({ rawKg: -1 })).length).toBeGreaterThan(0);
  });
  it("từ chối hộ không thuộc HTX của trạm", () => {
    const fB = db.prepare("SELECT f.id, p.id plotId FROM farmer f JOIN plot p ON p.farmer_id=f.id WHERE f.coop_id=2 LIMIT 1").get() as { id: number; plotId: number };
    const r = createStationLot(db, input({ leaves: [{ farmerId: fB.id, plotId: fB.plotId, leafKg: 21_000, ts: "2026-12-17T06:00:00+07:00" }] }));
    expect(r.ok).toBe(false);
  });
});
