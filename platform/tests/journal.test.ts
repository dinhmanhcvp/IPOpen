import { describe, expect, it } from "vitest";
import { createDb, type DB } from "@/lib/db/client";
import { generate } from "@/lib/db/seed";
import { Journal, type Entry, type JournalStore } from "@/lib/db/journal";
import { createStationLot } from "@/lib/db/station";
import { publicLotProfile } from "@/lib/db/queries";

/** Redis giả trong bộ nhớ: một danh sách + một số thế hệ. */
function memStore() {
  let epoch = 0; let list: string[] = [];
  const s: JournalStore & { list: () => Entry[] } = {
    async pull(from) { return { epoch: String(epoch), entries: list.slice(from).map((x) => JSON.parse(x)) }; },
    async push(es) { list.push(...es.map((x) => JSON.stringify(x))); return list.length; },
    async reset() { epoch++; list = []; return String(epoch); },
    list: () => list.map((x) => JSON.parse(x)),
  };
  return s;
}
/** Một "máy chủ": CSDL riêng + trạng thái nhật ký riêng, như một hàm Vercel. */
function server(store: JournalStore) {
  let db: DB = createDb(); generate(db);
  const j: Journal = new Journal(store, () => { db = createDb(); generate(db); return db; }, () => db);
  const open = async () => { await j.sync(); return j.wrap(db, () => {}); };
  return { j, open, raw: () => db };
}
const lotInput = (db: DB, code: string) => {
  const f = db.prepare("SELECT f.id, p.id plotId FROM farmer f JOIN plot p ON p.farmer_id=f.id WHERE f.coop_id=1 LIMIT 1").get() as { id: number; plotId: number };
  return {
    code, station: "A" as const, ts: "2026-12-17T08:00:00+07:00", rawKg: 300, signer: "Trưởng trạm A",
    leaves: [{ farmerId: f.id, plotId: f.plotId, leafKg: 21_000, ts: "2026-12-17T06:00:00+07:00" }],
    grade: { suggested: "A" as const, final: "A" as const, brightness: 210, yellowness: 20, darkShare: 0.01 },
  };
};
const count = (db: DB, sql: string) => (db.prepare(sql).get() as { n: number }).n;

describe("nhật ký ghi dùng chung giữa các hàm serverless", () => {
  it("lô tạo ở máy A hiện ở máy B, kể cả phiếu lá và nhật ký kiểm toán", async () => {
    const store = memStore(); const A = server(store); const B = server(store);
    const r = createStationLot(await A.open(), lotInput(A.raw(), "XT-A-J0001"));
    expect(r.ok).toBe(true);
    await A.j.flush();
    expect(store.list().length).toBeGreaterThan(3);
    const dbB = await B.open();
    expect(count(dbB, "SELECT COUNT(*) n FROM raw_lot WHERE code='XT-A-J0001'")).toBe(1);
    expect(count(dbB, "SELECT COUNT(*) n FROM audit_log WHERE entity_code='XT-A-J0001'")).toBe(2);
    // hai máy ra cùng một CSDL
    const dump = (db: DB) => JSON.stringify(db.prepare("SELECT * FROM leaf_receipt ORDER BY id").all());
    expect(dump(B.raw())).toBe(dump(A.raw()));
  });

  it("ghi xen giữa hai máy → máy lệch thứ tự tự nạp lại theo thứ tự chung", async () => {
    const store = memStore(); const A = server(store); const B = server(store);
    const dbA = await A.open(); const dbB = await B.open();
    createStationLot(dbB, lotInput(B.raw(), "XT-A-J0002"));
    createStationLot(dbA, lotInput(A.raw(), "XT-A-J0003"));
    await B.j.flush(); await A.j.flush();
    expect(A.j.dirty).toBe(true);
    await A.open(); await B.open();
    const ids = (db: DB) => JSON.stringify(db.prepare("SELECT id, code FROM raw_lot WHERE code LIKE 'XT-A-J%' ORDER BY id").all());
    expect(ids(A.raw())).toBe(ids(B.raw()));
    expect(ids(A.raw())).toContain("XT-A-J0002");
    expect(ids(A.raw())).toContain("XT-A-J0003");
  });

  it("giao dịch bị huỷ không vào nhật ký; đặt lại demo xoá ở mọi máy", async () => {
    const store = memStore(); const A = server(store); const B = server(store);
    const dbA = await A.open();
    dbA.exec("BEGIN");
    dbA.prepare("UPDATE farmer SET consent=0 WHERE id=1").run();
    dbA.exec("ROLLBACK");
    expect(A.j.pending.length).toBe(0);
    createStationLot(dbA, lotInput(A.raw(), "XT-A-J0004"));
    await A.j.flush();
    expect(count(await B.open(), "SELECT COUNT(*) n FROM raw_lot WHERE code='XT-A-J0004'")).toBe(1);
    await A.j.reset();
    expect(count(await B.open(), "SELECT COUNT(*) n FROM raw_lot WHERE code='XT-A-J0004'")).toBe(0);
  });
});
