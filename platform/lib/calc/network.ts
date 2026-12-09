/** N1 – benchmark ẩn danh giữa các nhà máy nhận chuyển giao (đề xuất, cần thống nhất với tác giả). */
export type PlantKpi = { plantId: string; outputT: number; loss: number; downtime: number; qcPass: number };
export type Benchmark = { plantId: string; alias: string; metrics: Record<"loss" | "downtime" | "qcPass", { value: number; median: number; rank: number; flag: boolean }> };

export const NORMS = { loss: 0.18, downtime: 0.03, qcPass: 0.9 };

const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** viewer: nhà máy đang xem; các nhà máy khác hiện bí danh "Nhà máy B/C…" (ẩn danh). */
export function benchmark(plants: PlantKpi[], viewer?: string): Benchmark[] {
  const keys = ["loss", "downtime", "qcPass"] as const;
  const med = Object.fromEntries(keys.map((k) => [k, median(plants.map((p) => p[k]))])) as Record<(typeof keys)[number], number>;
  let n = 0;
  return plants.map((p) => {
    const alias = p.plantId === viewer ? p.plantId : `Nhà máy ${String.fromCharCode(66 + n++)}`;
    const metrics = Object.fromEntries(keys.map((k) => {
      const better = k === "qcPass" ? (a: number, b: number) => b - a : (a: number, b: number) => a - b;
      const rank = [...plants].sort((a, b) => better(a[k], b[k])).findIndex((q) => q.plantId === p.plantId) + 1;
      const flag = k === "qcPass" ? p[k] < NORMS.qcPass : p[k] > NORMS[k];
      return [k, { value: p[k], median: med[k], rank, flag }];
    })) as Benchmark["metrics"];
    return { plantId: p.plantId, alias, metrics };
  });
}
