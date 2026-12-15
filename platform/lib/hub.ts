import type { DB } from "@/lib/db/client";
import { actualKpi, meta } from "@/lib/db/queries";
import { vnd } from "@/lib/calc/format";

export type Scene = { n: number; href: string; t: string; d: string; s: string };
export type HubKpi = { label: string; value: string; note: string };

/** Bảy cảnh demo và 4 chỉ số tổng – dùng chung cho /demo và chương cuối trang Hành trình. */
export function hubData(db: DB): { scenes: Scene[]; kpis: HubKpi[] } {
  const m = meta(db);
  const k = actualKpi(db, [1, 8]);
  const scenes: Scene[] = [
    { n: 1, href: "/tram", t: "Trạm HTX", d: "Cân lá theo hộ, luật v0 chấm cấp xơ thô từ ảnh, trưởng trạm duyệt, in QR lô. Chạy được khi mất mạng.", s: "15 giây" },
    { n: 2, href: `/nha-may/lo/${m.anomaly_bale}`, t: "Nhà máy", d: "Cân bằng khối lượng 3 cụm công đoạn: lô bất thường hao hụt 9% ở Xé – loại tạp; máy chải 2 trôi dòng điện.", s: "20 giây" },
    { n: 3, href: `/lot/${m.hero_can}`, t: "Khách quét QR thùng cúi", d: "Hồ sơ lô công khai: HTX, vùng, công đoạn, QC, CO₂ và nước theo lô. Gói dữ liệu lô cho DPP của nhãn hàng.", s: "20 giây" },
    { n: 4, href: "/dieu-hanh", t: "Cây KPI & độ nhạy", d: "Số dư đảm phí 84.860 đ/kg từ dữ liệu vận hành; kéo thanh trượt để trả lời phản biện bằng NPV/IRR tức thì.", s: "25 giây" },
    { n: 5, href: "/mang-luoi", t: "Mạng lưới VietFiber", d: "Benchmark ẩn danh giữa các nhà máy nhận chuyển giao (đề xuất, cần thống nhất với tác giả).", s: "10 giây" },
    { n: 6, href: "/ban-hang", t: "Bán hàng AI", d: "Phễu 20 mẫu → 8 chạy thử → 5 hợp đồng khung. Luật xếp việc ưu tiên, AI soạn thư chào giá đúng người, giám đốc duyệt.", s: "25 giây" },
    { n: 7, href: "/tro-ly", t: "Trợ lý AI", d: "Hỏi bằng tiếng Việt: \"Trạm nào làm giá xơ thô tăng?\" – trả lời bằng số tra từ dữ liệu, ghi nguồn, ghi nhật ký.", s: "20 giây" },
  ];
  const kpis: HubKpi[] = [
    { label: "Số dư đảm phí/kg thực tế 8 tuần", value: `${vnd(k.tree.grossMargin)} đ`, note: "Khớp mô hình 2029–2031: 84.860 đ/kg" },
    { label: "Cúi sản xuất", value: `${vnd(k.outKg / 1000, 1)} t`, note: `${vnd(k.volumeShareOfPlan * 100)}% kế hoạch 2030 (486 t/năm)` },
    { label: "Xơ thô tự làm", value: `${vnd(k.params.selfShare * 100)}%`, note: `Giá thành BQ ${vnd(k.params.rawSelf)} đ/kg` },
    { label: "Hao hụt toàn nhà máy", value: `${vnd(k.params.loss * 100, 1)}%`, note: "Định mức 18% = (vào − ra)/ra" },
  ];
  return { scenes, kpis };
}
