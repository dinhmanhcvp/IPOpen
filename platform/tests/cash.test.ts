import { describe, expect, it } from "vitest";
import { cashPlan, cashReleased, DEFAULT_TERMS, MODEL_WC_MONTHS, prevBasis, workingCapital, yearBasis } from "@/lib/calc/cash";

describe("T6 – vốn lưu động và kế hoạch tiền 13 tuần", () => {
  it("năm 2030 khớp mô hình: biến phí, VLĐ 1,5 tháng", () => {
    const b = yearBasis(2030);
    expect(b.vck).toBeCloseTo(257_040, 0);
    expect(b.modelWc).toBeCloseTo((b.vcTrieu / 12) * MODEL_WC_MONTHS, 6);
  });
  it("điều khoản mặc định cho VLĐ gần 1,5 tháng của mô hình (sai lệch < 0,2 tháng mọi năm)", () => {
    for (const y of [2027, 2028, 2029, 2030, 2031]) {
      const m = workingCapital(yearBasis(y), DEFAULT_TERMS).months;
      expect(Math.abs(m - MODEL_WC_MONTHS)).toBeLessThan(0.2);
    }
  });
  it("giảm 0,25 tháng VLĐ năm 2030 ≈ 2,6 tỷ (CONTEXT §7.7)", () => {
    expect(cashReleased(yearBasis(2030), 0.25)).toBeCloseTo(2_603, 0);
  });
  it("tiền khách bắt đầu về ở tuần 9 khi tồn kho 30 + phải thu 30 ngày", () => {
    expect(cashPlan(yearBasis(2027)).firstInWeek).toBe(9);
  });
  it("đáy tiền mặt xấp xỉ phần VLĐ tăng thêm của bước tăng quy mô", () => {
    for (const y of [2027, 2028, 2030]) {
      const b = yearBasis(y), p = prevBasis(y);
      const dwc = workingCapital(b).trieu - (p ? workingCapital(p).trieu : 0);
      const plan = cashPlan(b, DEFAULT_TERMS, p);
      expect(-plan.trough).toBeGreaterThan(dwc * 0.9);
      expect(-plan.trough).toBeLessThan(dwc * 1.15);
    }
  });
  it("khách trả nhanh hơn → đáy nông hơn; trả chậm hơn → sâu hơn", () => {
    const b = yearBasis(2028), p = prevBasis(2028);
    const base = cashPlan(b, DEFAULT_TERMS, p).trough;
    expect(cashPlan(b, { ...DEFAULT_TERMS, arDays: 15 }, p).trough).toBeGreaterThan(base);
    expect(cashPlan(b, { ...DEFAULT_TERMS, arDays: 45 }, p).trough).toBeLessThan(base);
  });
  it("năm ngoài mô hình báo lỗi", () => {
    expect(() => yearBasis(2032)).toThrow();
  });
});
