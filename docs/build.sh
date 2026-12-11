#!/usr/bin/env bash
# Dựng thuyết minh: hình từ mô hình tài chính -> DOCX (2 lượt để điền số trang mục lục) -> PDF.
set -euo pipefail
cd "$(dirname "$0")"
NAME="DuaTex Hub - Thuyet minh - IP Open Connect 2026"
TMP=$(mktemp -d)
# Windows: python3 có thể là lối tắt Store, soffice không nằm trong PATH.
PY=python3; python3 -c "" >/dev/null 2>&1 || PY=python
SOFFICE=$(command -v soffice || echo "/c/Program Files/LibreOffice/program/soffice.exe")
$PY charts/make_charts.py >/dev/null
$PY charts/make_infographics.py >/dev/null
OUT="$TMP/pass1.docx" node build_docx.js >/dev/null
"$SOFFICE" --headless --convert-to pdf --outdir "$TMP" "$TMP/pass1.docx" >/dev/null 2>&1
$PY - "$TMP/pass1.pdf" .headings.json "$TMP/toc.json" <<'PY'
import sys, json, subprocess, re, unicodedata
pdf, hj, out = sys.argv[1:]
norm = lambda s: re.sub(r"\s+", " ", unicodedata.normalize("NFC", s)).strip().lower()
pages = [norm(t) for t in subprocess.run(["pdftotext", "-layout", "-enc", "UTF-8", pdf, "-"], capture_output=True, encoding="utf-8").stdout.split("\f")]
n = len(pages)
res = []
for h in json.load(open(hj, encoding="utf-8")):
    key = norm(h["text"])[:38]
    hit = next((p + 1 for p in range(2, n) if key in pages[p]), None)
    res.append(str(hit) if hit else "–")
json.dump(res, open(out, "w"))
print("toc", res)
PY
TOC_PAGES="$TMP/toc.json" node build_docx.js >/dev/null
zip -d "$NAME.docx" '*/' >/dev/null 2>&1 || true
"$SOFFICE" --headless --convert-to pdf --outdir . "$NAME.docx" >/dev/null 2>&1
rm -rf "$TMP" .headings.json
echo "Pages: $(pdftotext "$NAME.pdf" - | tr -cd '\f' | wc -c)"
