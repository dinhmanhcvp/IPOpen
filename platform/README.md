# DứaTex OS – bản demo nền tảng số

Nền tảng số theo **LÔ** cho cúi ghép xơ lá dứa: phiếu lá → lô xơ thô → kiện → thùng cúi → đơn hàng. Bản demo kể hành trình một lô trong 90 giây qua 5 cảnh (kịch bản: [`demo/KICH_BAN_DEMO.md`](demo/KICH_BAN_DEMO.md)).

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

Khi trình diễn nên dùng bản build: `npm run build && node scripts/dev-lan.mjs --prod`. Nút **"Đặt lại dữ liệu demo"** ở trang chính đưa mọi thứ về trạng thái ban đầu.

## Kiểm thử

| Lệnh | Nội dung | Kết quả hiện tại |
|---|---|---|
| `npm test` | 76 kiểm thử đơn vị/tích hợp (Vitest) | đạt |
| `npm run typecheck` | TypeScript strict | sạch |
| `npm run build && npm run e2e` | 38 kiểm tra đầu-cuối Playwright qua 5 cảnh, chụp ảnh vào `demo/screenshots/` | đạt |
| `npm run golden` | xuất lại `data/model_golden.json` từ mô hình Python | – |

Kiểm thử bám số liệu:
- **Đối chiếu mô hình tài chính:** `lib/calc/finance.ts` khớp `run()` Python ở 8 kịch bản (từng dòng năm, NPV ±0,5 triệu, IRR ±0,01 điểm, hoàn vốn ±0,001 năm). Ngưỡng NPV = 0: giá 304.400, xơ thô 217.500, sản lượng 48%.
- **Cây KPI:** 84.860 đ/kg (2029–31), 41.200 (2027), 74.240 (2028); dữ liệu vận hành 8 tuần cũng ra 84.860 (±1 đ).
- **Kịch bản cố ý:** trạm B vượt 200.000 đ/kg từ tuần 5 (đúng 4 cảnh báo); đúng 1 kiện đỏ ở "Xé – loại tạp"; chỉ máy chải 2 báo bất thường, trong tuần 7.
- **Quy tắc:** bản ghi sản xuất append-only (trigger chặn UPDATE/DELETE ở 14 bảng; sửa = bản ghi mới `supersedes`); hồ sơ lô công khai không lộ tên hộ/SĐT/tài khoản/giá thành; không ghi "đã cấp bằng"; không nhận "xơ có DPP".

## Kiến trúc

```
app/                 Next.js 16 (App Router) – giao diện tiếng Việt
  tram/              Cảnh 1: ứng dụng trạm (PWA, hàng đợi IndexedDB khi mất mạng)
  nha-may/           Cảnh 2: cân bằng khối lượng (M1), giám sát máy (M3)
  lot/[code]         Cảnh 3: hồ sơ lô công khai; api/lot/[code] = gói dữ liệu lô JSON
  dieu-hanh/         Cảnh 4: cây KPI, thanh trượt độ nhạy, H1–H5
  mang-luoi/         Cảnh 5: benchmark ẩn danh (đề xuất)
lib/calc/            Hàm thuần, có kiểm thử: kpi, finance, massBalance, co2, grading, anomaly, vietqr, network
lib/db/              node:sqlite: schema (append-only), seed tất định, queries, station
scripts/             seed.ts, make-samples.ts, dev-lan.mjs, e2e.mjs
tests/               Vitest
```

## Phần nào là mô phỏng

| Thành phần | Trong demo | Bản thật |
|---|---|---|
| Dữ liệu 8 tuần | Sinh tất định (seed 20301218) theo giả định mô hình | Cân, đồng hồ điện, ứng dụng trạm |
| Phân cấp xơ thô | Luật v0 (độ sáng, ngả màu, tỷ lệ điểm tối) trên ảnh minh họa SVG | Ảnh chụp thật trên tấm nền chuẩn; học máy khi có ≥2.000 ảnh có nhãn |
| Dòng điện máy | Chuỗi tổng hợp + trôi có chủ đích | Cảm biến dòng kẹp ngoài |
| VietQR | Chuỗi EMVCo hợp lệ (CRC đúng), không chuyển tiền | Tích hợp ngân hàng |
| CO₂ theo lô | kWh × 0,66 kg/kWh (giả định) + vận chuyển 0,1 kg/t·km (giả định) | Hệ số lưới chính thức, thẩm định độc lập |
| Nhà máy B, C; khách hàng | Giả định | Lớp Mạng lưới: đề xuất, cần thống nhất với tác giả |

**Lưu ý số liệu:** CO₂ đo theo lô ra ≈1.850 kg/t (điện nhà máy ≈1.060 + điện trạm ≈780), khác xa con số 246 kg/t của VietFiber. Trang hồ sơ lô hiển thị cả hai và ghi "cần thẩm định độc lập".
