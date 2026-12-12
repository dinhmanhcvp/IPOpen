# CLAUDE.md – DứaTex Hub (IP Open Connect 2026)

Đọc `CONTEXT.md` trước mọi việc. Đó là nguồn sự thật về cuộc thi, sáng chế, số liệu và đặc tả nền tảng số.

## Mốc thời gian
- Hồ sơ sơ khảo: hết 23:59 13/12/2026 (email vieniptd@gmail.com; sửa bài = gửi nối tiếp vào email đã nộp, BTC tính bản cuối).
- Thuyết minh nộp tối đa **12 trang Word, cỡ chữ 12** (`docs/thuyet-minh.md`, `docs/build.sh` chặn khi vượt). Bản đầy đủ 41 trang: `docs/thuyet-minh-day-du.md`, chỉ để tham chiếu.
- Bài trình bày demo cho BTC: video hoặc họp trực tuyến trong 13–15/12 (trừ 22:00–6:00).
- Bán kết + chung kết: chiều 18/12/2026, ĐH Bách khoa Hà Nội. Bán kết 10' + 5' phản biện; chung kết 5' + 5'.
- Nền tảng số DứaTex OS cần một **bản demo chạy được trước 17/12/2026** để trình diễn và chụp ảnh đưa vào slide.

## Cấu trúc repo
- `CONTEXT.md` – bàn giao đầy đủ (thể lệ, VietFiber, mô hình tài chính, đặc tả DứaTex OS §7, việc còn lại §9).
- `docs/thuyet-minh.md` – thuyết minh kế hoạch khởi nghiệp (tiếng Việt, theo Mục III.1 + III.2 thể lệ).
- `deck/` – 16 slide (mỗi file `deck/slides/<id>.html` là một `<section>` 1920×1080; speaker notes trong `<aside>`; style chung `deck/deck.css`; thứ tự trong `deck/deck.json`).
- `model/financial_model.py` – **nguồn sự thật cho mọi con số tài chính** (`run()`); `model/build_xlsx.py` tạo lại `data/*.xlsx`.
- `platform/` – mã nguồn nền tảng số DứaTex OS.
- `prompts/` – prompt khởi động cho từng hạng mục.

## Quy tắc số liệu (bắt buộc)
1. Mọi con số trong thuyết minh, slide, xlsx và dữ liệu demo phải khớp `model/financial_model.py`. Đổi giả định → sửa model → chạy lại → cập nhật cả ba nơi.
2. Không bịa số liệu, khách hàng, trích dẫn hay chứng nhận. Số chưa kiểm chứng ghi rõ "giả định – cần kiểm chứng". Thể lệ cho phép hủy kết quả nếu thông tin sai sự thật.
3. Gọi đúng tình trạng pháp lý: "đơn sáng chế 1-2026-06654 đã công bố, đang thẩm định nội dung" – không viết "đã cấp bằng".
4. Không tự nhận "xơ có DPP": xơ/sợi/vải trung gian nằm ngoài phạm vi DPP theo nghiên cứu JRC 05/2026; DứaTex cung cấp **gói dữ liệu lô** cho DPP của nhãn hàng.
5. Các đề xuất chưa hỏi tác giả (cổ phần ≤10% cho VietFiber, lớp Mạng lưới chuyển giao/thuê bao) luôn ghi "đề xuất, cần thống nhất với tác giả".

## Quy ước cho nền tảng số (`platform/`)
- Giao diện và nội dung hiển thị: **tiếng Việt**. Tên biến, hàm, bảng, commit: tiếng Anh.
- Thực thể trung tâm là **LÔ** với chuỗi phả hệ: `leaf_receipt → raw_lot → bale → sliver_can → order`; mỗi bước ghi khối lượng vào/ra/phế, điện năng, người ký. Bản ghi sản lượng và hồ sơ lô là **append-only** (sửa = thêm bản ghi mới).
- Dữ liệu demo sinh từ giả định trong `model/financial_model.py` (giá, hao hụt 18%, tỷ lệ tự làm, sản lượng) – không dùng số ngẫu nhiên vô căn cứ.
- Dữ liệu cá nhân nông dân (tên, SĐT, tài khoản) chỉ là dữ liệu giả trong demo; trang hồ sơ lô công khai chỉ hiển thị HTX và vùng, không hiển thị tên hộ.
- AI: bắt đầu bằng luật/ngưỡng; mô hình học máy chỉ thay thế khi có dữ liệu; AI gợi ý – người duyệt; mọi quyết định có nhật ký.
- Không commit secret (`.env`, khóa API). Dùng `.env.example`.
- Ưu tiên thứ chạy được để demo hơn kiến trúc hoàn hảo; ghi rõ phần nào là mô phỏng.

## Văn phong tài liệu
Tiếng Việt, câu ngắn, mỗi mục mở bằng kết luận; số cụ thể thay cho tính từ; nguồn ghi bên cạnh bảng.
