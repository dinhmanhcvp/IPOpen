"use client";
import { useMemo, useState } from "react";
import { LineChart } from "@/components/charts";
import { cashPlan, cashReleased, DEFAULT_TERMS, FUNDING, MODEL_WC_MONTHS, prevBasis, workingCapital, yearBasis, type CashTerms } from "@/lib/calc/cash";
import { ty, vnd } from "@/lib/calc/format";

const SCEN = [
  { y: 2027, t: "2027 · thí điểm gia công", note: "Mở dây chuyền từ kho và công nợ bằng 0." },
  { y: 2028, t: "2028 · nhà máy riêng, 60% công suất", note: "Tăng từ mức 2027 lên mức 2028." },
  { y: 2030, t: "2030 · 90% công suất", note: "Tăng từ mức 2029 lên mức 2030." },
] as const;

export function CashPlanner() {
  const [year, setYear] = useState<number>(2028);
  const [terms, setTerms] = useState<CashTerms>(DEFAULT_TERMS);
  const r = useMemo(() => {
    const b = yearBasis(year), p = prevBasis(year);
    const wc = workingCapital(b, terms), wc0 = workingCapital(b, DEFAULT_TERMS);
    const plan = cashPlan(b, terms, p), base = cashPlan(b, DEFAULT_TERMS, p);
    return { b, wc, wc0, plan, base };
  }, [year, terms]);
  const scen = SCEN.find((s) => s.y === year)!;
  const need = -r.plan.trough;
  const set = (k: keyof CashTerms) => (e: React.ChangeEvent<HTMLInputElement>) => setTerms({ ...terms, [k]: Number(e.target.value) });
  const deltaMonths = r.wc0.months - r.wc.months;
  const freed = cashReleased(r.b, deltaMonths);
  const level = need <= FUNDING.creditLine ? "ok" : "warn";
  return (
    <div className="grid grid-cols-[340px_1fr] gap-5" data-testid="cash-planner">
      <div className="card space-y-5">
        <div>
          <div className="label">Tình huống</div>
          <div className="flex flex-col gap-2 mt-2">
            {SCEN.map((s) => (
              <button key={s.y} onClick={() => setYear(s.y)} data-testid={`cash-year-${s.y}`}
                className={`text-left rounded-xl px-3 py-2 border text-[15px] ${s.y === year ? "bg-forest text-cream border-forest" : "border-[#DCD1BA] hover:bg-linen"}`}>{s.t}</button>
            ))}
          </div>
          <p className="text-[13px] text-mute mt-2">{scen.note}</p>
        </div>
        {([
          ["stockDays", "Tồn kho (xơ thô + cúi)", "ngày"],
          ["arDays", "Khách trả sau", "ngày"],
          ["apDays", "Trả nhà cung cấp xơ mua ngoài, dịch vụ", "ngày"],
        ] as const).map(([k, l, u]) => (
          <label key={k} className="block">
            <div className="flex justify-between text-[14px]"><span>{l}</span><b className="num">{terms[k]} {u}</b></div>
            <input type="range" min={0} max={60} step={5} value={terms[k]} onChange={set(k)} className="w-full accent-[#12352B]" data-testid={`cash-${k}`} />
          </label>
        ))}
        <button className="btn-ghost text-[14px]" onClick={() => setTerms(DEFAULT_TERMS)}>↺ Về điều khoản giả định</button>
        <p className="text-[12.5px] text-mute leading-snug">Điều khoản mặc định 30/30/30 ngày là <b>giả định – cần kiểm chứng</b> với khách và nhà cung cấp. Tiền lá cho nông dân vẫn trả trong 24 giờ, không mua chịu.</p>
      </div>

      <div className="space-y-5">
        <div className="grid grid-cols-4 gap-4">
          <div className="card">
            <div className="label">Tiền phải ứng thêm (đáy)</div>
            <div className="text-3xl font-bold num mt-1" data-testid="cash-need">{ty(need)} tỷ</div>
            <div className="text-[13px] text-mute">thấp nhất ở tuần {r.plan.troughWeek}</div>
          </div>
          <div className="card">
            <div className="label">Tiền khách về từ</div>
            <div className="text-3xl font-bold num mt-1" data-testid="cash-first-in">tuần {r.plan.firstInWeek || "> 13"}</div>
            <div className="text-[13px] text-mute">= tồn kho + phải thu</div>
          </div>
          <div className="card">
            <div className="label">VLĐ ổn định năm {year}</div>
            <div className="text-3xl font-bold num mt-1" data-testid="cash-wc-months">{vnd(r.wc.months, 2)} tháng</div>
            <div className="text-[13px] text-mute">{ty(r.wc.trieu)} tỷ · mô hình dùng {vnd(MODEL_WC_MONTHS, 1)} tháng ({ty(r.b.modelWc)} tỷ)</div>
          </div>
          <div className={`card ${freed > 0 ? "border-leaf" : freed < 0 ? "border-ochre" : ""}`}>
            <div className="label">So với điều khoản giả định</div>
            <div className="text-3xl font-bold num mt-1" data-testid="cash-freed">{freed >= 0 ? "+" : "−"}{ty(Math.abs(freed))} tỷ</div>
            <div className="text-[13px] text-mute">{freed >= 0 ? "tiền mặt được giải phóng" : "tiền mặt bị giam thêm"} ({vnd(Math.abs(deltaMonths), 2)} tháng biến phí)</div>
          </div>
        </div>

        <div className="card">
          <div className="flex justify-between items-baseline">
            <div className="label">Tiền mặt lũy kế phải ứng thêm, 13 tuần (tỷ đồng)</div>
            <span className={`chip ${level === "ok" ? "chip-ok" : "chip-warn"}`} data-testid="cash-verdict">
              {level === "ok" ? `Nằm trong hạn mức tín dụng ${ty(FUNDING.creditLine)} tỷ (đề xuất)` : `Vượt hạn mức ${ty(FUNDING.creditLine)} tỷ ${ty(need - FUNDING.creditLine)} tỷ`}
            </span>
          </div>
          <LineChart title="Tiền mặt lũy kế 13 tuần"
            series={[
              { name: "Điều khoản đang chọn", color: "#12352B", points: [[0, 0], ...r.plan.weeks.map((w) => [w.week, w.cum / 1000] as [number, number])] },
              { name: "Giả định 30/30/30", color: "#B97A12", dashed: true, points: [[0, 0], ...r.base.weeks.map((w) => [w.week, w.cum / 1000] as [number, number])] },
            ]}
            refs={[
              { y: -FUNDING.pilotWc / 1000, label: "VLĐ thí điểm 2,5 tỷ", color: "#5B6560" },
              { y: -FUNDING.creditLine / 1000, label: `Hạn mức tín dụng ${ty(FUNDING.creditLine)} tỷ (đề xuất)`, color: "#9B2C2C" },
            ]}
            xTicks={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]} xFormat={(v) => (v === 0 ? "T0" : `T${v}`)} yFormat={(v) => vnd(v, 1)} yMax={0.5} />
          <p className="text-[13px] text-mute mt-2">Mỗi ngày dây chuyền chạy, tiền lá, công trạm, điện đi ra ngay; tiền bán hàng chỉ về sau thời gian tồn kho + phải thu. Đường đi xuống tới khi tiền khách bắt đầu về, rồi đi lên theo số dư đảm phí trừ định phí ({ty(r.plan.steadyWeeklyNet, 2)} tỷ/tuần ở mức {year}).</p>
        </div>

        <div className="card">
          <div className="label mb-2">Dòng tiền theo tuần (triệu đồng)</div>
          <table className="data text-[14px]" data-testid="cash-table">
            <thead><tr><th>Tuần</th><th className="r">Thu từ khách</th><th className="r">Trả ngay (lá, trạm, điện)</th><th className="r">Trả sau (xơ mua, dịch vụ)</th><th className="r">Định phí</th><th className="r">Ròng tăng thêm</th><th className="r">Lũy kế</th></tr></thead>
            <tbody>
              {r.plan.weeks.map((w) => (
                <tr key={w.week} className={w.week === r.plan.troughWeek ? "font-semibold bg-[#FFF8E6]" : ""}>
                  <td>T{w.week}</td><td className="r num">{vnd(w.cashIn)}</td><td className="r num">{vnd(w.payNow)}</td><td className="r num">{vnd(w.payLater)}</td>
                  <td className="r num">{vnd(w.fixed)}</td><td className="r num">{vnd(w.net)}</td><td className="r num">{vnd(w.cum)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[12.5px] text-mute mt-2">Từ năm 2028, các cột thu/chi là mức tuyệt đối của năm đang xem; cột "ròng tăng thêm" đã trừ dòng tiền đều của năm trước, nên lũy kế chỉ đo phần phải ứng thêm khi tăng quy mô.</p>
        </div>
      </div>
    </div>
  );
}
