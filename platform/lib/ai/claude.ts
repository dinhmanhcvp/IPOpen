/**
 * Lớp gọi Claude. Chỉ chạy phía máy chủ (route handler); khóa API không bao giờ xuống trình duyệt.
 * Mặc định claude-opus-5-5, tư duy thích ứng, có dự phòng phía máy chủ khi bị từ chối (fallbacks: "default").
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { DB } from "../db/client";
import { AI_MODEL } from "./config";
import { TOOLS, callTool, type ToolCall } from "./tools";

let client: Anthropic | null = null;
export function getClient(): Anthropic {
  if (!client) client = new Anthropic({ maxRetries: 1, timeout: 90_000, ...(process.env.DUATEX_ANTHROPIC_BASE_URL ? { baseURL: process.env.DUATEX_ANTHROPIC_BASE_URL } : {}) });
  return client;
}

export const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export type LiveResult = { text: string; tools: ToolCall[]; stopReason: string | null; model: string };

const textOf = (content: Anthropic.Beta.Messages.BetaContentBlock[]) =>
  content.filter((b): b is Anthropic.Beta.Messages.BetaTextBlock => b.type === "text").map((b) => b.text).join("\n").trim();

/** Vòng lặp công cụ do SDK điều khiển; mọi công cụ đều chỉ đọc và được kiểm tra schema trước khi chạy. */
export async function runWithTools(db: DB, opts: {
  system: string; messages: Anthropic.Beta.Messages.BetaMessageParam[]; toolNames?: string[]; effort?: "low" | "medium" | "high"; maxTokens?: number;
}): Promise<LiveResult> {
  const calls: ToolCall[] = [];
  const tools = TOOLS.filter((t) => !opts.toolNames || opts.toolNames.includes(t.name)).map((t) =>
    betaZodTool({
      name: t.name,
      description: t.description,
      inputSchema: t.schema as never,
      run: async (input: unknown) => {
        const { result, call } = callTool(db, t.name, input);
        calls.push(call);
        return JSON.stringify(result);
      },
    }),
  );
  const final = await getClient().beta.messages.toolRunner({
    model: AI_MODEL,
    max_tokens: opts.maxTokens ?? 8000,
    max_iterations: 8,
    system: [{ type: "text", text: opts.system, cache_control: { type: "ephemeral" } }],
    messages: opts.messages,
    tools,
    output_config: { effort: opts.effort ?? "medium" },
    betas: [FALLBACK_BETA],
    fallbacks: "default",
  });
  if (final.stop_reason === "refusal") return { text: "", tools: calls, stopReason: "refusal", model: final.model };
  return { text: textOf(final.content), tools: calls, stopReason: final.stop_reason, model: final.model };
}

/** Một lần gọi không công cụ, trả JSON theo schema (structured outputs). */
export async function runJson<T>(opts: { system: string; prompt: string; schema: Record<string, unknown>; effort?: "low" | "medium" | "high"; maxTokens?: number }): Promise<{ data: T | null; stopReason: string | null; model: string }> {
  const res = await getClient().beta.messages.create({
    model: AI_MODEL,
    max_tokens: opts.maxTokens ?? 8000,
    system: [{ type: "text", text: opts.system, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: opts.prompt }],
    output_config: { effort: opts.effort ?? "medium", format: { type: "json_schema", schema: opts.schema } },
    betas: [FALLBACK_BETA],
    fallbacks: "default",
  });
  if (res.stop_reason === "refusal") return { data: null, stopReason: "refusal", model: res.model };
  const txt = textOf(res.content);
  try {
    return { data: JSON.parse(txt) as T, stopReason: res.stop_reason, model: res.model };
  } catch {
    return { data: null, stopReason: res.stop_reason, model: res.model };
  }
}

/** Câu trả lời ngắn không công cụ (dùng cho hỏi đáp hồ sơ lô: toàn bộ dữ liệu nằm trong system). */
export async function runText(opts: { system: string; messages: Anthropic.Beta.Messages.BetaMessageParam[]; effort?: "low" | "medium" | "high"; maxTokens?: number }) {
  const res = await getClient().beta.messages.create({
    model: AI_MODEL,
    max_tokens: opts.maxTokens ?? 4000,
    system: [{ type: "text", text: opts.system, cache_control: { type: "ephemeral" } }],
    messages: opts.messages,
    output_config: { effort: opts.effort ?? "low" },
    betas: [FALLBACK_BETA],
    fallbacks: "default",
  });
  return { text: res.stop_reason === "refusal" ? "" : textOf(res.content), stopReason: res.stop_reason, model: res.model };
}

/** Mô tả lỗi để ghi nhật ký và hiện lý do chuyển sang mô phỏng. */
export function describeError(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return "Khóa API không hợp lệ";
  if (e instanceof Anthropic.RateLimitError) return "Vượt hạn mức gọi API";
  if (e instanceof Anthropic.BadRequestError) return `Yêu cầu không hợp lệ: ${e.message}`;
  if (e instanceof Anthropic.APIConnectionError) return "Mất kết nối tới Claude";
  if (e instanceof Anthropic.APIError) return `Lỗi API ${e.status}`;
  return (e as Error)?.message ?? "Lỗi không rõ";
}
