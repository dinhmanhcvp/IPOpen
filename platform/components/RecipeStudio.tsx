"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { RecipeRow, Suggestion } from "@/lib/recipes";

type Draft = { code: string; values: Record<string, number>; rationale: string; evidence: { ref: string; text: string }[]; from?: string };
const fmtTs = (ts: string) => new Date(ts).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });

export function RecipeStudio({ recipes, pending, history, suggestions, stageLabel, authors, reviewers }: {
  recipes: RecipeRow[]; pending: RecipeRow[]; history: RecipeRow[]; suggestions: Suggestion[]; stageLabel: Record<string, string>; authors: string[]; reviewers: string[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [author, setAuthor] = useState(authors[0]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<Record<number, { reviewer: string; note: string }>>({});
  const byCode = Object.fromEntries(recipes.map((r) => [r.code, r]));

  const startDraft = (code: string, s?: Suggestion) => {
    const cur = byCode[code];
    if (!cur) return;
    const values = Object.fromEntries(cur.params.map((p) => [p.key, p.value]));
    if (s?.startPoint && values[s.startPoint.key] !== undefined) {
      const p = cur.params.find((x) => x.key === s.startPoint!.key)!;
      values[p.key] = Math.min(p.max, Math.max(p.min, p.value + s.startPoint.delta));
    }
    setDraft({ code, values, rationale: s ? `${s.title}. ${s.direction}` : "", evidence: s?.evidence ?? [], from: s?.id });
    setMsg(null);
    setTimeout(() => document.getElementById("proposal-form")?.scrollIntoView({ behavior: "smooth", block: "center" }), 30);
  };

  const post = async (url: string, body: unknown) => {
    setBusy(true);
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      return r.ok ? { ok: true as const, j } : { ok: false as const, error: String(j.error ?? r.status) };
    } finally { setBusy(false); }
  };

  const propose = async () => {
    if (!draft) return;
    const r = await post("/api/recipes/propose", { ...draft, author });
    if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
    setMsg({ ok: true, text: `Đã tạo đề xuất ${draft.code} v${r.j.version} – chờ chuyên gia duyệt.` });
    setDraft(null);
    router.refresh();
  };

  const decide = async (id: number, decision: "approve" | "reject") => {
    const v = review[id] ?? { reviewer: reviewers[0], note: "" };
    const r = await post("/api/recipes/review", { id, decision, reviewer: v.reviewer, note: v.note });
    if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
    setMsg({ ok: true, text: decision === "approve" ? "Đã duyệt – phiên bản mới được ban hành, bản cũ giữ trong lịch sử." : "Đã từ chối – lý do được ghi nhật ký." });
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {msg && <div className={`card ${msg.ok ? "border-leaf" : "border-[#9B2C2C]"} text-[15px]`} data-testid={msg.ok ? "recipe-msg" : "recipe-error"}>{msg.text}</div>}

      <div className="grid grid-cols-[1.25fr_1fr] gap-5">
        <div className="card">
          <div className="label">Gợi ý xem lại công thức · luật v0 trên dữ liệu 8 tuần</div>
          <div className="space-y-3 mt-3">
            {suggestions.map((s) => (
              <div key={s.id} className="rounded-xl border border-[#E3DACA] p-4" data-testid={`suggest-${s.id}`}>
                <div className="flex justify-between gap-3 items-start">
                  <div className="font-semibold text-[16px]">{s.title}</div>
                  {s.code && <span className="mono text-[12px] text-mute whitespace-nowrap">{s.code}</span>}
                </div>
                <p className="text-[14.5px] text-[#3E4743] mt-1 leading-snug">{s.why}</p>
                <div className="flex flex-wrap gap-1.5 mt-2">{s.evidence.slice(0, 6).map((e) => <span key={e.ref + e.text} className="chip chip-muted !font-medium" title={e.text}>{e.ref}</span>)}</div>
                <div className="flex justify-between items-center gap-3 mt-3">
                  <span className="text-[14px]"><b>Hướng thử:</b> {s.direction}</span>
                  {s.code && !s.startPoint && s.evidence[0]?.ref.startsWith("KB-") && (
                    <a className="btn-ghost whitespace-nowrap !py-1.5 text-[14px]" href={`/nha-may/lo/${s.evidence[0].ref}`}>Xem kiện →</a>)}
                  {s.resolvedBy && <span className="chip chip-ok whitespace-nowrap" data-testid={`resolved-${s.id}`}>Đã ban hành {s.resolvedBy} · đang theo dõi</span>}
                  {s.code && s.startPoint && !s.resolvedBy && (s.pending
                    ? <span className="chip chip-warn whitespace-nowrap">Đã có đề xuất chờ duyệt</span>
                    : <button className="btn whitespace-nowrap !py-1.5 text-[14px]" onClick={() => startDraft(s.code, s)} data-testid={`suggest-btn-${s.id}`}>Soạn đề xuất →</button>)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="card" id="proposal-form" data-testid="proposal-form">
            <div className="label">Đề xuất phiên bản mới</div>
            {!draft ? <p className="text-[14.5px] text-mute mt-2">Chọn một gợi ý hoặc bấm "Đề xuất phiên bản mới" ở công thức bên dưới.</p> : (
              <div className="space-y-3 mt-2">
                <div className="font-semibold">{draft.code} · {stageLabel[byCode[draft.code].stage]} · cấp {byCode[draft.code].grade_group} <span className="text-mute font-normal">(đang dùng v{byCode[draft.code].version})</span></div>
                {byCode[draft.code].params.map((p) => {
                  const changed = draft.values[p.key] !== p.value;
                  return (
                    <label key={p.key} className="flex items-center justify-between gap-3 text-[14.5px]">
                      <span>{p.label} <span className="text-mute">({p.min}–{p.max} {p.unit})</span></span>
                      <span className="flex items-center gap-2">
                        <span className="text-mute num">{p.value} →</span>
                        <input type="number" min={p.min} max={p.max} step={p.step} value={draft.values[p.key]} data-testid={`param-${p.key}`}
                          onChange={(e) => setDraft({ ...draft, values: { ...draft.values, [p.key]: Number(e.target.value) } })}
                          className={`w-20 rounded-lg border px-2 py-1 num text-right ${changed ? "border-ochre bg-[#FFF8E6] font-semibold" : "border-[#DCD1BA]"}`} />
                        <span className="w-14 text-mute">{p.unit}</span>
                      </span>
                    </label>
                  );
                })}
                <textarea className="w-full rounded-lg border border-[#DCD1BA] p-2 text-[14px] h-24" value={draft.rationale} data-testid="rationale"
                  onChange={(e) => setDraft({ ...draft, rationale: e.target.value })} placeholder="Lý do, cách chạy thử đối chứng, tiêu chí đạt" />
                <div className="flex items-center justify-between gap-2">
                  <select className="rounded-lg border border-[#DCD1BA] px-2 py-1.5 text-[14px]" value={author} onChange={(e) => setAuthor(e.target.value)} data-testid="author">
                    {authors.map((a) => <option key={a}>{a}</option>)}
                  </select>
                  <div className="flex gap-2">
                    <button className="btn-ghost text-[14px]" onClick={() => setDraft(null)}>Hủy</button>
                    <button className="btn !py-1.5 text-[14px]" disabled={busy} onClick={propose} data-testid="propose-btn">Gửi chuyên gia duyệt</button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="card" data-testid="pending">
            <div className="label">Chờ chuyên gia duyệt ({pending.length})</div>
            {!pending.length && <p className="text-[14.5px] text-mute mt-2">Không có đề xuất nào đang chờ.</p>}
            {pending.map((p) => {
              const cur = byCode[p.code];
              const v = review[p.id] ?? { reviewer: reviewers[0], note: "" };
              return (
                <div key={p.id} className="mt-3 rounded-xl border border-[#E3DACA] p-3" data-testid={`pending-${p.code}`}>
                  <div className="font-semibold">{p.code} v{p.version} <span className="text-mute font-normal text-[13px]">· {p.author} · {fmtTs(p.ts)}</span></div>
                  <ul className="text-[14px] mt-1">
                    {p.params.filter((x) => cur?.params.find((c) => c.key === x.key)?.value !== x.value).map((x) => (
                      <li key={x.key}>{x.label}: <span className="num">{cur?.params.find((c) => c.key === x.key)?.value} → <b>{x.value}</b> {x.unit}</span></li>
                    ))}
                  </ul>
                  <p className="text-[13.5px] text-[#3E4743] mt-1">{p.rationale}</p>
                  <div className="flex gap-2 mt-2 items-center">
                    <select className="rounded-lg border border-[#DCD1BA] px-2 py-1 text-[13px]" value={v.reviewer} onChange={(e) => setReview({ ...review, [p.id]: { ...v, reviewer: e.target.value } })}>
                      {reviewers.map((r) => <option key={r}>{r}</option>)}
                    </select>
                    <input className="flex-1 rounded-lg border border-[#DCD1BA] px-2 py-1 text-[13px]" placeholder="Ghi chú duyệt / lý do từ chối" value={v.note}
                      onChange={(e) => setReview({ ...review, [p.id]: { ...v, note: e.target.value } })} data-testid={`review-note-${p.code}`} />
                  </div>
                  <div className="flex gap-2 mt-2 justify-end">
                    <button className="btn-ghost text-[13px]" disabled={busy} onClick={() => decide(p.id, "reject")} data-testid={`reject-${p.code}`}>Từ chối</button>
                    <button className="btn !py-1 text-[13px]" disabled={busy} onClick={() => decide(p.id, "approve")} data-testid={`approve-${p.code}`}>Duyệt & ban hành</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="label">Thư viện công thức đang ban hành · xơ lá dứa</div>
        <div className="grid grid-cols-3 gap-4 mt-3">
          {recipes.map((r) => (
            <div key={r.code} className="rounded-xl border border-[#E3DACA] p-4" data-testid={`recipe-${r.code}`}>
              <div className="flex justify-between items-baseline">
                <div className="font-semibold">{stageLabel[r.stage]} · cấp {r.grade_group}</div>
                <span className="mono text-[12px]" data-testid={`recipe-version-${r.code}`}>{r.code} · v{r.version}</span>
              </div>
              <table className="w-full text-[14px] mt-2"><tbody>
                {r.params.map((p) => <tr key={p.key}><td className="text-mute py-0.5">{p.label}</td><td className="text-right num font-semibold">{p.value} {p.unit}</td></tr>)}
              </tbody></table>
              <div className="text-[12.5px] text-mute mt-2">Duyệt: {r.reviewer} · {fmtTs(r.ts)}</div>
              <button className="text-[13.5px] font-semibold underline mt-2" onClick={() => startDraft(r.code)} disabled={pending.some((p) => p.code === r.code)}>
                {pending.some((p) => p.code === r.code) ? "Đang có đề xuất chờ duyệt" : "Đề xuất phiên bản mới"}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="label">Nhật ký phiên bản (chỉ thêm, không sửa)</div>
        <table className="data text-[14px] mt-2" data-testid="recipe-history">
          <thead><tr><th>Thời điểm</th><th>Công thức</th><th>Trạng thái</th><th>Người đề xuất</th><th>Người duyệt</th><th>Ghi chú</th></tr></thead>
          <tbody>
            {history.map((h) => (
              <tr key={h.id}>
                <td className="num">{fmtTs(h.ts)}</td><td className="num">{h.code} v{h.version}</td>
                <td><span className={`chip ${h.status === "approved" ? "chip-ok" : h.status === "rejected" ? "chip-alert" : "chip-warn"}`}>{h.status === "approved" ? "Ban hành" : h.status === "rejected" ? "Từ chối" : "Chờ duyệt"}</span></td>
                <td>{h.author}</td><td>{h.reviewer ?? "–"}</td><td className="text-[13px]">{h.review_note ?? h.rationale}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
