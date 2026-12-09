import { describe, expect, it } from "vitest";
import { lotFootprint } from "@/lib/calc/co2";
import { gradeFromMetrics, gradeImage, measure, BACKGROUND_RGB } from "@/lib/calc/grading";
import { detectAnomalies, powerCostPerKg } from "@/lib/calc/anomaly";
import { mulberry32 } from "@/lib/calc/prng";
import { buildVietQR, crc16, parseTLV } from "@/lib/calc/vietqr";
import { benchmark } from "@/lib/calc/network";
import { IMPLIED_TARIFF, KWH_PER_KG_NORM, LEAF_PRICE_PER_KG } from "@/lib/calc/constants";

describe("CO₂ và nước theo lô", () => {
  it("tính đúng từng thành phần", () => {
    const r = lotFootprint({ outKg: 300, factoryKwh: 500, stationKwh: 50, transportKm: 40, transportKg: 354 });
    expect(r.breakdown.factory).toBeCloseTo(330, 6);
    expect(r.breakdown.station).toBeCloseTo(33, 6);
    expect(r.breakdown.transport).toBeCloseTo(0.354 * 40 * 0.1, 6);
    expect(r.kgCo2PerT).toBeCloseTo(r.kgCo2 / 0.3, 6);
    expect(r.waterM3).toBe(0);
    expect(r.cottonWaterM3).toBeCloseTo(2676, 6);
  });
  it("định mức điện ≈ 1,674 kWh/kg, giá điện suy ra ≈ 3.000 đ/kWh", () => {
    expect(KWH_PER_KG_NORM).toBeCloseTo(1.6736, 4);
    expect(Math.round(IMPLIED_TARIFF)).toBe(3000);
    expect(powerCostPerKg(KWH_PER_KG_NORM * 300, 300, IMPLIED_TARIFF)).toBeCloseTo(5021, 6);
  });
  it("giá lá suy ra 300 đ/kg", () => expect(LEAF_PRICE_PER_KG).toBe(300));
  it("từ chối số âm", () => expect(() => lotFootprint({ outKg: 1, factoryKwh: -1, stationKwh: 0, transportKm: 0, transportKg: 0 })).toThrow());
});

const img = (n: number, px: (i: number) => [number, number, number]) => {
  const a = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) { const [r, g, b] = px(i); a.set([r, g, b, 255], i * 4); }
  return a;
};

describe("phân cấp xơ thô v0 (luật)", () => {
  it("xơ trắng sạch → A", () => expect(gradeImage(img(1000, () => [225, 222, 205])).grade).toBe("A"));
  it("ngả vàng vừa, ít tạp → B", () => {
    const r = gradeImage(img(1000, (i) => (i % 25 === 0 ? [40, 35, 30] : [200, 180, 140])));
    expect(r.grade).toBe("B");
  });
  it("nhiều tạp tối → C, nêu lý do", () => {
    const r = gradeImage(img(1000, (i) => (i % 5 === 0 ? [30, 30, 20] : [210, 200, 180])));
    expect(r.grade).toBe("C");
    expect(r.decisive).toBe("darkShare");
    expect(r.reasons.join(" ")).toContain("Tạp");
  });
  it("điểm ảnh nền chuẩn bị loại khỏi phép đo", () => {
    const m = measure(img(1000, (i) => (i < 500 ? BACKGROUND_RGB : [225, 222, 205])));
    expect(m.fiberShare).toBeCloseTo(0.5, 6);
    expect(m.brightness).toBeGreaterThan(200);
  });
  it("ảnh không có xơ → yêu cầu chụp lại", () => {
    const r = gradeImage(img(100, () => BACKGROUND_RGB));
    expect(r.grade).toBe("C");
    expect(r.decisive).toBe("fiberShare");
  });
  it("biên ngưỡng A", () => {
    expect(gradeFromMetrics({ brightness: 175, yellowness: 40, darkShare: 0.02, fiberShare: 1 }).grade).toBe("A");
    expect(gradeFromMetrics({ brightness: 174.9, yellowness: 40, darkShare: 0.02, fiberShare: 1 }).grade).toBe("B");
  });
});

describe("phát hiện bất thường", () => {
  const rnd = mulberry32(7);
  const base = Array.from({ length: 100 }, () => 20 + (rnd() - 0.5));
  it("không báo khi chuỗi ổn định", () => expect(detectAnomalies(base).firstAlertIndex).toBeNull());
  it("báo khi dòng điện trôi lên liên tục", () => {
    const s = base.map((x, i) => (i >= 70 ? x + 0.2 * (i - 69) : x));
    const r = detectAnomalies(s);
    expect(r.firstAlertIndex).not.toBeNull();
    expect(r.firstAlertIndex!).toBeGreaterThanOrEqual(70);
  });
  it("một điểm nhọn đơn lẻ không báo", () => {
    const s = [...base]; s[80] = 40;
    expect(detectAnomalies(s).firstAlertIndex).toBeNull();
  });
});

describe("prng", () => {
  it("cùng seed cùng dãy", () => {
    const a = mulberry32(42), b = mulberry32(42);
    for (let i = 0; i < 10; i++) expect(a()).toBe(b());
  });
  it("trong [0,1)", () => {
    const r = mulberry32(1);
    for (let i = 0; i < 1000; i++) { const x = r(); expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(1); }
  });
});

describe("VietQR (mô phỏng)", () => {
  it("CRC16-CCITT-FALSE vector chuẩn", () => expect(crc16("123456789")).toBe("29B1"));
  it("chuỗi hợp lệ, CRC tự kiểm", () => {
    const s = buildVietQR({ bankBin: "970436", account: "0011000123456", amount: 106200, message: "Tiền lá lô Đồng Giao" });
    const t = parseTLV(s);
    expect(t["00"]).toBe("01");
    expect(t["53"]).toBe("704");
    expect(t["54"]).toBe("106200");
    expect(t["58"]).toBe("VN");
    expect(parseTLV(t["62"])["08"]).toBe("Tien la lo Dong Giao");
    expect(parseTLV(t["38"])["00"]).toBe("A000000727");
    expect(crc16(s.slice(0, -4))).toBe(s.slice(-4));
  });
  it("từ chối số tiền lẻ hoặc BIN sai", () => {
    expect(() => buildVietQR({ bankBin: "97", account: "123456", amount: 1, message: "" })).toThrow();
    expect(() => buildVietQR({ bankBin: "970436", account: "123456", amount: 1.5, message: "" })).toThrow();
  });
});

describe("benchmark mạng lưới ẩn danh", () => {
  const plants = [
    { plantId: "DứaTex", outputT: 40, loss: 0.175, downtime: 0.02, qcPass: 0.95 },
    { plantId: "p2", outputT: 30, loss: 0.21, downtime: 0.05, qcPass: 0.88 },
    { plantId: "p3", outputT: 20, loss: 0.19, downtime: 0.03, qcPass: 0.92 },
  ];
  it("ẩn tên nhà máy khác", () => {
    const b = benchmark(plants, "DứaTex");
    expect(b.map((x) => x.alias)).toEqual(["DứaTex", "Nhà máy B", "Nhà máy C"]);
  });
  it("xếp hạng và gắn cờ lệch định mức", () => {
    const b = benchmark(plants, "DứaTex");
    expect(b[0].metrics.loss.rank).toBe(1);
    expect(b[1].metrics.loss.flag).toBe(true);
    expect(b[1].metrics.qcPass.flag).toBe(true);
    expect(b[0].metrics.loss.median).toBeCloseTo(0.19, 9);
  });
});
