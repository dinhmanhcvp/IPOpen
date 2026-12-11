// Chép hồ sơ dự thi (thuyết minh, slide, bảng tính, video) từ repo vào public/ho-so/ trước khi build,
// để bản deploy (Vercel, Root Directory = platform) phục vụ được cả nền tảng lẫn hồ sơ ở một địa chỉ.
// Danh sách tệp dùng chung với trang /ho-so: lib/deliverables.json.
import fs from "node:fs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, "..", "..");
const out = path.resolve(here, "..", "public", "ho-so");
const list = JSON.parse(fs.readFileSync(path.resolve(here, "..", "lib", "deliverables.json"), "utf8"));

fs.mkdirSync(out, { recursive: true });
let missing = 0;
for (const d of list) {
  const src = path.join(root, d.src);
  const dst = path.join(out, d.file);
  if (!fs.existsSync(src)) { console.warn(`[ho-so] thiếu ${d.src} – bỏ qua`); missing++; continue; }
  const s = fs.statSync(src);
  if (fs.existsSync(dst) && fs.statSync(dst).size === s.size) continue;
  fs.copyFileSync(src, dst);
  console.log(`[ho-so] ${d.src} → public/ho-so/${d.file} (${(s.size / 1e6).toFixed(1)} MB)`);
}
if (missing) console.warn(`[ho-so] ${missing} tệp không có; trang /ho-so sẽ ẩn các tệp này.`);
