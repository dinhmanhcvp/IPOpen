import Link from "next/link";
import { Shell, PageTitle } from "@/components/Shell";
import { SalesStudio, type ProspectLite } from "@/components/SalesStudio";
import { AiBadge } from "@/components/AiBadge";
import { getDb } from "@/lib/db/client";
import { aiMode } from "@/lib/ai/config";
import { funnel, pipeline, priorities, stockCans } from "@/lib/ai/sales";
import { offerHistory } from "@/lib/ai/offer";
import { vnd } from "@/lib/calc/format";

export const dynamic = "force-dynamic";

function Bar({ label, value, goal, unit = "", testId }: { label: string; value: number; goal: number; unit?: string; testId: string }) {
  const ok = value >= goal;
  return (
    <div className="card" data-testid={testId}>
      <div className="label">{label}</div>
      <div className="flex items-baseline gap-1 mt-1">
        <span className={`text-3xl font-bold num ${ok ? "text-ok" : "text-forest"}`}>{vnd(value)}</span>
        <span className="text-[#5B6560]">/ {vnd(goal)}{unit}</span>
      </div>
      <div className="h-2 rounded-full bg-[#EEEAE0] mt-2 overflow-hidden"><div className={`h-full ${ok ? "bg-ok" : "bg-gold"}`} style={{ width: `${Math.min(100, (value / goal) * 100)}%` }} /></div>
    </div>
  );
}

export default function SalesPage() {
  const db = getDb();
  const f = funnel(db);
  const all = pipeline(db);
  const prio = priorities(db, 8);
  const lite: ProspectLite[] = all.map((p) => ({
    code: p.code, name: p.name, segment: p.segment, region: p.region, stage: p.stageLabel, stageKey: p.stage, est: p.est_t_per_year, dm: p.decision_maker,
    action: p.action.title, why: p.action.why, urgent: p.action.urgent, draftable: p.action.draftable, score: p.score, daysSince: p.daysSince,
  }));
  const history = offerHistory(db, 6);
  return (
    <Shell active="/ban-hang">
      <div className="flex items-start justify-between gap-6">
        <PageTitle kicker="6 · Bán hàng AI · kiểm chứng H1, H2" title="Từ 20 bộ mẫu đến 5 hợp đồng khung"
          sub="Luật xếp ưu tiên việc cần làm với từng khách; AI soạn thư chào giá theo đúng nỗi lo của người ra quyết định; giám đốc kinh doanh duyệt. Khách tiềm năng là giả định (mô phỏng)." />
        <div className="pt-6"><AiBadge mode={aiMode()} /></div>
      </div>

      <div className="grid grid-cols-5 gap-4">
        <Bar label="Bộ mẫu đã gửi" value={f.samples} goal={f.goal.samples} testId="f-samples" />
        <Bar label="Nhà máy chạy thử" value={f.trials} goal={f.goal.trials} testId="f-trials" />
        <Bar label="Hợp đồng khung" value={f.contracts} goal={f.goal.contracts} testId="f-contracts" />
        <Bar label="Sản lượng đã ký" value={f.contractT} goal={f.goal.contractT} unit=" t/năm" testId="f-tons" />
        <div className={`card ${f.gateMet ? "!bg-[#E3F2EA] !border-ok" : "!bg-[#FBF0D9] !border-gold"}`} data-testid="gate">
          <div className="label">Điều kiện (1) giải ngân đợt 2</div>
          <div className={`text-2xl font-bold mt-1 ${f.gateMet ? "text-ok" : "text-[#8A5A10]"}`}>{f.gateMet ? "Đã đạt" : "Chưa đạt"}</div>
          <div className="text-sm text-[#4A524E] mt-1">
            {f.gateMet ? `≥${f.goal.contracts} HĐ khung, ${vnd(f.contractT)} t/năm, giá BQ ${vnd(f.avgPrice ?? 0)} đ/kg` : `Còn thiếu ${f.gap.contracts} HĐ và ${vnd(f.gap.t)} t/năm. Chạy thử đạt ${f.trialPass}/8 (mục tiêu ≥6).`}
          </div>
        </div>
      </div>

      <div className="mt-5">
        <SalesStudio prospects={lite} priorities={prio.map((p) => p.code)} cans={stockCans(db, 8).map((c) => ({ code: c.code, kg: c.kg }))} />
      </div>

      <div className="grid grid-cols-[1fr_420px] gap-5 mt-5">
        <div className="card">
          <div className="label mb-2">Toàn bộ phễu ({all.length} khách tiềm năng, giả định)</div>
          <table className="data text-[15px]" data-testid="pipeline-table">
            <thead><tr><th>Mã</th><th>Khách</th><th>Giai đoạn</th><th className="r">t/năm</th><th className="r">Ngày</th><th>Việc tiếp theo</th></tr></thead>
            <tbody>
              {all.map((p) => (
                <tr key={p.code}>
                  <td className="font-mono text-sm">{p.code}</td>
                  <td>{p.name}<div className="text-xs text-[#5B6560]">{p.segment}</div></td>
                  <td><span className={`chip ${p.stage === "contract" ? "chip-ok" : p.stage === "lost" || p.stage === "negative" ? "chip-muted" : p.stage === "trial_fail" ? "chip-alert" : "chip-warn"}`}>{p.stageLabel}</span></td>
                  <td className="r num">{p.stage === "contract" ? vnd(p.contractT) : vnd(p.est_t_per_year)}</td>
                  <td className="r num">{p.daysSince}</td>
                  <td className="text-sm">{p.action.title}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="space-y-5">
          <div className="card">
            <div className="label mb-2">Thư đã soạn / đã duyệt</div>
            <ul className="space-y-2 text-sm" data-testid="offer-history">
              {history.map((o) => (
                <li key={o.id} className="border-b border-[#EEEAE0] pb-2">
                  <div className="flex justify-between gap-2"><b className="font-mono">{o.code}</b><span className={`chip ${o.status === "approved" ? "chip-ok" : "chip-muted"}`}>{o.status === "approved" ? `đã duyệt` : "nháp"}</span></div>
                  <div className="truncate" title={o.subject}>{o.subject}</div>
                  <div className="text-xs text-[#5B6560]">{o.prospect}{o.price_per_kg ? ` · ${vnd(o.price_per_kg)} đ/kg` : ""} · {o.ai_mode === "live" ? "Claude soạn" : o.ai_mode === "seed" ? "lịch sử" : "mẫu soạn sẵn"}{o.approved_by ? ` · duyệt: ${o.approved_by}` : ""}</div>
                </li>
              ))}
            </ul>
          </div>
          <div className="card text-[15px]">
            <div className="label mb-1">Vì sao thúc đẩy doanh thu</div>
            <ul className="list-disc pl-4 space-y-1 text-[#4A524E]">
              <li>Không khách nào bị quên: quá 21 ngày chưa phản hồi là tự lên đầu danh sách.</li>
              <li>Thư đúng người: kỹ thuật nghe về máy chải, mua hàng nghe về giá cố định, bền vững nghe về dữ liệu lô.</li>
              <li>Không bán lỗ: giá dưới 304.400 đ/kg (NPV = 0) bị chặn nếu không có giám đốc duyệt.</li>
              <li>Hỏi nhanh <Link href="/tro-ly?q=Tuần này nên ưu tiên khách nào?" className="text-leaf underline">Trợ lý AI</Link> về phễu bất kỳ lúc nào.</li>
            </ul>
          </div>
        </div>
      </div>
    </Shell>
  );
}
