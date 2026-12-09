import Link from "next/link";
import { Shell } from "@/components/Shell";
import { ResetButton } from "@/components/ResetButton";
import { getDb } from "@/lib/db/client";
import { actualKpi, meta } from "@/lib/db/queries";
import { vnd } from "@/lib/calc/format";

export const dynamic = "force-dynamic";

export default function Home() {
  const db = getDb();
  const m = meta(db);
  const k = actualKpi(db, [1, 8]);
  const scenes = [
    { n: 1, href: "/tram", t: "Trạm HTX", d: "Cân lá theo hộ, luật v0 chấm cấp xơ thô từ ảnh, trưởng trạm duyệt, in QR lô. Chạy được khi mất mạng.", s: "15 giây" },
    { n: 2, href: `/nha-may/lo/${m.anomaly_bale}`, t: "Nhà máy", d: "Cân bằng khối lượng 3 cụm công đoạn: lô bất thường hao hụt 9% ở Xé – loại tạp; máy chải 2 trôi dòng điện.", s: "20 giây" },
    { n: 3, href: `/lot/${m.hero_can}`, t: "Khách quét QR thùng cúi", d: "Hồ sơ lô công khai: HTX, vùng, công đoạn, QC, CO₂ và nước theo lô. Gói dữ liệu lô cho DPP của nhãn hàng.", s: "20 giây" },
    { n: 4, href: "/dieu-hanh", t: "Cây KPI & độ nhạy", d: "Lãi gộp 84.860 đ/kg từ dữ liệu vận hành; kéo thanh trượt để trả lời phản biện bằng NPV/IRR tức thì.", s: "25 giây" },
    { n: 5, href: "/mang-luoi", t: "Mạng lưới VietFiber", d: "Benchmark ẩn danh giữa các nhà máy nhận chuyển giao (đề xuất, cần thống nhất với tác giả).", s: "10 giây" },
    { n: 6, href: "/ban-hang", t: "Bán hàng AI", d: "Phễu 20 mẫu → 8 chạy thử → 3 hợp đồng khung. Luật xếp việc ưu tiên, AI soạn thư chào giá đúng người, giám đốc duyệt.", s: "25 giây" },
    { n: 7, href: "/tro-ly", t: "Trợ lý AI", d: "Hỏi bằng tiếng Việt: \"Trạm nào làm giá xơ thô tăng?\" – trả lời bằng số tra từ dữ liệu, ghi nguồn, ghi nhật ký.", s: "20 giây" },
  ];
  return (
    <Shell>
      <div className="flex items-end justify-between gap-6 mb-6">
        <div>
          <div className="label text-leaf">Hành trình một lô cúi ghép – từ lá dứa đến hợp đồng</div>
          <h1 className="text-4xl font-bold text-forest tracking-tight">DứaTex OS – bản demo</h1>
          <p className="text-[#4A524E] mt-2 max-w-3xl">Một nguồn dữ liệu theo LÔ: phiếu lá → lô xơ thô → kiện → thùng cúi → đơn hàng. Mỗi bước ghi khối lượng vào/ra/phế, điện năng, người ký; bản ghi chỉ thêm, không sửa.</p>
        </div>
        <ResetButton />
      </div>
      <div className="grid grid-cols-4 xl:grid-cols-7 gap-4">
        {scenes.map((s) => (
          <Link key={s.n} href={s.href} data-testid={`scene-${s.n}`} className="card hover:border-leaf hover:shadow-md transition flex flex-col">
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-full bg-forest text-gold font-bold grid place-items-center">{s.n}</span>
              <span className="text-xs text-[#5B6560]">{s.s}</span>
            </div>
            <div className="font-bold text-lg text-forest mt-3">{s.t}</div>
            <p className="text-[15px] text-[#4A524E] mt-1 flex-1">{s.d}</p>
            <span className="text-leaf font-semibold mt-3">Mở cảnh →</span>
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-4 mt-6">
        {[
          ["Lãi gộp/kg thực tế 8 tuần", `${vnd(k.tree.grossMargin)} đ`, "Khớp mô hình 2029–2031: 84.860 đ/kg"],
          ["Cúi sản xuất", `${vnd(k.outKg / 1000, 1)} t`, `${vnd(k.volumeShareOfPlan * 100)}% kế hoạch 2030 (486 t/năm)`],
          ["Xơ thô tự làm", `${vnd(k.params.selfShare * 100)}%`, `Giá thành BQ ${vnd(k.params.rawSelf)} đ/kg`],
          ["Hao hụt toàn nhà máy", `${vnd(k.params.loss * 100, 1)}%`, "Định mức 18% = (vào − ra)/ra"],
        ].map(([a, b, c]) => (
          <div key={a} className="card">
            <div className="label">{a}</div>
            <div className="text-3xl font-bold text-forest num mt-1">{b}</div>
            <div className="text-sm text-[#5B6560] mt-1">{c}</div>
          </div>
        ))}
      </div>
    </Shell>
  );
}
