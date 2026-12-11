import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell, StatusChip } from "@/components/Shell";
import { openDb } from "@/lib/db/client";
import { trialReport } from "@/lib/trials";
import { vnd } from "@/lib/calc/format";

export const dynamic = "force-dynamic";
const day = (ts: string) => new Date(ts).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

export default async function TrialReport({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const r = trialReport((await openDb()), decodeURIComponent(code));
  if (!r) notFound();
  const { trial: t, bale: b } = r;
  return (
    <Shell active="/chay-thu">
      <div className="max-w-[900px]">
        <Link href="/chay-thu" className="text-[14px] underline">← Phòng chạy thử</Link>
        <div className="kicker text-moss mt-4">Báo cáo chạy thử · tự sinh từ hồ sơ · dữ liệu mô phỏng</div>
        <h1 className="display text-[44px] mt-2" data-testid="trial-report-title">{t.code} · {t.result === "pass" ? "Đạt" : "Không đạt"}</h1>
        <p className="text-[17px] text-[#3E4743] mt-1">{t.prospectName} · {t.segment} · {t.region} · {day(t.ts)}</p>

        <div className="grid grid-cols-2 gap-5 mt-6">
          <div className="card">
            <div className="label">Cấu hình chạy thử</div>
            <table className="w-full text-[15px] mt-2"><tbody>
              <tr><td className="text-mute py-1">Sợi</td><td className="text-right num font-semibold">Ne {t.ne}</td></tr>
              <tr><td className="text-mute py-1">Tỷ lệ pha</td><td className="text-right num font-semibold">{t.blend}% xơ dứa + {100 - t.blend}% {t.partner}</td></tr>
              <tr><td className="text-mute py-1">Khối lượng cúi mẫu</td><td className="text-right num font-semibold">{vnd(t.kg)} kg</td></tr>
              <tr><td className="text-mute py-1">Công thức chải khi sản xuất mẫu</td><td className="text-right num font-semibold">{t.recipe}</td></tr>
            </tbody></table>
          </div>
          <div className="card" data-testid="trial-trace">
            <div className="label">Lô mẫu truy xuất</div>
            {b ? <table className="w-full text-[15px] mt-2"><tbody>
              <tr><td className="text-mute py-1">Kiện</td><td className="text-right num font-semibold"><Link className="underline" href={`/nha-may/lo/${b.code}`}>{b.code}</Link></td></tr>
              <tr><td className="text-mute py-1">Xơ thô</td><td className="text-right num font-semibold">{b.rawLot} · cấp {b.grade}</td></tr>
              <tr><td className="text-mute py-1">Nguồn</td><td className="text-right font-semibold">{b.coop ? `${b.coop} · ${b.region}` : "Xơ thô mua ngoài"}</td></tr>
              <tr><td className="text-mute py-1">QC nhà máy</td><td className="text-right num font-semibold">ẩm {vnd(b.moisture ?? 0, 1)}% · tạp {vnd(b.trash ?? 0, 2)}% · {b.qcPass ? "đạt" : "chưa đạt"}</td></tr>
            </tbody></table> : <p className="text-mute">Không có dữ liệu lô.</p>}
          </div>
        </div>

        <div className="card mt-5">
          <div className="label">Kết quả</div>
          <p className="text-[16px] mt-1">{t.result === "pass" ? <StatusChip level="ok">Đạt</StatusChip> : <StatusChip level="alert">Không đạt</StatusChip>} <span className="ml-2">{t.reason}</span></p>
          {r.moistureGap && (
            <p className="text-[15px] mt-3" data-testid="moisture-gap">QC nhà máy đo ẩm <b className="num">{vnd(r.moistureGap.factory, 1)}%</b> (đạt ngưỡng ≤ {r.qcRule.moistureMax}%), khách đo <b className="num">{vnd(r.moistureGap.customer, 1)}%</b>: độ ẩm tăng <b>sau khi QC</b> – trong kho hoặc khi vận chuyển, không phải lỗi máy.</p>
          )}
        </div>

        <div className="card mt-5">
          <div className="label">Việc tiếp theo (luật · người phụ trách duyệt)</div>
          <ul className="mt-2 space-y-2 text-[15px]">
            {r.next.map((n) => <li key={n.label}><b>{n.label}:</b> {n.check} <span className="text-mute">· {n.owner}</span> <Link className="underline" href={n.link}>mở</Link></li>)}
          </ul>
        </div>
        <p className="text-[13px] text-mute mt-4">Báo cáo không ghi chỉ tiêu cơ lý sợi (độ bền, CV%) vì chưa có số đo thật từ khách. Khi có, các trường này được thêm vào hồ sơ – không sửa bản cũ.</p>
      </div>
    </Shell>
  );
}
