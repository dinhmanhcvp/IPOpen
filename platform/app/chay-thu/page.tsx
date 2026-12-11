import Link from "next/link";
import { Shell, PageTitle, StatusChip } from "@/components/Shell";
import { TrialPlanner } from "@/components/TrialPlanner";
import { openDb } from "@/lib/db/client";
import { h2Status, suggestTrial, trialCandidates, trials } from "@/lib/trials";
import { vnd } from "@/lib/calc/format";

export const dynamic = "force-dynamic";
const day = (ts: string) => new Date(ts).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

export default async function TrialsPage() {
  const db = await openDb();
  const ts = trials(db), h = h2Status(db), cands = trialCandidates(db);
  const sugg = Object.fromEntries([...new Set(cands.map((c) => c.segment))].map((s) => [s, suggestTrial(db, s)]));
  return (
    <Shell active="/chay-thu">
      <PageTitle kicker="T1 · Phòng chạy thử số · kiểm chứng H2" title="Khách chỉ mua khi đã kéo được sợi"
        sub="Mỗi lần nhà máy sợi chạy thử là một hồ sơ: cấu hình pha, chi số, lô mẫu truy tới kiện và HTX, kết quả và nguyên nhân. Lần sau gửi mẫu, hệ thống gợi ý cấu hình đã đạt và việc phải kiểm trước khi gửi." />
      <div className="grid grid-cols-4 gap-4 mb-5">
        <div className={`card ${h.met ? "border-leaf" : "border-ochre"}`}>
          <div className="label">H2 · chạy thử đạt</div>
          <div className="text-4xl font-bold num mt-1" data-testid="h2-status">{h.pass}/{h.done}</div>
          <div className="text-[14px] text-mute">Mục tiêu ≥ 6/8 (75%). {h.met ? "Đạt" : h.done < h.goal ? `Còn ${h.goal - h.done} lần` : "Chưa đạt"} · dữ liệu mô phỏng</div>
        </div>
        <div className="card">
          <div className="label">Không đạt</div>
          <div className="text-4xl font-bold num mt-1">{h.fail}</div>
          <div className="text-[14px] text-mute">{ts.filter((t) => t.result === "fail").map((t) => t.reason).join(" · ")}</div>
        </div>
        <div className="card">
          <div className="label">Kg mẫu đã dùng</div>
          <div className="text-4xl font-bold num mt-1">{vnd(ts.reduce((s, t) => s + t.kg, 0))}</div>
          <div className="text-[14px] text-mute">cúi ghép, {ts.length} lần chạy thử</div>
        </div>
        <div className="card">
          <div className="label">Khách chờ chạy thử</div>
          <div className="text-4xl font-bold num mt-1">{cands.length}</div>
          <div className="text-[14px] text-mute">đã phản hồi tích cực, {vnd(cands.reduce((s, c) => s + c.est, 0))} t/năm kỳ vọng</div>
        </div>
      </div>

      <div className="card mb-5">
        <div className="label mb-2">Hồ sơ chạy thử</div>
        <table className="data text-[14.5px]" data-testid="trial-table">
          <thead><tr><th>Mã</th><th>Ngày</th><th>Khách (giả định)</th><th>Cấu hình</th><th className="r">kg</th><th>Lô mẫu → nguồn</th><th>QC nhà máy</th><th>Kết quả</th><th></th></tr></thead>
          <tbody>
            {ts.map((t) => {
              const b = t.bales[0];
              return (
                <tr key={t.code}>
                  <td className="num whitespace-nowrap">{t.code}</td><td className="num">{day(t.ts)}</td>
                  <td>{t.prospectName}<div className="text-[12.5px] text-mute">{t.segment}</div></td>
                  <td className="num">Ne {t.ne} · {t.blend}% dứa + {t.partner}</td><td className="r num">{vnd(t.kg)}</td>
                  <td className="num">{b?.code}<div className="text-[12.5px] text-mute">{b?.coop ?? "xơ thô mua ngoài"} · cấp {b?.grade}</div></td>
                  <td className="num">ẩm {vnd(b?.moisture ?? 0, 1)}% · tạp {vnd(b?.trash ?? 0, 2)}%</td>
                  <td>{t.result === "pass" ? <StatusChip level="ok">Đạt</StatusChip> : <StatusChip level="alert">Không đạt</StatusChip>}{t.result === "fail" && <div className="text-[12.5px] text-mute mt-0.5">{t.reason}</div>}</td>
                  <td><Link className="underline text-[13.5px] font-semibold" href={`/chay-thu/${t.code}`} data-testid={`report-${t.code}`}>Báo cáo</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="text-[13px] text-mute mt-2">Cấu hình pha/chi số và kết quả là mô phỏng (khách giả định); lô mẫu là kiện thật trong dữ liệu demo. Không ghi chỉ tiêu cơ lý sợi vì chưa có số đo thật.</p>
      </div>

      <TrialPlanner candidates={cands} suggestions={sugg} />
    </Shell>
  );
}
