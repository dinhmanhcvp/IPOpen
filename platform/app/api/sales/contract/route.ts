import { openDb } from "@/lib/db/client";
import { recordContract } from "@/lib/ai/offer";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof b.prospect !== "string") return Response.json({ error: "Thiếu mã khách" }, { status: 400 });
  const r = recordContract((await openDb()), { prospect: b.prospect, price: Number(b.price), tPerYear: Number(b.tPerYear), approver: typeof b.approver === "string" ? b.approver : "" });
  if (!r.ok) return Response.json({ error: r.error }, { status: r.status });
  return Response.json(r);
}
