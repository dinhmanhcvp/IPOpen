/**
 * Nét vẽ minh họa 6 máy của dây chuyền bông hóa (Phần 2 đơn sáng chế 1-2026-06654).
 * Hình là sơ đồ nguyên lý để kể chuyện, không phải bản vẽ kỹ thuật của thiết bị VietFiber.
 * Mỗi nét có class "draw" để GSAP vẽ dần theo cuộn trang.
 */
const teeth = (cx: number, cy: number, r: number, n: number, len: number, rot = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + rot;
    return `M${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}L${(cx + (r + len) * Math.cos(a + 0.12)).toFixed(1)} ${(cy + (r + len) * Math.sin(a + 0.12)).toFixed(1)}`;
  }).join("");

const fibres = (x0: number, y0: number, x1: number, y1: number, n: number, amp: number, seed = 1) =>
  Array.from({ length: n }, (_, i) => {
    const dy = (i - (n - 1) / 2) * 3.2;
    const w = amp * Math.sin(seed + i * 1.7);
    return `M${x0} ${y0 + dy}C${(x0 + x1) / 2 - 12} ${y0 + dy + w} ${(x0 + x1) / 2 + 12} ${y1 + dy - w} ${x1} ${y1 + dy * 1.4}`;
  }).join("");

function Frame({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 260 170" className="j-machine w-full h-auto" role="img" aria-label={label} fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
      <line className="draw" x1="8" y1="158" x2="252" y2="158" opacity=".35" />
      {children}
    </svg>
  );
}

export const MACHINES: { name: string; does: string; svg: React.ReactNode }[] = [
  {
    name: "Máy cắt xơ thô",
    does: "Cặp trục cấp kẹp bó xơ thô dài, dao quay cắt thành đoạn đều để các máy sau xử lý ổn định.",
    svg: (
      <Frame label="Máy cắt xơ thô">
        <path className="draw" d={fibres(10, 70, 78, 70, 6, 3)} opacity=".8" />
        <circle className="draw" cx="92" cy="58" r="13" /><circle className="draw" cx="92" cy="84" r="13" />
        <circle className="draw" cx="150" cy="71" r="30" />
        <path className="draw" d={teeth(150, 71, 30, 6, 16)} strokeWidth="2" />
        <path className="draw" d="M120 104h64l-10 40h-44z" />
        {[0, 1, 2, 3, 4].map((i) => <path key={i} className="draw" d={`M${138 + i * 7} ${116 + (i % 2) * 8}l6 3`} opacity=".8" />)}
      </Frame>
    ),
  },
  {
    name: "Máy đánh xơ",
    does: "Trống gai quay nhanh trong buồng kín, đập tơi các đoạn xơ, tách những sợi còn dính bó.",
    svg: (
      <Frame label="Máy đánh xơ">
        <rect className="draw" x="62" y="22" width="136" height="118" rx="14" />
        <circle className="draw" cx="130" cy="81" r="34" />
        <path className="draw" d={teeth(130, 81, 34, 28, 9)} />
        <path className="draw" d="M14 60h48M198 102h48" />
        <path className="draw" d="M84 40c10 10 4 18 14 24M170 120c-8-6-2-14-12-20M176 44c-6 8 2 12-6 18" opacity=".7" />
      </Frame>
    ),
  },
  {
    name: "Máy phân tách xơ thô",
    does: "Hai trục kim quay ngược chiều kéo chùm xơ ra thành những túm nhỏ hơn.",
    svg: (
      <Frame label="Máy phân tách xơ thô">
        <circle className="draw" cx="100" cy="80" r="30" /><circle className="draw" cx="164" cy="80" r="30" />
        <path className="draw" d={teeth(100, 80, 30, 22, 8) + teeth(164, 80, 30, 22, 8, 0.15)} />
        <path className="draw" d="M100 44a36 36 0 0 0-28 14M164 116a36 36 0 0 0 28-14" />
        <path className="draw" d="M84 32l-6 10 12 1M180 128l6-10-12-1" />
        <path className="draw" d={fibres(16, 80, 66, 80, 4, 4, 2)} opacity=".8" />
        <path className="draw" d={fibres(198, 80, 248, 86, 4, 6, 3)} opacity=".8" />
      </Frame>
    ),
  },
  {
    name: "Máy làm sạch 5 trục",
    does: "Năm trục nối tiếp đẩy xơ qua lưới; bụi và vụn thịt lá còn sót rơi xuống khoang dưới.",
    svg: (
      <Frame label="Máy làm sạch 5 trục">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <circle className="draw" cx={40 + i * 45} cy={66 - i * 5} r="17" />
            <path className="draw" d={teeth(40 + i * 45, 66 - i * 5, 17, 12, 6, i)} />
          </g>
        ))}
        <path className="draw" d="M22 96L238 76" />
        {Array.from({ length: 14 }, (_, i) => <path key={i} className="draw" d={`M${30 + i * 15} ${98 - i * 1.4}v8`} opacity=".7" />)}
        {Array.from({ length: 9 }, (_, i) => <circle key={i} className="draw" cx={46 + i * 21} cy={128 + (i % 3) * 7} r="1.4" />)}
        <path className="draw" d="M24 150h214" opacity=".5" />
      </Frame>
    ),
  },
  {
    name: "Máy phân tách xơ tinh · 2 đợt",
    does: "Hai trục kim mịn chạy nối tiếp, tách chùm xơ đến từng xơ mảnh, mềm như bông.",
    svg: (
      <Frame label="Máy phân tách xơ tinh hai đợt">
        <circle className="draw" cx="78" cy="78" r="38" /><circle className="draw" cx="182" cy="78" r="38" />
        <path className="draw" d={teeth(78, 78, 38, 64, 4)} strokeWidth=".9" />
        <path className="draw" d={teeth(182, 78, 38, 64, 4, 0.05)} strokeWidth=".9" />
        <circle className="draw" cx="130" cy="44" r="10" />
        <text x="66" y="83" fontSize="11" stroke="none" fill="currentColor" className="mono">Đ1</text>
        <text x="170" y="83" fontSize="11" stroke="none" fill="currentColor" className="mono">Đ2</text>
        <path className="draw" d="M226 70c10-4 14 6 22 2M226 82c8 0 12 8 22 6" opacity=".8" />
      </Frame>
    ),
  },
  {
    name: "Máy lọc bụi tinh",
    does: "Quạt hút đưa không khí qua túi lọc, giữ lại bụi mịn để xưởng sạch và xơ không lẫn bụi.",
    svg: (
      <Frame label="Máy lọc bụi tinh">
        <circle className="draw" cx="62" cy="96" r="30" />
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} className="draw" d={`M62 96L${(62 + 26 * Math.cos(i * 1.047)).toFixed(1)} ${(96 + 26 * Math.sin(i * 1.047)).toFixed(1)}`} />)}
        <path className="draw" d="M92 96h28V30h110v120H120v-30" />
        {[0, 1, 2, 3].map((i) => <path key={i} className="draw" d={`M${138 + i * 24} 36v92c0 8 12 8 12 0V36`} />)}
        <path className="draw" d="M14 70c14 0 18 10 30 8M14 120c16 0 20-10 30-8" opacity=".7" strokeDasharray="3 5" />
      </Frame>
    ),
  },
];
