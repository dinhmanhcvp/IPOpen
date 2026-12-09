/** Sinh ảnh mẫu xơ thô (SVG) trên nền chuẩn #12352B cho cảnh 1. Ảnh minh họa – không phải ảnh chụp thật. */
import fs from "node:fs";
import path from "node:path";
import { mulberry32 } from "../lib/calc/prng";

const W = 640, H = 480;
const variants = {
  A: { fiber: ["#ECE8DA", "#E4DFCF", "#F2EFE4"], specks: 0, speckColor: "#2A2418" },
  B: { fiber: ["#D2BE94", "#C9B489", "#DCC9A2"], specks: 0.035, speckColor: "#2B2116" },
  C: { fiber: ["#AE9670", "#A58C66", "#B8A17C"], specks: 0.1, speckColor: "#241B12" },
} as const;

const out = path.join(process.cwd(), "public", "samples");
fs.mkdirSync(out, { recursive: true });
for (const [g, v] of Object.entries(variants)) {
  const rnd = mulberry32(g.charCodeAt(0) * 97);
  const parts: string[] = [];
  // búi xơ: các dải ngang dày, phủ khoảng 60% khung
  for (let i = 0; i < 260; i++) {
    const y = 90 + rnd() * 300, x = 70 + rnd() * 60, len = 380 + rnd() * 120, h = 4 + Math.floor(rnd() * 5);
    parts.push(`<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${len.toFixed(0)}" height="${h}" fill="${v.fiber[i % v.fiber.length]}"/>`);
  }
  // tạp/điểm tối: ô vuông nhỏ trong vùng xơ
  const area = 460 * 300 * 0.85;
  const nSpecks = Math.round((area * v.specks) / 36);
  for (let i = 0; i < nSpecks; i++) {
    const x = 90 + rnd() * 440, y = 100 + rnd() * 280;
    parts.push(`<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="6" height="6" fill="${v.speckColor}"/>`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">
<rect width="${W}" height="${H}" fill="#12352B"/>
${parts.join("\n")}
</svg>`;
  fs.writeFileSync(path.join(out, `xo-tho-${g}.svg`), svg);
}
console.log("ok", out);
