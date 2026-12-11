import { openDb } from "@/lib/db/client";
import { reviewRecipe } from "@/lib/recipes";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const id = Number(b.id);
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: "Mã đề xuất không hợp lệ" }, { status: 400 });
  const decision = b.decision === "approve" ? "approve" : b.decision === "reject" ? "reject" : null;
  if (!decision) return Response.json({ error: "Quyết định phải là duyệt hoặc từ chối" }, { status: 400 });
  const r = reviewRecipe((await openDb()), { id, decision, reviewer: String(b.reviewer ?? ""), note: typeof b.note === "string" ? b.note : undefined });
  return r.ok ? Response.json(r) : Response.json({ error: r.error }, { status: r.status });
}
