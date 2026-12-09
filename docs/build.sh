#!/usr/bin/env bash
# Dựng thuyết minh: hình từ mô hình tài chính -> DOCX (2 lượt để điền số trang mục lục) -> PDF.
set -euo pipefail
cd "$(dirname "$0")"
NAME="DuaTex Hub - Thuyet minh - IP Open Connect 2026"
TMP=$(mktemp -d)
python3 charts/make_charts.py >/dev/null
python3 charts/make_infographics.py >/dev/null
OUT="$TMP/pass1.docx" node build_docx.js >/dev/null
soffice --headless --convert-to pdf --outdir "$TMP" "$TMP/pass1.docx" >/dev/null 2>&1
python3 - "$TMP/pass1.pdf" .headings.json "$TMP/toc.json" <<'PY'
import sys, json, subprocess, re, unicodedata
pdf, hj, out = sys.argv[1:]
n = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout).group(1))
norm = lambda s: re.sub(r"\s+", " ", unicodedata.normalize("NFC", s)).strip().lower()
pages = [norm(subprocess.run(["pdftotext", "-f", str(p), "-l", str(p), "-layout", pdf, "-"], capture_output=True, text=True).stdout) for p in range(1, n + 1)]
res = []
for h in json.load(open(hj)):
    key = norm(h["text"])[:38]
    hit = next((p + 1 for p in range(2, n) if key in pages[p]), None)
    res.append(str(hit) if hit else "–")
json.dump(res, open(out, "w"))
print("toc", res)
PY
TOC_PAGES="$TMP/toc.json" node build_docx.js >/dev/null
zip -d "$NAME.docx" '*/' >/dev/null 2>&1 || true
soffice --headless --convert-to pdf --outdir . "$NAME.docx" >/dev/null 2>&1
rm -rf "$TMP" .headings.json
pdfinfo "$NAME.pdf" | grep Pages
