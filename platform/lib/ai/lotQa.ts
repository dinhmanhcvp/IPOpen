/**
 * Hỏi đáp trên trang hồ sơ lô công khai (khách hàng, nhãn hàng quét QR).
 * Chỉ trả lời từ hồ sơ công khai của ĐÚNG thùng cúi đó – không có tên hộ, giá thành hay dữ liệu nội bộ.
 */
import type { DB } from "../db/client";
import { publicLotProfile } from "../db/queries";
import { vnd, pct } from "../calc/format";
import { aiMode, type AiMode } from "./config";
import { runText, describeError } from "./claude";
import { checkText, scrubPii, type Flag } from "./guard";
import { logInteraction } from "./log";

export type LotAnswer = { answer: string; mode: AiMode; flags: Flag[]; ms: number; note?: string };

const SYSTEM = (profileJson: string) => `Bạn trả lời câu hỏi của khách hàng và nhãn hàng về MỘT thùng cúi ghép xơ lá dứa, chỉ dựa trên hồ sơ lô dưới đây.
- Trả lời ngắn (≤ 90 từ), bằng ngôn ngữ của câu hỏi (tiếng Việt hoặc tiếng Anh).
- Chỉ dùng thông tin trong hồ sơ. Nếu hồ sơ không có, nói rõ là hồ sơ lô không có thông tin này và gợi ý liên hệ Phòng Kinh doanh DứaTex Hub.
- Không nói về giá bán, giá thành, khách hàng khác hay tên hộ nông dân.
- Không nói xơ/cúi có DPP: đây là gói dữ liệu lô để nhãn hàng đưa vào hộ chiếu số sản phẩm của họ.
- Pháp lý: đơn sáng chế 1-2026-06654 đã công bố, đang thẩm định nội dung. Không tuyên bố kháng khuẩn.
- Số CO₂ theo lô chưa được thẩm định độc lập – nói rõ khi được hỏi về CO₂. Dữ liệu là mô phỏng cho bản demo.

HỒ SƠ LÔ:
${profileJson}`;

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");

function mock(p: NonNullable<ReturnType<typeof publicLotProfile>>, question: string): string {
  const q = norm(question);
  const en = /\b(what|where|how|which|is|does|origin|water|carbon)\b/.test(q);
  if (/(ho nao|ten ho|nong dan|so dien thoai|sdt|tai khoan|farmer|phone|who grew)/.test(q))
    return en ? `To protect growers, the public record shows only the cooperative and region${p.origin.cooperative ? ` (${p.origin.cooperative}, ${p.origin.region})` : ""} – no household names, phone numbers or accounts.`
      : `Để bảo vệ người trồng, hồ sơ công khai chỉ hiển thị HTX và vùng${p.origin.cooperative ? ` (${p.origin.cooperative}, ${p.origin.region})` : ""} – không hiển thị tên hộ, số điện thoại hay tài khoản.`;
  if (/(co2|carbon|phat thai|khi thai|emission)/.test(q))
    return en ? `This lot: ${vnd(p.environment.kgCo2PerT)} kg CO₂ per tonne, measured from the lot's electricity (plant + fibre station) and transport. Independent verification is pending. VietFiber's reference figure is ${p.environment.reference.vietfiberKgCo2PerT} kg/t.`
      : `Lô này phát thải ${vnd(p.environment.kgCo2PerT)} kg CO₂/t, tính từ điện nhà máy, điện trạm tách xơ và vận chuyển của chính lô. Số này chưa được thẩm định độc lập. Số tham chiếu của VietFiber là ${p.environment.reference.vietfiberKgCo2PerT} kg/t.`;
  if (/(nuoc|water)/.test(q))
    return en ? `Processing water for this lot: ${vnd(p.environment.waterM3PerT)} m³/t (mechanical process, no chemical retting). For comparison, VietFiber cites ${vnd(p.environment.reference.cottonWaterM3PerT)} m³/t for cotton growing.`
      : `Nước chế biến của lô: ${vnd(p.environment.waterM3PerT)} m³/t (công nghệ cơ học, không ngâm hóa chất). Để so sánh, VietFiber dẫn ${vnd(p.environment.reference.cottonWaterM3PerT)} m³/t cho trồng bông.`;
  if (/(nguon goc|o dau|htx|hop tac xa|vung|origin|where|farm)/.test(q))
    return p.origin.cooperative
      ? (en ? `The leaves came from ${p.origin.cooperative}, ${p.origin.region}: ${p.origin.leafReceipts} leaf receipts from ${p.origin.plots} plots, processed at ${p.origin.station}.` : `Lá đến từ ${p.origin.cooperative}, ${p.origin.region}: ${p.origin.leafReceipts} phiếu cân lá từ ${p.origin.plots} thửa, tách xơ tại ${p.origin.station}. Hồ sơ công khai không hiển thị tên hộ.`)
      : (en ? "This lot used purchased raw fibre; the public record shows no cooperative." : "Lô này dùng xơ thô mua ngoài; hồ sơ công khai không có thông tin HTX.");
  if (/(qc|chat luong|do am|tap chat|quality|moisture)/.test(q))
    return p.qc ? (en ? `QC ${p.qc.pass ? "passed" : "not passed"}: moisture ${vnd(p.qc.moisturePct, 1)}%, trash ${vnd(p.qc.trashPct, 1)}%. Process loss ${pct(p.process.totalLoss)} against an 18% norm.` : `QC ${p.qc.pass ? "đạt" : "chưa đạt"}: độ ẩm ${vnd(p.qc.moisturePct, 1)}%, tạp chất ${vnd(p.qc.trashPct, 1)}%. Hao hụt chế biến ${pct(p.process.totalLoss)} so với định mức 18%.`) : "Hồ sơ lô chưa có kết quả QC.";
  if (/(dpp|ho chieu|passport)/.test(q))
    return en ? "The fibre itself carries no digital product passport. This page is a lot data package the brand can include in the DPP of its finished product." : "Bản thân cúi không mang hộ chiếu số sản phẩm (DPP). Trang này là gói dữ liệu lô để nhãn hàng đưa vào DPP của sản phẩm cuối.";
  if (/(khang khuan|antibacterial|antimicrobial)/.test(q))
    return en ? "Antibacterial performance is still being tested in an accredited lab; no claim is made." : "Tính kháng khuẩn đang được kiểm nghiệm tại phòng thí nghiệm công nhận; hiện không tuyên bố.";
  if (/(hoa chat|chemical|cong nghe|technology|sang che|patent)/.test(q))
    return en ? "Mechanical, chemical-free process under patent application 1-2026-06654 (published, under substantive examination)." : "Công nghệ cơ học, không dùng hóa chất, theo đơn sáng chế 1-2026-06654 (đã công bố, đang thẩm định nội dung).";
  return en ? `Lot ${p.can.code}: ${vnd(p.can.kg, 1)} kg of pineapple-leaf sliver from ${p.origin.cooperative ?? "purchased fibre"}. Ask about origin, QC, CO₂ or water.`
    : `Thùng ${p.can.code}: ${vnd(p.can.kg, 1)} kg cúi ghép xơ lá dứa từ ${p.origin.cooperative ?? "xơ thô mua ngoài"}. Bạn có thể hỏi về nguồn gốc, QC, CO₂ hoặc nước.`;
}

export async function askLot(db: DB, code: string, question: string): Promise<LotAnswer | null> {
  const p = publicLotProfile(db, code);
  if (!p) return null;
  const t0 = Date.now();
  let mode: AiMode = aiMode();
  let text = "";
  let note: string | undefined;
  if (mode === "live") {
    try {
      const r = await runText({ system: SYSTEM(JSON.stringify(p)), messages: [{ role: "user", content: question }], effort: "low", maxTokens: 2000 });
      if (!r.text) throw new Error("Không có nội dung");
      text = r.text;
    } catch (e) {
      note = `Chuyển sang mô phỏng: ${describeError(e)}`;
      mode = "mock";
    }
  }
  if (mode === "mock") text = mock(p, question);
  text = scrubPii(text);
  const flags = checkText(text);
  if (flags.some((f) => f.level === "block")) text = mock(p, question); // trang công khai: không bao giờ hiển thị câu vi phạm
  const ms = Date.now() - t0;
  logInteraction(db, { feature: "lot_qa", mode, actor: "khách quét QR", input: `${code}: ${question}`, tools: [], output: text, ms });
  return { answer: text, mode, flags, ms, note };
}
