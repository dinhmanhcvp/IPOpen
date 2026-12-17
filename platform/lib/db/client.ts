import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";
import { SCHEMA } from "./schema";

export type DB = DatabaseSync;

// Vercel: DUATEX_DB=/tmp/... là riêng từng function; vercel.json để mọi route chung cấu hình nên Vercel gom chung một function (route nào khai maxDuration riêng sẽ bị tách → mất dữ liệu ghi).
export function dbPath(): string {
  return process.env.DUATEX_DB || path.join(process.cwd(), "data", "duatex.db");
}

export function createDb(file = ":memory:"): DB {
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  return db;
}

// globalThis: mỗi route của bản build Next có thể giữ bản sao module riêng; /api/reset phải đóng được kết nối chung (Windows khóa file đang mở)
const g = globalThis as { __duatexDb?: DB | null };
/** Kết nối dùng chung cho máy chủ Next. Nếu chưa có CSDL thì tự tạo và nạp dữ liệu mẫu. */
export function getDb(): DB {
  if (g.__duatexDb) return g.__duatexDb;
  const file = dbPath();
  if (!fs.existsSync(file)) {
    // nạp lười để tránh vòng phụ thuộc
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { resetDatabase } = require("./seed") as typeof import("./seed");
    resetDatabase(file);
  }
  const db = new DatabaseSync(file);
  db.exec("PRAGMA foreign_keys = ON;");
  return (g.__duatexDb = db);
}
export function closeDb() {
  g.__duatexDb?.close();
  g.__duatexDb = null;
}
