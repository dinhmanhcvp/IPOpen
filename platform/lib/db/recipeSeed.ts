/**
 * Thư viện công thức máy v1 (M2). Viết tay, tất định. Thông số là GIÁ TRỊ MINH HỌA để trình diễn quy trình
 * phiên bản hóa và duyệt – chưa có thông số thật từ VietFiber; thay khi chuyên gia cung cấp.
 */
import type { DB } from "./client";
import { iso7 } from "./pipelineSeed";

export type Param = { key: string; label: string; unit: string; value: number; min: number; max: number; step: number };
const P = (key: string, label: string, unit: string, value: number, min: number, max: number, step: number): Param => ({ key, label, unit, value, min, max, step });

export const RECIPE_V1: { code: string; stage: string; group: string; params: Param[]; rationale: string }[] = [
  { code: "CT-LMC-AB", stage: "lam_mem_cat", group: "A/B", rationale: "Công thức gốc cho xơ thô cấp A, B.", params: [P("soak_h", "Ủ ẩm làm mềm", "giờ", 12, 4, 24, 1), P("cut_mm", "Độ dài cắt", "mm", 60, 30, 90, 5)] },
  { code: "CT-LMC-C", stage: "lam_mem_cat", group: "C", rationale: "Xơ cấp C cứng và nhiều điểm tối hơn: ủ lâu hơn.", params: [P("soak_h", "Ủ ẩm làm mềm", "giờ", 16, 4, 24, 1), P("cut_mm", "Độ dài cắt", "mm", 55, 30, 90, 5)] },
  { code: "CT-XE-AB", stage: "xe_loai_tap", group: "A/B", rationale: "Công thức gốc cho xơ thô cấp A, B.", params: [P("passes", "Số lượt xé", "lượt", 2, 1, 4, 1), P("feed_kgh", "Tốc độ cấp liệu", "kg/giờ", 70, 30, 120, 5), P("grid_mm", "Khe lưới loại tạp", "mm", 8, 4, 14, 1)] },
  { code: "CT-XE-C", stage: "xe_loai_tap", group: "C", rationale: "Cấp C nhiều tạp: thêm một lượt, cấp liệu chậm hơn.", params: [P("passes", "Số lượt xé", "lượt", 3, 1, 4, 1), P("feed_kgh", "Tốc độ cấp liệu", "kg/giờ", 55, 30, 120, 5), P("grid_mm", "Khe lưới loại tạp", "mm", 8, 4, 14, 1)] },
  { code: "CT-CG-AB", stage: "chai_ghep", group: "A/B", rationale: "Công thức gốc cho xơ thô cấp A, B.", params: [P("card_mpm", "Tốc độ ra cúi máy chải", "m/phút", 90, 40, 150, 5), P("doubling", "Số sợi ghép", "sợi", 6, 4, 8, 1)] },
  { code: "CT-CG-C", stage: "chai_ghep", group: "C", rationale: "Cấp C: chải chậm hơn để giữ độ dài xơ.", params: [P("card_mpm", "Tốc độ ra cúi máy chải", "m/phút", 75, 40, 150, 5), P("doubling", "Số sợi ghép", "sợi", 6, 4, 8, 1)] },
];

export const EXPERT = "Chuyên gia VietFiber (mô phỏng)";

export function seedRecipes(db: DB, start: Date) {
  const ins = db.prepare(`INSERT INTO recipe (code,version,stage,grade_group,params,rationale,evidence,status,author,reviewer,review_note,ts,supersedes)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const t0 = iso7(start);
  for (const r of RECIPE_V1) {
    const prop = ins.run(r.code, 1, r.stage, r.group, JSON.stringify(r.params), r.rationale, "[]", "proposed", "Kỹ sư công nghệ DứaTex", null, null, t0, null);
    ins.run(r.code, 1, r.stage, r.group, JSON.stringify(r.params), r.rationale, "[]", "approved", "Kỹ sư công nghệ DứaTex", EXPERT, "Ban hành theo hướng dẫn chuyển giao (giá trị minh họa).", t0, Number(prop.lastInsertRowid));
  }
}
