"use client";
import { useMemo, useState } from "react";
import { defaultParams, kpiTree, type KpiParams } from "@/lib/calc/kpi";
import { run } from "@/lib/calc/finance";
import { THRESHOLDS } from "@/lib/calc/constants";
import { vnd, pct, ty } from "@/lib/calc/format";

type Year = 2027 | 2028 | 2029 | 2030 | 2031;
type State = KpiParams & { util: number };
const PLAN_SELF: Record<Year, number> = { 2027: 0.5, 2028: 0.5, 2029: 0.6, 2030: 0.6, 2031: 0.6 };

const lvlColor = { ok: "border-ok/50 bg-[#F1F8F4]", warn: "border-warn/60 bg-[#FDF6E7]", alert: "border-alert/60 bg-[#FDF0EE]" } as const;
type Lvl = keyof typeof lvlColor;

function Node({ title, value, sub, lvl = "ok", big, testid }: { title: string; value: string; sub?: string; lvl?: Lvl; big?: boolean; testid?: string }) {
  return (
    <div className={`rounded-xl border-2 px-4 py-3 ${lvlColor[lvl]}`} data-testid={testid}>
      <div className="text-[13px] font-semibold text-[#4A524E]">{title}</div>
      <div className={`${big ? "text-4xl" : "text-2xl"} font-bold num text-forest`}>{value}</div>
      {sub && <div className="text-xs text-[#5B6560] mt-0.5">{sub}</div>}
    </div>
  );
}

function Slider({ label, value, min, max, step, onChange, fmt, marks = [], testid }: {
  label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; fmt: (v: number) => string; marks?: { v: number; t: string; c: string; row?: number }[]; testid?: string;
}) {
  return (
    <label className="block">
      <div className="flex justify-between text-[15px]"><span className="font-semibold">{label}</span><span className="num font-bold text-forest">{fmt(value)}</span></div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} data-testid={testid} aria-label={label} />
      <div className={`relative ${marks.some((m) => m.row) ? "h-8" : "h-4"} text-[11px]`}>
        {marks.map((m) => <span key={m.t} className="absolute -translate-x-1/2 whitespace-nowrap font-semibold" style={{ left: `${((m.v - min) / (max - min)) * 100}%`, top: (m.row ?? 0) * 15, color: m.c }}>▲ {m.t}</span>)}
      </div>
    </label>
  );
}

function FcfBars({ years, scale }: { years: { y: number; v: number; cum: number }[]; scale: number }) {
  const W = 900, H = 200, mid = 95, half = 80, bw = 70;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" data-testid="fcf" role="img" aria-label="Dòng tiền tự do">
      <line x1={0} x2={W} y1={mid} y2={mid} stroke="#CFCABB" />
      {years.map((d, i) => {
        const cx = (W / years.length) * (i + 0.5), h = (Math.abs(d.v) / scale) * half;
        return (
          <g key={d.y}>
            <rect x={cx - bw / 2} y={d.v >= 0 ? mid - h : mid} width={bw} height={Math.max(1, h)} rx={4} fill={d.v >= 0 ? "#2E6B57" : "#B42318"} />
            <text x={cx} y={d.v >= 0 ? mid - h - 6 : mid + h + 16} textAnchor="middle" fontSize={15} fontWeight={700} fill="#17201C">{vnd(d.v)}</text>
            <text x={cx} y={H - 4} textAnchor="middle" fontSize={13} fill="#5B6560">{d.y} · lũy kế {vnd(d.cum)}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function KpiDashboard({ actual }: { actual: { price: number; rawSelf: number; rawBuy: number; selfShare: number; loss: number } }) {
  const [year, setYear] = useState<Year>(2030);
  const init = (y: Year): State => ({ ...defaultParams(y), util: 1 });
  const [s, setS] = useState<State>(init(2030));
  const set = (k: keyof State) => (v: number) => setS((p) => ({ ...p, [k]: v }));
  const tree = kpiTree(s);
  const fin = useMemo(() => run({ price: s.price, rawSelf: s.rawSelf, rawBuy: s.rawBuy, utilMult: s.util, loss: s.loss, selfShareMult: s.selfShare / PLAN_SELF[year] }), [s, year]);
  const base = useMemo(() => run(), []);
  const planGm = kpiTree(defaultParams(year)).grossMargin;
  const T = THRESHOLDS;
  const lv = {
    price: (s.price < T.priceFloor ? "alert" : "ok") as Lvl,
    rawSelf: (s.rawSelf > T.rawSelfSafe ? "alert" : s.rawSelf > T.rawSelfMilestone ? "warn" : "ok") as Lvl,
    selfShare: (PLAN_SELF[year] - s.selfShare > T.selfShareGap + 1e-9 ? "warn" : "ok") as Lvl,
    loss: (s.loss > T.lossMax + 1e-9 ? "warn" : "ok") as Lvl,
    util: (s.util < T.volumeMinShare ? "alert" : "ok") as Lvl,
  };
  const gmLvl: Lvl = fin.npv < 0 ? "alert" : tree.grossMargin < planGm - 1 ? "warn" : "ok";
  const preset = (name: string) => {
    const b = init(year);
    const map: Record<string, Partial<State>> = {
      "Kế hoạch": {}, "Giá −10%": { price: 304_200 }, "Xơ thô 200k": { rawSelf: 200_000 }, "Giá −5% & xơ 200k": { price: 321_100, rawSelf: 200_000 },
      "Chỉ mua xơ thô": { rawSelf: 260_000 }, "Sản lượng 80%": { util: 0.8 },
      "Thực tế 8 tuần": { price: actual.price, rawSelf: actual.rawSelf, rawBuy: actual.rawBuy, selfShare: actual.selfShare, loss: actual.loss },
    };
    setS({ ...b, ...map[name] });
  };
  return (
    <div className="grid grid-cols-[380px_1fr] gap-5">
      <div className="card space-y-4 self-start" data-testid="sliders">
        <div className="flex items-center justify-between">
          <div className="label">Giả định</div>
          <select className="border rounded-lg px-2 py-1" value={year} data-testid="year"
            onChange={(e) => { const y = Number(e.target.value) as Year; setYear(y); setS(init(y)); }}>
            {[2027, 2028, 2029, 2030, 2031].map((y) => <option key={y} value={y}>Năm {y}</option>)}
          </select>
        </div>
        <Slider label="Giá bán cúi (đ/kg)" value={s.price} min={280_000} max={360_000} step={100} onChange={set("price")} fmt={(v) => vnd(v)} testid="s-price"
          marks={[{ v: T.priceFloor, t: "304.400 NPV=0", c: "#B42318" }, { v: 338_000, t: "338.000", c: "#2E6B57" }]} />
        <Slider label="Giá thành xơ thô tự làm (đ/kg)" value={s.rawSelf} min={130_000} max={270_000} step={500} onChange={set("rawSelf")} fmt={(v) => vnd(v)} testid="s-rawSelf"
          marks={[{ v: 170_000, t: "170k", c: "#2E6B57" }, { v: T.rawSelfMilestone, t: "200k H3", c: "#B7791F" }, { v: T.rawSelfSafe, t: "217,5k NPV=0", c: "#B42318", row: 1 }]} />
        <Slider label="Giá mua xơ thô (đ/kg)" value={s.rawBuy} min={220_000} max={300_000} step={500} onChange={set("rawBuy")} fmt={(v) => vnd(v)} testid="s-rawBuy" marks={[{ v: 260_000, t: "260k", c: "#2E6B57" }]} />
        <Slider label="Tỷ lệ xơ thô tự làm" value={s.selfShare} min={0} max={0.8} step={0.01} onChange={set("selfShare")} fmt={(v) => pct(v, 0)} testid="s-selfShare"
          marks={[{ v: PLAN_SELF[year], t: `KH ${pct(PLAN_SELF[year], 0)}`, c: "#2E6B57" }]} />
        <Slider label="Hao hụt (vào − ra)/ra" value={s.loss} min={0.12} max={0.26} step={0.005} onChange={set("loss")} fmt={(v) => pct(v)} testid="s-loss" marks={[{ v: 0.18, t: "18%", c: "#2E6B57" }]} />
        <Slider label="Sản lượng so kế hoạch" value={s.util} min={0.3} max={1.1} step={0.01} onChange={set("util")} fmt={(v) => pct(v, 0)} testid="s-util"
          marks={[{ v: T.volumeMinShare, t: "48% NPV=0", c: "#B42318" }, { v: 1, t: "KH", c: "#2E6B57" }]} />
        <div>
          <div className="label mb-1">Kịch bản phản biện</div>
          <div className="flex flex-wrap gap-1.5">
            {["Kế hoạch", "Thực tế 8 tuần", "Giá −10%", "Xơ thô 200k", "Giá −5% & xơ 200k", "Chỉ mua xơ thô", "Sản lượng 80%"].map((n) => (
              <button key={n} className="btn btn-ghost !py-1 !px-2.5 text-sm" onClick={() => preset(n)} data-testid={`preset-${n}`}>{n}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-5">
        <div className="grid grid-cols-4 gap-3">
          <Node title={`Số dư đảm phí/kg · ${year}`} value={`${vnd(tree.grossMargin)} đ`} sub={`${pct(tree.grossMarginPct)} doanh thu · KH ${vnd(planGm)} đ`} lvl={gmLvl} big testid="gm" />
          <Node title="NPV 5 năm (r = 12%)" value={`${ty(fin.npv)} tỷ`} sub={`Kế hoạch ${ty(base.npv)} tỷ`} lvl={fin.npv < 0 ? "alert" : "ok"} big testid="npv" />
          <Node title="IRR dự án" value={fin.irr === null ? "—" : pct(fin.irr)} sub={`Kế hoạch ${pct(base.irr!)}`} lvl={fin.irr === null || fin.irr < 0.12 ? "alert" : "ok"} big testid="irr" />
          <Node title="Hoàn vốn" value={fin.payback === null ? "> 5 năm" : `${vnd(fin.payback, 1)} năm`} sub={`Kế hoạch ${vnd(base.payback!, 1)} năm`} lvl={fin.payback === null ? "alert" : "ok"} big testid="payback" />
        </div>

        <div className="card">
          <div className="label mb-3">Cây KPI: số dư đảm phí/kg = giá bán + phế phẩm − xơ thô × (1 + hao hụt) − chế biến</div>
          <div className="grid grid-cols-3 gap-3 items-start">
            <div className="space-y-3">
              <Node title="Doanh thu/kg" value={vnd(tree.revenue)} sub="giá bán + phế phẩm 3.900" />
              <Node title="Giá bán" value={vnd(s.price)} sub="ngưỡng an toàn 304.400 (H1)" lvl={lv.price} testid="n-price" />
            </div>
            <div className="space-y-3">
              <Node title="Xơ thô gồm hao hụt/kg cúi" value={`− ${vnd(tree.rawWithLoss)}`} sub={`BQ ${vnd(tree.rawAvg)} × ${vnd(1 + s.loss, 3)}`} />
              <div className="grid grid-cols-2 gap-2">
                <Node title="Tự làm" value={vnd(s.rawSelf)} sub="mốc 200k · an toàn 217,5k" lvl={lv.rawSelf} testid="n-rawSelf" />
                <Node title="Mua ngoài" value={vnd(s.rawBuy)} />
                <Node title="Tỷ lệ tự làm" value={pct(s.selfShare, 0)} sub={`KH ${pct(PLAN_SELF[year], 0)}`} lvl={lv.selfShare} />
                <Node title="Hao hụt" value={pct(s.loss)} sub={`chi phí ${vnd(tree.lossCost)} đ/kg`} lvl={lv.loss} />
              </div>
            </div>
            <div className="space-y-3">
              <Node title="Chế biến/kg" value={`− ${vnd(tree.processing)}`} sub={year === 2027 ? "phí gia công VietFiber 47.000" : "nhà máy riêng 13.960 (gồm điện 5.021)"} />
              <Node title="Sản lượng" value={pct(s.util, 0)} sub="so kế hoạch · NPV = 0 ở 48%" lvl={lv.util} />
            </div>
          </div>
          <p className="text-xs text-[#5B6560] mt-3">Công thức và tham số giống <code>model/financial_model.py</code> (kiểm thử đối chiếu tự động). Giá thành xơ thô tự làm 170.000 đ/kg là giả định – cần kiểm chứng (H3).</p>
        </div>

        <div className="card">
          <div className="label mb-2">Dòng tiền tự do theo năm (triệu đồng)</div>
          <FcfBars years={fin.years.map((y, i) => ({ y: y.y, v: y.fcf, cum: fin.cum[i] }))} scale={Math.max(...fin.years.map((z) => Math.abs(z.fcf)), ...base.years.map((z) => Math.abs(z.fcf)))} />
        </div>
      </div>
    </div>
  );
}
