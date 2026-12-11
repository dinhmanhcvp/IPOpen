import { openDb } from "@/lib/db/client";
import { createStationLot, type StationLotInput } from "@/lib/db/station";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  let body: StationLotInput;
  try { body = await req.json(); } catch { return Response.json({ ok: false, errors: ["JSON không hợp lệ"] }, { status: 400 }); }
  const r = createStationLot((await openDb()), body);
  return Response.json(r, { status: r.ok ? (r.created ? 201 : 200) : 422 });
}
