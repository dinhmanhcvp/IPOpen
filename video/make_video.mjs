// Video giới thiệu ~2 phút (1920×1080, phụ đề tiếng Việt, không lời thoại).
// Cần: slide đã xuất (node deck/export.mjs), nền tảng đã build (cd platform && npm run build), ffmpeg.
// Chạy: node video/make_video.mjs  → video/dist/DuaTex Hub - Video gioi thieu.mp4
import { createRequire } from "node:module";
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const OUT = path.join(here, "dist"), TMP = path.join(OUT, "tmp");
fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });
const PORT = 3213, BASE = `http://localhost:${PORT}`;
const slidePng = (id) => {
  const f = fs.readdirSync(path.join(root, "deck/dist/png")).find((x) => x.endsWith(`-${id}.png`));
  if (!f) throw new Error(`Thiếu ảnh slide ${id} – chạy node deck/export.mjs`);
  return path.join(root, "deck/dist/png", f);
};

// Kịch bản: số liệu khớp thuyết minh / model/financial_model.py
const SCENES = [
  { slide: "cover", sec: 5, cap: "DứaTex Hub, đội IT Hust, Đại học Bách khoa Hà Nội. Khai thác đơn sáng chế 1-2026-06654 của VietFiber, đã công bố, đang thẩm định nội dung." },
  { slide: "van-de", sec: 8, cap: "Mỗi năm khoảng 63.000 tấn xơ dứa bị đốt cùng lá. Cùng lúc, ngành dệt may xuất khẩu 46,2 tỷ USD phải nhập gần như toàn bộ bông." },
  { slide: "sang-che", sec: 14, cap: "Đơn đã công bố cho ba quyền dùng được ngay: ngày ưu tiên 05/08/2026, quyền tạm thời từ 15/09/2026, hạn nộp quốc tế 05/08/2027. Bảo hộ đến 2046, hoặc đến 2036 nếu là giải pháp hữu ích." },
  { slide: "phat-hien", sec: 10, cap: "Chế biến chỉ tốn 7.714 đ/kg; 81% biến phí là xơ thô mua ngoài. Tự làm 60% xơ thô tại hợp tác xã: lãi gộp 84.860 đ/kg thay vì 21.140 đ/kg." },
  { slide: "giai-phap", sec: 10, cap: "Phần 1 của sáng chế đặt tại trạm hợp tác xã, Phần 2 bông hóa tại nhà máy. Sản phẩm: cúi ghép 338.000 đ/kg cho nhà máy sợi." },
  { rec: "journey", sec: 15, cap: "DứaTex OS: mỗi ki-lô-gam cúi ghép có hồ sơ lô từ hợp tác xã đến nhà máy sợi. Dữ liệu trong bản demo là mô phỏng." },
  { rec: "tram", sec: 8, cap: "Ứng dụng trạm: cân lá, trả tiền lá, tạo lô xơ thô có mã QR. Chạy được khi mất mạng." },
  { rec: "lot", sec: 8, cap: "Hồ sơ lô công khai: hợp tác xã, vùng, kết quả QC, điện năng. Không hiển thị tên hộ nông dân." },
  { rec: "dieu-hanh", sec: 8, cap: "Bảng điều hành đo năm giả thuyết H1–H5 bằng dữ liệu vận hành, trước khi giải ngân vốn lớn." },
  { slide: "tai-chinh", sec: 11, cap: "Năm 2030: doanh thu 166,2 tỷ, lợi nhuận sau thuế 27,4 tỷ đồng. NPV @12% (5 năm) 33,4 tỷ, IRR 54%, hoàn vốn 2,9 năm." },
  { slide: "do-nhay", sec: 9, cap: "NPV 5 năm về 0 khi giá bán xuống 304.400 đ/kg hoặc xơ thô tự làm lên 217.500 đ/kg. Cả hai được đo trước khi giải ngân đợt 2." },
  { slide: "goi-von", sec: 10, cap: "Gọi 30 tỷ đồng, hai đợt: 5 tỷ để đo giá xơ thô và lấy hợp đồng khung; 25 tỷ chỉ giải ngân khi đạt 3 mốc." },
  { slide: "doi-ngu", sec: 6, cap: "Đội IT Hust · IP Open Connect 2026. Số liệu từ mô hình tài chính nộp kèm; số chưa kiểm chứng được ghi rõ trong thuyết minh." },
];

const fsrc = path.join(root, "platform/node_modules/@fontsource");
const fontCss = [400, 500, 600].map((w) => `<link rel="stylesheet" href="file://${fsrc}/be-vietnam-pro/${w}.css">`).join("")
  + `<link rel="stylesheet" href="file://${fsrc}/ibm-plex-mono/500.css">`;

// Khung 1920×1080 cùng hệ thiết kế với slide: nền rừng sẫm, slide thu 82% có viền mảnh, phụ đề riêng bên dưới – không che nội dung.
const W = 1574, H = 885, X = (1920 - W) / 2, Y = 28;
async function captions(browser) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const [i, s] of SCENES.entries()) {
    const f = path.join(TMP, `cap${i}.html`);
    fs.writeFileSync(f, `<!DOCTYPE html><html><head><meta charset="utf-8">${fontCss}<style>
      html,body{margin:0;width:1920px;height:1080px;background:#0A1F19;overflow:hidden}
      .frame{position:absolute;left:${X - 1}px;top:${Y - 1}px;width:${W + 2}px;height:${H + 2}px;background:rgba(243,241,234,.14);box-shadow:0 30px 80px rgba(0,0,0,.45)}
      .cap{position:absolute;left:${X + 260}px;width:${W - 520}px;top:${Y + H + 12}px;bottom:12px;display:flex;align-items:center;justify-content:center;
        color:#F3F1EA;font:500 29px/1.38 'Be Vietnam Pro',sans-serif;text-align:center;letter-spacing:-.005em}
      .brand,.idx{position:absolute;bottom:${1080 - Y - H - 12 - 84}px;font:500 14px/1 'IBM Plex Mono',monospace;letter-spacing:.16em;text-transform:uppercase;color:#7F978B;display:flex;align-items:center;gap:10px}
      .brand{left:${X}px} .idx{right:${X}px}
      .brand i{width:8px;height:8px;border-radius:50%;background:#E3AE45;display:block}
    </style></head><body><div class="frame"></div><div class="cap">${s.cap}</div>
      <div class="brand"><i></i>DứaTex Hub</div><div class="idx">${String(i + 1).padStart(2, "0")} / ${String(SCENES.length).padStart(2, "0")}</div></body></html>`);
    await page.goto("file://" + f);
    await page.evaluate(() => document.fonts.ready);
    const fam = await page.evaluate(() => document.fonts.check("500 29px 'Be Vietnam Pro'", "ữ"));
    if (!fam) throw new Error("Không nạp được phông Be Vietnam Pro cho phụ đề");
    await page.screenshot({ path: path.join(TMP, `cap${i}.png`) });
  }
  await page.close();
}

async function record(browser, kind, sec) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: TMP, size: { width: 1920, height: 1080 } } });
  const page = await ctx.newPage();
  const t0 = Date.now();
  const urls = { journey: "/", tram: "/tram", lot: "/lot/TC-A-08-03-01", "dieu-hanh": "/dieu-hanh" };
  await page.goto(BASE + urls[kind]);
  await page.waitForLoadState("networkidle");
  const lead = (Date.now() - t0) / 1000 + 0.8; // bỏ phần trang đang tải
  await page.waitForTimeout(800);
  const steps = Math.round(sec * 10);
  const total = kind === "journey" ? 9000 : await page.evaluate(() => Math.max(0, document.body.scrollHeight - innerHeight));
  for (let k = 0; k < steps; k++) { await page.mouse.wheel(0, total / steps); await page.waitForTimeout(100); }
  await page.waitForTimeout(500);
  const v = page.video();
  await ctx.close();
  return { file: await v.path(), lead };
}

const ff = (args) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...args], { stdio: "inherit" });

const server = spawn("npx", ["next", "start", "-p", String(PORT)], { cwd: path.join(root, "platform"), stdio: "ignore", env: { ...process.env, DUATEX_AI_MODE: "mock" } });
try {
  for (let k = 0; k < 60; k++) { try { if ((await fetch(BASE + "/api/health").catch(() => fetch(BASE))).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
  await fetch(BASE + "/api/reset", { method: "POST" }).catch(() => {});
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  await captions(browser);
  const parts = [];
  for (const [i, s] of SCENES.entries()) {
    const out = path.join(TMP, `part${String(i).padStart(2, "0")}.mp4`);
    const cap = path.join(TMP, `cap${i}.png`);
    const enc = ["-r", "30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast", "-crf", "20", "-an"];
    const fade = `fade=t=in:st=0:d=0.4,fade=t=out:st=${s.sec - 0.4}:d=0.4`;
    if (s.slide) {
      ff(["-loop", "1", "-t", String(s.sec), "-i", slidePng(s.slide), "-loop", "1", "-t", String(s.sec), "-i", cap, "-filter_complex",
        `[0:v]scale=${W}:${H},fps=30[c];[1:v][c]overlay=${X}:${Y}:shortest=1,${fade}`, ...enc, out]);
    } else {
      const r = await record(browser, s.rec, s.sec);
      ff(["-ss", r.lead.toFixed(2), "-i", r.file, "-loop", "1", "-i", cap, "-t", String(s.sec), "-filter_complex",
        `[0:v]scale=${W}:${H},fps=30[c];[1:v][c]overlay=${X}:${Y}:shortest=1,${fade}`, ...enc, out]);
    }
    parts.push(out);
    console.log(`  ${i + 1}/${SCENES.length} ${s.slide ?? s.rec} (${s.sec}s)`);
  }
  await browser.close();
  fs.writeFileSync(path.join(TMP, "list.txt"), parts.map((p) => `file '${p}'`).join("\n"));
  const final = path.join(OUT, "DuaTex Hub - Video gioi thieu.mp4");
  ff(["-f", "concat", "-safe", "0", "-i", path.join(TMP, "list.txt"), "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-shortest",
    "-c:v", "copy", "-c:a", "aac", "-movflags", "+faststart", final]);
  console.log("→", final, SCENES.reduce((a, s) => a + s.sec, 0) + "s");
} finally {
  await fetch(BASE + "/api/reset", { method: "POST" }).catch(() => {});
  server.kill("SIGTERM");
}
