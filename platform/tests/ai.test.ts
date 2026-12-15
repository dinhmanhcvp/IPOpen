import { beforeAll, describe, expect, it } from "vitest";
import { createDb, type DB } from "@/lib/db/client";
import { generate } from "@/lib/db/seed";
import { TOOLS, callTool } from "@/lib/ai/tools";
import { checkText, hasBlock, scrubPii, cleanQuestion } from "@/lib/ai/guard";
import { askCopilot } from "@/lib/ai/copilot";
import { draftOffer, approveOffer, recordContract, buildDatasheet } from "@/lib/ai/offer";
import { funnel, checkPrice, recommendPrice, priorities, stockCans } from "@/lib/ai/sales";
import { askLot } from "@/lib/ai/lotQa";
import { aiMode } from "@/lib/ai/config";

// Kiểm thử luôn chạy chế độ mô phỏng – không gọi mạng, kết quả xác định.
process.env.DUATEX_AI_MODE = "mock";

let db: DB;
let farmerNames: string[] = [];
let phones: string[] = [];
beforeAll(() => {
  db = createDb();
  generate(db);
  const rows = db.prepare("SELECT name, phone, account FROM farmer").all() as { name: string; phone: string; account: string }[];
  farmerNames = rows.map((r) => r.name);
  phones = rows.map((r) => r.phone);
});

const noPii = (s: string) => {
  for (const n of farmerNames) expect(s).not.toContain(n);
  for (const p of phones) expect(s).not.toContain(p);
  expect(s).not.toMatch(/DEMO\d{8}/);
};

describe("công cụ của AI chỉ đọc, không lộ dữ liệu cá nhân", () => {
  it("chạy được mọi công cụ với đầu vào mặc định và không chứa tên/SĐT/tài khoản nông dân", () => {
    expect(aiMode()).toBe("mock");
    const inputs: Record<string, unknown> = { bale_report: { code: "KB-A-06-02" }, lot_profile: { code: "TC-A-08-03-01" }, price_check: { price: 330000, t_per_year: 100 } };
    for (const t of TOOLS) {
      const { result, call } = callTool(db, t.name, inputs[t.name] ?? {});
      expect(call.ok, t.name).toBe(true);
      noPii(JSON.stringify(result));
    }
  });
  it("đầu vào sai kiểu bị từ chối thay vì chạy", () => {
    const { call } = callTool(db, "price_check", { price: "rẻ" });
    expect(call.ok).toBe(false);
    expect(callTool(db, "drop_table", {}).call.ok).toBe(false);
  });
  it("không ghi gì vào CSDL khi gọi công cụ", () => {
    const before = (db.prepare("SELECT COUNT(*) n FROM audit_log").get() as { n: number }).n;
    for (const t of TOOLS) callTool(db, t.name, {});
    expect((db.prepare("SELECT COUNT(*) n FROM audit_log").get() as { n: number }).n).toBe(before);
  });
});

describe("rào chắn nội dung", () => {
  it("chặn sai pháp lý, tự nhận DPP, kháng khuẩn và dữ liệu cá nhân", () => {
    expect(hasBlock(checkText("Sản phẩm đã được cấp bằng sáng chế."))).toBe(true);
    expect(hasBlock(checkText("Our patent has been granted."))).toBe(true);
    expect(hasBlock(checkText("Xơ dứa có DPP ngay từ nhà máy."))).toBe(true);
    expect(hasBlock(checkText("Vải kháng khuẩn tự nhiên."))).toBe(true);
    expect(hasBlock(checkText("Gọi 0912345678 để mua."))).toBe(true);
    expect(hasBlock(checkText("STK DEMO12345678"))).toBe(true);
  });
  it("câu phủ định / cách nói đúng không bị chặn", () => {
    expect(checkText("Không được nói là đã cấp bằng.")).toEqual([]);
    expect(checkText("Cúi không tự mang DPP; DứaTex cung cấp gói dữ liệu lô.")).toEqual([]);
    expect(checkText("Tính kháng khuẩn đang kiểm nghiệm (giả thuyết H4).")).toEqual([]);
    expect(checkText("Đơn sáng chế 1-2026-06654 đã công bố, đang thẩm định nội dung.")).toEqual([]);
  });
  it("chứng nhận chỉ cảnh báo, không chặn", () => {
    const f = checkText("Đạt GOTS");
    expect(f[0]?.level).toBe("warn");
    expect(hasBlock(f)).toBe(false);
  });
  it("xoá dấu vết PII và giới hạn câu hỏi", () => {
    expect(scrubPii("Hộ Nguyễn Văn A (giả) – 0912345678")).not.toMatch(/0912345678|\(giả\)/);
    expect(cleanQuestion("   ")).toBeNull();
    expect(cleanQuestion(42)).toBeNull();
    expect((cleanQuestion("a".repeat(5000)) ?? "").length).toBeLessThanOrEqual(600);
  });
});

describe("trợ lý điều hành (mô phỏng) trả lời bằng số tra từ dữ liệu", () => {
  const ask = (q: string) => askCopilot(db, q);
  it("tổng quan: số dư đảm phí 84.860 đ/kg", async () => {
    const a = await ask("Tình hình nhà máy thế nào?");
    expect(a.mode).toBe("mock");
    expect(a.answer).toContain("84.860");
    expect(a.tools.length).toBeGreaterThan(0);
    expect(a.logId).toBeGreaterThan(0);
  });
  it("trạm làm giá xơ thô tăng: trạm B", async () => {
    const a = await ask("Trạm nào làm giá xơ thô tăng?");
    expect(a.answer).toMatch(/B/);
    expect(a.tools.map((t) => t.name)).toContain("station_costs");
  });
  it("vốn lưu động 2028: tra kế hoạch tiền, nói rõ giả định", async () => {
    const a = await ask("Năm 2028 cần ứng bao nhiêu vốn lưu động?");
    expect(a.tools.map((t) => t.name)).toContain("cash_plan");
    expect(a.answer).toContain("6,9 tỷ");
    expect(a.answer).toContain("giả định");
    expect(a.answer).toContain("tuần 9");
  });
  it("khách trả sau 15 ngày → cần ứng ít hơn", async () => {
    const a = await ask("Nếu khách trả sau 15 ngày thì năm 2028 dòng tiền cần ứng bao nhiêu?");
    expect(a.tools.map((t) => t.name)).toContain("cash_plan");
    expect(a.answer).toMatch(/giải phóng/);
  });
  it("kiện bất thường KB-A-06-02", async () => {
    const a = await ask("Kiện nào hao hụt bất thường?");
    expect(a.answer).toContain("KB-A-06-02");
  });
  it("máy M4 cần bảo trì", async () => {
    const a = await ask("Máy nào cần bảo trì?");
    expect(a.answer).toContain("Máy chải 2 cần bảo trì");
  });
  it("điều kiện đợt 2 trích nguyên văn từ kế hoạch, có nguồn", async () => {
    const a = await ask("Điều kiện giải ngân đợt 2?");
    expect(a.tools.map((t) => t.name)).toContain("plan_facts");
    expect(a.answer).toMatch(/Nguồn/);
  });
  it("độ nhạy: giá bán 310.000 cho NPV khác mặc định", async () => {
    const base = await ask("Nếu giá bán giảm thì NPV ra sao?");
    const low = await ask("Nếu giá bán 310.000 thì NPV ra sao?");
    expect(low.answer).not.toEqual(base.answer);
    expect(low.answer).toContain("310.000");
  });
  it("pháp lý luôn đúng tình trạng đơn", async () => {
    const a = await ask("Sáng chế đã được cấp bằng chưa?");
    expect(a.answer).toContain("1-2026-06654");
    expect(hasBlock(checkText(a.answer))).toBe(false);
  });
  it("mọi câu trả lời được ghi nhật ký append-only", async () => {
    const a = await ask("Phễu bán hàng còn thiếu gì?");
    const row = db.prepare("SELECT feature, mode FROM ai_interaction WHERE id=?").get(a.logId) as { feature: string; mode: string };
    expect(row).toEqual({ feature: "copilot", mode: "mock" });
    expect(() => db.prepare("UPDATE ai_interaction SET output='x' WHERE id=?").run(a.logId)).toThrow();
    expect(() => db.prepare("DELETE FROM ai_interaction WHERE id=?").run(a.logId)).toThrow();
  });
});

describe("bán hàng: chính sách giá, soạn – duyệt – hợp đồng", () => {
  it("giá khuyến nghị theo bậc sản lượng, không dưới ngưỡng 304.400", () => {
    expect(recommendPrice(50)).toBe(338_000);
    expect(recommendPrice(120)).toBe(331_000);
    expect(recommendPrice(250)).toBe(324_000);
    expect(checkPrice(300_000, 100).level).toBe("block");
    expect(checkPrice(320_000, 50).level).toBe("warn");
    expect(checkPrice(338_000, 50).level).toBe("ok");
  });
  it("phễu seed: 2 hợp đồng / 210 t, thiếu 1 hợp đồng và 40 t, chưa đạt cổng", () => {
    const f = funnel(db);
    expect(f.samples).toBe(20);
    expect(f.trials).toBe(8);
    expect(f.trialPass).toBe(6);
    expect(f.contracts).toBe(2);
    expect(f.contractT).toBe(210);
    expect(f.gap).toEqual({ contracts: 3, t: 40 });
    expect(f.gateMet).toBe(false);
  });
  it("chỉ thùng cúi từ kiện đạt QC được gửi kèm chào hàng", () => {
    const cans = stockCans(db, 50);
    expect(cans.length).toBeGreaterThan(0);
    const ds = buildDatasheet(db, cans.slice(0, 4).map((c) => c.code), "vi");
    expect(ds.find((r) => r.label === "Kiểm tra chất lượng")?.value).toMatch(/^4\/4 đạt/);
  });
  it("có danh sách việc ưu tiên, sắp theo điểm", () => {
    const p = priorities(db);
    expect(p.length).toBeGreaterThan(0);
    for (let i = 1; i < p.length; i++) expect(p[i - 1].score).toBeGreaterThanOrEqual(p[i].score);
  });
  it("giá dưới ngưỡng bị chặn nếu không có lý do; có lý do thì được soạn", async () => {
    const r = await draftOffer(db, { prospect: "KTN-03", cans: [], price: 300_000, tPerYear: 60, lang: "vi" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(422);
    const r2 = await draftOffer(db, { prospect: "KTN-03", cans: [], price: 300_000, tPerYear: 60, lang: "vi", overrideReason: "Khách chiến lược, cam kết 3 năm" });
    expect(r2.ok).toBe(true);
  });
  it("soạn → duyệt thêm bản ghi mới (append-only), có nhật ký, không trùng duyệt", async () => {
    const can = (db.prepare("SELECT code FROM sliver_can ORDER BY ts DESC LIMIT 1").get() as { code: string }).code;
    const r = await draftOffer(db, { prospect: "KTN-03", cans: [can], price: 338_000, tPerYear: 60, lang: "en" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.mode).toBe("mock");
    expect(hasBlock(r.flags)).toBe(false);
    expect(r.datasheet.length).toBeGreaterThan(0);
    noPii(JSON.stringify(r));
    const a = approveOffer(db, { offerId: r.offerId, approver: "Giám đốc (test)", body: r.draft.body + "\nRegards." });
    expect(a.ok).toBe(true);
    if (!a.ok) return;
    const rows = db.prepare("SELECT status, supersedes FROM sales_offer WHERE code=? ORDER BY id").all(r.code) as { status: string; supersedes: number | null }[];
    expect(rows.map((x) => x.status)).toEqual(["draft", "approved"]);
    expect(rows[1].supersedes).toBe(r.offerId);
    const audit = db.prepare("SELECT payload FROM audit_log WHERE action='offer.approve' AND entity_code=?").get(r.code) as { payload: string };
    expect(JSON.parse(audit.payload).edited_by_human).toBe(true);
    expect(approveOffer(db, { offerId: r.offerId, approver: "x" }).ok).toBe(false);
    expect(() => db.prepare("UPDATE sales_offer SET price_per_kg=1 WHERE id=?").run(r.offerId)).toThrow();
  });
  it("nội dung người duyệt sửa vẫn qua rào chắn", async () => {
    const r = await draftOffer(db, { prospect: "KTN-04", cans: [], price: 338_000, tPerYear: 40, lang: "vi" });
    if (!r.ok) throw new Error(r.error);
    const a = approveOffer(db, { offerId: r.offerId, approver: "x", body: "Xơ đã được cấp bằng sáng chế." });
    expect(a.ok).toBe(false);
    if (!a.ok) expect(a.status).toBe(422);
  });
  it("ghi hợp đồng thứ 3: chưa đủ cổng 5 hợp đồng; giá dưới ngưỡng và ký trùng bị từ chối", () => {
    expect(recordContract(db, { prospect: "KTN-03", price: 300_000, tPerYear: 60, approver: "x" }).ok).toBe(false);
    expect(recordContract(db, { prospect: "KTN-03", price: 334_000, tPerYear: 60, approver: "Giám đốc (test)" }).ok).toBe(true);
    expect(recordContract(db, { prospect: "KTN-03", price: 334_000, tPerYear: 60, approver: "x" }).ok).toBe(false);
    const f = funnel(db);
    expect(f.contracts).toBe(3);
    expect(f.contractT).toBe(270);
    expect(f.gateMet).toBe(false);
    expect(f.gap.contracts).toBe(2);
  });
});

describe("hỏi đáp trên trang hồ sơ lô công khai", () => {
  it("trả lời nguồn gốc theo HTX/vùng, không lộ tên hộ", async () => {
    const a = await askLot(db, "TC-A-08-03-01", "Xơ này đến từ đâu?");
    expect(a).not.toBeNull();
    noPii(a!.answer);
    expect(hasBlock(a!.flags)).toBe(false);
  });
  it("hỏi kháng khuẩn / DPP không bị trả lời sai", async () => {
    for (const q of ["Is it antibacterial?", "Cúi có DPP không?", "Có kháng khuẩn không?"]) {
      const a = await askLot(db, "TC-A-08-03-01", q);
      expect(hasBlock(checkText(a!.answer)), q).toBe(false);
    }
  });
  it("mã lô không tồn tại trả về null", async () => {
    expect(await askLot(db, "KHONG-CO", "?")).toBeNull();
  });
});
