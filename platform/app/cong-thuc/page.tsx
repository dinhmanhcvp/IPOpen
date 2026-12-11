import { Shell, PageTitle } from "@/components/Shell";
import { RecipeStudio } from "@/components/RecipeStudio";
import { openDb } from "@/lib/db/client";
import { currentRecipes, pendingProposals, recipeHistory, reviewSuggestions, AUTHORS, REVIEWERS } from "@/lib/recipes";
import { STAGE_LABEL } from "@/lib/calc/constants";

export const dynamic = "force-dynamic";
export default async function RecipesPage() {
  const db = await openDb();
  return (
    <Shell active="/cong-thuc">
      <PageTitle kicker="M2 · Công thức máy" title="Bí quyết vận hành thành dữ liệu có phiên bản"
        sub="Mỗi công đoạn có công thức theo cấp xơ thô. Luật chỉ ra công thức nào cần xem lại từ dữ liệu thật; kỹ sư đề xuất phiên bản mới, chuyên gia duyệt; không ai sửa đè lên bản cũ." />
      <div className="card border-gold bg-[#FFF8E6] mb-5 text-[15px]" data-testid="recipe-banner">
        <b>Thông số là giá trị minh họa</b>, chưa phải thông số thật của VietFiber – thay khi chuyên gia cung cấp. Giai đoạn học máy (gợi ý trị số tối ưu từ cặp thông số – kết quả) chỉ bật khi đã ghi đủ dữ liệu; hiện hệ thống chỉ gợi ý <i>xem lại công thức nào</i> và <i>điểm khởi đầu để chạy thử</i>.
      </div>
      <RecipeStudio
        recipes={currentRecipes(db)} pending={pendingProposals(db)} history={recipeHistory(db, 20)} suggestions={reviewSuggestions(db)}
        stageLabel={STAGE_LABEL} authors={[...AUTHORS]} reviewers={[...REVIEWERS]} />
    </Shell>
  );
}
