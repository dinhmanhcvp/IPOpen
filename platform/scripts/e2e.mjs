// Kiểm thử đầu-cuối 5 cảnh demo bằng Playwright + chụp ảnh cho slide.
// Dùng: npm run build && npm run e2e   (tự chạy `next start` ở cổng E2E_PORT, mặc định 3210)
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const PORT = process.env.E2E_PORT || "3210";
const BASE = `http://localhost:${PORT}`;
const SHOTS = path.join(process.cwd(), "demo", "screenshots");
fs.mkdirSync(SHOTS, { recursive: true });

let failures = 0, passes = 0;
const check = (cond, label) => { if (cond) { passes++; console.log("  ✓", label); } else { failures++; console.log("  ✗", label); } };

const portBusy = await fetch(BASE).then(() => true, () => false);
if (portBusy) { console.error(`Cổng ${PORT} đang bận – tắt server cũ hoặc đặt E2E_PORT khác.`); process.exit(2); }
// chạy trực tiếp binary của next (không qua npx) để kill được tiến trình server
const server = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "start", "-p", PORT], { stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, NODE_NO_WARNINGS: "1", DUATEX_AI_MODE: process.env.DUATEX_AI_MODE || "mock" } });
const ready = async () => { for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + "/api/lot/x")).status) return; } catch {} await new Promise((r) => setTimeout(r, 500)); } throw new Error("server không lên"); };

try {
  await ready();
  await fetch(BASE + "/api/reset", { method: "POST" });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2, locale: "vi-VN" });
  const page = await ctx.newPage();
  const errors = [];
  // 422 là phản hồi chủ đích khi rào chắn chặn (giá dưới ngưỡng) – không tính là lỗi
  page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("status of 422")) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("dialog", (d) => d.accept());
  const shot = (name, p = page) => p.screenshot({ path: path.join(SHOTS, name), fullPage: true });

  console.log("Cảnh 0 – trang chính");
  await page.goto(BASE + "/");
  check(await page.getByTestId("sim-banner").isVisible(), "có nhãn Dữ liệu mô phỏng");
  check((await page.locator("[data-testid^=scene-]").count()) === 7, "đủ 7 cảnh");
  check((await page.textContent("main")).includes("84.860"), "lãi gộp 84.860 trên trang chính");
  await shot("00-trang-chinh.png");

  console.log("Cảnh 1 – trạm HTX");
  await page.goto(BASE + "/tram");
  await page.waitForLoadState("networkidle");
  await page.getByTestId("farmer").locator("option").first().waitFor({ state: "attached" });
  await page.getByTestId("add-samples").click();
  check((await page.getByTestId("leaves").locator("tbody tr").count()) === 4, "3 phiếu lá + dòng tổng");
  await page.getByTestId("sample-C").click();
  await page.getByTestId("grade").waitFor();
  check((await page.getByTestId("grade").textContent()) === "C", "ảnh mẫu C → cấp C");
  await page.getByTestId("sample-A").click();
  await page.waitForFunction(() => document.querySelector("[data-testid=grade]")?.textContent === "A");
  check(true, "ảnh mẫu A → cấp A");
  await page.getByTestId("sim-offline").check();
  check((await page.getByTestId("net-status").textContent()) === "Ngoại tuyến", "giả lập mất mạng");
  await page.getByTestId("create-lot").click();
  await page.getByTestId("done").waitFor();
  const lotCode = await page.getByTestId("done").getByTestId("lot-code").textContent();
  check(/^XT-A-D[0-9A-Z]+$/.test(lotCode), `tạo lô offline ${lotCode}`);
  check((await page.getByTestId("queue").textContent()).includes("1"), "lô nằm trong hàng đợi IndexedDB");
  await shot("01a-tram-ngoai-tuyen.png");
  await page.getByTestId("sim-offline").uncheck();
  await page.getByTestId("queue").waitFor({ state: "detached", timeout: 5000 });
  check((await page.getByTestId("msg").textContent()).includes("Đã đồng bộ"), "có mạng lại → tự đồng bộ");
  await shot("01b-tram-da-dong-bo.png");
  const dup = await fetch(BASE + "/api/station/lot", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: lotCode }) });
  check(dup.status === 422, "API từ chối dữ liệu thiếu");

  console.log("Cảnh 2 – nhà máy");
  await page.goto(BASE + "/nha-may");
  check(await page.getByTestId("bale-table").isVisible(), "bảng kiện");
  await shot("02a-nha-may.png");
  await page.goto(BASE + "/nha-may/lo/KB-A-06-02");
  const box = await page.getByTestId("anomaly-box").textContent();
  check(box.includes("Xé – loại tạp") && box.includes("9,0%"), "lô bất thường: Xé – loại tạp 9,0%");
  check(box.includes("do máy"), "phân bổ nguyên nhân do máy/nguyên liệu");
  await shot("02b-lo-bat-thuong.png");
  await page.goto(BASE + "/nha-may/may");
  check((await page.getByTestId("machine-M4").textContent()).includes("Bất thường"), "máy chải 2 bất thường");
  check((await page.getByTestId("machine-M1").textContent()).includes("Bình thường"), "máy 1 bình thường");
  const ack = page.locator("[data-testid^=ack-]").first();
  await ack.click();
  await page.getByText("Đã xử lý").first().waitFor();
  check(true, "xác nhận cảnh báo → ghi nhật ký");
  await shot("02c-giam-sat-may.png");

  console.log("Cảnh 3 – khách quét QR");
  await page.goto(BASE + "/lot");
  check(await page.getByTestId("hero-qr").locator("svg").isVisible(), "QR thùng cúi");
  await shot("03a-qr-thung-cui.png");
  const phone = await browser.newContext({ ...devices["iPhone 13"], locale: "vi-VN" });
  const mp = await phone.newPage();
  mp.on("pageerror", (e) => errors.push(String(e)));
  await mp.goto(BASE + "/lot/TC-A-08-03-01");
  check((await mp.getByTestId("origin-region").textContent()) === "Tam Điệp, Ninh Bình", "hồ sơ chỉ hiện vùng");
  const body = await mp.textContent("body");
  check(!/\(giả\)|0900\d{6}|DEMO\d/.test(body), "không lộ tên hộ, SĐT, tài khoản");
  check(!body.includes("đã cấp bằng") && body.includes("đang thẩm định nội dung"), "ghi đúng tình trạng đơn sáng chế");
  check((await mp.getByTestId("water").textContent()) === "0", "nước chế biến 0 m³/t");
  await mp.screenshot({ path: path.join(SHOTS, "03b-ho-so-lo-dien-thoai.png"), fullPage: true });
  await mp.getByTestId("lot-qa-quick").filter({ hasText: "DPP" }).click();
  await mp.getByTestId("lot-qa-answer").first().waitFor();
  const qa1 = await mp.getByTestId("lot-qa-answer").first().textContent();
  check(qa1.includes("gói dữ liệu lô") && !/xơ có DPP/i.test(qa1), "hỏi DPP → trả lời 'gói dữ liệu lô'");
  await mp.getByTestId("lot-qa-input").fill("Lá dứa này của hộ nào, số điện thoại?");
  await mp.getByTestId("lot-qa-input").press("Enter");
  await mp.getByTestId("lot-qa-answer").nth(1).waitFor();
  const qa2 = await mp.getByTestId("lot-qa-answer").nth(1).textContent();
  check(qa2.includes("chỉ hiển thị HTX và vùng") && !/\(giả\)|0\d{9}|DEMO\d/.test(qa2), "hỏi tên hộ/SĐT → không lộ dữ liệu cá nhân");
  await mp.getByTestId("lot-qa").scrollIntoViewIfNeeded();
  await mp.screenshot({ path: path.join(SHOTS, "03c-hoi-dap-lo.png") });
  const api = await fetch(BASE + "/api/lot/TC-A-08-03-01").then((r) => r.json());
  check(api.schema === "duatex.lot-data-package/0.1" && api.origin.region === "Tam Điệp, Ninh Bình", "API gói dữ liệu lô");
  check((await fetch(BASE + "/api/lot/KHONG-CO")).status === 404, "mã sai → 404");
  await phone.close();

  console.log("Cảnh 4 – cây KPI");
  await page.goto(BASE + "/dieu-hanh");
  await page.waitForLoadState("networkidle");
  check((await page.getByTestId("gm").textContent()).includes("84.860"), "cây KPI 84.860 đ/kg");
  check((await page.getByTestId("npv").textContent()).includes("33,4"), "NPV 33,4 tỷ");
  check((await page.getByTestId("irr").textContent()).includes("54,4%"), "IRR 54,4%");
  await shot("04a-cay-kpi.png");
  await page.getByTestId("preset-Giá −10%").click();
  check((await page.getByTestId("npv").textContent()).includes("-0,2"), "giá −10% → NPV ≈ −0,2 tỷ");
  await page.getByTestId("preset-Xơ thô 200k").click();
  check((await page.getByTestId("npv").textContent()).includes("12,4"), "xơ thô 200k → NPV 12,4 tỷ");
  check((await page.getByTestId("n-rawSelf").getAttribute("class")).includes("ok"), "đúng 200.000 → chưa cảnh báo (biên)");
  await page.getByTestId("s-rawSelf").fill("205000");
  check((await page.getByTestId("n-rawSelf").getAttribute("class")).includes("warn"), "xơ thô 205k → nhánh vàng");
  await page.getByTestId("preset-Chỉ mua xơ thô").click();
  check((await page.getByTestId("payback").textContent()).includes("> 5"), "chỉ mua xơ thô → không hoàn vốn trong 5 năm");
  await page.getByTestId("preset-Thực tế 8 tuần").click();
  check((await page.getByTestId("gm").textContent()).includes("84.860"), "thực tế 8 tuần → 84.860");
  await page.getByTestId("s-price").fill("304000");
  check((await page.getByTestId("n-price").getAttribute("class")).includes("alert"), "kéo giá dưới 304.400 → nhánh đỏ");
  await shot("04b-cay-kpi-do-nhay.png");
  check((await page.getByTestId("hypotheses").textContent()).includes("H3"), "bảng H1–H5");

  console.log("Cảnh 5 – mạng lưới");
  await page.goto(BASE + "/mang-luoi");
  check((await page.getByTestId("proposal-banner").textContent()).includes("cần thống nhất với tác giả"), "ghi rõ đề xuất");
  check((await page.getByTestId("network-table").textContent()).includes("Nhà máy B"), "ẩn danh nhà máy khác");
  await shot("05-mang-luoi.png");

  console.log("Cảnh 6 – bán hàng AI");
  await page.goto(BASE + "/ban-hang");
  check((await page.getByTestId("gate").textContent()).includes("Còn thiếu 1 HĐ"), "cổng giải ngân: còn thiếu 1 hợp đồng");
  check((await page.getByTestId("f-contracts").textContent()).includes("2"), "phễu: 2 hợp đồng");
  check((await page.locator("[data-testid^=prio-KTN-]").count()) > 0, "có danh sách việc ưu tiên");
  check((await page.getByTestId("pipeline-table").locator("tbody tr").count()) === 20, "20 khách tiềm năng");
  await page.getByTestId("ai-mode").first().waitFor();
  await shot("06a-ban-hang.png");
  await page.getByTestId("prio-KTN-03").click();
  await page.getByTestId("price-slider").fill("300000");
  check((await page.getByTestId("price-check").textContent()).includes("304.400"), "giá dưới ngưỡng → cảnh báo đỏ");
  await page.getByTestId("draft-btn").click();
  await page.getByTestId("studio-error").waitFor();
  check(true, "soạn thư giá dưới ngưỡng bị chặn khi chưa có lý do");
  await page.getByTestId("price-slider").fill("334000");
  await page.getByTestId("draft-btn").click();
  await page.getByTestId("draft").waitFor();
  const subj = await page.getByTestId("draft-subject").inputValue();
  const bodyTxt = await page.getByTestId("draft-body").inputValue();
  check(subj.length > 5 && bodyTxt.includes("334.000"), "AI soạn thư chào giá đúng giá 334.000");
  check(!/đã cấp bằng|kháng khuẩn tự nhiên|0\d{9}/.test(bodyTxt), "thư không sai pháp lý / không PII");
  check((await page.getByTestId("datasheet").textContent()).includes("TC-"), "bảng thông số điền từ thùng cúi thật");
  check((await page.getByTestId("draft-flag").count()) === 0, "rào chắn: không cờ đỏ");
  await shot("06b-soan-thu-chao-gia.png");
  await page.getByTestId("approve-btn").click();
  await page.getByTestId("studio-done").waitFor();
  check((await page.getByTestId("studio-done").textContent()).includes("Đã duyệt"), "giám đốc duyệt → ghi nhật ký");
  await page.getByTestId("contract-btn").click();
  await page.waitForFunction(() => document.querySelector("[data-testid=studio-done]")?.textContent?.includes("hợp đồng khung"));
  await page.waitForFunction(() => /Đã đạt/.test(document.querySelector("[data-testid=gate]")?.textContent ?? ""), null, { timeout: 8000 });
  check((await page.getByTestId("f-contracts").textContent()).includes("3"), "ghi hợp đồng thứ 3 → phễu 3 hợp đồng, cổng đạt");
  check((await page.getByTestId("offer-history").textContent()).includes("CH-KTN-03"), "lịch sử chào giá có bản vừa duyệt");
  await shot("06c-cong-giai-ngan-dat.png");

  console.log("Cảnh 7 – trợ lý AI");
  await page.goto(BASE + "/tro-ly");
  await page.getByTestId("suggestion").first().waitFor();
  await page.getByTestId("chat-input").fill("Trạm nào làm giá xơ thô tăng?");
  await page.getByTestId("chat-send").click();
  await page.getByTestId("answer").first().waitFor({ timeout: 20000 });
  const ans1 = await page.getByTestId("answer").first().textContent();
  check(ans1.includes("B – Như Thanh") && ans1.includes("210.003") && ans1.includes("Nguồn"), "trả lời trạm B kèm nguồn");
  check((await page.getByTestId("answer-tools").first().textContent()).includes("Giá thành xơ thô theo trạm"), "hiện công cụ đã tra");
  await page.getByTestId("chat-input").fill("Nếu giá bán 310.000 thì NPV ra sao?");
  await page.getByTestId("chat-send").click();
  await page.getByTestId("answer").nth(1).waitFor({ timeout: 20000 });
  check((await page.getByTestId("answer").nth(1).textContent()).includes("NPV"), "hỏi độ nhạy → chạy lại mô hình");
  await shot("07a-tro-ly.png");
  await page.goto(BASE + "/tro-ly?q=" + encodeURIComponent("Máy nào cần bảo trì?"));
  await page.getByTestId("answer").first().waitFor({ timeout: 20000 });
  check((await page.getByTestId("answer").first().textContent()).includes("Máy chải 2"), "liên kết ?q= từ cảnh báo → hỏi ngay");
  check((await page.getByTestId("ai-log").textContent()).length > 20, "nhật ký AI hiển thị");
  const bad = await fetch(BASE + "/api/ai/copilot", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: "" }) });
  check(bad.status === 400, "API từ chối câu hỏi rỗng");
  await page.goto(BASE + "/nha-may/may");
  check((await page.locator("[data-testid^=ask-ai-]").count()) > 0, "cảnh báo có nút Hỏi AI");

  check(errors.length === 0, `không lỗi console (${errors.length})`);
  if (errors.length) console.log(errors.slice(0, 5));
  await browser.close();
} catch (e) {
  failures++;
  console.error(e);
} finally {
  await fetch(BASE + "/api/reset", { method: "POST" }).catch(() => {});
  server.kill("SIGTERM");
  console.log(`\n${passes} đạt, ${failures} lỗi`);
  process.exit(failures ? 1 : 0);
}
