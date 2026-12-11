import { openDb } from "@/lib/db/client";
import { proposeRecipe } from "@/lib/recipes";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const values = typeof b.values === "object" && b.values ? Object.fromEntries(Object.entries(b.values as Record<string, unknown>).map(([k, v]) => [k, Number(v)])) : {};
  const evidence = Array.isArray(b.evidence) ? (b.evidence as unknown[]).filter((e): e is { ref: string; text: string } => !!e && typeof (e as { ref?: unknown }).ref === "string" && typeof (e as { text?: unknown }).text === "string") : [];
  const r = proposeRecipe((await openDb()), { code: String(b.code ?? ""), values, rationale: String(b.rationale ?? ""), evidence, author: String(b.author ?? "") });
  return r.ok ? Response.json(r) : Response.json({ error: r.error }, { status: r.status });
}
