import { Shell, PageTitle } from "@/components/Shell";
import { ResetButton } from "@/components/ResetButton";
import { SceneGrid, KpiStrip } from "@/components/SceneGrid";
import { openDb } from "@/lib/db/client";
import { hubData } from "@/lib/hub";

export const dynamic = "force-dynamic";

export default async function DemoHub() {
  const { scenes, kpis } = hubData((await openDb()));
  return (
    <Shell active="/demo">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <PageTitle kicker="Bảng demo · 7 cảnh" title="DứaTex OS – một nguồn dữ liệu theo lô"
          sub="Phiếu lá → lô xơ thô → kiện → thùng cúi → đơn hàng. Mỗi bước ghi khối lượng vào/ra/phế, điện năng, người ký; bản ghi chỉ thêm, không sửa." />
        <div className="mb-7"><ResetButton /></div>
      </div>
      <SceneGrid scenes={scenes} />
      <KpiStrip kpis={kpis} />
    </Shell>
  );
}
