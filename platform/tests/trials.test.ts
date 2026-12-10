import { beforeAll, describe, expect, it } from "vitest";
import { createDb, type DB } from "@/lib/db/client";
import { generate } from "@/lib/db/seed";
import { h2Status, recordTrial, suggestTrial, trialCandidates, trialReport, trials } from "@/lib/trials";

let db: DB;
beforeAll(() => { db = createDb(); generate(db); });
const base = { blend: 20, ne: 30, partner: "bông", kg: 300, result: "pass" as const, actor: "kỹ thuật bán hàng (test)" };

describe("T1 – phòng chạy thử", () => {
  it("8 hồ sơ chạy thử khớp phễu bán hàng, mỗi lần một kiện đạt QC, không dùng lại kiện", () => {
    const t = trials(db);
    expect(t).toHaveLength(8);
    expect(t.every((x) => x.bales[0]?.qcPass)).toBe(true);
    expect(new Set(t.map((x) => x.bales[0].code)).size).toBe(8);
    const events = db.prepare("SELECT COUNT(*) n FROM prospect_event WHERE kind IN ('trial_pass','trial_fail')").get() as { n: number };
    expect(events.n).toBe(8);
  });
  it("H2 đo được: 6/8 đạt", () => {
    expect(h2Status(db)).toMatchObject({ done: 8, pass: 6, fail: 2, met: true });
  });
  it("báo cáo KTN-07: ẩm tăng sau QC; KTN-06: xơ ngắn → xem công thức chải", () => {
    const r7 = trialReport(db, "TR-KTN-07")!;
    expect(r7.moistureGap!.customer).toBe(13);
    expect(r7.moistureGap!.factory).toBeLessThanOrEqual(11);
    expect(r7.next.map((n) => n.owner)).toContain("QC");
    expect(trialReport(db, "TR-KTN-06")!.next[0].link).toBe("/cong-thuc");
    expect(trialReport(db, "TR-KHONG-CO")).toBeNull();
  });
  it("gợi ý cấu hình từ lần đạt cùng phân khúc + kiện tồn đạt QC + kiểm tra từ lần hỏng", () => {
    const c = trialCandidates(db);
    expect(c.map((x) => x.code)).toEqual(["KTN-09", "KTN-10", "KTN-15"]);
    const s = suggestTrial(db, c[0].segment);
    expect(s.config?.refs.length).toBeGreaterThan(0);
    expect(s.bales.length).toBeGreaterThan(0);
    expect(s.bales.every((b) => b.moisture <= 11)).toBe(true);
    expect(s.checks.map((x) => x.from).flat()).toEqual(expect.arrayContaining(["TR-KTN-06", "TR-KTN-07"]));
  });
  it("chặn ghi sai: khách chưa đủ điều kiện, ngoài biên, kiện không đạt QC, hỏng không lý do", () => {
    const bale = suggestTrial(db, "Dệt kim đồ lót").bales[0].code;
    const failed = (db.prepare("SELECT b.code FROM bale b JOIN qc_result q ON q.bale_id=b.id WHERE q.pass=0 LIMIT 1").get() as { code: string }).code;
    expect(recordTrial(db, { ...base, prospect: "KTN-01", bale })).toMatchObject({ ok: false, status: 409 });
    expect(recordTrial(db, { ...base, prospect: "KTN-09", bale, blend: 80 })).toMatchObject({ ok: false, status: 422 });
    expect(recordTrial(db, { ...base, prospect: "KTN-09", bale: failed })).toMatchObject({ ok: false, status: 422 });
    expect(recordTrial(db, { ...base, prospect: "KTN-09", bale: "KB-KHONG-CO" })).toMatchObject({ ok: false, status: 404 });
    expect(recordTrial(db, { ...base, prospect: "KTN-09", bale, result: "fail", reason: "" })).toMatchObject({ ok: false, status: 422 });
  });
  it("ghi đạt → phễu, H2, nhật ký cập nhật; bản ghi không sửa được", () => {
    const bale = suggestTrial(db, "Dệt kim đồ lót").bales[0].code;
    expect(recordTrial(db, { ...base, prospect: "KTN-09", bale })).toMatchObject({ ok: true, code: "TR-KTN-09" });
    expect(h2Status(db)).toMatchObject({ done: 9, pass: 7 });
    expect(trialCandidates(db).map((x) => x.code)).not.toContain("KTN-09");
    expect(db.prepare("SELECT COUNT(*) n FROM audit_log WHERE action='trial_record'").get()).toMatchObject({ n: 1 });
    expect(() => db.exec("UPDATE trial SET result='fail' WHERE code='TR-KTN-09'")).toThrow();
  });
});
