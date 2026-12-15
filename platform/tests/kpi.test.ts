import { describe, expect, it } from "vitest";
import { defaultParams, evaluateAlerts, kpiTree } from "@/lib/calc/kpi";
import { THRESHOLDS } from "@/lib/calc/constants";

describe("cây KPI số dư đảm phí/kg", () => {
  it("2029–2031 ra đúng 84.860 đ/kg (24,8%)", () => {
    for (const y of [2029, 2030, 2031] as const) {
      const t = kpiTree(defaultParams(y));
      expect(t.grossMargin).toBeCloseTo(84_860, 6);
      expect(t.grossMarginPct).toBeCloseTo(0.248, 3);
    }
  });
  it("2027 = 41.200 và 2028 = 74.240", () => {
    expect(kpiTree(defaultParams(2027)).grossMargin).toBeCloseTo(41_200, 6);
    expect(kpiTree(defaultParams(2028)).grossMargin).toBeCloseTo(74_240, 6);
  });
  it("các nhánh cộng lại đúng", () => {
    const t = kpiTree(defaultParams(2030));
    expect(t.rawAvg).toBe(206_000);
    expect(t.rawWithLoss).toBeCloseTo(243_080, 6);
    expect(t.revenue - t.rawAvg - t.lossCost - t.processing).toBeCloseTo(t.grossMargin, 6);
  });
  it("mua toàn bộ xơ thô làm biên chỉ còn ~21.140 đ/kg", () => {
    expect(kpiTree({ ...defaultParams(2030), selfShare: 0 }).grossMargin).toBeCloseTo(21_140, 6);
  });
});

describe("ngưỡng cảnh báo – kiểm tra biên", () => {
  const base = { price: 338_000, rawSelf: 170_000, selfShare: 0.6, plannedSelfShare: 0.6, loss: 0.18, powerCostPerKg: 5_000, volumeShareOfPlan: 1 };
  const lvl = (o: Partial<typeof base>, key: string) => evaluateAlerts({ ...base, ...o }).find((a) => a.key === key)!.level;
  it("kịch bản gốc không có cảnh báo", () => {
    expect(evaluateAlerts(base).every((a) => a.level === "ok")).toBe(true);
  });
  it("giá: 304.400 chưa báo, 304.399 báo đỏ", () => {
    expect(lvl({ price: THRESHOLDS.priceFloor }, "price")).toBe("ok");
    expect(lvl({ price: THRESHOLDS.priceFloor - 1 }, "price")).toBe("alert");
  });
  it("xơ thô tự làm: 200.000 ok, 200.001 vàng, 217.501 đỏ", () => {
    expect(lvl({ rawSelf: 200_000 }, "rawSelf")).toBe("ok");
    expect(lvl({ rawSelf: 200_001 }, "rawSelf")).toBe("warn");
    expect(lvl({ rawSelf: 217_500 }, "rawSelf")).toBe("warn");
    expect(lvl({ rawSelf: 217_501 }, "rawSelf")).toBe("alert");
  });
  it("tỷ lệ tự làm thấp hơn kế hoạch đúng 10 điểm chưa báo, hơn thì báo", () => {
    expect(lvl({ selfShare: 0.5 }, "selfShare")).toBe("ok");
    expect(lvl({ selfShare: 0.49 }, "selfShare")).toBe("warn");
  });
  it("hao hụt, điện, sản lượng", () => {
    expect(lvl({ loss: 0.18 }, "loss")).toBe("ok");
    expect(lvl({ loss: 0.181 }, "loss")).toBe("warn");
    expect(lvl({ powerCostPerKg: 5_021 }, "power")).toBe("ok");
    expect(lvl({ powerCostPerKg: 5_022 }, "power")).toBe("warn");
    expect(lvl({ volumeShareOfPlan: 0.48 }, "volume")).toBe("ok");
    expect(lvl({ volumeShareOfPlan: 0.47 }, "volume")).toBe("alert");
  });
});
