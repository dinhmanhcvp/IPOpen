// Dựng phim DứaTex OS từng khung hình: 1920×1080, 30 fps → video/film/dist/film.mp4 (chưa có nhạc; ghép nhạc ở music.py + bước cuối).
// Cần: node video/film/capture.mjs (ảnh màn hình), esbuild stage.js (xem README), ffmpeg.
// Xem thử vài khung: node video/film/render.mjs --at 3,20,30  → dist/preview/*.png
import { createRequire } from "node:module";
import { spawn, execFileSync } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const DIST = path.join(here, "dist");
const at = (process.argv.find((a, i) => process.argv[i - 1] === "--at") ?? "").split(",").filter(Boolean).map(Number);

// Khung hình video đốt lá (tư liệu VietFiber, 25 fps) → 30 fps
const FIRE = path.join(DIST, "fire");
if (!fs.existsSync(FIRE)) {
  fs.mkdirSync(FIRE, { recursive: true });
  execFileSync("ffmpeg", ["-loglevel", "error", "-i", path.join(here, "assets/dot-la.mp4"), "-vf", "fps=30", "-q:v", "2", path.join(FIRE, "%04d.jpg")]);
}
const fireFrames = fs.readdirSync(FIRE).length;

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".woff": "font/woff", ".glb": "model/gltf-binary" };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(p)] ?? "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const URL_ = `http://localhost:${server.address().port}/video/film/index.html`;

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on("console", (m) => m.type() === "error" && console.log("console:", m.text()));
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  await page.addInitScript((n) => { window.FIRE_FRAMES = n; }, fireFrames);
  await page.goto(URL_);
  const info = await page.evaluate(() => window.ready);
  if (!info.fonts) throw new Error("Phông chữ chưa nạp đủ (Fraunces / Be Vietnam Pro)");
  fs.writeFileSync(path.join(DIST, "sfx.json"), JSON.stringify(await page.evaluate(() => window.SFX), null, 0));

  if (at.length) {
    fs.mkdirSync(path.join(DIST, "preview"), { recursive: true });
    for (const t of at) {
      await page.evaluate((t) => window.seek(t), t);
      await page.screenshot({ path: path.join(DIST, "preview", `t${String(t).padStart(5, "0")}.png`) });
      console.log("  t =", t);
    }
  } else {
    const n = Math.round(info.duration * info.fps);
    const out = path.join(DIST, "film-video.mp4");
    const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(info.fps), "-c:v", "mjpeg", "-i", "-",
      "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", String(info.fps), out], { stdio: ["pipe", "inherit", "inherit"] });
    const t0 = Date.now();
    for (let f = 0; f < n; f++) {
      await page.evaluate((t) => window.seek(t), f / info.fps);
      const buf = await page.screenshot({ type: "jpeg", quality: 93 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if (f % 150 === 0) console.log(`  ${f}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on("close", r));
    console.log("→", out);
  }
} finally {
  await browser.close();
  server.close();
}
