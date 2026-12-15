"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AiBadge } from "./AiBadge";
import { checkPrice, recommendPrice, PRICE_POLICY } from "@/lib/ai/sales";
import type { DraftResult } from "@/lib/ai/offer";

export type ProspectLite = {
  code: string; name: string; segment: string; region: string; stage: string; stageKey: string; est: number; dm: string;
  action: string; why: string; urgent: boolean; draftable: boolean; score: number; daysSince: number;
};
type Ok = Extract<DraftResult, { ok: true }>;
const fmt = (x: number) => Math.round(x).toLocaleString("vi-VN");

export function SalesStudio({ prospects, priorities, cans }: { prospects: ProspectLite[]; priorities: string[]; cans: { code: string; kg: number }[] }) {
  const router = useRouter();
  const byCode = useMemo(() => new Map(prospects.map((p) => [p.code, p])), [prospects]);
  const [sel, setSel] = useState<string>(priorities[0] ?? prospects[0]?.code);
  const p = byCode.get(sel)!;
  const [t, setT] = useState<number>(p.est);
  const [price, setPrice] = useState<number>(recommendPrice(p.est));
  const [lang, setLang] = useState<"vi" | "en">("vi");
  const [picked, setPicked] = useState<string[]>(cans.slice(0, 2).map((c) => c.code));
  const [override, setOverride] = useState("");
  const [busy, setBusy] = useState<"" | "draft" | "approve" | "contract">("");
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<Ok | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [approver, setApprover] = useState("Giám đốc kinh doanh (demo)");

  const check = checkPrice(price, t);
  const choose = (code: string) => {
    const np = byCode.get(code)!;
    setSel(code); setT(np.est); setPrice(recommendPrice(np.est)); setRes(null); setDone(null); setErr(null); setOverride("");
  };

  async function post(url: string, payload: unknown) {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error + (data.flags ? ": " + data.flags.map((f: { message: string }) => f.message).join("; ") : ""));
    return data;
  }
  async function draft() {
    setBusy("draft"); setErr(null); setDone(null);
    try {
      const d = (await post("/api/sales/draft", { prospect: sel, cans: picked, price, tPerYear: t, lang, overrideReason: override || undefined })) as Ok;
      setRes(d); setSubject(d.draft.subject); setBody(d.draft.body);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(""); }
  }
  async function approve() {
    if (!res) return;
    setBusy("approve"); setErr(null);
    try {
      const d = await post("/api/sales/approve", { offerId: res.offerId, approver, subject, body });
      setDone(`Đã duyệt ${d.code} và ghi vào phễu bán hàng, nhật ký kiểm toán.`);
      router.refresh();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(""); }
  }
  async function contract() {
    setBusy("contract"); setErr(null);
    try {
      await post("/api/sales/contract", { prospect: sel, price, tPerYear: t, approver });
      setDone(`Đã ghi nhận hợp đồng khung với ${p.name}: ${t} t/năm, ${fmt(price)} đ/kg.`);
      router.refresh();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(""); }
  }

  return (
    <div className="grid grid-cols-[400px_1fr] gap-5">
      <div className="card !p-0">
        <div className="px-5 pt-4 pb-2 flex items-center justify-between">
          <div className="label">Việc nên làm tiếp – xếp theo ưu tiên</div>
          <span className="text-xs text-[#5B6560]">luật v0, có thể kiểm toán</span>
        </div>
        <ol className="divide-y divide-[#EEEAE0]" data-testid="priority-list">
          {priorities.map((code, i) => {
            const x = byCode.get(code)!;
            return (
              <li key={code}>
                <button onClick={() => choose(code)} data-testid={`prio-${code}`}
                  className={`w-full text-left px-5 py-3 hover:bg-cream ${sel === code ? "bg-sage/60" : ""}`}>
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 shrink-0 rounded-full bg-forest text-gold text-sm font-bold grid place-items-center">{i + 1}</span>
                    <div className="min-w-0">
                      <div className="font-semibold text-forest truncate">{x.name}</div>
                      <div className="text-xs text-[#5B6560]">{x.stage} · ~{x.est} t/năm · {x.dm}</div>
                      <div className="text-[15px] mt-1">{x.urgent && <span className="chip chip-alert !py-0 mr-1">gấp</span>}{x.action}</div>
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="card" data-testid="studio">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="label text-leaf">Soạn thư cho</div>
            <div className="text-2xl font-bold text-forest" data-testid="studio-prospect">{p.name}</div>
            <div className="text-[#4A524E]">{p.segment} · {p.region} · người quyết định: <b>{p.dm}</b></div>
            <div className="mt-2 text-[15px] bg-cream rounded-lg px-3 py-2"><b>Gợi ý:</b> {p.action}. <span className="text-[#5B6560]">{p.why}</span></div>
          </div>
          <select value={sel} onChange={(e) => choose(e.target.value)} className="border border-[#CFCABB] rounded-lg px-2 py-1.5 bg-white max-w-[220px]" data-testid="prospect-select">
            {prospects.map((x) => <option key={x.code} value={x.code}>{x.code} · {x.stage}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-4">
          <label className="block">
            <div className="label">Sản lượng (t/năm)</div>
            <input type="number" min={1} max={600} value={t} onChange={(e) => setT(Math.max(1, Number(e.target.value) || 1))} className="mt-1 w-full border border-[#CFCABB] rounded-lg px-3 py-2 num" data-testid="t-input" />
          </label>
          <label className="block col-span-2">
            <div className="label flex justify-between"><span>Giá chào (đ/kg)</span><span className="num normal-case">khuyến nghị {fmt(recommendPrice(t))}</span></div>
            <div className="flex items-center gap-3 mt-1">
              <input type="range" min={290_000} max={350_000} step={1000} value={price} onChange={(e) => setPrice(Number(e.target.value))} data-testid="price-slider" />
              <span className="num font-bold text-forest text-lg w-[90px] text-right" data-testid="price-value">{fmt(price)}</span>
            </div>
          </label>
        </div>
        <div className={`mt-2 chip ${check.level === "ok" ? "chip-ok" : check.level === "warn" ? "chip-warn" : "chip-alert"}`} data-testid="price-check">
          {check.message} Số dư đảm phí ≈ {fmt(check.margin)} đ/kg.
        </div>
        {check.level === "block" && (
          <input value={override} onChange={(e) => setOverride(e.target.value)} placeholder="Lý do giám đốc duyệt giá dưới ngưỡng (≥10 ký tự)"
            className="mt-2 w-full border border-alert rounded-lg px-3 py-2" data-testid="override-input" />
        )}

        <div className="flex flex-wrap items-center gap-4 mt-4">
          <div>
            <div className="label">Lô gửi kèm (thùng trong kho)</div>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {cans.map((c) => (
                <button key={c.code} onClick={() => setPicked((x) => x.includes(c.code) ? x.filter((y) => y !== c.code) : [...x, c.code].slice(-4))}
                  className={`chip font-mono ${picked.includes(c.code) ? "chip-ok" : "chip-muted"}`}>{c.code}</button>
              ))}
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="flex rounded-lg border border-[#CFCABB] overflow-hidden text-sm">
              {(["vi", "en"] as const).map((l) => <button key={l} onClick={() => setLang(l)} className={`px-3 py-1.5 ${lang === l ? "bg-forest text-white" : "bg-white"}`}>{l === "vi" ? "Tiếng Việt" : "English"}</button>)}
            </div>
            <button className="btn" onClick={draft} disabled={!!busy || !p.draftable && p.stageKey !== "offer"} data-testid="draft-btn">
              {busy === "draft" ? "AI đang soạn…" : "✦ AI soạn thư"}
            </button>
          </div>
        </div>
        {!p.draftable && <p className="text-sm text-[#5B6560] mt-2">Giai đoạn này chưa cần thư (chờ phản hồi hoặc đã đóng).</p>}
        {err && <div className="chip chip-alert mt-3" data-testid="studio-error">{err}</div>}

        {res && (
          <div className="mt-5 border-t border-[#E3DFD3] pt-4" data-testid="draft">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="label">Bản nháp {res.code}</span>
              <AiBadge mode={res.mode} testId="draft-mode" />
              <span className="chip chip-muted">{res.purpose === "offer" ? "Thư chào giá" : "Thư theo dõi"}</span>
              {res.note && <span className="chip chip-warn">{res.note}</span>}
              {res.flags.map((f) => <span key={f.rule} className={`chip ${f.level === "block" ? "chip-alert" : "chip-warn"}`} data-testid="draft-flag">⚠ {f.message}</span>)}
            </div>
            <div className="grid grid-cols-[1fr_300px] gap-4">
              <div>
                <input value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full font-semibold border border-[#CFCABB] rounded-lg px-3 py-2" data-testid="draft-subject" />
                <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={13} className="w-full mt-2 border border-[#CFCABB] rounded-lg px-3 py-2 text-[15px] leading-relaxed" data-testid="draft-body" />
                <div className="text-xs text-[#5B6560] mt-1">Bạn có thể sửa trực tiếp. Rào chắn kiểm tra lại khi duyệt.</div>
              </div>
              <div className="space-y-3">
                <div>
                  <div className="label">Bảng thông số (hệ thống điền, không qua AI)</div>
                  <dl className="text-sm mt-1 space-y-1" data-testid="datasheet">
                    {res.datasheet.map((r) => <div key={r.label}><dt className="text-[#5B6560]">{r.label}</dt><dd>{r.value}</dd></div>)}
                  </dl>
                </div>
                <div>
                  <div className="label">Ý chính khi gọi điện</div>
                  <ul className="text-sm list-disc pl-4 mt-1">{res.draft.talking_points.map((x) => <li key={x}>{x}</li>)}</ul>
                </div>
                <div className="text-sm"><span className="label">Bước tiếp theo</span><div>{res.draft.next_step}</div></div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-4 bg-cream rounded-xl px-4 py-3">
              <span className="text-sm">Người duyệt</span>
              <input value={approver} onChange={(e) => setApprover(e.target.value)} className="border border-[#CFCABB] rounded-lg px-3 py-1.5 bg-white" />
              <button className="btn" onClick={approve} disabled={!!busy || !!done} data-testid="approve-btn">{busy === "approve" ? "Đang ghi…" : "Duyệt & ghi nhật ký"}</button>
              {res.purpose === "offer" && done?.startsWith("Đã duyệt") && (
                <button className="btn btn-ghost" onClick={contract} disabled={!!busy} data-testid="contract-btn">Khách đã ký – ghi nhận hợp đồng khung</button>
              )}
            </div>
          </div>
        )}
        {done && <div className="chip chip-ok mt-3" data-testid="studio-done">{done}</div>}
        <p className="text-xs text-[#5B6560] mt-4">Chính sách giá: niêm yết {fmt(PRICE_POLICY.list)} đ/kg; giảm 2% từ 100 t/năm, 4% từ 200 t/năm (giả định); không bao giờ dưới {fmt(PRICE_POLICY.floor)} đ/kg nếu không có giám đốc duyệt.</p>
      </div>
    </div>
  );
}
