import { Shell, PageTitle, StatusChip } from "@/components/Shell";
import { CashPlanner } from "@/components/CashPlanner";
import { openDb } from "@/lib/db/client";
import { inventorySummary } from "@/lib/inventory";
import { cashReleased, yearBasis } from "@/lib/calc/cash";
import { ty, vnd } from "@/lib/calc/format";

export const dynamic = "force-dynamic";
export default async function CashPage() {
  const inv = inventorySummary((await openDb()));
  const b30 = yearBasis(2030);
  const ok = inv.cans.filter((c) => c.qcPass), bad = inv.cans.filter((c) => !c.qcPass);
  const shown = [...ok.slice(0, 10), ...bad.slice(0, 3)];
  return (
    <Shell active="/dong-tien">
      <PageTitle kicker="T6 · Kho số & kế hoạch tiền 13 tuần" title="Tiền đi ra mỗi ngày, tiền về sau hai tháng"
        sub="Vốn lưu động là điểm đau thứ 8 của mô hình chuyển giao: tiền lá trả ngay, khách trả sau. Trang này cho thấy cần ứng bao nhiêu khi tăng quy mô, và mỗi ngày tồn kho hay công nợ rút ngắn được giải phóng bao nhiêu tiền." />
      <CashPlanner />

      <div className="grid grid-cols-[1.5fr_1fr] gap-5 mt-5">
        <div className="card">
          <div className="flex justify-between items-baseline">
            <div className="label">Kho số – cúi ghép tồn theo thùng (dữ liệu mô phỏng)</div>
            <a className="text-[14px] font-semibold underline" href="/api/inventory" data-testid="inventory-json">Gói chứng từ cho ngân hàng (JSON) ↗</a>
          </div>
          <table className="data text-[14px] mt-2" data-testid="inventory-table">
            <thead><tr><th>Thùng</th><th className="r">kg</th><th>Nguồn</th><th>QC</th><th>Chứng từ</th></tr></thead>
            <tbody>
              {shown.map((c) => {
                const full = c.qcPass && Object.values(c.evidence).every(Boolean);
                return (
                  <tr key={c.code}>
                    <td className="num">{c.code}</td><td className="r num">{vnd(c.kg, 1)}</td>
                    <td>{c.coop ? `${c.coop}` : "Xơ thô mua ngoài"}</td>
                    <td>{c.qcPass ? <StatusChip level="ok">Đạt · ẩm {vnd(c.moisture ?? 0, 1)}%</StatusChip> : <StatusChip level="alert">Chưa đạt · tạp {vnd(c.trash ?? 0, 2)}%</StatusChip>}</td>
                    <td>{full ? <StatusChip level="ok">Đủ: cân · QC · ký · phả hệ</StatusChip> : <StatusChip level="muted">Loại khỏi hồ sơ vay</StatusChip>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="text-[13px] text-mute mt-2">Hiện 10 thùng đạt và 3 thùng chưa đạt trong {inv.nCans} thùng tồn. Hồ sơ công khai và gói cho ngân hàng không chứa tên hộ, SĐT hay tài khoản.</p>
        </div>
        <div className="space-y-5">
          <div className="card">
            <div className="label">Giá trị tồn kho có chứng từ</div>
            <div className="text-4xl font-bold num mt-1" data-testid="inventory-value">{ty(inv.fullValueTrieu, 2)} tỷ</div>
            <div className="text-[14px] text-mute">{inv.nFull}/{inv.nCans} thùng · {vnd(inv.fullKg, 0)} kg đạt QC và đủ chứng từ, định giá {vnd(inv.cost)} đ/kg (biến phí/kg năm 2030 của mô hình). {inv.nCans - inv.nFull} thùng QC chưa đạt bị loại.</div>
          </div>
          <div className="card">
            <div className="label">Vòng quay kho cúi</div>
            <div className="text-4xl font-bold num mt-1" data-testid="inventory-cover">{vnd(inv.coverDays, 1)} ngày</div>
            <div className="text-[14px] text-mute">Tồn {vnd(inv.kg, 0)} kg cúi, xuất trung bình {vnd(inv.soldPerDay, 0)} kg/ngày. Dữ liệu 8 tuần chưa có kho xơ thô dự trữ theo mùa – phần lớn của giả định 30 ngày tồn kho.</div>
          </div>
          <div className="card bg-linen/60">
            <div className="label">Vì sao kho số đáng tiền</div>
            <p className="text-[14.5px] leading-relaxed mt-1">Mỗi 0,25 tháng vốn lưu động rút được ở năm 2030 giải phóng <b className="num">{ty(cashReleased(b30, 0.25), 1)} tỷ</b> tiền mặt. Tồn kho có cân, QC và người ký theo từng thùng là điều kiện để ngân hàng cho vay bảo đảm bằng hàng tồn kho; tỷ lệ cho vay do ngân hàng quyết định.</p>
          </div>
        </div>
      </div>
    </Shell>
  );
}
