/**
 * Chế độ AI:
 * – "live": gọi Claude thật (cần ANTHROPIC_API_KEY, hoặc đặt DUATEX_AI_MODE=live khi đã `ant auth login`);
 * – "mock": mô phỏng theo luật, chạy không cần mạng – dùng khi trình diễn mất mạng. Giao diện luôn ghi rõ đang ở chế độ nào.
 * Khi gọi Claude thật bị lỗi (mất mạng, hết hạn mức), hệ thống tự chuyển sang mô phỏng và ghi lý do.
 */
export type AiMode = "live" | "mock";

export function aiMode(): AiMode {
  const m = process.env.DUATEX_AI_MODE;
  if (m === "mock") return "mock";
  if (m === "live") return "live";
  return process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN ? "live" : "mock";
}

export const AI_MODEL = process.env.DUATEX_AI_MODEL || "claude-opus-5-5";

export const MODE_LABEL: Record<AiMode, string> = {
  live: "Claude (AI thật)",
  mock: "Mô phỏng theo luật (không cần mạng)",
};
