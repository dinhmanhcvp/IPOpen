"use client";
import { useState } from "react";

const QUICK = ["Lá dứa từ đâu?", "CO₂ của lô này?", "Có dùng hóa chất không?", "Cúi có DPP không?"];

export function LotQa({ code }: { code: string }) {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<{ q: string; a: string; mode: string }[]>([]);
  const [busy, setBusy] = useState(false);
  async function ask(question: string) {
    if (!question.trim() || busy) return;
    setBusy(true);
    try {
      const r = await fetch("/api/ai/lot-qa", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, question }) });
      const d = await r.json();
      setItems((x) => [...x, { q: question, a: r.ok ? d.answer : d.error, mode: d.mode ?? "" }]);
      setQ("");
    } finally { setBusy(false); }
  }
  return (
    <section className="card mb-3" data-testid="lot-qa">
      <div className="label">Hỏi về lô này</div>
      <p className="text-sm text-[#5B6560] mt-1">Trợ lý chỉ trả lời từ hồ sơ lô trên trang này.</p>
      <div className="flex flex-wrap gap-1.5 mt-2">
        {QUICK.map((x) => <button key={x} onClick={() => ask(x)} className="chip chip-muted hover:bg-sage" data-testid="lot-qa-quick">{x}</button>)}
      </div>
      <div className="space-y-2 mt-3">
        {items.map((it, i) => (
          <div key={i} data-testid="lot-qa-answer">
            <div className="text-sm font-semibold text-forest">{it.q}</div>
            <div className="text-[15px] bg-cream rounded-lg px-3 py-2 mt-0.5">{it.a}</div>
            <div className="text-[11px] text-[#5B6560] mt-0.5">{it.mode === "live" ? "Trả lời bởi Claude" : "Trả lời theo luật (mô phỏng)"}</div>
          </div>
        ))}
        {busy && <div className="text-sm text-[#5B6560] animate-pulse">Đang trả lời…</div>}
      </div>
      <form className="flex gap-2 mt-3" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} placeholder="Ví dụ: Lô này dùng bao nhiêu nước?" className="flex-1 rounded-lg border border-[#CFCABB] px-3 py-2" data-testid="lot-qa-input" />
        <button className="btn !py-2" disabled={busy}>Hỏi</button>
      </form>
    </section>
  );
}
