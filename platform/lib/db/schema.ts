/**
 * Lược đồ DứaTex OS. Thực thể trung tâm: LÔ, phả hệ leaf_receipt → raw_lot → bale → sliver_can → sales_order (bảng lot_link).
 * Bản ghi sản lượng và hồ sơ lô là append-only: trigger chặn UPDATE/DELETE; sửa = thêm bản ghi mới (cột supersedes).
 */
export const APPEND_ONLY_TABLES = [
  "leaf_receipt", "raw_lot", "grade_result", "bale", "process_step", "sliver_can", "qc_result",
  "sales_order", "lot_link", "machine_reading", "alert", "alert_ack", "audit_log", "payment",
  "prospect_event", "sales_offer", "ai_interaction", "recipe", "trial",
] as const;

export const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE cooperative (id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL, region TEXT NOT NULL, province TEXT NOT NULL);
-- Dữ liệu cá nhân: CHỈ là dữ liệu giả trong demo; không bao giờ xuất ra trang công khai.
CREATE TABLE farmer (id INTEGER PRIMARY KEY, coop_id INTEGER NOT NULL REFERENCES cooperative(id), name TEXT NOT NULL, phone TEXT NOT NULL, bank_bin TEXT NOT NULL, account TEXT NOT NULL, consent INTEGER NOT NULL DEFAULT 1);
CREATE TABLE plot (id INTEGER PRIMARY KEY, farmer_id INTEGER NOT NULL REFERENCES farmer(id), code TEXT UNIQUE NOT NULL, area_ha REAL NOT NULL);
CREATE TABLE station (id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL, coop_id INTEGER NOT NULL REFERENCES cooperative(id), km_to_plant REAL NOT NULL);
CREATE TABLE plant (id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL, is_own INTEGER NOT NULL DEFAULT 0, note TEXT);
CREATE TABLE machine (id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL, plant_id INTEGER NOT NULL REFERENCES plant(id), stage TEXT NOT NULL, rated_current_a REAL NOT NULL);
CREATE TABLE customer (id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL, segment TEXT NOT NULL);

CREATE TABLE leaf_receipt (
  id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, station_id INTEGER NOT NULL REFERENCES station(id),
  farmer_id INTEGER NOT NULL REFERENCES farmer(id), plot_id INTEGER NOT NULL REFERENCES plot(id),
  ts TEXT NOT NULL, leaf_kg REAL NOT NULL CHECK (leaf_kg > 0), price_per_kg REAL NOT NULL CHECK (price_per_kg >= 0),
  amount INTEGER NOT NULL, signer TEXT NOT NULL);
CREATE TABLE payment (id INTEGER PRIMARY KEY, leaf_receipt_id INTEGER NOT NULL REFERENCES leaf_receipt(id), ts TEXT NOT NULL, amount INTEGER NOT NULL, method TEXT NOT NULL, ref TEXT NOT NULL);

CREATE TABLE raw_lot (
  id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, source TEXT NOT NULL CHECK (source IN ('self','buy')),
  station_id INTEGER REFERENCES station(id), supplier TEXT, ts TEXT NOT NULL, week INTEGER NOT NULL,
  kg REAL NOT NULL CHECK (kg > 0), cost_total INTEGER NOT NULL CHECK (cost_total > 0), station_kwh REAL NOT NULL DEFAULT 0,
  signer TEXT NOT NULL, supersedes INTEGER REFERENCES raw_lot(id),
  CHECK ((source = 'self' AND station_id IS NOT NULL) OR (source = 'buy' AND supplier IS NOT NULL)));
-- AI gợi ý, người duyệt: suggested_grade từ luật, grade là quyết định cuối, decision ghi lại.
CREATE TABLE grade_result (
  id INTEGER PRIMARY KEY, raw_lot_id INTEGER NOT NULL REFERENCES raw_lot(id), ts TEXT NOT NULL,
  suggested_grade TEXT NOT NULL CHECK (suggested_grade IN ('A','B','C')), grade TEXT NOT NULL CHECK (grade IN ('A','B','C')),
  brightness REAL, yellowness REAL, dark_share REAL, rules_version TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('accept','override')), approved_by TEXT NOT NULL, note TEXT);

CREATE TABLE bale (id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, plant_id INTEGER NOT NULL REFERENCES plant(id), ts TEXT NOT NULL, week INTEGER NOT NULL, in_kg REAL NOT NULL CHECK (in_kg > 0), signer TEXT NOT NULL);
CREATE TABLE process_step (
  id INTEGER PRIMARY KEY, bale_id INTEGER NOT NULL REFERENCES bale(id), seq INTEGER NOT NULL, stage TEXT NOT NULL,
  machine_id INTEGER REFERENCES machine(id), ts TEXT NOT NULL,
  in_kg REAL NOT NULL CHECK (in_kg > 0), out_kg REAL NOT NULL CHECK (out_kg > 0), waste_kg REAL NOT NULL CHECK (waste_kg >= 0),
  kwh REAL NOT NULL CHECK (kwh >= 0), signer TEXT NOT NULL, supersedes INTEGER REFERENCES process_step(id),
  CHECK (out_kg <= in_kg));
CREATE TABLE sliver_can (id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, bale_id INTEGER NOT NULL REFERENCES bale(id), ts TEXT NOT NULL, kg REAL NOT NULL CHECK (kg > 0));
CREATE TABLE qc_result (id INTEGER PRIMARY KEY, bale_id INTEGER NOT NULL REFERENCES bale(id), ts TEXT NOT NULL, moisture_pct REAL NOT NULL, trash_pct REAL NOT NULL, pass INTEGER NOT NULL, signer TEXT NOT NULL);
CREATE TABLE sales_order (id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, customer_id INTEGER NOT NULL REFERENCES customer(id), ts TEXT NOT NULL, kg REAL NOT NULL, price_per_kg INTEGER NOT NULL);

-- Phả hệ tổng quát: cha → con, kèm khối lượng chuyển.
CREATE TABLE lot_link (parent_type TEXT NOT NULL, parent_code TEXT NOT NULL, child_type TEXT NOT NULL, child_code TEXT NOT NULL, kg REAL NOT NULL,
  PRIMARY KEY (parent_code, child_code));
CREATE INDEX lot_link_child ON lot_link(child_code);

CREATE TABLE machine_reading (machine_id INTEGER NOT NULL REFERENCES machine(id), ts TEXT NOT NULL, hour INTEGER NOT NULL, current_a REAL NOT NULL, PRIMARY KEY (machine_id, hour));

CREATE TABLE alert (id INTEGER PRIMARY KEY, ts TEXT NOT NULL, kind TEXT NOT NULL, level TEXT NOT NULL CHECK (level IN ('warn','alert')), ref_type TEXT NOT NULL, ref_code TEXT NOT NULL, message TEXT NOT NULL, rule TEXT NOT NULL);
CREATE TABLE alert_ack (id INTEGER PRIMARY KEY, alert_id INTEGER NOT NULL REFERENCES alert(id), ts TEXT NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, note TEXT);

CREATE TABLE plant_kpi_weekly (plant_id INTEGER NOT NULL REFERENCES plant(id), week INTEGER NOT NULL, output_t REAL NOT NULL, loss REAL NOT NULL, downtime REAL NOT NULL, qc_pass REAL NOT NULL, PRIMARY KEY (plant_id, week));

CREATE TABLE audit_log (id INTEGER PRIMARY KEY, ts TEXT NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, entity TEXT NOT NULL, entity_code TEXT NOT NULL, payload TEXT);

-- Phễu bán hàng (mô phỏng giai đoạn kiểm chứng H1, H2). Khách tiềm năng là GIẢ ĐỊNH, không phải khách thật.
CREATE TABLE prospect (id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, name TEXT NOT NULL, segment TEXT NOT NULL, region TEXT NOT NULL,
  est_t_per_year REAL NOT NULL CHECK (est_t_per_year > 0), decision_maker TEXT NOT NULL);
-- Mỗi bước trong hành trình mua là một sự kiện; giai đoạn hiện tại = sự kiện mới nhất.
CREATE TABLE prospect_event (id INTEGER PRIMARY KEY, prospect_id INTEGER NOT NULL REFERENCES prospect(id), ts TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('sample_sent','feedback_positive','feedback_negative','trial_pass','trial_fail','small_order','offer_sent','contract_signed','lost','note')),
  kg REAL, price_per_kg INTEGER, t_per_year REAL, note TEXT, actor TEXT NOT NULL);
-- Chào hàng: AI soạn nháp, người duyệt. Sửa = thêm bản mới (supersedes).
CREATE TABLE sales_offer (id INTEGER PRIMARY KEY, code TEXT NOT NULL, prospect_id INTEGER NOT NULL REFERENCES prospect(id), ts TEXT NOT NULL,
  price_per_kg INTEGER NOT NULL, t_per_year REAL NOT NULL, lang TEXT NOT NULL CHECK (lang IN ('vi','en')), cans TEXT NOT NULL,
  subject TEXT NOT NULL, body TEXT NOT NULL, datasheet TEXT NOT NULL, flags TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft','approved')), ai_mode TEXT NOT NULL, approved_by TEXT, override_reason TEXT,
  supersedes INTEGER REFERENCES sales_offer(id));
-- Nhật ký AI: mọi câu hỏi, công cụ đã gọi và câu trả lời (AI gợi ý – người duyệt).
CREATE TABLE ai_interaction (id INTEGER PRIMARY KEY, ts TEXT NOT NULL, feature TEXT NOT NULL, mode TEXT NOT NULL, actor TEXT NOT NULL,
  input TEXT NOT NULL, tools TEXT NOT NULL, output TEXT NOT NULL, ms INTEGER NOT NULL);

-- M2 Công thức máy: mỗi phiên bản là một dòng; duyệt/từ chối = dòng mới cùng code+version trỏ supersedes về đề xuất.
-- Thông số trong demo là giá trị MINH HỌA, không phải thông số của VietFiber.
CREATE TABLE recipe (id INTEGER PRIMARY KEY, code TEXT NOT NULL, version INTEGER NOT NULL CHECK (version >= 1), stage TEXT NOT NULL,
  grade_group TEXT NOT NULL, fibre TEXT NOT NULL DEFAULT 'xơ lá dứa', params TEXT NOT NULL, rationale TEXT NOT NULL, evidence TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('proposed','approved','rejected')), author TEXT NOT NULL, reviewer TEXT, review_note TEXT, ts TEXT NOT NULL,
  supersedes INTEGER REFERENCES recipe(id), UNIQUE (code, version, status));

-- T1 Phòng chạy thử số: mỗi lần khách kéo sợi thử là một dòng, lô mẫu truy tới kiện (bales = JSON mã kiện). Mô phỏng.
CREATE TABLE trial (id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, prospect_id INTEGER NOT NULL REFERENCES prospect(id), ts TEXT NOT NULL,
  blend_pct REAL NOT NULL CHECK (blend_pct > 0 AND blend_pct <= 100), ne REAL NOT NULL CHECK (ne > 0), partner_fibre TEXT NOT NULL, kg REAL NOT NULL CHECK (kg > 0),
  bales TEXT NOT NULL, recipe TEXT NOT NULL, result TEXT NOT NULL CHECK (result IN ('pass','fail')), reason TEXT, actor TEXT NOT NULL,
  supersedes INTEGER REFERENCES trial(id));

CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
` + APPEND_ONLY_TABLES.map((t) => `
CREATE TRIGGER ${t}_no_update BEFORE UPDATE ON ${t} BEGIN SELECT RAISE(ABORT, 'append-only: ${t}'); END;
CREATE TRIGGER ${t}_no_delete BEFORE DELETE ON ${t} BEGIN SELECT RAISE(ABORT, 'append-only: ${t}'); END;`).join("");
