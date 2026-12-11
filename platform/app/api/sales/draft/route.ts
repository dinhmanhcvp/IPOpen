import { openDb } from "@/lib/db/client";
import { draftOffer, type Lang } from "@/lib/ai/offer";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof b.prospect !== "string" || !/^KTN-\d{2}$/.test(b.prospect)) return Response.json({ error: "Mã khách không hợp lệ" }, { status: 400 });
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
  const r = await draftOffer((await openDb()), {
    prospect: b.prospect,
    cans: Array.isArray(b.cans) ? b.cans.filter((c): c is string => typeof c === "string") : [],
    price: num(b.price), tPerYear: num(b.tPerYear),
    lang: (b.lang === "en" ? "en" : "vi") as Lang,
    overrideReason: typeof b.overrideReason === "string" ? b.overrideReason.slice(0, 300) : undefined,
  });
  if (!r.ok) return Response.json({ error: r.error, price: r.price }, { status: r.status });
  return Response.json(r);
}
