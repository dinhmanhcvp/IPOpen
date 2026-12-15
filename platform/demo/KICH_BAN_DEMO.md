# Kịch bản demo 90 giây – DứaTex OS

Chuẩn bị: `npm run build && node scripts/dev-lan.mjs --prod`; mở **`/demo`** trên máy chiếu (zoom 100%, 1920×1080), bấm **Đặt lại dữ liệu demo**. Điện thoại cùng Wi-Fi. Mở sẵn trang chính `/` ở tab thứ hai (để mô hình 3D tải xong).

**Mở đầu (tùy chọn, 15–20 giây, trước 90 giây chính hoặc khi chờ ban giám khảo vào chỗ):** ở trang chính `/`, cuộn chậm qua 3–4 chương đầu (cây dứa → ruộng → lá → máy tách xơ). Lời gợi ý: "Đây là hành trình của một ki-lô-gam cúi: 82,6 kg lá, không nước, không hóa chất, và mỗi công đoạn ghi thêm một dòng vào sổ lô ở góc phải." Rồi bấm **"Bảng demo"** ở góc trên để vào 7 cảnh dưới. Trên máy yếu (không có WebGL) trang tự hiện ảnh tĩnh, chữ và số vẫn đủ.

| Giây | Cảnh | Thao tác | Lời nói (gợi ý) |
|---|---|---|---|
| 0–15 | **1 · Trạm HTX** (`/tram`) | "+ 3 phiếu mẫu" → "Ảnh mẫu C" (ra C, nêu lý do) → "Ảnh mẫu A" → tick "Giả lập mất mạng" → "Tạo lô & in QR" → bỏ tick (tự đồng bộ) | "Lá cân theo từng hộ. Luật chấm cấp xơ thô từ ảnh, trưởng trạm duyệt, mọi quyết định có nhật ký. Mất mạng vẫn in được QR lô, có mạng thì tự đồng bộ. Tiền lá trả qua QR trong 24 giờ." |
| 15–35 | **2 · Nhà máy** (`/nha-may/lo/KB-A-06-02`, rồi `/nha-may/may`) | Chỉ khung đỏ; chuyển sang giám sát máy, chỉ máy chải 2 | "Mỗi kiện được cân ở 3 cụm công đoạn. Toàn nhà máy vẫn đúng 18%, nhưng lô này mất 9% ở khâu xé – thêm 26 kg, 5,4 triệu đồng. Máy chải 2 trôi dòng điện từ tuần 7: báo trước khi hỏng." |
| 35–55 | **3 · Khách quét QR** (`/lot`) | Giơ điện thoại quét QR trên màn hình | "Nhà máy sợi quét thùng cúi: HTX, vùng, công đoạn, QC, CO₂ và nước theo lô. Không lộ tên hộ. Đây là gói dữ liệu lô cho hộ chiếu sản phẩm số của nhãn hàng." |
| 55–80 | **4 · Cây KPI** (`/dieu-hanh`) | Chỉ 84.860; bấm "Giá −10%" (NPV ≈ −0,2 tỷ) → "Xơ thô 200k" (NPV 12,4 tỷ) → "Kế hoạch" | "Số này tính từ dữ liệu vận hành, không phải bảng tính. Ngưỡng an toàn: giá 304.400, xơ thô 217.500. Trạm B đã vượt mốc 200.000 từ tuần 5 – hệ thống báo trước khi giải ngân đợt 2." |
| 80–90 | **5 · Mạng lưới** (`/mang-luoi`) | Lướt bảng | "Cho VietFiber: benchmark ẩn danh giữa các nhà máy nhận chuyển giao. Đây là đề xuất, cần thống nhất với tác giả." |

**Phần mở rộng – AI thúc đẩy bán hàng (45 giây, dùng khi được thêm thời gian hoặc khi phản biện hỏi "lấy khách ở đâu?"):**

| Giây | Cảnh | Thao tác | Lời nói (gợi ý) |
|---|---|---|---|
| 0–25 | **6 · Bán hàng AI** (`/ban-hang`) | Chỉ ô "Chưa đạt – còn thiếu 3 HĐ và 40 t" → bấm việc ưu tiên "Xưởng dệt kim mẫu 03" → kéo giá xuống 300.000 (đỏ, bị chặn) → kéo lên 334.000 → "✦ AI soạn thư" → "Duyệt & ghi nhật ký" → "Khách đã ký" | "Hệ thống biết còn thiếu đúng 3 hợp đồng khung để qua cổng đầu ra của đợt 2. AI viết thư theo nỗi lo của người ra quyết định; số liệu do hệ thống điền từ lô đạt QC. Giá dưới 304.400 bị chặn. Giám đốc duyệt, mọi bước có nhật ký. Ký xong – phễu lên 3/5, còn thiếu 2." |
| 25–45 | **7 · Trợ lý AI** (`/tro-ly`) | Bấm gợi ý "Trạm nào làm giá xơ thô tăng?" → gõ "Nếu giá bán 310.000 thì NPV ra sao?" | "Giám đốc hỏi bằng tiếng Việt. Trợ lý tra dữ liệu thật: trạm B 210.003 đ/kg, trượt mốc H3. Hỏi độ nhạy thì chạy lại mô hình 5 năm. Mỗi câu ghi nguồn và nhật ký." |

Không có mạng hoặc chưa có khóa: AI chạy chế độ "mô phỏng theo luật" (nhãn vàng), kết quả như trên. Có khóa Claude: nhãn xanh "Claude (AI thật)". **Bấm "Đặt lại dữ liệu demo" trước mỗi lượt trình diễn** (cảnh 6 ghi hợp đồng thứ 3).

## Câu hỏi phản biện thường gặp → thao tác

- *"Nếu giá bán chỉ 300.000?"* → kéo thanh giá về 300.000: nhánh đỏ, NPV âm; nói ngưỡng 304.400 và điều kiện ≥5 hợp đồng khung trước khi xây nhà máy (H1).
- *"Xơ thô tự làm 170.000 có thật không?"* → "Giả định – cần kiểm chứng"; chỉ biểu đồ trạm × tuần: hệ thống đo từng lô, mốc giải ngân H3 ≤200.000.
- *"Không tự làm xơ thô thì sao?"* → "Chỉ mua xơ thô": không hoàn vốn trong 5 năm.
- *"Sản lượng chỉ đạt một nửa?"* → kéo sản lượng về 50%: NPV vẫn ≥ 0 tới 48%.
- *"Lấy 5 hợp đồng khung bằng cách nào?"* → mở `/ban-hang`: phễu 20 → 8 → 2 (mục tiêu 5), việc ưu tiên hôm nay, thư chào giá đúng người.
- *"AI có bịa số không?"* → mở `/tro-ly`, chỉ dòng "Đã tra: …" và "nhật ký #…": số đến từ công cụ dữ liệu; AI không ghi được vào CSDL; rào chắn chặn "đã cấp bằng", "xơ có DPP", kháng khuẩn.
- *"Làm sao chứng minh khách kéo được sợi?"* → mở `/chay-thu`: H2 6/8 đạt; mở báo cáo TR-KTN-07 để thấy hệ thống tìm ra nguyên nhân (ẩm tăng sau QC, không phải lỗi máy); ghi kết quả cho KTN-09 → H2 lên 7/9. Nói rõ khách và kết quả là mô phỏng.
- *"Vốn lưu động lấy đâu?"* → mở `/dong-tien`: năm 2028 phải ứng thêm ≈6,9 tỷ ở tuần 9, so hạn mức dự phòng 5 tỷ; kéo "Khách trả sau" xuống 15 ngày để thấy tiền được giải phóng. Kho số: thùng cúi đạt QC có đủ chứng từ để vay bảo đảm bằng hàng tồn kho. Điều khoản là giả định.
- *"Bí quyết nằm trong đầu chuyên gia thì nhân bản thế nào?"* → mở `/cong-thuc`: bấm "Soạn đề xuất" ở gợi ý QC tạp → gửi → chuyên gia duyệt → v2 ban hành, v1 còn trong nhật ký. Nói rõ thông số là minh họa.
- *"Số CO₂?"* → mở `/xanh`: lô tự làm 1.866 kg/t với hệ số giả định, gấp 7,6 lần 246 của VietFiber–CCS. Riêng điện nhà máy đã 1.086 kg/t. Nói thẳng: muốn khớp 246 cần điện gần như toàn bộ sạch hoặc ranh giới tính khác – đang hỏi VietFiber/CCS, sẽ thẩm định độc lập trước khi công bố.
- *"Làm sao biết nông dân không đốt lá?"* → `/xanh` phần T5: tấn lá đã thu theo HTX; dán CSV điểm cháy FIRMS → vùng nào có điểm trong mùa thu lá thì cử người kiểm tra thửa. Vệ tinh chỉ là tín hiệu, ảnh tại thửa là bằng chứng chính. Demo không có dữ liệu cháy thật.

Ảnh chụp cho slide: `demo/screenshots/` (tạo lại bằng `npm run e2e`).
