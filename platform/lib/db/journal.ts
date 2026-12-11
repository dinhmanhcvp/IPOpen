/**
 * Nhật ký ghi dùng chung cho bản chạy nhiều máy chủ (Vercel).
 *
 * Vấn đề: trên Vercel mỗi trang/API là một hàm serverless riêng, mỗi hàm có SQLite riêng trong /tmp.
 * Cách giải: mọi câu lệnh ghi (INSERT/UPDATE/DELETE) được ghi lại nguyên văn kèm tham số vào một danh sách
 * Redis (Upstash REST). Trước mỗi lần đọc, máy chủ phát lại các câu lệnh nó chưa có. Vì dữ liệu mẫu nạp
 * tất định và mọi thời điểm/giá trị đã nằm trong tham số, phát lại theo cùng thứ tự cho cùng một CSDL.
 * Hợp với nguyên tắc sổ lô chỉ thêm: nhật ký cũng chỉ thêm.
 *
 * Không cấu hình Redis → nhật ký tắt, CSDL chạy cục bộ như trước (máy dev, kiểm thử, trình diễn LAN).
 */
import type { DatabaseSync, StatementSync } from "node:sqlite";

export type Entry = { e: string; sql: string; args?: string };
export interface JournalStore {
  /** Thế hệ hiện tại (đổi khi đặt lại demo) và các bản ghi từ vị trí `from`. */
  pull(from: number): Promise<{ epoch: string; entries: Entry[] }>;
  /** Thêm vào cuối; trả về độ dài danh sách sau khi thêm. */
  push(entries: Entry[]): Promise<number>;
  /** Xoá nhật ký, tăng thế hệ; trả về thế hệ mới. */
  reset(): Promise<string>;
}

const WRITE = /^\s*(INSERT|UPDATE|DELETE|REPLACE)\b/i;
const BEGIN = /^\s*BEGIN\b/i;
const COMMIT = /^\s*(COMMIT|END)\b/i;
const ROLLBACK = /^\s*ROLLBACK\b/i;

// Tham số của node:sqlite có thể là bigint/Uint8Array – mã hoá được qua JSON.
function enc(args: unknown[]): string {
  return JSON.stringify(args, (_k, v) =>
    typeof v === "bigint" ? { __b: v.toString() } : v instanceof Uint8Array ? { __u8: Buffer.from(v).toString("base64") } : v);
}
function dec(s: string): unknown[] {
  return JSON.parse(s, (_k, v) =>
    v && typeof v === "object" && "__b" in v ? BigInt(v.__b) : v && typeof v === "object" && "__u8" in v ? new Uint8Array(Buffer.from(v.__u8, "base64")) : v);
}

export function applyEntry(db: DatabaseSync, x: Entry) {
  if (x.args === undefined) db.exec(x.sql);
  else (db.prepare(x.sql).run as (...a: unknown[]) => unknown)(...dec(x.args));
}

/** Trạng thái đồng bộ của một máy chủ. */
export class Journal {
  epoch: string | null = null;
  applied = 0; // số bản ghi trong danh sách chung đã có trong CSDL cục bộ
  dirty = false; // thứ tự cục bộ lệch với danh sách chung → nạp lại từ đầu ở lần đồng bộ sau
  pending: Entry[] = [];
  private txn: Entry[] | null = null;
  private inflight: Promise<void> | null = null;

  constructor(private store: JournalStore, private reseed: () => DatabaseSync, private raw: () => DatabaseSync) {}

  /** Bọc kết nối: ghi lại câu lệnh ghi thành công. */
  wrap(db: DatabaseSync, onRecord: () => void): DatabaseSync {
    const self = this;
    const record = (x: Entry) => {
      if (self.txn) self.txn.push(x);
      else { self.pending.push(x); onRecord(); }
    };
    const wrapStmt = (st: StatementSync, sql: string) =>
      new Proxy(st, {
        get(t, p) {
          const v = Reflect.get(t, p, t);
          if (typeof v !== "function") return v;
          if (p === "run" || p === "get" || p === "all") {
            return (...a: unknown[]) => {
              const r = (v as (...x: unknown[]) => unknown).apply(t, a);
              record({ e: self.epoch ?? "0", sql, args: enc(a) });
              return r;
            };
          }
          return v.bind(t);
        },
      });
    return new Proxy(db, {
      get(t, p) {
        const v = Reflect.get(t, p, t);
        if (typeof v !== "function") return v;
        if (p === "prepare") {
          return (sql: string) => {
            const st = (v as (s: string) => StatementSync).call(t, sql);
            return WRITE.test(sql) ? wrapStmt(st, sql) : st;
          };
        }
        if (p === "exec") {
          return (sql: string) => {
            const r = (v as (s: string) => void).call(t, sql);
            if (BEGIN.test(sql)) self.txn = [];
            else if (COMMIT.test(sql)) {
              const b = self.txn ?? [];
              self.txn = null;
              if (b.length) { self.pending.push(...b); onRecord(); }
            } else if (ROLLBACK.test(sql)) self.txn = null;
            else if (WRITE.test(sql)) record({ e: self.epoch ?? "0", sql });
            return r;
          };
        }
        return v.bind(t);
      },
    }) as DatabaseSync;
  }

  /** Kéo và phát lại phần còn thiếu. Các yêu cầu đồng thời dùng chung một lần kéo. */
  sync(): Promise<void> {
    if (!this.inflight) this.inflight = this.doSync().finally(() => { this.inflight = null; });
    return this.inflight;
  }
  private async doSync() {
    if (this.pending.length) await this.flush();
    let r = await this.store.pull(this.applied);
    if (r.epoch !== this.epoch || this.dirty) {
      this.reseed();
      const from = this.applied;
      this.epoch = r.epoch; this.applied = 0; this.dirty = false;
      if (from !== 0) r = await this.store.pull(0);
    }
    const db = this.raw();
    for (const x of r.entries) {
      if (x.e === this.epoch) applyEntry(db, x);
      this.applied++;
    }
  }

  /** Đẩy các câu lệnh vừa ghi lên danh sách chung. */
  async flush() {
    if (!this.pending.length) return;
    const batch = this.pending; this.pending = [];
    const len = await this.store.push(batch);
    if (len === this.applied + batch.length) this.applied = len;
    else this.dirty = true; // máy khác vừa ghi xen giữa → lần sau nạp lại theo thứ tự chung
  }

  async reset() {
    this.pending = []; this.txn = null;
    this.epoch = await this.store.reset();
    this.applied = 0; this.dirty = false;
  }
}

/** Upstash Redis qua REST (biến môi trường do tích hợp Vercel Marketplace tự thêm). */
export function upstashFromEnv(env = process.env): JournalStore | null {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const k = env.DUATEX_JOURNAL_KEY || "duatex";
  const KE = `${k}:epoch`, KL = `${k}:journal`;
  const pipe = async (cmds: (string | number)[][]) => {
    const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(cmds), cache: "no-store",
    });
    if (!res.ok) throw new Error(`Redis ${res.status}`);
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    const bad = out.find((o) => o.error);
    if (bad) throw new Error(`Redis: ${bad.error}`);
    return out.map((o) => o.result);
  };
  return {
    async pull(from) {
      const [e, list] = await pipe([["GET", KE], ["LRANGE", KL, from, -1]]);
      return { epoch: String(e ?? "0"), entries: ((list as string[]) ?? []).map((s) => JSON.parse(s) as Entry) };
    },
    async push(entries) {
      const [n] = await pipe([["RPUSH", KL, ...entries.map((x) => JSON.stringify(x))]]);
      return Number(n);
    },
    async reset() {
      const [e] = await pipe([["INCR", KE], ["DEL", KL]]);
      return String(e);
    },
  };
}
