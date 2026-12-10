/**
 * T4 CO₂ & nước theo lô + T5 xác minh "không đốt".
 * T4: tính từ kWh đo theo lô (nhà máy + trạm) × hệ số lưới + t·km vận chuyển. Tham số là giả định.
 * T5: đối chiếu điểm cháy vệ tinh (định dạng CSV của NASA FIRMS) với vùng HTX trong mùa thu lá.
 *     Demo KHÔNG có dữ liệu FIRMS thật: chưa có khóa MAP_KEY. Khung vùng HTX là khung minh họa.
 */
import type { DB } from "./db/client";
import { ENV_DEFAULTS, KWH_PER_KG_NORM } from "./calc/constants";
import { lotFootprint, type EnvParams } from "./calc/co2";

export const METHOD_VERSION = "duatex.co2-method/0.1";

type LotRow = { code: string; source: string; station: string | null; km: number; rawKg: number; stationKwh: number; factoryKwh: number; outKg: number };

function lotRows(db: DB): LotRow[] {
  return db.prepare(`SELECT b.code, r.source, s.code station, COALESCE(s.km_to_plant,0) km, ll.kg rawKg,
      r.station_kwh * ll.kg / r.kg stationKwh,
      (SELECT SUM(kwh) FROM process_step p WHERE p.bale_id=b.id AND p.id NOT IN (SELECT supersedes FROM process_step WHERE supersedes IS NOT NULL)) factoryKwh,
      (SELECT out_kg FROM process_step p WHERE p.bale_id=b.id ORDER BY seq DESC, id DESC LIMIT 1) outKg
    FROM bale b JOIN lot_link ll ON ll.child_code=b.code AND ll.parent_type='raw_lot' JOIN raw_lot r ON r.code=ll.parent_code
    LEFT JOIN station s ON s.id=r.station_id ORDER BY b.ts, b.code`).all().map((x) => ({ ...(x as LotRow) }));
}

/** Dấu chân theo lô với một bộ tham số (để kéo thanh hệ số lưới trên trang). */
export function lotFootprints(db: DB, p: EnvParams = ENV_DEFAULTS) {
  return lotRows(db).map((r) => {
    const e = lotFootprint({ outKg: r.outKg, factoryKwh: r.factoryKwh, stationKwh: r.stationKwh, transportKm: r.km, transportKg: r.rawKg }, p);
    const t = r.outKg / 1000;
    return { code: r.code, source: r.source as "self" | "buy", station: r.station, outKg: r.outKg, kwhPerKg: (r.factoryKwh + r.stationKwh) / r.outKg,
      factoryKwhPerKg: r.factoryKwh / r.outKg, stationKwhPerKg: r.stationKwh / r.outKg, tkmPerT: (r.rawKg / 1000) * r.km / t,
      kgCo2PerT: e.kgCo2PerT, perT: { factory: e.breakdown.factory / t, station: e.breakdown.station / t, transport: e.breakdown.transport / t } };
  });
}

const wavg = <T,>(xs: T[], v: (x: T) => number, w: (x: T) => number) => xs.reduce((s, x) => s + v(x) * w(x), 0) / xs.reduce((s, x) => s + w(x), 0);

/** Tổng hợp + đối chiếu với số 246 kg/t của VietFiber–CCS. */
export function footprintSummary(db: DB) {
  const lots = lotFootprints(db);
  const self = lots.filter((l) => l.source === "self");
  const buy = lots.filter((l) => l.source === "buy");
  const agg = (xs: typeof lots) => xs.length ? {
    n: xs.length, t: xs.reduce((s, x) => s + x.outKg, 0) / 1000,
    kgCo2PerT: wavg(xs, (x) => x.kgCo2PerT, (x) => x.outKg),
    min: Math.min(...xs.map((x) => x.kgCo2PerT)), max: Math.max(...xs.map((x) => x.kgCo2PerT)),
    perT: { factory: wavg(xs, (x) => x.perT.factory, (x) => x.outKg), station: wavg(xs, (x) => x.perT.station, (x) => x.outKg), transport: wavg(xs, (x) => x.perT.transport, (x) => x.outKg) },
    factoryKwhPerKg: wavg(xs, (x) => x.factoryKwhPerKg, (x) => x.outKg), stationKwhPerKg: wavg(xs, (x) => x.stationKwhPerKg, (x) => x.outKg),
    tkmPerT: wavg(xs, (x) => x.tkmPerT, (x) => x.outKg),
  } : null;
  const all = agg(lots)!, s = agg(self)!, b = agg(buy);
  const ref = ENV_DEFAULTS.vietfiberKgCo2PerT;
  const kwhPerT = (s.factoryKwhPerKg + s.stationKwhPerKg) * 1000;
  // Điều kiện để lô tự làm chạm 246 kg/t nếu giữ nguyên kWh đo được: hệ số điện cần có
  const efNeeded = (ref - s.perT.transport) / kwhPerT;
  // hoặc giữ hệ số lưới: kWh/kg cần có
  const kwhNeededPerKg = (ref - s.perT.transport) / ENV_DEFAULTS.gridEfKgPerKwh / 1000;
  return {
    all, self: s, buy: b, ref, gridEf: ENV_DEFAULTS.gridEfKgPerKwh, truckEf: ENV_DEFAULTS.truckKgCo2PerTkm,
    factoryNormKwhPerKg: KWH_PER_KG_NORM,
    gap: { ratio: s.kgCo2PerT / ref, efNeeded, kwhNeededPerKg, kwhPerKg: kwhPerT / 1000 },
    waterM3PerT: 0,
  };
}

/** Công bố phương pháp (JSON) – để bên thẩm định độc lập kiểm tra lại. */
export function methodDocument(db: DB) {
  const s = footprintSummary(db);
  return {
    schema: METHOD_VERSION,
    status: "Bản nháp – tham số là giả định, chưa thẩm định độc lập",
    unit: "kg CO₂ trên 1 tấn cúi ghép ra khỏi nhà máy",
    boundary: {
      included: ["Điện trạm tách xơ (đo theo lô xơ thô, phân bổ theo kg vào kiện)", "Điện nhà máy 3 cụm công đoạn (đo theo kiện)", "Vận chuyển xơ thô trạm → nhà máy (t·km)"],
      excluded: ["Trồng dứa và thu lá (lá là phụ phẩm, phân bổ 0 – cần thống nhất với bên thẩm định)", "Xơ thô mua ngoài: phát thải ở cơ sở nhà cung cấp (chưa có số liệu)", "Đóng gói, vận chuyển cúi tới khách", "Phát thải tránh được (không đốt lá, thay bông) – báo cáo riêng, không trừ vào số lô"],
    },
    formula: "kg CO₂/t = (kWh nhà máy + kWh trạm) × EF lưới + Σ(t xơ thô × km) × EF xe tải, chia cho tấn cúi",
    parameters: [
      { key: "gridEfKgPerKwh", value: s.gridEf, source: "giả định – cần thay bằng hệ số lưới điện chính thức năm gần nhất" },
      { key: "truckKgCo2PerTkm", value: s.truckEf, source: "giả định – cần nguồn chính thức" },
      { key: "processWaterM3PerT", value: 0, source: "công nghệ khô theo VietFiber; chưa có đồng hồ nước – cần đo" },
    ],
    result: { lots: s.all.n, kgCo2PerT: Math.round(s.all.kgCo2PerT), selfMadeKgCo2PerT: Math.round(s.self.kgCo2PerT) },
    reference: { vietfiberCcsKgCo2PerT: s.ref, note: "Số VietFiber tính cùng CCS; phương pháp và ranh giới chưa có trong hồ sơ – cần hỏi lại" },
  };
}

// ---------------- T5: không đốt ----------------

/** Khung vùng HTX – MINH HỌA (hình chữ nhật quanh huyện), thay bằng ranh giới thửa do HTX cung cấp. */
export const COOP_AREAS: Record<string, { west: number; south: number; east: number; north: number }> = {
  "HTX-TD": { west: 105.85, south: 20.1, east: 105.98, north: 20.22 },
  "HTX-NT": { west: 105.45, south: 19.5, east: 105.65, north: 19.7 },
};

export type FirePoint = { lat: number; lon: number; date: string; confidence: string; frp: number | null };

/** Đọc CSV định dạng NASA FIRMS (cột latitude, longitude, acq_date, confidence, frp). */
export function parseFirmsCsv(csv: string): { points: FirePoint[]; errors: string[] } {
  const lines = csv.trim().split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return { points: [], errors: ["CSV rỗng"] };
  const head = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const ix = (k: string) => head.indexOf(k);
  const [iLat, iLon, iDate, iConf, iFrp] = [ix("latitude"), ix("longitude"), ix("acq_date"), ix("confidence"), ix("frp")];
  if (iLat < 0 || iLon < 0 || iDate < 0) return { points: [], errors: ["Thiếu cột latitude, longitude hoặc acq_date (định dạng FIRMS)"] };
  const points: FirePoint[] = [], errors: string[] = [];
  lines.slice(1).forEach((l, n) => {
    const c = l.split(",").map((x) => x.trim());
    const lat = Number(c[iLat]), lon = Number(c[iLon]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !/^\d{4}-\d{2}-\d{2}$/.test(c[iDate] ?? "")) { errors.push(`Dòng ${n + 2} không hợp lệ`); return; }
    points.push({ lat, lon, date: c[iDate], confidence: iConf >= 0 ? c[iConf] : "", frp: iFrp >= 0 && c[iFrp] ? Number(c[iFrp]) : null });
  });
  return { points, errors };
}

/** Lá đã thu theo HTX (dữ liệu demo) – mỗi tấn lá thu là một tấn lá không bị đốt tại ruộng. */
export function leafCollected(db: DB) {
  return db.prepare(`SELECT c.code, c.name, c.region, c.province, COUNT(*) receipts, SUM(lr.leaf_kg)/1000.0 leafT,
      COUNT(DISTINCT lr.plot_id) plots, MIN(substr(lr.ts,1,10)) d0, MAX(substr(lr.ts,1,10)) d1
    FROM leaf_receipt lr JOIN station s ON s.id=lr.station_id JOIN cooperative c ON c.id=s.coop_id GROUP BY c.code ORDER BY c.code`).all()
    .map((x) => ({ ...(x as { code: string; name: string; region: string; province: string; receipts: number; leafT: number; plots: number; d0: string; d1: string }) }));
}

/** Đối chiếu điểm cháy với vùng HTX trong mùa thu lá. Kết quả là tín hiệu để kiểm tra, không phải kết luận. */
export function burnCheck(db: DB, points: FirePoint[]) {
  return leafCollected(db).map((c) => {
    const a = COOP_AREAS[c.code];
    const inArea = a ? points.filter((p) => p.lon >= a.west && p.lon <= a.east && p.lat >= a.south && p.lat <= a.north) : [];
    const inSeason = inArea.filter((p) => p.date >= c.d0 && p.date <= c.d1);
    const status = !a ? "no_area" : inSeason.length ? "check" : "clear";
    return {
      coop: c.code, name: c.name, region: `${c.region}, ${c.province}`, season: [c.d0, c.d1] as [string, string], area: a ?? null,
      hits: inSeason, hitsOutOfSeason: inArea.length - inSeason.length, status,
      verdict: status === "clear" ? "Không thấy điểm cháy vệ tinh trong vùng, mùa thu lá – vẫn cần ảnh tại thửa (đám cháy nhỏ có thể lọt)"
        : status === "check" ? `${inSeason.length} điểm cháy trong vùng, mùa thu lá → cử người kiểm tra thửa, đối chiếu ảnh trước/sau; chưa kết luận vi phạm`
        : "Chưa có ranh giới vùng",
    };
  });
}

/** Lấy FIRMS trực tiếp nếu có khóa MAP_KEY (tùy chọn; chưa thử với khóa thật). */
export async function fetchFirms(days = 10): Promise<{ ok: true; csv: string } | { ok: false; error: string; status: number }> {
  const key = process.env.FIRMS_MAP_KEY;
  if (!key) return { ok: false, error: "Chưa có FIRMS_MAP_KEY – dán CSV tải từ trang FIRMS hoặc thêm khóa vào .env.local", status: 422 };
  const box = Object.values(COOP_AREAS);
  const bbox = [Math.min(...box.map((b) => b.west)), Math.min(...box.map((b) => b.south)), Math.max(...box.map((b) => b.east)), Math.max(...box.map((b) => b.north))].join(",");
  try {
    const r = await fetch(`https://firms.modaps.eosdis.nasa.gov/api/area/csv/${encodeURIComponent(key)}/VIIRS_SNPP_NRT/${bbox}/${Math.min(10, Math.max(1, days))}`);
    if (!r.ok) return { ok: false, error: `FIRMS trả lỗi ${r.status}`, status: 502 };
    return { ok: true, csv: await r.text() };
  } catch (e) { return { ok: false, error: `Không gọi được FIRMS: ${(e as Error).message}`, status: 502 }; }
}
