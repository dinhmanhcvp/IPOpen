import { notFound } from "next/navigation";
import { SimBanner, StatusChip } from "@/components/Shell";
import { openDb } from "@/lib/db/client";
import { publicLotProfile } from "@/lib/db/queries";
import { vnd, pct } from "@/lib/calc/format";
import { LotQa } from "@/components/LotQa";

export const dynamic = "force-dynamic";
const fmtDate = (s: string) => new Date(s).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

export default async function LotPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const p = publicLotProfile((await openDb()), decodeURIComponent(code));
  if (!p) notFound();
  const e = p.environment;
  const parts = [
    { k: "Điện nhà máy", v: e.breakdownPerT.factory, c: "#12352B" },
    { k: "Điện trạm tách xơ", v: e.breakdownPerT.station, c: "#2E6B57" },
    { k: "Vận chuyển", v: e.breakdownPerT.transport, c: "#E9B949" },
  ];
  return (
    <div className="min-h-screen">
      <SimBanner />
      <div className="max-w-xl mx-auto px-4 pb-10">
        <header className="pt-6 pb-4">
          <div className="label text-leaf">Hồ sơ lô · cúi ghép xơ lá dứa</div>
          <h1 className="text-3xl font-bold text-forest font-mono" data-testid="lot-code">{p.can.code}</h1>
          <div className="flex flex-wrap gap-2 mt-2">
            <StatusChip level="ok">{p.composition}</StatusChip>
            <StatusChip level={p.qc?.pass ? "ok" : "warn"}>{p.qc?.pass ? "QC đạt" : "QC chưa đạt"}</StatusChip>
            <StatusChip level="muted">Xơ thô cấp {p.rawLot.grade}</StatusChip>
          </div>
        </header>

        <section className="card mb-3">
          <div className="label">Nguồn gốc</div>
          <div className="text-xl font-bold text-forest mt-1" data-testid="origin-coop">{p.origin.cooperative ?? "Xơ thô mua ngoài"}</div>
          <div className="text-[#4A524E]" data-testid="origin-region">{p.origin.region}</div>
          {p.origin.station && (
            <dl className="grid grid-cols-2 gap-y-1 mt-3 text-[15px]">
              <dt className="text-[#5B6560]">Trạm tách xơ</dt><dd>{p.origin.station}</dd>
              <dt className="text-[#5B6560]">Lá thu từ</dt><dd className="num">{p.origin.plots} thửa · {p.origin.leafReceipts} phiếu lá</dd>
              <dt className="text-[#5B6560]">Lượng lá</dt><dd className="num">{vnd(p.origin.leafKg / 1000, 1)} tấn – không đốt bỏ</dd>
              {p.origin.harvest && <><dt className="text-[#5B6560]">Thời gian thu lá</dt><dd>{fmtDate(p.origin.harvest[0])} – {fmtDate(p.origin.harvest[1])}</dd></>}
            </dl>
          )}
          <p className="text-xs text-[#5B6560] mt-3">Hồ sơ công khai chỉ hiển thị HTX và vùng; thông tin hộ trồng được bảo vệ.</p>
        </section>

        <section className="card mb-3">
          <div className="label">Chế biến</div>
          <p className="text-[15px] mt-1">{p.process.plant} · kiện <span className="font-mono">{p.process.bale}</span></p>
          <p className="text-sm text-[#5B6560]">{p.process.technology}</p>
          <table className="data mt-2 text-[15px]">
            <thead><tr><th>Công đoạn</th><th className="r">Vào (kg)</th><th className="r">Ra (kg)</th><th className="r">Hao hụt</th></tr></thead>
            <tbody>
              {p.process.stages.map((s) => (
                <tr key={s.stage}><td>{s.stage}</td><td className="r num">{vnd(s.inKg, 1)}</td><td className="r num">{vnd(s.outKg, 1)}</td>
                  <td className="r num">{pct(s.loss)}</td></tr>
              ))}
              <tr className="font-semibold"><td>Tổng</td><td /><td /><td className="r num">{pct(p.process.totalLoss)}</td></tr>
            </tbody>
          </table>
          {p.qc && <p className="text-sm mt-2">QC: độ ẩm {vnd(p.qc.moisturePct, 1)}% · tạp {vnd(p.qc.trashPct, 2)}%</p>}
        </section>

        <section className="card mb-3" data-testid="env">
          <div className="label">CO₂ và nước theo lô</div>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <div>
              <div className="text-3xl font-bold text-forest num" data-testid="co2">{vnd(e.kgCo2PerT)}</div>
              <div className="text-sm text-[#5B6560]">kg CO₂/tấn cúi (đo theo lô)</div>
              <div className="text-sm mt-1">Thùng này: <b className="num">{vnd(e.kgCo2ForCan, 1)} kg CO₂</b></div>
            </div>
            <div>
              <div className="text-3xl font-bold text-forest num" data-testid="water">{vnd(e.waterM3PerT)}</div>
              <div className="text-sm text-[#5B6560]">m³ nước chế biến/tấn (công nghệ khô)</div>
              <div className="text-sm mt-1">Tham chiếu bông: {vnd(e.reference.cottonWaterM3PerT)} m³/t (VietFiber)</div>
            </div>
          </div>
          <div className="flex h-4 rounded overflow-hidden mt-4">
            {parts.map((x) => <div key={x.k} style={{ width: `${(x.v / e.kgCo2PerT) * 100}%`, background: x.c }} title={x.k} />)}
          </div>
          <ul className="text-sm mt-2 space-y-0.5">
            {parts.map((x) => <li key={x.k} className="flex justify-between"><span><span className="inline-block w-2.5 h-2.5 rounded-sm mr-2" style={{ background: x.c }} />{x.k}</span><span className="num">{vnd(x.v)} kg/t</span></li>)}
          </ul>
          <p className="text-xs text-[#5B6560] mt-3">Phương pháp: {e.method}.</p>
          <p className="text-xs text-warn mt-1 font-semibold">{e.caveat} Số VietFiber công bố: {e.reference.vietfiberKgCo2PerT} kg CO₂/t; đốt lá tránh được: {vnd(e.reference.burningAvoidedKgCo2PerT)} kg CO₂/t (hệ số tác giả).</p>
        </section>

        <section className="card mb-3">
          <div className="label">Dùng cho hộ chiếu sản phẩm số</div>
          <p className="text-[15px] mt-1">{p.note}</p>
          <a className="btn btn-ghost mt-3" href={`/api/lot/${p.can.code}`} data-testid="json-link">Tải gói dữ liệu lô (JSON)</a>
        </section>
        <LotQa code={p.can.code} />
        <p className="text-xs text-center text-[#5B6560]">Đóng thùng {fmtDate(p.can.packedAt)} · {vnd(p.can.kg, 1)} kg · {p.shipped ? `Đã giao theo ${p.shipped.order}` : "Chưa giao"}</p>
      </div>
    </div>
  );
}
