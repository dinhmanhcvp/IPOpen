import { Shell, PageTitle } from "@/components/Shell";
import { StationApp } from "@/components/StationApp";

export const metadata = { title: "Ứng dụng trạm – DứaTex OS" };
export default function Station() {
  return (
    <Shell active="/tram" wide={false}>
      <PageTitle kicker="Cảnh 1 · S1 Ứng dụng trạm + S4 phân cấp" title="Trạm tách xơ tại HTX" sub="Chạy trên điện thoại/máy tính bảng của trưởng trạm, dùng được khi mất mạng: dữ liệu lưu trên máy và tự đồng bộ khi có mạng." />
      <StationApp />
    </Shell>
  );
}
