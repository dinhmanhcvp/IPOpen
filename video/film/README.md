# Phim giới thiệu sản phẩm DứaTex OS (96 giây)

Phim kiểu "SaaS product film": tư liệu thực địa VietFiber → sáng chế → cảnh 3D dựng khối (Blender Cycles) → các màn hình thật của DứaTex OS → con số → kết.
Không lời thoại; chữ trên hình tiếng Việt; nhạc tổng hợp bằng mã (không dùng mẫu âm thanh ngoài).

## Dựng lại

```bash
cd platform && npm run build && cd ..                     # nền tảng đã build
node video/film/capture.mjs                                # ảnh màn hình thật 2× + toạ độ phần tử → video/film/shots/
python3 -m venv /tmp/venv-bl && /tmp/venv-bl/bin/pip install bpy   # Blender 5 dạng mô-đun Python (Cycles CPU)
for s in field decort can; do /tmp/venv-bl/bin/python video/film/blender/hero.py -- $s video/film/dist/hero; done   # 3×108 khung 1280×720 (~1,7 giờ trên 4 nhân)
python3 video/film/music.py                                # → dist/music.wav
node video/film/render.mjs                                 # từng khung 1920×1080, 30 fps → dist/film-video.mp4 (~6 phút)
ffmpeg -i video/film/dist/film-video.mp4 -i video/film/dist/music.wav -c:v libx264 -preset slow -crf 24 -tune film -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "video/DuaTex OS - Phim san pham.mp4"
```

Xem thử vài khung: `node video/film/render.mjs --at 4,30,52.5` → `dist/preview/`.

## Tệp
- `index.html`, `film.js` – bố cục và timeline GSAP (dừng sẵn, `window.seek(t)` tua đến từng khung).
- `blender/hero.py` – dựng 3 cảnh 3D khối đặc bằng Blender/Cycles: ruộng dứa, máy tách xơ (minh họa, không phải bản vẽ thiết bị VietFiber), thùng cúi có thẻ hồ sơ lô. Xem một khung: `--still 54`. `blender/make_tag.py` tạo ảnh thẻ QR.
- `assets/` – ảnh và video thực địa **trích từ VietFiber.pptx trong thư mục Ban Tổ chức cung cấp** (ruộng dứa, cấp lá, máy tách xơ, xơ bông hóa, nhà máy thực nghiệm Tân An, clip phun thuốc/đốt lá). Không dùng ảnh có lãnh đạo hay giấy chứng nhận để tránh hiểu nhầm là xác nhận.
- `capture.mjs`, `render.mjs`, `music.py` – công cụ dựng.

## Số liệu trên hình
Khớp `model/financial_model.py` và thuyết minh: 63.000 t xơ dứa/năm (ước tính VietFiber), 52.000 ha, lãi gộp 84.860 đ/kg (2030), NPV @12% 5 năm 33,4 tỷ, IRR 54%, hoàn vốn 2,9 năm, gọi vốn 30 tỷ hai đợt.
Pháp lý: "đơn sáng chế 1-2026-06654 đã công bố, đang thẩm định nội dung". Màn hình app gắn nhãn MÔ PHỎNG; khung kết ghi rõ dữ liệu demo là mô phỏng và nguồn tư liệu.
