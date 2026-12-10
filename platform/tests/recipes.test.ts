import { beforeAll, describe, expect, it } from "vitest";
import { createDb, type DB } from "@/lib/db/client";
import { generate } from "@/lib/db/seed";
import { currentRecipes, pendingProposals, proposeRecipe, reviewRecipe, reviewSuggestions } from "@/lib/recipes";
import { EXPERT } from "@/lib/db/recipeSeed";

let db: DB;
beforeAll(() => { db = createDb(); generate(db); });
const ENG = "Kỹ sư công nghệ DứaTex";

describe("M2 – công thức máy", () => {
  it("6 công thức v1 đang ban hành, do chuyên gia duyệt", () => {
    const r = currentRecipes(db);
    expect(r).toHaveLength(6);
    expect(r.every((x) => x.version === 1 && x.reviewer === EXPERT)).toBe(true);
  });
  it("luật v0 lấy bằng chứng từ dữ liệu thật", () => {
    const s = reviewSuggestions(db);
    const r1 = s.find((x) => x.id === "R1-CT-XE-AB")!;
    expect(r1.evidence.map((e) => e.ref)).toContain("KB-A-06-02");
    expect(r1.startPoint).toBeNull(); // lệch đơn lẻ → kiểm tra máy trước, không đổi công thức
    expect(s.find((x) => x.id === "R2-CT-XE-AB")!.startPoint).toEqual({ key: "grid_mm", delta: -1 });
    expect(s.find((x) => x.id === "R3-CT-CG-AB")!.why).toContain("xơ ngắn");
    expect(s.find((x) => x.id === "R3-QC")!.code).toBe(""); // lỗi độ ẩm không phải công thức
  });
  it("chặn đề xuất sai: ngoài biên, không đổi gì, thiếu lý do, sai vai trò", () => {
    expect(proposeRecipe(db, { code: "CT-XE-AB", values: { grid_mm: 2 }, rationale: "Thu hẹp khe lưới thử nghiệm", author: ENG })).toMatchObject({ ok: false, status: 422 });
    expect(proposeRecipe(db, { code: "CT-XE-AB", values: {}, rationale: "Không đổi thông số nào cả", author: ENG })).toMatchObject({ ok: false, status: 422 });
    expect(proposeRecipe(db, { code: "CT-XE-AB", values: { grid_mm: 7 }, rationale: "ngắn", author: ENG })).toMatchObject({ ok: false, status: 422 });
    expect(proposeRecipe(db, { code: "CT-XE-AB", values: { grid_mm: 7 }, rationale: "Thu hẹp khe lưới thử nghiệm", author: "người lạ" })).toMatchObject({ ok: false, status: 403 });
  });
  it("đề xuất → chuyên gia duyệt → v2 ban hành; v1 còn trong bảng (chỉ thêm)", () => {
    const p = proposeRecipe(db, { code: "CT-XE-AB", values: { grid_mm: 7 }, rationale: "QC tạp vượt 2% ở 4 kiện; thử khe 7 mm", evidence: [{ ref: "KB-A-04-02", text: "QC tạp 2,01%" }], author: ENG });
    expect(p).toMatchObject({ ok: true, version: 2 });
    expect(proposeRecipe(db, { code: "CT-XE-AB", values: { grid_mm: 6 }, rationale: "Đề xuất thứ hai trùng công thức", author: ENG })).toMatchObject({ ok: false, status: 409 });
    expect(reviewSuggestions(db).find((x) => x.id === "R2-CT-XE-AB")!.pending).toBe(true);
    const id = (p as { id: number }).id;
    expect(reviewRecipe(db, { id, decision: "approve", reviewer: ENG })).toMatchObject({ ok: false, status: 403 });
    expect(reviewRecipe(db, { id, decision: "approve", reviewer: EXPERT, note: "Chạy 1 ca đối chứng" })).toMatchObject({ ok: true, status: "approved" });
    const cur = currentRecipes(db).find((x) => x.code === "CT-XE-AB")!;
    expect(cur.version).toBe(2);
    expect(reviewSuggestions(db).find((x) => x.id === "R2-CT-XE-AB")!.resolvedBy).toBe("v2");
    expect(cur.params.find((x) => x.key === "grid_mm")!.value).toBe(7);
    expect((db.prepare("SELECT COUNT(*) n FROM recipe WHERE code='CT-XE-AB'").get() as { n: number }).n).toBe(4);
    expect(() => db.prepare("UPDATE recipe SET params='[]' WHERE code='CT-XE-AB'").run()).toThrow(/append-only/);
    expect((db.prepare("SELECT COUNT(*) n FROM audit_log WHERE entity='recipe'").get() as { n: number }).n).toBeGreaterThanOrEqual(2);
  });
  it("từ chối phải ghi lý do", () => {
    const p = proposeRecipe(db, { code: "CT-CG-AB", values: { card_mpm: 80 }, rationale: "Chạy thử hỏng vì xơ ngắn ở KTN-06", author: ENG }) as { id: number };
    expect(reviewRecipe(db, { id: p.id, decision: "reject", reviewer: EXPERT })).toMatchObject({ ok: false, status: 422 });
    expect(reviewRecipe(db, { id: p.id, decision: "reject", reviewer: EXPERT, note: "Kiểm tra kim chải trước" })).toMatchObject({ ok: true, status: "rejected" });
    expect(pendingProposals(db)).toHaveLength(0);
    expect(currentRecipes(db).find((x) => x.code === "CT-CG-AB")!.version).toBe(1);
  });
});
