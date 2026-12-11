import { Shell, PageTitle } from "@/components/Shell";
import { Copilot } from "@/components/Copilot";
import { AiBadge } from "@/components/AiBadge";
import { openDb } from "@/lib/db/client";
import { aiMode, AI_MODEL } from "@/lib/ai/config";
import { recentInteractions } from "@/lib/ai/log";

export const dynamic = "force-dynamic";

const SUGGESTIONS = [
  "Tình hình lãi gộp tuần này thế nào?",
  "Trạm nào làm giá xơ thô tăng?",
  "Nếu giá bán 310.000 và hao hụt 20% thì NPV ra sao?",
  "Kiện nào bất thường và mất ở đâu?",
  "Máy nào cần bảo trì?",
  "Tuần này nên ưu tiên khách nào?",
  "Điều kiện giải ngân đợt 2 là gì?",
  "Năm 2028 cần ứng bao nhiêu vốn lưu động?",
];

export default async function CopilotPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const mode = aiMode();
  const log = recentInteractions((await openDb()), 8).filter((l) => l.feature !== "system");
  return (
    <Shell active="/tro-ly">
      <PageTitle kicker="7 · Trợ lý AI · điều hành" title="Hỏi dữ liệu nhà máy bằng tiếng Việt"
        sub="Trợ lý tự chọn công cụ tra cứu (chỉ đọc), trả lời bằng số và ghi nguồn. Không công cụ nào đọc được tên, số điện thoại hay tài khoản của hộ nông dân." />
      <div className="grid grid-cols-[1fr_340px] gap-5">
        <Copilot suggestions={SUGGESTIONS} initialQuestion={q?.slice(0, 600)} />
        <aside className="space-y-4">
          <div className="card">
            <div className="label">Chế độ</div>
            <div className="mt-2"><AiBadge mode={mode} /></div>
            <p className="text-sm text-[#4A524E] mt-2">
              {mode === "live" ? `Mô hình ${AI_MODEL}, tư duy thích ứng, có dự phòng khi bị từ chối. Mất mạng thì tự chuyển sang mô phỏng.`
                : "Chưa cấu hình khóa Claude: trả lời bằng bộ luật và cùng bộ công cụ dữ liệu. Đặt ANTHROPIC_API_KEY trong .env.local để dùng Claude."}
            </p>
          </div>
          <div className="card">
            <div className="label">Nguyên tắc</div>
            <ul className="text-sm text-[#4A524E] mt-2 space-y-1.5 list-disc pl-4">
              <li>Tra số trước khi nói; không có dữ liệu thì nói không có.</li>
              <li>AI gợi ý – người phụ trách duyệt; trợ lý không sửa dữ liệu.</li>
              <li>Rào chắn chặn câu sai pháp lý, "xơ có DPP", kháng khuẩn chưa kiểm chứng.</li>
              <li>Mọi lượt hỏi được ghi nhật ký, kèm công cụ đã gọi.</li>
            </ul>
          </div>
          <div className="card">
            <div className="label">Nhật ký AI gần nhất</div>
            <ul className="mt-2 space-y-2 text-sm" data-testid="ai-log">
              {log.length === 0 && <li className="text-[#5B6560]">Chưa có lượt hỏi.</li>}
              {log.map((l) => (
                <li key={l.id} className="border-b border-[#EEEAE0] pb-1.5">
                  <div className="flex justify-between text-xs text-[#5B6560]"><span>#{l.id} · {l.feature}</span><span>{l.mode === "live" ? "Claude" : "mô phỏng"}</span></div>
                  <div className="truncate" title={l.input}>{l.input}</div>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </Shell>
  );
}
