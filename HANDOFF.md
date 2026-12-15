# HANDOFF – DứaTex Hub (cập nhật 15/12/2026)

Đọc theo thứ tự: `CLAUDE.md` (quy tắc) → `CONTEXT.md` (nguồn sự thật) → mục 0 dưới đây (trạng thái mới nhất) → các mục 1 trở đi (lịch sử phiên 10–11/12).

## 0. Phiên 15/12 – chuẩn bị bán kết 18/12

> Nhánh `main`. **Chưa commit** gì trong phiên này (xem `git status`): toàn bộ sửa dưới đây đang nằm trong working tree.

### Mục tiêu
Đội IT Hust (ĐHBK Hà Nội) thi bán kết IP Open Connect 2026 chiều 18/12: nói 10 phút, phản biện 5 phút. Đầu ra cần có:
1. **Kịch bản nói** được người dùng duyệt.
2. **Video tổng duyệt** của bài nói: giọng từng thành viên clone bằng VoiceStudio (https://github.com/debpalash/voicestudio), ghép slide và quay demo DứaTex OS.
3. **Hồ sơ khớp số liệu tuyệt đối:** thuyết minh, slide, xlsx và DứaTex OS trùng nhau.

Người dùng phải duyệt lời nói và hình **trước khi render**.

### Trạng thái hiện tại
**Đã xong:**
- **Kịch bản bản 5** tại `video/demo/kich-ban.md`, đã sửa qua 4 vòng phản biện BGK mô phỏng.
  - Dài ≈9:20 theo số chữ, cộng khoảng 15 giây cho ba chỗ nói chậm.
  - Bản cũ lưu ở `kich-ban-v1..v4.md`; bảng đối chiếu hồ sơ BTC nằm ở `kich-ban-v4.md` mục 1.
  - Phân vai: Hiệp mở/gọi vốn/kết; Khánh sáng chế/giải pháp/sản phẩm; Giang (CFO) phát hiện/lộ trình/tài chính; Vũ (CMO) thị trường/cạnh tranh/mô hình; Mạnh demo.
- **Đọc lại hồ sơ gốc BTC** (thư mục Drive "XƠ TỪ LÁ DỨA", ID trong CONTEXT §3). Kết quả đã ghi vào CONTEXT §3 "Đối chiếu lại 15/12".
- **Đồng bộ hồ sơ theo bản 5**, người dùng duyệt bằng câu "Sửa ngay":
  - 81% → **95,6%**.
  - Chủ đơn = **ThS. Trần Thị Mỹ Hải**; VietFiber là đơn vị triển khai.
  - "lãi gộp" → **"số dư đảm phí"** ở mọi nơi.
  - **5 cổng giải ngân** (≥5 hợp đồng khung ≥250 t/năm giá ≥304.400; xơ thô ≤200k; QC; hợp đồng chuyển giao; hạn mức vốn lưu động).
  - Hạn mức tín dụng **~9 tỷ** (đề xuất, ngoài vốn cổ phần, lãi vay chưa tính).
  - Cổ phần **10% sau đợt 1 → 40% sau đợt 2**, cùng giá (định giá trước đầu tư 45 tỷ).
  - Trả gói 25 tỷ theo nghiệm thu (đề xuất).
- **Slide:** 18 trang = 16 + 2 phụ lục Q&A (`phu-luc-kinh-te`, `phu-luc-von`). Không tràn lề. PDF tại `deck/DuaTex Hub - Slide.pdf`.
- **Thuyết minh:** dựng lại thành 44 trang (DOCX + PDF trong `docs/`), hình minh họa vẽ lại. **xlsx** dựng lại.
- **DứaTex OS:**
  - Nhãn "Số dư đảm phí/kg".
  - `FUNNEL_GOAL.contracts` = 5 (`lib/ai/sales.ts`).
  - `FUNDING.creditLine` = 9_000 (`lib/calc/cash.ts`).
  - `rawShareOfVc` có tính hao hụt (`lib/journey.ts`).
  - `npx vitest run` đạt 129/129; `npx tsc --noEmit` sạch.

- **Kiểm demo (tối 15/12):** `/dieu-hanh` năm 2028 + "Xơ thô 200k" cho 74.240 → 56.540 đ/kg (đã thành check e2e). Ảnh 1600×1000@2x: `platform/demo/screenshots/04c-nam-2028-xo-200k.png` – đã thay ảnh `deck/assets/os-dieu-hanh.jpg` của slide `nen-tang-so` (ảnh cũ còn ghi "Lãi gộp", năm 2030) và sửa chú thích; PDF xuất lại.
- **e2e 118/118 đạt** sau khi sửa các chỗ còn theo số cũ: UI `/ban-hang` và facts AI ghi "≥3 HĐ" → lấy từ `FUNNEL_GOAL` (5); e2e cổng giải ngân (2/5 → ghi HĐ thứ 3 → còn thiếu 2, ảnh đổi tên `06c-ghi-hop-dong.png`); hạn mức 9,0 tỷ; `KICH_BAN_DEMO.md` cảnh 6 không còn "cổng chuyển xanh".
- **Sửa lỗi nút "Đặt lại dữ liệu demo" trên Windows:** kết nối SQLite giữ ở `globalThis` (`lib/db/client.ts`), trước đó bản build giữ nhiều bản sao module nên `/api/reset` không đóng được file → EPERM.

- **Video tổng duyệt – đường ống xong, chờ giọng** (`video/rehearsal/make.mjs`, đọc lời và mốc giờ thẳng từ `kich-ban.md` mục 5):
  - `lines` → `video/rehearsal/audio/LOI-DOC.md`: 19 câu, mỗi câu một file (`01.wav`…`15.wav`, cảnh 10 chia `10a`–`10e`).
  - `demo` → quay cảnh 10 bằng Playwright (57 s: trạm cân 420 kg, phân cấp A, lô QR → biểu đồ trạm B → 2028 + "Xơ thô 200k" 74.240 → 56.540 → bảng H1–H5). Tự báo lỗi nếu số lệch.
  - `video` → `video/rehearsal/dist/DuaTex Hub - Tong duyet ban ket.mp4`. Bản nháp im lặng 9:20 đã dựng; có file giọng thì cảnh dài theo giọng thật, cảnh 10 báo câu nào tràn khung.
  - Cả 5 thành viên đã đồng ý clone giọng (người dùng xác nhận 15/12). Câu mẫu để ghi: `video/demo/voices/CAU-MAU.md`. File giọng bị `.gitignore`.
  - VoiceStudio v0.6.1: bộ cài đã tải, SHA256 khớp, ở `C:\Users\Admin\Downloads\voicestudio-0.6.1\`. GPU 4 GB → dùng engine OmniVoice GGUF (Q4_K_M); engine mặc định cần 6 GB. Cloning GGUF cần lời đọc của file mẫu (có sẵn trong CAU-MAU.md). Chưa rõ VoiceStudio có API tổng hợp hàng loạt; nếu không thì tạo 19 câu trong app (hàng đợi).

**Chưa làm hoặc chưa kiểm:**
- Chưa có giọng mẫu, chưa cài VoiceStudio, chưa clone giọng. Chưa chuẩn hóa cách đọc số (vd "1-2026-06654", "ThS.") cho TTS – nghe thử rồi sửa.
- OneDrive khóa ảnh vừa ghi trong `demo/screenshots` → chạy e2e với `E2E_SHOTS=<thư mục tạm>` rồi chép ảnh về.

### Tệp liên quan
| Tệp | Vì sao |
| --- | --- |
| `video/demo/kich-ban.md` | Kịch bản bản 5. Mục 5 là lời từng cảnh; mục 6 là việc đội phải quyết; mục 8 là Q&A; mục 9 là checklist |
| `deck/slides/*.html`, `deck/charts.py`, `deck/deck.json` | Slide. Biểu đồ sinh bằng `python deck/charts.py`; xuất bằng `node deck/export.mjs` (in ra danh sách slide tràn lề) |
| `docs/thuyet-minh.md`, `docs/build.sh`, `docs/charts/*.py` | Thuyết minh. `bash docs/build.sh` dựng hình, DOCX và PDF (cần `soffice` và `pdftotext`) |
| `model/financial_model.py`, `model/build_xlsx.py` | Nguồn số liệu duy nhất; dựng lại xlsx |
| `platform/lib/ai/sales.ts`, `lib/calc/cash.ts`, `lib/journey.ts`, `components/KpiDashboard.tsx`, `components/CashPlanner.tsx`, `tests/ai.test.ts` | Các chỗ đã sửa trong DứaTex OS |

### Đã thử và hỏng (đừng lặp lại)
- **Ghi file bằng Python `Path.write_text` / `open(...,'w')` trên Windows:** tự đổi LF thành CRLF. Hậu quả: `docs/build_docx.js` không nhận tiêu đề markdown (mục lục rỗng, PDF hiện nguyên `#`). Cách đúng: ghi bằng `write_bytes(s.encode())` hoặc dùng công cụ Edit. Đã đưa mọi tệp về LF.
- **`npm install --no-save docx`** ở thư mục gốc đã xóa `playwright` (gói ngoại lai) khỏi `node_modules`. Phải cài cùng lúc: `npm install --no-save docx@9 playwright@1.64.0`. Bản 1.64.0 khớp trình duyệt có sẵn `ms-playwright/chromium-1248`; bản mới hơn đòi tải trình duyệt khác.
- **Kịch bản bản 2–3 ghi "đơn của VietFiber"** là sai. Công báo mục (75) ghi chủ đơn là cá nhân Trần Thị Mỹ Hải.
- **Con số 81% (= 260.000 / 320.760)** bỏ sót hao hụt 46.800 mà bảng hòa vốn của tác giả ghi riêng.
- **Demo dùng năm 2030 nhưng nói 324 tấn** là lệch: năm 2028 tự làm 50%. Demo đúng: chọn năm 2028 trong ô "Năm", bấm "Xơ thô 200k", số dư đổi 74.240 → 56.540 (≈5,73 tỷ/năm).

### Hướng đi hiện tại
Phản biện lần 4 khuyên **chốt kịch bản**. Công sức còn lại nên dồn vào:
- Bằng chứng thật: gọi ít nhất một nhà máy sợi; xác định vùng và HTX cụ thể.
- Luyện Q&A.
- Làm video tổng duyệt.

### Việc tiếp theo
1. ~~Commit~~ (xong: `3579e51` + commit kiểm demo 15/12).
2. ~~Kiểm `/dieu-hanh` năm 2028~~ (xong, xem trên). Ảnh `04c` đã thay vào slide `nen-tang-so`.
3. Chờ đội gửi: file giọng mẫu 20–40 giây mỗi người kèm lời đồng ý clone giọng, và các quyết định ở `kich-ban.md` mục 6.
4. Clone giọng bằng VoiceStudio → đọc từng câu trong mục 5 → kiểm chữ bằng Whisper → quay demo bằng Playwright theo bảng cảnh 10 (làm luôn video demo dự phòng) → dựng → MP4 1080p.
5. Nếu đội quyết tính lãi vay hạn mức: sửa `model/financial_model.py` → `python model/build_xlsx.py` → `python deck/charts.py` → sửa số trong thuyết minh và slide → `bash docs/build.sh` → `node deck/export.mjs`.

### Ràng buộc
- Quy tắc số liệu và pháp lý trong `CLAUDE.md`. Mọi đề xuất chưa hỏi tác giả hoặc nhà đầu tư phải ghi "đề xuất".
- Người dùng duyệt lời và hình trước khi render. Không tự điền tên khách hàng, HTX hay quyền nhà đầu tư.
- Script tính thời lượng: 150 từ/phút + 0,5 s mỗi cảnh, demo cố định 65 s. Chạy bằng `PYTHONIOENCODING=utf-8`.
- ElevenLabs đã dùng cho phim sản phẩm; video tổng duyệt dùng giọng team clone bằng VoiceStudio.

---

## 1. Trạng thái một dòng (phiên 10–11/12)

Thuyết minh đã hoàn thiện theo mẫu BTC (42 trang, Times New Roman 12, 19 hình, có phụ lục thuật ngữ). Nền tảng DứaTex OS chạy được 7 cảnh demo (5 vận hành + 2 AI bán hàng/trợ lý) và qua kiểm thử: 129 unit test, 116 e2e. Trang chính là **hành trình 3D** (mô hình Blender → hạt WebGL, 10 chương theo một ki-lô-gam cúi); 7 cảnh demo chuyển sang `/demo`. **Hồ sơ đã đủ tệp; còn bước gửi email theo `NOP-HO-SO.md`.**

## 2. Đã làm trong phiên này

### Phiên 11/12: slide v3 – họa tiết chìm, bố cục đa dạng
- Họa tiết chìm sinh bằng code (`python3 deck/textures.py` → `deck/assets/tex/`): mắt dứa (lưới thoi) ở góc slide, bó xơ chải trên slide tối, ngọn lá dứa nét mảnh ở slide kết, lưới chấm ở slide nền tảng số. Độ mờ dần vẽ sẵn trong SVG (không dùng `mask-image`, vì Chrome in thành ảnh và PDF nặng 20 MB).
- Ba nền xen kẽ: giấy, xanh xám nhạt (`sage`), xanh rừng (`dark`); vạch vàng tiến độ ở mép trên (từ `--i` do `export.mjs` gán).
- Bố cục mới: `van-de` tách đôi với ảnh lửa thật (trích video VietFiber); `san-pham` thẻ ảnh xơ có giá đặt trên ảnh; `thi-truong` vòng TAM/SAM/SOM (minh họa, không theo tỷ lệ); `mo-hinh` ba thẻ nổi; `nen-tang-so` nền tối; `tai-chinh` dải số liệu tối ở chân; `rui-ro` số thứ tự và nhãn mức; `doi-ngu` chữ lồng tên.
- PDF 7,4 MB, 16 trang, không tràn lề.

### Phiên 10/12 tối: slide và phim theo chuẩn "enterprise"
**Slide v2** (`deck/`): hệ thiết kế mới trong `deck/deck.css`.
- Chữ: Be Vietnam Pro (tiêu đề 600, kéo chữ chặt) + IBM Plex Mono cho nhãn, nguồn, số trang.
- Màu: giấy #FBFAF6, rừng #10322A, một màu nhấn vàng dứa. Biểu đồ dùng xanh ngọc #00836F / cam đất #D9652A, đã chạy bộ kiểm tra mù màu và tương phản.
- Mỗi slide có khung cố định: nhãn chương (01 Bối cảnh · 02 Giải pháp · 03 Tài chính), tiêu đề là một câu kết luận, chân trang có nguồn và số trang.
- Bỏ thẻ bo góc và mũi tên; thay bằng cột kẻ mảnh, mốc thời gian, số lớn.
- 9 biểu đồ SVG **sinh từ `model/financial_model.py`** bằng `python3 deck/charts.py` (chèn giữa `<!--chart:x-->…<!--/chart:x-->`), gồm:
  - cơ cấu chi phí 95,6% và số dư đảm phí ×4;
  - thời hạn bảo hộ so với kế hoạch;
  - chi phí chế biến theo công nghệ;
  - số khách; sản lượng theo năm;
  - dòng tiền lũy kế + điểm hoàn vốn;
  - NPV theo kịch bản;
  - cơ cấu 30 tỷ theo 2 đợt.
  Script tự kiểm `assert` biến phí/kg đối chứng khớp model.
- Ảnh: tư liệu VietFiber (bìa dạng đơn sắc, 5 ảnh nhỏ ở slide giải pháp); màn hình bảng điều hành thật ở slide nền tảng số (`deck/assets/`).
- `node deck/export.mjs`: kiểm phông chữ tiếng Việt, kiểm tràn so với vạch chân trang → `deck/dist/` và `deck/DuaTex Hub - Slide.pdf`.
- Nội dung giữ nguyên số liệu. Có ba thay đổi nhỏ về câu chữ:
  - slide `mo-hinh` ghi rõ phí gia công 45.000 là giả định;
  - slide `giai-phap` viết "gói dữ liệu lô cho DPP của nhãn hàng";
  - slide `san-pham` bỏ số 246 kg CO₂/t (đang chờ quyết định, xem mục 4).

**Phim sản phẩm v2** (`video/film/`): cùng hệ thiết kế với slide.
- Chữ không chân thay Fraunces. Nhãn chương mono 01–08.
- Danh sách kẻ mảnh thay "viên thuốc". Thẻ chú thích trắng thay hộp kính.
- Cảnh sản phẩm (trạm → tường màn hình) chuyển sang nền sáng, kiểu phim SaaS. Ảnh thực địa được chỉnh màu đồng bộ.
- Nhạc: dời lưới nhịp và cú nhấn từ 28,2 s sang 30,9 s cho trùng lúc logo DứaTex OS hiện.
- 3D Blender: ruộng có trời giờ vàng (thay nền xám); thùng cúi màu kem viền vàng (thay màu cam).
- Cảnh hồ sơ lô không còn ghi "1.847 kg/t". Lý do: số CO₂ đang chờ đội quyết định.

**Video giới thiệu 2 phút**: khung phụ đề theo hệ mới (nền rừng sẫm, viền mảnh, số cảnh), dựng lại từ slide v2.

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

**3D – đang làm dở (10/12):** người dùng nhận xét cảnh hạt "nhìn như hạt, chưa phải khối hoàn chỉnh". Đã kiểm tra: mô hình cũ `platform/public/models/journey.glb` render dạng khối rất thô (lá phẳng, máy là khối hộp, búp sợi thưa). Đã thay bằng 3 cảnh dựng lại bằng Blender + Cycles:
- `video/film/blender/hero.py -- <field|decort|can> <thư_mục> [--still N]`: ruộng dứa (lá chữ V, quả có mắt, đất đỏ, hàng tới chân trời), máy tách xơ (thân xanh như máy VietFiber, băng tải chở lá, trục ép, động cơ, xơ chảy ra), thùng cúi (cúi xếp vòng, **thẻ hồ sơ lô có QR thật** `assets/tag-lo.png` do `blender/make_tag.py` tạo, búp sợi). 108 khung/cảnh, 1280×720, 24 mẫu + khử nhiễu, ~12–22 s/khung trên CPU (tổng ~80 phút).
- Cần bpy: `python3 -m venv .venv-bl && .venv-bl/bin/pip install bpy` (Blender 5.3). EEVEE không chạy được (không có GPU/EGL) → dùng Cycles.
- `film.js`/`index.html` đã chuyển S4 sang chuỗi ảnh `dist/hero/<cảnh>_0001.jpg…` (ruộng 22,9 s, máy 26,5 s, thùng 30,0 s; logo DứaTex OS hiện trên cảnh thùng). Sân khấu hạt và `src/entry.ts` đã bỏ khỏi phim.
- **Việc tiếp theo:** render xong 3 cảnh vào `video/film/dist/hero/` → `node video/film/render.mjs --at 24,28,32` xem thử → `node video/film/render.mjs` → ghép nhạc (lệnh trong README) → kiểm tra khung → commit mp4 mới. Bản mp4 đang commit **vẫn là bản có cảnh hạt**.
- Trang Hành trình trên web vẫn dùng hạt WebGL từ `journey.glb`; nếu muốn đổi sang khối thì xuất GLB từ các mô hình mới (đề xuất, chưa làm).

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
npm test          # 129 unit test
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
- [ ] Gửi email theo `NOP-HO-SO.md` (tiêu đề, thân email, tệp đính kèm, link Drive cho video).
- [x] Điền tên đội **IT Hust** và 5 thành viên: bảng đầu thuyết minh, Phụ lục A, Phụ lục F, bìa DOCX, slide `cover` và `doi-ngu`. Không ghi SĐT, email. Vai trò CEO/CFO/CMO/CTO/COO do Claude đề xuất theo thứ tự danh sách và ngành; đội đổi lại nếu khác.
- [x] Mục 3.7: bỏ chỗ trống khảo sát, ghi rõ chưa có số liệu khảo sát.
- [ ] Gọi VietFiber để xác nhận các giả định cần kiểm chứng:
  - phí gia công 45.000 đ/kg
  - giá xơ thô tự tách 170.000 đ/kg
  - lượng lá/ha
  - ý kiến về cổ phần ≤10% và lớp N (vẫn là "đề xuất, cần thống nhất với tác giả")
- [x] Xuất PDF slide: `deck/DuaTex Hub - Slide.pdf` (tạo lại: `node deck/export.mjs`); gửi kèm PDF thuyết minh và `data/DuaTex Hub - Bang tinh tai chinh.xlsx`.

**Lệch số liệu cần quyết (chưa tự sửa, theo quy tắc "báo trước khi sửa"):**
- [x] Ngưỡng giá thống nhất **304.400** (model) ở slide `do-nhay`, `CONTEXT.md`, prompt nền tảng (đã sửa 10/12 theo quyết định của người dùng).
- [x] (Đã thêm ghi chú dưới Hình 11 của thuyết minh giải thích hai số.) CO₂ theo lô trong nền tảng ≈ **1.850 kg/t**, vì có tính điện ở trạm. Hồ sơ VietFiber ghi **246 kg/t**. Thuyết minh vẫn dùng số của VietFiber, kèm ghi chú "sẽ thẩm định". Cần chọn cách trình bày thống nhất trước khi demo. (10/12: slide và phim tạm không nêu số nào; nền tảng demo vẫn hiện 1.847.)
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
