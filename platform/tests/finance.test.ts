import { describe, expect, it } from "vitest";
import golden from "@/data/model_golden.json";
import { irr, npv, run, solveNpvZero, type RunArgs } from "@/lib/calc/finance";

type Scenario = { kwargs: Record<string, number>; years: Record<string, number>[]; cf: number[]; irr: number | null; npv: number; payback: number | null };
const scenarios = (golden as unknown as { scenarios: Record<string, Scenario> }).scenarios;
const map: Record<string, keyof RunArgs> = { price: "price", raw_self: "rawSelf", raw_buy: "rawBuy", util_mult: "utilMult", loss: "loss", self_share_mult: "selfShareMult" };
const toArgs = (kw: Record<string, number>): RunArgs => Object.fromEntries(Object.entries(kw).map(([k, v]) => { if (!map[k]) throw new Error(k); return [map[k], v]; }));

describe("finance.run khớp model/financial_model.py (golden)", () => {
  for (const [name, s] of Object.entries(scenarios)) {
    it(`kịch bản ${name}`, () => {
      const r = run(toArgs(s.kwargs));
      expect(r.cf.length).toBe(s.cf.length);
      r.cf.forEach((v, i) => expect(Math.abs(v - s.cf[i])).toBeLessThan(0.01));
      for (let i = 0; i < s.years.length; i++)
        for (const k of Object.keys(s.years[i])) expect(Math.abs((r.years[i] as Record<string, number>)[k] - s.years[i][k]), `${name} ${k} ${i}`).toBeLessThan(0.01);
      expect(Math.abs(r.npv - s.npv)).toBeLessThan(0.5);
      if (s.irr === null) expect(r.irr).toBeNull();
      else expect(Math.abs(r.irr! - s.irr)).toBeLessThan(1e-4);
      if (s.payback === null) expect(r.payback).toBeNull();
      else expect(Math.abs(r.payback! - s.payback)).toBeLessThan(1e-3);
    });
  }
  it("số chính trong thuyết minh", () => {
    const r = run();
    expect(Math.round(r.npv)).toBe(33_447);
    expect(Math.round(r.irr! * 1000) / 10).toBe(54.4);
    expect(r.payback!).toBeCloseTo(2.87, 2);
  });
});

describe("ngưỡng NPV = 0", () => {
  it("giá bán ≈ 304.400 đ/kg", () => {
    const x = solveNpvZero((price) => ({ price }), 250_000, 338_000);
    expect(Math.abs(x - 304_424)).toBeLessThan(5);
    expect(Math.round(x / 100) * 100).toBe(304_400);
  });
  it("xơ thô tự làm ≈ 217.500 đ/kg", () => {
    const x = solveNpvZero((rawSelf) => ({ rawSelf }), 170_000, 260_000);
    expect(Math.round(x / 100) * 100).toBe(217_500);
  });
  it("sản lượng ≈ 48% kế hoạch", () => {
    const x = solveNpvZero((utilMult) => ({ utilMult }), 0.2, 1);
    expect(Math.round(x * 100)).toBe(48);
  });
});

describe("npv/irr cơ bản", () => {
  it("irr của dòng tiền đã biết", () => {
    expect(irr([-100, 110])!).toBeCloseTo(0.1, 6);
    expect(npv(0.1, [-100, 110])).toBeCloseTo(0, 6);
  });
  it("không đổi dấu → null", () => {
    expect(irr([-1, -2, -3])).toBeNull();
  });
});
