import { openDb } from "@/lib/db/client";
import { approveOffer } from "@/lib/ai/offer";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const offerId = Number(b.offerId);
  if (!Number.isInteger(offerId) || offerId <= 0) return Response.json({ error: "Mã bản nháp không hợp lệ" }, { status: 400 });
  const r = approveOffer((await openDb()), {
    offerId, approver: typeof b.approver === "string" ? b.approver : "",
    subject: typeof b.subject === "string" ? b.subject : undefined, body: typeof b.body === "string" ? b.body : undefined,
  });
  if (!r.ok) return Response.json({ error: r.error, flags: r.flags }, { status: r.status });
  return Response.json(r);
}
