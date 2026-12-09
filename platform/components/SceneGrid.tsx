import Link from "next/link";
import type { HubKpi, Scene } from "@/lib/hub";

export function SceneGrid({ scenes }: { scenes: Scene[] }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
      {scenes.map((s) => (
        <Link key={s.n} href={s.href} data-testid={`scene-${s.n}`}
          className="group relative overflow-hidden rounded-[18px] border border-[#DCD1BA] bg-paper p-5 flex flex-col min-h-[260px] transition-colors duration-500 hover:border-forest">
          <span aria-hidden className="absolute inset-0 bg-forest origin-bottom scale-y-0 transition-transform duration-500 ease-[cubic-bezier(.22,.8,.18,1)] group-hover:scale-y-100" />
          <span className="relative flex items-start justify-between">
            <span className="display text-[46px] text-forest group-hover:text-gold transition-colors duration-500">{String(s.n).padStart(2, "0")}</span>
            <span className="mono text-[11px] text-mute group-hover:text-fibre/70 transition-colors duration-500 mt-2">{s.s}</span>
          </span>
          <span className="relative font-semibold text-[17px] text-forest group-hover:text-fibre transition-colors duration-500 mt-3">{s.t}</span>
          <span className="relative text-[14.5px] leading-snug text-[#4A524E] group-hover:text-fibre/80 transition-colors duration-500 mt-2 flex-1">{s.d}</span>
          <span className="relative mono text-[12px] tracking-wider uppercase text-leaf group-hover:text-gold transition-colors duration-500 mt-4">Mở cảnh ↗</span>
        </Link>
      ))}
    </div>
  );
}

export function KpiStrip({ kpis }: { kpis: HubKpi[] }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
      {kpis.map((k) => (
        <div key={k.label} className="card">
          <div className="label">{k.label}</div>
          <div className="display text-[40px] text-forest num mt-2">{k.value}</div>
          <div className="text-sm text-mute mt-1">{k.note}</div>
        </div>
      ))}
    </div>
  );
}
