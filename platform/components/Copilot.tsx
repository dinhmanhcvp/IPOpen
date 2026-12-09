"use client";
import { useEffect, useRef, useState } from "react";
import { Markdown } from "./Markdown";
import { AiBadge } from "./AiBadge";
import type { CopilotAnswer } from "@/lib/ai/copilot";

type Msg = { role: "user" | "assistant"; content: string; meta?: CopilotAnswer };

export function Copilot({ suggestions, initialQuestion }: { suggestions: string[]; initialQuestion?: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const asked = useRef(false);

  async function ask(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    setErr(null);
    setBusy(true);
    const history = msgs.map((m) => ({ role: m.role, content: m.content }));
    setMsgs((m) => [...m, { role: "user", content: question }]);
    setInput("");
    try {
      const r = await fetch("/api/ai/copilot", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question, history }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error ?? "Lỗi máy chủ");
      setMsgs((m) => [...m, { role: "assistant", content: data.answer, meta: data }]);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (initialQuestion && !asked.current) { asked.current = true; ask(initialQuestion); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuestion]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs, busy]);

  return (
    <div className="card !p-0 flex flex-col h-[calc(100vh-260px)] min-h-[520px]">
      <div className="flex-1 overflow-y-auto p-5 space-y-4" data-testid="chat-log">
        {msgs.length === 0 && (
          <div className="text-[#4A524E]">
            <p className="font-semibold text-forest text-lg">Hỏi bằng tiếng Việt, trả lời bằng số của chính nhà máy.</p>
            <p className="mt-1">Trợ lý tra cây KPI, giá thành từng trạm, cân bằng khối lượng, máy, phễu bán hàng và mô hình tài chính trước khi trả lời. Mọi đề xuất là gợi ý – người phụ trách duyệt.</p>
            <div className="flex flex-wrap gap-2 mt-4">
              {suggestions.map((s) => (
                <button key={s} className="btn btn-ghost !py-1.5 !px-3 text-[15px] font-medium" onClick={() => ask(s)} data-testid="suggestion">{s}</button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m, i) => m.role === "user" ? (
          <div key={i} className="flex justify-end">
            <div className="bg-forest text-white rounded-2xl rounded-br-sm px-4 py-2 max-w-[80%]">{m.content}</div>
          </div>
        ) : (
          <div key={i} className="max-w-[92%]" data-testid="answer">
            <div className="bg-cream border border-[#E3DFD3] rounded-2xl rounded-bl-sm px-4 py-3">
              <Markdown text={m.content} />
            </div>
            {m.meta && (
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-[#5B6560]">
                <AiBadge mode={m.meta.mode} testId="answer-mode" />
                {m.meta.tools.length > 0 && <span data-testid="answer-tools">Đã tra: {[...new Set(m.meta.tools.map((t) => t.label))].join(" · ")}</span>}
                <span>· {(m.meta.ms / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} giây · nhật ký #{m.meta.logId}</span>
                {m.meta.note && <span className="chip chip-warn">{m.meta.note}</span>}
                {m.meta.flags.map((f) => <span key={f.rule} className={`chip ${f.level === "block" ? "chip-alert" : "chip-warn"}`} title={f.match}>⚠ {f.message}</span>)}
              </div>
            )}
          </div>
        ))}
        {busy && <div className="text-[#5B6560] animate-pulse" data-testid="thinking">Đang tra dữ liệu…</div>}
        {err && <div className="chip chip-alert">{err}</div>}
        <div ref={endRef} />
      </div>
      <form className="border-t border-[#E3DFD3] p-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={600} placeholder="Ví dụ: Nếu giá bán 310.000 và xơ thô 210.000 thì NPV còn bao nhiêu?"
          className="flex-1 rounded-xl border border-[#CFCABB] px-4 py-2.5 bg-white focus:outline-none focus:border-leaf" data-testid="chat-input" />
        <button className="btn" disabled={busy || !input.trim()} data-testid="chat-send">Hỏi</button>
      </form>
    </div>
  );
}
