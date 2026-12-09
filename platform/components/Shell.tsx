import Link from "next/link";

const NAV = [
  { href: "/tram", label: "1 · Trạm HTX" },
  { href: "/nha-may", label: "2 · Nhà máy" },
  { href: "/lot", label: "3 · Hồ sơ lô" },
  { href: "/dieu-hanh", label: "4 · Điều hành" },
  { href: "/mang-luoi", label: "5 · Mạng lưới" },
  { href: "/ban-hang", label: "6 · Bán hàng AI" },
  { href: "/tro-ly", label: "7 · Trợ lý AI" },
];

export function SimBanner() {
  return (
    <div className="bg-gold text-forest text-center text-sm font-semibold py-1" data-testid="sim-banner">
      Dữ liệu mô phỏng – sinh từ giả định của mô hình tài chính (thông số năm 2030). Tên hộ, số điện thoại, tài khoản là dữ liệu giả.
    </div>
  );
}

export function Shell({ active, children, wide = true }: { active?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-screen flex flex-col">
      <SimBanner />
      <header className="bg-forest text-white">
        <div className={`${wide ? "max-w-[1400px]" : "max-w-3xl"} mx-auto px-5 h-14 flex items-center gap-6`}>
          <Link href="/" className="font-bold text-lg tracking-tight flex items-center gap-2">
            <span className="inline-block w-6 h-6 rounded-full bg-gold" aria-hidden /> DứaTex OS
          </Link>
          <nav className="flex gap-1 text-[15px] overflow-x-auto">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap ${active === n.href ? "bg-white/15 text-gold" : "text-white/85 hover:bg-white/10"}`}>
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className={`${wide ? "max-w-[1400px]" : "max-w-3xl"} w-full mx-auto px-5 py-6 flex-1`}>{children}</main>
      <footer className="text-xs text-[#5B6560] text-center py-4">
        DứaTex Hub · IP Open Connect 2026 · Công nghệ theo đơn sáng chế 1-2026-06654 (đã công bố, đang thẩm định nội dung)
      </footer>
    </div>
  );
}

export function PageTitle({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <div className="mb-5">
      <div className="label text-leaf">{kicker}</div>
      <h1 className="text-3xl font-bold text-forest tracking-tight">{title}</h1>
      {sub && <p className="text-[#4A524E] mt-1 max-w-4xl">{sub}</p>}
    </div>
  );
}

export function StatusChip({ level, children }: { level: "ok" | "warn" | "alert" | "muted"; children: React.ReactNode }) {
  return <span className={`chip chip-${level}`}>{children}</span>;
}
