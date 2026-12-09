import Link from "next/link";
export default function NotFound() {
  return (
    <div className="min-h-screen grid place-items-center text-center p-6">
      <div><h1 className="text-2xl font-bold text-forest">Không tìm thấy mã này</h1>
        <p className="text-[#5B6560] mt-2">Kiểm tra lại mã trên nhãn thùng cúi.</p>
        <Link href="/" className="btn mt-4">Về trang chính</Link></div>
    </div>
  );
}
