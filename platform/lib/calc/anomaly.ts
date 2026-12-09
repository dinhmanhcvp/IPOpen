/** M3 – phát hiện bất thường đơn giản: z-score so với cửa sổ nền, cần k điểm liên tiếp để tránh báo nhầm. */
export type AnomalyOptions = { baseline: number; z: number; consecutive: number };
export type AnomalyResult = { z: number[]; flags: boolean[]; firstAlertIndex: number | null; mean: number; sd: number };

export function detectAnomalies(series: number[], o: AnomalyOptions = { baseline: 48, z: 3, consecutive: 3 }): AnomalyResult {
  if (series.length <= o.baseline) throw new Error("Chuỗi ngắn hơn cửa sổ nền");
  const base = series.slice(0, o.baseline);
  const mean = base.reduce((a, b) => a + b, 0) / base.length;
  const sd = Math.sqrt(base.reduce((a, b) => a + (b - mean) ** 2, 0) / (base.length - 1)) || 1e-9;
  const z = series.map((x) => (x - mean) / sd);
  const flags = z.map((v) => Math.abs(v) > o.z);
  let run = 0, first: number | null = null;
  for (let i = o.baseline; i < series.length; i++) {
    run = flags[i] ? run + 1 : 0;
    if (run >= o.consecutive && first === null) first = i - o.consecutive + 1;
  }
  return { z, flags, firstAlertIndex: first, mean, sd };
}

/** So điện năng với định mức: kWh/kg × giá điện. */
export function powerCostPerKg(kwh: number, kg: number, tariff: number): number {
  if (!(kg > 0)) throw new Error("kg phải dương");
  return (kwh / kg) * tariff;
}
