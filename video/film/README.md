# Phim giới thiệu sản phẩm DứaTex OS (96 giây)

Phim kiểu "SaaS product film": tư liệu thực địa VietFiber → sáng chế → 3D Blender (ruộng, máy tách xơ, thùng cúi có thẻ hồ sơ lô) → các màn hình thật của DứaTex OS trên nền sáng → con số → kết.
Hệ thiết kế chung với slide (`deck/deck.css`): Be Vietnam Pro + IBM Plex Mono, rừng #10322A, giấy #FBFAF6, nhấn vàng dứa.
Không lời thoại; chữ trên hình tiếng Việt; nhạc tổng hợp bằng mã (không dùng mẫu âm thanh ngoài), cú nhấn ở 30,9 s trùng lúc logo hiện.

## Dựng lại

```bash
cd platform && npm run build && cd ..                     # nền tảng đã build
node video/film/capture.mjs                                # ảnh màn hình thật 2× + toạ độ phần tử → video/film/shots/
# 3D (Blender 5 dạng module, Cycles trên CPU, ~15–20 s/khung, 3 × 108 khung):
python3 -m venv .venv-bl && .venv-bl/bin/pip install bpy
for s in field decort can; do .venv-bl/bin/python video/film/blender/hero.py -- $s video/film/dist/hero; done
python3 video/film/music.py                                # → dist/music.wav
node video/film/render.mjs                                 # từng khung 1920×1080, 30 fps → dist/film-video.mp4 (~6 phút)
ffmpeg -i video/film/dist/film-video.mp4 -i video/film/dist/music.wav -c:v libx264 -preset slow -crf 24 -tune film -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "video/DuaTex OS - Phim san pham.mp4"
```

Xem thử vài khung: `node video/film/render.mjs --at 4,30,52.5` → `dist/preview/`.

## Lời MC (bản v3)
Giọng ElevenLabs "Đức – Clear, Calm Master of Ceremonies" (MC Hà Nội), model Eleven v4, đọc cả 14 câu trong `vo/lines.json` thành **một đoạn liền** (dán nhiều đoạn có dòng trống thì ô nhập web chỉ nhận đoạn đầu). Tên riêng viết theo cách đọc: "Việt Phai-bơ", "Dứa Téc Ô Ét", "Kiu A", "Xê Ô Hai", "Ây Ai".

```bash
python video/film/vo/asr.py video/film/vo/raw/take1.mp3 video/film/vo/raw/take1.words.json   # mốc từng từ (faster-whisper medium)
python video/film/vo/mix.py raw/take1.mp3 [--from raw/fix1.mp3:8]                            # → "video/DuaTex OS - Phim san pham v3.mp4"
```
`mix.py` cắt câu ở chỗ lặng nhất giữa hai câu, đặt vào giây `t`, báo lỗi nếu câu đè lên câu sau, hạ nhạc 9 dB dưới giọng, chuẩn hóa -14 LUFS, giữ nguyên hình v2 (`-c:v copy`). Đọc lại một câu: tạo file chỉ chứa câu đó, chạy `asr.py` cho file đó rồi thêm `--from`.

## Tệp
- `index.html`, `film.js` – bố cục và timeline GSAP (dừng sẵn, `window.seek(t)` tua đến từng khung).
- `blender/hero.py` – dựng 3 cảnh 3D bằng mã (tất định); `blender/make_tag.py` – thẻ hồ sơ lô có QR thật.
- `assets/` – ảnh và video thực địa **trích từ VietFiber.pptx trong thư mục Ban Tổ chức cung cấp** (ruộng dứa, cấp lá, máy tách xơ, xơ bông hóa, nhà máy thực nghiệm Tân An, clip phun thuốc/đốt lá). Không dùng ảnh có lãnh đạo hay giấy chứng nhận để tránh hiểu nhầm là xác nhận.
- `capture.mjs`, `render.mjs`, `music.py` – công cụ dựng.

## Số liệu trên hình
Khớp `model/financial_model.py` và thuyết minh: 63.000 t xơ dứa/năm (ước tính VietFiber), 52.000 ha, lãi gộp 84.860 đ/kg (2030), NPV @12% 5 năm 33,4 tỷ, IRR 54%, hoàn vốn 2,9 năm, gọi vốn 30 tỷ hai đợt.
Pháp lý: "đơn sáng chế 1-2026-06654 đã công bố, đang thẩm định nội dung". Màn hình app gắn nhãn MÔ PHỎNG; khung kết ghi rõ dữ liệu demo là mô phỏng và nguồn tư liệu.
