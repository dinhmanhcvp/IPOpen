# Phim giới thiệu sản phẩm DứaTex OS (96 giây)

Phim kiểu "SaaS product film": tư liệu thực địa VietFiber → sáng chế → sân khấu hạt 3D → các màn hình thật của DứaTex OS → con số → kết.
Không lời thoại; chữ trên hình tiếng Việt; nhạc tổng hợp bằng mã (không dùng mẫu âm thanh ngoài).

## Dựng lại

```bash
cd platform && npm run build && cd ..                     # nền tảng đã build
node video/film/capture.mjs                                # ảnh màn hình thật 2× + toạ độ phần tử → video/film/shots/
(cd platform && ./node_modules/.bin/esbuild ../video/film/src/entry.ts --bundle --format=iife --minify --outfile=../video/film/dist/stage.js)
python3 video/film/music.py                                # → dist/music.wav
node video/film/render.mjs                                 # từng khung 1920×1080, 30 fps → dist/film-video.mp4 (~6 phút)
ffmpeg -i video/film/dist/film-video.mp4 -i video/film/dist/music.wav -c:v libx264 -preset slow -crf 24 -tune film -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "video/DuaTex OS - Phim san pham.mp4"
```

Xem thử vài khung: `node video/film/render.mjs --at 4,30,52.5` → `dist/preview/`.

## Tệp
- `index.html`, `film.js` – bố cục và timeline GSAP (dừng sẵn, `window.seek(t)` tua đến từng khung).
- `src/entry.ts` – gói sân khấu hạt 3D của trang Hành trình (`platform/components/journey/stage.ts`, mô hình Blender `journey.glb`) để chạy theo khung hình.
- `assets/` – ảnh và video thực địa **trích từ VietFiber.pptx trong thư mục Ban Tổ chức cung cấp** (ruộng dứa, cấp lá, máy tách xơ, xơ bông hóa, nhà máy thực nghiệm Tân An, clip phun thuốc/đốt lá). Không dùng ảnh có lãnh đạo hay giấy chứng nhận để tránh hiểu nhầm là xác nhận.
- `capture.mjs`, `render.mjs`, `music.py` – công cụ dựng.

## Số liệu trên hình
Khớp `model/financial_model.py` và thuyết minh: 63.000 t xơ dứa/năm (ước tính VietFiber), 52.000 ha, lãi gộp 84.860 đ/kg (2030), NPV @12% 5 năm 33,4 tỷ, IRR 54%, hoàn vốn 2,9 năm, gọi vốn 30 tỷ hai đợt.
Pháp lý: "đơn sáng chế 1-2026-06654 đã công bố, đang thẩm định nội dung". Màn hình app gắn nhãn MÔ PHỎNG; khung kết ghi rõ dữ liệu demo là mô phỏng và nguồn tư liệu.
