import Link from "next/link";
import { AckButton } from "./AckButton";
import { StatusChip } from "./Shell";

type A = { id: number; ts: string; kind: string; level: "warn" | "alert"; ref_type: string; ref_code: string; message: string; rule: string; acked: number };
const KIND: Record<string, string> = { mass_balance: "Cân bằng KL", machine: "Máy", raw_cost: "Giá xơ thô", qc: "QC" };
const askAi = (a: A) => `/tro-ly?q=${encodeURIComponent(a.ref_type === "bale" ? `Vì sao kiện ${a.ref_code} hao hụt cao?` : a.ref_type === "machine" ? `Máy ${a.ref_code} có cần bảo trì không?` : a.ref_type === "station" ? "Trạm nào làm giá xơ thô tăng?" : a.message)}`;
const href = (a: A) => a.ref_type === "bale" ? `/nha-may/lo/${a.ref_code}` : a.ref_type === "machine" ? `/nha-may/may#${a.ref_code}` : a.ref_type === "station" ? "/dieu-hanh#tram" : "#";

export function AlertList({ items, ack = true }: { items: A[]; ack?: boolean }) {
  if (!items.length) return <p className="text-[#5B6560]">Không có cảnh báo.</p>;
  return (
    <ul className="divide-y divide-[#EEEAE0]" data-testid="alerts">
      {items.map((a) => (
        <li key={a.id} className="py-2.5 flex items-start gap-3">
          <StatusChip level={a.level}>{a.level === "alert" ? "Đỏ" : "Vàng"}</StatusChip>
          <div className="flex-1 min-w-0">
            <Link href={href(a)} className="font-semibold text-forest hover:underline">{a.message}</Link>
            <div className="text-xs text-[#5B6560]">{KIND[a.kind] ?? a.kind} · {new Date(a.ts).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })} · Luật: {a.rule}</div>
          </div>
          <Link href={askAi(a)} className="chip chip-muted hover:bg-sage whitespace-nowrap" data-testid={`ask-ai-${a.id}`}>✦ Hỏi AI</Link>
          {ack && <AckButton id={a.id} acked={a.acked > 0} />}
        </li>
      ))}
    </ul>
  );
}
