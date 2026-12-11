import Link from "next/link";
import { Shell, PageTitle, StatusChip } from "@/components/Shell";
import { LineChart } from "@/components/charts";
import { AlertList } from "@/components/AlertList";
import { openDb } from "@/lib/db/client";
import { alerts, machineSeries, machines, meta } from "@/lib/db/queries";
import { vnd } from "@/lib/calc/format";

export const dynamic = "force-dynamic";
export default async function Machines() {
  const db = await openDb();
  const ms = machines(db).map((m) => machineSeries(db, m.code, 6)!);
  const al = alerts(db, 100).filter((a) => a.kind === "machine");
  const start = new Date(meta(db).start).getTime();
  return (
    <Shell active="/nha-may">
      <div className="text-sm mb-2"><Link href="/nha-may" className="text-leaf hover:underline">← Nhà máy</Link></div>
      <PageTitle kicker="Cảnh 2 · M3 Giám sát máy" title="Dòng điện động cơ theo giờ" sub="Luật v0: so với nền tuần 1, báo khi |z| > 3 trong 3 giờ liên tiếp. Cảm biến dòng kẹp ngoài, không can thiệp máy. Dữ liệu mô phỏng." />
      <div className="card mb-5"><div className="label mb-1">Cảnh báo máy</div><AlertList items={al} /></div>
      <div className="grid grid-cols-2 gap-5">
        {ms.map((m) => {
          const base = m.points.filter((p) => p.hour < 168).map((p) => p.a);
          const mean = base.reduce((a, b) => a + b, 0) / base.length;
          const sd = Math.sqrt(base.reduce((a, b) => a + (b - mean) ** 2, 0) / (base.length - 1));
          const alert = al.find((a) => a.ref_code === m.code);
          const hourOf = alert ? (new Date(alert.ts).getTime() - start) / 3600_000 : null;
          return (
            <div key={m.code} id={m.code} className="card" data-testid={`machine-${m.code}`}>
              <div className="flex justify-between items-center">
                <div className="font-bold text-forest text-lg">{m.name} <span className="text-sm text-[#5B6560] font-normal">· định mức {vnd(m.rated_current_a)} A</span></div>
                <StatusChip level={alert ? "alert" : "ok"}>{alert ? "Bất thường" : "Bình thường"}</StatusChip>
              </div>
              <LineChart title={m.name}
                series={[{ name: "Dòng TB 6 h", color: alert ? "#B42318" : "#12352B", points: m.points.map((p) => [p.hour / 168 + 1, p.a]) }]}
                band={{ lo: mean - 3 * sd, hi: mean + 3 * sd, label: "Nền ±3σ (6 h)" }}
                markers={hourOf !== null ? [{ x: hourOf / 168 + 1, label: "Cảnh báo", color: "#B42318" }] : []}
                xTicks={[1, 2, 3, 4, 5, 6, 7, 8, 9]} xFormat={(v) => `T${v}`} yFormat={(v) => vnd(v, 1)} height={230} />
            </div>
          );
        })}
      </div>
    </Shell>
  );
}
