import { LOSS, PRICE, PROCESSING, RAW_BUY, RAW_SELF, THRESHOLDS, TOLLING_2027, WASTE_REVENUE } from "./constants";

export type KpiParams = {
  price: number; // đ/kg
  waste: number; // đ/kg
  rawBuy: number; // đ/kg
  rawSelf: number; // đ/kg
  selfShare: number; // 0..1
  loss: number; // 0..1, (vào − ra)/ra
  processing: number; // đ/kg
};

/** Tham số mặc định theo năm, đúng như run() của mô hình. */
export function defaultParams(year: 2027 | 2028 | 2029 | 2030 | 2031 = 2030): KpiParams {
  const selfShare = year <= 2028 ? 0.5 : 0.6;
  return {
    price: PRICE, waste: WASTE_REVENUE, rawBuy: RAW_BUY, rawSelf: RAW_SELF, selfShare, loss: LOSS,
    processing: year === 2027 ? TOLLING_2027 : PROCESSING,
  };
}

export type KpiTree = {
  revenue: number;
  rawAvg: number;
  rawWithLoss: number;
  lossCost: number;
  processing: number;
  variableCost: number;
  grossMargin: number;
  grossMarginPct: number;
};

/** số dư đảm phí/kg = giá bán + phế phẩm − giá xơ thô BQ × (1 + hao hụt) − chế biến */
export function kpiTree(p: KpiParams): KpiTree {
  const revenue = p.price + p.waste;
  const rawAvg = (1 - p.selfShare) * p.rawBuy + p.selfShare * p.rawSelf;
  const rawWithLoss = rawAvg * (1 + p.loss);
  const variableCost = rawWithLoss + p.processing;
  const grossMargin = revenue - variableCost;
  return {
    revenue, rawAvg, rawWithLoss, lossCost: rawWithLoss - rawAvg, processing: p.processing, variableCost,
    grossMargin, grossMarginPct: grossMargin / revenue,
  };
}

export type AlertLevel = "ok" | "warn" | "alert";
export type KpiAlert = { key: string; level: AlertLevel; label: string; value: number; threshold: number; message: string };

export type Actuals = {
  price: number;
  rawSelf: number;
  selfShare: number;
  plannedSelfShare: number;
  loss: number;
  powerCostPerKg?: number;
  volumeShareOfPlan?: number;
};

/** Đánh giá các nhánh của cây KPI theo ngưỡng trong thuyết minh. Biên: bằng ngưỡng thì chưa cảnh báo. */
export function evaluateAlerts(a: Actuals): KpiAlert[] {
  const T = THRESHOLDS;
  const out: KpiAlert[] = [];
  out.push({
    key: "price", label: "Giá bán thực tế", value: a.price, threshold: T.priceFloor,
    level: a.price < T.priceFloor ? "alert" : "ok",
    message: a.price < T.priceFloor ? "Dưới ngưỡng an toàn (NPV 5 năm < 0)" : "Trên ngưỡng an toàn",
  });
  const rawLevel: AlertLevel = a.rawSelf > T.rawSelfSafe ? "alert" : a.rawSelf > T.rawSelfMilestone ? "warn" : "ok";
  out.push({
    key: "rawSelf", label: "Giá xơ thô tự làm", value: a.rawSelf,
    threshold: rawLevel === "alert" ? T.rawSelfSafe : T.rawSelfMilestone, level: rawLevel,
    message: rawLevel === "alert" ? "Vượt ngưỡng an toàn 217.500 đ/kg" : rawLevel === "warn" ? "Vượt mốc giải ngân 200.000 đ/kg (H3)" : "Trong mốc giải ngân",
  });
  const gap = a.plannedSelfShare - a.selfShare;
  out.push({
    key: "selfShare", label: "Tỷ lệ tự làm xơ thô", value: a.selfShare, threshold: a.plannedSelfShare - T.selfShareGap,
    level: gap > T.selfShareGap + 1e-9 ? "warn" : "ok",
    message: gap > T.selfShareGap + 1e-9 ? "Thấp hơn kế hoạch quá 10 điểm %" : "Theo kế hoạch",
  });
  out.push({
    key: "loss", label: "Hao hụt", value: a.loss, threshold: T.lossMax,
    level: a.loss > T.lossMax + 1e-9 ? "warn" : "ok",
    message: a.loss > T.lossMax + 1e-9 ? "Vượt định mức 18%" : "Trong định mức",
  });
  if (a.powerCostPerKg !== undefined)
    out.push({
      key: "power", label: "Điện/kg", value: a.powerCostPerKg, threshold: T.powerCostPerKg,
      level: a.powerCostPerKg > T.powerCostPerKg ? "warn" : "ok",
      message: a.powerCostPerKg > T.powerCostPerKg ? "Vượt định mức điện 5.021 đ/kg" : "Trong định mức điện",
    });
  if (a.volumeShareOfPlan !== undefined)
    out.push({
      key: "volume", label: "Sản lượng so kế hoạch", value: a.volumeShareOfPlan, threshold: T.volumeMinShare,
      level: a.volumeShareOfPlan < T.volumeMinShare ? "alert" : "ok",
      message: a.volumeShareOfPlan < T.volumeMinShare ? "Dưới 48% kế hoạch (NPV < 0)" : "Trên ngưỡng an toàn",
    });
  return out;
}
