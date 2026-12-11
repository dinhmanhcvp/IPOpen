"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import type { JourneyData } from "@/lib/journey";
import type { HubKpi, Scene } from "@/lib/hub";
import { vnd, pct } from "@/lib/calc/format";
import { Wordmark } from "@/components/Shell";
import { SceneGrid, KpiStrip } from "@/components/SceneGrid";
import { ResetButton } from "@/components/ResetButton";
import { MACHINES } from "./Machines";
import { Economics } from "./Economics";
import type { Stage as StageT } from "./stage";

const CH = [
  { id: "mo-dau", label: "Mở đầu" },
  { id: "ruong", label: "Ruộng dứa" },
  { id: "tram", label: "Trạm cân lá" },
  { id: "tach-xo", label: "Tách xơ" },
  { id: "bong-hoa", label: "Bông hóa" },
  { id: "cui-ghep", label: "Cúi ghép" },
  { id: "ho-so-lo", label: "Hồ sơ lô" },
  { id: "soi", label: "Nhà máy sợi" },
  { id: "kinh-te", label: "Kinh tế 1 kg" },
  { id: "nen-tang", label: "DứaTex OS" },
];

type Props = { d: JourneyData; hub: { scenes: Scene[]; kpis: HubKpi[] } };

export function Journey({ d, hub }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [active, setActive] = useState(0);
  const [reached, setReached] = useState(0);
  const [load, setLoad] = useState(0);
  const [stageState, setStageState] = useState<"loading" | "ready" | "fallback">("loading");
  const [onPaper, setOnPaper] = useState(false);
  const [inTrack, setInTrack] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = innerWidth < 900;
    gsap.registerPlugin(ScrollTrigger);
    let stage: StageT | null = null;
    let disposed = false;

    // ---- Sân khấu 3D (tải sau, không chặn nội dung) ----
    (async () => {
      try {
        const { Stage } = await import("./stage");
        if (disposed) return;
        stage = new Stage(canvas.current!, { reduced, mobile, qrText: d.qrUrl });
        (window as unknown as { __duatexStage: StageT }).__duatexStage = stage;
        await stage.load("/models/journey.glb", (p) => setLoad(Math.round(p * 100)));
        if (disposed) return;
        setLoad(100);
        setStageState("ready");
        onScroll();
      } catch (e) {
        console.warn("Không dựng được sân khấu 3D, dùng ảnh tĩnh:", e);
        setStageState("fallback");
      }
    })();

    // ---- Cuộn mượt ----
    let lenis: Lenis | null = null;
    if (!reduced) {
      lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
      lenisRef.current = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(rafLenis);
      gsap.ticker.lagSmoothing(0);
    }
    function rafLenis(t: number) { lenis?.raf(t * 1000); }

    // ---- Ánh xạ vị trí cuộn → hình của đám hạt ----
    let marks: { k: number; y: number }[] = [];
    let chapters: { i: number; y: number }[] = [];
    const measure = () => {
      marks = [...el.querySelectorAll<HTMLElement>("[data-k]")].map((m) => ({ k: Number(m.dataset.k), y: m.getBoundingClientRect().top + scrollY })).sort((a, b) => a.y - b.y);
      chapters = [...el.querySelectorAll<HTMLElement>("[data-ch]")].map((s) => ({ i: Number(s.dataset.ch), y: s.getBoundingClientRect().top + scrollY })).sort((a, b) => a.y - b.y);
    };
    let maxReached = 0;
    function onScroll() {
      const vc = scrollY + innerHeight * 0.5;
      let P = marks[0]?.k ?? 0;
      for (let i = 0; i < marks.length; i++) {
        if (vc >= marks[i].y) P = marks[i].k;
        if (i < marks.length - 1 && vc >= marks[i].y && vc < marks[i + 1].y) {
          P = marks[i].k + ((marks[i + 1].k - marks[i].k) * (vc - marks[i].y)) / (marks[i + 1].y - marks[i].y);
          break;
        }
      }
      stage?.setProgress(P);
      let a = 0;
      for (const c of chapters) if (scrollY + innerHeight * 0.55 >= c.y) a = c.i;
      setActive(a);
      if (a > maxReached) { maxReached = a; setReached(a); }
      el.dataset.activeChapter = String(a);
      el.dataset.progress = P.toFixed(2);
    }
    const onResize = () => { stage?.resize(); ScrollTrigger.refresh(); };
    const onPointer = (e: PointerEvent) => stage?.setPointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize);
    addEventListener("pointermove", onPointer);
    ScrollTrigger.addEventListener("refresh", () => { measure(); onScroll(); });

    const ctx = gsap.context(() => {
      // Tiêu đề hiện theo dòng
      el.querySelectorAll<HTMLElement>("[data-lines]").forEach((h) => {
        const lines = h.querySelectorAll(".j-line > span");
        if (reduced) return;
        gsap.from(lines, { yPercent: 115, rotate: 2, duration: 1.25, stagger: 0.09, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 85%", once: true } });
      });
      // Đoạn văn, khối số liệu
      if (!reduced) el.querySelectorAll<HTMLElement>("[data-fade]").forEach((b) => {
        gsap.from(b.children, { y: 26, opacity: 0, duration: 1, stagger: 0.08, ease: "power3.out", scrollTrigger: { trigger: b, start: "top 85%", once: true } });
      });
      // Nhãn chương: chữ xáo trộn rồi về đúng
      el.querySelectorAll<HTMLElement>("[data-scramble]").forEach((k) => {
        const final = k.textContent ?? "";
        if (reduced) return;
        ScrollTrigger.create({ trigger: k, start: "top 88%", once: true, onEnter: () => scramble(k, final) });
      });
      // Bộ đếm số
      el.querySelectorAll<HTMLElement>("[data-count]").forEach((c) => {
        const to = Number(c.dataset.count), dec = Number(c.dataset.dec ?? 0);
        if (reduced) return;
        const o = { v: 0 };
        gsap.to(o, { v: to, duration: 1.6, ease: "power2.out", scrollTrigger: { trigger: c, start: "top 90%", once: true }, onUpdate: () => { c.textContent = vnd(o.v, dec); }, onComplete: () => { c.textContent = vnd(to, dec); } });
      });
      // Thanh hao hụt từng cụm công đoạn
      el.querySelectorAll<HTMLElement>("[data-bar-w]").forEach((b, i) => {
        gsap.fromTo(b, { scaleX: 0 }, { scaleX: 1, duration: reduced ? 0 : 1.2, delay: i * 0.12, ease: "expo.out", transformOrigin: "left", scrollTrigger: { trigger: b, start: "top 88%", once: true } });
      });

      // Dải "3 không" chạy ngang, nghiêng theo tốc độ cuộn
      const marquee = el.querySelector<HTMLElement>("[data-marquee]");
      if (marquee && !reduced) {
        const tween = gsap.to(marquee, { xPercent: -50, duration: 28, ease: "none", repeat: -1 });
        lenis?.on("scroll", (l: Lenis) => {
          const v = gsap.utils.clamp(-14, 14, l.velocity);
          gsap.to(marquee, { skewX: -v * 0.6, duration: 0.4, overwrite: "auto" });
          tween.timeScale(1 + Math.abs(v) * 0.15);
        });
      }

      // Dây chuyền bông hóa: cuộn ngang, nét máy tự vẽ
      const track = el.querySelector<HTMLElement>("[data-track]");
      const inner = el.querySelector<HTMLElement>("[data-track-inner]");
      const prepare = (scope: Element) => scope.querySelectorAll<SVGGeometryElement>(".draw").forEach((p) => {
        const L = Math.ceil(p.getTotalLength?.() ?? 400);
        p.style.strokeDasharray = `${L}`; p.style.strokeDashoffset = reduced ? "0" : `${L}`;
      });
      if (track && inner) {
        prepare(inner);
        // ẩn sổ lô suốt đoạn cuộn ngang (khung bọc gồm cả khoảng ghim); tính sau trigger ghim
        ScrollTrigger.create({ trigger: el.querySelector("[data-track-wrap]") ?? track, start: "top 65%", end: "bottom 35%", refreshPriority: -1, onToggle: (st) => setInTrack(st.isActive) });
        if (!mobile && !reduced) {
          const dist = () => inner.scrollWidth - innerWidth + 80;
          const horizontal = gsap.to(inner, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: track, pin: true, scrub: 0.8, end: () => `+=${dist()}`, invalidateOnRefresh: true } });
          inner.querySelectorAll<HTMLElement>("[data-machine]").forEach((card) => {
            gsap.to(card.querySelectorAll(".draw"), { strokeDashoffset: 0, duration: 1.6, stagger: 0.03, ease: "power2.inOut", scrollTrigger: { trigger: card, containerAnimation: horizontal, start: "left 85%", once: true } });
          });
          inner.querySelectorAll<HTMLElement>("[data-cmp-bar]").forEach((b) => {
            gsap.fromTo(b, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: "expo.out", transformOrigin: "left", scrollTrigger: { trigger: b, containerAnimation: horizontal, start: "left 90%", once: true } });
          });
        } else if (!reduced) {
          inner.querySelectorAll<HTMLElement>("[data-machine]").forEach((card) => {
            gsap.to(card.querySelectorAll(".draw"), { strokeDashoffset: 0, duration: 1.4, stagger: 0.03, scrollTrigger: { trigger: card, start: "top 80%", once: true } });
          });
        }
      }

      // Chuyển sang nền giấy: mép bo cong mở dần
      const paper = el.querySelector<HTMLElement>("[data-paper]");
      if (paper) {
        if (!reduced) gsap.fromTo(paper, { clipPath: "inset(6% 3% 0% 3% round 56px 56px 0px 0px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px 0px 0px 0px)", ease: "none", scrollTrigger: { trigger: paper, start: "top bottom", end: "top 15%", scrub: true } });
        ScrollTrigger.create({ trigger: paper, start: "top 40%", onEnter: () => setOnPaper(true), onLeaveBack: () => setOnPaper(false) });
        ScrollTrigger.create({ trigger: paper, start: "top top", onEnter: () => stage?.setVisible(false), onLeaveBack: () => stage?.setVisible(true) });
      }
    }, el);

    measure();
    onScroll();
    requestAnimationFrame(() => ScrollTrigger.refresh());
    el.dataset.ready = "1";

    return () => {
      disposed = true;
      ctx.revert();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      removeEventListener("pointermove", onPointer);
      gsap.ticker.remove(rafLenis);
      lenis?.destroy();
      stage?.dispose();
    };
  }, [d.qrUrl]);

  const go = (id: string) => {
    const t = document.getElementById(id);
    if (!t) return;
    if (lenisRef.current) lenisRef.current.scrollTo(t, { duration: 1.6 });
    else t.scrollIntoView();
  };

  const e = d.economics;
  const ledger = [
    { ch: 1, tag: "Thửa", main: d.lot.coop ?? "—", sub: d.lot.region },
    { ch: 2, tag: "Phiếu lá", main: `${d.fmt.leafKg} kg lá`, sub: `≈ ${d.fmt.farmer} đ cho người trồng` },
    { ch: 3, tag: "Xơ thô", main: `${vnd(d.perKg.rawKg, 2)} kg · cấp ${d.lot.grade}`, sub: d.lot.rawLot },
    { ch: 4, tag: "Bông hóa", main: "0 m³ nước · 0 hóa chất", sub: "6 máy cơ học khô" },
    { ch: 5, tag: "Cúi ghép", main: `1,00 kg · hao hụt ${pct(d.loss, 0)}`, sub: d.lot.bale },
    { ch: 6, tag: "Mã QR", main: d.heroCan, sub: "gói dữ liệu lô" },
    { ch: 7, tag: "Sợi pha 20%", main: "≈ 5 kg sợi", sub: "dệt kim mặc sát người" },
  ];

  return (
    <div ref={root} className="journey grain relative" data-testid="journey" data-stage={stageState} data-active-chapter={active}>
      {/* Sân khấu */}
      <a href="#nen-tang" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:rounded-full focus:bg-gold focus:text-night focus:px-4 focus:py-2">Bỏ qua hành trình, tới 7 cảnh demo</a>
      <canvas ref={canvas} className="j-stage" aria-hidden data-testid="stage" style={{ opacity: stageState === "ready" ? 1 : 0, transition: "opacity 1.2s" }} />
      {stageState === "fallback" && (
        <div className="fixed inset-0 z-0 bg-cover bg-[70%_50%] opacity-80" style={{ backgroundImage: "url(/journey/poster.jpg)" }} data-testid="stage-fallback" aria-hidden />
      )}
      <div className="j-scrim" aria-hidden />

      {/* Màn chờ */}
      <div className={`fixed inset-0 z-[70] bg-night flex items-end p-8 md:p-14 transition-[opacity,visibility] duration-700 ${stageState !== "loading" ? "opacity-0 invisible pointer-events-none" : ""}`} data-testid="preloader" aria-hidden={stageState !== "loading"}>
        <div className="w-full">
          <div className="kicker text-fibre/60">Đang dựng mô hình 3D · Blender → WebGL</div>
          <div className="display text-fibre text-[clamp(80px,14vw,220px)] num leading-none mt-2">{String(load).padStart(2, "0")}<span className="text-gold">%</span></div>
          <div className="h-px bg-fibre/15 mt-6"><div className="h-px bg-gold transition-[width] duration-300" style={{ width: `${load}%` }} /></div>
        </div>
      </div>

      {/* Thanh trên */}
      <header className="fixed top-0 inset-x-0 z-50 mix-blend-normal max-md:bg-gradient-to-b max-md:from-night max-md:via-night/85 max-md:to-transparent">
        <div className={`flex items-center justify-between px-5 md:px-8 h-16 transition-colors duration-500 ${onPaper ? "bg-cream/85 backdrop-blur text-forest" : "text-fibre"}`}>
          <Link href="/" aria-label="DứaTex – về đầu trang"><Wordmark tone={onPaper ? "dark" : "light"} /></Link>
          <div className="hidden md:flex items-center gap-3 mono text-[12px] tracking-[.14em] uppercase" data-testid="hud-chapter">
            <span className="opacity-60">{String(active).padStart(2, "0")} / {String(CH.length - 1).padStart(2, "0")}</span>
            <span className="w-10 h-px bg-current opacity-40" />
            <span>{CH[active]?.label}</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/demo" className={`hidden sm:inline-flex px-4 py-2 rounded-full border text-[14px] transition ${onPaper ? "border-forest/30 hover:bg-forest hover:text-paper" : "border-fibre/30 hover:bg-fibre hover:text-night"}`} data-testid="cta-demo">Bảng demo</Link>
            <button onClick={() => go("nen-tang")} className="px-4 py-2 rounded-full bg-gold text-night text-[14px] font-semibold hover:bg-fibre transition">Vào nền tảng ↘</button>
          </div>
        </div>
      </header>

      {/* Thanh tiến độ – một sợi xơ */}
      <nav className={`hidden lg:flex fixed left-6 top-1/2 -translate-y-1/2 z-40 flex-col gap-0 transition-opacity duration-500 ${onPaper ? "opacity-0 pointer-events-none" : ""}`} aria-label="Các chương" data-testid="rail">
        {CH.map((c, i) => (
          <button key={c.id} onClick={() => go(c.id)} className="group flex items-center gap-3 py-[7px]" aria-label={c.label} aria-current={active === i ? "step" : undefined}>
            <span className={`block h-px transition-all duration-500 ${active === i ? "w-10 bg-gold" : i <= reached ? "w-5 bg-fibre/70" : "w-3 bg-fibre/25"}`} />
            <span className={`mono text-[10.5px] tracking-[.14em] uppercase transition-opacity duration-300 opacity-0 group-hover:opacity-80 group-focus-visible:opacity-80 ${active === i ? "text-gold" : ""}`}>{c.label}</span>
          </button>
        ))}
      </nav>

      {/* Hồ sơ lô tự ghi khi cuộn – chỉ thêm, không xoá */}
      <aside className={`hidden md:block fixed right-6 bottom-6 z-40 w-[280px] rounded-2xl border border-fibre/15 bg-night/70 backdrop-blur-md p-4 transition-all duration-700 ${reached >= 1 && !onPaper && !inTrack ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6 pointer-events-none"}`} data-testid="ledger" data-rows={Math.min(reached, ledger.length)}>
        <div className="flex items-baseline justify-between gap-3">
          <span className="kicker !text-[10.5px] text-gold">Hồ sơ lô · 1 kg cúi</span>
          <span className="mono text-[10px] text-fibre/50 num">{Math.min(reached, ledger.length)}/{ledger.length} bản ghi</span>
        </div>
        <ol className="mt-3 space-y-2">
          {ledger.filter((r) => r.ch <= reached).slice(-3).map((r) => (
            <li key={r.ch} data-testid="ledger-row" className={`grid grid-cols-[72px_1fr] gap-2 text-[12.5px] leading-tight transition-opacity duration-500 ${r.ch === active ? "opacity-100" : "opacity-55"}`} style={{ animation: "rise .6s var(--ease-fibre) both" }}>
              <span className="mono text-[10px] uppercase tracking-wider text-fibre/60 pt-0.5">{r.tag}</span>
              <span><span className="text-fibre">{r.main}</span><br /><span className="mono text-[10.5px] text-fibre/50">{r.sub}</span></span>
            </li>
          ))}
        </ol>
        <div className="mono text-[10px] text-fibre/40 mt-3 border-t border-fibre/10 pt-2">Chỉ thêm, không sửa · lô mẫu, dữ liệu mô phỏng</div>
      </aside>

      {/* ===== 00 · Mở đầu ===== */}
      <section id="mo-dau" data-ch={0} className="relative z-10 min-h-[100svh] flex flex-col justify-end pb-[7vh] pt-28">
        <i data-k={0} className="absolute top-1/2" />
        <div className="px-6 md:px-[6vw] max-w-[1600px] w-full mx-auto">
          <div className="kicker text-fibre/70" data-scramble>DứaTex Hub — IP Open Connect 2026</div>
          <h1 className="display text-fibre text-[clamp(68px,10.5vw,190px)] mt-6" data-lines>
            <span className="j-line"><span>Từ lá dứa</span></span>
            <span className="j-line"><span className="display-i text-gold">đến sợi.</span></span>
          </h1>
          <div className="max-w-[600px] mt-10 space-y-10">
            <p className="text-[19px] leading-relaxed text-fibre/85" data-fade>
              <span>Sau mỗi vụ, lá dứa bị đốt hoặc bỏ lại ngoài ruộng. Một dây chuyền cơ học khô biến chúng thành cúi ghép cho nhà máy sợi – không nước, không hóa chất. Cuộn xuống để đi cùng <b className="text-fibre">một ki-lô-gam cúi</b> qua từng công đoạn.</span>
            </p>
            <div className="grid grid-cols-3 gap-6" data-fade>
              <Stat v={<><span data-count={d.perKg.leafKg} data-dec="1">{vnd(d.perKg.leafKg, 1)}</span></>} u="kg lá" l="cho 1 kg cúi" />
              <Stat v="0" u="m³" l="nước chế biến" />
              <Stat v="1" u="hồ sơ" l="theo lô, từ thửa tới thùng" />
            </div>
          </div>
          <div className="flex items-center gap-4 mt-14 mono text-[11px] tracking-[.18em] uppercase text-fibre/60">
            <span className="relative block w-px h-12 bg-fibre/20 overflow-hidden"><span className="absolute inset-x-0 top-0 h-1/2 bg-gold animate-[scrollcue_2s_var(--ease-fibre)_infinite]" /></span>
            Cuộn để bắt đầu · đơn sáng chế 1-2026-06654 đã công bố, đang thẩm định nội dung
          </div>
        </div>
      </section>

      {/* ===== 01 · Ruộng ===== */}
      <Chapter id="ruong" i={1} k={1} kicker="Ruộng dứa" title={[<>~63.000 tấn xơ</>, <>bị bỏ phí <em className="display-i text-gold">mỗi năm.</em></>]}>
        <p>Việt Nam có khoảng 52.000 ha dứa, 48.000 ha cho thu hoạch, tập trung ở Ninh Bình, Thanh Hóa, Quảng Nam, Tiền Giang, Kiên Giang. Quả được bán. Lá ở lại.</p>
        <p>Một nhà máy 45 t/tháng cần khoảng 24.100 t lá mỗi năm – tương đương ~285 ha, <b>chưa tới 1%</b> diện tích dứa cả nước. Nguyên liệu không tranh đất với lương thực.</p>
        <Figs items={[
          { v: <span data-count="52000">52.000</span>, u: "ha", l: "diện tích dứa", src: "[12] [13]" },
          { v: <span data-count="285">285</span>, u: "ha", l: "lá cho 1 nhà máy", src: "thuyết minh 3.2" },
          { v: <span data-count="24100">24.100</span>, u: "t", l: "lá không đốt mỗi năm", src: "kế hoạch 2030" },
        ]} />
      </Chapter>

      {/* ===== 02 · Trạm cân lá ===== */}
      <Chapter id="tram" i={2} k={2} kicker="Trạm cân lá tại HTX" title={[<>Mỗi bó lá có</>, <>cân nặng và <em className="display-i text-gold">chữ ký.</em></>]}>
        <p>Lá được cân theo từng hộ ở trạm đặt ngay tại hợp tác xã. Cứ {d.perKg.leafPerRaw} kg lá cho 1 kg xơ thô, nên 1 kg cúi cần {d.fmt.leafKg} kg lá. Với giá lá ước {vnd(d.perKg.leafPrice)} đ/kg, người trồng nhận khoảng <b>{d.fmt.farmer} đ</b> cho mỗi kg cúi, chuyển qua mã VietQR.</p>
        <p>Tên hộ chỉ nằm trong sổ của trạm. Hồ sơ công khai chỉ hiện HTX và vùng.</p>
        <Figs items={[
          { v: String(d.perKg.leafPerRaw), u: "kg lá", l: "cho 1 kg xơ thô", src: "Báo Nhân Dân [7]" },
          { v: vnd(d.perKg.leafPrice), u: "đ/kg", l: "giá lá ước tính", src: "giả định – cần kiểm chứng" },
          { v: d.fmt.farmer, u: "đ", l: "cho người trồng / kg cúi", src: "tính từ hai số bên" },
        ]} />
        <SceneLink href="/tram" label="Ứng dụng trạm – chạy cả khi mất mạng" />
      </Chapter>

      {/* ===== 03 · Tách xơ ===== */}
      <Chapter id="tach-xo" i={3} k={3} kicker="Tách xơ · Phần 1 của sáng chế" title={[<>Trục dao bóc thịt lá,</>, <>giữ lại <em className="display-i text-gold">bó xơ.</em></>]}>
        <p>Băng tải đưa lá tươi qua cặp trục ép và trục dao. Phần thịt lá bị đánh ra, chùm xơ dài ở lại, được ép nước và phơi khô thành xơ thô. Làm ngay tại trạm nên không phải chở 70 kg lá về nhà máy cho mỗi ki-lô-gam xơ.</p>
        <p><b>Xơ thô quyết định lãi.</b> Mua ngoài {vnd(e.rawBuy)} đ/kg – chiếm {pct(e.rawShareOfVc, 0)} chi phí biến đổi trong bảng tính của tác giả. Tự tách tại trạm ước {vnd(e.rawSelf)} đ/kg <span className="text-fibre/60">(giả định – cần kiểm chứng; mốc giải ngân yêu cầu đo thực tế ≤ {vnd(e.thresholds.rawMilestone)} đ/kg)</span>.</p>
        <Figs items={[
          { v: vnd(e.rawBuy), u: "đ/kg", l: "xơ thô mua ngoài", src: "VietFiber [3]" },
          { v: vnd(e.rawSelf), u: "đ/kg", l: "xơ thô tự tách", src: "giả định – cần kiểm chứng" },
          { v: "30–70", u: "kg/ca", l: "máy tách xơ mini", src: "tác giả công bố sắp ra mắt [2]" },
        ]} />
      </Chapter>

      {/* ===== 04 · Bông hóa ===== */}
      <Chapter id="bong-hoa" i={4} k={4} kicker="Bông hóa · Phần 2 của sáng chế" title={[<>Sáu máy,</>, <>không một</>, <em key="g" className="display-i text-gold">giọt nước.</em>]}>
        <p>Bó xơ thô còn cứng, dính thành bó. Bông hóa là làm tơi chúng thành từng xơ mảnh, mềm như bông, để chạy được trên dây chuyền kéo sợi bông.</p>
        <p>Cách làm phổ biến là ngâm nước, hóa chất hoặc enzyme. Dây chuyền VietFiber làm hoàn toàn bằng cơ học khô – sáu máy nối tiếp.</p>
      </Chapter>

      <div className="relative z-10 overflow-hidden py-6 border-y border-fibre/10" aria-hidden>
        <div data-marquee className="flex whitespace-nowrap w-max">
          {[0, 1].map((r) => (
            <span key={r} className="display-i text-[clamp(56px,8vw,128px)] text-transparent pr-8" style={{ WebkitTextStroke: "1px rgba(234,223,198,.55)" }}>
              Không nước — Không hóa chất — Không xả thải — Không nước — Không hóa chất — Không xả thải —&nbsp;
            </span>
          ))}
        </div>
      </div>

      <div className="relative z-10" data-track-wrap>
        <i data-k={4} className="absolute top-[5%]" />
        <i data-k={5} className="absolute top-[78%]" />
        <section data-track className="relative min-h-screen flex items-center overflow-hidden" aria-label="Sáu máy của dây chuyền bông hóa">
          <div data-track-inner className="flex flex-col md:flex-row gap-5 px-6 md:pl-[6vw] md:pr-[6vw] py-24 md:py-0">
            {MACHINES.map((m, i) => (
              <article key={m.name} data-machine data-testid="machine" className="shrink-0 w-full md:w-[360px] rounded-[22px] border border-fibre/15 bg-night/60 backdrop-blur-sm p-6 text-fibre">
                <div className="flex items-baseline justify-between">
                  <span className="display text-[44px] text-gold">{String(i + 1).padStart(2, "0")}</span>
                  <span className="mono text-[10.5px] tracking-[.14em] uppercase text-fibre/50">máy {i + 1}/6</span>
                </div>
                <div className="text-fibre/90 mt-4">{m.svg}</div>
                <h3 className="text-[19px] font-semibold mt-4">{m.name}</h3>
                <p className="text-[14.5px] leading-snug text-fibre/70 mt-2">{m.does}</p>
              </article>
            ))}
            <article className="shrink-0 w-full md:w-[520px] rounded-[22px] bg-fibre text-night p-7" data-testid="compare">
              <div className="kicker text-ochre">So với ngâm nước + hóa chất</div>
              <h3 className="display text-[34px] mt-3 leading-tight">Một tấn xơ, hai cách làm</h3>
              <div className="mt-5 space-y-4">
                {[
                  { l: "Chi phí chế biến", a: 7_714, b: 64_973, u: "đ/kg" },
                  { l: "Nước sạch", a: 0, b: 400, u: "m³/t" },
                  { l: "Phát thải (tính cùng CCS)", a: 246, b: 3_924, u: "kg CO₂/t", bLabel: "3.678–3.924" },
                  { l: "Vốn nhà máy", a: 25, b: 500, u: "tỷ đồng", bLabel: "~500" },
                ].map((r) => (
                  <div key={r.l}>
                    <div className="flex justify-between text-[13.5px]"><span>{r.l}</span><span className="mono text-[11px] text-mute">{r.u}</span></div>
                    <div className="grid grid-cols-[1fr_auto] items-center gap-3 mt-1.5">
                      <div className="h-2.5 rounded-full bg-[#D9CCAE] overflow-hidden"><div data-cmp-bar className="h-full rounded-full bg-[#9B8B66]" style={{ width: "100%" }} /></div>
                      <span className="mono text-[12px] num w-[86px] text-right">{r.bLabel ?? vnd(r.b)}</span>
                    </div>
                    <div className="grid grid-cols-[1fr_auto] items-center gap-3 mt-1">
                      <div className="h-2.5 rounded-full bg-[#D9CCAE] overflow-hidden"><div data-cmp-bar className="h-full rounded-full bg-forest" style={{ width: `${Math.max(0.6, (r.a / r.b) * 100)}%` }} /></div>
                      <span className="mono text-[12px] num w-[86px] text-right font-semibold text-forest">{vnd(r.a)}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-4 mt-5 text-[12px]"><span className="flex items-center gap-1.5"><i className="w-3 h-2 rounded bg-[#9B8B66]" />Nước + hóa chất</span><span className="flex items-center gap-1.5"><i className="w-3 h-2 rounded bg-forest" />VietFiber, cơ học khô</span></div>
              <p className="mono text-[10.5px] text-mute mt-4">Nguồn: VietFiber [2] [5]. Số do tác giả công bố, chưa kiểm định độc lập.</p>
            </article>
          </div>
        </section>
      </div>

      {/* ===== 05 · Cúi ghép ===== */}
      <Chapter id="cui-ghep" i={5} k={6} kicker="Chải & ghép → cúi ghép" title={[<>Hao hụt 18%.</>, <>Đo, không <em className="display-i text-gold">đoán.</em></>]}>
        <p>Xơ bông hóa được chải thẳng rồi ghép song song thành một dải xơ liên tục – <b>cúi ghép</b> – xếp vòng trong thùng. Nhà máy sợi đưa thùng cúi thẳng vào máy kéo sợi, bỏ qua khâu xé kiện và chải thô.</p>
        <p>Mỗi kiện được cân ở ba cụm công đoạn. Toàn nhà máy đúng định mức vẫn có thể giấu một kiện hỏng – nên cảnh báo đặt theo từng kiện.</p>
        <div className="space-y-3 pt-2" data-testid="stage-bars">
          {d.stages.map((s) => (
            <div key={s.id} className="grid grid-cols-[150px_1fr_56px] items-center gap-3">
              <span className="text-[14px] text-fibre/80">{s.label}</span>
              <span className="h-[3px] bg-fibre/10 rounded-full overflow-hidden"><span data-bar-w className="block h-full bg-gold rounded-full" style={{ width: `${(s.norm / 0.07) * 100}%` }} /></span>
              <span className="mono text-[13px] text-right num">{pct(s.norm, 1)}</span>
            </div>
          ))}
          <div className="mono text-[12.5px] text-fibre/60 pt-1">{d.stages.map((s) => vnd(1 + s.norm, 2)).join(" × ")} = <span className="text-gold">{vnd(1 + d.loss, 2)}</span> kg xơ thô cho 1 kg cúi</div>
        </div>
        <SceneLink href={`/nha-may/lo/${d.anomalyBale}`} label={`Kiện ${d.anomalyBale} hao hụt 9% ở khâu xé – xem hệ thống bắt lỗi`} />
      </Chapter>

      {/* ===== 06 · Hồ sơ lô ===== */}
      <Chapter id="ho-so-lo" i={6} k={7} kicker="Hồ sơ lô" title={[<>Quét thùng cúi,</>, <>thấy cả <em className="display-i text-gold">hành trình.</em></>]}>
        <p>Mỗi thùng có mã QR dẫn tới hồ sơ lô: HTX, vùng, các công đoạn, QC, điện năng, CO₂ và nước của chính lô đó. Mã QR bên cạnh được dựng từ hạt – trỏ tới hồ sơ thật của lô mẫu.</p>
        <p>Theo nghiên cứu JRC (05/2026), xơ, sợi và vải trung gian nằm ngoài phạm vi hộ chiếu số sản phẩm (DPP). Vì vậy DứaTex không gọi đây là DPP, mà là <b>gói dữ liệu lô</b> để nhãn hàng đưa vào DPP của sản phẩm cuối.</p>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-2xl border border-fibre/15 p-5 bg-night/40 text-[14px]" data-testid="lot-card">
          <div><dt className="mono text-[10.5px] uppercase tracking-wider text-fibre/50">Thùng cúi</dt><dd className="mono">{d.lot.code}</dd></div>
          <div><dt className="mono text-[10.5px] uppercase tracking-wider text-fibre/50">HTX · vùng</dt><dd>{d.lot.coop} · {d.lot.region}</dd></div>
          <div><dt className="mono text-[10.5px] uppercase tracking-wider text-fibre/50">Xơ thô</dt><dd>{d.lot.rawLot} · cấp {d.lot.grade}</dd></div>
          <div><dt className="mono text-[10.5px] uppercase tracking-wider text-fibre/50">QC</dt><dd>{d.lot.qcPass ? "Đạt" : "Chưa đạt"} · độ ẩm {vnd(d.lot.moisture ?? 0, 1)}%</dd></div>
          <div><dt className="mono text-[10.5px] uppercase tracking-wider text-fibre/50">Hao hụt lô</dt><dd className="num">{pct(d.lot.totalLoss)}</dd></div>
          <div><dt className="mono text-[10.5px] uppercase tracking-wider text-fibre/50">Nước chế biến</dt><dd className="num">{vnd(d.lot.water)} m³/t</dd></div>
        </dl>
        <SceneLink href={`/lot/${d.heroCan}`} label="Mở hồ sơ lô như khách hàng quét" />
      </Chapter>

      {/* ===== 07 · Nhà máy sợi ===== */}
      <Chapter id="soi" i={7} k={8} kicker="Nhà máy sợi & dệt kim" title={[<>Pha 10–30%</>, <>là đủ để <em className="display-i text-gold">khác biệt.</em></>]}>
        <p>Xơ dứa cứng và ít giãn, nên không kéo sợi 100% dứa mà pha 10–30% với bông hoặc modal. 1 kg cúi đủ cho khoảng 5 kg sợi pha 20%, đi vào hàng dệt kim mặc sát người: tất, đồ lót, khăn.</p>
        <p>Tính kháng khuẩn của xơ lá dứa đã được ghi nhận trên xơ tinh chế trong phòng thí nghiệm, nhưng với xơ khô của VietFiber thì <b>đang kiểm nghiệm</b> (giả thuyết H4) – chưa tuyên bố.</p>
        <Figs items={[
          { v: "1,6–4", u: "%", l: "độ giãn đứt của xơ", src: "Polymers 2020 [17]" },
          { v: "10–30", u: "%", l: "tỷ lệ pha với bông", src: "thuyết minh 1.5" },
          { v: "≈ 5", u: "kg", l: "sợi pha 20% từ 1 kg cúi", src: "tính toán của đội" },
        ]} />
      </Chapter>

      {/* ===== 08 · Kinh tế 1 kg (nền giấy) ===== */}
      <section id="kinh-te" data-ch={8} data-paper className="relative z-20 j-paper pt-28 pb-24">
        <div className="px-6 md:px-[6vw] max-w-[1600px] mx-auto">
          <div className="kicker text-leaf" data-scramble>08 — Một ki-lô-gam, tính bằng tiền</div>
          <h2 className="display text-forest text-[clamp(46px,6.4vw,112px)] mt-5 max-w-[1100px]" data-lines>
            <span className="j-line"><span>Ai làm chủ xơ thô,</span></span>
            <span className="j-line"><span>người đó <em className="display-i text-ochre">có lãi.</em></span></span>
          </h2>
          <div className="mt-16"><Economics e={e} /></div>
          <div className="grid md:grid-cols-4 gap-px bg-[#D3C7AD] mt-20 rounded-[20px] overflow-hidden" data-fade>
            <BigNum k="NPV @12%, 5 năm" v={<><span data-count={e.npvTy} data-dec="1">{vnd(e.npvTy, 1)}</span> tỷ</>} n="Không tính giá trị cuối kỳ" />
            <BigNum k="IRR" v={<>{vnd((e.irr ?? 0) * 100, 0)}%</>} n="Dòng tiền dự án 2027–2031" />
            <BigNum k="Hoàn vốn" v={<>{vnd(e.payback ?? 0, 1)} năm</>} n="Gọi vốn 30 tỷ, giải ngân 2 đợt theo mốc" />
            <BigNum k="Ngưỡng an toàn (NPV = 0)" v={<span className="text-[.62em]">{vnd(e.thresholds.price)} đ/kg</span>} n={`Giá bán; xơ thô ≤ ${vnd(e.thresholds.rawSelf)} đ/kg; sản lượng ≥ ${pct(e.thresholds.volume, 0)}`} />
          </div>
          <div className="mt-8"><Link href="/dieu-hanh" className="j-link text-forest">Kéo thanh trượt độ nhạy trong DứaTex OS ↗</Link></div>
        </div>
      </section>

      {/* ===== 09 · Nền tảng ===== */}
      <section id="nen-tang" data-ch={9} className="relative z-20 j-paper pb-24 pt-10 border-t border-[#DCD1BA]">
        <div className="px-6 md:px-[6vw] max-w-[1600px] mx-auto">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="kicker text-leaf" data-scramble>09 — DứaTex OS · bản demo</div>
              <h2 className="display text-forest text-[clamp(42px,5.4vw,92px)] mt-5 max-w-[1100px]" data-lines>
                <span className="j-line"><span>Một nguồn dữ liệu theo lô,</span></span>
                <span className="j-line"><span>từ thửa dứa <em className="display-i text-ochre">tới hợp đồng.</em></span></span>
              </h2>
              <p className="text-[18px] text-[#3E4743] max-w-[760px] mt-6">Bảy cảnh chạy trên dữ liệu mô phỏng 8 tuần, sinh từ đúng giả định của mô hình tài chính. Trợ lý AI tra số bằng công cụ chỉ đọc; AI gợi ý, người duyệt; mọi quyết định có nhật ký.</p>
            </div>
            <ResetButton />
          </div>
          <div className="mt-8 rounded-full bg-gold/90 text-night px-5 py-2 text-[13.5px] w-fit" data-testid="sim-banner">
            <span className="kicker !text-[10.5px] mr-2">Mô phỏng</span>Tên hộ, số điện thoại, tài khoản trong demo là dữ liệu giả.
          </div>
          <div className="mt-8"><SceneGrid scenes={hub.scenes} /></div>
          <KpiStrip kpis={hub.kpis} />
        </div>
      </section>

      <footer className="relative z-20 bg-night text-fibre/80 pt-20 pb-10">
        <div className="px-6 md:px-[6vw] max-w-[1600px] mx-auto">
          <div className="display text-fibre text-[clamp(40px,7vw,120px)] leading-none">Lá dứa <em className="display-i text-gold">không phải rác.</em></div>
          <div className="grid md:grid-cols-3 gap-10 mt-14 text-[14px]">
            <div>
              <div className="kicker text-gold">Pháp lý</div>
              <p className="mt-3">Công nghệ theo đơn sáng chế 1-2026-06654 “Hệ thống thiết bị sản xuất lá dứa thành xơ bông hóa” của VietFiber – đã công bố (Công báo SHCN 467A), đang thẩm định nội dung, chưa cấp bằng.</p>
              <p className="mt-3 text-fibre/60">Cổ phần ≤10% cho VietFiber và lớp Mạng lưới chuyển giao là đề xuất, cần thống nhất với tác giả.</p>
            </div>
            <div>
              <div className="kicker text-gold">Nguồn</div>
              <ol className="mt-3 space-y-1.5 text-fibre/70">
                <li>[2] [3] [5] VietFiber – hồ sơ chuyển giao, bảng tính hòa vốn, slide công nghệ</li>
                <li>[7] Báo Nhân Dân – 70 kg lá/kg xơ; ~63.000 t xơ bị bỏ phí</li>
                <li>[12] [13] Diện tích, sản lượng dứa Việt Nam</li>
                <li>[17] Polymers (MDPI) 2020 – tính chất xơ lá dứa</li>
                <li>[19] [20] EC, Intertek – DPP dệt may, nghiên cứu JRC 05/2026</li>
                <li>Số tài chính: model/financial_model.py</li>
              </ol>
            </div>
            <div>
              <div className="kicker text-gold">Về trang này</div>
              <p className="mt-3 text-fibre/70">Mô hình 3D dựng bằng Blender (script art/build_journey_assets.py), hiển thị bằng WebGL. Hình máy là sơ đồ nguyên lý, không phải bản vẽ thiết bị. Số thứ tự nguồn theo danh mục tài liệu của thuyết minh.</p>
              <div className="flex gap-4 mt-5"><Link href="/demo" className="j-link text-fibre">Bảng demo ↗</Link><Link href="/ho-so" className="j-link text-fibre">Hồ sơ dự thi ↗</Link><Link href={`/lot/${d.heroCan}`} className="j-link text-fibre">Hồ sơ lô mẫu ↗</Link></div>
            </div>
          </div>
          <div className="mono text-[11px] text-fibre/40 mt-16 flex flex-wrap justify-between gap-2"><span>DứaTex Hub · IP Open Connect 2026</span><span>Dữ liệu vận hành trong demo là mô phỏng</span></div>
        </div>
      </footer>
    </div>
  );
}

function Chapter({ id, i, k, kicker, title, children }: { id: string; i: number; k: number; kicker: string; title: React.ReactNode[]; children: React.ReactNode }) {
  return (
    <section id={id} data-ch={i} className="relative z-10 min-h-[135vh] flex items-center py-28">
      <i data-k={k} className="absolute top-1/2" />
      <div className="w-full max-w-[1600px] mx-auto px-6 md:px-[6vw]">
        <div className="max-w-[620px] md:ml-[2vw] max-md:mt-[28vh] max-md:-mx-3 max-md:px-4 max-md:py-6 max-md:rounded-2xl max-md:bg-night/75 max-md:backdrop-blur-[6px]">
          <div className="kicker text-gold" data-scramble>{String(i).padStart(2, "0")} — {kicker}</div>
          <h2 className="display text-fibre text-[clamp(42px,5vw,80px)] mt-5" data-lines>
            {title.map((l, j) => <span key={j} className="j-line"><span>{l}</span></span>)}
          </h2>
          <div className="mt-8 space-y-5 text-[18px] leading-relaxed text-fibre/85" data-fade>{children}</div>
        </div>
      </div>
    </section>
  );
}

function Stat({ v, u, l }: { v: React.ReactNode; u: string; l: string }) {
  return (
    <div className="j-figure">
      <div className="display text-fibre text-[clamp(34px,3.6vw,54px)] num leading-none">{v}<span className="text-[.4em] ml-1 text-fibre/70">{u}</span></div>
      <div className="mono text-[10.5px] tracking-[.12em] uppercase text-fibre/55 mt-2">{l}</div>
    </div>
  );
}

function Figs({ items }: { items: { v: React.ReactNode; u: string; l: string; src: string }[] }) {
  return (
    <div className="grid grid-cols-3 gap-5 pt-4">
      {items.map((it, j) => (
        <div key={j} className="j-figure">
          <div className="display text-fibre text-[clamp(28px,2.6vw,42px)] num leading-none whitespace-nowrap">{it.v}<span className="text-[.42em] ml-1 text-fibre/70">{it.u}</span></div>
          <div className="text-[13px] text-fibre/75 mt-2 leading-snug">{it.l}</div>
          <div className="mono text-[10px] text-fibre/45 mt-1">{it.src}</div>
        </div>
      ))}
    </div>
  );
}

function BigNum({ k, v, n }: { k: string; v: React.ReactNode; n: string }) {
  return (
    <div className="bg-paper p-6">
      <div className="label">{k}</div>
      <div className="display text-forest text-[clamp(40px,4vw,64px)] num mt-3 leading-none">{v}</div>
      <div className="text-[13.5px] text-mute mt-3">{n}</div>
    </div>
  );
}

function SceneLink({ href, label }: { href: string; label: string }) {
  return <div className="pt-3"><Link href={href} className="j-link text-gold text-[16px]">{label} ↗</Link></div>;
}

function scramble(el: HTMLElement, final: string) {
  const glyphs = "ABCDEFGHIKLMNOPQRSTUVXYĐ0123456789—·/";
  let frame = 0;
  const total = 22;
  const id = setInterval(() => {
    frame++;
    el.textContent = final.split("").map((ch, i) => (ch === " " || i < (frame / total) * final.length ? ch : glyphs[Math.floor(Math.random() * glyphs.length)])).join("");
    if (frame >= total) { clearInterval(id); el.textContent = final; }
  }, 30);
}
