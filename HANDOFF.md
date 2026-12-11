# HANDOFF – DứaTex Hub (cập nhật 10/12/2026)

Đọc theo thứ tự: `CLAUDE.md` (quy tắc) → `CONTEXT.md` (nguồn sự thật) → file này (trạng thái mới nhất).
Nhánh làm việc: `claude/vietfiber-shipment-demo-3vumqn` (chưa gộp vào main, chưa mở PR).

## 1. Trạng thái một dòng

Thuyết minh đã hoàn thiện (38 trang, 19 hình, có phụ lục thuật ngữ). Nền tảng DứaTex OS chạy được 7 cảnh demo (5 vận hành + 2 AI bán hàng/trợ lý) và qua kiểm thử: 132 unit test, 119 e2e. **Sẵn sàng deploy Vercel** (xem mục dưới). Trang chính là **hành trình 3D** (mô hình Blender → hạt WebGL, 10 chương theo một ki-lô-gam cúi); 7 cảnh demo chuyển sang `/demo`. **Còn thiếu thông tin đội, số liệu khảo sát và việc nộp hồ sơ (hạn 10/12).**

## 2. Đã làm trong phiên này

| Hạng mục | Kết quả | Commit |
| --- | --- | --- |
| Thuyết minh theo mẫu BTC | `docs/thuyet-minh.md` → DOCX + PDF (`docs/build.sh`) | b0ed052 |
| Thư viện tính toán + golden test so với model Python | `platform/lib/calc/` | 62080c6 |
| CSDL append-only + seed tất định | `platform/lib/db/` (seed 20301218) | 986cb97 |
| 5 cảnh demo + e2e + ảnh chụp | `platform/app/`, `platform/demo/` | cf0afe8 |
| Đơn giản hóa từ ngữ + 7 infographic | `docs/charts/make_infographics.py`, `docs/figures/i01–i07` | 5552d04 |
| Trả lại thuật ngữ chuẩn "cúi ghép" | thuyết minh + hình | 20097c4 |
| AI thúc đẩy kinh doanh: Bán hàng AI, Trợ lý AI, hỏi đáp hồ sơ lô | `platform/lib/ai/`, `/ban-hang`, `/tro-ly` | 441c608 |
| Thiết kế lại giao diện: hành trình 3D ở trang chính, hệ chữ/màu mới cho mọi trang | `platform/components/journey/`, `platform/art/`, `/demo` | (commit này) |

### AI trong nền tảng (chi tiết: `platform/README.md` mục "AI thúc đẩy kinh doanh")
- Không có khóa → "mô phỏng theo luật", chạy không cần mạng. Có `ANTHROPIC_API_KEY` trong `platform/.env.local` → Claude thật. **Đường gọi Claude thật chưa được chạy thử** vì môi trường này không có khóa; lỗi sẽ tự quay về mô phỏng.
- Phễu bán hàng là giả định: 20 khách "… mẫu NN (giả định)". Đã có 2 hợp đồng (120 t ở 331.000 và 90 t ở 338.000); cảnh 6 ghi hợp đồng thứ 3 để cổng giải ngân đạt.
- Bậc giảm giá 2% từ 100 t, 4% từ 200 t, và xác suất thắng theo giai đoạn đều là giả định – cần thống nhất trong đội.

### Giao diện mới (chi tiết: `platform/README.md` mục "Hành trình 3D")
- Mô hình 3D dựng bằng Blender (`pip install bpy`), script thủ tục `platform/art/build_journey_assets.py` → `public/models/journey.glb` + poster. Không dùng mô hình tải từ ngoài.
- Sáu máy bông hóa là sơ đồ nét minh họa theo tên máy trong hồ sơ sáng chế, không phải bản vẽ kỹ thuật.
- Mã QR ở chương "Hồ sơ lô" dựng từ hạt, mã hóa đúng URL hồ sơ lô mẫu. Ảnh chụp màn hình giải mã được bằng jsQR (kiểm tra trong e2e) và OpenCV; **chưa thử bằng camera điện thoại**, nên trang chỉ ghi "trỏ tới hồ sơ thật". Khi demo quét QR, dùng `/lot`.
- Chữ: Fraunces (tiêu đề), Be Vietnam Pro (thân), IBM Plex Mono (số, nhãn); đều có bộ ký tự tiếng Việt, đóng gói qua npm (không gọi Google Fonts lúc chạy).

### Mở rộng nền tảng (10/12)
- `/dong-tien` (T6): kế hoạch tiền 13 tuần + kho số. **Phát hiện cần đội xem:** khi tăng quy mô 2027 → 2028, theo điều khoản giả định 30/30/30 ngày, cần ứng thêm ≈6,9 tỷ (đáy ở tuần 9), lớn hơn hạn mức tín dụng dự phòng ~5 tỷ trong kế hoạch gọi vốn. Mô hình tài chính đã trừ ΔVLĐ trong dòng tiền năm nên NPV/IRR không đổi; đây là câu hỏi về **nguồn** tiền trong năm 2028, chưa sửa tài liệu.
- Thí điểm 2027: cần ≈3,5 tỷ ở đáy, lớn hơn khoản VLĐ thí điểm 2,5 tỷ của đợt 1 (vẫn trong 2,5 + hạn mức 5 tỷ).
- `/chay-thu` (T1): hồ sơ chạy thử, H2 đo được 6/8 (mô phỏng), báo cáo từng lần, gợi ý cấu hình + kiện mẫu cho khách kế tiếp. Bảng điều hành lấy H2 từ đây thay cho "Chưa đo". Cần số đo cơ lý sợi thật từ khách khi có.
- `/xanh` (T4, T5): CO₂ theo lô + công bố phương pháp + xác minh không đốt. **Phát hiện cần đội xem:** điện nhà máy theo mô hình (5.021 đ/kg ≈ 1,67 kWh/kg) nhân hệ số lưới giả định 0,66 đã ≈1.086 kg CO₂/t, gấp 4,4 lần số 246 của VietFiber–CCS; lô tự làm (thêm điện trạm) 1.866 kg/t. Cần hỏi VietFiber/CCS ranh giới và đơn vị của số 246 trước khi dùng với khách. FIRMS chưa có khóa – dán CSV thủ công.
- `/cong-thuc` (M2): thông số công thức là giá trị minh họa; cần chuyên gia VietFiber cung cấp số thật trước khi đưa ảnh vào slide.

### Video giới thiệu (khuyến khích trong hồ sơ)
- `node video/make_video.mjs` → `video/dist/DuaTex Hub - Video gioi thieu.mp4` (~2 phút, 1920×1080, phụ đề tiếng Việt, **chưa có lời thoại**). Cần chạy `node deck/export.mjs` và `cd platform && npm run build` trước.
- Gồm 9 slide + 4 đoạn quay màn hình DứaTex OS (hành trình, trạm, hồ sơ lô, điều hành). Kịch bản phụ đề nằm trong mảng `SCENES` của script – sửa ở đó, số liệu phải khớp mô hình.
- Nên thu giọng đọc theo phụ đề rồi ghép đè (ffmpeg `-i video.mp4 -i voice.m4a -map 0:v -map 1:a -c:v copy -shortest`).

### Phim sản phẩm DứaTex OS (kiểu SaaS, 96 giây) – `video/film/`
- Thành phẩm: `video/DuaTex OS - Phim san pham.mp4` (1920×1080, 30 fps, nhạc tổng hợp, không lời thoại, 29 MB). Cách dựng lại: `video/film/README.md`.
- Kịch bản 12 cảnh: đốt lá → ruộng 52.000 ha → sáng chế + tình trạng đơn → **3D Blender** → trạm HTX (điện thoại) → hồ sơ lô (điện thoại) → lô bất thường / trợ lý AI / chào giá AI (laptop, con trỏ, phóng to) → tường 9 màn hình → KPI (84.860 đ/kg, NPV 33,4 tỷ, IRR 54%, hoàn vốn 2,9 năm) → kết.
- Tư liệu thực địa (ruộng, cấp lá, máy tách xơ, xơ bông hóa, nhà máy Tân An, clip phun thuốc/đốt lá 7 s) **trích từ VietFiber.pptx trong thư mục Drive của BTC** (`video/film/assets/`). Cố ý không dùng ảnh lãnh đạo/P4G và giấy chứng nhận.
- Tìm thêm footage trên web: không có video VietFiber dùng được; hai bài liên quan (e.vnexpress.net 4991336, vietnamnet.vn 2444089) chưa đọc được vì host chưa được mở. Footage stock (Pexels/Pixabay…) cần mở host và kiểm tra giấy phép.
- Nên hỏi VietFiber xin video gốc độ phân giải cao (ảnh trong pptx chỉ ~800–1.000 px) và xin phép dùng chính thức trong phim.

**3D – đã thay bằng khối đặc (10/12):** người dùng nhận xét cảnh hạt "nhìn như hạt, chưa phải khối hoàn chỉnh". Đã kiểm tra: mô hình cũ `platform/public/models/journey.glb` render dạng khối rất thô (lá phẳng, máy là khối hộp, búp sợi thưa). Đã thay bằng 3 cảnh dựng lại bằng Blender + Cycles:
- `video/film/blender/hero.py -- <field|decort|can> <thư_mục> [--still N]`: ruộng dứa (lá chữ V, quả có mắt, đất đỏ, hàng tới chân trời), máy tách xơ (thân xanh như máy VietFiber, băng tải chở lá, trục ép, động cơ, xơ chảy ra), thùng cúi (cúi xếp vòng, **thẻ hồ sơ lô có QR thật** `assets/tag-lo.png` do `blender/make_tag.py` tạo, búp sợi). 108 khung/cảnh, 1280×720, 24 mẫu + khử nhiễu, ~12–22 s/khung trên CPU (tổng ~80 phút).
- Cần bpy: `python3 -m venv .venv-bl && .venv-bl/bin/pip install bpy` (Blender 5.3). EEVEE không chạy được (không có GPU/EGL) → dùng Cycles.
- `film.js`/`index.html` đã chuyển S4 sang chuỗi ảnh `dist/hero/<cảnh>_0001.jpg…` (ruộng 22,9 s, máy 26,5 s, thùng 30,0 s; logo DứaTex OS hiện trên cảnh thùng). Sân khấu hạt và `src/entry.ts` đã bỏ khỏi phim.
- Đã render 3 cảnh (ruộng ~59 phút, máy ~24 phút, thùng ~21 phút), dựng lại phim và ghép nhạc: `video/DuaTex OS - Phim san pham.mp4` (96 s, 28 MB) **là bản mới, không còn cảnh hạt**. Lệnh dựng lại trong `video/film/README.md`.
- Trang Hành trình trên web vẫn dùng hạt WebGL từ `journey.glb`; nếu muốn đổi sang khối thì xuất GLB từ các mô hình mới (đề xuất, chưa làm).

### Deploy Vercel (11/12) – chi tiết: `platform/README.md` mục "Triển khai lên Vercel"
- Một địa chỉ cho tất cả: nền tảng + trang **`/ho-so`** (thuyết minh PDF/DOCX, slide, bảng tính, phim sản phẩm, video giới thiệu; tệp được chép vào `public/ho-so/` ở bước `prebuild`).
- Cấu hình: Import repo → **Root Directory `platform`** → nối **Upstash for Redis** (Marketplace, miễn phí) → Deploy. Không cần biến nào khác; `ANTHROPIC_API_KEY` tùy chọn (trang công khai → tốn hạn mức).
- Kỹ thuật: SQLite tạo trong `/tmp` mỗi hàm; mọi câu lệnh ghi đi qua nhật ký Redis chỉ-thêm (`lib/db/journal.ts`) để các hàm thấy cùng dữ liệu. Đã kiểm: `vercel build` chạy sạch; hai máy chủ thật dùng chung một Redis (giả lập REST Upstash) cho bảng khớp từng dòng; "Đặt lại demo" lan sang mọi máy.
- Sửa kèm: trạng thái kết nối CSDL giữ trên `globalThis` (trước đây Next nạp module thành nhiều bản → đặt lại demo có thể gây lỗi "readonly database"); bỏ đóng gói thừa cả dự án vào hàm serverless.
- **Chưa làm:** chưa deploy thật (cần tài khoản Vercel của đội). Bản công khai không có đăng nhập – ai có link cũng nhập/đặt lại được.

### Thuyết minh – mục 1 viết lại theo hướng tài sản trí tuệ (10/12)
- Mục 1 giờ nói về **quyền**: ngày ưu tiên 05/08/2026, quyền tạm thời (Điều 131), hạn PCT 05/08/2027, thẩm định nội dung 12 tháng theo Luật 131/2025/QH15 (đơn nộp sau 01/04/2026), hai kịch bản văn bằng: sáng chế (đến 2046) hoặc chuyển sang giải pháp hữu ích (đến 2036) – cả hai phủ kế hoạch 5 năm. Slide `sang-che` và `rui-ro` sửa theo.
- **Cần tác giả xác nhận:** (1) bản mô tả + yêu cầu bảo hộ đầy đủ; (2) nội dung đã công khai ở P4G (04/2025) và giải thưởng 2024 – hơn 12 tháng trước ngày nộp đơn, có thể ảnh hưởng tính mới; (3) có xin thẩm định nhanh / nộp PCT không.
- Nguồn luật [30]–[33] là văn bản luật và bài phân tích tìm qua tìm kiếm; **chưa đọc được nguyên văn văn bản hợp nhất** (máy chủ chặn). Nên nhờ đại diện SHCN đọc lại mục 1.2–1.4 trước khi nộp.

### Thuyết minh – các thay đổi về từ ngữ
- Giữ **"cúi ghép"** (thuật ngữ chuẩn ngành, khớp slide và nền tảng) và **"bông hóa"** (tên sáng chế). Cả hai được giải thích ở khung "Ba từ cần biết" (đầu Tóm tắt điều hành), Hình 2 và Phụ lục E.
  - *Lưu ý:* đừng dùng lại cụm "cúi xơ"/"cúi xơ dứa". Đó là cụm tự đặt, không phải từ có thật; người dùng đã yêu cầu bỏ.
- Đã thay từ tiếng Anh và viết tắt:
  - dashboard → bảng điều hành; benchmark → so sánh ẩn danh
  - LNST → lợi nhuận sau thuế; VLĐ → vốn lưu động
  - biến phí/định phí → chi phí biến đổi/cố định
  - xơ libe → xơ tre, gai, lanh
  - MVP, MOQ, FOB/ODM, merchandiser → diễn đạt tiếng Việt
- Phụ lục E là bảng thuật ngữ; Phụ lục F là phần cam kết (trang cuối).

### Thứ tự hình (19 hình)
1. h01 hành trình 1 kg
2. **i01 từ lá đến sợi**
3. h02 công nghệ
4. h03 kinh tế đơn vị
5. **i02 mô hình kinh doanh (canvas, thay bảng 2.4)**
6. h04 thị trường
7. h05 định vị
8. **i03 phễu bán hàng**
9. **i04 cổng giải ngân**
10. **i05 giá trị các bên**
11. **i06 DứaTex OS**
12. **i07 cây chỉ số**
13. h06 kết quả kinh doanh
14. h07 dòng tiền
15. h09 hòa vốn
16. h08 độ nhạy
17. h12 lộ trình
18. h11 ma trận rủi ro
19. h10 sử dụng vốn

## 3. Cách chạy

```bash
# Tài liệu: vẽ lại hình từ model → DOCX → PDF (2 lượt để điền số trang mục lục)
bash docs/build.sh

# Nền tảng (Node ≥22.13)
cd platform && npm install
npm run setup     # tạo CSDL demo từ seed
npm run dev       # http://localhost:3000 ; npm run dev:lan để mở trên điện thoại
npm test          # 132 unit test
npm run build && npm run e2e   # 96 e2e (Playwright, Chromium có sẵn; AI ở chế độ mô phỏng)
npm run golden    # xuất lại số chuẩn từ model/financial_model.py
```

Kịch bản trình diễn: `platform/demo/KICH_BAN_DEMO.md`. Ảnh cho slide: `platform/demo/screenshots/`.
- Lô mẫu chính: `TC-A-08-03-01`.
- Lô bất thường: `KB-A-06-02`.
- Cảnh báo lệch máy M4 ở giờ 1107.
- Nút "↺ Đặt lại dữ liệu demo" (ở `/demo` và cuối trang chính) đưa dữ liệu về trạng thái đầu.
- Trang chính `/` = hành trình 3D (mở đầu 15–20 giây); `/demo` = 7 cảnh cho 90 giây chính.

## 4. Việc còn lại (theo thứ tự ưu tiên)

**Trước 22:00 ngày 10/12 (nộp sơ khảo, email vieniptd@gmail.com):**
- [ ] Điền tên đội, thành viên, vai trò, liên hệ: bảng đầu thuyết minh, Phụ lục A, Phụ lục F (chữ ký), slide `cover` và `doi-ngu`.
- [ ] Mục 3.7: điền hoặc xóa "[số phản hồi, tỷ lệ quan tâm – điền sau]".
- [ ] Gọi VietFiber để xác nhận các giả định cần kiểm chứng:
  - phí gia công 45.000 đ/kg
  - giá xơ thô tự tách 170.000 đ/kg
  - lượng lá/ha
  - ý kiến về cổ phần ≤10% và lớp N (vẫn là "đề xuất, cần thống nhất với tác giả")
- [x] Xuất PDF slide: `deck/DuaTex Hub - Slide.pdf` (tạo lại: `node deck/export.mjs`); gửi kèm PDF thuyết minh và `data/DuaTex Hub - Bang tinh tai chinh.xlsx`.

**Lệch số liệu cần quyết (chưa tự sửa, theo quy tắc "báo trước khi sửa"):**
- [x] Ngưỡng giá thống nhất **304.400** (model) ở slide `do-nhay`, `CONTEXT.md`, prompt nền tảng (đã sửa 10/12 theo quyết định của người dùng).
- [ ] CO₂ theo lô trong nền tảng ≈ **1.850 kg/t**, vì có tính điện ở trạm. Hồ sơ VietFiber ghi **246 kg/t**. Thuyết minh vẫn dùng số của VietFiber, kèm ghi chú "sẽ thẩm định". Cần chọn cách trình bày thống nhất trước khi demo.
- [ ] Slide vẫn dùng "cúi ghép", khớp thuyết minh. Có thể thêm một dòng giải thích trên slide `san-pham`.
- [ ] Bản Claude Doc của thuyết minh chưa cập nhật theo bản mới. Nguồn đúng là `docs/thuyet-minh.md`.

**11–17/12 (trước bán kết 18/12):**
- [ ] Lấy 1–3 thư ý định mua (LOI) hoặc email quan tâm từ nhà máy sợi.
- [ ] Tập pitch 10' + 5' phản biện (bán kết), 5' + 5' (chung kết); chuẩn bị Q&A.
- [ ] Chạy thử demo trên máy trình chiếu, mở mạng LAN cho điện thoại quét QR; chụp lại ảnh nếu giao diện đổi.

## 5. Quy tắc không được quên
- Mọi số khớp `model/financial_model.py`. Đổi giả định thì làm theo thứ tự: sửa model → `python model/build_xlsx.py` → `bash docs/build.sh` → sửa slide.
- Pháp lý viết đúng: "đơn sáng chế 1-2026-06654 đã công bố, đang thẩm định nội dung". Không viết "đã cấp bằng".
- Không viết "xơ có DPP". DứaTex cung cấp **gói dữ liệu lô** cho DPP của nhãn hàng.
- Dữ liệu nông dân trong demo là dữ liệu giả. Trang lô công khai chỉ hiện HTX và vùng.
