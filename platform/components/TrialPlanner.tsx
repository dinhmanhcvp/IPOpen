"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { suggestTrial } from "@/lib/trials";

type Sugg = ReturnType<typeof suggestTrial>;
type Cand = { code: string; name: string; segment: string; est: number };

export function TrialPlanner({ candidates, suggestions }: { candidates: Cand[]; suggestions: Record<string, Sugg> }) {
  const router = useRouter();
  const formFor = (code: string | undefined) => {
    const ss = suggestions[candidates.find((x) => x.code === code)?.segment ?? ""];
    return { blend: ss?.config?.blend ?? 20, ne: ss?.config?.ne ?? 30, partner: ss?.config?.partner ?? "bông", kg: 300, bale: ss?.bales[0]?.code ?? "", result: "pass" as "pass" | "fail", reason: "" };
  };
  const [pc, setPc] = useState(candidates[0]?.code ?? "");
  const [f, setF] = useState(() => formFor(candidates[0]?.code));
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  // Khách vừa ghi kết quả rời danh sách → chuyển sang khách kế tiếp, giữ thông báo.
  if (pc && !candidates.some((c) => c.code === pc) && candidates[0]) { setPc(candidates[0].code); setF(formFor(candidates[0].code)); }
  const cand = candidates.find((c) => c.code === pc);
  const s = cand ? suggestions[cand.segment] : null;
  if (!cand || !s) return <div className="card text-mute">{msg && <div data-testid="trial-msg">{msg.t}</div>}Không còn khách nào chờ chạy thử.</div>;
  const choose = (code: string) => { setPc(code); setMsg(null); setF(formFor(code)); };
  const submit = async () => {
    setBusy(true);
    try {
      const r = await fetch("/api/trials", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prospect: pc, ...f }) });
      const j = await r.json();
      if (!r.ok) { setMsg({ ok: false, t: j.error }); return; }
      setMsg({ ok: true, t: `Đã ghi ${j.code}. Phễu bán hàng và H2 cập nhật ngay.` });
      router.refresh();
    } finally { setBusy(false); }
  };
  const inp = "rounded-lg border border-[#DCD1BA] px-2 py-1 text-[14px]";
  return (
    <div className="grid grid-cols-[1fr_1fr] gap-5" data-testid="trial-planner">
      <div className="card">
        <div className="label">Chuẩn bị chạy thử cho khách mới · gợi ý theo luật</div>
        <select className={`${inp} mt-2 w-full`} value={pc} onChange={(e) => choose(e.target.value)} data-testid="trial-prospect">
          {candidates.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name} · {c.segment}</option>)}
        </select>
        <div className="mt-4 text-[15px]" data-testid="trial-suggestion">
          {s.config ? <p><b>Cấu hình gợi ý:</b> Ne {s.config.ne}, pha {s.config.blend}% xơ dứa với {s.config.partner} – đã đạt ở {s.n} lần ({s.config.refs.join(", ")}, {s.basis}).</p>
            : <p>Chưa có lần chạy thử đạt nào để làm căn cứ.</p>}
          <div className="label mt-4">Kiểm trước khi gửi mẫu (rút từ lần không đạt)</div>
          <ul className="mt-1 space-y-2">
            {s.checks.map((c) => <li key={c.label} className="text-[14.5px]"><b>{c.label}</b> ({c.from.join(", ")}): {c.check} <span className="text-mute">· {c.owner}</span> <a className="underline" href={c.link}>mở</a></li>)}
          </ul>
          <div className="label mt-4">Kiện mẫu đề xuất (tồn kho đạt QC, ẩm thấp nhất)</div>
          <ul className="mt-1 text-[14.5px] num">
            {s.bales.map((b) => <li key={b.code}>{b.code} · ẩm {b.moisture.toLocaleString("vi-VN")}% · tạp {b.trash.toLocaleString("vi-VN")}% · còn {Math.round(b.kg).toLocaleString("vi-VN")} kg</li>)}
          </ul>
        </div>
      </div>
      <div className="card">
        <div className="label">Ghi kết quả chạy thử của khách</div>
        {msg && <div className={`mt-2 text-[14.5px] ${msg.ok ? "text-[#1F6B45]" : "text-[#9B2C2C]"}`} data-testid={msg.ok ? "trial-msg" : "trial-error"}>{msg.t}</div>}
        <div className="grid grid-cols-2 gap-3 mt-3 text-[14px]">
          <label>Pha xơ dứa (%)<input className={`${inp} w-full`} type="number" value={f.blend} onChange={(e) => setF({ ...f, blend: Number(e.target.value) })} data-testid="trial-blend" /></label>
          <label>Chi số Ne<input className={`${inp} w-full`} type="number" value={f.ne} onChange={(e) => setF({ ...f, ne: Number(e.target.value) })} data-testid="trial-ne" /></label>
          <label>Xơ pha<select className={`${inp} w-full`} value={f.partner} onChange={(e) => setF({ ...f, partner: e.target.value })}><option>bông</option><option>modal</option><option>polyester tái chế</option></select></label>
          <label>Khối lượng mẫu (kg)<input className={`${inp} w-full`} type="number" value={f.kg} onChange={(e) => setF({ ...f, kg: Number(e.target.value) })} data-testid="trial-kg" /></label>
          <label className="col-span-2">Kiện lấy mẫu<input className={`${inp} w-full num`} value={f.bale} onChange={(e) => setF({ ...f, bale: e.target.value.toUpperCase() })} data-testid="trial-bale" /></label>
          <label>Kết quả<select className={`${inp} w-full`} value={f.result} onChange={(e) => setF({ ...f, result: e.target.value as "pass" | "fail" })} data-testid="trial-result"><option value="pass">Đạt</option><option value="fail">Không đạt</option></select></label>
          <label>Nguyên nhân / ghi chú<input className={`${inp} w-full`} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} data-testid="trial-reason" /></label>
        </div>
        <div className="flex justify-end mt-4"><button className="btn !py-1.5 text-[14px]" disabled={busy} onClick={submit} data-testid="trial-submit">Ghi kết quả</button></div>
        <p className="text-[12.5px] text-mute mt-3">Ghi thêm, không sửa: mỗi kết quả thành một sự kiện trong phễu bán hàng và một dòng nhật ký. Không đạt phải ghi nguyên nhân.</p>
      </div>
    </div>
  );
}
