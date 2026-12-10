// Phim giới thiệu DứaTex OS: một timeline GSAP dừng sẵn, tua đến từng khung hình bằng window.seek(t) (render.mjs gọi).
/* global gsap */
const FPS = 30;
const DURATION = 96;
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const K = 1356 / 1600; // màn hình laptop trong phim / viewport khi chụp

const tl = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
const E = { in: "power3.out", io: "power2.inOut", expo: "expo.out" };

function scene(id, a, b, fadeOut = true, fadeIn = 0.6) {
  tl.fromTo(id, { opacity: 0 }, { opacity: 1, duration: fadeIn, ease: "none" }, a);
  if (fadeOut) tl.to(id, { opacity: 0, duration: 0.6, ease: "none" }, b - 0.6);
}
// Chuyển chương: cảnh mới lộ ra theo đường gạt từ dưới lên, mép gạt là một vạch vàng mảnh.
function wipe(id, at, dur = 0.9) {
  tl.fromTo(id, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: dur, ease: "power3.inOut" }, at);
  tl.fromTo("#wipe", { top: 1080, opacity: 1 }, { top: -2, duration: dur, ease: "power3.inOut" }, at);
  tl.set("#wipe", { opacity: 0 }, at + dur);
}
function lines(sel, at, stagger = 0.12) {
  tl.fromTo(`${sel} .line > span`, { yPercent: 115 }, { yPercent: 0, duration: 1.0, ease: E.expo, stagger }, at);
}
function box(el, r, pad = 10) {
  Object.assign(el.style, { left: `${r.x * K - pad}px`, top: `${r.y * K - pad}px`, width: `${r.width * K + pad * 2}px`, height: `${r.height * K + pad * 2}px` });
}
// Phóng laptop sao cho điểm (x, y) theo toạ độ viewport chụp nằm ở (cx, cy) của khung hình.
function zoomTo(lap, x, y, s, cx, cy, at, dur = 1.6) {
  const L = { x: parseFloat(lap.style.left), y: parseFloat(lap.style.top) };
  const p = { x: 22 + x * K, y: 22 + y * K };
  tl.to(lap, { x: cx - L.x - p.x * s, y: cy - L.y - p.y * s, scale: s, duration: dur, ease: E.io }, at);
}
function cursorTo(cur, x, y, at, dur = 1.1) {
  tl.to(cur, { left: x * K - 6, top: y * K - 4, duration: dur, ease: E.io }, at);
}
function click(cur, rip, at) {
  tl.to(cur, { scale: 0.82, duration: 0.1, yoyo: true, repeat: 1, ease: "none" }, at);
  tl.fromTo(rip, { opacity: 0.9, scale: 0.3 }, { opacity: 0, scale: 1.6, duration: 0.7, ease: "power2.out" }, at);
}
const vi = (n, d = 0) => n.toLocaleString("vi-VN", { minimumFractionDigits: d, maximumFractionDigits: d });

async function build() {
  const shots = await (await fetch("shots/shots.json")).json();
  gsap.set(".laptop, .phone", { transformOrigin: "0 0" });

  // S1 · đốt lá (0–7.2)
  scene("#s1", 0, 7.4);
  tl.fromTo("#fire", { scale: 1.04 }, { scale: 1.16, duration: 7.4, ease: "none" }, 0);
  tl.from("#s1 .kicker", { opacity: 0, x: -30, duration: 0.8 }, 0.6);
  lines("#s1 .h1", 0.9, 0.22);
  tl.from("#s1n", { opacity: 0, y: 24, duration: 0.8 }, 3.4);
  const c1 = { v: 0 };
  tl.to(c1, { v: 63000, duration: 1.8, ease: "power2.out", onUpdate: () => { $("#s1count").textContent = "~" + vi(Math.round(c1.v / 100) * 100); } }, 3.5);

  // S2 · ruộng dứa (7–13)
  scene("#s2", 7, 13.4);
  tl.fromTo("#s2img", { scale: 1.22, xPercent: -2 }, { scale: 1.06, xPercent: 2, duration: 6.4, ease: "none" }, 7);
  lines("#s2 .h2", 7.7, 0.25);

  // S3 · sáng chế (13–23)
  scene("#s3", 12.8, 23.3);
  const ph = $$("#s3photos .ph");
  ph.forEach((f, i) => {
    const a = 12.8 + i * 2.5;
    if (i) tl.fromTo(f, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: "none" }, a);
    tl.fromTo(f.querySelector("img"), { scale: 1.16 }, { scale: 1.02, duration: 3.2, ease: "none" }, a);
  });
  tl.from("#s3 .kicker", { opacity: 0, x: -30, duration: 0.8 }, 13.4);
  lines("#s3 .h1", 13.6, 0.2);
  tl.from("#s3steps .chip", { opacity: 0, y: 20, duration: 0.6, stagger: 0.55 }, 15.6);
  tl.from("#s3legal", { opacity: 0, y: 40, duration: 0.9 }, 18.4);
  tl.fromTo("#s3legal", { boxShadow: "0 0 0 0 rgba(233,185,73,0)" }, { boxShadow: "0 0 0 3px rgba(233,185,73,.9)", duration: 0.5, yoyo: true, repeat: 1 }, 19.4);

  // S4 · 3D dựng bằng Blender (23–33.6): ruộng dứa → máy tách xơ → thùng cúi có thẻ hồ sơ lô
  scene("#s4", 22.9, 33.6);
  for (const [id, a] of HERO) {
    tl.fromTo(id, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "none" }, a);
    tl.to(id, { opacity: 0, duration: 0.3, ease: "none" }, a + 3.6);
  }
  lines("#s4a", 23.5, 0.18);
  tl.to("#s4a", { opacity: 0, y: -30, duration: 0.5, ease: "power2.in" }, 26.0);
  tl.fromTo("#s4chip", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6 }, 27.0);
  tl.to("#s4chip", { opacity: 0, duration: 0.4 }, 29.7);
  tl.fromTo("#flash", { opacity: 0 }, { opacity: 0.18, duration: 0.08, yoyo: true, repeat: 1, ease: "none" }, 30.9);
  tl.fromTo("#s4b", { opacity: 0, y: 40, filter: "blur(12px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 1.1, ease: E.expo }, 30.9);

  // cảnh sản phẩm nền sáng: giảm tối góc và hạt
  tl.to("#vignette", { opacity: 0.25, duration: 0.6, ease: "none" }, 33);
  tl.to("#vignette", { opacity: 1, duration: 0.6, ease: "none" }, 79.8);

  // S5 · trạm HTX (33–41) – vào chương sản phẩm bằng cú gạt từ dưới lên (trùng tiếng whoosh 33 s)
  scene("#s5", 32.9, 41.4, true, 0.01);
  wipe("#s5", 32.9);
  tl.fromTo("#s5phone", { y: 260, rotation: 6, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 1.3, ease: E.expo }, 33.2);
  tl.from("#s5 .kicker", { opacity: 0, x: -30, duration: 0.8 }, 33.5);
  lines("#s5 .h2", 33.7, 0.2);
  tl.from("#s5chips .chip", { opacity: 0, x: -30, duration: 0.6, stagger: 0.45 }, 35.0);
  const tramH = (shots.tram.full * 372) / 390;
  tl.to("#s5img", { y: -(tramH - 832), duration: 4.6, ease: E.io }, 35.6);

  // S6 · hồ sơ lô (41–49)
  scene("#s6", 41, 49.4);
  tl.fromTo("#s6phone", { y: 260, rotation: -6, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 1.3, ease: E.expo }, 41.2);
  tl.from("#s6 .kicker", { opacity: 0, x: -30, duration: 0.8 }, 41.5);
  lines("#s6 .h2", 41.7, 0.2);
  tl.from("#s6chips .chip", { opacity: 0, x: -30, duration: 0.6, stagger: 0.45 }, 43.0);
  const lotH = (shots.lot.full * 372) / 390;
  tl.to("#s6img", { y: -Math.min(lotH - 832, 1000), duration: 5.0, ease: E.io }, 43.2);

  // S7 · nhà máy – lô bất thường (49–57)
  scene("#s7", 49, 57.4);
  const ab = shots["lo-bat-thuong"].rects["anomaly-box"];
  box($("#s7hl"), ab);
  tl.fromTo("#s7lap", { y: 140, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 1.3, ease: E.expo }, 49.2);
  tl.fromTo("#s7hl", { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 0.5 }, 50.8);
  zoomTo($("#s7lap"), ab.x + ab.width / 2, ab.y + ab.height / 2, 1.42, 960, 330, 51.4);
  tl.from("#s7cap", { opacity: 0, y: 40, duration: 0.8 }, 52.4);

  // S8 · trợ lý AI (57–65)
  scene("#s8", 57, 65.4);
  const tr = shots["tro-ly"].rects;
  box($("#s8hl"), tr.answer);
  $("#s8rip").style.left = `${(tr["chat-send"].x + tr["chat-send"].width / 2) * K}px`;
  $("#s8rip").style.top = `${(tr["chat-send"].y + 20) * K}px`;
  tl.fromTo("#s8lap", { y: 140, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 1.3, ease: E.expo }, 57.2);
  cursorTo("#s8cur", tr["chat-send"].x + 30, tr["chat-send"].y + 20, 57.9);
  click("#s8cur", "#s8rip", 59.1);
  tl.fromTo("#s8q", { opacity: 1 }, { opacity: 0, duration: 0.35, ease: "none" }, 59.4);
  tl.fromTo("#s8hl", { opacity: 0 }, { opacity: 1, duration: 0.5 }, 60.0);
  tl.to("#s8cur", { opacity: 0, duration: 0.3 }, 60.0);
  zoomTo($("#s8lap"), tr.answer.x + tr.answer.width / 2, tr.answer.y + tr.answer.height / 2, 1.45, 820, 400, 60.3);
  tl.from("#s8cap", { opacity: 0, y: 40, duration: 0.8 }, 61.0);

  // S9 · bán hàng AI (65–72.5)
  scene("#s9", 65, 72.9);
  const cg = shots["chao-gia"].rects, ok = shots["chao-gia-ok"].rects;
  box($("#s9hl"), { ...cg.draft, height: Math.min(cg.draft.height, 990 - cg.draft.y) }, 6);
  box($("#s9hl2"), ok["studio-done"], 10);
  $("#s9rip").style.left = `${(cg["approve-btn"].x + cg["approve-btn"].width / 2) * K}px`;
  $("#s9rip").style.top = `${(cg["approve-btn"].y + cg["approve-btn"].height / 2) * K}px`;
  tl.fromTo("#s9lap", { y: 140, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 1.3, ease: E.expo }, 65.2);
  tl.fromTo("#s9hl", { opacity: 0 }, { opacity: 1, duration: 0.5 }, 66.2);
  tl.from("#s9cap", { opacity: 0, y: 40, duration: 0.8 }, 66.6);
  cursorTo("#s9cur", cg["approve-btn"].x + cg["approve-btn"].width / 2, cg["approve-btn"].y + 18, 67.3);
  click("#s9cur", "#s9rip", 68.6);
  tl.to("#s9hl", { opacity: 0, duration: 0.3 }, 68.8);
  tl.to("#s9cur", { opacity: 0, duration: 0.3 }, 68.9);
  tl.fromTo("#s9ok", { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "none" }, 68.9);
  tl.fromTo("#s9hl2", { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 0.5 }, 69.4);
  zoomTo($("#s9lap"), ok["studio-done"].x + 240, ok["studio-done"].y, 1.5, 700, 360, 69.6, 1.4);

  // S10 · tường màn hình (72.5–80)
  scene("#s10", 72.5, 80.4);
  gsap.set("#wall", { rotationX: 14, rotationY: -16, z: -200, transformOrigin: "50% 50%" });
  tl.fromTo("#wall", { x: 0, y: 60 }, { x: -980, y: 20, duration: 7.9, ease: "none" }, 72.5);
  tl.from("#wall .tile", { opacity: 0, z: -500, y: 80, duration: 1.0, stagger: 0.12, ease: E.expo }, 72.6);
  lines("#s10t", 74.4);
  tl.from("#s10s", { opacity: 0, y: 20, duration: 0.8 }, 75.4);

  // S11 · con số (80–88.5)
  scene("#s11", 79.9, 88.9, true, 0.01);
  wipe("#s11", 79.9);
  tl.fromTo("#s11img", { scale: 1.15 }, { scale: 1.02, duration: 8.9, ease: "none" }, 80);
  tl.from("#s11 .kicker", { opacity: 0, x: -30, duration: 0.8 }, 80.4);
  lines("#s11 .h2", 80.6);
  const ks = [
    ["#k1", 84860, 0], ["#k2", 33.4, 1], ["#k3", 54, 0], ["#k4", 2.9, 1],
  ];
  ks.forEach(([id, v, d], i) => {
    const o = { v: 0 }, at = 81.6 + i * 0.35;
    tl.to(o, { v, duration: 1.8, ease: "power3.out", onUpdate: () => { $(id).textContent = vi(o.v, d); } }, at);
    tl.from($(id).closest(".kpi"), { opacity: 0, y: 40, duration: 0.8 }, at);
    tl.to($(id).closest(".kpi").querySelector(".bar"), { width: 160, duration: 1.2, ease: E.io }, at + 0.3);
  });
  tl.from("#s11s", { opacity: 0, y: 24, duration: 0.8 }, 84.4);

  // S12 · kết (88.5–96)
  scene("#s12", 88.5, 96, false);
  tl.from("#s12c > *", { opacity: 0, y: 30, duration: 1.0, stagger: 0.18, ease: E.expo }, 88.9);
  tl.from("#s12f", { opacity: 0, duration: 1.0 }, 90.6);
  tl.to("body", { opacity: 0, duration: 0.9, ease: "none" }, 95.1);
  tl.set({}, {}, DURATION);
}

// --- Cảnh 3D: chuỗi ảnh Cycles 108 khung/cảnh (dist/hero/<cảnh>_0001.jpg …) ---
const HERO = [["#h_field", 22.9], ["#h_decort", 26.5], ["#h_can", 30.0]];
async function stepHero(t) {
  for (const [id, a] of HERO) {
    if (t < a - 0.05 || t > a + 3.95) continue;
    const f = Math.min(108, Math.max(1, Math.floor((t - a) * FPS) + 1));
    await setImg($(id), `dist/hero/${id.slice(3)}_${pad(f)}.jpg`);
  }
}

const fire = $("#fire");
const pad = (n) => String(n).padStart(4, "0");
async function setImg(img, src) {
  if (img.getAttribute("src") === src) return;
  img.src = src;
  await img.decode().catch(() => {});
}

window.seek = async (t) => {
  tl.seek(t, false);
  if (t < 7.6) await setImg(fire, `dist/fire/${pad(Math.min(window.FIRE_FRAMES || 1, Math.floor(t * FPS) + 1))}.jpg`);
  await stepHero(t);
  $("#grain").style.backgroundImage = `url(assets/grain${Math.floor(t * FPS) % 4}.png)`;
  return true;
};

window.ready = (async () => {
  await document.fonts.ready;
  await Promise.all([
    document.fonts.load("500 90px 'Fraunces Variable'", "ữ"),
    document.fonts.load("500 30px 'Be Vietnam Pro'", "ữ"),
    document.fonts.load("500 20px 'IBM Plex Mono'", "A"),
  ]);
  await build();
  await Promise.all($$("img").map((i) => (i.complete ? i.decode().catch(() => {}) : new Promise((r) => (i.onload = () => r())))));
  for (const g of [0, 1, 2, 3]) { const i = new Image(); i.src = `assets/grain${g}.png`; await i.decode(); }
  return { duration: DURATION, fps: FPS, fonts: document.fonts.check("500 90px 'Fraunces Variable'", "ữ") && document.fonts.check("500 30px 'Be Vietnam Pro'", "ữ") };
})();
