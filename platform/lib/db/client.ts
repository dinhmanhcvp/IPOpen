import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";
import { after } from "next/server";
import { SCHEMA } from "./schema";
import { Journal, upstashFromEnv } from "./journal";

export type DB = DatabaseSync;

/**
 * Vị trí tệp CSDL. Trên Vercel hệ tệp chỉ đọc trừ /tmp, nên CSDL được tạo và nạp mẫu trong /tmp
 * mỗi khi máy chủ khởi động (~0,2 s). Dữ liệu nhập trong buổi demo được giữ và chia sẻ giữa các hàm
 * nhờ nhật ký ghi trên Redis (journal.ts); không có Redis thì mỗi hàm giữ bản riêng và mất khi bị thu hồi.
 */
export function dbPath(): string {
  if (process.env.DUATEX_DB) return process.env.DUATEX_DB;
  if (process.env.VERCEL) return "/tmp/duatex.db";
  return path.join(process.cwd(), "data", "duatex.db");
}

export function createDb(file = ":memory:"): DB {
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  return db;
}

/**
 * Trạng thái kết nối giữ trên globalThis: Next.js có thể nạp module này thành nhiều bản trong cùng tiến trình
 * (route API, trang). Nếu mỗi bản giữ kết nối riêng thì khi một bản nạp lại tệp, kết nối của bản kia trỏ vào
 * tệp đã xoá ("attempt to write a readonly database").
 */
type State = { cached: DB | null; wrapped: DB | null; journal: Journal | null; flushScheduled: boolean };
const G = globalThis as typeof globalThis & { __duatexDb?: State };
const st: State = (G.__duatexDb ??= { cached: null, wrapped: null, journal: null, flushScheduled: false });

/** Kết nối dùng chung cho máy chủ Next. Nếu chưa có CSDL thì tự tạo và nạp dữ liệu mẫu. */
export function getDb(): DB {
  if (st.cached) return st.cached;
  const file = dbPath();
  if (!fs.existsSync(/*turbopackIgnore: true*/ file)) seedFile(file);
  st.cached = new DatabaseSync(file);
  st.cached.exec("PRAGMA foreign_keys = ON;");
  return st.cached;
}
export function closeDb() {
  st.cached?.close();
  st.cached = null;
  st.wrapped = null;
}
function seedFile(file: string) {
  // nạp lười để tránh vòng phụ thuộc
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { resetDatabase } = require("./seed") as typeof import("./seed");
  return resetDatabase(file);
}

// --- Nhiều máy chủ (Vercel): đồng bộ qua nhật ký ghi dùng chung, xem journal.ts ---
if (!st.journal) {
  const store = upstashFromEnv();
  if (store) st.journal = new Journal(store, () => { closeDb(); seedFile(dbPath()); return getDb(); }, () => getDb());
}

export const journalEnabled = () => st.journal !== null;

/**
 * Lấy kết nối để dùng trong trang/API. Có nhật ký chung thì kéo và phát lại các bản ghi còn thiếu trước,
 * và mọi câu lệnh ghi trong yêu cầu này được đẩy lên sau khi trả lời.
 */
export async function openDb(): Promise<DB> {
  const j = st.journal;
  if (!j) return getDb();
  await j.sync();
  if (!st.wrapped) st.wrapped = j.wrap(getDb(), scheduleFlush);
  return st.wrapped;
}
function scheduleFlush() {
  const j = st.journal;
  if (!j || st.flushScheduled) return;
  st.flushScheduled = true;
  const run = () => j.flush().catch((e) => console.error("[journal] flush", e)).finally(() => {
    st.flushScheduled = false;
    if (j.pending.length) scheduleFlush(); // có ghi mới trong lúc đang đẩy
  });
  try { after(run); } catch { queueMicrotask(run); }
}

/** Đặt lại dữ liệu demo về mẫu ban đầu, ở mọi máy chủ. */
export async function resetAll() {
  closeDb();
  const s = seedFile(dbPath());
  if (st.journal) await st.journal.reset();
  return s;
}
