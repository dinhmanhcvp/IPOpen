import type { DB } from "@/lib/db/client";
import { meta, publicLotProfile } from "@/lib/db/queries";
import { defaultParams, kpiTree } from "@/lib/calc/kpi";
import { run } from "@/lib/calc/finance";
import { LEAF_KG_PER_KG_RAW, LEAF_PRICE_PER_KG, LOSS, STAGE_LABEL, STAGE_NORM, STAGES, THRESHOLDS } from "@/lib/calc/constants";
import { vnd } from "@/lib/calc/format";

/**
 * Số liệu cho trang Hành trình. Không có con số nào gõ tay ở giao diện:
 * – kinh tế đơn vị và NPV/IRR lấy từ lib/calc (khớp model/financial_model.py, có golden test);
 * – hồ sơ lô lấy từ CSDL demo (lô trình diễn);
 * – số ngoài mô hình (diện tích dứa, so sánh công nghệ) ghi nguồn theo danh mục tài liệu của thuyết minh.
 */
export function journeyData(db: DB, qrUrl: string) {
  const m = meta(db);
  const lot = publicLotProfile(db, m.hero_can)!;
  const selfP = defaultParams(2030);
  const self = kpiTree(selfP);
  const buy = kpiTree({ ...selfP, selfShare: 0 });
  const base = run();
  const rawPerKgSliver = 1 + LOSS; // 1,18 kg xơ thô cho 1 kg cúi
  const leafPerKgSliver = rawPerKgSliver * LEAF_KG_PER_KG_RAW; // 82,6 kg lá
  const farmerPerKgSliver = leafPerKgSliver * LEAF_PRICE_PER_KG; // ≈ 24.780 đ

  const waterfall = (t: ReturnType<typeof kpiTree>) => [
    { key: "price", label: "Giá bán cúi", value: selfP.price, kind: "in" as const },
    { key: "waste", label: "Phế phẩm bán lại", value: selfP.waste, kind: "in" as const },
    { key: "raw", label: "Xơ thô (bình quân)", value: -t.rawAvg, kind: "out" as const },
    { key: "loss", label: "Hao hụt 18%", value: -t.lossCost, kind: "out" as const },
    { key: "proc", label: "Chế biến tại nhà máy", value: -t.processing, kind: "out" as const },
    { key: "gm", label: "Số dư đảm phí", value: t.grossMargin, kind: "total" as const },
  ];

  return {
    heroCan: m.hero_can,
    anomalyBale: m.anomaly_bale,
    qrUrl,
    perKg: {
      leafKg: leafPerKgSliver,
      rawKg: rawPerKgSliver,
      leafPerRaw: LEAF_KG_PER_KG_RAW,
      leafPrice: LEAF_PRICE_PER_KG,
      farmerVnd: farmerPerKgSliver,
    },
    stages: STAGES.map((s) => ({ id: s, label: STAGE_LABEL[s], norm: STAGE_NORM[s] })),
    loss: LOSS,
    economics: {
      self: { gm: self.grossMargin, pct: self.grossMarginPct, share: selfP.selfShare, rows: waterfall(self) },
      buy: { gm: buy.grossMargin, pct: buy.grossMarginPct, share: 0, rows: waterfall(buy) },
      rawBuy: selfP.rawBuy,
      rawSelf: selfP.rawSelf,
      // Bảng tính hòa vốn VietFiber [3]: biến phí 320.760 đ/kg, trong đó xơ thô 260.000 + tiêu hao 46.800 = 95,6%
      rawShareOfVc: (selfP.rawBuy * (1 + LOSS)) / 320_760,
      npvTy: base.npv / 1000,
      irr: base.irr,
      payback: base.payback,
      thresholds: { price: THRESHOLDS.priceFloor, rawSelf: THRESHOLDS.rawSelfSafe, volume: THRESHOLDS.volumeMinShare, rawMilestone: THRESHOLDS.rawSelfMilestone },
    },
    lot: {
      code: lot.can.code,
      kg: lot.can.kg,
      coop: lot.origin.cooperative,
      region: lot.origin.region,
      station: lot.origin.station,
      leafReceipts: lot.origin.leafReceipts,
      plots: lot.origin.plots,
      rawLot: lot.rawLot.code,
      grade: lot.rawLot.grade,
      bale: lot.process.bale,
      totalLoss: lot.process.totalLoss,
      qcPass: lot.qc?.pass ?? null,
      moisture: lot.qc?.moisturePct ?? null,
      water: lot.environment.waterM3PerT,
    },
    fmt: { leafKg: vnd(leafPerKgSliver, 1), farmer: vnd(Math.round(farmerPerKgSliver / 10) * 10) },
  };
}

export type JourneyData = ReturnType<typeof journeyData>;
