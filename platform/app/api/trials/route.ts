import { openDb } from "@/lib/db/client";
import { recordTrial } from "@/lib/trials";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const result = b.result === "pass" ? "pass" : b.result === "fail" ? "fail" : null;
  if (!result) return Response.json({ error: "Kết quả phải là đạt hoặc không đạt" }, { status: 400 });
  const r = recordTrial((await openDb()), {
    prospect: String(b.prospect ?? ""), blend: Number(b.blend), ne: Number(b.ne), partner: String(b.partner ?? ""), kg: Number(b.kg),
    bale: String(b.bale ?? ""), result, reason: typeof b.reason === "string" ? b.reason : undefined, actor: "kỹ thuật bán hàng (demo)",
  });
  return r.ok ? Response.json(r) : Response.json({ error: r.error }, { status: r.status });
}
