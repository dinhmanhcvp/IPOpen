import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell, PageTitle, StatusChip } from "@/components/Shell";
import { HBar } from "@/components/charts";
import { openDb } from "@/lib/db/client";
import { baleDetail } from "@/lib/db/queries";
import { THRESHOLDS } from "@/lib/calc/constants";
import { pct, vnd } from "@/lib/calc/format";

export const dynamic = "force-dynamic";
const COLOR = { ok: "#1F7A4D", warn: "#B7791F", alert: "#B42318" } as const;

export default async function BalePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const db = await openDb();
  const d = baleDetail(db, decodeURIComponent(code));
  if (!d) notFound();
  const cans = d.cans;
  const orders = db.prepare(`SELECT DISTINCT o.code, c.name FROM lot_link ll JOIN sales_order o ON o.code=ll.child_code JOIN customer c ON c.id=o.customer_id
    WHERE ll.parent_code IN (SELECT code FROM sliver_can WHERE bale_id=?)`).all(d.bale.id) as { code: string; name: string }[];
  const leafN = (db.prepare("SELECT COUNT(*) n FROM lot_link WHERE child_code=? AND parent_type='leaf_receipt'").get(d.raw.code) as { n: number }).n;
  const worst = d.balance.stages.find((s) => s.stage === d.balance.worstStage);
  const over = d.balance.totalLoss - d.balance.totalNorm;
  const extraKg = Math.max(0, d.raw.kg - d.steps[2].out_kg * (1 + d.balance.totalNorm));
  return (
    <Shell active="/nha-may">
      <div className="text-sm mb-2"><Link href="/nha-may" className="text-leaf hover:underline">← Nhà máy</Link></div>
      <PageTitle kicker={`Kiện ${d.bale.code} · tuần ${d.raw.week}`} title={worst ? `Vượt định mức ở "${worst.label}"` : "Cân bằng khối lượng trong định mức"}
        sub={`Từ lô xơ thô ${d.raw.code} (${d.station ? d.station.name : "mua ngoài"}, cấp ${d.grade.grade}). Người ký: ${d.steps.map((s) => s.signer).filter((v, i, a) => a.indexOf(v) === i).join(", ")}.`} />

      {worst && (
        <div className="card border-alert/40 bg-[#FDF3F2] mb-5" data-testid="anomaly-box">
          <div className="flex items-center gap-3"><StatusChip level="alert">Cảnh báo đỏ</StatusChip>
            <b className="text-lg text-alert">{worst.label}: hao hụt {pct(worst.loss)} so định mức {pct(worst.norm)} (+{vnd(worst.excess * 100, 1)} điểm)</b></div>
          <p className="mt-2">Mất thêm ≈ <b className="num">{vnd(extraKg)} kg</b> xơ thô so định mức, tương đương <b className="num">{vnd(extraKg * 206_000 / 1e6, 1)} triệu đồng</b> (giá xơ thô BQ 206.000 đ/kg).
            Phân bổ phần vượt định mức tổng 18% ({vnd(over * 100, 1)} điểm): <b>do nguyên liệu {vnd(d.balance.attribution.material * 100, 1)}</b> · <b>do máy {vnd(d.balance.attribution.machine * 100, 1)}</b> điểm
            (luật v0: xơ cấp {d.grade.grade} được phép hao hụt {d.grade.grade === "C" ? "+2" : d.grade.grade === "A" ? "−1" : "+0"} điểm).</p>
          <p className="text-sm mt-1">Gợi ý: kiểm tra {d.steps.find((s) => s.stage === worst.stage)?.machine} (khe xé, lưới loại tạp). Quyết định do quản đốc – hệ thống chỉ gợi ý.</p>
        </div>
      )}

      <div className="grid grid-cols-[1.5fr_1fr] gap-5">
        <div className="card">
          <div className="label mb-3">Cân bằng khối lượng từng cụm công đoạn</div>
          <div className="space-y-5" data-testid="stages">
            {d.balance.stages.map((s, i) => (
              <div key={s.stage}>
                <div className="flex justify-between items-baseline">
                  <div className="font-semibold text-forest">{i + 1}. {s.label} <span className="text-sm font-normal text-[#5B6560]">· {d.steps[i].machine}</span></div>
                  <StatusChip level={s.status}>{pct(s.loss)} / định mức {pct(s.norm)}</StatusChip>
                </div>
                <div className="grid grid-cols-4 gap-2 text-sm mt-1 num">
                  <span>Vào <b>{vnd(s.inKg, 1)}</b> kg</span><span>Ra <b>{vnd(s.outKg, 1)}</b> kg</span><span>Phế <b>{vnd(s.wasteKg, 1)}</b> kg</span><span>Bụi/ẩm <b>{vnd(s.unaccountedKg, 1)}</b> kg</span>
                </div>
                <div className="mt-1.5"><HBar value={s.loss} max={0.12} norm={s.norm} color={COLOR[s.status]} label={s.label} /></div>
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-5 pt-3 border-t border-[#EEEAE0]">
            <span className="font-semibold">Tổng hao hụt (vào − ra)/ra</span>
            <span className="num font-bold text-lg" data-testid="total-loss">{pct(d.balance.totalLoss)} <span className="text-sm font-normal">/ định mức {pct(d.balance.totalNorm)}</span></span>
          </div>
        </div>
        <div className="space-y-5">
          <div className="card">
            <div className="label">Điện năng</div>
            <div className="text-2xl font-bold num text-forest">{vnd(d.kwh)} kWh · {vnd(d.powerCostPerKg)} đ/kg</div>
            <div className="text-sm text-[#5B6560]">Định mức {vnd(THRESHOLDS.powerCostPerKg)} đ/kg (104,6 kW × 24 h / 1,5 t; giá điện suy ra ≈ 3.000 đ/kWh – giả định)</div>
          </div>
          <div className="card">
            <div className="label">QC</div>
            {d.qc ? <div className="mt-1"><StatusChip level={d.qc.pass ? "ok" : "warn"}>{d.qc.pass ? "Đạt" : "Không đạt"}</StatusChip>
              <span className="ml-2 num">ẩm {vnd(d.qc.moisture_pct, 1)}% · tạp {vnd(d.qc.trash_pct, 2)}%</span></div> : "Chưa có"}
          </div>
          <div className="card">
            <div className="label mb-2">Phả hệ lô</div>
            <ol className="text-[15px] space-y-1">
              <li>🌿 {leafN} phiếu lá {d.station ? `· ${d.station.coop}` : ""}</li>
              <li>↓ Lô xơ thô <span className="font-mono">{d.raw.code}</span> · {vnd(d.raw.kg)} kg · cấp {d.grade.grade} ({d.grade.decision === "accept" ? "luật gợi ý, người duyệt" : "người duyệt sửa cấp"})</li>
              <li>↓ Kiện <span className="font-mono">{d.bale.code}</span></li>
              <li>↓ {cans.length} thùng cúi: {cans.slice(0, 3).map((c) => <Link key={c.code} href={`/lot/${c.code}`} className="font-mono text-leaf hover:underline mr-1">{c.code}</Link>)}{cans.length > 3 ? "…" : ""}</li>
              <li>↓ {orders.length ? orders.map((o) => `${o.code} (${o.name})`).join(", ") : "Chưa giao"}</li>
            </ol>
          </div>
        </div>
      </div>
    </Shell>
  );
}
