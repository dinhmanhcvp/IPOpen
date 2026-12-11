import Link from "next/link";
import { Shell, PageTitle } from "@/components/Shell";
import { FootprintSlider, BurnCheck } from "@/components/GreenLab";
import { openDb } from "@/lib/db/client";
import { footprintSummary, leafCollected, COOP_AREAS } from "@/lib/green";
import { ENV_DEFAULTS, LEAF_KG_PER_KG_RAW } from "@/lib/calc/constants";
import { vnd } from "@/lib/calc/format";

export const dynamic = "force-dynamic";

export default async function GreenPage() {
  const db = await openDb();
  const s = footprintSummary(db);
  const leaf = leafCollected(db);
  const leafT = leaf.reduce((a, c) => a + c.leafT, 0);
  const rawT = leafT / LEAF_KG_PER_KG_RAW;
  const self = s.self;
  const bar = (v: number, max: number) => `${Math.max(1, (v / max) * 100)}%`;
  const parts = [
    { k: "Điện nhà máy", v: self.perT.factory, note: `${vnd(self.factoryKwhPerKg, 2)} kWh/kg cúi đo theo kiện (định mức mô hình ${vnd(s.factoryNormKwhPerKg, 2)} kWh/kg từ 5.021 đ/kg)` },
    { k: "Điện trạm tách xơ", v: self.perT.station, note: `${vnd(self.stationKwhPerKg, 2)} kWh/kg cúi, đo theo lô xơ thô` },
    { k: "Vận chuyển xơ thô", v: self.perT.transport, note: `${vnd(self.tkmPerT, 0)} t·km/t cúi × ${vnd(s.truckEf, 2)} kg/t·km` },
  ];
  return (
    <Shell active="/xanh">
      <PageTitle kicker="T4 · T5 · tuyên bố xanh có bằng chứng" title="Số xanh tính từ lô, không từ số trung bình"
        sub="CO₂ mỗi lô tính từ kWh đo được, công bố phương pháp để bên thứ ba kiểm tra. 'Không đốt lá' đối chiếu với điểm cháy vệ tinh và ảnh tại thửa. Số nào chưa khớp thì ghi rõ chưa khớp." />

      <div className="grid grid-cols-4 gap-4 mb-5">
        <div className="card"><div className="label">Lô tự làm xơ thô</div>
          <div className="text-4xl font-bold num mt-1" data-testid="co2-self">{vnd(self.kgCo2PerT)}</div>
          <div className="text-[14px] text-mute">kg CO₂/t cúi · {self.n} kiện · {vnd(self.min)}–{vnd(self.max)}</div></div>
        <div className="card"><div className="label">Lô xơ thô mua ngoài</div>
          <div className="text-4xl font-bold num mt-1">{vnd(s.buy?.kgCo2PerT ?? 0)}</div>
          <div className="text-[14px] text-mute">kg CO₂/t · chưa gồm phát thải ở nhà cung cấp</div></div>
        <div className="card border-ochre"><div className="label">Số VietFiber–CCS</div>
          <div className="text-4xl font-bold num mt-1">{s.ref}</div>
          <div className="text-[14px] text-mute" data-testid="co2-gap">kg CO₂/t · số đo lô tự làm gấp {vnd(s.gap.ratio, 1)} lần</div></div>
        <div className="card"><div className="label">Nước chế biến</div>
          <div className="text-4xl font-bold num mt-1">0</div>
          <div className="text-[14px] text-mute">m³/t – công nghệ khô theo VietFiber; chưa có đồng hồ nước, cần đo</div></div>
      </div>

      <div className="grid grid-cols-[1.1fr_1fr] gap-5">
        <div className="card">
          <div className="label">Lô tự làm: CO₂ đến từ đâu (kg/t cúi)</div>
          <div className="mt-3 space-y-3">
            {parts.map((p) => (
              <div key={p.k}>
                <div className="flex justify-between text-[15px]"><span>{p.k}</span><b className="num">{vnd(p.v)}</b></div>
                <div className="h-2.5 rounded-full bg-linen mt-1"><div className="h-2.5 rounded-full bg-moss" style={{ width: bar(p.v, self.kgCo2PerT) }} /></div>
                <div className="text-[13px] text-mute mt-0.5">{p.note}</div>
              </div>
            ))}
          </div>
          <p className="text-[13.5px] text-mute mt-3">Phương pháp v0: kWh × {vnd(s.gridEf, 2)} kg CO₂/kWh (hệ số lưới – giả định) + t·km × {vnd(s.truckEf, 2)} (giả định). <Link className="underline" href="/api/green/method" data-testid="method-link">Tải phương pháp (JSON)</Link></p>
        </div>
        <div className="card" data-testid="co2-reconcile">
          <div className="label">Vì sao chưa khớp {s.ref} kg/t – việc phải hỏi</div>
          <ul className="mt-2 space-y-2.5 text-[15px]">
            <li><b>Riêng điện nhà máy đã ≈ {vnd(self.perT.factory)} kg/t.</b> Điện 5.021 đ/kg trong mô hình ứng với ≈ {vnd(s.factoryNormKwhPerKg, 2)} kWh/kg; nhân hệ số lưới {vnd(s.gridEf, 2)} đã gấp {vnd(self.perT.factory / s.ref, 1)} lần {s.ref}.</li>
            <li><b>Muốn chạm {s.ref} với điện đo được</b> ({vnd(s.gap.kwhPerKg, 2)} kWh/kg) thì hệ số điện phải ≤ <span className="num">{vnd(s.gap.efNeeded, 3)}</span> kg/kWh (gần như toàn bộ điện sạch); hoặc giữ điện lưới thì điện tiêu thụ phải ≤ <span className="num">{vnd(s.gap.kwhNeededPerKg, 2)}</span> kWh/kg.</li>
            <li><b>Ranh giới có thể khác:</b> số {s.ref} tính cùng CCS – hồ sơ chưa ghi đơn vị (tấn xơ hay tấn cúi), có tính điện trạm, có trừ phần tránh được hay không.</li>
            <li><b>Đề xuất:</b> hỏi VietFiber/CCS ba điều trên trước khi dùng {s.ref} với khách; thuyết minh hiện vẫn ghi số VietFiber kèm "sẽ thẩm định".</li>
          </ul>
        </div>
      </div>

      <div className="mt-5"><FootprintSlider self={self} gridEf={s.gridEf} refKg={s.ref} /></div>

      <h2 className="display text-[30px] mt-10 mb-3">T5 · Xác minh "không đốt lá"</h2>
      <div className="grid grid-cols-[1fr_1.1fr] gap-5">
        <div className="card" data-testid="leaf-collected">
          <div className="label">Lá đã thu về trạm (không bị đốt tại ruộng)</div>
          <table className="data text-[14.5px] mt-2"><thead><tr><th>HTX</th><th className="text-right">Phiếu</th><th className="text-right">Thửa</th><th className="text-right">Tấn lá</th></tr></thead>
            <tbody>{leaf.map((c) => <tr key={c.code}><td>{c.name}<div className="text-[12.5px] text-mute">{c.region}, {c.province}</div></td><td className="text-right num">{c.receipts}</td><td className="text-right num">{c.plots}</td><td className="text-right num">{vnd(c.leafT, 0)}</td></tr>)}</tbody>
          </table>
          <p className="text-[14px] mt-3">{vnd(leafT, 0)} t lá ≈ {vnd(rawT, 1)} t xơ thô (70 kg lá/kg). Theo hệ số tham khảo của VietFiber (≈ {vnd(ENV_DEFAULTS.burningKgCo2PerT)} kg CO₂/t xơ do không đốt lá) là ≈ <b className="num">{vnd(rawT * ENV_DEFAULTS.burningKgCo2PerT / 1000, 0)} t CO₂</b> tránh được – <i>tham khảo, chưa thẩm định, không trừ vào số lô</i>.</p>
          <p className="text-[13px] text-mute mt-2">Khung vùng HTX là hình chữ nhật minh họa ({Object.keys(COOP_AREAS).length} vùng); bản thật dùng ranh giới thửa do HTX cung cấp. Bằng chứng chính vẫn là ảnh trước/sau tại thửa – vệ tinh có thể bỏ sót đám cháy nhỏ.</p>
        </div>
        <BurnCheck />
      </div>
    </Shell>
  );
}
