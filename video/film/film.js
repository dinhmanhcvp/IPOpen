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
  if (fadeIn > 0.1 && a > 1) sfx(a + fadeIn / 2, "whoosh", 0.7);
  tl.fromTo(id, { opacity: 0 }, { opacity: 1, duration: fadeIn, ease: "none" }, a);
  if (fadeOut) tl.to(id, { opacity: 0, duration: 0.6, ease: "none" }, b - 0.6);
}
// Chuyển chương: cảnh mới lộ ra theo đường gạt từ dưới lên, mép gạt là một vạch vàng mảnh.
function wipe(id, at, dur = 0.9) {
  tl.fromTo(id, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: dur, ease: "power3.inOut" }, at);
  tl.fromTo("#wipe", { top: 1080, opacity: 1 }, { top: -2, duration: dur, ease: "power3.inOut" }, at);
  tl.set("#wipe", { opacity: 0 }, at + dur);
  sfx(at + dur * 0.45, "whoosh", 1.1);
}
// Nhạc 120 BPM (nhạc tham chiếu kéo từ 118,2), phách mạnh ở 31 s → mọi mốc chữ/cắt bám lưới 1/8 nốt = 0,25 s.
const q = (t) => Math.round(t * 4) / 4;
// Danh sách tiếng động: soundtrack.py đọc dist/sfx.json (render.mjs ghi ra) để đặt SFX đúng khung hình.
const SFX = [];
const sfx = (t, type, gain = 1) => SFX.push({ t: +t.toFixed(3), type, gain });
let seed = 7;
const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); };

// Tách chữ thành từng từ (giữ màu của span lồng bên trong).
function splitWords(root) {
  if (!root.dataset.split) {
    root.dataset.split = 1;
    const walk = (n) => {
      for (const c of [...n.childNodes]) {
        if (c.nodeType === 1) { walk(c); continue; }
        if (c.nodeType !== 3) continue;
        const f = document.createDocumentFragment();
        for (const part of c.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { f.append(part); continue; }
          const w = document.createElement("span");
          w.className = "w";
          w.textContent = part;
          f.append(w);
        }
        c.replaceWith(f);
      }
    };
    walk(root);
  }
  return [...root.querySelectorAll(".w")];
}
// Kiểu tham chiếu: từng từ bật ra đúng phách, nhòe → nét, hơi phóng to rồi về cỡ.
function lines(sel, at) {
  const ws = $$(sel).flatMap(splitWords);
  const step = ws.length > 8 ? 0.125 : 0.25;
  ws.forEach((w, i) => {
    const t = q(at) + i * step;
    tl.fromTo(w, { opacity: 0, filter: "blur(16px)", scale: 1.32, y: 12 }, { opacity: 1, filter: "blur(0px)", scale: 1, y: 0, duration: 0.5, ease: E.expo }, t);
    if (step === 0.25 || i % 2 === 0) sfx(t, "tick", 0.8);
  });
}
// Lia nhanh có nhòe chuyển động ngang (bộ lọc SVG #mbA/#mbB) thay cho mờ chéo giữa các cảnh sản phẩm.
let whipN = 0;
function whip(outId, inId, at, dir = 1) {
  const d = 0.4, fo = whipN % 2 ? "B" : "A", fi = whipN % 2 ? "A" : "B";
  whipN++;
  tl.set(outId, { filter: `url(#mb${fo})` }, at - d);
  tl.to(outId, { x: -900 * dir, duration: d, ease: "power3.in" }, at - d);
  tl.fromTo(`#mb${fo}b`, { attr: { stdDeviation: "0 0" } }, { attr: { stdDeviation: "70 0" }, duration: d, ease: "power2.in" }, at - d);
  tl.set(outId, { opacity: 0, filter: "none", x: 0 }, at);
  tl.set(inId, { opacity: 1, filter: `url(#mb${fi})` }, at);
  tl.fromTo(inId, { x: 1100 * dir }, { x: 0, duration: 0.7, ease: "expo.out" }, at);
  tl.fromTo(`#mb${fi}b`, { attr: { stdDeviation: "70 0" } }, { attr: { stdDeviation: "0 0" }, duration: 0.45, ease: "power2.out" }, at);
  tl.set(inId, { filter: "none" }, at + 0.46);
  sfx(at - 0.15, "whip");
}
// "Xong" kiểu tham chiếu: vòng tròn bật ra, dấu tích tự vẽ, pháo giấy bung rồi rơi.
function done(id, at) {
  const root = $(id);
  tl.fromTo(root, { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1, duration: 0.55, ease: "back.out(2.2)" }, at);
  tl.fromTo(`${id} .tick`, { strokeDashoffset: 60 }, { strokeDashoffset: 0, duration: 0.4, ease: "power2.out" }, at + 0.2);
  tl.to(root, { opacity: 0, y: -20, duration: 0.5, ease: "power2.in" }, at + 2.4);
  const box = root.querySelector(".confetti");
  const cols = ["#E3AE45", "#B8862A", "#9CC26B", "#3C6E4E", "#00836F", "#10322A"];
  for (let i = 0; i < 46; i++) {
    const p = document.createElement("i");
    p.style.background = cols[i % cols.length];
    p.style.width = `${rnd(8, 18)}px`;
    p.style.height = `${rnd(5, 11)}px`;
    box.append(p);
    const a = rnd(0, Math.PI * 2), r = rnd(160, 420);
    tl.fromTo(p, { x: 0, y: 0, rotation: 0, opacity: 1, scale: 0.4 },
      { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.75 - 60, rotation: rnd(-360, 360), scale: 1, duration: 0.8, ease: "power3.out" }, at + 0.05);
    tl.to(p, { y: `+=${rnd(260, 480)}`, rotation: `+=${rnd(-240, 240)}`, opacity: 0, duration: 1.4, ease: "power1.in" }, at + 0.85);
  }
  sfx(at, "pop");
  sfx(at + 0.05, "confetti");
  sfx(at + 0.2, "chime");
}
function box(el, r, pad = 10) {
  Object.assign(el.style, { left: `${r.x * K - pad}px`, top: `${r.y * K - pad}px`, width: `${r.width * K + pad * 2}px`, height: `${r.height * K + pad * 2}px` });
}
// Phóng laptop sao cho điểm (x, y) theo toạ độ viewport chụp nằm ở (cx, cy) của khung hình.
function zoomTo(lap, x, y, s, cx, cy, at, dur = 1.6) {
  const L = { x: parseFloat(lap.style.left), y: parseFloat(lap.style.top) };
  const p = { x: 22 + x * K, y: 22 + y * K };
  tl.to(lap, { x: cx - L.x - p.x * s, y: cy - L.y - p.y * s, scale: s, duration: dur, ease: E.io }, at);
  sfx(at + dur * 0.3, "zoom", 0.8);
}
function cursorTo(cur, x, y, at, dur = 1.1) {
  tl.to(cur, { left: x * K - 6, top: y * K - 4, duration: dur, ease: E.io }, at);
}
function click(cur, rip, at) {
  tl.to(cur, { scale: 0.82, duration: 0.1, yoyo: true, repeat: 1, ease: "none" }, at);
  tl.fromTo(rip, { opacity: 0.9, scale: 0.3 }, { opacity: 0, scale: 1.6, duration: 0.7, ease: "power2.out" }, at);
  sfx(at, "click");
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
  for (let k = 0; k < 14; k++) sfx(3.5 + 1.8 * (1 - Math.sqrt(1 - k / 14)), "count", 0.6);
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
  tl.from("#s3steps .chip", { opacity: 0, y: 20, filter: "blur(10px)", duration: 0.6, stagger: 0.5 }, 15.5);
  for (let k = 0; k < 4; k++) sfx(15.5 + k * 0.5, "pop", 0.6);
  tl.from("#s3legal", { opacity: 0, y: 40, duration: 0.9 }, 18.4);
  tl.fromTo("#s3legal", { boxShadow: "0 0 0 0 rgba(233,185,73,0)" }, { boxShadow: "0 0 0 3px rgba(233,185,73,.9)", duration: 0.5, yoyo: true, repeat: 1 }, 19.5);
  sfx(18.5, "slide", 0.8);
  sfx(19.5, "chime", 0.6);

  // S4 · 3D dựng bằng Blender (23–33.6): ruộng dứa → máy tách xơ → thùng cúi có thẻ hồ sơ lô
  scene("#s4", 22.9, 33.6);
  for (const [id, a] of HERO) {
    tl.fromTo(id, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "none" }, a);
    tl.to(id, { opacity: 0, duration: 0.3, ease: "none" }, a + 3.6);
    if (a > 23) sfx(a, "swoosh");
  }
  lines("#s4a", 23.5, 0.18);
  tl.to("#s4a", { opacity: 0, y: -30, duration: 0.5, ease: "power2.in" }, 26.0);
  tl.fromTo("#s4chip", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6 }, 27.0);
  tl.to("#s4chip", { opacity: 0, duration: 0.4 }, 29.7);
  tl.fromTo("#flash", { opacity: 0 }, { opacity: 0.18, duration: 0.08, yoyo: true, repeat: 1, ease: "none" }, 31.0);
  tl.fromTo("#s4b", { opacity: 0, scale: 1.18, filter: "blur(18px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 1.0, ease: E.expo }, 31.0);
  tl.fromTo("#s4star", { opacity: 0, scale: 0, rotation: -90 }, { opacity: 1, scale: 1.4, rotation: 45, duration: 0.45, ease: "back.out(2)" }, 31.0);
  tl.to("#s4star", { opacity: 0, scale: 0.2, rotation: 135, duration: 0.5, ease: "power2.in" }, 31.5);
  sfx(31.0, "riser"); // giây kết thúc
  sfx(31.0, "impact");
  sfx(31.0, "chime", 0.7);

  // cảnh sản phẩm nền sáng: giảm tối góc và hạt
  tl.to("#vignette", { opacity: 0.25, duration: 0.6, ease: "none" }, 33);
  tl.to("#vignette", { opacity: 1, duration: 0.6, ease: "none" }, 79.8);
  // nền body sáng trong chương sản phẩm: cú lia không để lộ dải xanh rừng phía sau
  tl.set("body", { backgroundColor: "#FBFAF6" }, 33.8);
  tl.set("body", { backgroundColor: "#10322A" }, 80.8);

  // S5 · trạm HTX (33–41) – vào chương sản phẩm bằng cú gạt từ dưới lên (trùng tiếng whoosh 33 s)
  scene("#s5", 32.9, 41, false, 0.01);
  wipe("#s5", 32.9);
  tl.fromTo("#s5phone", { y: 260, rotation: 6, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 1.3, ease: E.expo }, 33.25);
  sfx(33.25, "slide");
  [35.0, 35.5, 36.0].forEach((t) => sfx(t, "pop", 0.5));
  tl.from("#s5 .kicker", { opacity: 0, x: -30, duration: 0.8 }, 33.5);
  lines("#s5 .h2", 33.7, 0.2);
  tl.from("#s5chips .chip", { opacity: 0, x: -30, filter: "blur(8px)", duration: 0.6, stagger: 0.5 }, 35.0);
  const tramH = (shots.tram.full * 372) / 390;
  tl.to("#s5img", { y: -(tramH - 832), duration: 4.6, ease: E.io }, 35.6);

  // S6 · hồ sơ lô (41–49)
  scene("#s6", 41, 49, false, 0.01);
  whip("#s5", "#s6", 41, 1);
  tl.fromTo("#s6phone", { y: 70, rotation: -3, opacity: 1 }, { y: 0, rotation: 0, opacity: 1, duration: 1.3, ease: E.expo }, 41.2);
  tl.from("#s6 .kicker", { opacity: 0, x: -30, duration: 0.8 }, 41.5);
  lines("#s6 .h2", 41.7, 0.2);
  tl.from("#s6chips .chip", { opacity: 0, x: -30, filter: "blur(8px)", duration: 0.6, stagger: 0.5 }, 43.0);
  [43.0, 43.5, 44.0].forEach((t) => sfx(t, "pop", 0.5));
  sfx(41.25, "slide");
  const lotH = (shots.lot.full * 372) / 390;
  tl.to("#s6img", { y: -Math.min(lotH - 832, 1000), duration: 5.0, ease: E.io }, 43.2);

  // S7 · nhà máy – lô bất thường (49–57)
  scene("#s7", 49, 57, false, 0.01);
  whip("#s6", "#s7", 49, -1);
  const ab = shots["lo-bat-thuong"].rects["anomaly-box"];
  box($("#s7hl"), ab);
  tl.fromTo("#s7lap", { y: 50, opacity: 1, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 1.3, ease: E.expo }, 49.2);
  tl.fromTo("#s7hl", { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 0.5 }, 51.0);
  sfx(51.0, "pop", 0.8);
  zoomTo($("#s7lap"), ab.x + ab.width / 2, ab.y + ab.height / 2, 1.42, 960, 330, 51.4);
  tl.from("#s7cap", { opacity: 0, y: 40, filter: "blur(10px)", duration: 0.8 }, 52.5);
  sfx(52.5, "slide", 0.7);

  // S8 · trợ lý AI (57–65)
  scene("#s8", 57, 65, false, 0.01);
  whip("#s7", "#s8", 57, 1);
  const tr = shots["tro-ly"].rects;
  box($("#s8hl"), tr.answer);
  $("#s8rip").style.left = `${(tr["chat-send"].x + tr["chat-send"].width / 2) * K}px`;
  $("#s8rip").style.top = `${(tr["chat-send"].y + 20) * K}px`;
  tl.fromTo("#s8lap", { y: 50, opacity: 1, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 1.3, ease: E.expo }, 57.2);
  cursorTo("#s8cur", tr["chat-send"].x + 30, tr["chat-send"].y + 20, 57.9);
  click("#s8cur", "#s8rip", 59.1);
  tl.fromTo("#s8q", { opacity: 1 }, { opacity: 0, duration: 0.35, ease: "none" }, 59.4);
  tl.fromTo("#s8hl", { opacity: 0 }, { opacity: 1, duration: 0.5 }, 60.0);
  sfx(60.0, "pop", 0.8);
  tl.to("#s8cur", { opacity: 0, duration: 0.3 }, 60.0);
  zoomTo($("#s8lap"), tr.answer.x + tr.answer.width / 2, tr.answer.y + tr.answer.height / 2, 1.45, 820, 400, 60.3);
  tl.from("#s8cap", { opacity: 0, y: 40, filter: "blur(10px)", duration: 0.8 }, 61.0);
  sfx(61.0, "slide", 0.7);

  // S9 · bán hàng AI (65–72.5)
  scene("#s9", 65, 72.5, false, 0.01);
  whip("#s8", "#s9", 65, -1);
  const cg = shots["chao-gia"].rects, ok = shots["chao-gia-ok"].rects;
  box($("#s9hl"), { ...cg.draft, height: Math.min(cg.draft.height, 990 - cg.draft.y) }, 6);
  box($("#s9hl2"), ok["studio-done"], 10);
  $("#s9rip").style.left = `${(cg["approve-btn"].x + cg["approve-btn"].width / 2) * K}px`;
  $("#s9rip").style.top = `${(cg["approve-btn"].y + cg["approve-btn"].height / 2) * K}px`;
  tl.fromTo("#s9lap", { y: 50, opacity: 1, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 1.3, ease: E.expo }, 65.2);
  tl.fromTo("#s9hl", { opacity: 0 }, { opacity: 1, duration: 0.5 }, 66.2);
  tl.from("#s9cap", { opacity: 0, y: 40, filter: "blur(10px)", duration: 0.8 }, 66.5);
  sfx(66.25, "pop", 0.8);
  sfx(66.5, "slide", 0.7);
  cursorTo("#s9cur", cg["approve-btn"].x + cg["approve-btn"].width / 2, cg["approve-btn"].y + 18, 67.3);
  click("#s9cur", "#s9rip", 68.5);
  tl.to("#s9hl", { opacity: 0, duration: 0.3 }, 68.8);
  tl.to("#s9cur", { opacity: 0, duration: 0.3 }, 68.9);
  tl.fromTo("#s9ok", { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "none" }, 68.9);
  tl.fromTo("#s9hl2", { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 0.5 }, 69.4);
  zoomTo($("#s9lap"), ok["studio-done"].x + 240, ok["studio-done"].y, 1.5, 700, 360, 69.6, 1.4);
  done("#s9done", 69.0);

  // S10 · tường màn hình (72.5–80)
  scene("#s10", 72.5, 80.4, true, 0.01);
  whip("#s9", "#s10", 72.5, 1);
  gsap.set("#wall", { rotationX: 14, rotationY: -16, z: -200, transformOrigin: "50% 50%" });
  tl.fromTo("#wall", { x: 0, y: 60 }, { x: -980, y: 20, duration: 7.9, ease: "none" }, 72.5);
  // Bão thẻ kiểu tham chiếu: từng màn hình lao ra từ sâu, xoay lệch, nhòe rồi khớp vào tường – mỗi thẻ một nửa phách.
  $$("#wall .tile").forEach((el, i) => {
    const t = 72.75 + i * 0.25;
    tl.fromTo(el, { opacity: 0, z: -1800, x: rnd(-500, 500), y: rnd(-300, 300), rotationX: rnd(-55, 55), rotationY: rnd(-75, 75), rotationZ: rnd(-25, 25), filter: "blur(14px)" },
      { opacity: 1, z: 0, x: 0, y: 0, rotationX: 0, rotationY: 0, rotationZ: 0, filter: "blur(0px)", duration: 0.9, ease: E.expo }, t);
    sfx(t, "swoosh", 0.55);
  });
  lines("#s10t", 75.0);
  // Cụm từ cộng dồn tại chỗ (kiểu "Books. Audio. Video"): cụm mới màu nhấn, cụm cũ lùi về màu phụ.
  $$("#s10s .p3").forEach((el, i) => {
    const t = 76.5 + i * 0.75;
    tl.fromTo(el, { opacity: 0, filter: "blur(12px)", x: 20 }, { opacity: 1, filter: "blur(0px)", x: 0, duration: 0.5, ease: E.expo }, t);
    tl.fromTo(el, { color: "#B8862A" }, { color: "#47534D", duration: 0.4, ease: "none" }, t + 0.75);
    sfx(t, "tick", 1);
  });

  // S11 · con số (80–88.5)
  scene("#s11", 79.9, 89.4, true, 0.01);
  wipe("#s11", 79.9);
  tl.fromTo("#s11img", { scale: 1.15 }, { scale: 1.02, duration: 8.9, ease: "none" }, 80);
  tl.from("#s11 .kicker", { opacity: 0, x: -30, duration: 0.8 }, 80.4);
  lines("#s11 .h2", 80.6);
  const ks = [
    ["#k1", 84860, 0], ["#k2", 33.4, 1], ["#k3", 54, 0], ["#k4", 2.9, 1],
  ];
  ks.forEach(([id, v, d], i) => {
    const o = { v: 0 }, at = 81.5 + i * 0.5;
    tl.to(o, { v, duration: 1.8, ease: "power3.out", onUpdate: () => { $(id).textContent = vi(o.v, d); } }, at);
    tl.from($(id).closest(".kpi"), { opacity: 0, y: 40, duration: 0.8 }, at);
    tl.to($(id).closest(".kpi").querySelector(".bar"), { width: 160, duration: 1.2, ease: E.io }, at + 0.3);
    sfx(at, "pop", 0.7);
    for (let k = 0; k < 8; k++) sfx(at + 1.8 * (1 - Math.cbrt(1 - k / 8)), "count", 0.45);
  });
  tl.from("#s11s", { opacity: 0, y: 24, filter: "blur(10px)", duration: 0.8 }, 84.5);
  sfx(89.0, "riser", 0.8);

  // S12 · kết (88.5–96)
  scene("#s12", 88.8, 96, false, 0.6);
  // Kết kiểu tham chiếu: ngôi sao vàng bay theo cung, để lại vệt, đáp xuống thành biểu tượng; chữ trượt ra từ tâm.
  const P0 = [330, 930], P1 = [620, 60], P2 = [960, 344], star = { p: 0 };
  const bez = (p) => [0, 1].map((k) => (1 - p) ** 2 * P0[k] + 2 * (1 - p) * p * P1[k] + p * p * P2[k]);
  tl.fromTo(star, { p: 0 }, { p: 1, duration: 0.95, ease: "power2.inOut", onUpdate: () => {
    const [x, y] = bez(star.p);
    gsap.set("#s12star", { x: x - 30, y: y - 30, rotation: star.p * 540 });
  } }, 89.0);
  tl.fromTo("#s12star", { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3 }, 89.0);
  tl.fromTo("#s12trail", { strokeDashoffset: 1400 }, { strokeDashoffset: 0, duration: 0.95, ease: "power2.inOut" }, 89.0);
  tl.to("#s12trail", { opacity: 0, duration: 0.6 }, 89.7);
  tl.to("#s12star", { scale: 2.2, opacity: 0, duration: 0.35, ease: "power2.out" }, 89.95);
  tl.fromTo("#s12c > svg", { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(2.4)" }, 89.95);
  tl.fromTo("#s12word", { clipPath: "inset(0% 50% 0% 50%)", filter: "blur(10px)" }, { clipPath: "inset(0% 0% 0% 0%)", filter: "blur(0px)", duration: 0.8, ease: E.expo }, 90.25);
  lines("#s12tag", 91.0);
  tl.from("#s12c .mono", { opacity: 0, y: 16, duration: 0.8 }, 92.0);
  tl.from("#s12f", { opacity: 0, duration: 1.0 }, 92.5);
  sfx(88.95, "shimmer");
  sfx(89.95, "impact", 0.9);
  sfx(89.95, "chime");
  tl.to("body", { opacity: 0, duration: 0.9, ease: "none" }, 95.1);
  tl.set({}, {}, DURATION);
  window.SFX = SFX.sort((a, b) => a.t - b.t);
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
