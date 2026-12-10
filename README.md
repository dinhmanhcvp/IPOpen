# DứaTex Hub – IP Open Connect 2026

Dự án khởi nghiệp khai thác sáng chế "Hệ thống thiết bị sản xuất lá dứa thành xơ bông hóa" (đơn 1-2026-06654, VietFiber) – đội ĐH Bách khoa Hà Nội.

- **Bắt đầu từ:** [`CONTEXT.md`](CONTEXT.md) (toàn bộ bối cảnh) và [`CLAUDE.md`](CLAUDE.md) (quy tắc làm việc).
- **Thuyết minh:** [`docs/thuyet-minh.md`](docs/thuyet-minh.md)
- **Slide:** [`deck/`](deck/) (16 slide HTML, hệ thiết kế `deck/deck.css`; biểu đồ sinh từ model: `python3 deck/charts.py`; xuất PDF: `node deck/export.mjs`)
- **Video:** [`video/`](video/) – phim sản phẩm 96 s (`video/film/`) và video giới thiệu 2 phút (`video/make_video.mjs`)
- **Mô hình tài chính:** [`model/financial_model.py`](model/financial_model.py) · bảng tính [`data/`](data/)
- **Nền tảng số DứaTex OS:** [`platform/`](platform/) · prompt khởi động [`prompts/khoi-dong-nen-tang-so.md`](prompts/khoi-dong-nen-tang-so.md)

Tái tạo bảng tính: `pip install numpy-financial openpyxl && python model/build_xlsx.py`
