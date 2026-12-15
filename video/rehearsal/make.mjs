// Video tổng duyệt bán kết (10 phút): slide + demo DứaTex OS + giọng từng thành viên (clone bằng VoiceStudio).
// Nguồn lời và thời lượng: video/demo/kich-ban.md mục 5 (không chép lời sang chỗ khác).
// Cần: node deck/export.mjs (ảnh slide), cd platform && npm run build, ffmpeg trong PATH.
//   node video/rehearsal/make.mjs lines   → audio/LOI-DOC.md: danh sách câu cần đọc, tên file wav tương ứng
//   node video/rehearsal/make.mjs demo    → dist/demo.webm (+ demo.json): quay cảnh 10 bằng Playwright
//   node video/rehearsal/make.mjs video   → dist/DuaTex Hub - Tong duyet ban ket.mp4
// Giọng: audio/NN.wav (NN = số cảnh, 01–15), cảnh 10 chia audio/10a..10e.wav theo bảng giây.
// Thiếu file giọng thì cảnh đó im lặng, dài theo mốc giờ trong kịch bản (bản nháp để duyệt hình).
import { createRequire } from "node:module";
import { spawn, spawnSync, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const AUDIO = path.join(here, "audio"), OUT = path.join(here, "dist"), TMP = path.join(OUT, "tmp");
fs.mkdirSync(AUDIO, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const SLIDES = ["cover", "van-de", "sang-che", "phat-hien", "giai-phap", "san-pham", "thi-truong", "doi-thu", "mo-hinh", "nen-tang-so", "lo-trinh", "tai-chinh", ["do-nhay", "rui-ro"], "goi-von", "doi-ngu"];
const DEMO_SLIDE_SEC = 8; // cảnh 10: 8 giây slide rồi vào trình duyệt

/** Đọc kịch bản: mỗi cảnh {n, speaker, sec, lines:[{id, text, at}]} */
function parseScript() {
  const md = fs.readFileSync(path.join(root, "video/demo/kich-ban.md"), "utf8").replace(/\r/g, "");
  const body = md.split("## 5. Kịch bản từng cảnh")[1].split("\n## 6.")[0];
  const sec = (t) => { const [m, s] = t.split(":").map(Number); return m * 60 + s; };
  const tags = {};
  const scenes = body.split("\n### ").slice(1).map((blk) => {
    const head = blk.split("\n")[0];
    const m = head.match(/Cảnh (\d+) · .* · (\d+:\d\d)–(\d+:\d\d) · (\S+)/);
    if (!m) throw new Error("Không đọc được tiêu đề cảnh: " + head);
    const n = Number(m[1]), start = sec(m[2]), speaker = m[4];
    const tag = blk.match(/Thẻ tên "([^"]+)"/);
    if (tag) tags[speaker] = tag[1];
    const clean = (s) => s.replace(/⏸\s*/g, "").trim();
    let lines;
    if (n === 10) {
      // bảng giây: | 5:08–5:20 | thao tác | > lời |
      lines = [...blk.matchAll(/^\| (\d+:\d\d)–\d+:\d\d \|.*\| > (.+?) \|$/gm)].map((r, i) => ({ id: `10${"abcde"[i]}`, at: sec(r[1]) - start, text: clean(r[2]) }));
    } else {
      lines = [...blk.matchAll(/^> (.+)$/gm)].map((r) => ({ id: String(n).padStart(2, "0"), at: 0, text: clean(r[1]) }));
    }
    return { n, speaker, sec: sec(m[3]) - start, lines };
  });
  if (scenes.length !== 15 || scenes[9].lines.length !== 5) throw new Error(`Kịch bản đổi cấu trúc: ${scenes.length} cảnh, cảnh 10 có ${scenes[9].lines.length} câu`);
  for (const s of scenes) s.tag = tags[s.speaker] ?? s.speaker;
  return scenes;
}

// không dùng ffprobe (máy chỉ có ffmpeg): đọc dòng "Duration:" của ffmpeg -i
const ffprobeDur = (f) => {
  const m = spawnSync("ffmpeg", ["-hide_banner", "-i", f]).stderr.toString().match(/Duration: (\d+):(\d+):([\d.]+)/);
  if (!m) throw new Error("Không đọc được thời lượng: " + f);
  return m[1] * 3600 + m[2] * 60 + Number(m[3]);
};
const ff = (args) => execFileSync("ffmpeg", ["-y", "-v", "error", ...args], { stdio: "inherit" });
const audioFile = (id) => ["wav", "mp3", "m4a", "flac"].map((e) => path.join(AUDIO, `${id}.${e}`)).find((f) => fs.existsSync(f));

function startServer(port) {
  const pdir = path.join(root, "platform");
  const preq = createRequire(path.join(pdir, "package.json"));
  const proc = spawn(process.execPath, [preq.resolve("next/dist/bin/next"), "start", "-p", String(port)], { cwd: pdir, stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, DUATEX_AI_MODE: "mock" } });
  const ready = async () => { for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${port}/api/lot/x`)).status) return; } catch {} await new Promise((r) => setTimeout(r, 500)); } throw new Error("server không lên"); };
  return { proc, ready };
}

// Con trỏ nhìn thấy được + vòng sóng khi bấm (Playwright không ghi con trỏ hệ thống)
const CURSOR = () => {
  addEventListener("DOMContentLoaded", () => {
    const c = document.createElement("div");
    c.innerHTML = `<svg width="28" height="28" viewBox="0 0 24 24"><path d="M3 2l7 19 2.6-7.4L20 11z" fill="#0F1F1A" stroke="#fff" stroke-width="1.6"/></svg>`;
    Object.assign(c.style, { position: "fixed", left: "0", top: "0", zIndex: 99999, pointerEvents: "none", transform: "translate(-200px,-200px)" });
    document.body.appendChild(c);
    addEventListener("mousemove", (e) => { c.style.transform = `translate(${e.clientX - 3}px,${e.clientY - 2}px)`; }, true);
    addEventListener("mousedown", (e) => {
      const r = document.createElement("div");
      Object.assign(r.style, { position: "fixed", left: e.clientX - 22 + "px", top: e.clientY - 22 + "px", width: "44px", height: "44px", borderRadius: "50%", border: "3px solid #E3AE45", zIndex: 99998, pointerEvents: "none", transition: "transform .5s, opacity .5s" });
      document.body.appendChild(r);
      requestAnimationFrame(() => { r.style.transform = "scale(1.8)"; r.style.opacity = "0"; });
      setTimeout(() => r.remove(), 600);
    }, true);
  });
};

async function recordDemo() {
  const { chromium } = require("playwright");
  const PORT = 3214, BASE = `http://localhost:${PORT}`;
  const { proc, ready } = startServer(PORT);
  try {
    await ready();
    await fetch(BASE + "/api/reset", { method: "POST" });
    const browser = await chromium.launch();
    const vdir = path.join(TMP, "rec");
    fs.rmSync(vdir, { recursive: true, force: true });
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: vdir, size: { width: 1920, height: 1080 } }, locale: "vi-VN" });
    await ctx.addInitScript(CURSOR);
    const t0 = Date.now();
    const page = await ctx.newPage();
    let mx = 960, my = 540;
    const glide = async (loc, dy = 0) => {
      await loc.evaluate((e) => e.scrollIntoView({ behavior: "smooth", block: "nearest" }));
      await page.waitForTimeout(400);
      const b = await loc.boundingBox();
      const x = b.x + b.width / 2, y = b.y + b.height / 2 + dy;
      const steps = 30;
      for (let i = 1; i <= steps; i++) { const k = 0.5 - Math.cos((Math.PI * i) / steps) / 2; await page.mouse.move(mx + (x - mx) * k, my + (y - my) * k); await page.waitForTimeout(16); }
      mx = x; my = y;
    };
    const click = async (loc) => { await glide(loc); await page.mouse.down(); await page.mouse.up(); };

    await page.goto(BASE + "/tram");
    await page.waitForLoadState("networkidle");
    await page.getByTestId("farmer").locator("option").first().waitFor({ state: "attached" });
    await page.mouse.move(mx, my);
    const start = (Date.now() - t0) / 1000;
    const until = (t) => page.waitForTimeout(Math.max(0, (start + t) * 1000 - (Date.now() - t0)));
    // 0–12 s · trạm: cân 420 kg lá, tạo lô, phiếu lô có QR
    await until(0.8);
    const kg = page.getByLabel("Khối lượng lá (kg)");
    await click(kg);
    await page.keyboard.press("Control+A");
    await kg.pressSequentially("420", { delay: 160 });
    await until(3.5);
    await click(page.getByTestId("add-leaf"));
    await until(5);
    await click(page.getByTestId("sample-A")); // nút tạo lô cần cấp xơ (phân cấp qua ảnh)
    await page.waitForFunction(() => document.querySelector("[data-testid=grade]")?.textContent === "A");
    await until(7.5);
    await click(page.getByTestId("create-lot"));
    await page.getByTestId("done").waitFor();
    await glide(page.getByTestId("done"));
    // 12–27 s · giá thành xơ thô theo trạm × tuần, trạm B vượt 200.000
    await until(12);
    await page.goto(BASE + "/dieu-hanh");
    await page.waitForLoadState("networkidle");
    await page.locator("#tram").evaluate((e) => e.scrollIntoView({ behavior: "smooth", block: "center" }));
    await until(14.5);
    await glide(page.locator("#tram svg").first());
    await until(18);
    await glide(page.locator("#tram").getByText("Trạm B vượt 200.000 từ tuần 5"));
    // 27–47 s · năm 2028, "Xơ thô 200k": 74.240 → 56.540
    await until(27);
    await page.evaluate(() => scrollTo({ top: 0, behavior: "smooth" }));
    await until(28.5);
    await glide(page.getByTestId("gm"));
    await until(30);
    await glide(page.getByTestId("year"));
    await page.getByTestId("year").selectOption("2028");
    await until(33);
    await glide(page.getByTestId("gm"));
    await until(36);
    await click(page.getByTestId("preset-Xơ thô 200k"));
    await until(37.5);
    await glide(page.getByTestId("gm"));
    const gm = await page.getByTestId("gm").textContent();
    if (!gm.includes("56.540")) throw new Error("Số demo lệch kịch bản: " + gm);
    // 47–57 s · bảng H1–H5
    await until(47);
    await page.getByTestId("hypotheses").evaluate((e) => e.scrollIntoView({ behavior: "smooth", block: "center" }));
    await until(48.5);
    await glide(page.getByTestId("hypotheses"), -40);
    await until(57.5);
    const vid = page.video();
    await ctx.close();
    fs.copyFileSync(await vid.path(), path.join(OUT, "demo.webm"));
    fs.writeFileSync(path.join(OUT, "demo.json"), JSON.stringify({ start, len: 57 }));
    await browser.close();
    console.log(`Đã quay demo: dist/demo.webm (bắt đầu ở giây ${start.toFixed(1)})`);
  } finally { proc.kill(); }
}

function writeLines(scenes) {
  const rows = scenes.flatMap((s) => s.lines.map((l) => `| \`${l.id}.wav\` | ${s.speaker} | ${l.text} |`));
  fs.writeFileSync(path.join(AUDIO, "LOI-DOC.md"), `# Lời cần đọc (sinh tự động từ video/demo/kich-ban.md – đừng sửa tay)\n\nMỗi dòng là một file giọng, đặt trong thư mục này.\n\n| File | Người nói | Lời |\n| --- | --- | --- |\n${rows.join("\n")}\n`);
  console.log(`${rows.length} câu → audio/LOI-DOC.md`);
}

/** Khung tĩnh 1920×1080: nền tối, slide 82% ở giữa, dải dưới ghi người nói. */
async function frames(scenes) {
  const { chromium } = require("playwright");
  const fsrc = path.join(root, "platform/node_modules/@fontsource");
  const fontCss = [500, 600].map((w) => `<link rel="stylesheet" href="file://${fsrc}/be-vietnam-pro/${w}.css">`).join("") + `<link rel="stylesheet" href="file://${fsrc}/ibm-plex-mono/500.css">`;
  const png = (id) => {
    const f = fs.readdirSync(path.join(root, "deck/dist/png")).find((x) => x.endsWith(`-${id}.png`));
    if (!f) throw new Error(`Thiếu ảnh slide ${id} – chạy node deck/export.mjs`);
    return "file://" + path.join(root, "deck/dist/png", f).replace(/\\/g, "/");
  };
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const out = [];
  for (const s of scenes) {
    const ids = [SLIDES[s.n - 1]].flat();
    for (const [k, id] of [...ids, ...(s.n === 10 ? ["__demo"] : [])].entries()) {
      const f = path.join(TMP, `f${s.n}-${k}.html`);
      const inner = id === "__demo" ? "" : `<img src="${png(id)}" style="width:100%;height:100%;display:block">`;
      const [name, role] = s.tag.split(" · ");
      fs.writeFileSync(f, `<!DOCTYPE html><html><head><meta charset="utf-8">${fontCss}<style>
        html,body{margin:0;width:1920px;height:1080px;background:#0A1F19;overflow:hidden;font-family:'Be Vietnam Pro'}
        .fr{position:absolute;left:172px;top:28px;width:1576px;height:887px;background:rgba(243,241,234,.14);box-shadow:0 30px 80px rgba(0,0,0,.45)}
        .fr>div{position:absolute;inset:1px}
        .sp{position:absolute;left:173px;top:940px;display:flex;align-items:center;gap:16px;color:#F3F1EA}
        .sp i{width:12px;height:12px;border-radius:50%;background:#E3AE45;display:block}
        .sp b{font:600 34px/1 'Be Vietnam Pro'} .sp span{font:500 26px/1 'Be Vietnam Pro';color:#AFC2B8}
        .ix{position:absolute;right:173px;top:948px;font:500 18px/1 'IBM Plex Mono';letter-spacing:.16em;color:#7F978B}
        .ft{position:absolute;left:173px;right:173px;top:1010px;font:500 15px/1 'IBM Plex Mono';letter-spacing:.14em;color:#5E786C;display:flex;justify-content:space-between}
      </style></head><body><div class="fr"><div>${inner}</div></div>
        <div class="sp"><i></i><b>${name}</b><span>${role ?? ""}</span></div>
        <div class="ix">CẢNH ${String(s.n).padStart(2, "0")} / 15</div>
        <div class="ft"><span>DỨATEX HUB · IT HUST · BÁN KẾT IP OPEN CONNECT 2026</span><span>VIDEO TỔNG DUYỆT · GIỌNG CLONE BẰNG AI, CÓ SỰ ĐỒNG Ý CỦA THÀNH VIÊN</span></div></body></html>`);
      await page.goto("file://" + f.replace(/\\/g, "/"));
      await page.evaluate(() => document.fonts.ready);
      const p = path.join(TMP, `f${s.n}-${k}.png`);
      await page.screenshot({ path: p });
      out.push(p);
    }
  }
  await browser.close();
}

function buildVideo(scenes) {
  const SR = 48000, V = ["-c:v", "libx264", "-preset", "medium", "-crf", "20", "-r", "30", "-pix_fmt", "yuv420p"], A = ["-c:a", "aac", "-b:a", "192k", "-ar", String(SR), "-ac", "2"];
  const silent = (t) => ["-f", "lavfi", "-t", String(t), "-i", `anullsrc=r=${SR}:cl=stereo`];
  const report = [];
  const segs = [];
  for (const s of scenes) {
    const seg = path.join(TMP, `s${s.n}.mp4`);
    if (s.n !== 10) {
      const a = audioFile(s.lines[0].id);
      const dur = a ? ffprobeDur(a) + 0.6 : s.sec;
      report.push(`Cảnh ${s.n} · ${s.speaker}: ${dur.toFixed(1)} s ${a ? "" : "(chưa có giọng – im lặng theo kịch bản)"}`);
      const ims = [SLIDES[s.n - 1]].flat().map((_, k) => path.join(TMP, `f${s.n}-${k}.png`));
      // cảnh 13: slide độ nhạy 60% thời lượng, rồi slide rủi ro
      const parts = ims.length === 1 ? [dur] : [dur * 0.6, dur * 0.4];
      const vin = ims.flatMap((im, k) => ["-loop", "1", "-t", parts[k].toFixed(3), "-i", im]);
      const vf = ims.length === 1 ? "[0:v]null[v]" : "[0:v][1:v]concat=n=2:v=1:a=0[v]";
      ff([...vin, ...(a ? ["-i", a] : silent(dur)), "-filter_complex", `${vf};[${ims.length}:a]apad,atrim=0:${dur.toFixed(3)}[a]`, "-map", "[v]", "-map", "[a]", ...V, ...A, "-t", dur.toFixed(3), seg]);
    } else {
      const dj = path.join(OUT, "demo.json");
      if (!fs.existsSync(dj)) throw new Error("Chưa quay demo – chạy: node video/rehearsal/make.mjs demo");
      const { start, len } = JSON.parse(fs.readFileSync(dj, "utf8"));
      const clips = s.lines.map((l) => ({ ...l, f: audioFile(l.id) }));
      let end = DEMO_SLIDE_SEC + len;
      for (const [i, c] of clips.entries()) {
        const d = c.f ? ffprobeDur(c.f) : 0;
        const next = clips[i + 1]?.at ?? Infinity;
        if (c.at + d > next) report.push(`  ! ${c.id} dài ${d.toFixed(1)} s, tràn sang câu sau ${(c.at + d - next).toFixed(1)} s – rút lời hoặc đọc nhanh hơn`);
        end = Math.max(end, c.at + d + 0.6);
      }
      const have = clips.filter((c) => c.f);
      report.push(`Cảnh 10 · Mạnh (demo): ${end.toFixed(1)} s, có giọng ${have.length}/5 câu`);
      const vin = ["-loop", "1", "-t", String(DEMO_SLIDE_SEC), "-i", path.join(TMP, "f10-0.png"), "-loop", "1", "-t", (end - DEMO_SLIDE_SEC).toFixed(3), "-i", path.join(TMP, "f10-1.png"), "-ss", start.toFixed(3), "-i", path.join(OUT, "demo.webm")];
      const ain = have.flatMap((c) => ["-i", c.f]);
      const mix = have.length
        ? have.map((c, i) => `[${3 + i}:a]aresample=${SR},adelay=${Math.round(c.at * 1000)}:all=1[a${i}]`).join(";") + ";" + have.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${have.length}:normalize=0,apad,atrim=0:${end.toFixed(3)}[a]`
        : `anullsrc=r=${SR}:cl=stereo,atrim=0:${end.toFixed(3)}[a]`;
      // video demo thu vào đúng khung 1574×885 của slide; hết video thì giữ khung cuối
      const vf = `[2:v]fps=30,scale=1574:885,tpad=stop_mode=clone:stop_duration=30[d];[1:v][d]overlay=173:29:shortest=1[dv];[0:v][dv]concat=n=2:v=1:a=0[v]`;
      ff([...vin, ...ain, "-filter_complex", `${vf};${mix}`, "-map", "[v]", "-map", "[a]", ...V, ...A, "-t", end.toFixed(3), seg]);
    }
    segs.push(seg);
  }
  const list = path.join(TMP, "list.txt");
  fs.writeFileSync(list, segs.map((s) => `file '${s.replace(/\\/g, "/")}'`).join("\n"));
  const final = path.join(OUT, "DuaTex Hub - Tong duyet ban ket.mp4");
  ff(["-f", "concat", "-safe", "0", "-i", list, "-c:v", "copy", "-af", "loudnorm=I=-16:TP=-1.5", ...A, "-movflags", "+faststart", final]);
  const total = ffprobeDur(final);
  console.log(report.join("\n"));
  console.log(`\nTổng ${Math.floor(total / 60)}:${String(Math.round(total % 60)).padStart(2, "0")} (giới hạn bán kết 10:00) → ${path.relative(root, final)}`);
}

const scenes = parseScript();
const step = process.argv[2];
if (step === "lines") writeLines(scenes);
else if (step === "demo") await recordDemo();
else if (step === "video") { await frames(scenes); buildVideo(scenes); }
else console.log("Dùng: node video/rehearsal/make.mjs lines | demo | video");
