import { openDb } from "@/lib/db/client";
import { ackAlert } from "@/lib/db/queries";

export const dynamic = "force-dynamic";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { actor?: string; action?: string; note?: string };
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) return Response.json({ error: "id không hợp lệ" }, { status: 400 });
  const db = await openDb();
  if (!db.prepare("SELECT 1 FROM alert WHERE id=?").get(n)) return Response.json({ error: "Không có cảnh báo" }, { status: 404 });
  ackAlert(db, n, body.actor || "Quản đốc (demo)", body.action || "ack", body.note);
  return Response.json({ ok: true });
}
