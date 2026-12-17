// Kiểm thử đầu-cuối: hành trình 3D trang chính + 7 cảnh demo bằng Playwright + chụp ảnh cho slide.
// Dùng: npm run build && npm run e2e   (tự chạy `next start` ở cổng E2E_PORT, mặc định 3210)
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import fs from "node:fs";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const PORT = process.env.E2E_PORT || "3210";
// E2E_BASE: kiểm thử bản đã deploy (bỏ qua bật server cục bộ)
const REMOTE = process.env.E2E_BASE?.replace(/\/$/, "");
const BASE = REMOTE || `http://localhost:${PORT}`;
// E2E_SHOTS: chụp ra thư mục khác khi OneDrive/trình quét khóa ảnh vừa ghi trong demo/screenshots
const SHOTS = process.env.E2E_SHOTS || path.join(process.cwd(), "demo", "screenshots");
fs.mkdirSync(SHOTS, { recursive: true });

let failures = 0, passes = 0;
const check = (cond, label) => { if (cond) { passes++; console.log("  ✓", label); } else { failures++; console.log("  ✗", label); } };

const portBusy = !REMOTE && await fetch(BASE).then(() => true, () => false);
if (portBusy) { console.error(`Cổng ${PORT} đang bận – tắt server cũ hoặc đặt E2E_PORT khác.`); process.exit(2); }
// chạy trực tiếp binary của next (không qua npx) để kill được tiến trình server
const server = REMOTE ? null : spawn(process.execPath, [require.resolve("next/dist/bin/next"), "start", "-p", PORT], { stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, NODE_NO_WARNINGS: "1", DUATEX_AI_MODE: process.env.DUATEX_AI_MODE || "mock" } });
const ready = async () => { for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + "/api/lot/x")).status) return; } catch {} await new Promise((r) => setTimeout(r, 500)); } throw new Error("server không lên"); };

try {
  await ready();
  await fetch(BASE + "/api/reset", { method: "POST" });
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2, locale: "vi-VN" });
  const page = await ctx.newPage();
  const errors = [];
  // 422 là phản hồi chủ đích khi rào chắn chặn (giá dưới ngưỡng) – không tính là lỗi
  page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("status of 422") && !m.text().includes("GL Driver")) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("dialog", (d) => d.accept());
  const shot = (name, p = page) => p.screenshot({ path: path.join(SHOTS, name), fullPage: true });

  console.log("Cảnh 0 – hành trình (trang chính)");
  await page.goto(BASE + "/");
  await page.waitForFunction(() => ["ready", "fallback"].includes(document.querySelector("[data-testid=journey]")?.dataset.stage), null, { timeout: 60000 });
  const stageMode = await page.getAttribute("[data-testid=journey]", "data-stage");
  check(stageMode === "ready", `sân khấu 3D chạy (WebGL: ${stageMode})`);
  await page.waitForTimeout(1500);
  check(!(await page.getByTestId("preloader").isVisible().catch(() => false)), "màn chờ tắt sau khi tải mô hình");
  await page.screenshot({ path: path.join(SHOTS, "00a-hanh-trinh-mo-dau.png") });
  const body0 = await page.textContent("body");
  check(body0.includes("đang thẩm định nội dung") && !body0.includes("đã cấp bằng"), "trang chính ghi đúng tình trạng đơn sáng chế");
  check(!/xơ có DPP/i.test(body0) && body0.includes("gói dữ liệu lô"), "không nhận 'xơ có DPP'");
  // cuộn qua từng chương: chương hiện hành, hình 3D và sổ lô phải đi cùng nhau
  const expectTarget = { "ruong": "field", "tram": "leaf", "tach-xo": "decort", "bong-hoa": "strands", "cui-ghep": "can", "ho-so-lo": "qr", "soi": "cone" };
  const goChapter = async (id) => {
    await page.evaluate((id) => { const el = document.getElementById(id); const r = el.getBoundingClientRect(); window.scrollTo(0, r.top + scrollY + el.offsetHeight / 2 - innerHeight / 2); }, id);
    await page.waitForTimeout(1800);
    return page.evaluate(() => ({ ch: document.querySelector("[data-testid=journey]").dataset.activeChapter, s: window.__duatexStage?.stats?.() }));
  };
  let ci = 1;
  for (const [id, target] of Object.entries(expectTarget)) {
    const st = await goChapter(id);
    check(st.ch === String(ci) && (stageMode !== "ready" || st.s?.target === target), `chương ${ci} ${id} → hình ${st.s?.target ?? "–"}`);
    if (["tram", "tach-xo", "cui-ghep", "ho-so-lo", "soi"].includes(id)) await page.screenshot({ path: path.join(SHOTS, `00-${String(ci).padStart(2, "0")}-${id}.png`) });
    if (id === "ho-so-lo" && stageMode === "ready") {
      // QR dựng từ hạt phải giải mã được: chụp nửa phải, làm mờ nhẹ như ống kính máy ảnh, đọc bằng jsQR trong trình duyệt
      await page.waitForTimeout(1500);
      const vp = page.viewportSize();
      const png = (await page.screenshot({ clip: { x: vp.width / 2, y: 0, width: vp.width / 2, height: vp.height }, scale: "css" })).toString("base64");
      await page.addScriptTag({ path: require.resolve("jsqr/dist/jsQR.js") });
      const decoded = await page.evaluate(async (b64) => {
        const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
        for (const blur of [0, 1.5, 2.5, 3.5]) {
          const c = document.createElement("canvas"); c.width = img.width / 2; c.height = img.height / 2;
          const x = c.getContext("2d"); x.filter = `blur(${blur}px)`; x.drawImage(img, 0, 0, c.width, c.height);
          const r = window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: "attemptBoth" });
          if (r) return r.data;
        }
        return null;
      }, png);
      check(decoded === `${BASE}/lot/TC-A-08-03-01`, `QR dựng từ hạt giải mã được → ${decoded ?? "không đọc được"}`);
    }
    ci++;
  }
  check((await page.getByTestId("ledger-row").count()) >= 3 && (await page.getByTestId("ledger").getAttribute("data-rows")) === "7", "sổ lô ghi đủ 7 bản ghi khi tới sợi");
  check((await page.getByTestId("machine").count()) === 6, "6 máy bông hóa");
  check((await page.getByTestId("compare").textContent()).includes("64.973"), "so sánh nước: 0 vs 64.973");
  check((await page.getByTestId("lot-card").textContent()).includes("TC-A-08-03-01"), "thẻ hồ sơ thùng cúi mẫu");
  await goChapter("kinh-te");
  await page.getByTestId("econ-gm").scrollIntoViewIfNeeded();
  await page.waitForTimeout(1600);
  check((await page.getByTestId("econ-gm").textContent()).includes("84.860"), "kinh tế: tự làm 60% → 84.860 đ/kg");
  await page.screenshot({ path: path.join(SHOTS, "00-08-kinh-te.png") });
  await page.getByTestId("econ-buy").click();
  await page.waitForFunction(() => document.querySelector("[data-testid=econ-gm]")?.textContent?.includes("21.140"), null, { timeout: 5000 });
  check(true, "chuyển 'mua 100% xơ thô' → 21.140 đ/kg");
  await page.getByTestId("econ-self").click();
  await page.waitForFunction(() => document.querySelector("[data-testid=econ-gm]")?.textContent?.includes("84.860"), null, { timeout: 5000 });
  await page.locator("#nen-tang").scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  check(await page.getByTestId("sim-banner").isVisible(), "có nhãn Dữ liệu mô phỏng");
  check((await page.locator("[data-testid^=scene-]").count()) === 7, "đủ 7 cảnh");
  check((await page.textContent("body")).includes("84.860"), "lãi gộp 84.860 trên trang chính");
  await page.screenshot({ path: path.join(SHOTS, "00-09-nen-tang.png") });

  // bản di động và chế độ giảm chuyển động
  const mob = await browser.newContext({ ...devices["iPhone 13"], locale: "vi-VN" });
  const mj = await mob.newPage();
  mj.on("pageerror", (e) => errors.push("mobile: " + e));
  await mj.goto(BASE + "/");
  await mj.waitForFunction(() => ["ready", "fallback"].includes(document.querySelector("[data-testid=journey]")?.dataset.stage), null, { timeout: 60000 });
  check((await mj.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "di động: không tràn ngang");
  await mj.waitForTimeout(1200);
  await mj.screenshot({ path: path.join(SHOTS, "00m-hanh-trinh-dien-thoai.png") });
  await mob.close();
  const rm = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce", locale: "vi-VN" });
  const rp = await rm.newPage();
  rp.on("pageerror", (e) => errors.push("reduced: " + e));
  await rp.goto(BASE + "/");
  await rp.waitForFunction(() => ["ready", "fallback"].includes(document.querySelector("[data-testid=journey]")?.dataset.stage), null, { timeout: 60000 });
  await rp.locator("#kinh-te").scrollIntoViewIfNeeded();
  check((await rp.getByTestId("econ-gm").textContent()).includes("84.860"), "giảm chuyển động: số hiện ngay, không cần hiệu ứng");
  await rm.close();

  console.log("Cảnh 0b – bảng demo");
  await page.goto(BASE + "/demo");
  check((await page.locator("[data-testid^=scene-]").count()) === 7, "bảng demo đủ 7 cảnh");
  check(await page.getByTestId("sim-banner").isVisible(), "bảng demo có nhãn mô phỏng");
  await shot("00b-bang-demo.png");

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
  // con số đội nói trong demo bán kết (kịch bản bản 5, cảnh 10): năm 2028 tự làm 50%
  await page.getByTestId("year").selectOption("2028");
  check((await page.getByTestId("gm").textContent()).includes("74.240"), "năm 2028 → 74.240 đ/kg");
  await page.getByTestId("preset-Xơ thô 200k").click();
  check((await page.getByTestId("gm").textContent()).includes("56.540"), "2028 + xơ thô 200k → 56.540 đ/kg");
  // ảnh dùng cho slide nen-tang-so: không để nút nào đang hover/focus
  await page.locator("h1").first().hover();
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS, "04c-nam-2028-xo-200k.png") });
  check((await page.getByTestId("hypotheses").textContent()).includes("H3"), "bảng H1–H5");

  console.log("Cảnh 5 – mạng lưới");
  await page.goto(BASE + "/mang-luoi");
  check((await page.getByTestId("proposal-banner").textContent()).includes("cần thống nhất với tác giả"), "ghi rõ đề xuất");
  check((await page.getByTestId("network-table").textContent()).includes("Nhà máy B"), "ẩn danh nhà máy khác");
  await shot("05-mang-luoi.png");

  console.log("Cảnh 6 – bán hàng AI");
  await page.goto(BASE + "/ban-hang");
  check((await page.getByTestId("gate").textContent()).includes("Còn thiếu 3 HĐ"), "cổng giải ngân: còn thiếu 3 hợp đồng");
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
  await page.waitForFunction(() => /Còn thiếu 2 HĐ/.test(document.querySelector("[data-testid=gate]")?.textContent ?? ""), null, { timeout: 8000 });
  check((await page.getByTestId("f-contracts").textContent()).includes("3"), "ghi hợp đồng thứ 3 → phễu 3/5, còn thiếu 2");
  check((await page.getByTestId("offer-history").textContent()).includes("CH-KTN-03"), "lịch sử chào giá có bản vừa duyệt");
  await shot("06c-ghi-hop-dong.png");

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

  console.log("Cảnh 8 – dòng tiền & kho số (T6)");
  await page.goto(BASE + "/dong-tien");
  await page.waitForLoadState("networkidle");
  check((await page.getByTestId("cash-need").textContent()).includes("6,9"), "2028 cần ứng thêm 6,9 tỷ");
  check((await page.getByTestId("cash-first-in").textContent()).includes("9"), "tiền khách về từ tuần 9");
  check((await page.getByTestId("cash-verdict").textContent()).includes("Nằm trong hạn mức tín dụng 9,0 tỷ"), "6,9 tỷ nằm trong hạn mức 9 tỷ (đề xuất)");
  await page.getByTestId("cash-year-2030").click();
  await page.getByTestId("cash-arDays").fill("15");
  await page.waitForFunction(() => document.querySelector("[data-testid=cash-freed]")?.textContent?.startsWith("+") && !document.querySelector("[data-testid=cash-freed]")?.textContent?.startsWith("+0,0"));
  check((await page.getByTestId("cash-freed").textContent()).includes("5,2"), "2030: khách trả sau 15 ngày → giải phóng 5,2 tỷ");
  check((await page.getByTestId("inventory-value").textContent()).includes("0,95"), "kho số: 0,95 tỷ tồn kho đủ chứng từ");
  await shot("08-dong-tien.png");
  const inv = await fetch(BASE + "/api/inventory").then((r) => r.json());
  check(inv.schema === "duatex.inventory-evidence/0.1" && inv.items.length === inv.totals.cans && inv.items.every((x) => x.qc.pass), "gói chứng từ tồn kho chỉ gồm thùng đạt QC");
  check(!/\(giả\)|0900\d{6}|DEMO\d/.test(JSON.stringify(inv)), "gói tồn kho không có dữ liệu cá nhân");
  await page.goto(BASE + "/tro-ly?q=" + encodeURIComponent("Năm 2028 cần ứng bao nhiêu vốn lưu động?"));
  await page.getByTestId("answer").first().waitFor({ timeout: 20000 });
  check((await page.getByTestId("answer").first().textContent()).includes("6,9 tỷ"), "trợ lý trả lời vốn lưu động từ kế hoạch tiền");

  console.log("Cảnh 9 – công thức máy (M2)");
  await page.goto(BASE + "/cong-thuc");
  await page.waitForLoadState("networkidle");
  check((await page.getByTestId("recipe-banner").textContent()).includes("giá trị minh họa"), "ghi rõ thông số minh họa");
  check((await page.getByTestId("suggest-R1-CT-XE-AB").textContent()).includes("KB-A-06-02") && (await page.getByTestId("suggest-btn-R1-CT-XE-AB").count()) === 0, "lệch đơn lẻ KB-A-06-02 → kiểm tra máy, không đổi công thức");
  await page.getByTestId("suggest-btn-R2-CT-XE-AB").click();
  check((await page.getByTestId("param-grid_mm").inputValue()) === "7", "gợi ý điểm khởi đầu: khe lưới 8 → 7 mm");
  await page.getByTestId("propose-btn").click();
  await page.getByTestId("pending-CT-XE-AB").waitFor();
  check(true, "kỹ sư gửi đề xuất v2 chờ duyệt");
  await shot("09a-cong-thuc-de-xuat.png");
  await page.getByTestId("review-note-CT-XE-AB").fill("Chạy 1 ca đối chứng, so tạp và hao hụt");
  await page.getByTestId("approve-CT-XE-AB").click();
  await page.waitForFunction(() => document.querySelector("[data-testid=recipe-version-CT-XE-AB]")?.textContent?.includes("v2"));
  check((await page.getByTestId("recipe-history").textContent()).includes("CT-XE-AB v1"), "chuyên gia duyệt → v2 ban hành, v1 vẫn trong nhật ký");
  check(await page.getByTestId("resolved-R2-CT-XE-AB").isVisible(), "gợi ý đã xử lý → chuyển sang theo dõi");
  await shot("09b-cong-thuc-ban-hanh.png");

  console.log("Cảnh 10 – phòng chạy thử (T1)");
  await page.goto(BASE + "/chay-thu");
  await page.waitForLoadState("networkidle");
  check((await page.getByTestId("h2-status").textContent()).trim() === "6/8", "H2 đo được: 6/8 lần chạy thử đạt");
  check((await page.getByTestId("trial-suggestion").textContent()).includes("TR-KTN-0"), "gợi ý cấu hình dẫn chiếu lần chạy thử đã đạt");
  check((await page.getByTestId("trial-bale").inputValue()).startsWith("KB-"), "gợi ý sẵn kiện tồn đạt QC");
  await shot("10a-chay-thu.png");
  await page.getByTestId("trial-result").selectOption("fail");
  await page.getByTestId("trial-submit").click();
  await page.getByTestId("trial-error").waitFor();
  check((await page.getByTestId("trial-error").textContent()).includes("nguyên nhân"), "không đạt mà thiếu nguyên nhân → bị chặn");
  await page.getByTestId("trial-result").selectOption("pass");
  await page.getByTestId("trial-submit").click();
  await page.waitForFunction(() => document.querySelector("[data-testid=h2-status]")?.textContent?.trim() === "7/9");
  check((await page.getByTestId("trial-msg").textContent()).includes("TR-KTN-09"), "ghi đạt TR-KTN-09 → H2 lên 7/9");
  check((await page.getByTestId("trial-prospect").inputValue()) === "KTN-10", "chuyển sang khách kế tiếp KTN-10");
  await page.goto(BASE + "/ban-hang");
  check((await page.content()).includes("KTN-09"), "phễu bán hàng có KTN-09");
  await page.goto(BASE + "/chay-thu/TR-KTN-07");
  check((await page.getByTestId("moisture-gap").textContent()).includes("sau khi QC"), "báo cáo KTN-07: ẩm tăng sau QC, không phải lỗi máy");
  check(!/\(giả\)|0900\d{6}/.test(await page.getByTestId("trial-trace").textContent()), "báo cáo chỉ hiện HTX/vùng, không tên hộ");
  await page.waitForTimeout(900); // chờ hiệu ứng hiện trang
  await shot("10b-bao-cao-chay-thu.png");
  await page.goto(BASE + "/dieu-hanh");
  check((await page.content()).includes("7/9 lần đạt"), "bảng điều hành: H2 lấy từ phòng chạy thử");
  const badTrial = await fetch(BASE + "/api/trials", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prospect: "KTN-01", result: "pass", blend: 20, ne: 30, partner: "bông", kg: 300, bale: "KB-A-08-03" }) });
  check(badTrial.status === 409, "API từ chối ghi lại khách đã có kết quả");

  console.log("Cảnh 11 – số xanh theo lô (T4, T5)");
  await page.goto(BASE + "/xanh");
  await page.waitForLoadState("networkidle");
  check((await page.getByTestId("co2-self").textContent()).includes("1.866"), "CO₂ lô tự làm 1.866 kg/t, tính từ kWh đo theo lô");
  check((await page.getByTestId("co2-gap").textContent()).includes("7,6"), "ghi rõ gấp 7,6 lần số 246 – chưa khớp");
  check((await page.getByTestId("co2-reconcile").textContent()).includes("0,086"), "chỉ ra điều kiện để khớp 246 (hệ số điện ≤ 0,086)");
  await page.getByTestId("solar-slider").fill("100");
  check((await page.getByTestId("footprint-result").textContent()).trim() === "3", "100% điện mặt trời → chỉ còn vận chuyển 3 kg/t");
  const method = await fetch(BASE + "/api/green/method").then((r) => r.json());
  check(method.schema === "duatex.co2-method/0.1" && method.boundary.excluded.length >= 3, "công bố phương pháp JSON kèm ranh giới");
  await page.getByTestId("burn-firms").click();
  await page.getByTestId("burn-error").waitFor();
  check((await page.getByTestId("burn-error").textContent()).includes("FIRMS_MAP_KEY"), "chưa có khóa FIRMS → báo rõ, không bịa dữ liệu");
  await page.getByTestId("burn-csv").fill("latitude,longitude,acq_date,confidence,frp\n20.15,105.90,2026-11-02,n,3.1\n20.16,105.91,2026-01-10,n,2.0");
  await page.getByTestId("burn-run").click();
  await page.getByTestId("burn-result").waitFor();
  check((await page.getByTestId("burn-HTX-TD").textContent()).includes("Cần kiểm tra thửa"), "điểm cháy (thử) trong vùng Tam Điệp, mùa thu lá → cần kiểm tra thửa");
  check((await page.getByTestId("burn-HTX-NT").textContent()).includes("Không thấy điểm cháy"), "Như Thanh không có điểm → vẫn cần ảnh tại thửa");
  await page.getByTestId("solar-slider").fill("0"); // ảnh cho slide: trạng thái thật, không phải kịch bản điện mặt trời
  await page.waitForTimeout(600);
  await shot("11-so-xanh.png");
  await page.goto(BASE + "/tro-ly?q=" + encodeURIComponent("Vì sao CO2 chưa khớp 246?"));
  await page.getByTestId("answer").first().waitFor({ timeout: 20000 });
  check((await page.getByTestId("answer").first().textContent()).includes("1.866"), "trợ lý giải thích chênh lệch CO₂ từ dữ liệu lô");

  check(errors.length === 0, `không lỗi console (${errors.length})`);
  if (errors.length) console.log(errors.slice(0, 5));
  await browser.close();
} catch (e) {
  failures++;
  console.error(e);
} finally {
  await fetch(BASE + "/api/reset", { method: "POST" }).catch(() => {});
  server?.kill("SIGTERM");
  console.log(`\n${passes} đạt, ${failures} lỗi`);
  process.exit(failures ? 1 : 0);
}
