/**
 * S4 – Phân cấp xơ thô v0 THEO LUẬT (không phải học máy). Chạy trên trình duyệt từ ảnh chụp trên nền chuẩn.
 * Mô hình học máy chỉ thay thế khi có ≥2.000 ảnh có nhãn và vượt luật trên tập kiểm tra.
 */
export type Grade = "A" | "B" | "C";
export type ImageMetrics = { brightness: number; yellowness: number; darkShare: number; fiberShare: number };
export type GradeResult = { grade: Grade; metrics: ImageMetrics; reasons: string[]; decisive: keyof ImageMetrics | null; version: string };

export const RULES_VERSION = "v0-luat-2026.12";
export const RULES = {
  A: { brightnessMin: 175, darkMax: 0.02, yellowMax: 40 },
  B: { brightnessMin: 140, darkMax: 0.06, yellowMax: 60 },
  darkLuma: 70, // điểm ảnh tối hơn ngưỡng này = tạp/xơ hỏng
  bgTolerance: 20, // điểm ảnh lệch nền chuẩn < 20 ở mọi kênh màu bị loại khỏi phép đo
};
/** Màu tấm nền chuẩn (xanh đậm của bộ nhận diện) – ảnh phải chụp trên nền này. */
export const BACKGROUND_RGB: [number, number, number] = [18, 53, 43];

const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

/** Tính chỉ số từ mảng RGBA (ImageData.data). Bỏ qua điểm ảnh thuộc nền chuẩn. */
export function measure(rgba: ArrayLike<number>): ImageMetrics {
  if (rgba.length % 4 !== 0 || rgba.length === 0) throw new Error("Dữ liệu ảnh không hợp lệ");
  let n = 0, sumL = 0, sumY = 0, dark = 0, total = 0;
  const [br, bg, bb] = BACKGROUND_RGB;
  for (let k = 0; k < rgba.length; k += 4) {
    const r = rgba[k], g = rgba[k + 1], b = rgba[k + 2], a = rgba[k + 3];
    if (a < 128) continue;
    total++;
    if (Math.max(Math.abs(r - br), Math.abs(g - bg), Math.abs(b - bb)) < RULES.bgTolerance) continue;
    n++;
    const L = luma(r, g, b);
    sumL += L;
    sumY += Math.max(0, (r + g) / 2 - b); // độ ngả vàng/nâu
    if (L < RULES.darkLuma) dark++;
  }
  if (n === 0) return { brightness: 0, yellowness: 0, darkShare: 1, fiberShare: 0 };
  return { brightness: sumL / n, yellowness: sumY / n, darkShare: dark / n, fiberShare: total ? n / total : 0 };
}

export function gradeFromMetrics(m: ImageMetrics): GradeResult {
  const reasons: string[] = [];
  const fmt = (x: number, d = 0) => x.toLocaleString("vi-VN", { maximumFractionDigits: d });
  if (m.fiberShare < 0.05) {
    return { grade: "C", metrics: m, reasons: ["Không thấy đủ xơ trên ảnh (<5% khung hình) – chụp lại trên nền chuẩn"], decisive: "fiberShare", version: RULES_VERSION };
  }
  const checks: [Grade, keyof ImageMetrics, boolean, string][] = [];
  for (const g of ["A", "B"] as const) {
    const R = RULES[g];
    checks.push([g, "darkShare", m.darkShare <= R.darkMax, `Tạp/điểm tối ${fmt(m.darkShare * 100, 1)}% ${m.darkShare <= R.darkMax ? "≤" : ">"} ${fmt(R.darkMax * 100)}%`]);
    checks.push([g, "brightness", m.brightness >= R.brightnessMin, `Độ sáng ${fmt(m.brightness)} ${m.brightness >= R.brightnessMin ? "≥" : "<"} ${R.brightnessMin}`]);
    checks.push([g, "yellowness", m.yellowness <= R.yellowMax, `Độ ngả màu ${fmt(m.yellowness)} ${m.yellowness <= R.yellowMax ? "≤" : ">"} ${R.yellowMax}`]);
  }
  for (const g of ["A", "B"] as const) {
    const cs = checks.filter((c) => c[0] === g);
    const failed = cs.filter((c) => !c[2]);
    if (failed.length === 0) {
      return { grade: g, metrics: m, reasons: [`Đạt mọi ngưỡng cấp ${g}`, ...cs.map((c) => c[3])], decisive: null, version: RULES_VERSION };
    }
    reasons.push(`Không đạt cấp ${g}: ${failed.map((c) => c[3]).join("; ")}`);
  }
  const firstFailB = checks.find((c) => c[0] === "B" && !c[2]);
  return { grade: "C", metrics: m, reasons, decisive: firstFailB ? firstFailB[1] : null, version: RULES_VERSION };
}

export function gradeImage(rgba: ArrayLike<number>): GradeResult {
  return gradeFromMetrics(measure(rgba));
}
