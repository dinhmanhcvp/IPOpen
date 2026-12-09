"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { get, set } from "idb-keyval";
import { gradeImage, type GradeResult, type Grade } from "@/lib/calc/grading";
import { buildVietQR } from "@/lib/calc/vietqr";
import { LEAF_KG_PER_KG_RAW, LEAF_PRICE_PER_KG } from "@/lib/calc/constants";
import type { StationLotInput } from "@/lib/db/station";
import { vnd, pct } from "@/lib/calc/format";

type Farmer = { id: number; name: string; bankBin: string; account: string; plotId: number; plot: string };
type Leaf = { farmerId: number; plotId: number; leafKg: number; ts: string; name: string; plot: string; bankBin: string; account: string };
type Done = { code: string; qr: string; pays: { name: string; amount: number; qr: string }[]; synced: boolean };
const QUEUE = "duatex-station-queue";

const newCode = (st: string) => `XT-${st}-D${Date.now().toString(36).toUpperCase().slice(-6)}`;

export function StationApp() {
  const [station, setStation] = useState<"A" | "B">("A");
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [leaves, setLeaves] = useState<Leaf[]>([]);
  const [farmerIdx, setFarmerIdx] = useState(0);
  const [leafKg, setLeafKg] = useState(7000);
  const [sample, setSample] = useState<string | null>(null);
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const [final, setFinal] = useState<Grade | null>(null);
  const [note, setNote] = useState("");
  const [rawKg, setRawKg] = useState<number | "">("");
  const [simOffline, setSimOffline] = useState(false);
  const [queue, setQueue] = useState<StationLotInput[]>([]);
  const [done, setDone] = useState<Done | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const signer = `Trưởng trạm ${station}`;
  const [netDown, setNetDown] = useState(false); // đọc navigator.onLine sau khi mount để tránh lệch SSR
  const offline = simOffline || netDown;

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    get(QUEUE).then((q) => setQueue((q as StationLotInput[]) ?? []));
    const upd = () => setNetDown(!navigator.onLine);
    upd();
    window.addEventListener("online", upd);
    window.addEventListener("offline", upd);
    return () => { window.removeEventListener("online", upd); window.removeEventListener("offline", upd); };
  }, []);
  useEffect(() => {
    const key = `duatex-farmers-${station}`;
    fetch(`/api/station/farmers?station=${station}`).then((r) => r.json()).then((f: Farmer[]) => { setFarmers(f); set(key, f); })
      .catch(async () => setFarmers(((await get(key)) as Farmer[]) ?? []));
    setLeaves([]); setFarmerIdx(0);
  }, [station]);

  const sync = useCallback(async () => {
    const q = ((await get(QUEUE)) as StationLotInput[]) ?? [];
    const left: StationLotInput[] = [];
    for (const item of q) {
      try {
        const r = await fetch("/api/station/lot", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(item) });
        if (!r.ok && r.status !== 422) left.push(item);
      } catch { left.push(item); }
    }
    await set(QUEUE, left);
    setQueue(left);
    if (q.length && !left.length) { setMsg(`Đã đồng bộ ${q.length} lô lên máy chủ`); setDone((d) => (d ? { ...d, synced: true } : d)); }
  }, []);
  useEffect(() => {
    const on = () => { if (!simOffline) sync(); };
    window.addEventListener("online", on);
    return () => window.removeEventListener("online", on);
  }, [simOffline, sync]);

  const addLeaf = (idx = farmerIdx, kg = leafKg) => {
    const f = farmers[idx];
    if (!f || !(kg > 0)) return;
    setLeaves((l) => [...l, { farmerId: f.id, plotId: f.plotId, leafKg: kg, ts: new Date().toISOString(), name: f.name, plot: f.plot, bankBin: f.bankBin, account: f.account }]);
  };
  const addSamples = () => { [0, 1, 2].forEach((k) => addLeaf((farmerIdx + k * 3) % Math.max(1, farmers.length), 6500 + k * 750)); };
  const leafTotal = leaves.reduce((s, l) => s + l.leafKg, 0);
  const rawSuggest = Math.round(leafTotal / LEAF_KG_PER_KG_RAW);

  const analyze = async (src: string) => {
    setSample(src);
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = canvasRef.current!;
    c.width = 320; c.height = 240;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, 320, 240);
    const r = gradeImage(ctx.getImageData(0, 0, 320, 240).data);
    setGrade(r); setFinal(r.grade); setNote("");
  };
  const onFile = (f: File | undefined) => { if (f) analyze(URL.createObjectURL(f)); };

  const submit = async () => {
    if (!grade || !final) return;
    const kg = rawKg === "" ? rawSuggest : rawKg;
    const item: StationLotInput = {
      code: newCode(station), station, ts: new Date().toISOString(), rawKg: kg, signer,
      leaves: leaves.map(({ farmerId, plotId, leafKg, ts }) => ({ farmerId, plotId, leafKg, ts })),
      grade: { suggested: grade.grade, final, brightness: grade.metrics.brightness, yellowness: grade.metrics.yellowness, darkShare: grade.metrics.darkShare, note: note || undefined },
    };
    if (final !== grade.grade && note.trim().length < 5) { setMsg("Sửa cấp so với gợi ý phải ghi lý do (≥ 5 ký tự)"); return; }
    const qr = await QRCode.toDataURL(`DUATEX:${item.code}`, { margin: 1, width: 220, color: { dark: "#12352B" } });
    const pays = await Promise.all(leaves.map(async (l) => {
      const amount = Math.round(l.leafKg * LEAF_PRICE_PER_KG);
      const payload = buildVietQR({ bankBin: l.bankBin, account: l.account, amount, message: `Tien la ${item.code}` });
      return { name: l.name, amount, qr: await QRCode.toDataURL(payload, { margin: 1, width: 120 }) };
    }));
    let synced = false;
    if (!offline) {
      try {
        const r = await fetch("/api/station/lot", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(item) });
        const j = await r.json();
        if (!j.ok) { setMsg(j.errors.join("; ")); return; }
        synced = true;
      } catch { /* rơi xuống hàng đợi */ }
    }
    if (!synced) {
      const q = [...queue, item];
      await set(QUEUE, q);
      setQueue(q);
    }
    setDone({ code: item.code, qr, pays, synced });
    setMsg(synced ? "Đã ghi lô lên máy chủ" : "Mất mạng: lô lưu trên máy, sẽ đồng bộ khi có mạng");
  };
  const reset = () => { setLeaves([]); setGrade(null); setFinal(null); setSample(null); setRawKg(""); setDone(null); setMsg(null); };

  const step = !leaves.length ? 1 : !grade ? 2 : !done ? 3 : 4;
  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="inline-flex rounded-lg border border-[#CFCABB] overflow-hidden">
          {(["A", "B"] as const).map((s) => (
            <button key={s} onClick={() => setStation(s)} className={`px-4 py-2 font-semibold ${station === s ? "bg-forest text-white" : "bg-white"}`}>Trạm {s}</button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold ml-auto">
          <input type="checkbox" checked={simOffline} data-testid="sim-offline" onChange={(e) => { setSimOffline(e.target.checked); if (!e.target.checked) setTimeout(sync, 50); }} />
          Giả lập mất mạng
        </label>
        <span className={`chip ${offline ? "chip-warn" : "chip-ok"}`} data-testid="net-status">{offline ? "Ngoại tuyến" : "Trực tuyến"}</span>
        {queue.length > 0 && <button className="chip chip-warn" onClick={sync} data-testid="queue">Chờ đồng bộ: {queue.length} lô ↻</button>}
      </div>
      {msg && <div className="card !py-2 mb-3 text-[15px] font-semibold text-forest" data-testid="msg">{msg}</div>}

      <section className={`card mb-4 ${step === 1 ? "ring-2 ring-gold" : ""}`}>
        <div className="label">Bước 1 · Phiếu lá theo hộ (cân điện tử)</div>
        <div className="flex flex-wrap gap-2 mt-2 items-end">
          <select className="border rounded-lg px-3 py-2 flex-1 min-w-48" value={farmerIdx} onChange={(e) => setFarmerIdx(Number(e.target.value))} data-testid="farmer">
            {farmers.map((f, i) => <option key={f.id} value={i}>{f.name} · thửa {f.plot}</option>)}
          </select>
          <input type="number" className="border rounded-lg px-3 py-2 w-32 num" value={leafKg} onChange={(e) => setLeafKg(Number(e.target.value))} aria-label="Khối lượng lá (kg)" />
          <span className="text-sm">kg lá</span>
          <button className="btn" onClick={() => addLeaf()} data-testid="add-leaf">+ Phiếu lá</button>
          <button className="btn btn-ghost" onClick={addSamples} data-testid="add-samples">+ 3 phiếu mẫu</button>
        </div>
        {leaves.length > 0 && (
          <table className="data mt-3 text-[15px]" data-testid="leaves">
            <thead><tr><th>Hộ (dữ liệu giả)</th><th>Thửa</th><th className="r">Lá (kg)</th><th className="r">Tiền lá (đ)</th></tr></thead>
            <tbody>
              {leaves.map((l, i) => <tr key={i}><td>{l.name}</td><td>{l.plot}</td><td className="r num">{vnd(l.leafKg)}</td><td className="r num">{vnd(l.leafKg * LEAF_PRICE_PER_KG)}</td></tr>)}
              <tr className="font-semibold"><td>Tổng</td><td /><td className="r num">{vnd(leafTotal)}</td><td className="r num">{vnd(leafTotal * LEAF_PRICE_PER_KG)}</td></tr>
            </tbody>
          </table>
        )}
        <p className="text-xs text-[#5B6560] mt-2">Giá lá {vnd(LEAF_PRICE_PER_KG)} đ/kg (= 21.000 đ/kg xơ thô ÷ 70 kg lá) – giả định của mô hình.</p>
      </section>

      <section className={`card mb-4 ${step === 2 ? "ring-2 ring-gold" : ""}`}>
        <div className="label">Bước 2 · Chụp xơ thô trên tấm nền chuẩn – luật v0 gợi ý cấp</div>
        <div className="flex flex-wrap gap-2 mt-2">
          {(["A", "B", "C"] as const).map((g) => (
            <button key={g} className="btn btn-ghost" onClick={() => analyze(`/samples/xo-tho-${g}.svg`)} data-testid={`sample-${g}`}>Ảnh mẫu {g}</button>
          ))}
          <label className="btn btn-ghost cursor-pointer">📷 Chụp / chọn ảnh<input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} /></label>
        </div>
        <canvas ref={canvasRef} className="hidden" />
        {grade && (
          <div className="grid grid-cols-[200px_1fr] gap-4 mt-3">
            {sample && <img src={sample} alt="Ảnh xơ thô" className="rounded-lg w-full" />}
            <div>
              <div className="flex items-center gap-3">
                <span className={`text-5xl font-black ${grade.grade === "A" ? "text-ok" : grade.grade === "B" ? "text-warn" : "text-alert"}`} data-testid="grade">{grade.grade}</span>
                <div className="text-sm">Gợi ý theo luật <b>{grade.version}</b><br />Độ sáng {vnd(grade.metrics.brightness)} · ngả màu {vnd(grade.metrics.yellowness)} · tạp {pct(grade.metrics.darkShare)}</div>
              </div>
              <ul className="text-sm mt-2 list-disc pl-5">{grade.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <span className="text-sm font-semibold">Trưởng trạm duyệt:</span>
                {(["A", "B", "C"] as const).map((g) => (
                  <button key={g} onClick={() => setFinal(g)} data-testid={`final-${g}`}
                    className={`px-3 py-1 rounded-lg border font-bold ${final === g ? "bg-forest text-white border-forest" : "bg-white"}`}>{g}</button>
                ))}
                {final !== grade.grade && <input className="border rounded-lg px-2 py-1 flex-1 min-w-48" placeholder="Lý do sửa cấp (bắt buộc)" value={note} onChange={(e) => setNote(e.target.value)} data-testid="note" />}
              </div>
              <p className="text-xs text-[#5B6560] mt-1">AI gợi ý – người duyệt. Mọi quyết định (chấp nhận/sửa) được ghi nhật ký. Học máy chỉ thay luật khi có ≥ 2.000 ảnh có nhãn.</p>
            </div>
          </div>
        )}
      </section>

      <section className={`card mb-4 ${step === 3 ? "ring-2 ring-gold" : ""}`}>
        <div className="label">Bước 3 · Cân xơ thô, tạo lô và QR</div>
        <div className="flex flex-wrap gap-2 mt-2 items-center">
          <input type="number" className="border rounded-lg px-3 py-2 w-32 num" placeholder={String(rawSuggest || "")} value={rawKg} onChange={(e) => setRawKg(e.target.value === "" ? "" : Number(e.target.value))} aria-label="Xơ thô (kg)" data-testid="raw-kg" />
          <span className="text-sm">kg xơ thô {rawSuggest ? `(gợi ý ${vnd(rawSuggest)} kg = lá ÷ 70)` : ""}</span>
          <button className="btn ml-auto" disabled={!leaves.length || !grade || !!done} onClick={submit} data-testid="create-lot">Tạo lô & in QR</button>
        </div>
      </section>

      {done && (
        <section className="card ring-2 ring-ok" data-testid="done">
          <div className="flex gap-5 items-start">
            <div className="text-center">
              <img src={done.qr} alt={`QR lô ${done.code}`} className="w-44" />
              <div className="font-mono font-bold text-forest" data-testid="lot-code">{done.code}</div>
              <span className={`chip ${done.synced ? "chip-ok" : "chip-warn"}`}>{done.synced ? "Đã lên máy chủ" : "Đang chờ đồng bộ"}</span>
            </div>
            <div className="flex-1">
              <div className="font-semibold">Trả tiền lá qua VietQR <span className="chip chip-muted">mô phỏng – không chuyển tiền thật</span></div>
              <div className="grid grid-cols-3 gap-3 mt-2">
                {done.pays.map((p, i) => (
                  <div key={i} className="text-center text-sm"><img src={p.qr} alt="VietQR" className="mx-auto w-24" /><div>{p.name}</div><div className="num font-semibold">{vnd(p.amount)} đ</div></div>
                ))}
              </div>
              <button className="btn btn-ghost mt-3" onClick={reset}>Lô mới</button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
