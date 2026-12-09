import { STAGES, STAGE_LABEL, STAGE_NORM, type StageId } from "./constants";

export type StageInput = { stage: StageId; inKg: number; outKg: number; wasteKg: number; kwh?: number };
export type Grade = "A" | "B" | "C";
export type StageStatus = "ok" | "warn" | "alert";
export type StageResult = StageInput & {
  label: string;
  loss: number; // (vào − ra)/ra
  norm: number;
  excess: number; // loss − norm
  unaccountedKg: number; // vào − ra − phế (mất không cân được)
  status: StageStatus;
};
export type BalanceResult = {
  stages: StageResult[];
  totalLoss: number; // (vào đầu − ra cuối)/ra cuối
  totalNorm: number; // 0,18
  worstStage: StageId | null;
  attribution: { material: number; machine: number }; // điểm % vượt định mức do nguyên liệu / do máy (v0 theo luật)
};

/** Phụ trội hao hụt dự kiến theo cấp xơ thô (luật v0, điểm %): A tốt hơn, C kém hơn. Giả định – cần hiệu chỉnh bằng dữ liệu. */
export const GRADE_LOSS_ADJ: Record<Grade, number> = { A: -0.01, B: 0, C: 0.02 };
const WARN_MARGIN = 0.005; // vượt định mức quá dung sai cân 0,5 điểm % → vàng
const ALERT_MARGIN = 0.02; // vượt ≥ 2 điểm % → đỏ

export function validateStages(stages: StageInput[]): string[] {
  const errs: string[] = [];
  if (stages.length !== STAGES.length) errs.push(`Cần đủ ${STAGES.length} cụm công đoạn`);
  stages.forEach((s, i) => {
    if (s.stage !== STAGES[i]) errs.push(`Sai thứ tự công đoạn ở vị trí ${i + 1}`);
    if (!(s.inKg > 0) || !(s.outKg > 0) || s.wasteKg < 0) errs.push(`${STAGE_LABEL[s.stage] ?? s.stage}: khối lượng phải dương`);
    if (s.outKg > s.inKg) errs.push(`${STAGE_LABEL[s.stage] ?? s.stage}: ra lớn hơn vào`);
    if (s.outKg + s.wasteKg > s.inKg * 1.001) errs.push(`${STAGE_LABEL[s.stage] ?? s.stage}: ra + phế lớn hơn vào`);
    if (i > 0 && Math.abs(s.inKg - stages[i - 1].outKg) > 0.5) errs.push(`${STAGE_LABEL[s.stage] ?? s.stage}: vào không khớp ra của công đoạn trước`);
  });
  return errs;
}

export function massBalance(stages: StageInput[], grade: Grade = "B"): BalanceResult {
  const errs = validateStages(stages);
  if (errs.length) throw new Error(errs.join("; "));
  let worst: StageId | null = null, worstExcess = 0;
  const res: StageResult[] = stages.map((s) => {
    const loss = (s.inKg - s.outKg) / s.outKg;
    const norm = STAGE_NORM[s.stage];
    const excess = loss - norm;
    const status: StageStatus = excess >= ALERT_MARGIN - 1e-12 ? "alert" : excess > WARN_MARGIN ? "warn" : "ok";
    if (excess > WARN_MARGIN && excess > worstExcess) { worstExcess = excess; worst = s.stage; }
    return { ...s, label: STAGE_LABEL[s.stage], loss, norm, excess, unaccountedKg: s.inKg - s.outKg - s.wasteKg, status };
  });
  const totalIn = stages[0].inKg, totalOut = stages[stages.length - 1].outKg;
  const totalLoss = (totalIn - totalOut) / totalOut;
  const totalNorm = stages.reduce((p, s) => p * (1 + STAGE_NORM[s.stage]), 1) - 1;
  const over = Math.max(0, totalLoss - totalNorm);
  const material = Math.min(over, Math.max(0, GRADE_LOSS_ADJ[grade]));
  return { stages: res, totalLoss, totalNorm, worstStage: worst, attribution: { material, machine: over - material } };
}

/** Sinh số cân chuẩn cho một lô theo định mức (dùng trong seed và test). */
export function nominalStages(inKg: number, losses: Partial<Record<StageId, number>> = {}, wasteShare = 0.85): StageInput[] {
  let cur = inKg;
  return STAGES.map((stage) => {
    const l = losses[stage] ?? STAGE_NORM[stage];
    const out = cur / (1 + l);
    const s = { stage, inKg: round1(cur), outKg: round1(out), wasteKg: round1((cur - out) * wasteShare) };
    cur = s.outKg;
    return s;
  });
}
const round1 = (x: number) => Math.round(x * 10) / 10;
