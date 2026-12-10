"use client";
import { useState } from "react";

const n = (x: number, d = 0) => x.toLocaleString("vi-VN", { maximumFractionDigits: d, minimumFractionDigits: d });
type Self = { factoryKwhPerKg: number; stationKwhPerKg: number; perT: { transport: number } };

/** Kéo hệ số điện và tỷ lệ điện mặt trời tự dùng → kg CO₂/t của lô tự làm, so với 246. */
export function FootprintSlider({ self, gridEf, refKg }: { self: Self; gridEf: number; refKg: number }) {
  const [ef, setEf] = useState(gridEf);
  const [solar, setSolar] = useState(0);
  const [kwh, setKwh] = useState(Math.round((self.factoryKwhPerKg + self.stationKwhPerKg) * 100) / 100);
  const effEf = ef * (1 - solar / 100);
  const kg = kwh * 1000 * effEf + self.perT.transport;
  const ok = kg <= refKg;
  return (
    <div className="card" data-testid="footprint-slider">
      <div className="label">Thử điều kiện · lô tự làm</div>
      <div className="grid grid-cols-3 gap-5 mt-3 text-[14.5px]">
        <label>Hệ số lưới (kg CO₂/kWh) <b className="num">{n(ef, 2)}</b>
          <input type="range" min={0} max={0.9} step={0.01} value={ef} onChange={(e) => setEf(Number(e.target.value))} className="w-full" data-testid="ef-slider" /></label>
        <label>Điện mặt trời tự dùng <b className="num">{solar}%</b>
          <input type="range" min={0} max={100} step={5} value={solar} onChange={(e) => setSolar(Number(e.target.value))} className="w-full" data-testid="solar-slider" /></label>
        <label>Điện tiêu thụ (kWh/kg cúi) <b className="num">{n(kwh, 2)}</b>
          <input type="range" min={0.2} max={3.5} step={0.05} value={kwh} onChange={(e) => setKwh(Number(e.target.value))} className="w-full" data-testid="kwh-slider" /></label>
      </div>
      <div className="flex items-end gap-4 mt-4">
        <div className="text-4xl font-bold num" data-testid="footprint-result">{n(kg)}</div>
        <div className="text-[15px] pb-1">kg CO₂/t · {ok ? <span className="chip chip-ok">≤ {refKg} (số VietFiber–CCS)</span> : <span className="chip chip-warn">gấp {n(kg / refKg, 1)} lần {refKg}</span>}</div>
      </div>
      <p className="text-[13px] text-mute mt-2">Chỉ là phép tính: chưa có hợp đồng điện mặt trời hay số đo điện thật. Dùng để biết cần hỏi VietFiber/CCS điều gì.</p>
    </div>
  );
}

type Row = { coop: string; name: string; region: string; season: [string, string]; hits: { lat: number; lon: number; date: string; confidence: string }[]; hitsOutOfSeason: number; status: string; verdict: string };

export function BurnCheck() {
  const [csv, setCsv] = useState("");
  const [res, setRes] = useState<{ points: number; skipped: number; result: Row[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async (body: object) => {
    setBusy(true); setErr(null);
    try {
      const r = await fetch("/api/green/burn-check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) { setErr(j.error); setRes(null); } else setRes(j);
    } finally { setBusy(false); }
  };
  return (
    <div className="card" data-testid="burn-check">
      <div className="label">Đối chiếu điểm cháy vệ tinh (định dạng NASA FIRMS)</div>
      <p className="text-[14px] text-[#3E4743] mt-1">Dán CSV tải từ FIRMS (cột latitude, longitude, acq_date…) hoặc lấy trực tiếp nếu đã cài khóa FIRMS_MAP_KEY. Demo <b>không kèm dữ liệu cháy thật</b>.</p>
      <textarea className="w-full mt-2 rounded-lg border border-[#DCD1BA] p-2 text-[13px] mono h-28" value={csv} onChange={(e) => setCsv(e.target.value)}
        placeholder={"latitude,longitude,acq_date,confidence,frp\n20.15,105.90,2026-11-02,n,3.1"} data-testid="burn-csv" />
      <div className="flex gap-3 justify-end mt-2">
        <button className="btn btn-ghost !py-1.5 text-[14px]" disabled={busy} onClick={() => run({ source: "firms" })} data-testid="burn-firms">Lấy từ FIRMS</button>
        <button className="btn !py-1.5 text-[14px]" disabled={busy} onClick={() => run({ csv })} data-testid="burn-run">Đối chiếu</button>
      </div>
      {err && <div className="text-[14.5px] text-[#9B2C2C] mt-2" data-testid="burn-error">{err}</div>}
      {res && (
        <div className="mt-3" data-testid="burn-result">
          <div className="text-[13.5px] text-mute">{res.points} điểm hợp lệ{res.skipped ? `, bỏ ${res.skipped} dòng lỗi` : ""}</div>
          <ul className="mt-2 space-y-2 text-[15px]">
            {res.result.map((r) => (
              <li key={r.coop} data-testid={`burn-${r.coop}`}>
                <b>{r.name}</b> <span className="text-mute">· {r.region} · mùa thu lá {r.season[0]} → {r.season[1]}</span><br />
                <span className={`chip ${r.status === "clear" ? "chip-ok" : "chip-warn"}`}>{r.status === "clear" ? "Không thấy điểm cháy" : "Cần kiểm tra thửa"}</span> {r.verdict}
                {r.hitsOutOfSeason > 0 && <span className="text-mute"> · {r.hitsOutOfSeason} điểm ngoài mùa thu lá (không tính)</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
