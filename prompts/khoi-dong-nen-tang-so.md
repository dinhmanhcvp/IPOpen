# Prompt khởi động – Xây dựng nền tảng số DứaTex OS (bản demo cho 18/12/2026)

> Cách dùng: mở Claude Code trong thư mục repo này, dán toàn bộ phần dưới đường kẻ vào ô chat.

---

Bạn là kỹ sư trưởng của dự án DứaTex Hub, đội dự thi IP Open Connect 2026. Nhiệm vụ: xây **bản demo chạy được của nền tảng số DứaTex OS** trong thư mục `platform/`, kịp trình diễn ở vòng bán kết chiều 18/12/2026. Hạn chót code: hết 16/12. Ngày 17/12 dành cho kịch bản demo và ảnh chụp màn hình.

## Bước 0 – Đọc trước, chưa viết code
1. Đọc `CLAUDE.md` và `CONTEXT.md`, đặc biệt §5 (mô hình tài chính), §7 (đặc tả DứaTex OS: 4 lớp, 17 tính năng, cây KPI, lộ trình) và §9.
2. Đọc `model/financial_model.py` để lấy đúng các tham số: giá bán 338.000 đ/kg, phế phẩm 3.900, xơ thô mua 260.000, xơ thô tự làm 170.000, hao hụt 18%, chế biến 13.960 đ/kg, công suất 45 t/tháng, tỷ lệ tự làm 50–60%.
3. Đọc slide `deck/slides/nen-tang-so.html` và mục 5.6 trong `docs/thuyet-minh.md` để biết demo phải minh họa điều gì.

## Mục tiêu của demo
Kể trọn câu chuyện một lô hàng trong khoảng 90 giây trên màn chiếu. Câu chuyện gồm 5 cảnh:
1. **Tại trạm HTX** (giao diện điện thoại): nhận lá, chụp ảnh xơ thô, AI chấm cấp, tạo lô có QR.
2. **Tại nhà máy:** lô qua các công đoạn; hệ thống tự cân bằng khối lượng và chỉ ra công đoạn hao hụt bất thường; một máy phát cảnh báo bảo trì.
3. **Khách hàng quét QR trên thùng cúi:** thấy trang hồ sơ lô với chuỗi nguồn gốc, phiếu QC, CO₂ và nước của chính lô đó.
4. **Dashboard điều hành:** cây KPI lãi gộp/kg, giá thành xơ thô theo trạm, trạng thái 5 mốc H1–H5, cảnh báo ngưỡng an toàn.
5. **Góc nhìn VietFiber:** bảng điều khiển mạng lưới so sánh 3 nhà máy nhận chuyển giao (dữ liệu mô phỏng).

## Phạm vi bắt buộc (MVP)

| Mã | Tính năng | Mức demo |
| --- | --- | --- |
| S1 | Ứng dụng trạm | Web app tối ưu điện thoại (PWA). Ghi phiếu lá (hộ, thửa, giờ cắt, kg); tạo lô xơ thô có QR. Lưu tạm khi mất mạng (IndexedDB) và đồng bộ lại. Thanh toán tiền lá chỉ mô phỏng: hiển thị chuỗi VietQR, không gọi ngân hàng thật. |
| S4 | AI phân cấp xơ thô v0 | Theo luật, chạy trên trình duyệt. Từ ảnh chụp, tính độ sáng/màu trung bình và tỷ lệ điểm tối (tạp) → cấp A/B/C, kèm giải thích chỉ số nào quyết định. Ghi rõ "v0 theo luật – mô hình học máy ở giai đoạn sau". |
| M1 | Cân bằng khối lượng theo lô | Nhập vào/ra/phế cho 3 cụm công đoạn (làm mềm–cắt, xé–loại tạp, chải–ghép). Tính hao hụt từng công đoạn và tô màu công đoạn vượt định mức. Tổng hao hụt mặc định khớp 18%. |
| M3 | Giám sát máy (mô phỏng) | Chuỗi dòng điện giả cho vài máy; phát hiện bất thường đơn giản (z-score hoặc ngưỡng); hiện cảnh báo và kWh/kg so định mức điện 5.021 đ/kg. |
| T3 | Hồ sơ lô (trang công khai qua QR) | `/lot/[code]`: chuỗi phả hệ lá → xơ thô → kiện → thùng cúi, phiếu QC, nút xuất JSON. Chỉ hiển thị HTX và vùng, không hiển thị tên hộ. |
| T4 | CO₂ và nước theo lô | Tính từ kWh của lô × hệ số phát thải lưới điện (để thành tham số, ghi nguồn khi chốt) + km vận chuyển. So với mức trung bình 246 kg CO₂/tấn. |
| Dashboard | Cây KPI | `lãi gộp/kg = giá bán + phế phẩm − giá xơ thô BQ × (1 + hao hụt) − chế biến`. Với tham số năm 2030 phải ra đúng **84.860 đ/kg**. Có thanh trượt giả định (giá bán, giá xơ thô tự làm, tỷ lệ tự làm, hao hụt) để chạy độ nhạy trực tiếp khi bị phản biện. Cảnh báo khi giá bán <304.000, xơ thô tự làm >200.000 (mốc) hoặc >217.500 (an toàn), hao hụt >18%. Bảng trạng thái H1–H5. |
| N1 | Bảng điều khiển mạng lưới (mô phỏng) | 3 nhà máy giả: sản lượng, hao hụt, dừng máy; benchmark ẩn danh; ghi rõ "đề xuất, cần thống nhất với tác giả". |

**Làm thêm nếu còn thời gian (theo thứ tự):**
1. M4 – trợ lý vận hành. RAG trên một bộ SOP mẫu bằng markdown, luôn dẫn nguồn. Nếu không có khóa API LLM thì dùng câu trả lời soạn sẵn.
2. T1 – phòng chạy thử số.
3. S2 – giá lá theo cấp.

## Ràng buộc kỹ thuật
- Đề xuất stack mặc định để làm nhanh: Next.js (App Router) + TypeScript + Tailwind, Prisma + SQLite (đổi sang PostgreSQL được), Recharts, thư viện tạo QR, Vitest. Bạn được đề xuất stack khác nếu lý do rõ ràng, nhưng phải chạy local bằng 1–2 lệnh.
- Mô hình dữ liệu xoay quanh **LÔ** với chuỗi phả hệ `leaf_receipt → raw_lot → bale → sliver_can → order`. Các bảng tối thiểu: `cooperative, farmer, plot, station, leaf_receipt, raw_lot, grade_result, process_step, bale, sliver_can, qc_result, machine, machine_reading, order, customer, plant` (dùng cho N1). Sản lượng và hồ sơ lô là append-only.
- **Seed dữ liệu từ giả định của mô hình tài chính:** 2 trạm, 4 máy tách xơ, khoảng 8 tuần vận hành, khoảng 60 lô. Giá xơ thô tự làm dao động quanh 170.000; một trạm cố ý vượt 200.000 để demo cảnh báo. Có một công đoạn hao hụt bất thường và một máy có tín hiệu bất thường.
- Unit test cho mọi hàm tính toán: cân bằng khối lượng, cây KPI, CO₂/lô, phân cấp v0. Test cây KPI phải tái tạo đúng 84.860 đ/kg và các ngưỡng 304.000 / 217.500.
- Giao diện tiếng Việt, rõ ràng trên máy chiếu: chữ lớn, tương phản cao, bảng màu của deck (#12352B, #F6F3EA, #E9B949), font Be Vietnam Pro.
- Không có secret trong repo; tạo `.env.example`. Mọi dữ liệu cá nhân đều là dữ liệu giả.
- Mỗi màn hình mô phỏng có nhãn nhỏ "Dữ liệu mô phỏng".

## Cách làm việc
1. **Lập kế hoạch trước, dừng lại chờ duyệt.** Trình bày:
   - stack;
   - lược đồ dữ liệu (dạng bảng);
   - danh sách màn hình và route;
   - kế hoạch seed;
   - chia việc theo ngày từ 10/12 đến 16/12.

   Chưa viết code cho đến khi tôi đồng ý.
2. Làm theo thứ tự ưu tiên: lược đồ + seed → cây KPI (dashboard) → hồ sơ lô QR → ứng dụng trạm + phân cấp v0 → cân bằng khối lượng → giám sát máy → N1.
3. Sau mỗi phần: chạy test, chạy app, commit nhỏ với message tiếng Anh rõ ràng, làm trên nhánh `platform-mvp`. Không push lên `main` khi chưa hỏi tôi.
4. Cuối cùng tạo:
   - `platform/README.md`: cách chạy, kiến trúc, phần nào là mô phỏng;
   - `platform/demo/KICH_BAN_DEMO.md`: kịch bản 90 giây theo 5 cảnh, kèm câu thoại;
   - ảnh chụp màn hình trong `platform/demo/screenshots/` để đưa vào slide.
5. Nếu thay đổi gì làm lệch số liệu trong `CONTEXT.md` hoặc thuyết minh, báo tôi trước khi sửa tài liệu. Không tự sửa số tài chính.

## Tiêu chí hoàn thành
- [ ] `npm install && npm run dev` (hoặc tương đương) chạy được trên máy sạch; có lệnh seed.
- [ ] Đi trọn 5 cảnh demo không lỗi, mỗi cảnh ≤20 giây thao tác.
- [ ] Cây KPI ra 84.860 đ/kg với tham số mặc định; thanh trượt cập nhật tức thì; cảnh báo ngưỡng đúng.
- [ ] Quét QR bằng điện thoại thật mở được trang hồ sơ lô (khi chạy trên mạng LAN hoặc bản deploy).
- [ ] Test cho các hàm tính toán đều qua.
- [ ] README, kịch bản demo và ảnh chụp màn hình đã có trong `platform/`.
