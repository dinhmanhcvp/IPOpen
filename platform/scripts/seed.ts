import path from "node:path";
import { resetDatabase } from "../lib/db/seed";

const file = process.env.DUATEX_DB || path.join(process.cwd(), "data", "duatex.db");
const t = Date.now();
const s = resetDatabase(file);
console.log(`Đã tạo ${file} trong ${Date.now() - t} ms`);
console.log(`Xơ thô ${(s.rawKgTotal / 1000).toFixed(1)} t (tự làm ${(s.selfKg / 1000).toFixed(1)} t), cúi ${(s.outKgTotal / 1000).toFixed(1)} t`);
console.log(`Lô trình diễn: ${s.heroCan} · Lô bất thường: ${s.anomalyBale} · Máy trôi: ${s.driftMachine} (báo ở giờ ${s.driftAlertHour})`);
