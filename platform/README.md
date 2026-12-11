# DứaTex OS – bản demo nền tảng số

Nền tảng số theo **LÔ** cho cúi ghép xơ lá dứa: phiếu lá → lô xơ thô → kiện → thùng cúi → đơn hàng. Bản demo có hai lớp:

- **Trang chính `/` – hành trình 3D.** Người xem cuộn qua 10 chương, đi cùng *một ki-lô-gam cúi* từ ruộng dứa tới nhà máy sợi. Một sân khấu WebGL dựng từ ~26.000 hạt biến hình theo từng công đoạn: cây dứa → ruộng → lá → máy tách xơ → bó xơ → thùng cúi → mã QR (QR thật, trỏ tới hồ sơ lô mẫu) → cuộn sợi. Bên phải là "sổ lô" ghi thêm một dòng mỗi công đoạn. Cuối trang có phần kinh tế (lãi gộp 84.860 đ/kg, đổi tự làm ↔ mua xơ thô) và 7 cảnh demo.
- **`/demo` – bảng demo.** 7 cảnh: 5 cảnh vận hành (90 giây) và 2 cảnh AI thúc đẩy bán hàng (kịch bản: [`demo/KICH_BAN_DEMO.md`](demo/KICH_BAN_DEMO.md)).

> **Toàn bộ dữ liệu là mô phỏng**, sinh tất định từ giả định của `model/financial_model.py` (thông số năm 2030). Tên hộ, SĐT, tài khoản là dữ liệu giả. Mọi trang có dải "Dữ liệu mô phỏng".

## Chạy

Yêu cầu Node ≥ 22.13 (dùng `node:sqlite` có sẵn, không cần cài CSDL).

```bash
cd platform
npm install
npm run setup        # tạo data/duatex.db (≈0,2 giây; tự tạo nếu thiếu)
npm run dev          # http://localhost:3000
npm run dev:lan      # cho điện thoại cùng Wi-Fi quét QR (đặt PUBLIC_BASE_URL = IP LAN)
```

Khi trình diễn nên dùng bản build: `npm run build && node scripts/dev-lan.mjs --prod`. Nút **"Đặt lại dữ liệu demo"** ở `/demo` (và cuối trang chính) đưa mọi thứ về trạng thái ban đầu.

## Kiểm thử

| Lệnh | Nội dung | Kết quả hiện tại |
|---|---|---|
| `npm test` | 129 kiểm thử đơn vị/tích hợp (Vitest), gồm 28 cho AI, 7 cho dòng tiền, 5 cho công thức máy, 6 cho phòng chạy thử, 7 cho số xanh | đạt |
| `npm run typecheck` | TypeScript strict | sạch |
| `npm run build && npm run e2e` | 116 kiểm tra đầu-cuối Playwright: hành trình 3D (từng chương ↔ hình 3D ↔ sổ lô, QR dựng từ hạt giải mã được, di động, giảm chuyển động) + 7 cảnh + dòng tiền + công thức máy + phòng chạy thử + số xanh (AI ở chế độ mô phỏng); ảnh vào `demo/screenshots/` | đạt |
| `npm run golden` | xuất lại `data/model_golden.json` từ mô hình Python | – |

Kiểm thử bám số liệu:
- **Đối chiếu mô hình tài chính:** `lib/calc/finance.ts` khớp `run()` Python ở 8 kịch bản (từng dòng năm, NPV ±0,5 triệu, IRR ±0,01 điểm, hoàn vốn ±0,001 năm). Ngưỡng NPV = 0: giá 304.400, xơ thô 217.500, sản lượng 48%.
- **Cây KPI:** 84.860 đ/kg (2029–31), 41.200 (2027), 74.240 (2028); dữ liệu vận hành 8 tuần cũng ra 84.860 (±1 đ).
- **Kịch bản cố ý:** trạm B vượt 200.000 đ/kg từ tuần 5 (đúng 4 cảnh báo); đúng 1 kiện đỏ ở "Xé – loại tạp"; chỉ máy chải 2 báo bất thường, trong tuần 7.
- **Quy tắc:** bản ghi sản xuất append-only (trigger chặn UPDATE/DELETE ở 19 bảng, gồm phễu bán hàng, thư chào giá, công thức máy, hồ sơ chạy thử và nhật ký AI; sửa = bản ghi mới `supersedes`); hồ sơ lô công khai không lộ tên hộ/SĐT/tài khoản/giá thành; không ghi "đã cấp bằng"; không nhận "xơ có DPP".

## Hành trình 3D (trang chính)

| Phần | Cách làm |
|---|---|
| Mô hình 3D | `art/build_journey_assets.py` dựng bằng **Blender (bpy)** theo thủ tục: cây dứa (34 lá xếp góc vàng, quả có mắt xoắn 8/13), lá, máy tách xơ, thùng cúi, cuộn sợi. Xuất `public/models/journey.glb` (≈1,6 MB) và ảnh `public/journey/poster.jpg` (Cycles). Tạo lại: `pip install bpy` rồi `python art/build_journey_assets.py -- public/models/journey.glb --render public/journey/poster.jpg`. |
| Sân khấu | `components/journey/stage.ts` (three.js): lấy mẫu bề mặt GLB thành hạt, shader trộn giữa hai hình theo tiến độ cuộn, nhiễu simplex lúc chuyển. Ruộng, bó xơ, đám bông hóa, QR dựng bằng mã. 12.000 hạt trên di động. |
| Cuộn | Lenis + GSAP ScrollTrigger: chữ hiện theo dòng, số đếm, dải chữ chạy, đoạn 6 máy bông hóa cuộn ngang (`components/journey/Machines.tsx`: sơ đồ nét minh họa, không phải bản vẽ kỹ thuật). |
| Số liệu | `lib/journey.ts` lấy từ mô hình (`lib/calc`) và hồ sơ lô mẫu trong CSDL; không có số gõ tay ngoài các số có nguồn ghi bên cạnh. |
| Dự phòng | Không có WebGL → ảnh poster; `prefers-reduced-motion` → không hiệu ứng, số hiện ngay. |

## Kiến trúc

```
app/                 Next.js 16 (App Router) – giao diện tiếng Việt
  page.tsx           Trang chính: hành trình 3D (components/journey/*)
  demo/              Bảng demo 7 cảnh
  tram/              Cảnh 1: ứng dụng trạm (PWA, hàng đợi IndexedDB khi mất mạng)
  nha-may/           Cảnh 2: cân bằng khối lượng (M1), giám sát máy (M3)
  lot/[code]         Cảnh 3: hồ sơ lô công khai; api/lot/[code] = gói dữ liệu lô JSON
  dieu-hanh/         Cảnh 4: cây KPI, thanh trượt độ nhạy, H1–H5
  mang-luoi/         Cảnh 5: benchmark ẩn danh (đề xuất)
  ban-hang/          Cảnh 6: phễu bán hàng, việc ưu tiên, AI soạn thư chào giá → giám đốc duyệt
  tro-ly/            Cảnh 7: trợ lý điều hành hỏi bằng tiếng Việt (?q= để hỏi sẵn)
  dong-tien/         T6: kế hoạch tiền 13 tuần, vốn lưu động theo điều khoản, kho số; api/inventory = gói chứng từ tồn kho
  cong-thuc/         M2: thư viện công thức máy có phiên bản, luật gợi ý xem lại, kỹ sư đề xuất → chuyên gia duyệt
  api/ai/, api/sales/  copilot, hỏi đáp hồ sơ lô, soạn/duyệt thư, ghi hợp đồng
lib/ai/              config, tools (chỉ đọc), guard (rào chắn), claude (SDK), copilot, sales, offer, lotQa, facts, log
lib/calc/            Hàm thuần, có kiểm thử: kpi, finance, massBalance, co2, grading, anomaly, vietqr, network
lib/db/              node:sqlite: schema (append-only), seed tất định, queries, station
art/                 build_journey_assets.py (Blender bpy → GLB + poster)
scripts/             seed.ts, make-samples.ts, dev-lan.mjs, e2e.mjs
tests/               Vitest
```

## AI thúc đẩy kinh doanh

Nguyên tắc: **số do mã và công cụ tính, AI chỉ viết lời; AI gợi ý – người duyệt; mọi lượt có nhật ký.**

| Tính năng | Ở đâu | Giúp bán hàng thế nào |
|---|---|---|
| Việc ưu tiên (luật v0) | `/ban-hang` | Xếp khách theo sản lượng kỳ vọng × xác suất; quá 21 ngày chưa phản hồi thì lên đầu. Không khách nào bị quên. |
| Thư chào giá theo người ra quyết định | `/ban-hang` | Kỹ thuật nghe về máy chải, mua hàng nghe về giá giữ cố định, bền vững nghe về dữ liệu lô. Bảng thông số do hệ thống điền từ thùng cúi đạt QC, không qua AI. |
| Chặn bán lỗ | `/ban-hang` | Giá dưới 304.400 đ/kg (NPV = 0) bị chặn, trừ khi giám đốc ghi lý do. Bậc giảm giá 2%/4% là giả định – cần thống nhất trong đội. |
| Theo dõi cổng giải ngân đợt 2 | `/ban-hang` | ≥3 hợp đồng khung, ≥250 t/năm, giá ≥304.400: thấy ngay còn thiếu bao nhiêu. |
| Trợ lý điều hành | `/tro-ly`, nút "✦ Hỏi AI" ở mỗi cảnh báo | Hỏi tiếng Việt, AI tự gọi 13 công cụ chỉ đọc (KPI, trạm, kiện, máy, độ nhạy NPV, vốn lưu động, CO₂ theo lô, phễu, giá, sự thật trong kế hoạch). |
| Hỏi đáp hồ sơ lô | `/lot/[mã]` | Khách quét QR hỏi CO₂, nguồn gốc, DPP bằng Việt/Anh; chỉ trả lời từ hồ sơ công khai. |

**Chế độ:** có `ANTHROPIC_API_KEY` thì dùng Claude (`claude-opus-5-5`, tool runner của Anthropic SDK, có fallback phía máy chủ). Không có khóa thì chạy "mô phỏng theo luật" với cùng bộ công cụ, không cần mạng. Giao diện luôn ghi chế độ đang dùng. Lỗi khi gọi Claude → tự quay về mô phỏng và ghi lý do.

**Rào chắn (`lib/ai/guard.ts`)** chặn các câu sau trước khi tới khách: "đã cấp bằng", "xơ có DPP", tuyên bố kháng khuẩn (H4 chưa kiểm chứng), SĐT, tài khoản. Chứng nhận chưa có chỉ cảnh báo. Câu phủ định ("không mang DPP") không bị chặn. Không công cụ nào đọc bảng nông dân.

## Chạy thử, dòng tiền, công thức máy & số xanh (mở rộng sau 7 cảnh)

| Trang | Làm gì | Bám số liệu |
|---|---|---|
| `/chay-thu` (T1) | Mỗi lần khách chạy thử là một hồ sơ: tỷ lệ pha, chi số, kiện mẫu truy tới xơ thô và HTX, QC nhà máy, kết quả, nguyên nhân. H2 (≥ 6/8 đạt) đo được: 6/8. Gợi ý theo luật cho khách kế tiếp: cấu hình đã đạt cùng phân khúc, việc phải kiểm rút từ lần hỏng, 3 kiện tồn đạt QC ẩm thấp nhất. Ghi kết quả → phễu bán hàng, H2 trên bảng điều hành và nhật ký cập nhật. Báo cáo từng lần (`/chay-thu/<mã>`): ví dụ KTN-07 QC nhà máy đo ẩm 8,0%, khách đo 13% → ẩm tăng sau QC. | Khách, cấu hình pha/chi số, kết quả là **mô phỏng**; kiện mẫu là kiện thật trong dữ liệu demo. Không ghi chỉ tiêu cơ lý sợi vì chưa có số đo thật. |
| `/xanh` (T4, T5) | CO₂ từng kiện = kWh nhà máy + kWh trạm (đo theo lô) × hệ số lưới + t·km × hệ số xe. Lô tự làm 1.866 kg/t (điện nhà máy 1.086, điện trạm 776, vận chuyển 3); lô mua ngoài 1.087 kg/t chưa gồm phát thải ở nhà cung cấp. Đối chiếu với 246 của VietFiber–CCS: chỉ ra điều kiện để khớp (hệ số điện ≤ 0,086 kg/kWh hoặc ≤ 0,37 kWh/kg). Thanh kéo hệ số lưới / điện mặt trời / kWh. Phương pháp JSON tại `/api/green/method`. T5: tấn lá đã thu theo HTX; đối chiếu CSV điểm cháy định dạng NASA FIRMS (hoặc lấy trực tiếp nếu có `FIRMS_MAP_KEY`) với vùng HTX trong mùa thu lá → "cần kiểm tra thửa", không kết luận vi phạm. | Hệ số lưới 0,66 và xe 0,1 là giả định. **Demo không có dữ liệu cháy thật**; khung vùng HTX là hình chữ nhật minh họa. CO₂ tránh được do không đốt (hệ số 1.500 kg/t xơ của VietFiber) chỉ là tham khảo, không trừ vào số lô. |
| `/dong-tien` (T6) | Mô phỏng tiền mặt theo ngày trong 13 tuần khi tăng quy mô (2027 mở thí điểm; 2028, 2030 tăng từ năm trước). Thanh trượt ngày tồn kho, phải thu, phải trả. So đáy tiền mặt với VLĐ thí điểm 2,5 tỷ và hạn mức dự phòng 5 tỷ. Kho số: thùng cúi tồn có cân, QC, người ký, phả hệ; gói JSON cho ngân hàng chỉ gồm thùng đạt QC. | Biến phí, doanh thu, định phí lấy từ `run()`; VLĐ mô hình = 1,5 tháng biến phí. Điều khoản 30/30/30 ngày là giả định – cần kiểm chứng; ra 1,33–1,47 tháng. Giảm 0,25 tháng ở 2030 = 2,6 tỷ (khớp CONTEXT §7.7). |
| `/cong-thuc` (M2) | 6 công thức v1 (3 công đoạn × cấp A/B, C). Luật v0 chỉ ra công thức cần xem lại từ dữ liệu thật: kiện lệch đỏ, QC tạp lặp lại, chạy thử hỏng vì xơ ngắn. Lỗi độ ẩm chuyển QC. Kỹ sư đề xuất trong biên → chuyên gia duyệt; người đề xuất không tự duyệt; từ chối phải có lý do. | **Thông số là giá trị minh họa**, chưa phải thông số của VietFiber. Chưa có học máy: dữ liệu chưa có cặp thông số – kết quả. |

## Triển khai lên Vercel

Một địa chỉ Vercel phục vụ cả nền tảng (11 màn hình + trang Hành trình) lẫn **hồ sơ dự thi** ở `/ho-so`: thuyết minh PDF/DOCX, slide PDF, bảng tính, phim sản phẩm và video giới thiệu. Bước `prebuild` (`scripts/copy-deliverables.mjs`) chép các tệp này từ repo vào `public/ho-so/`; danh sách ở `lib/deliverables.json`.

**Các bước (một lần):**
1. vercel.com → Add New → Project → Import repo GitHub `IPOpen`.
2. **Root Directory: `platform`**. Framework tự nhận Next.js; để nguyên lệnh build. Giữ bật "Include files outside the root directory" (mặc định) để bước prebuild đọc được `docs/`, `deck/`, `data/`, `video/`.
3. Storage → Marketplace → **Upstash for Redis** (gói miễn phí) → Connect vào project. Vercel tự thêm `KV_REST_API_URL` và `KV_REST_API_TOKEN`.
4. Deploy. Mỗi lần push lên nhánh là có bản xem thử; push lên `main` là bản chính.

**Vì sao cần Redis:** trên Vercel mỗi trang/API là một hàm serverless riêng, có SQLite riêng trong `/tmp` (nạp mẫu ~0,2 s khi khởi động). Không có kho chung thì lô tạo ở `/tram` không hiện ở `/nha-may`, duyệt chào giá xong `/ban-hang` không đổi. `lib/db/journal.ts` ghi mọi câu lệnh INSERT/UPDATE/DELETE kèm tham số vào một danh sách Redis (chỉ thêm, đúng tinh thần sổ lô). Trước khi đọc, mỗi hàm phát lại phần nó chưa có. Dữ liệu mẫu tất định nên phát lại cho CSDL giống hệt (`tests/journal.test.ts`; đã thử hai máy chủ thật dùng chung một Redis: các bảng khớp từng dòng). "Đặt lại demo" xoá nhật ký và các hàm tự nạp lại mẫu. Thiếu biến Redis thì nền tảng vẫn chạy, nhưng mỗi hàm giữ dữ liệu riêng.

**Biến môi trường trên Vercel (tùy chọn):**

| Biến | Khi nào cần |
|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Tự có khi nối Upstash (bước 3). Tên `UPSTASH_REDIS_REST_URL/TOKEN` cũng dùng được. |
| `ANTHROPIC_API_KEY` | Muốn AI chạy Claude thật. Để trống → AI mô phỏng theo luật. **Lưu ý:** trang công khai, ai cũng gọi được AI → tốn hạn mức; chỉ đặt khóa trong thời gian trình diễn. |
| `FIRMS_MAP_KEY` | Lấy điểm cháy vệ tinh cho trang Số xanh. |
| `PUBLIC_BASE_URL` | Không cần: mã QR tự lấy tên miền của bản deploy. |

**Giới hạn của bản công khai (mô phỏng):** không có đăng nhập; ai có đường dẫn cũng nhập được và bấm "Đặt lại demo" được. Dữ liệu chỉ là dữ liệu giả. Kiểm tra cục bộ bằng chính công cụ Vercel: `npx vercel build` ở thư mục gốc repo (đã chạy thành công với Next 16.5, Node 22).

## Phần nào là mô phỏng

| Thành phần | Trong demo | Bản thật |
|---|---|---|
| Dữ liệu 8 tuần | Sinh tất định (seed 20301218) theo giả định mô hình | Cân, đồng hồ điện, ứng dụng trạm |
| Phân cấp xơ thô | Luật v0 (độ sáng, ngả màu, tỷ lệ điểm tối) trên ảnh minh họa SVG | Ảnh chụp thật trên tấm nền chuẩn; học máy khi có ≥2.000 ảnh có nhãn |
| Dòng điện máy | Chuỗi tổng hợp + trôi có chủ đích | Cảm biến dòng kẹp ngoài |
| VietQR | Chuỗi EMVCo hợp lệ (CRC đúng), không chuyển tiền | Tích hợp ngân hàng |
| CO₂ theo lô | kWh × 0,66 kg/kWh (giả định) + vận chuyển 0,1 kg/t·km (giả định) | Hệ số lưới chính thức, thẩm định độc lập |
| Nhà máy B, C; khách hàng | Giả định | Lớp Mạng lưới: đề xuất, cần thống nhất với tác giả |
| 20 khách tiềm năng, 2 hợp đồng mẫu | "… mẫu NN (giả định)", không tên người | CRM thật sau khi gửi mẫu |
| AI khi không có khóa | Luật + mẫu câu, cùng công cụ dữ liệu | Claude qua API |

**Lưu ý số liệu:** CO₂ đo theo lô ra ≈1.850 kg/t (điện nhà máy ≈1.060 + điện trạm ≈780), khác xa con số 246 kg/t của VietFiber. Trang hồ sơ lô hiển thị cả hai và ghi "cần thẩm định độc lập".
