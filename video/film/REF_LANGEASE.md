# Bóc tách video tham chiếu: "LangEase – SaaS Product Launch" (Zelios, 33 s)

Nguồn: https://youtu.be/SgmuplXU2iY · tải về `video/ref_langease/` (không commit, có bản quyền).
Đo bằng ffmpeg + numpy: tờ liên hoàn 4 khung/giây, phổ onset, tự tương quan nhịp.

## Nhịp và nhạc
| Mục | Số đo |
|---|---|
| Tempo | **118,2 BPM** (1 phách 0,507 s, 1 ô nhịp 2,03 s) |
| Phách mạnh đầu groove | 10,85 s (kick ở phách 1 và 3) |
| Cấu trúc | lấy đà 0–0,7 s · intro 5 ô (0,7–10,85) · groove 8 ô (10,85–27,1) · outro logo (27,1–33) |
| Âm lượng | −20 dB intro → −15 dB groove → tắt dần từ 27 s |
| Điểm cắt | không có cắt cứng (`scene>0.18` không bắt được cảnh nào): mọi chuyển đổi đều là hoạt ảnh liền mạch |

Chữ và chuyển cảnh rơi đúng nửa phách (0,25 s), cú lớn rơi đúng phách mạnh.

## Kỹ thuật hình ảnh (theo thứ tự xuất hiện)
| Giây | Kỹ thuật | Áp vào DứaTex v2 |
|---|---|---|
| 0–4 | **Chữ từng từ**: từ mới bật ra từ nhòe → nét, hơi phóng to rồi về cỡ; hai tông (từ nhấn màu, từ thường đen) | `lines()` trong film.js: mọi tiêu đề hiện từng từ trên lưới 0,25 s, kèm tiếng tick |
| 1–2 | Một từ khổng lồ nhòe phóng vào (punch-in) | Logo DứaTex OS 31 s: phóng 1,18 → 1, nhòe 18 px → 0 |
| 3–5 | Cụm "chữ – vật – chữ": thư mục 3D đặt giữa hai từ, con trỏ bấm | (giữ phone/laptop có sẵn) |
| 5–6 | Vật thể (thư mục) chui vào khung cửa sổ = chuyển cảnh liền | – bỏ qua (cần dựng lại cảnh) |
| 6–11 | Đường hầm điện thoại quay quanh máy quay, chữ cộng dồn tại chỗ "Books. → Books. Audio. → … → All In One Platform" | Cảnh tường màn hình: ba cụm cộng dồn tại chỗ, cụm mới màu nhấn, cụm cũ lùi màu |
| 11–13 | Màn hình điện thoại phóng thành dải màu → thanh tiến độ đếm 75 → 100 | KPI chương tài chính đã có đếm + thanh; thêm tiếng đếm và pop theo phách |
| 13–15 | **"Done" + dấu tích + pháo giấy** | Cảnh bán hàng AI: bấm duyệt → huy hiệu "Đã duyệt", tích tự vẽ, 46 mảnh pháo giấy màu thương hiệu |
| 15–17 | Thẻ video đi qua như băng chuyền, cửa sổ thư viện nghiêng 3D | – |
| 17–19 | Con trỏ chọn thẻ → **bão thẻ**: thẻ nhân bản bay xoay 3D có nhòe chuyển động, chữ ở giữa | Tường màn hình: 9 thẻ lao từ z −1800, xoay lệch ngẫu nhiên, nhòe → khớp, mỗi thẻ nửa phách + swoosh |
| 19–20 | **Lia nhanh có nhòe ngang** sang cảnh kế | Thay mờ chéo giữa 6 cảnh sản phẩm bằng `whip()` (bộ lọc SVG nhòe một chiều) đổi hướng xen kẽ |
| 21–24 | Con trỏ bấm nút, nút đổi màu → khối màu nở ra phủ khung (blob wipe) | – (giữ gạt vạch vàng của bản cũ cho 2 lần đổi chương) |
| 24–26 | Ngôi sao 4 cánh lấp lánh, bay theo cung để lại vệt | Cảnh kết: sao vàng bay cung từ góc dưới, vệt gradient tự vẽ |
| 26–33 | Sao đáp thành biểu tượng, chữ thương hiệu trượt ra, URL nhỏ bên dưới | Sao đáp → biểu tượng bật (back.out), "DứaTex Hub" mở từ tâm, khẩu hiệu từng từ |

Nhận xét chung: nền sáng một màu, bóng mềm xanh, không cắt cứng, mỗi chuyển động đều có ease mạnh (expo.out) và mỗi
sự kiện hình đều có một tiếng động riêng.

## Âm thanh trong bản v2
- `soundtrack.py`: kéo nhạc tham chiếu về 120 BPM (atempo, giữ cao độ) để mọi mốc cắt sẵn có của phim (7, 13, 23, 33, 41, 49…) rơi đúng phách.
  0–21 s intro lọc thấp (mở dần từ 13 s) → 21–31 s intro đầy đủ → **31 s phách mạnh = logo** → groove lặp 3,6 lần → 89 s outro = cảnh kết.
  Đo lại sau khi ghép: kick lệch lưới ≤ 20 ms ở mọi đoạn.
- SFX tổng hợp bằng mã, 14 loại (tick, pop, click, count, whoosh, whip, swoosh, slide, zoom, riser, impact, chime, confetti, shimmer),
  vị trí lấy từ chính timeline (`film.js` gọi `sfx()` → `dist/sfx.json`), nên dời cảnh thì tiếng tự đi theo.
- Nhạc tham chiếu đã trộn sẵn SFX gốc của nó; khi lặp sẽ có vài tiếng "vút" gốc lạc chỗ. Thay nhạc:
  `python video/film/soundtrack.py <file> --bpm <bpm> --downbeat <giây phách mạnh đầu groove>`.

## Chưa áp (cần dựng cảnh mới)
Đường hầm điện thoại 3D, vật thể chui vào cửa sổ, blob wipe từ nút bấm, băng chuyền thẻ.
