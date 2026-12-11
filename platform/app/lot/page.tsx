import Link from "next/link";
import { Shell, PageTitle } from "@/components/Shell";
import { openDb } from "@/lib/db/client";
import { meta } from "@/lib/db/queries";
import { baseUrl, qrSvg } from "@/lib/qr";

export const dynamic = "force-dynamic";
export default async function LotIndex() {
  const m = meta((await openDb()));
  const url = `${await baseUrl()}/lot/${m.hero_can}`;
  const svg = await qrSvg(url, 320);
  return (
    <Shell active="/lot">
      <PageTitle kicker="Cảnh 3" title="Khách quét QR trên thùng cúi" sub="Dùng điện thoại quét mã dưới đây (cùng mạng Wi-Fi với máy trình diễn) hoặc bấm mở trực tiếp." />
      <div className="grid grid-cols-[auto_1fr] gap-8 items-center">
        <div className="card text-center">
          <div dangerouslySetInnerHTML={{ __html: svg }} data-testid="hero-qr" />
          <div className="font-mono font-bold text-forest mt-2">{m.hero_can}</div>
          <div className="text-xs text-[#5B6560]">Nhãn thùng cúi 50 kg</div>
        </div>
        <div>
          <p className="text-lg">Thùng cúi <b>{m.hero_can}</b> thuộc lô xơ thô cấp A của Trạm A – Tam Điệp, chưa giao (còn trong kho).</p>
          <p className="text-sm text-[#5B6560] mt-2 break-all">Liên kết: {url}</p>
          <div className="flex gap-3 mt-4">
            <Link className="btn" href={`/lot/${m.hero_can}`} data-testid="open-hero">Mở hồ sơ lô</Link>
            <a className="btn btn-ghost" href={`/api/lot/${m.hero_can}`}>Gói dữ liệu JSON</a>
          </div>
          <p className="text-sm text-[#5B6560] mt-4 max-w-xl">Nếu điện thoại không mở được, đặt <code>PUBLIC_BASE_URL</code> bằng địa chỉ LAN của máy (chạy <code>npm run dev:lan</code>).</p>
        </div>
      </div>
    </Shell>
  );
}
