// Dựng bản thuyết minh Word từ docs/thuyet-minh.md (nguồn duy nhất) theo mẫu BTC IP Open Connect.
// Chạy: python3 docs/charts/make_charts.py && node docs/build_docx.js
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, BorderStyle, Footer, PageNumber, HeadingLevel, LevelFormat, ExternalHyperlink,
  PageBreak, VerticalAlign, TableLayoutType, LineRuleType, TabStopType, TabStopPosition,
} = require("docx");

const DOCS = __dirname;
const SRC = path.join(DOCS, "thuyet-minh.md");
const OUT = process.env.OUT || path.join(DOCS, "DuaTex Hub - Thuyet minh - IP Open Connect 2026.docx");
const TOC = process.env.TOC_PAGES ? JSON.parse(fs.readFileSync(process.env.TOC_PAGES, "utf8")) : [];

// Nhận diện thương hiệu
// Mẫu BTC: Times New Roman, thân 12 pt, dãn dòng ~1,15, tiêu đề đậm 12 pt màu đen.
const G = "12352B", G2 = "2E6B57", CREAM = "F6F3EA", GOLD = "E9B949", GREY = "595959", LINE = "BFBFBF", INK = "000000";
const FONT = "Times New Roman";
const PAGE_W = 11906, MARGIN = 1134; // A4, lề 2 cm
const CONTENT_W = PAGE_W - 2 * MARGIN; // 9638 DXA

// ---------- inline: **đậm**, *nghiêng*, [link](url), \[ô cần điền\] ----------
function inline(text, base = {}) {
  const runs = [];
  const re = /(\*\*[^*]+\*\*|\\\[[^\]]*?\\\]|\[[^\]]+\]\([^)]+\)|\*[^*]+\*)/g;
  let last = 0, m;
  const push = (t, o = {}) => { if (t) runs.push(new TextRun({ text: t, font: FONT, ...base, ...o })); };
  while ((m = re.exec(text))) {
    push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) push(tok.slice(2, -2), { bold: true });
    else if (tok.startsWith("\\[")) push("[" + tok.slice(2, -2) + "]", { shading: { type: ShadingType.CLEAR, color: "auto", fill: "FFE58F" }, bold: true });
    else if (tok.startsWith("[")) {
      const mm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      runs.push(new ExternalHyperlink({ link: mm[2], children: [new TextRun({ text: mm[1], font: FONT, ...base, color: G2, underline: {} })] }));
    } else push(tok.slice(1, -1), { italics: true });
    last = m.index + tok.length;
  }
  push(text.slice(last));
  return runs;
}

// ---------- bảng ----------
const border = { style: BorderStyle.SINGLE, size: 4, color: LINE };
const borders = { top: border, bottom: border, left: border, right: border };
function splitRow(line) {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((c) => c.trim());
}
function colWidths(rows) {
  const n = rows[0].length;
  const len = Array(n).fill(0);
  rows.forEach((r) => r.forEach((c, i) => { len[i] = Math.max(len[i], Math.min(c.replace(/\*\*|\\/g, "").length, 70)); }));
  const word = Array(n).fill(0);
  rows.forEach((r) => r.forEach((c, i) => c.replace(/\*\*|\\/g, "").split(/\s+/).forEach((wd) => { word[i] = Math.max(word[i], wd.length); })));
  const minW = word.map((l) => Math.min(l * 105 + 260, 2400));
  const w = len.map((l) => Math.max(l, 8) ** 0.85);
  const s = w.reduce((a, b) => a + b, 0);
  let out = w.map((x, k) => Math.max(minW[k], Math.round((x / s) * CONTENT_W)));
  const over = out.reduce((a, b) => a + b, 0) - CONTENT_W;
  if (over > 0) { const flex = out.map((x, k) => x - minW[k]); const fs = flex.reduce((a, b) => a + b, 0) || 1; out = out.map((x, k) => Math.round(x - (over * flex[k]) / fs)); }
  out[n - 1] += CONTENT_W - out.reduce((a, b) => a + b, 0);
  return out;
}
function cellParas(c, base, align) {
  const m = c.match(/!\[([^\]]*)\]\(([^)]+)\)/);
  const p = (children, al = align) => new Paragraph({ spacing: { before: 0, after: 0, line: 264 }, alignment: al, children });
  if (!m) return [p(inline(c, base))];
  const buf = fs.readFileSync(path.join(DOCS, m[2])), w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  return [p(inline(c.replace(m[0], "").trim(), base)),
    p([new ImageRun({ type: "png", data: buf, transformation: { width: 150, height: Math.round((h / w) * 150) }, altText: { title: m[1], description: m[1], name: path.basename(m[2]) } })], AlignmentType.LEFT)];
}
function table(rows) {
  const hasHead = rows[0].some((c) => c); // hàng tiêu đề rỗng "| | |" = bảng không tiêu đề
  if (!hasHead) rows = rows.slice(1);
  const widths = colWidths(rows);
  const numeric = (s) => /^[–\-~≈]?[\d.,%\s()–]+(tỷ|t|đ)?$/.test(s.replace(/\*\*/g, "")) && /\d/.test(s);
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED,
    rows: rows.map((r, ri) => new TableRow({
      tableHeader: hasHead && ri === 0, cantSplit: true,
      children: r.map((c, ci) => new TableCell({
        width: { size: widths[ci], type: WidthType.DXA }, borders,
        shading: { type: ShadingType.CLEAR, color: "auto", fill: hasHead && ri === 0 ? G : hasHead && ri % 2 === 0 ? CREAM : "FFFFFF" },
        margins: { top: 60, bottom: 60, left: 100, right: 100 }, verticalAlign: VerticalAlign.CENTER,
        children: cellParas(c, hasHead && ri === 0 ? { bold: true, color: "FFFFFF", size: 20 } : { size: hasHead ? 20 : 24, color: INK },
          ri > 0 && ci > 0 && numeric(c) ? AlignmentType.RIGHT : AlignmentType.LEFT),
      })),
    })),
  });
}

// ---------- hình ----------
function figure(alt, rel) {
  const file = path.join(DOCS, rel);
  const buf = fs.readFileSync(file);
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  const maxW = /h05|h11/.test(rel) ? 430 : 640; // pt-px quy đổi của docx (~96 dpi)
  const width = maxW, height = Math.round((h / w) * width);
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 40, line: 240, lineRule: LineRuleType.AUTO }, keepNext: true,
      children: [new ImageRun({ type: "png", data: buf, transformation: { width, height }, altText: { title: alt, description: alt, name: path.basename(rel) } })] }),
    new Paragraph({ alignment: AlignmentType.LEFT, spacing: { before: 40, after: 0 }, keepNext: true,
      children: inline(alt, { bold: true, size: 22, color: INK }) }),
  ];
}

// ---------- phân tích markdown ----------
const md = fs.readFileSync(SRC, "utf8").replace(/<!-- cover -->[\s\S]*?<!-- \/cover -->/, "");
const lines = md.split("\n");
const body = [];
let i = 0, numInstance = 0;
const headings = [];
while (i < lines.length) {
  const L = lines[i];
  if (!L.trim()) { i++; continue; }
  if (L.trim() === "<!-- pagebreak -->") { body.push(new Paragraph({ children: [new PageBreak()] })); i++; continue; }
  let m;
  if ((m = L.match(/^(#{1,4}) (.*)$/))) {
    const lvl = m[1].length;
    const H = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4][lvl - 1];
    body.push(new Paragraph({ heading: H, children: inline(m[2]) }));
    if (lvl <= 2) headings.push({ lvl, text: m[2].replace(/\*\*/g, "") });
    i++; continue;
  }
  if (L.startsWith("|")) {
    const rows = [];
    while (i < lines.length && lines[i].startsWith("|")) {
      if (!/^\|\s*-+/.test(lines[i])) rows.push(splitRow(lines[i]));
      i++;
    }
    body.push(table(rows));
    body.push(new Paragraph({ spacing: { before: 0, after: 60 }, children: [] }));
    continue;
  }
  if ((m = L.match(/^!\[([^\]]*)\]\(([^)]+)\)/))) { body.push(...figure(m[1], m[2])); i++; continue; }
  if (L.startsWith("> ")) {
    let t = [];
    while (i < lines.length && lines[i].startsWith("> ")) { t.push(lines[i].slice(2)); i++; }
    body.push(new Paragraph({
      spacing: { before: 120, after: 160, line: 300 }, indent: { left: 200, right: 200 },
      shading: { type: ShadingType.CLEAR, color: "auto", fill: CREAM },
      border: { left: { style: BorderStyle.SINGLE, size: 36, color: GOLD, space: 8 } },
      children: inline(t.join(" "), { size: 24, color: INK }),
    }));
    continue;
  }
  if (/^- /.test(L)) {
    while (i < lines.length && /^- /.test(lines[i])) {
      body.push(new Paragraph({ numbering: { reference: "bullets", level: 0 }, spacing: { before: 30, after: 30 }, children: inline(lines[i].slice(2)) }));
      i++;
    }
    continue;
  }
  if (/^\d+\. /.test(L)) {
    numInstance++;
    while (i < lines.length && /^\d+\. /.test(lines[i])) {
      body.push(new Paragraph({ numbering: { reference: "numbers", level: 0, instance: numInstance }, spacing: { before: 30, after: 30 }, children: inline(lines[i].replace(/^\d+\. /, "")) }));
      i++;
    }
    continue;
  }
  if (/^\*Nguồn:/.test(L.trim())) {
    body.push(new Paragraph({ spacing: { before: 20, after: 160 }, children: inline(L.trim().slice(1, -1), { italics: true, size: 20, color: GREY }) }));
    i++; continue;
  }
  body.push(new Paragraph({ spacing: { before: 60, after: 100 }, alignment: AlignmentType.JUSTIFIED, children: inline(L.trim()) }));
  i++;
}

// ---------- bìa: khối tiêu đề theo mẫu BTC ----------
const logo = fs.readFileSync(path.join(DOCS, "figures/logo.png"));
const C = (text, size, o = {}, sp = {}) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 120, ...sp },
  children: [new TextRun({ text, font: FONT, size, color: INK, ...o })] });
const cover = [
  C("IP OPEN CONNECT – “KHỞI NGHIỆP VỚI SÁNG CHẾ”", 24),
  C("BẢN THUYẾT MINH PHƯƠNG ÁN KHỞI NGHIỆP", 32, { bold: true }),
  C("Hồ sơ dự thi Vòng Sơ khảo", 24, { italics: true }, { after: 1200 }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 360, line: 240, lineRule: LineRuleType.AUTO }, children: [new ImageRun({ type: "png", data: logo, transformation: { width: 260, height: 94 }, altText: { title: "Logo DứaTex Hub", description: "Logo DứaTex Hub", name: "logo" } })] }),
  C("DỨATEX HUB", 32, { bold: true }),
  C("Chuỗi xơ dứa bông hóa khép kín, từ trạm tách xơ tại vùng trồng đến cúi ghép có hồ sơ lô", 26, {}, { after: 360 }),
  C("Sáng chế được giao: số 1 – Công nghệ sản xuất xơ dứa bông hóa", 24),
  C("Đơn sáng chế 1-2026-06654 (VietFiber) đã công bố, đang thẩm định nội dung", 24, {}, { after: 1200 }),
  table([
    ["", ""],
    ["Tên đội thi", "\\[Tên đội\\]"],
    ["Trường/đơn vị", "Đại học Bách khoa Hà Nội"],
    ["Ngày nộp", "10/12/2026"],
  ]),
  new Paragraph({ children: [new PageBreak()] }),
  new Paragraph({ spacing: { before: 0, after: 200 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: "MỤC LỤC", font: FONT, size: 28, bold: true, color: INK })] }),
  ...headings.map((h, k) => new Paragraph({
    spacing: { before: h.lvl === 1 ? 140 : 20, after: 20, line: 240, lineRule: LineRuleType.AUTO }, indent: { left: h.lvl === 1 ? 0 : 360 },
    tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_W, leader: "dot" }],
    children: [new TextRun({ text: h.text + "\t" + (TOC[k] || "–"), font: FONT, size: h.lvl === 1 ? 24 : 22, bold: h.lvl === 1, color: INK })],
  })),
  new Paragraph({ children: [new PageBreak()] }),
];

// ---------- chân trang theo mẫu BTC (mẫu không có đầu trang) ----------
const footer = new Footer({ children: [new Paragraph({
  tabStops: [{ type: "right", position: CONTENT_W }],
  children: [
    new TextRun({ text: "IP OPEN CONNECT | Bản thuyết minh phương án khởi nghiệp – DứaTex Hub", font: FONT, size: 18, color: INK }),
    new TextRun({ children: ["\tTrang ", PageNumber.CURRENT, " / ", PageNumber.TOTAL_PAGES], font: FONT, size: 18, color: INK }),
  ] })] });

const hstyle = (id, size, color, before, after, extra = {}, italics = false) => ({
  id, name: id.replace("Heading", "Heading "), basedOn: "Normal", next: "Normal", quickFormat: true,
  run: { font: FONT, size, bold: true, italics, color },
  paragraph: { spacing: { before, after }, keepNext: true, keepLines: true, outlineLevel: Number(id.slice(-1)) - 1, ...extra },
});

const doc = new Document({
  creator: "DứaTex Hub", title: "Bản thuyết minh phương án khởi nghiệp – DứaTex Hub", description: "IP Open Connect 2026",
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FONT, size: 24, color: INK }, paragraph: { spacing: { line: 276, lineRule: LineRuleType.AUTO } } } },
    paragraphStyles: [
      hstyle("Heading1", 24, INK, 360, 200),
      hstyle("Heading2", 24, INK, 300, 120),
      hstyle("Heading3", 24, INK, 220, 80, {}, true),
      hstyle("Heading4", 24, INK, 160, 60, {}, true),
    ],
  },
  numbering: { config: [
    { reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "▪", alignment: AlignmentType.LEFT, style: { run: { color: INK }, paragraph: { indent: { left: 400, hanging: 260 } } } }] },
    { reference: "numbers", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { run: { bold: true, color: INK }, paragraph: { indent: { left: 400, hanging: 320 } } } }] },
  ] },
  sections: [
    { properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: 1134, bottom: 1134, left: MARGIN, right: MARGIN } }, titlePage: true },
      footers: { default: footer, first: new Footer({ children: [new Paragraph("")] }) },
      children: [...cover, ...body] },
  ],
});

fs.writeFileSync(path.join(DOCS, ".headings.json"), JSON.stringify(headings));
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(OUT, b); console.log("wrote", OUT, b.length); });
