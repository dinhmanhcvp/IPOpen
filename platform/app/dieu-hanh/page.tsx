import { Shell, PageTitle, StatusChip } from "@/components/Shell";
import { KpiDashboard } from "@/components/KpiDashboard";
import { LineChart } from "@/components/charts";
import { AlertList } from "@/components/AlertList";
import { openDb } from "@/lib/db/client";
import { actualKpi, alerts, stationWeeklyCost } from "@/lib/db/queries";
import { THRESHOLDS, LEAF_KG_PER_KG_RAW } from "@/lib/calc/constants";
import { vnd, pct } from "@/lib/calc/format";
import { h2Status } from "@/lib/trials";

export const dynamic = "force-dynamic";
export default async function Dashboard() {
  const db = await openDb();
  const k = actualKpi(db, [1, 8]);
  const st = stationWeeklyCost(db).filter((r) => r.week <= 8);
  const byStation = (c: string) => st.filter((r) => r.station === c).map((r) => [r.week, r.costPerKg] as [number, number]);
  const weighted = [...new Set(st.map((r) => r.week))].map((w) => {
    const rs = st.filter((r) => r.week === w);
    return [w, rs.reduce((s, r) => s + r.costPerKg * r.kg, 0) / rs.reduce((s, r) => s + r.kg, 0)] as [number, number];
  });
  const rawAlerts = alerts(db, 100).filter((a) => a.kind === "raw_cost");
  const leafPlanKg = (540 * 0.9 * 1000 / 52) * 8 * 1.18 * 0.6 * LEAF_KG_PER_KG_RAW;
  const leafKg = (db.prepare("SELECT SUM(l.leaf_kg) kg FROM leaf_receipt l JOIN lot_link ll ON ll.parent_code=l.code JOIN raw_lot r ON r.code=ll.child_code WHERE r.week<=8").get() as { kg: number }).kg;
  const last4 = st.filter((r) => r.week >= 5);
  const raw4 = last4.reduce((s, r) => s + r.costPerKg * r.kg, 0) / last4.reduce((s, r) => s + r.kg, 0);
  const h2 = h2Status(db);
  const H: { id: string; t: string; v: string; lvl: "ok" | "warn" | "alert" | "muted" }[] = [
    { id: "H1", t: "Giá bán ≥ 304.400 đ/kg", v: `Thực tế ${vnd(k.params.price)} đ/kg (đơn hàng mô phỏng)`, lvl: k.params.price >= THRESHOLDS.priceFloor ? "ok" : "alert" },
    { id: "H2", t: "≥ 6/8 lần chạy thử đạt", v: `${h2.pass}/${h2.done} lần đạt (${pct(h2.rate, 0)}) – phòng chạy thử, mô phỏng`, lvl: h2.met ? "ok" : h2.stillPossible ? "warn" : "alert" },
    { id: "H3", t: "Xơ thô tự làm ≤ 200.000 đ/kg", v: `BQ 4 tuần cuối ${vnd(raw4)} đ/kg; trạm B vượt mốc`, lvl: raw4 <= 200_000 ? "warn" : "alert" },
    { id: "H4", t: "Kháng khuẩn trên vải pha", v: "Chưa đo – phòng thí nghiệm công nhận", lvl: "muted" },
    { id: "H5", t: "Lá ≥ 80% kế hoạch", v: `${pct(leafKg / leafPlanKg, 0)} kế hoạch lá`, lvl: leafKg / leafPlanKg >= 0.8 ? "ok" : "alert" },
  ];
  return (
    <Shell active="/dieu-hanh">
      <PageTitle kicker="Cảnh 4 · Cây KPI & độ nhạy" title={`Lãi gộp thực tế 8 tuần: ${vnd(k.tree.grossMargin)} đ/kg`}
        sub="Số thực tế tính từ dữ liệu vận hành (giá đơn hàng, giá thành xơ thô theo lô, hao hụt cân thực). Kéo thanh trượt để chạy độ nhạy ngay khi bị phản biện." />
      <KpiDashboard actual={{ price: k.params.price, rawSelf: k.params.rawSelf, rawBuy: k.params.rawBuy, selfShare: k.params.selfShare, loss: k.params.loss }} />
      <div className="grid grid-cols-[1.4fr_1fr] gap-5 mt-5">
        <div className="card" id="tram">
          <div className="flex justify-between items-center">
            <div className="label">Giá thành xơ thô tự làm theo trạm × tuần (đ/kg)</div>
            <StatusChip level="warn">Trạm B vượt 200.000 từ tuần 5</StatusChip>
          </div>
          <LineChart title="Giá thành xơ thô theo trạm" height={280}
            series={[
              { name: "Trạm A – Tam Điệp", color: "#2E6B57", points: byStation("A") },
              { name: "Trạm B – Như Thanh", color: "#B42318", points: byStation("B") },
              { name: "BQ có trọng số", color: "#12352B", points: weighted, dashed: true },
            ]}
            refs={[{ y: THRESHOLDS.rawSelfMilestone, label: "200k mốc H3", color: "#B7791F" }, { y: THRESHOLDS.rawSelfSafe, label: "217,5k NPV=0", color: "#B42318" }, { y: 170_000, label: "170k giả định", color: "#2E6B57" }]}
            xTicks={[1, 2, 3, 4, 5, 6, 7, 8]} xFormat={(v) => `T${v}`} yFormat={(v) => vnd(v / 1000) + "k"} yMin={140_000} yMax={225_000} />
          <p className="text-xs text-[#5B6560]">BQ 8 tuần: {vnd(k.params.rawSelf)} đ/kg (trạm A ≈ 70% sản lượng). Hành động gợi ý: giảm tỷ lệ tự làm ở trạm B hoặc rà chi phí vận chuyển 60 km.</p>
          <div className="mt-3"><AlertList items={rawAlerts} ack={false} /></div>
        </div>
        <div className="card self-start" data-testid="hypotheses">
          <div className="label mb-2">Năm giả thuyết gắn mốc giải ngân</div>
          <ul className="space-y-2.5">
            {H.map((h) => (
              <li key={h.id} className="flex gap-3 items-start">
                <span className="font-bold text-forest w-8">{h.id}</span>
                <div className="flex-1"><div className="font-semibold">{h.t}</div><div className="text-sm text-[#5B6560]">{h.v}</div></div>
                <StatusChip level={h.lvl}>{h.lvl === "ok" ? "Đạt" : h.lvl === "warn" ? "Theo dõi" : h.lvl === "alert" ? "Không đạt" : "Chưa đo"}</StatusChip>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Shell>
  );
}
