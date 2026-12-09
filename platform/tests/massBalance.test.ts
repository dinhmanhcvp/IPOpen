import { describe, expect, it } from "vitest";
import { massBalance, nominalStages, validateStages } from "@/lib/calc/massBalance";
import { STAGE_NORM, STAGES } from "@/lib/calc/constants";

describe("cân bằng khối lượng", () => {
  it("định mức 3 công đoạn nhân dồn đúng 18%", () => {
    const p = STAGES.reduce((a, s) => a * (1 + STAGE_NORM[s]), 1);
    expect(p).toBeCloseTo(1.18, 12);
  });
  it("lô chuẩn: không cảnh báo, tổng hao hụt ≈ 18%", () => {
    const r = massBalance(nominalStages(354));
    expect(r.stages.every((s) => s.status === "ok")).toBe(true);
    expect(r.totalLoss).toBeCloseTo(0.18, 2);
    expect(r.worstStage).toBeNull();
  });
  it("lô bất thường 9% ở xé – loại tạp → đỏ, đúng công đoạn", () => {
    const r = massBalance(nominalStages(354, { xe_loai_tap: 0.09 }), "B");
    const x = r.stages.find((s) => s.stage === "xe_loai_tap")!;
    expect(x.status).toBe("alert");
    expect(r.worstStage).toBe("xe_loai_tap");
    expect(r.totalLoss).toBeGreaterThan(0.2);
    expect(r.attribution.material).toBe(0);
    expect(r.attribution.machine).toBeGreaterThan(0.02);
  });
  it("vượt 1 điểm → vàng", () => {
    const r = massBalance(nominalStages(354, { lam_mem_cat: 0.06 }));
    expect(r.stages[0].status).toBe("warn");
  });
  it("xơ cấp C: một phần vượt định mức quy cho nguyên liệu", () => {
    const r = massBalance(nominalStages(354, { xe_loai_tap: 0.09 }), "C");
    expect(r.attribution.material).toBeCloseTo(0.02, 6);
    expect(r.attribution.material + r.attribution.machine).toBeCloseTo(r.totalLoss - r.totalNorm, 6);
  });
  it("từ chối số liệu sai", () => {
    const s = nominalStages(354);
    expect(validateStages([{ ...s[0], outKg: 400 }, s[1], s[2]]).length).toBeGreaterThan(0);
    expect(validateStages([s[0], { ...s[1], inKg: 100 }, s[2]]).some((e) => e.includes("không khớp"))).toBe(true);
    expect(validateStages([s[1], s[0], s[2]]).some((e) => e.includes("thứ tự"))).toBe(true);
    expect(() => massBalance([s[0]])).toThrow();
  });
});
