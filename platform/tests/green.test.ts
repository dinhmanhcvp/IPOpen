import { beforeAll, describe, expect, it } from "vitest";
import { createDb, type DB } from "@/lib/db/client";
import { generate } from "@/lib/db/seed";
import { burnCheck, footprintSummary, leafCollected, lotFootprints, methodDocument, parseFirmsCsv } from "@/lib/green";
import { askCopilot } from "@/lib/ai/copilot";

let db: DB;
beforeAll(() => { db = createDb(); generate(db); });

describe("T4 – CO₂ theo lô", () => {
  it("mỗi kiện có số CO₂; lô tự làm gồm điện trạm, lô mua ngoài không", () => {
    const l = lotFootprints(db);
    expect(l).toHaveLength(100);
    expect(l.filter((x) => x.source === "buy").every((x) => x.perT.station === 0)).toBe(true);
    expect(l.filter((x) => x.source === "self").every((x) => x.perT.station > 0)).toBe(true);
  });
  it("điện nhà máy bám định mức 5.021 đ/kg; đối chiếu 246 cho ra điều kiện cụ thể", () => {
    const s = footprintSummary(db);
    expect(s.self.factoryKwhPerKg).toBeGreaterThan(s.factoryNormKwhPerKg * 0.95);
    expect(s.self.factoryKwhPerKg).toBeLessThan(s.factoryNormKwhPerKg * 1.02);
    expect(Math.round(s.self.kgCo2PerT)).toBe(1866);
    // kiểm tra ngược: với hệ số cần có thì lô tự làm đúng bằng 246
    expect(s.gap.efNeeded * s.gap.kwhPerKg * 1000 + s.self.perT.transport).toBeCloseTo(246, 6);
  });
  it("phương pháp công bố nêu rõ giả định và phần chưa tính", () => {
    const m = methodDocument(db);
    expect(m.schema).toBe("duatex.co2-method/0.1");
    expect(m.parameters.every((p) => /giả định|cần đo/.test(p.source))).toBe(true);
    expect(m.boundary.excluded.join(" ")).toContain("mua ngoài");
  });
});

describe("T5 – không đốt", () => {
  it("đọc CSV định dạng FIRMS, bỏ dòng lỗi, báo thiếu cột", () => {
    const r = parseFirmsCsv("latitude,longitude,bright_ti4,acq_date,confidence,frp\n20.15,105.9,330,2026-11-02,n,3.1\nxx,105,1,2026-11-02,n,1");
    expect(r.points).toHaveLength(1);
    expect(r.errors).toHaveLength(1);
    expect(parseFirmsCsv("a,b\n1,2").errors[0]).toContain("latitude");
  });
  it("điểm cháy trong vùng + mùa thu lá → cần kiểm tra; ngoài mùa không tính; không kết luận vi phạm", () => {
    const { points } = parseFirmsCsv("latitude,longitude,acq_date\n20.15,105.9,2026-11-02\n20.15,105.9,2026-01-05\n19.6,105.55,2025-11-02\n10.0,106.0,2026-11-02");
    const r = burnCheck(db, points);
    const td = r.find((x) => x.coop === "HTX-TD")!, nt = r.find((x) => x.coop === "HTX-NT")!;
    expect(td.status).toBe("check");
    expect(td.hits).toHaveLength(1);
    expect(td.hitsOutOfSeason).toBe(1);
    expect(td.verdict).toContain("chưa kết luận");
    expect(nt.status).toBe("clear");
    expect(nt.verdict).toContain("ảnh tại thửa");
  });
  it("lá đã thu theo HTX từ phiếu cân thật trong demo, không lộ tên hộ", () => {
    const l = leafCollected(db);
    expect(l.map((x) => x.code)).toEqual(["HTX-NT", "HTX-TD"]);
    expect(JSON.stringify(l)).not.toMatch(/\(giả\)|0900\d{6}/);
  });
  it("trợ lý trả lời câu hỏi CO₂ bằng công cụ co2_method", async () => {
    process.env.DUATEX_AI_MODE = "mock";
    const r = await askCopilot(db, "Vì sao CO2 của mình chưa khớp 246?");
    expect(r.tools.map((t) => t.name)).toContain("co2_method");
    expect(r.answer).toContain("1.866");
  });
});
