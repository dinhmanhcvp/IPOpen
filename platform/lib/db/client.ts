import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";
import { SCHEMA } from "./schema";

export type DB = DatabaseSync;

export function dbPath(): string {
  return process.env.DUATEX_DB || path.join(process.cwd(), "data", "duatex.db");
}

export function createDb(file = ":memory:"): DB {
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  return db;
}

let cached: DB | null = null;
/** Kết nối dùng chung cho máy chủ Next. Nếu chưa có CSDL thì tự tạo và nạp dữ liệu mẫu. */
export function getDb(): DB {
  if (cached) return cached;
  const file = dbPath();
  if (!fs.existsSync(file)) {
    // nạp lười để tránh vòng phụ thuộc
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { resetDatabase } = require("./seed") as typeof import("./seed");
    resetDatabase(file);
  }
  cached = new DatabaseSync(file);
  cached.exec("PRAGMA foreign_keys = ON;");
  return cached;
}
export function closeDb() {
  cached?.close();
  cached = null;
}
