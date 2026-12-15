/**
 * T6 – Kế hoạch tiền 13 tuần và vốn lưu động (VLĐ).
 * Mô hình tài chính giả định VLĐ = 1,5 tháng biến phí (model/financial_model.py: wc = vc/12*1.5).
 * Ở đây phân rã con số đó thành điều khoản thanh toán để đội vận hành điều khiển được:
 *   VLĐ ≈ biến phí/ngày × (ngày tồn kho + ngày phải thu − tỷ trọng mua chịu × ngày phải trả).
 * Điều khoản mặc định là GIẢ ĐỊNH – cần kiểm chứng với khách và nhà cung cấp.
 * Năm tính 360 ngày, tháng 30 ngày (để "1,5 tháng" = 45 ngày).
 */
import { run, type RunArgs, type YearRow } from "./finance";
import { LOSS, RAW_BUY } from "./constants";

export type CashTerms = { stockDays: number; arDays: number; apDays: number };
/** Giả định – cần kiểm chứng: tồn kho 30 ngày, khách trả sau 30 ngày, xơ mua ngoài và dịch vụ trả sau 30 ngày. Tiền lá vẫn trả ≤24 giờ. */
export const DEFAULT_TERMS: CashTerms = { stockDays: 30, arDays: 30, apDays: 30 };
export const MODEL_WC_MONTHS = 1.5;
/** Nguồn tiền đã có trong kế hoạch gọi vốn (CONTEXT.md mục 6): VLĐ thí điểm đợt 1 và hạn mức tín dụng dự phòng, triệu đồng. */
export const FUNDING = { pilotWc: 2_500, creditLine: 9_000 } as const; // ~9 tỷ: đề xuất, đỉnh nhu cầu ~6,9 tỷ + đệm >2 tỷ

const SELF_SHARE = [0.5, 0.5, 0.6, 0.6, 0.6];
const OTHER_VAR = [47_000, 13_960, 13_960, 13_960, 13_960];
export const YEARS = [2027, 2028, 2029, 2030, 2031] as const;

export type YearBasis = { year: number; t: number; vcTrieu: number; revTrieu: number; fixedTrieu: number; vck: number; apShare: number; modelWc: number };

/** Thông số một năm của mô hình: biến phí, doanh thu, định phí và tỷ trọng biến phí mua chịu được (xơ mua ngoài + gia công/chế biến). */
export function yearBasis(year: number, args: RunArgs = {}): YearBasis {
  const i = YEARS.indexOf(year as (typeof YEARS)[number]);
  if (i < 0) throw new Error(`năm ngoài mô hình: ${year}`);
  const row: YearRow = run(args).years[i];
  const ss = SELF_SHARE[i];
  const buy = (1 - ss) * (args.rawBuy ?? RAW_BUY) * (1 + (args.loss ?? LOSS));
  const apShare = (buy + OTHER_VAR[i]) / row.vck;
  return { year, t: row.t, vcTrieu: row.vc, revTrieu: row.rev, fixedTrieu: row.fixed, vck: row.vck, apShare, modelWc: row.wc };
}

/** VLĐ ở trạng thái ổn định theo điều khoản, triệu đồng và số tháng biến phí. */
export function workingCapital(b: YearBasis, t: CashTerms = DEFAULT_TERMS) {
  const daily = b.vcTrieu / 360;
  const days = t.stockDays + t.arDays - b.apShare * t.apDays;
  return { days, months: days / 30, trieu: daily * days };
}

/** Tiền mặt được giải phóng khi giảm VLĐ đi `months` tháng biến phí (CONTEXT §7.7: −0,25 tháng ≈ 2,6 tỷ ở năm 2030). */
export const cashReleased = (b: YearBasis, months: number) => (b.vcTrieu / 12) * months;

export type CashWeek = { week: number; cashIn: number; payNow: number; payLater: number; fixed: number; net: number; cum: number };
export type CashPlan = { weeks: CashWeek[]; trough: number; troughWeek: number; firstInWeek: number; steadyWeeklyNet: number };

/**
 * Mô phỏng theo ngày, gộp theo tuần. Từ ngày 1 dây chuyền chạy ở mức năm `b`; trước đó chạy đều ở mức năm `from`
 * (năm trước; không có = mở dây chuyền từ kho và công nợ bằng 0, như đợt thí điểm 2027).
 * Hàng làm ngày d bán ở d + tồn kho, thu tiền ở d + tồn kho + phải thu. Phần mua chịu trả ở d + phải trả;
 * phần còn lại (tiền lá, công trạm, điện) trả ngay. Lũy kế = tiền phải ứng thêm so với trước bước tăng quy mô.
 */
export function cashPlan(b: YearBasis, t: CashTerms = DEFAULT_TERMS, from: YearBasis | null = null, weeks = 13): CashPlan {
  const r1 = { vc: b.vcTrieu / 360, rev: b.revTrieu / 360, fix: b.fixedTrieu / 360 };
  const r0 = from ? { vc: from.vcTrieu / 360, rev: from.revTrieu / 360, fix: from.fixedTrieu / 360 } : { vc: 0, rev: 0, fix: 0 };
  const sellLag = t.stockDays + t.arDays;
  const rows: CashWeek[] = [];
  let cum = 0, trough = 0, troughWeek = 0, firstInWeek = 0;
  for (let w = 1; w <= weeks; w++) {
    let cashIn = 0, payNow = 0, payLater = 0, fixed = 0;
    for (let d = (w - 1) * 7 + 1; d <= w * 7; d++) {
      payNow += r1.vc * (1 - b.apShare);
      payLater += d > t.apDays ? r1.vc * b.apShare : r0.vc * (from?.apShare ?? 0);
      cashIn += d > sellLag ? r1.rev : r0.rev;
      fixed += r1.fix;
    }
    // trừ đi dòng tiền ròng đều đặn của mức cũ để lũy kế chỉ đo phần tăng thêm
    const base = from ? (r0.rev - r0.vc - r0.fix) * 7 : 0;
    const net = cashIn - payNow - payLater - fixed - base;
    cum += net;
    if (!firstInWeek && cashIn - (from ? r0.rev * 7 : 0) > 1e-9) firstInWeek = w;
    if (cum < trough) { trough = cum; troughWeek = w; }
    rows.push({ week: w, cashIn, payNow, payLater, fixed, net, cum });
  }
  return { weeks: rows, trough, troughWeek, firstInWeek, steadyWeeklyNet: (r1.rev - r1.vc - r1.fix) * 7 };
}

/** Năm trước trong mô hình (null cho 2027 – năm mở đầu). */
export const prevBasis = (year: number, args: RunArgs = {}) => (year > YEARS[0] ? yearBasis(year - 1, args) : null);

/** Giá vốn chuẩn 1 kg cúi để định giá tồn kho (biến phí/kg của mô hình). */
export const standardCostPerKg = (year = 2030) => yearBasis(year).vck;
