/**
 * Sự thật của kế hoạch mà trợ lý được phép trích dẫn. Mỗi mục ghi nguồn (mục trong docs/thuyet-minh.md).
 * Không thêm sự thật mới ở đây nếu thuyết minh và model/financial_model.py chưa có.
 */
export type Fact = { topic: string; text: string; source: string };

export const FACTS: Fact[] = [
  { topic: "phap_ly", text: "Đơn sáng chế 1-2026-06654 đã công bố, đang thẩm định nội dung. Không được nói là đã cấp bằng.", source: "Thuyết minh 1.1" },
  { topic: "dpp", text: "Xơ, sợi, vải trung gian nằm ngoài phạm vi hộ chiếu số sản phẩm (DPP) theo nghiên cứu JRC 05/2026. DứaTex không bán 'xơ có DPP' mà cung cấp gói dữ liệu lô để nhãn hàng đưa vào DPP của sản phẩm cuối.", source: "Thuyết minh 2.5" },
  { topic: "gia", text: "Giá mục tiêu cúi ghép 338.000 đ/kg (13.000 USD/tấn, giá tác giả). Ngưỡng an toàn 304.400 đ/kg: dưới mức này NPV 5 năm âm.", source: "Thuyết minh 6.1, 6.6" },
  { topic: "lai_gop", text: "Số dư đảm phí kế hoạch 2030: 84.860 đ/kg (24,8% doanh thu) = 338.000 + 3.900 − 206.000 × 1,18 − 13.960.", source: "Thuyết minh 5.6, model/financial_model.py" },
  { topic: "xo_tho", text: "Giá thành xơ thô tự làm giả định 170.000 đ/kg (cần kiểm chứng); mua ngoài 260.000 đ/kg. Mốc giải ngân H3: ≤200.000 đ/kg; ngưỡng an toàn 217.500 đ/kg.", source: "Thuyết minh 3.7, 5.3, 6.6" },
  { topic: "hao_hut", text: "Hao hụt định mức 18%, tính bằng (vào − ra)/ra; cảnh báo khi vượt 18%.", source: "Thuyết minh 5.6" },
  { topic: "dien", text: "Định mức điện 5.021 đ/kg cúi (số của tác giả); cảnh báo khi vượt.", source: "Thuyết minh 5.6" },
  { topic: "san_luong", text: "Công suất 45 t/tháng (540 t/năm). Năm 2030 chạy 90%: 486 t, doanh thu 166,2 tỷ, lợi nhuận sau thuế 27,4 tỷ. Ngưỡng an toàn sản lượng: 48% kế hoạch.", source: "Thuyết minh 6.3, 6.6" },
  { topic: "hieu_qua", text: "NPV @12% 5 năm 33,4 tỷ; IRR 54%; hoàn vốn 2,9 năm; không tính giá trị cuối kỳ.", source: "Thuyết minh 6.5" },
  { topic: "von", text: "Gọi 30 tỷ, 2 đợt: 5 tỷ (Q1/2027) để kiểm chứng; 25 tỷ (Q4/2027) chỉ giải ngân khi qua đủ 5 cổng: (1) đầu ra: ≥5 hợp đồng khung, tổng ≥250 t/năm, giá ≥304.400 đ/kg; (2) giá thành: xơ thô đo thực tế ≤200.000 đ/kg qua nhiều lô; (3) chất lượng: cúi ghép đạt chuẩn trên dây chuyền khách; (4) pháp lý: hợp đồng chuyển giao toàn phần đã ký; (5) tài chính: ngân hàng chấp thuận hạn mức vốn lưu động. Trước khi mô hình được chứng minh, vốn giải ngân giới hạn ở 5 tỷ. Hạn mức tín dụng ~9 tỷ (đề xuất) là khoản riêng, ngoài vốn cổ phần.", source: "Thuyết minh Phần 2 mục 2" },
  { topic: "gia_thuyet", text: "H1 giá ≥304.400 được chấp nhận (≥5 HĐ khung/LOI, ≥250 t/năm). H2 cúi ghép chạy được trên máy khách (≥6/8 lô đạt). H3 xơ thô tự làm ≤200.000. H4 vải pha 20–30% dứa có kháng khuẩn (chưa kiểm chứng – không được tuyên bố). H5 HTX cung lá ≥80% kế hoạch.", source: "Thuyết minh 3.7" },
  { topic: "phieu_ban_hang", text: "Phễu 2027: 20 bộ mẫu thử (cúi 5–10 kg + hồ sơ kỹ thuật) → 8 nhà máy chạy thử lô 200–500 kg → ≥5 hợp đồng khung, tổng ≥250 t/năm. Hành trình mua 3–6 tháng.", source: "Thuyết minh 3.6" },
  { topic: "moi_truong", text: "Hệ số VietFiber: 246 kg CO₂/t chế biến, 0 m³ nước chế biến. Số đo theo lô của DứaTex OS gồm cả điện trạm nên cao hơn (~1.850 kg/t) và cần thẩm định độc lập trước khi công bố.", source: "Thuyết minh 5.5; hồ sơ VietFiber [2]" },
  { topic: "vietfiber", text: "Cổ phần ≤10% cho VietFiber và lớp Mạng lưới chuyển giao/thuê bao là đề xuất, cần thống nhất với tác giả.", source: "Thuyết minh 5.6, Phần 2" },
];

export function factsFor(topic?: string): Fact[] {
  if (!topic) return FACTS;
  const t = topic.toLowerCase();
  const hit = FACTS.filter((f) => f.topic === t || f.topic.includes(t) || f.text.toLowerCase().includes(t));
  return hit.length ? hit : FACTS;
}
