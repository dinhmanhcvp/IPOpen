import Link from "next/link";

const NAV = [
  { href: "/tram", label: "1 · Trạm HTX" },
  { href: "/nha-may", label: "2 · Nhà máy" },
  { href: "/lot", label: "3 · Hồ sơ lô" },
  { href: "/dieu-hanh", label: "4 · Điều hành" },
  { href: "/mang-luoi", label: "5 · Mạng lưới" },
  { href: "/ban-hang", label: "6 · Bán hàng AI" },
  { href: "/tro-ly", label: "7 · Trợ lý AI" },
  { href: "/chay-thu", label: "8 · Chạy thử" },
  { href: "/dong-tien", label: "9 · Dòng tiền" },
  { href: "/cong-thuc", label: "10 · Công thức" },
  { href: "/xanh", label: "11 · Số xanh" },
];

export function SimBanner() {
  return (
    <div className="bg-gold text-night text-center text-[13px] font-medium py-1.5 tracking-wide" data-testid="sim-banner">
      <span className="kicker !text-[11px] mr-2">Mô phỏng</span>Dữ liệu sinh từ giả định của mô hình tài chính (thông số năm 2030). Tên hộ, số điện thoại, tài khoản là dữ liệu giả.
    </div>
  );
}

export function Wordmark({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <span className={`inline-flex items-baseline gap-2 ${tone === "light" ? "text-fibre" : "text-forest"}`}>
      <svg width="18" height="22" viewBox="0 0 18 22" aria-hidden className="self-center">
        <path d="M9 21C9 13 4 9 1 7M9 21c0-8 5-12 8-14M9 21V1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="9" cy="1.6" r="1.6" fill="#E9B949" />
      </svg>
      <span className="display text-[22px] leading-none">DứaTex</span>
      <span className="kicker !text-[10px] opacity-70">OS</span>
    </span>
  );
}

export function Shell({ active, children, wide = true }: { active?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-screen flex flex-col grain">
      <SimBanner />
      <header className="bg-night text-fibre sticky top-0 z-40 border-b border-white/5">
        <div className={`${wide ? "max-w-[1400px]" : "max-w-3xl"} mx-auto px-5 h-[60px] flex items-center gap-4`}>
          <Link href="/" className="shrink-0" aria-label="Về trang Hành trình">
            <Wordmark />
          </Link>
          <nav className="flex gap-0.5 text-[13.5px] overflow-x-auto">
            <Link href="/demo" className={`px-2.5 py-1.5 rounded-full whitespace-nowrap transition ${active === "/demo" ? "bg-fibre text-night" : "text-fibre/75 hover:text-fibre hover:bg-white/5"}`}>Bảng demo</Link>
            <Link href="/ho-so" className={`px-2.5 py-1.5 rounded-full whitespace-nowrap transition ${active === "/ho-so" ? "bg-fibre text-night" : "text-fibre/75 hover:text-fibre hover:bg-white/5"}`}>Hồ sơ</Link>
            {NAV.map((n, i) => (
              <Link key={n.href} href={n.href}
                className={`px-2.5 py-1.5 rounded-full whitespace-nowrap transition ${active === n.href ? "bg-fibre text-night" : "text-fibre/75 hover:text-fibre hover:bg-white/5"}`}>
                <span className="mono text-[11px] opacity-60 mr-1.5">{String(i + 1).padStart(2, "0")}</span>{n.label.replace(/^\d+ · /, "")}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className={`${wide ? "max-w-[1400px]" : "max-w-3xl"} w-full mx-auto px-5 py-8 flex-1 page-enter`}>{children}</main>
      <footer className="border-t border-[#E1D8C4] mt-6">
        <div className="max-w-[1400px] mx-auto px-5 py-5 flex flex-wrap gap-x-6 gap-y-1 justify-between text-xs text-mute">
          <span>DứaTex Hub · IP Open Connect 2026</span>
          <span>Công nghệ theo đơn sáng chế 1-2026-06654 (đã công bố, đang thẩm định nội dung)</span>
        </div>
      </footer>
    </div>
  );
}

export function PageTitle({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <div className="mb-7">
      <div className="kicker text-leaf">{kicker}</div>
      <h1 className="display text-forest text-[44px] mt-2">{title}</h1>
      {sub && <p className="text-[#4A524E] mt-3 max-w-4xl text-[17.5px]">{sub}</p>}
    </div>
  );
}

export function StatusChip({ level, children }: { level: "ok" | "warn" | "alert" | "muted"; children: React.ReactNode }) {
  return <span className={`chip chip-${level}`}>{children}</span>;
}
