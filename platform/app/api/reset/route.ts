import { closeDb, dbPath } from "@/lib/db/client";
import { resetDatabase } from "@/lib/db/seed";

export const dynamic = "force-dynamic";
export async function POST() {
  closeDb();
  const s = resetDatabase(dbPath());
  return Response.json({ ok: true, heroCan: s.heroCan, anomalyBale: s.anomalyBale });
}
