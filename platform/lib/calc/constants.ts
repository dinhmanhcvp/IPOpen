/**
 * Hằng số nghiệp vụ. Mọi giá trị khớp model/financial_model.py và thuyết minh (docs/thuyet-minh.md).
 * Không sửa ở đây mà không sửa mô hình tài chính.
 */
export const PRICE = 338_000; // đ/kg – giá mục tiêu của tác giả
export const WASTE_REVENUE = 3_900; // đ/kg – phế phẩm (bảng tính VietFiber)
export const RAW_BUY = 260_000; // đ/kg – giá mua xơ thô
export const RAW_SELF = 170_000; // đ/kg – giá thành xơ thô tự làm (giả định – cần kiểm chứng)
export const LOSS = 0.18; // hao hụt, định nghĩa: (vào − ra) / ra, khớp raw × (1 + loss)
export const PROCESSING = 13_960; // đ/kg – chế biến tại nhà máy
export const TOLLING_2027 = 47_000; // đ/kg – phí gia công 45.000 + 2.000 (giả định)
export const CAPACITY_T_PER_YEAR = 540; // 45 t/tháng

/** Ngưỡng cảnh báo của cây KPI (thuyết minh II.5.6 và II.6.6). */
export const THRESHOLDS = {
  priceFloor: 304_400, // NPV 5 năm = 0
  rawSelfMilestone: 200_000, // mốc giải ngân đợt 2 (H3)
  rawSelfSafe: 217_500, // NPV 5 năm = 0
  lossMax: 0.18,
  powerCostPerKg: 5_021, // đ/kg – định mức điện của tác giả
  volumeMinShare: 0.48, // sản lượng tối thiểu so kế hoạch (NPV = 0)
  selfShareGap: 0.10, // tỷ lệ tự làm thấp hơn kế hoạch 10 điểm %
} as const;

/** Năng lượng: 104,6 kW chạy 24 h cho 1,5 t/ngày (hồ sơ chuyển giao VietFiber). */
export const PLANT_KW = 104.6;
export const PLANT_KG_PER_DAY = 1_500;
export const KWH_PER_KG_NORM = (PLANT_KW * 24) / PLANT_KG_PER_DAY; // ≈ 1,674 kWh/kg
/** Giá điện suy ra để khớp định mức 5.021 đ/kg – giả định, cần đối chiếu hóa đơn thực. */
export const IMPLIED_TARIFF = THRESHOLDS.powerCostPerKg / KWH_PER_KG_NORM; // ≈ 3.000 đ/kWh

/** Định mức hao hụt 3 cụm công đoạn; nhân dồn đúng 1,18. */
export const STAGES = ["lam_mem_cat", "xe_loai_tap", "chai_ghep"] as const;
export type StageId = (typeof STAGES)[number];
export const STAGE_LABEL: Record<StageId, string> = {
  lam_mem_cat: "Làm mềm – cắt",
  xe_loai_tap: "Xé – loại tạp",
  chai_ghep: "Chải – ghép",
};
export const STAGE_NORM: Record<StageId, number> = {
  lam_mem_cat: 0.05,
  xe_loai_tap: 0.06,
  chai_ghep: (1 + LOSS) / (1.05 * 1.06) - 1, // ≈ 6,02%
};

/** Tham số môi trường – GIẢ ĐỊNH, phải thay bằng nguồn chính thức trước khi công bố. */
export const ENV_DEFAULTS = {
  gridEfKgPerKwh: 0.66, // hệ số phát thải lưới điện (giả định)
  truckKgCo2PerTkm: 0.1, // xe tải (giả định)
  vietfiberKgCo2PerT: 246, // số VietFiber–CCS
  cottonWaterM3PerT: 8_920, // VietFiber
  cottonKgCo2PerT: 3_000, // biểu đồ VietFiber: trồng bông
  burningKgCo2PerT: 1_500, // biểu đồ VietFiber: đốt lá
};

/** Tỷ lệ lá/xơ thô (Báo Nhân Dân: 70 kg lá cho 1 kg xơ) và giá lá bottom-up. */
export const LEAF_KG_PER_KG_RAW = 70;
export const LEAF_COST_PER_KG_RAW = 21_000; // đ/kg xơ thô – thuyết minh II.5.3
export const LEAF_PRICE_PER_KG = LEAF_COST_PER_KG_RAW / LEAF_KG_PER_KG_RAW; // 300 đ/kg lá
