import { openDb } from "@/lib/db/client";
import { askLot } from "@/lib/ai/lotQa";
import { cleanQuestion } from "@/lib/ai/guard";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { code?: unknown; question?: unknown };
  const question = cleanQuestion(b.question);
  if (typeof b.code !== "string" || !/^TC-[A-Z0-9-]{3,24}$/.test(b.code) || !question) return Response.json({ error: "Thiếu mã thùng hoặc câu hỏi" }, { status: 400 });
  const a = await askLot((await openDb()), b.code, question.slice(0, 300));
  if (!a) return Response.json({ error: "Không có thùng cúi này" }, { status: 404 });
  return Response.json({ answer: a.answer, mode: a.mode, ms: a.ms });
}
