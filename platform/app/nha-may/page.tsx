import Link from "next/link";
import { Shell, PageTitle, StatusChip } from "@/components/Shell";
import { AlertList } from "@/components/AlertList";
import { openDb } from "@/lib/db/client";
import { alerts, baleDetail } from "@/lib/db/queries";
import { pct, vnd } from "@/lib/calc/format";

export const dynamic = "force-dynamic";
export default async function Factory() {
  const db = await openDb();
  const codes = (db.prepare("SELECT code FROM bale ORDER BY ts DESC LIMIT 40").all() as { code: string }[]).map((r) => r.code);
  const rows = codes.map((c) => baleDetail(db, c)!);
  const al = alerts(db, 100).filter((a) => a.kind !== "raw_cost");
  const lvl = (r: (typeof rows)[number]) => r.balance.stages.some((s) => s.status === "alert") ? "alert" : r.balance.stages.some((s) => s.status === "warn") ? "warn" : "ok";
  return (
    <Shell active="/nha-may">
      <div className="flex justify-between items-end">
        <PageTitle kicker="Cảnh 2 · M1 + M3" title="Nhà máy: cân bằng khối lượng theo lô" sub="Mỗi kiện được cân vào/ra/phế ở 3 cụm công đoạn. Định mức nhân dồn đúng 18%: 5% · 6% · 6,02%." />
        <Link href="/nha-may/may" className="btn btn-ghost">Giám sát máy →</Link>
      </div>
      <div className="grid grid-cols-[1.4fr_1fr] gap-5">
        <div className="card">
          <div className="label mb-2">40 kiện gần nhất</div>
          <table className="data text-[15px]" data-testid="bale-table">
            <thead><tr><th>Kiện</th><th>Tuần</th><th>Nguồn</th><th>Cấp</th><th className="r">Vào (kg)</th><th className="r">Ra (kg)</th><th className="r">Hao hụt</th><th>Trạng thái</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.bale.code} className={lvl(r) === "alert" ? "bg-[#FDF3F2]" : ""}>
                  <td><Link className="font-mono text-forest font-semibold hover:underline" href={`/nha-may/lo/${r.bale.code}`}>{r.bale.code}</Link></td>
                  <td>{r.raw.week}</td>
                  <td>{r.station ? `Trạm ${r.station.code}` : "Mua ngoài"}</td>
                  <td>{r.grade.grade}</td>
                  <td className="r num">{vnd(r.bale.in_kg)}</td>
                  <td className="r num">{vnd(r.steps[2].out_kg, 1)}</td>
                  <td className="r num">{pct(r.balance.totalLoss)}</td>
                  <td><StatusChip level={lvl(r)}>{lvl(r) === "ok" ? "Trong định mức" : lvl(r) === "warn" ? "Vượt nhẹ" : "Vượt định mức"}</StatusChip></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card self-start">
          <div className="label mb-1">Cảnh báo nhà máy</div>
          <AlertList items={al} />
        </div>
      </div>
    </Shell>
  );
}
