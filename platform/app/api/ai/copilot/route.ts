import { openDb } from "@/lib/db/client";
import { askCopilot, type ChatTurn } from "@/lib/ai/copilot";
import { cleanQuestion, MAX_QUESTION } from "@/lib/ai/guard";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { question?: unknown; history?: unknown };
  const question = cleanQuestion(body.question);
  if (!question) return Response.json({ error: `Câu hỏi trống hoặc không hợp lệ (tối đa ${MAX_QUESTION} ký tự)` }, { status: 400 });
  const history: ChatTurn[] = Array.isArray(body.history)
    ? body.history.filter((h): h is ChatTurn => !!h && typeof h === "object" && (h.role === "user" || h.role === "assistant") && typeof h.content === "string")
        .slice(-8).map((h) => ({ role: h.role, content: h.content.slice(0, 4000) }))
    : [];
  const a = await askCopilot((await openDb()), question, history);
  return Response.json(a);
}
