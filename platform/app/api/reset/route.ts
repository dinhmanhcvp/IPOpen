import { resetAll } from "@/lib/db/client";

export const dynamic = "force-dynamic";
export async function POST() {
  const s = await resetAll();
  return Response.json({ ok: true, heroCan: s.heroCan, anomalyBale: s.anomalyBale });
}
