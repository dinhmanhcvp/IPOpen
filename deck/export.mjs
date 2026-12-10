// Xuất slide ra PDF (16 trang 1920×1080) và PNG từng slide để kiểm tra. Chạy: node deck/export.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const deck = JSON.parse(fs.readFileSync(path.join(here, "deck.json"), "utf8"));
const fs_ = path.resolve(here, "../platform/node_modules/@fontsource");
const fonts = [400, 500, 600, 700].map((w) => `<link rel="stylesheet" href="file://${fs_}/be-vietnam-pro/${w}.css">`).join("")
  + [400, 500].map((w) => `<link rel="stylesheet" href="file://${fs_}/ibm-plex-mono/${w}.css">`).join("");
const css = fs.readFileSync(path.join(here, "deck.css"), "utf8");
const slides = deck.order.map((id) => fs.readFileSync(path.join(here, "slides", `${id}.html`), "utf8")).join("\n");
const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><base href="file://${here}/">${fonts}<style>
@page{size:1920px 1080px;margin:0}
html,body{margin:0;padding:0}
${css}
section{width:1920px;height:1080px;box-sizing:border-box;overflow:hidden;position:relative;page-break-after:always;break-after:page}
section>aside{display:none}
${deck.order.map((id, i) => `#${id}{--i:${i + 1}}`).join("")}
.rise{animation:none!important;opacity:1!important;transform:none!important}
</style></head><body>${slides}</body></html>`;
const out = path.join(here, "dist");
fs.mkdirSync(path.join(out, "png"), { recursive: true });
fs.writeFileSync(path.join(out, "deck.html"), html);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto("file://" + path.join(out, "deck.html"));
await page.evaluate(() => document.fonts.ready);
const ok = await page.evaluate(() => document.fonts.check("600 54px 'Be Vietnam Pro'", "ữ") && document.fonts.check("500 16px 'IBM Plex Mono'", "Ữ"));
if (!ok) throw new Error("Thiếu phông Be Vietnam Pro / IBM Plex Mono (cd platform && npm install)");
const ids = deck.order;
const overflow = [];
for (let i = 0; i < ids.length; i++) {
  const el = page.locator(`section#${ids[i]}`);
  await el.screenshot({ path: path.join(out, "png", `${String(i + 1).padStart(2, "0")}-${ids[i]}.png`) });
  // tràn: nội dung (trừ chân trang) chạm vạch chân trang
  const o = await el.evaluate((s) => {
    const fb = s.querySelector(".bot");
    if (!fb) return false;
    const foot = fb.getBoundingClientRect().top;
    return [...s.querySelectorAll(":scope > *:not(aside):not(.bot):not(.photo):not(.deco)")].some((c) => c.getBoundingClientRect().bottom > foot - 8);
  });
  if (o) overflow.push(ids[i]);
}
await page.pdf({ path: path.join(out, "DuaTex Hub - Slide.pdf"), width: "1920px", height: "1080px", printBackground: true });
await browser.close();
console.log(`${ids.length} slide → dist/. Tràn lề dưới: ${overflow.join(", ") || "không"}`);
