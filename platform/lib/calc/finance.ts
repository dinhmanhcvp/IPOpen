/**
 * Bản TypeScript của run() trong model/financial_model.py – để thanh trượt chạy độ nhạy ngay trên trình duyệt.
 * Test tests/finance.test.ts đối chiếu với data/model_golden.json (xuất từ Python).
 */
export type RunArgs = { price?: number; rawSelf?: number; rawBuy?: number; utilMult?: number; loss?: number; selfShareMult?: number };
export type YearRow = { y: number; t: number; rev: number; vc: number; vck: number; gp: number; fixed: number; ebitda: number; dep: number; ebit: number; tax: number; ni: number; wc: number; dwc: number; capex: number; fcf: number };
export type RunResult = { years: YearRow[]; cf: number[]; cum: number[]; irr: number | null; npv: number; payback: number | null };

const Y = [2027, 2028, 2029, 2030, 2031];

export function run({ price = 338000, rawSelf = 170000, rawBuy = 260000, utilMult = 1, loss = 0.18, selfShareMult = 1 }: RunArgs = {}): RunResult {
  const vol = [96, 540 * 0.6 * utilMult, 540 * 0.8 * utilMult, 540 * 0.9 * utilMult, 540 * 0.9 * utilMult];
  const ss = [0.5, 0.5, 0.6, 0.6, 0.6].map((s) => Math.min(1, s * selfShareMult));
  const waste = 3900;
  const otherv = [47000, 13960, 13960, 13960, 13960];
  const fixed = [1800, 3840, 3840, 3840, 3840]; // triệu đồng
  const stCapex = [1500, 1000, 1000, 0, 0];
  const plant = [25000, 0, 0, 0, 0];
  const depPlant = [0, 2500, 2500, 2500, 2500];
  const depSt = stCapex.map((_, i) => stCapex.slice(0, i + 1).reduce((a, b) => a + b, 0) / 5);
  const years: YearRow[] = [];
  const cf: number[] = [];
  let wcPrev = 0;
  for (let i = 0; i < 5; i++) {
    const q = vol[i] * 1000;
    const raw = (1 - ss[i]) * rawBuy + ss[i] * rawSelf;
    const vck = raw * (1 + loss) + otherv[i];
    const rev = (q * (price + waste)) / 1e6;
    const vc = (q * vck) / 1e6;
    const gp = rev - vc;
    const ebitda = gp - fixed[i];
    const dep = depPlant[i] + depSt[i];
    const ebit = ebitda - dep;
    const tax = Math.max(0, ebit) * 0.2;
    const ni = ebit - tax;
    const wc = (vc / 12) * 1.5;
    const dwc = wc - wcPrev;
    wcPrev = wc;
    const capex = stCapex[i] + plant[i];
    const fcf = ni + dep - dwc - capex;
    cf.push(fcf);
    years.push({ y: Y[i], t: vol[i], rev, vc, vck, gp, fixed: fixed[i], ebitda, dep, ebit, tax, ni, wc, dwc, capex, fcf });
  }
  const cum: number[] = [];
  cf.reduce((a, c) => (cum.push(a + c), a + c), 0);
  let payback: number | null = null;
  for (let i = 0; i < cum.length; i++) {
    if (cum[i] >= 0) { payback = i > 0 ? i + -cum[i - 1] / cf[i] : 0; break; }
  }
  return { years, cf, cum, irr: irr(cf), npv: npv(0.12, cf), payback };
}

/** Giống npf.npv(rate, [0] + cf): dòng tiền cuối năm. */
export function npv(rate: number, cf: number[]): number {
  return cf.reduce((s, c, i) => s + c / (1 + rate) ** (i + 1), 0);
}

/** IRR của chuỗi cf (cf[0] tại t=0, như npf.irr). Chia đôi trên (-0.99, 10]; null nếu không có nghiệm. */
export function irr(cf: number[]): number | null {
  const f = (r: number) => cf.reduce((s, c, i) => s + c / (1 + r) ** i, 0);
  let lo = -0.99, hi = 10;
  let flo = f(lo), fhi = f(hi);
  if (Number.isNaN(flo) || Number.isNaN(fhi) || flo * fhi > 0) return null;
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2, fm = f(mid);
    if (Math.abs(fm) < 1e-9) return mid;
    if (flo * fm < 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
  }
  return (lo + hi) / 2;
}

/** Tìm giá trị x sao cho NPV(x) = 0 bằng chia đôi – dùng để kiểm ngưỡng an toàn. */
export function solveNpvZero(make: (x: number) => RunArgs, lo: number, hi: number): number {
  let a = lo, b = hi;
  const g = (x: number) => run(make(x)).npv;
  for (let k = 0; k < 100; k++) {
    const m = (a + b) / 2;
    if (g(a) * g(m) <= 0) b = m; else a = m;
  }
  return (a + b) / 2;
}
