"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { JourneyData } from "@/lib/journey";
import { vnd, pct } from "@/lib/calc/format";

type Mode = "self" | "buy";

/** Thác nước số dư đảm phí 1 kg cúi: số lấy từ kpiTree (lib/calc/kpi.ts), giống cây KPI ở /dieu-hanh. */
export function Economics({ e }: { e: JourneyData["economics"] }) {
  const [mode, setMode] = useState<Mode>("self");
  const root = useRef<HTMLDivElement>(null);
  const gmRef = useRef<HTMLSpanElement>(null);
  const cur = e[mode];
  const top = cur.rows[0].value + cur.rows[1].value;

  // Vị trí từng thanh: bắt đầu/kết thúc theo tổng chạy
  let run = 0;
  const bars = cur.rows.map((r) => {
    let a: number, b: number;
    if (r.kind === "total") { a = 0; b = r.value; }
    else { a = run; b = run + r.value; run = b; }
    return { ...r, lo: Math.min(a, b) / top, hi: Math.max(a, b) / top };
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.querySelectorAll<HTMLElement>("[data-bar]").forEach((b, i) => {
      gsap.to(b, { bottom: `${Number(b.dataset.lo) * 100}%`, height: `${(Number(b.dataset.hi) - Number(b.dataset.lo)) * 100}%`, duration: reduced ? 0 : 0.9, delay: reduced ? 0 : i * 0.05, ease: "expo.out" });
    });
    const o = { v: Number(gmRef.current?.dataset.from ?? cur.gm) };
    gsap.to(o, { v: cur.gm, duration: reduced ? 0 : 1, ease: "power3.out", onUpdate: () => { if (gmRef.current) gmRef.current.textContent = vnd(Math.round(o.v)); } });
    if (gmRef.current) gmRef.current.dataset.from = String(cur.gm);
  }, [mode, cur.gm]);

  const ratio = e.self.gm / e.buy.gm;
  return (
    <div ref={root} className="grid lg:grid-cols-[1fr_1.15fr] gap-12 items-end" data-testid="economics">
      <div>
        <div className="flex gap-1 p-1 rounded-full border border-[#CDBFA2] w-fit" role="tablist" aria-label="Nguồn xơ thô">
          {([["self", `Tự làm ${vnd(e.self.share * 100)}% xơ thô`], ["buy", "Mua 100% xơ thô"]] as [Mode, string][]).map(([m, label]) => (
            <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} data-testid={`econ-${m}`}
              className={`px-4 py-2 rounded-full text-[14.5px] font-medium transition-colors duration-300 ${mode === m ? "bg-forest text-paper" : "text-forest hover:bg-forest/5"}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="mt-10">
          <div className="kicker text-mute">Số dư đảm phí trên 1 kg cúi</div>
          <div className="display text-forest text-[clamp(72px,10vw,152px)] num mt-2 leading-[.85]">
            <span ref={gmRef} data-testid="econ-gm">{vnd(cur.gm)}</span><span className="text-[.32em] ml-2 align-top">đ</span>
          </div>
          <div className="mt-4 text-[17px] text-[#3E4743] max-w-md">
            {mode === "self"
              ? <>Tỷ lệ số dư đảm phí <b className="num">{pct(cur.pct)}</b>. Gấp <b className="num">{vnd(ratio, 1)} lần</b> phương án chỉ mua xơ thô – vì xơ thô tự tách ước {vnd(e.rawSelf)} đ/kg thay vì {vnd(e.rawBuy)} đ/kg <span className="text-mute">(giả định – cần kiểm chứng)</span>.</>
              : <>Tỷ lệ số dư đảm phí chỉ <b className="num">{pct(cur.pct)}</b>. Xơ thô mua ngoài {vnd(e.rawBuy)} đ/kg, cộng hao hụt, chiếm <b className="num">{pct(e.rawShareOfVc, 1)}</b> chi phí biến đổi trong bảng tính của tác giả – một biến động nhỏ của giá xơ thô là mất lãi.</>}
          </div>
        </div>
      </div>
      <div>
        <div className="relative h-[360px] border-b border-[#BDB097]" aria-label="Biểu đồ thác nước số dư đảm phí">
          {[0.25, 0.5, 0.75, 1].map((g) => <div key={g} className="absolute left-0 right-0 border-t border-dashed border-[#D7CCB4]" style={{ bottom: `${g * 100}%` }} />)}
          <div className="absolute inset-0 grid grid-cols-6 gap-3 px-1">
            {bars.map((b) => (
              <div key={b.key} className="relative">
                <div data-bar data-lo={b.lo} data-hi={b.hi} data-testid={`bar-${b.key}`}
                  className={`absolute left-0 right-0 rounded-t-[6px] ${b.kind === "in" ? "bg-moss" : b.kind === "out" ? "bg-[#C9B68E]" : "bg-gold"}`}
                  style={{ bottom: 0, height: 0 }} />
                <div className="absolute left-0 right-0 text-center mono text-[11.5px] text-forest num" style={{ bottom: `calc(${b.hi * 100}% + 6px)` }}>
                  {b.kind === "out" ? "−" : ""}{vnd(Math.abs(b.value))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-6 gap-3 px-1 mt-3">
          {bars.map((b) => <div key={b.key} className="text-[12.5px] leading-tight text-[#4A524E] text-center">{b.label}</div>)}
        </div>
        <p className="mono text-[11px] text-mute mt-5">Nguồn: model/financial_model.py (thông số 2030); bảng tính hòa vốn VietFiber [3]. Đơn vị: đ/kg cúi.</p>
      </div>
    </div>
  );
}
