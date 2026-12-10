// Chụp màn hình thật của DứaTex OS (2×) làm chất liệu cho phim demo. Cần: cd platform && npm run build.
// Chạy: node video/film/capture.mjs → video/film/shots/*.png (+ shots.json: kích thước)
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const OUT = path.join(here, "shots");
fs.mkdirSync(OUT, { recursive: true });
const PORT = 3214, BASE = `http://localhost:${PORT}`;

const DESK = [
  { id: "nha-may", url: "/nha-may" },
  { id: "lo-bat-thuong", url: "/nha-may/lo/KB-A-06-02", rects: ["anomaly-box"] },
  { id: "may", url: "/nha-may/may" },
  { id: "dieu-hanh", url: "/dieu-hanh" },
  { id: "ban-hang", url: "/ban-hang", act: async (p) => { await p.getByTestId("ai-mode").first().waitFor(); } },
  { id: "chao-gia", url: "/ban-hang", act: async (p) => {
      await p.getByTestId("prio-KTN-03").click();
      await p.getByTestId("price-slider").fill("334000");
      await p.getByTestId("draft-btn").click();
      await p.getByTestId("draft").waitFor();
      await p.getByTestId("draft").scrollIntoViewIfNeeded();
    }, rects: ["draft", "approve-btn"] },
  { id: "tro-ly-q", url: "/tro-ly", act: async (p) => { await p.getByTestId("chat-input").fill("Trạm nào làm giá xơ thô tăng?"); } },
  { id: "chao-gia-ok", url: "/ban-hang", act: async (p) => {
      await p.getByTestId("prio-KTN-03").click();
      await p.getByTestId("price-slider").fill("334000");
      await p.getByTestId("draft-btn").click();
      await p.getByTestId("draft").waitFor();
      await p.getByTestId("draft").scrollIntoViewIfNeeded();
      await p.getByTestId("approve-btn").click();
      await p.getByTestId("studio-done").waitFor();
      await p.getByTestId("studio-done").evaluate((e) => e.scrollIntoView({ block: "center" }));
    }, rects: ["studio-done"] },
  { id: "tro-ly", url: "/tro-ly", act: async (p) => {
      await p.getByTestId("chat-input").fill("Trạm nào làm giá xơ thô tăng?");
      await p.getByTestId("chat-send").click();
      await p.getByTestId("answer").first().waitFor({ timeout: 20000 });
    }, rects: ["answer", "chat-send", "chat-input"] },
  { id: "xanh", url: "/xanh" },
  { id: "chay-thu", url: "/chay-thu" },
  { id: "dong-tien", url: "/dong-tien" },
  { id: "cong-thuc", url: "/cong-thuc" },
  { id: "mang-luoi", url: "/mang-luoi" },
];
const PHONE = [
  { id: "tram", url: "/tram" },
  { id: "lot", url: "/lot/TC-A-08-03-01" },
];

// gọi thẳng node + bin của next (npx trên Windows cần shell và không tắt được tiến trình con)
const server = spawn(process.execPath, [path.join(root, "platform/node_modules/next/dist/bin/next"), "start", "-p", String(PORT)], { cwd: path.join(root, "platform"), stdio: "ignore", env: { ...process.env, DUATEX_AI_MODE: "mock" } });
const meta = {};
try {
  for (let k = 0; k < 60; k++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
  await fetch(BASE + "/api/reset", { method: "POST" });
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const run = async (list, ctxOpts) => {
    const ctx = await browser.newContext(ctxOpts);
    for (const s of list) {
      const p = await ctx.newPage();
      await p.goto(BASE + s.url);
      await p.waitForLoadState("networkidle");
      if (s.act) await s.act(p);
      await p.waitForTimeout(1200);
      const rects = {};
      for (const r of s.rects ?? []) { const b = await p.getByTestId(r).first().boundingBox(); rects[r] = b && Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.round(v)])); }
      const f = path.join(OUT, `${s.id}.png`);
      await p.screenshot({ path: f });
      await p.evaluate(() => scrollTo(0, 0));
      await p.screenshot({ path: path.join(OUT, `${s.id}-full.png`), fullPage: true });
      meta[s.id] = { ...(await p.evaluate(() => ({ w: innerWidth, h: innerHeight, full: document.documentElement.scrollHeight }))), rects };
      console.log(" ", s.id, meta[s.id]);
      await p.close();
    }
    await ctx.close();
  };
  await run(DESK, { viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 });
  await run(PHONE, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await browser.close();
  fs.writeFileSync(path.join(OUT, "shots.json"), JSON.stringify(meta, null, 1));
} finally {
  await fetch(BASE + "/api/reset", { method: "POST" }).catch(() => {});
  server.kill("SIGTERM");
}
