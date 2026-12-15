# CONTEXT – Dự án DứaTex Hub (IP Open Connect 2026)

> File bàn giao để tiếp tục làm trong Claude Code. Đọc file này trước, rồi mở `docs/thuyet-minh.md`, `deck/`, `model/`, `data/`.
> Cập nhật lần cuối: 09/12/2026, 22:50 (giờ Hà Nội).

---

## 0. TL;DR

- **Cuộc thi:** IP Open Connect 2026 – "Khởi nghiệp đổi mới sáng tạo" (Cục SHTT – Bộ KH&CN và Cục KHCN&TT – Bộ GD&ĐT).
- **Hạn nộp hồ sơ sơ khảo: hết 10/12/2026.** Nộp qua email `vieniptd@gmail.com`. Bán kết + chung kết: **chiều 18/12/2026 tại ĐH Bách khoa Hà Nội**.
- **Đề tài đã chọn:** sáng chế số 1 – *Công nghệ sản xuất xơ dứa bông hóa* của ThS. Trần Thị Mỹ Hải (tác giả, chủ đơn theo Công báo mục 75); VietFiber là đơn vị triển khai công nghệ.
- **Dự án:** **DứaTex Hub** – doanh nghiệp nhận chuyển giao công nghệ VietFiber, **tự làm chủ xơ thô** qua mạng trạm tách xơ tại HTX (Phần 1 của sáng chế), bán **cúi ghép xơ dứa 338.000 đ/kg** cho nhà máy sợi. Ngách đầu tiên: **"xơ có hồ sơ" cho dệt kim sát da** (tất, đồ lót, khăn).
- **Phát hiện cốt lõi (vũ khí thắng cặp bán kết):** trong phương án của tác giả, mua xơ thô 260.000 đ/kg, cộng hao hụt 46.800 = 306.800 = **95,6% biến phí** (không phải 81%: con số đó bỏ sót hao hụt) → số dư đảm phí chỉ **21.140 đ/kg (6,2%)**. Xơ thô tự làm 170.000 đ/kg: năm 2028 tự làm 50% → **74.240 đ/kg (21,7%)**; từ 2029 tự làm 60% → **84.860 đ/kg (24,8%)**, gấp 4 lần. ("Số dư đảm phí" = doanh thu − chi phí biến đổi; trước 15/12 gọi là "lãi gộp".)
- **Gọi vốn:** **30 tỷ vốn cổ phần, 2 đợt** – 5 tỷ thí điểm (Q1/2027, thuê VietFiber gia công) + 25 tỷ gói chuyển giao (Q4/2027, chỉ khi qua đủ **5 cổng**: đầu ra ≥5 hợp đồng khung ≥250 t/năm giá ≥304.400; xơ thô ≤200k; QC; hợp đồng chuyển giao; hạn mức vốn lưu động). Cổ phần 10% sau đợt 1 → ~40% sau đợt 2 (cùng giá, định giá trước 45 tỷ – đề xuất). Riêng vận hành: hạn mức tín dụng ~9 tỷ (đề xuất; lãi vay chưa có trong mô hình).
- **Bán kết 18/12:** kịch bản nói bản 5 + Q&A + checklist ở `video/demo/kich-ban.md`; trạng thái phiên mới nhất ở `HANDOFF.md` mục 0.
- **Chỉ tiêu (5 năm, không giá trị cuối kỳ):** NPV@12% **33,4 tỷ**, IRR **54%**, hoàn vốn **2,9 năm**, hòa vốn ~15% công suất.
- **Nền tảng số DứaTex OS:** 4 lớp, 17 tính năng, mỗi tính năng gắn một điểm đau trong hồ sơ VietFiber (xem §7). Đây là phần cần hoàn thiện thêm trong Claude Code.

---

## 1. Các sản phẩm đã có và nơi lưu

| Sản phẩm | Nơi lưu | Trạng thái |
| --- | --- | --- |
| Thuyết minh kế hoạch khởi nghiệp (bản chính) | Claude Doc: https://claude.ai/artifact/L7qGx4cd8f9wd22ujA3uZe · bản xuất: `docs/thuyet-minh.md` | Đã nộp sơ khảo; bản 15/12 khớp kịch bản bán kết (DOCX/PDF 44 trang trong `docs/`) |
| Slide thuyết trình (16 slide + 2 phụ lục Q&A, có speaker notes; PDF `deck/DuaTex Hub - Slide.pdf`) | Claude Slides: https://claude.ai/artifact/RwW9jsbj5muYMjtwmDbWjr · mã nguồn: `deck/` | Đồng bộ với kịch bản bán kết bản 5 (15/12) |
| Bảng tính tài chính có công thức (125 công thức, 0 lỗi) | `data/DuaTex Hub - Bang tinh tai chinh.xlsx` | Khớp 100% với thuyết minh và slide |
| Mô hình tài chính Python | `model/financial_model.py` (hàm `run()`), `model/build_xlsx.py` | Dùng để tái tạo xlsx và chạy độ nhạy |
| Video giới thiệu (~2 phút, slide + quay màn hình, phụ đề) | `video/DuaTex Hub - Video gioi thieu.mp4` (`video/make_video.mjs`) | Xong; chưa có lời thoại |
| Phim sản phẩm DứaTex OS (96 s, kiểu SaaS, có nhạc) | `video/DuaTex OS - Phim san pham v2.mp4` (bản dựng của đội, dùng để nộp); bản trước: `video/DuaTex OS - Phim san pham.mp4` (`video/film/`) | Xong – cảnh 3D dựng khối bằng Blender/Cycles; v2 thêm nhịp dựng và hiệu ứng âm thanh (10/12) |
| Nền tảng số DứaTex OS (demo chạy được) | `platform/` (README, KICH_BAN) | 11 màn hình, 129 unit + 116 e2e test |
| Kịch bản bán kết + video tổng duyệt | `video/demo/kich-ban.md` (bản 5; bản cũ `kich-ban-v1..v4.md`) | Kịch bản đã xong; video chưa làm (chờ giọng mẫu) |
| Phim sản phẩm có lời MC (ElevenLabs "Đức – Clear, Calm MC") | `video/DuaTex OS - Phim san pham v3.mp4` (`video/film/vo/`) | Người dùng đã duyệt |
| Tài liệu chiến lược (phân tích thể lệ, so sánh 4 sáng chế, góc nhìn BGK) | Claude Doc: https://claude.ai/artifact/8eQtdBPBsRJgTQAFJ1N9fN | **Lưu ý:** số tài chính trong tài liệu này là bản cũ (7 năm, IRR ~57%) – KHÔNG dùng khi nộp |

**Quy tắc nhất quán:** mọi con số trong thuyết minh, slide và xlsx phải khớp với `model/financial_model.py`. Nếu đổi giả định → chạy lại model → cập nhật cả 3.

---

## 2. Thể lệ – những điểm quyết định cách viết

**Hồ sơ sơ khảo:** (1) Bản thuyết minh theo mẫu BTC (`Mau_ban_thuyet_minh_IP_OPEN_CONNECT.docx` trong thư mục Drive gốc: I. Thông tin chung · II. Vòng 1, 7 mục · III. Vòng 2, 5 mục · IV. Phụ lục; Times New Roman 12 – thuyết minh đã khớp mẫu từ 11/12/2026); (2) Slide; (3) Khuyến khích: video, bảng tính tài chính, khảo sát thị trường. Tiếng Việt. Email tiêu đề: `[IPOpen Connect 2026] – [Tên đội] – [Tên trường] – [Tên sáng chế/công nghệ]`.

**Mục III.1 Kế hoạch khởi nghiệp:** tính mới/sáng tạo của sáng chế · sản phẩm & mô hình KD · giải pháp thị trường · chiến lược KD · quy mô & vận hành · hiệu quả tài chính (vốn, chi phí, doanh thu, lợi nhuận, hòa vốn, hoàn vốn) · lộ trình & rủi ro.
**Mục III.2 Kêu gọi đầu tư:** nhu cầu vốn · sử dụng vốn · hiệu quả đầu tư · tính khả thi · thuyết phục nhà đầu tư.

| Vòng | Hình thức | Thang điểm |
| --- | --- | --- |
| Sơ khảo (chấm 11–13/12) | Hồ sơ; chọn 6 đội, xét theo từng nhóm sáng chế | Hiểu sáng chế 20 · Thị trường 20 · Mô hình KD 25 · Tài chính 25 · Chất lượng hồ sơ & minh chứng 10 |
| Bán kết (18/12) | 10' trình bày + 5' phản biện; 2 đội cùng sáng chế đấu cặp; tác giả giới thiệu 10' trước | Hiểu sáng chế 15 · Thị trường & đối thủ 20 · Mô hình KD 25 · Tài chính & vốn 25 · Thuyết trình 15 |
| Chung kết (18/12) | 5' pitch + 5' đối thoại; 3 đội, mỗi đội 1 sáng chế | Vốn & sử dụng vốn 25 · **Hiệu quả đầu tư & thu hồi vốn 30** · Khả thi & rủi ro 20 · Tiềm năng thương mại 15 · Thuyết phục 10 |

- Tie-break sơ khảo/bán kết: mô hình KD → tài chính. Chung kết: **khả thi & rủi ro** → tiềm năng thương mại.
- "Phù hợp định hướng thương mại hóa của tác giả" lặp lại 3 lần → phương án phải bám hướng của VietFiber.
- Trung thực/có căn cứ là bắt buộc; thông tin giả có thể bị hủy kết quả → mọi giả định đều ghi nguồn hoặc "giả định – cần kiểm chứng".
- Giải: Nhất 10tr, Nhì 6tr, Ba 4tr, KK 2tr. Điểm bán kết không cộng vào chung kết.
- Mâu thuẫn trong thể lệ: ghi "ba sáng chế" nhưng liệt kê bốn → cần hỏi BTC.

---

## 3. Dữ liệu sáng chế & VietFiber (từ thư mục Drive BTC cung cấp)

**Drive:** thư mục gốc `1RXfxm69O-g5Rm-aVRsLseoj8bKZs6w5s`; thư mục "XƠ TỪ LÁ DỨA" `1uYR9eypGi0MkENm7OVq0TcSyl4i2WyuU` gồm: Công báo `CB467A1 - Xơ dứa.pdf`, `VietFiber chuyển giao công nghệ.docx`, `VietFiber - tính điểm hòa vốn và thời gian thu hồi vốn.xlsx`, `Slide - Xơ dứa - Ke_hoach_khoi_nghiep.pdf`, `VietFiber.pptx`.

**Tư liệu hình ảnh trong `VietFiber.pptx`:** ~40 ảnh (ruộng dứa từ trên cao, kênh ruộng, cấp lá, máy tách xơ, xơ bông hóa, nhà máy thực nghiệm Tân An, P4G/Thủ tướng, giấy chứng nhận giải thưởng) + 1 clip 7 s phun thuốc/đốt lá (1280×720). Ảnh nhỏ (~400–1.000 px). Đã trích vào `video/film/assets/`; không dùng ảnh lãnh đạo/chứng nhận trong phim.

**Pháp lý:** Đơn sáng chế **1-2026-06654**, nộp 05/08/2026, công bố 15/09/2026 (Công báo SHCN 467A), đã yêu cầu thẩm định nội dung – **chưa cấp bằng**. Tên: "Hệ thống thiết bị sản xuất lá dứa thành xơ bông hóa". Chủ đơn: Trần Thị Mỹ Hải.
- **Phần 1:** module tách lá tươi thành chùm xơ libe khô (băng tải + trục dao).
- **Phần 2:** dây chuyền tách xơ đơn (cắt xơ thô, đánh xơ, phân tách thô, làm sạch 5 trục, phân tách tinh 2 đợt, lọc bụi tinh).
- Quy trình: tách xơ → ép nước → phơi → bông hóa → cắt → đánh → chải → làm sạch → ép kiện.

**Công ty:** CTCP Nghiên cứu, Đầu tư và Phát triển Xơ sợi Tự nhiên Việt Nam (VietFiber), MST 0110554515. Nhà máy thực nghiệm: 362 Nguyễn Văn Cương, P. Khánh Hậu, Tây Ninh (Long An cũ). Hotline 0989 202 718 / 0834 325 638, vietfiber0112@gmail.com, vietfiber.net. Minh chứng: P4G 2025, Giải Nhất toàn quốc Phụ nữ khởi nghiệp 2024, Bộ KH&CN kiểm tra quy trình.

**Công nghệ "3 Không" (không nước, không hóa chất, không xả thải):**

| Tiêu chí / tấn xơ | Nước + hóa chất | Dùng nước | VietFiber (cơ học khô) |
| --- | --- | --- | --- |
| Chi phí chế biến (đ/kg) | 64.973 | 45.431 | **7.714** (điện 6.000 + nhân công 1.714) |
| Nước (m³/t) | 400 | 400 | 0 |
| CO₂ (kg/t) | 3.678–3.924 | – | **246** (tính cùng CCS) |
| Vốn nhà máy | ~500 tỷ | ~25 tỷ | 25 tỷ |
| Đầu ra | xơ rời | xơ rời | **cúi ghép** (bỏ qua cung bông + chải thô ở nhà máy sợi) |

Trồng bông: 8.920 m³ nước/t (số VietFiber). CO₂ tránh được: 4.500 kg CO₂/t xơ (số VietFiber) = ~3.000 kg do thay thế trồng bông + ~1.500 kg do không đốt lá (biểu đồ VietFiber [5]; thuyết minh 5.5).

**Định hướng thương mại hóa của tác giả:** (1) chuyển giao công nghệ + thiết bị trọn gói **25 tỷ/dự án**, 16 hạng mục máy (nhiều máy đã qua sử dụng), công suất 1,5 t/ngày, xưởng ~1.000 m², điện 3 pha 104,6 kW, 3–4 công nhân/ca, 11 lao động trực tiếp; (2) **mạng trạm sơ chế xơ thô vệ tinh** sát vùng trồng; sắp ra **máy tách xơ thô mini 30–70 kg/ca**, giá 1/10–1/15 máy Trung Quốc (máy TQ 100 kg/ca, chào 87.000 USD); (3) sản phẩm: xơ/cúi ghép giá mục tiêu **13.000 USD/t = 338.000 đ/kg**, sợi pha (Ne 10–30), vải dứa, B2C **"Tất Dứa Mộc" 78.000 đ/đôi**; (4) mở rộng đa xơ libe (tre, gai xanh, gai dầu, lanh).

**Kinh tế đơn vị của tác giả (đ/kg xơ bông hóa):** giá bán 338.000 + phế phẩm 3.900 (Excel) / 4.680 (slide). Biến phí 320.760 = xơ thô 260.000 + hao hụt 46.800 (~18%) + vận chuyển 2.000 + điện 5.021 + nhân công 3.667 + vật tư 2.222 + bao bì 1.050. Định phí 544,17 tr/tháng = khấu hao 20 năm 104,17 + thuê 100 + bộ máy 40 + lãi vay 250 + khác 50. Số dư đảm phí 21.140–21.920 đ/kg. Slide tác giả: 324 → 432 → 540 t (2027–2029), DT 111 → 148 → 185 tỷ, hòa vốn 55,2%, hoàn vốn 5,58 năm. TAM/SAM (tác giả): xơ dệt toàn cầu 135 tr t (2026) → 160 tr t (2034); xơ dứa 108.300 t → 190.500 t; "thị trường có thể phục vụ" 11,9 t (2025), 71,5 t (2026).

**6 điểm vênh trong hồ sơ tác giả (hỏi khéo, không "bắt lỗi"):**
1. Công suất: docx/slide 45 t/tháng vs Excel 90 t/tháng (Excel cho hoàn vốn 1,75–3,6 năm; slide 5,58 năm).
2. Thị trường phục vụ 71,5 t (2026) vs kế hoạch bán 324 t (2027).
3. Vốn lưu động không nằm trong 25 tỷ (biến phí ~8,66 tỷ/tháng ở 60%).
4. Định phí có lãi vay 250 tr/tháng nhưng phương án là gọi vốn.
5. Khấu hao 20 năm cho máy phần lớn đã qua sử dụng.
6. Lương bộ máy gián tiếp 40 tr/tháng – quá thấp.

**Đối chiếu lại hồ sơ gốc ngày 15/12** (đã đọc Công báo, docx 7 trang, xlsx 2 sheet, 11/12 trang slide tác giả; chưa đọc lại VietFiber.pptx):
- **Chủ đơn:** Công báo mục (75) ghi chủ đơn là cá nhân **Trần Thị Mỹ Hải**, không phải VietFiber. Mọi thỏa thuận khai thác phải có chủ đơn.
- **95,6%:** bảng hòa vốn ghi riêng dòng "tiêu hao nguyên liệu 46.800" (= 18% × 260.000). Vì vậy xơ thô kèm hao hụt chiếm 95,6% biến phí. Tác giả gọi khoản 21.140 là "chênh lệch thu – biến phí", tức số dư đảm phí.
- **Máy tách xơ mini 30–70 kg/ca:** docx ghi "sắp tới sẽ cho ra đời", tức **chưa có sẵn**. Cần chốt mốc giao trước Q1/2027.
- **Gói 25 tỷ:** gồm 16 hạng mục, nhiều máy đã qua sử dụng; công suất 1,5 t/ngày. Không gồm nhà xưởng (~1.000 m², thuê ~100 tr/tháng – đã có trong định phí 1,2 tỷ/năm của đội) và vốn lưu động. **Chưa rõ có gồm lắp đặt không.**
- **Giá trị cho khách:** cúi ghép giúp nhà máy sợi bỏ qua cung bông và chải thô (hai công đoạn khó nhất với xơ 100% dứa), giảm dừng máy vệ sinh, tránh lẫn xơ. Đây là tuyên bố của VietFiber, phải kiểm chứng qua 8 lần chạy thử.
- **Slide kế hoạch của tác giả:** lộ trình 3 → 5 → 6 khách cho 324 → 432 → 540 t (~108 t/khách). Mua toàn bộ xơ thô thì lợi nhuận sau thuế chỉ 0,46 / 2,35 / 4,25 tỷ (2027–2029). Doanh thu/kg 342.680 (phế phẩm 4.680, khác Excel 3.900).
- **Thị trường:** nhu cầu xơ dứa toàn cầu 108.300 t (2026), nên "0,3%" = 324 / 108.300 có nguồn. Tuy vậy, bài nói và slide đã bỏ con số này.

---

## 4. Ba sáng chế còn lại (đã đọc, quyết định KHÔNG chọn)

| Sáng chế | Tóm tắt | Lý do không chọn |
| --- | --- | --- |
| Nano Ag nông nghiệp | **Bằng độc quyền 20048** (cấp 2018, nộp 2015); chủ bằng CTCP Truyền thông Trường Thành + TNHH AJA VN; tác giả Nguyễn Bình Phương; gel nano Ag từ vỏ tôm, tinh bột ngô, giấm tre, khử bằng hydrazin + UV; 100.000 L/năm, giá thành 100.000 đ/L, bán 130.000 | Phải đăng ký thuốc BVTV trước khi bán; thử nghiệm 2017 là Nano S500 (50% Cu) không lặp lại; bảng KT có ô sai |
| Bê tông trang trí – truyền sáng | Đơn 1-2024-04068 (Tăng Văn Lâm, Võ Đình Trọng – ĐH Mỏ Địa chất); không xi măng, không sợi quang, dùng kính phế thải + tro bay + xỉ; doanh thu 400 → 600 → 700 tr (2024–2026); gọi 1 tỷ | Ngang điểm (3,9/5) – **phương án dự phòng**; thị trường ngách nhỏ |
| Màng đa lớp PHSH (BABIO, TS. Bùi Xuân Thanh) | Không có công báo sáng chế, chỉ chứng nhận TÜV; pilot 9 tỷ không có P&L; giai đoạn 1 = 400 tỷ | Cơ sở SHTT không rõ; đề tài quen, đông đội |

Điểm chấm (trọng số chung kết + lợi thế bán kết): Xơ dứa 3,9 · Bê tông 3,9 · Nano Ag 3,0 · Màng 3,0.

---

## 5. Mô hình tài chính DứaTex Hub (nguồn sự thật: `model/financial_model.py`)

**Giả định:**

| Biến | Giá trị | Nguồn |
| --- | --- | --- |
| Giá bán cúi/xơ | 338.000 đ/kg | Tác giả |
| Phế phẩm | 3.900 đ/kg | Excel tác giả |
| Giá mua xơ thô | 260.000 đ/kg | Tác giả |
| **Giá thành xơ thô tự làm** | **170.000 đ/kg** | Đội; bottom-up ~70.000 (lá 21k, nhân công 12k, điện 3k, phơi 5k, vận chuyển 5k, khấu hao trạm 7k, quản lý/HTX 15k) – **cần VietFiber xác nhận** |
| Tỷ lệ tự làm | 50% (2027–28), 60% (2029+) | Đội |
| Hao hụt | 18% | Tác giả |
| Chế biến tại nhà máy | 13.960 đ/kg | Tác giả |
| **Phí gia công 2027** | **45.000 + 2.000 đ/kg** | **Giả định – chờ VietFiber báo giá** |
| Công suất | 45 t/tháng = 540 t/năm; huy động 60/80/90/90% (2028–31); 2027 gia công 96 t | Tác giả/đội |
| Định phí tiền mặt | 1,8 tỷ (2027); 3,84 tỷ/năm (thuê 1,2 + bộ máy 1,44 + bán hàng/chứng nhận/khác 1,2) | Đội |
| Khấu hao | nhà máy 25 tỷ/10 năm (từ 2028); trạm /5 năm | Đội |
| Đầu tư trạm | 1,5 tỷ (2027), 1,0 (2028), 1,0 (2029) – 4 → 8 → 12 máy | Đội |
| Vốn lưu động | 1,5 tháng biến phí | Đội |
| Thuế | 20%, chưa ưu đãi | – |
| Chiết khấu | 12% | – |

**Kết quả (tỷ đồng):**

| | 2027 | 2028 | 2029 | 2030 | 2031 |
| --- | --- | --- | --- | --- | --- |
| Sản lượng (t) | 96 | 324 | 432 | 486 | 486 |
| Doanh thu | 32,8 | 110,8 | 147,7 | 166,2 | 166,2 |
| Biến phí | 28,9 | 86,7 | 111,0 | 124,9 | 124,9 |
| EBITDA | 2,2 | 20,2 | 32,8 | 37,4 | 37,4 |
| LNST | 1,5 | 13,8 | 23,7 | 27,4 | 27,4 |
| FCF | –28,3 | 8,5 | 22,9 | 28,8 | 30,6 |
| Lũy kế | –28,3 | –19,8 | 3,1 | 31,9 | 62,5 |
| Số dư tiền (vốn góp 30 tỷ) | 1,7 | 10,2 | 33,1 | 61,9 | 92,5 |

- NPV@12% (5 năm) 33,4 tỷ · IRR 54% · hoàn vốn 2,9 năm · số dư đảm phí/kg 84.860 (24,8%) · hòa vốn ~83 t/năm (15%).
- 10 năm (2032–36 = 2031): IRR 68%, NPV 101 tỷ.
- Đối chứng "mua 100% xơ thô" (cùng giả định): NPV5 –30,2 tỷ, IRR âm; 10 năm IRR ~5%.

**Độ nhạy (5 năm):**

| Kịch bản | IRR | NPV (tỷ) | Hoàn vốn | LNST 2031 |
| --- | --- | --- | --- | --- |
| Cơ sở | 54% | 33,4 | 2,9 | 27,4 |
| Xơ thô mua +5% | 46% | 26,7 | 3,1 | 25,0 |
| Sản lượng 80% | 40% | 20,6 | 3,2 | 20,8 |
| Giá bán –5% | 33% | 16,7 | 3,4 | 20,8 |
| Xơ thô tự làm 200k | 28% | 12,4 | 3,6 | 19,1 |
| Giá bán –10% | 12% | ~0 | 4,3 | 14,2 |
| Xấu kép (giá –5% + xơ thô 200k) | 6% | –4,5 | 4,6 | 12,5 (10 năm: IRR 30%) |

**Ngưỡng an toàn (NPV5 = 0):** giá bán ≥ 304.400 đ/kg · xơ thô tự làm ≤ 217.500 đ/kg · sản lượng ≥ 48% kế hoạch.

**Gọi vốn:** Đợt 1 – 5 tỷ (trạm 1,5; VLĐ thí điểm 2,5; mẫu thử/kiểm định/truy xuất 0,6; pháp lý/dự phòng 0,4), điều kiện: thống nhất quyền dùng công nghệ cho thí điểm với chủ đơn + VietFiber, ký ≥2 HTX. Đợt 2 – 25 tỷ (gói chuyển giao, trả theo nghiệm thu – đề xuất), điều kiện 5 cổng: ≥5 hợp đồng khung ≥250 t/năm giá ≥304,4k; xơ thô đo thực tế ≤200k; QC đạt; hợp đồng chuyển giao đã ký; hạn mức VLĐ được duyệt. Hạn mức tín dụng VLĐ ~9 tỷ (đề xuất, ngoài vốn cổ phần; đỉnh nhu cầu ~6,9 tỷ; lãi vay chưa tính). Cổ phần theo đợt cùng giá (định giá trước 45 tỷ): 10% sau đợt 1, 40% sau đợt 2. Nhà đầu tư ~40% cổ phần, doanh nghiệp chia 40% LNST từ 2029 → ~12,5 tỷ (2029–31); MOIC 2,6–3,3x; IRR nhà đầu tư 27–35% (P/E 6–8 cuối 2031). Đề xuất (chưa hỏi tác giả): VietFiber nhận ≤10% cổ phần thay một phần giá gói.

---

## 6. Định vị & các phần chiều sâu đã có trong thuyết minh

- **Mở đầu:** "Hành trình 1 kg xơ" (~80 kg lá, ~25.000 đ cho nông dân, 0 lít nước, 246 g CO₂, ~5 kg sợi pha 20%).
- **Ba điểm mới:** (1) giữ giá trị ở khâu xơ thô; (2) "xơ có hồ sơ" cho dệt kim sát da; (3) danh mục SHTT 4 lớp xây trên bản quyền chuyển giao.
- **1.5 Đặc tính xơ:** cellulose ~81%, lignin ~3,5%, đường kính 20–80 µm, độ bền 413–1.627 MPa, giãn đứt 1,6–4% (→ pha 10–30%); nghiên cứu PolyU 2025 ghi nhận ức chế >90% S. aureus/E. coli/C. albicans trên xơ đã tinh chế → **phải kiểm nghiệm trên xơ khô của VietFiber**. Nguyên tắc tuyên bố xanh có chứng từ (Chỉ thị (EU) 2024/825).
- **2.5 Ngách dệt kim sát da** + nuance DPP: đạo luật ủy quyền ESPR dệt may dự kiến **Q4/2027**; nghiên cứu JRC (05/2026) đề xuất DPP cho may mặc thành phẩm, **xơ/sợi/vải trung gian ngoài phạm vi** → DứaTex cung cấp *gói dữ liệu lô* cho DPP của nhãn hàng, không tự nhận "xơ có DPP".
- **2.6 Ba dòng giá trị:** xơ (doanh thu) · bã lá (để lại HTX) · dữ liệu & carbon (upside). Sàn carbon trong nước vận hành 29/6/2026, thí điểm đến 2028, chính thức 2029; giai đoạn đầu chỉ nhiệt điện, thép, xi măng.
- **3.5 Chân dung 3 người quyết định** (kỹ thuật nhà máy sợi, mua hàng dệt kim, sustainability nhãn hàng); hành trình mua 3–6 tháng.
- **3.6 Năm giả thuyết H1–H5** có ngưỡng đạt/không đạt, gắn mốc giải ngân.
- **4.4 Chiến lược SHTT:** quyền sử dụng sáng chế (HĐ chuyển giao công nghệ + phụ lục li-xăng đăng ký tại Cục SHTT khi có bằng); nhãn hiệu "DứaTex" nhóm 22/23/42 (+ Madrid 2029); quyền tác giả phần mềm; giải pháp hữu ích + bí mật kinh doanh; grant-back cải tiến hai chiều; độc quyền theo vùng nguyên liệu; tránh dấu hiệu trùng "Ananas" (nhãn hiệu của đơn vị khác).
- **5.5 Giá trị từng bên (2030):** nông dân ~7,2 tỷ/năm tiền lá (~25 tr/ha – **suy ra, cần xác nhận**); HTX & lao động ~11 tỷ/năm, ~48 lao động trạm; VietFiber ~4,3 tỷ phí gia công 2027 + 25 tỷ gói; ~24.100 t lá không đốt/năm; ~2.190 t CO₂/năm (hệ số tác giả); ~70 việc làm. Vùng nguyên liệu: 52.000 ha (48.000 ha cho thu hoạch), >860.000 t quả, mục tiêu 55–60k ha 2030, trái vụ 30–40%; tỉnh trọng điểm Ninh Bình, Thanh Hóa, Quảng Nam, Tiền Giang, Kiên Giang. Dự án cần ~285 ha.
- **Bối cảnh vĩ mô:** VN nhập 1,71 triệu t bông năm 2025 (2,88 tỷ USD, ~46% từ Mỹ), nhập khẩu bông lớn thứ 3 thế giới; xuất khẩu dệt may ~46,2 tỷ USD (2025).

---

## 7. DỨATEX OS – ĐẶC TẢ NỀN TẢNG SỐ (phần cần hoàn thiện tiếp)

### 7.1. Mục tiêu
Đặt công nghệ vào 3 biến quyết định lợi nhuận: **giá thành xơ thô, hao hụt, niềm tin vào dữ liệu**. Phục vụ 2 khách: DứaTex (vận hành chuỗi) và **VietFiber (nhân bản mô hình chuyển giao 25 tỷ)**.

### 7.2. Bản đồ điểm đau → tính năng

| # | Điểm đau VietFiber | Bằng chứng | Tính năng |
| --- | --- | --- | --- |
| P1 | Xơ thô đắt | 260k/320,76k biến phí | S1, S2, S3 |
| P2 | Hao hụt lớn, không biết mất ở đâu | 46.800 đ/kg (~18%) là số trung bình | S4, M1 |
| P3 | Xơ thô không đều, phụ thuộc tay nghề | yêu cầu đều màu/độ dài; xơ kết dính | S4, M2 |
| P4 | Máy đã qua sử dụng | phần lớn 16 hạng mục | M3 |
| P5 | Bí quyết nằm trong đầu chuyên gia | cam kết đào tạo trực tiếp mỗi dự án | M2, M4, N2 |
| P6 | Khách chỉ mua khi đã kéo sợi | thị trường phục vụ 71,5 t; bán qua sample kit | T1, T2 |
| P7 | Tuyên bố xanh là số trung bình | 246 kg CO₂, 0 m³; viện dẫn 2024/825, ESPR, DPP | T3, T4, T5 |
| P8 | Vốn lưu động nặng | ~8,66 tỷ/tháng biến phí | T6 |
| P9 | Chuyển giao khó nhân bản đồng đều | 25 tỷ/dự án, "đặt bất cứ đâu" | N1 |
| P10 | Đa xơ libe quanh năm | tre, gai, gai dầu, lanh | M2 |

### 7.3. Kiến trúc: 4 lớp quanh đối tượng **LÔ**
Chuỗi phả hệ: **lô lá → lô xơ thô → kiện bông hóa → thùng cúi → đơn hàng**; mỗi bước ghi khối lượng vào/ra/phế + điện năng → 1 nguồn dữ liệu cho giá thành, QC, hồ sơ khách, báo cáo nhà đầu tư, báo cáo VietFiber.

**Lớp Nguồn (S)**
- **S1 Ứng dụng trạm** – offline-first; "phiếu lá" (hộ, thửa, giờ cắt, khối lượng từ cân Bluetooth, ảnh); lô xơ thô có QR; trả tiền lá qua QR chuyển khoản. KPI: tỷ lệ lá→xơ theo hộ/thửa; 100% lô có hồ sơ; trả tiền ≤24h.
- **S2 Chợ lá** – giá lá theo cấp xơ thô của hộ (từ S4) + khoảng cách + mùa; Zalo hẹn cắt lá **trước** thời điểm nông dân phun thuốc cỏ/đốt; điểm uy tín hộ; HĐ điện tử với HTX. KPI: ≥80% lá theo HĐ (H5).
- **S3 Dự báo nguồn lá** – ảnh vệ tinh quang học miễn phí 10 m (chỉ số thực vật theo thời gian) + lịch xử lý ra hoa do HTX nhập → dự báo 4–8 tuần; bài toán định tuyến xe cho thu gom. KPI: sai số ≤20%; vận chuyển ≤5.000 đ/kg; trạm ≥80% công suất.
- **S4 AI phân cấp xơ thô** – chụp trên nền chuẩn có thang màu; GĐ0 luật xử lý ảnh (màu, tạp); GĐ1 (≥2.000 ảnh có nhãn) CNN nhẹ on-device, nhãn = QC + tỷ lệ thu hồi thực của chính lô ở nhà máy; học chủ động. KPI: khớp ≥85% với QC sau 6 tháng; mua theo cấp A/B/C; cấp C tách luồng.

**Lớp Nhà máy (M)**
- **M1 Cân bằng khối lượng theo lô** – cân vào/ra/phế theo cụm công đoạn (làm mềm–cắt, xé–loại tạp, chải–ghép); tách hao hụt do nguyên liệu vs do máy. Mục tiêu 18% → 16% (2029, upside).
- **M2 Công thức máy (AI gợi ý thông số)** – log thông số (tốc độ, khe trục, số lượt xé…) + cấp xơ thô + kết quả (độ dài, kết, thu hồi); gradient boosting + tối ưu Bayes; thư viện công thức theo loại xơ; versioning + người duyệt (chuyên gia VietFiber) → số hóa bí quyết = bí mật kinh doanh có phân quyền.
- **M3 Giám sát máy & bảo trì dự đoán** – cảm biến dòng kẹp ngoài, rung, nhiệt trên 16 hạng mục; vi điều khiển + MQTT; phát hiện bất thường → cảnh báo Zalo; kWh/kg so định mức 5.021 đ/kg; phụ tùng, lịch bảo trì. KPI: dừng máy ngoài KH <3%.
- **M4 Trợ lý vận hành AI** – hỏi tiếng Việt/giọng nói; RAG chỉ trên SOP + sổ tay VietFiber + lịch sử sự cố, luôn dẫn nguồn; ngoài tài liệu → chuyển kỹ thuật viên, câu trả lời được bổ sung vào tài liệu.

**Lớp Thị trường & chứng từ (T)**
- **T1 Phòng chạy thử số** – vòng đời bộ mẫu (gửi → đánh giá → chạy thử → đơn nhỏ); log máy sợi khách, tỷ lệ pha, chi số, kết quả; gợi ý thông số chạy thử cho khách mới; tự sinh báo cáo. KPI: ≥6/8 chạy thử đạt (H2); mỗi khách thêm ≈ 4,6 tỷ số dư đảm phí/năm.
- **T2 CRM + trợ lý bán hàng** – phễu 20 → 8 → 3; TDS + báo giá song ngữ từ phiếu thử thật. KPI: phản hồi ≤24h; mẫu → chạy thử ≥40%.
- **T3 Hồ sơ lô** – QR trên thùng cúi; trang công khai tối giản + bản đầy đủ có phân quyền; xuất JSON/CSV theo trường JRC đề xuất (thành phần xơ, cơ sở sản xuất…), cập nhật khi đạo luật ban hành. KPI: hồ sơ ≤24h sau giao.
- **T4 CO₂ & nước theo lô** – từ kWh thực (M3) × hệ số lưới điện + km vận chuyển (S3) + điện trạm; công bố phương pháp; sẵn sàng thẩm định độc lập.
- **T5 Xác minh "không đốt"** – chồng điểm cháy vệ tinh (NASA FIRMS) lên ranh giới vùng HTX + ảnh trước/sau tại thửa; giới hạn: đám cháy nhỏ có thể lọt → ảnh tại thửa là bằng chứng chính. Nền cho tín chỉ carbon sau 2029.
- **T6 Kế hoạch cung–cầu–tiền & kho số** – ghép S3 + T2 + tồn kho → kế hoạch sản xuất tuần + dòng tiền 13 tuần; tồn kho có cân/ảnh/QC theo lô → hồ sơ xin ngân hàng tài trợ VLĐ bảo đảm bằng hàng tồn kho. Giảm 0,25 tháng VLĐ ≈ 2,6 tỷ tiền mặt.

**Lớp Mạng lưới chuyển giao (N) – cho VietFiber**
- **N1 Bảng điều khiển mạng lưới** – KPI được phép chia sẻ của mọi nhà máy nhận chuyển giao; benchmark ẩn danh; cảnh báo lệch chuẩn → hỗ trợ từ xa; đẩy công thức M2 xuống toàn mạng.
- **N2 Học viện số** – SOP video, bài kiểm tra, chứng nhận vận hành viên; nối với M4.
- **N3 Đo sản lượng minh bạch** – từ cân + cảm biến, nhật ký chỉ thêm (append-only) → nền cho phí bản quyền theo sản lượng nếu tác giả muốn.
- Mô hình TM đề xuất (**chưa hỏi tác giả**): VietFiber tích hợp lớp N vào gói chuyển giao; DứaTex thu phí thuê bao.

**Dashboard điều hành = cây KPI của số dư đảm phí/kg**
`số dư đảm phí/kg = giá bán + phế phẩm − giá xơ thô BQ × (1 + hao hụt) − chi phí chế biến`

| Nhánh | Nguồn | Cảnh báo |
| --- | --- | --- |
| Giá bán thực | T2 | <304.400 đ/kg (NPV = 0) |
| Giá xơ thô tự làm/trạm | S1–S3 | >200.000 (mốc) / >217.500 (an toàn) |
| Tỷ lệ tự làm | S1 | thấp hơn KH 10 điểm % |
| Hao hụt theo công đoạn | M1, S4 | >18% |
| Điện/kg | M3 | >5.021 đ |
| Sản lượng vs KH | M3, T6 | <48% |

### 7.4. Nguyên tắc dữ liệu & AI, bảo mật
- Bắt đầu bằng luật → chuyển ML khi đủ dữ liệu và vượt luật trên tập kiểm tra.
- AI gợi ý, người duyệt; mọi quyết định có nhật ký.
- Vòng quay dữ liệu (data flywheel) → bộ dữ liệu là bí mật kinh doanh.
- Dữ liệu thuộc người tạo ra; chia sẻ trong mạng lưới theo thỏa thuận, benchmark ẩn danh.
- Dữ liệu cá nhân nông dân (tên, SĐT, tài khoản): có đồng ý, mã hóa, phân quyền, tuân thủ quy định bảo vệ dữ liệu cá nhân hiện hành; hồ sơ công khai chỉ hiện HTX/vùng.
- Cổng khách + API kiểm thử bảo mật theo OWASP trước khi mở; sản lượng & hồ sơ lô append-only, có người ký.

### 7.5. Công nghệ (đề xuất, cần chốt)
Mobile đa nền tảng offline-first · CSDL quan hệ + object storage ảnh · vi điều khiển + MQTT · model vision on-device · LLM qua API + RAG trên kho tài liệu dự án · tích hợp Zalo OA · mã nguồn mở, cloud trả theo dùng.

### 7.6. Lộ trình & chi phí

| Giai đoạn | Tính năng | Lý do |
| --- | --- | --- |
| Q1/2027 MVP | S1, M1 (cân cả ở khâu gia công), T3, dashboard v0 | Đo giá thành xơ thô cho mốc giải ngân (H3) |
| Q2–Q3/2027 | S4 GĐ0 + thu ảnh có nhãn, S2, T1, T2, T6 v0 | 20 bộ mẫu, 8 chạy thử (H1, H2) |
| Q4/2027–2028 | M3, M2, M4, T4, S3, S4 GĐ1 | Nhà máy riêng với máy đã qua sử dụng |
| 2029+ | T5, N1–N3 cùng VietFiber, API DPP | Xuất khẩu, carbon chính thức, nhân bản |

Chi phí: ~250 tr (2027, trong khoản 0,6 tỷ đợt 1); ~300 tr/năm từ 2028 (trong định phí "bán hàng, chứng nhận, khác"). **Không làm thay đổi mô hình tài chính.**

### 7.7. Giá trị định lượng (486 t/năm; chưa tính vào kế hoạch)
- –10.000 đ/kg xơ thô tự làm → ~3,44 tỷ/năm (344 t xơ thô tự làm).
- –1 điểm % hao hụt → ~1,0 tỷ/năm (2.060 đ/kg × 486 t).
- Tránh 1% công suất dừng máy → ~0,46 tỷ/năm.
- –0,25 tháng VLĐ → ~2,6 tỷ tiền mặt.
- +1 khách (~54 t/năm) → ~4,6 tỷ số dư đảm phí/năm.

### 7.8. Gợi ý việc làm tiếp cho nền tảng (trong Claude Code)
- Viết **PRD** cho từng module (user story, luồng màn hình, trường dữ liệu, tiêu chí chấp nhận).
- **Lược đồ dữ liệu** chuỗi lô (bảng `farmer`, `plot`, `leaf_receipt`, `raw_lot`, `bale`, `sliver_can`, `order`, `process_step`, `qc_result`, `machine_reading`, `recipe`, `trial`…) + quan hệ phả hệ.
- **Prototype dashboard** (cây KPI) chạy bằng dữ liệu giả từ `financial_model.py` – có thể dùng làm demo trong bán kết.
- Mockup app trạm + trang hồ sơ lô (QR) để đưa ảnh vào slide/thuyết minh.
- Ước tính chi tiết chi phí phần cứng (cân, cảm biến, điện thoại) để khớp ngân sách 250–300 tr.
- Cập nhật §5.6 thuyết minh + slide `nen-tang-so` nếu thêm chi tiết.

---

## 8. Cấu trúc thuyết minh hiện tại (`docs/thuyet-minh.md`)

Thông tin đội → Hành trình 1 kg xơ + 3 điểm mới → Tóm tắt (bảng chỉ tiêu) →
**Phần A:** 1. Tính mới (1.1 phạm vi bảo hộ · 1.2 so sánh công nghệ · 1.3 lợi thế · 1.4 sáng tạo khai thác · 1.5 đặc tính xơ & kiểm nghiệm) · 2. Sản phẩm & mô hình KD (2.1 sản phẩm · 2.2 3 thỏa thuận với VietFiber · 2.3 BMC · 2.4 vì sao tự làm xơ thô · 2.5 ngách · 2.6 ba dòng giá trị) · 3. Thị trường (3.1 TAM/SAM/SOM · 3.2 khách hàng · 3.3 đối thủ · 3.4 tiếp cận · 3.5 chân dung · 3.6 H1–H5) · 4. Chiến lược (4.1 tổ chức · 4.2 giá · 4.3 lộ trình GĐ · 4.4 SHTT) · 5. Vận hành (5.1 địa điểm · 5.2 sản lượng · 5.3 giá thành xơ thô bottom-up · 5.4 nhà máy · 5.5 giá trị từng bên · 5.6 DứaTex OS) · 6. Tài chính (6.1–6.5) · 7. Lộ trình & rủi ro →
**Phần B:** 8. Nhu cầu vốn · 9. Sử dụng vốn · 10. Hiệu quả đầu tư · 11. Khả thi · 12. Vì sao đầu tư → 13. Đội ngũ · 14. Cam kết · Phụ lục nguồn.

Deck (`deck/deck.json` order): cover, van-de, sang-che, phat-hien, giai-phap, san-pham, thi-truong, doi-thu, mo-hinh, nen-tang-so, lo-trinh, tai-chinh, do-nhay, goi-von, rui-ro, doi-ngu. Font Be Vietnam Pro; palette #12352B / #F6F3EA / #E9B949. Mỗi slide là 1 `<section>` 1920×1080, speaker notes trong `<aside>`. Chung kết 5': dùng phat-hien, giai-phap, tai-chinh, do-nhay, goi-von.

---

## 9. Việc còn lại trước bán kết 18/12 (cập nhật 15/12)

Hồ sơ sơ khảo đã nộp. Chi tiết nằm ở `video/demo/kich-ban.md`: mục 6 là việc đội phải quyết, mục 9 là checklist.

**Bằng chứng (ưu tiên cao nhất):**
- [ ] Gọi ít nhất một nhà máy sợi (kỹ thuật hoặc thu mua). Hỏi: tiêu chuẩn xơ đầu vào, quy trình duyệt vật liệu mới, mức giá chấp nhận.
- [ ] Chốt vùng và HTX cụ thể cho 2 trạm thí điểm và cho 13.400 t lá năm 2028, kèm mùa vụ.
- [ ] Hỏi VietFiber các điểm sau:
  - mốc giao máy mini, giá máy, năng suất đã đo;
  - gói 25 tỷ có gồm lắp đặt không;
  - phí gia công (giả định 45.000);
  - giá thành xơ thô tự tách thực tế (giả định 170.000).
- [ ] Rà soát những gì đã công bố tại P4G 2025 và cuộc thi 2024 so với yêu cầu bảo hộ (rủi ro tính mới; thời hạn ân hạn theo Điều 60 Luật SHTT – hỏi luật sư).

**Đội cần quyết:**
- [ ] Các đề xuất đã ghi vào hồ sơ: ≥5 hợp đồng / ≥250 t, 5 cổng, hạn mức ~9 tỷ, 2 ca/ngày, trả 25 tỷ theo nghiệm thu, cổ phần 10% / 40% cùng giá.
- [ ] Quyền của nhà đầu tư nếu dừng sau đợt 1.
- [ ] Phương án nếu ngân hàng không cấp hạn mức.
- [ ] Có tính lãi vay vào mô hình hay không.

**Sân khấu:**
- [ ] Mẫu vật lý: xơ thô, xơ bông hóa, cúi ghép.
- [ ] Video demo dự phòng.
- [ ] Luyện Q&A; bấm giờ thật (mục tiêu ≤9:30).
- [ ] Video tổng duyệt: clone giọng 5 thành viên bằng VoiceStudio (cần file mẫu và lời đồng ý) → Whisper → quay demo → dựng.

**Nếu đổi giả định:** chạy lần lượt:
1. Sửa `model/financial_model.py`.
2. `python model/build_xlsx.py`.
3. `python deck/charts.py`.
4. Sửa số trong `docs/thuyet-minh.md` và `deck/slides/*.html`.
5. `bash docs/build.sh`.
6. `node deck/export.mjs`.

Hai bước dựng (5 và 6) cần `npm install --no-save docx@9 playwright@1.64.0` ở thư mục gốc. Ghi file trên Windows phải giữ LF.

---

## 10. Nguồn công khai đã dùng

- Nhân Dân – 52.000 ha, 63.000 t xơ, tỷ lệ 70:1: https://nhandan.vn/ocop/bien-phe-pham-nong-nghiep-thanh-to-soi-post899045.html
- VOV / Vietnam News – xuất khẩu dệt may 2025, DPP từ 2028: https://english.vov.vn/en/economy/vietnams-textile-industry-faces-pressure-from-eus-new-rules-from-2028-post1306691.vov · https://vietnamnews.vn/economy/1783436/viet-nam-s-textile-industry-faces-pressure-from-eu-s-new-rules-from-2028.html
- Nhập khẩu bông 2025: https://baohatinh.vn/tv/viet-nam-nhap-khau-171-trieu-tan-bong-trong-nam-2025-kim-ngach-dat-288-ty-usd-30189.html · https://trungtamwto.vn/tin-tuc/31654-viet-nam-manh-tay-chi-13-ty-usd-mua-hang-tram-nghin-tan-bong-tu-my
- Ngành dứa: https://nguoiquansat.vn/hai-cuong-quoc-nga-my-tranh-nhau-mua-nu-hoang-trai-cay-cua-viet-nam-co-bao-nhieu-mua-bay-nhieu-nuoc-ta-xuat-khau-sang-122-quoc-gia-236850.html · https://baolaocai.vn/dua-viet-nam-rong-duong-xuat-ngoai-can-chien-luoc-bai-ban-de-can-moc-ty-usd-post649231.html
- Ecofa: https://vnbusiness.vn/lan-dau-tien-viet-nam-san-xuat-thanh-cong-to-soi-vai-sinh-thai-tu-mot-loai-phe-pham-nong-san.html · https://mekongasean.vn/hanh-trinh-hai-ra-tien-tu-phe-pham-la-dua-37545.html
- Đặc tính xơ: https://pmc.ncbi.nlm.nih.gov/articles/PMC7077696/table/polymers-12-00458-t002 · https://ira.lib.polyu.edu.hk/handle/10397/110804 · https://jst.iuh.edu.vn/index.php/jst-iuh/article/download/1507/459
- DPP/ESPR: https://single-market-economy.ec.europa.eu/single-market/digital-product-passport/textile-apparel_en · https://www.intertek.com/products-retail/insight-bulletins/2026/1541-eu-digital-product-passport-textile-apparel/
- Carbon: https://vcci.com.vn/en/news/huong-toi-van-hanh-chinh-thuc-san-giao-dich-carbon-tu-nam-2029 · https://mae.gov.vn/bien-doi-khi-hau/chinh-thuc-van-hanh-san-giao-dich-carbon-viet-nam-da-san-sang-22173.htm
- Túi nilon (lý do không chọn màng PHSH): https://vnbusiness.vn/bo-nnmt-de-xuat-thu-tien-tui-nilon-do-nhua-dung-mot-lan-thay-vi-cam-hoan-toan.html
