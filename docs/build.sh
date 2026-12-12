#!/usr/bin/env bash
# Dựng thuyết minh (bản 12 trang theo yêu cầu BTC): Markdown -> DOCX -> PDF. Bản này không dùng biểu đồ;
# hình trong docs/figures (dựng bằng docs/charts/*.py) phục vụ bản đầy đủ và slide.
# Bản đầy đủ 41 trang giữ ở docs/thuyet-minh-day-du.md để tham chiếu, không dựng, không nộp.
set -euo pipefail
cd "$(dirname "$0")"
NAME="DuaTex Hub - Thuyet minh - IP Open Connect 2026"
# Windows: python3 có thể là lối tắt Store, soffice không nằm trong PATH.
PY=python3; python3 -c "" >/dev/null 2>&1 || PY=python
SOFFICE=$(command -v soffice || echo "/c/Program Files/LibreOffice/program/soffice.exe")
node build_docx.js >/dev/null
rm -f .headings.json
zip -d "$NAME.docx" '*/' >/dev/null 2>&1 || true
"$SOFFICE" --headless --convert-to pdf --outdir . "$NAME.docx" >/dev/null 2>&1
PAGES=$(pdftotext "$NAME.pdf" - | tr -cd '\f' | wc -c)
echo "Pages: $PAGES"
[ "$PAGES" -le 12 ] || { echo "Vượt giới hạn 12 trang của BTC" >&2; exit 1; }
