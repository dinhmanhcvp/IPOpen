import { openDb } from "@/lib/db/client";
import { burnCheck, fetchFirms, parseFirmsCsv } from "@/lib/green";

export const dynamic = "force-dynamic";
/** POST {csv} → đối chiếu; POST {source:"firms"} → lấy FIRMS trực tiếp (cần FIRMS_MAP_KEY). Chỉ đọc, ghi nhật ký. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { csv?: unknown; source?: unknown };
  let csv: string;
  if (b.source === "firms") {
    const f = await fetchFirms();
    if (!f.ok) return Response.json({ error: f.error }, { status: f.status });
    csv = f.csv;
  } else {
    if (typeof b.csv !== "string" || !b.csv.trim()) return Response.json({ error: "Dán CSV điểm cháy (định dạng FIRMS)" }, { status: 400 });
    if (b.csv.length > 2_000_000) return Response.json({ error: "CSV quá lớn" }, { status: 413 });
    csv = b.csv;
  }
  const { points, errors } = parseFirmsCsv(csv);
  if (!points.length) return Response.json({ error: errors[0] ?? "Không có điểm cháy hợp lệ" }, { status: 422 });
  const db = await openDb();
  const result = burnCheck(db, points);
  db.prepare("INSERT INTO audit_log (ts,actor,action,entity,entity_code,payload) VALUES (?,?,?,?,?,?)")
    .run(new Date().toISOString(), "điều phối vùng nguyên liệu (demo)", "burn_check", "cooperative", result.map((r) => r.coop).join(","),
      JSON.stringify({ source: b.source === "firms" ? "firms" : "csv", points: points.length, skipped: errors.length, status: result.map((r) => [r.coop, r.status, r.hits.length]) }));
  return Response.json({ points: points.length, skipped: errors.length, result });
}
