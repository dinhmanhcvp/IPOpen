import { openDb } from "@/lib/db/client";
import { publicLotProfile } from "@/lib/db/queries";

export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const p = publicLotProfile((await openDb()), decodeURIComponent(code));
  if (!p) return Response.json({ error: "Không tìm thấy thùng cúi" }, { status: 404 });
  return Response.json(p, { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" } });
}
