/**
 * Rào chắn cho mọi văn bản AI sinh ra trước khi tới người dùng hoặc khách hàng.
 * Luật lấy từ CLAUDE.md và thuyết minh: pháp lý đúng, không "xơ có DPP", không tuyên bố kháng khuẩn khi H4 chưa kiểm chứng,
 * không lộ dữ liệu cá nhân nông dân.
 */
export type Flag = { rule: string; level: "block" | "warn"; message: string; match: string };

const RULES: { rule: string; level: "block" | "warn"; re: RegExp; message: string }[] = [
  { rule: "legal_status", level: "block", re: /(đã\s+(được\s+)?cấp\s+bằng|bằng\s+sáng\s+chế\s+(đã|được)\s+cấp|patented\b|granted\s+patent|patent\s+(has\s+been\s+)?granted)/i,
    message: "Sai tình trạng pháp lý: đơn sáng chế 1-2026-06654 mới công bố, đang thẩm định nội dung." },
  { rule: "dpp_claim", level: "block", re: /(xơ|sợi|cúi)[^.\n]{0,20}(có|mang|kèm)\s+(DPP|hộ chiếu số)|fib(er|re)s?\s+with\s+(a\s+)?(DPP|digital product passport)/i,
    message: "Không tự nhận xơ có DPP – DứaTex cung cấp gói dữ liệu lô cho DPP của nhãn hàng." },
  { rule: "antibacterial_claim", level: "block", re: /(kháng\s*khuẩn|diệt\s*khuẩn|anti-?bacterial|antimicrobial)(?![^.\n]{0,60}(chưa|đang|sẽ|cần|not yet|pending|being tested|kiểm nghiệm|kiểm chứng|H4))/i,
    message: "Tuyên bố kháng khuẩn chưa kiểm chứng (giả thuyết H4) – chỉ được nói 'đang kiểm nghiệm'." },
  { rule: "certified_claim", level: "warn", re: /(đã\s+được\s+chứng\s+nhận|certified\s+(organic|by)|OEKO-?TEX|GOTS|GRS\b)/i,
    message: "Có nhắc chứng nhận chưa có trong hồ sơ – kiểm tra lại trước khi gửi." },
  { rule: "pii_phone", level: "block", re: /\b0\d{9}\b/, message: "Có số điện thoại – không được đưa dữ liệu cá nhân ra ngoài." },
  { rule: "pii_account", level: "block", re: /\bDEMO\d{8}\b/, message: "Có số tài khoản nông dân – không được đưa ra ngoài." },
];

const NEGATION = /(không|chưa|chẳng|đừng|tránh|not|never|no longer|isn't|is not)/i;

export function checkText(text: string): Flag[] {
  const flags: Flag[] = [];
  for (const r of RULES) {
    const re = new RegExp(r.re.source, r.re.flags.includes("g") ? r.re.flags : r.re.flags + "g");
    for (const m of text.matchAll(re)) {
      // Câu phủ định ("không được nói là đã cấp bằng", "cúi không tự mang DPP") là cách nói ĐÚNG – bỏ qua.
      const before = text.slice(Math.max(0, (m.index ?? 0) - 30), m.index ?? 0);
      if (r.rule !== "pii_phone" && r.rule !== "pii_account" && NEGATION.test(before + " " + m[0])) continue;
      flags.push({ rule: r.rule, level: r.level, message: r.message, match: m[0] });
      break;
    }
  }
  return flags;
}

export const hasBlock = (flags: Flag[]) => flags.some((f) => f.level === "block");

/** Xoá dấu vết dữ liệu cá nhân nếu lỡ lọt vào văn bản (lớp phòng thủ thứ hai, sau việc công cụ không trả PII). */
export function scrubPii(text: string): string {
  return text.replace(/\b0\d{9}\b/g, "[đã ẩn]").replace(/\bDEMO\d{8}\b/g, "[đã ẩn]").replace(/[\p{L} ]+\(giả\)/gu, "[hộ trồng dứa]");
}

/** Giới hạn đầu vào để tránh lạm dụng và chi phí bất thường. */
export const MAX_QUESTION = 600;
export function cleanQuestion(q: unknown): string | null {
  if (typeof q !== "string") return null;
  const t = q.trim().replace(/\s+/g, " ");
  if (!t) return null;
  return t.slice(0, MAX_QUESTION);
}
