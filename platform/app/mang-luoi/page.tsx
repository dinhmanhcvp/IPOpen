import { Shell, PageTitle, StatusChip } from "@/components/Shell";
import { HBar } from "@/components/charts";
import { openDb } from "@/lib/db/client";
import { networkKpi } from "@/lib/db/queries";
import { benchmark, NORMS } from "@/lib/calc/network";
import { pct, vnd } from "@/lib/calc/format";

export const dynamic = "force-dynamic";
export default async function Network() {
  const rows = networkKpi((await openDb()));
  const b = benchmark(rows.map((r) => ({ plantId: r.code, outputT: r.output_t, loss: r.loss, downtime: r.downtime, qcPass: r.qc_pass })), "DTX");
  const name = (code: string, alias: string) => code === "DTX" ? "DứaTex (đang xem)" : alias + " – giả định";
  const metrics = [
    { k: "loss" as const, t: "Hao hụt", norm: NORMS.loss, max: 0.25, fmt: (v: number) => pct(v), better: "thấp hơn tốt hơn" },
    { k: "downtime" as const, t: "Dừng máy", norm: NORMS.downtime, max: 0.08, fmt: (v: number) => pct(v), better: "thấp hơn tốt hơn" },
    { k: "qcPass" as const, t: "Tỷ lệ kiện đạt QC", norm: NORMS.qcPass, max: 1, fmt: (v: number) => pct(v), better: "cao hơn tốt hơn" },
  ];
  return (
    <Shell active="/mang-luoi">
      <div className="card border-gold bg-[#FFF8E6] mb-5" data-testid="proposal-banner">
        <b>Đề xuất, cần thống nhất với tác giả.</b> Lớp Mạng lưới (benchmark giữa các nhà máy nhận chuyển giao, thuê bao) chưa được thỏa thuận với VietFiber. Nhà máy B, C là dữ liệu giả định để minh họa.
      </div>
      <PageTitle kicker="Cảnh 5 · N1 Benchmark ẩn danh" title="Bảng điều khiển mạng lưới cho VietFiber"
        sub="Mỗi nhà máy chỉ thấy tên mình; các nhà máy khác hiện bí danh. VietFiber thấy nơi nào lệch định mức để hỗ trợ kỹ thuật – không phải xếp hạng công khai." />
      <div className="card mb-5">
        <table className="data text-[16px]" data-testid="network-table">
          <thead><tr><th>Nhà máy</th><th className="r">Cúi 8 tuần (t)</th>{metrics.map((m) => <th key={m.k} className="r">{m.t}</th>)}<th className="r">Trung vị hao hụt</th></tr></thead>
          <tbody>
            {b.map((x, i) => (
              <tr key={x.plantId} className={x.plantId === "DTX" ? "font-semibold" : ""}>
                <td>{name(x.plantId, x.alias)}</td>
                <td className="r num">{vnd(rows[i].output_t, 1)}</td>
                {metrics.map((m) => (
                  <td key={m.k} className="r num">{m.fmt(x.metrics[m.k].value)} {x.metrics[m.k].flag ? <StatusChip level="warn">lệch</StatusChip> : null}</td>
                ))}
                <td className="r num">{pct(x.metrics.loss.median)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid grid-cols-3 gap-5">
        {metrics.map((m) => (
          <div key={m.k} className="card">
            <div className="label">{m.t} · định mức {m.fmt(m.norm)} <span className="normal-case font-normal">({m.better})</span></div>
            <div className="space-y-3 mt-3">
              {b.map((x) => (
                <div key={x.plantId}>
                  <div className="flex justify-between text-sm"><span>{name(x.plantId, x.alias)}</span><span className="num font-semibold">{m.fmt(x.metrics[m.k].value)} · hạng {x.metrics[m.k].rank}</span></div>
                  <HBar value={x.metrics[m.k].value} max={m.max} norm={m.norm} color={x.metrics[m.k].flag ? "#B7791F" : x.plantId === "DTX" ? "#12352B" : "#2E6B57"} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="text-sm text-[#5B6560] mt-5">Gợi ý cho VietFiber: Nhà máy B hao hụt cao hơn định mức 18% và dừng máy nhiều → ưu tiên chuyến hỗ trợ kỹ thuật. Cải tiến từ các nhà máy chia sẻ hai chiều theo điều khoản grant-back (đề xuất).</p>
    </Shell>
  );
}
