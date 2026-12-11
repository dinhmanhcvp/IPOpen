import fs from "node:fs";
import path from "node:path";
import { Shell, PageTitle } from "@/components/Shell";
import list from "@/lib/deliverables.json";

type Item = { file: string; kind: string; title: string; note: string; video?: boolean };

// Trang tĩnh: dựng lúc build, khi public/ho-so/ đã được scripts/copy-deliverables.mjs chép vào.
export const dynamic = "force-static";

function size(file: string) {
  const f = path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "ho-so", file);
  return fs.existsSync(/*turbopackIgnore: true*/ f) ? fs.statSync(/*turbopackIgnore: true*/ f).size : null;
}
const mb = (b: number) => (b >= 1e6 ? `${(b / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} MB` : `${Math.round(b / 1e3)} kB`);

export default function HoSo() {
  const items = (list as Item[]).map((d) => ({ ...d, bytes: size(d.file) })).filter((d) => d.bytes !== null);
  const film = items.find((d) => d.video);
  return (
    <Shell active="/ho-so">
      <PageTitle kicker="IP Open Connect 2026 · hồ sơ dự thi" title="Hồ sơ DứaTex Hub"
        sub="Thuyết minh, slide, bảng tính và video – cùng bộ số liệu với nền tảng (nguồn: model/financial_model.py). Đơn sáng chế 1-2026-06654 đã công bố, đang thẩm định nội dung." />
      {film && (
        <div className="card mb-6 p-0 overflow-hidden max-w-4xl">
          <video controls preload="none" poster="/journey/film-poster.jpg" className="w-full aspect-video bg-black" src={`/ho-so/${film.file}`} data-testid="ho-so-video" />
          <div className="p-4 text-[14px] text-mute">{film.title} · {film.note}</div>
        </div>
      )}
      <div className="grid md:grid-cols-2 gap-4" data-testid="ho-so-list">
        {items.map((d) => (
          <a key={d.file} href={`/ho-so/${d.file}`} download={d.video ? undefined : d.file}
            className="card flex items-start gap-4 hover:border-ochre transition">
            <span className="mono text-[12px] rounded-full border px-2 py-0.5 mt-1">{d.kind}</span>
            <span className="flex-1">
              <span className="block font-semibold">{d.title}</span>
              <span className="block text-[14px] text-mute">{d.note}</span>
            </span>
            <span className="mono text-[12px] text-mute mt-1 whitespace-nowrap">{mb(d.bytes!)}</span>
          </a>
        ))}
      </div>
      {items.length === 0 && <p className="text-mute">Chưa có tệp hồ sơ: chạy <code>npm run build</code> trong repo đầy đủ.</p>}
    </Shell>
  );
}
