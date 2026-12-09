import type { AiMode } from "@/lib/ai/config";
export function AiBadge({ mode, testId = "ai-mode" }: { mode: AiMode; testId?: string }) {
  return mode === "live"
    ? <span className="chip chip-ok" data-testid={testId} data-mode="live">● Claude – AI thật</span>
    : <span className="chip chip-warn" data-testid={testId} data-mode="mock" title="Chưa có khóa API hoặc mất mạng: trả lời bằng luật và cùng bộ công cụ dữ liệu">● Mô phỏng theo luật</span>;
}
