import { openDb } from "@/lib/db/client";

export const dynamic = "force-dynamic";
/** Danh sách hộ cho ứng dụng trạm (nội bộ, đã đăng nhập – trong demo không có xác thực). Dữ liệu giả. */
export async function GET(req: Request) {
  const station = new URL(req.url).searchParams.get("station") === "B" ? "B" : "A";
  const rows = (await openDb()).prepare(`SELECT f.id, f.name, f.bank_bin bankBin, f.account, p.id plotId, p.code plot
    FROM farmer f JOIN plot p ON p.farmer_id=f.id JOIN station s ON s.coop_id=f.coop_id WHERE s.code=? ORDER BY f.id`).all(station);
  return Response.json(rows);
}
