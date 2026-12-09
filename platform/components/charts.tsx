/** Biểu đồ SVG tự viết – không phụ thuộc thư viện, nét rõ trên máy chiếu. */
export type Series = { name: string; color: string; points: [number, number][]; dashed?: boolean };
export type RefLine = { y: number; label: string; color: string };

const niceTicks = (lo: number, hi: number, n = 5) => {
  const span = hi - lo || 1;
  const step0 = span / n;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0)!;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10));
  return out;
};

export function LineChart({
  series, refs = [], width = 760, height = 300, yFormat = (v: number) => v.toLocaleString("vi-VN"), xFormat = (v: number) => String(v),
  xTicks, yMin, yMax, band, markers = [], title,
}: {
  series: Series[]; refs?: RefLine[]; width?: number; height?: number; yFormat?: (v: number) => string; xFormat?: (v: number) => string;
  xTicks?: number[]; yMin?: number; yMax?: number; band?: { lo: number; hi: number; label: string }; markers?: { x: number; label: string; color: string }[]; title?: string;
}) {
  const m = { l: 76, r: 150, t: 16, b: 34 };
  const xs = series.flatMap((s) => s.points.map((p) => p[0]));
  const ys = [...series.flatMap((s) => s.points.map((p) => p[1])), ...refs.map((r) => r.y), ...(band ? [band.lo, band.hi] : [])];
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let y0 = yMin ?? Math.min(...ys), y1 = yMax ?? Math.max(...ys);
  const pad = (y1 - y0) * 0.08 || 1;
  if (yMin === undefined) y0 -= pad;
  if (yMax === undefined) y1 += pad;
  const X = (v: number) => m.l + ((v - x0) / (x1 - x0 || 1)) * (width - m.l - m.r);
  const Y = (v: number) => m.t + (1 - (v - y0) / (y1 - y0)) * (height - m.t - m.b);
  const yt = niceTicks(y0, y1);
  const xt = xTicks ?? niceTicks(x0, x1, 8);
  // nhãn cuối đường: tránh chồng
  const ends = series.map((s) => ({ s, y: Y(s.points[s.points.length - 1][1]) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 18) ends[i].y = ends[i - 1].y + 18;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label={title}>
      {band && <g><rect x={m.l} y={Y(band.hi)} width={width - m.l - m.r} height={Y(band.lo) - Y(band.hi)} fill="#2E6B57" opacity={0.08} />
        <text x={width - m.r + 6} y={Y(band.hi) + 12} fontSize={12} fill="#2E6B57">{band.label}</text></g>}
      {yt.map((v) => (
        <g key={v}>
          <line x1={m.l} x2={width - m.r} y1={Y(v)} y2={Y(v)} stroke="#E6E2D8" />
          <text x={m.l - 8} y={Y(v) + 4} fontSize={13} textAnchor="end" fill="#5B6560" className="num">{yFormat(v)}</text>
        </g>
      ))}
      {xt.map((v) => <text key={v} x={X(v)} y={height - 10} fontSize={13} textAnchor="middle" fill="#5B6560">{xFormat(v)}</text>)}
      {refs.map((r) => (
        <g key={r.label}>
          <line x1={m.l} x2={width - m.r} y1={Y(r.y)} y2={Y(r.y)} stroke={r.color} strokeDasharray="6 4" strokeWidth={1.5} />
          <text x={width - m.r + 6} y={Y(r.y) + 4} fontSize={12} fill={r.color} fontWeight={600}>{r.label}</text>
        </g>
      ))}
      {markers.map((k) => (
        <g key={k.label}>
          <line x1={X(k.x)} x2={X(k.x)} y1={m.t} y2={height - m.b} stroke={k.color} strokeWidth={1.5} />
          <text x={X(k.x) + 4} y={m.t + 12} fontSize={12} fill={k.color} fontWeight={600}>{k.label}</text>
        </g>
      ))}
      {series.map((s) => (
        <g key={s.name}>
          <polyline fill="none" stroke={s.color} strokeWidth={2.5} strokeDasharray={s.dashed ? "5 4" : undefined} strokeLinejoin="round"
            points={s.points.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(" ")} />
          {s.points.length <= 20 && s.points.map((p) => <circle key={p[0]} cx={X(p[0])} cy={Y(p[1])} r={3.5} fill={s.color} />)}
        </g>
      ))}
      {ends.map(({ s, y }) => <text key={s.name} x={width - m.r + 6} y={y + 4} fontSize={13} fill={s.color} fontWeight={700}>{s.name}</text>)}
    </svg>
  );
}

/** Thanh ngang so sánh với một vạch định mức. */
export function HBar({ value, max, norm, color, label }: { value: number; max: number; norm?: number; color: string; label?: string }) {
  return (
    <div className="relative h-5 bg-[#EEEAE0] rounded" aria-label={label}>
      <div className="absolute inset-y-0 left-0 rounded" style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: color }} />
      {norm !== undefined && <div className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: `${(norm / max) * 100}%` }} title="Định mức" />}
    </div>
  );
}
