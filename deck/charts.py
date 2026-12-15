"""Biểu đồ SVG cho slide, tính trực tiếp từ model/financial_model.py rồi chèn vào slide giữa
<!--chart:ten--> và <!--/chart:ten-->. Chạy lại sau mỗi lần đổi giả định:  python3 deck/charts.py

Bảng màu đã qua bộ kiểm tra (mù màu, tương phản): xanh ngọc #00836F (dương), cam đất #D9652A (âm) trên nền #FBFAF6.
Slide là ảnh tĩnh (PDF, trình chiếu) nên không có lớp di chuột; mọi giá trị được ghi trực tiếp trên hình hoặc ở bảng cạnh bên.
"""
import contextlib
import io
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "model"))
with contextlib.redirect_stdout(io.StringIO()):
    import financial_model as fm  # noqa: E402  (model in kết quả khi import)

POS, NEG, MUTE, GOLD, GOLDL = "#00836F", "#D9652A", "#B9C1BC", "#B8862A", "#E3AE45"
INK, INK2, INK3, RULE, PAPER = "#0F1F1A", "#47534D", "#7A847F", "#DDD9CF", "#FBFAF6"
ON, ON2, ON3, FOREST = "#F3F1EA", "#AFC2B8", "#7F978B", "#10322A"
FONT = "font-family=\"Be Vietnam Pro, Arial, sans-serif\""


def vi(x, d=0):
    s = f"{abs(x):,.{d}f}".replace(",", "§").replace(".", ",").replace("§", ".")
    return ("−" if x < 0 else "") + s


def t(x, y, s, size=20, fill=INK2, anchor="start", weight=400, extra=""):
    return f'<text x="{x:.1f}" y="{y:.1f}" {FONT} font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}" {extra}>{s}</text>'


def bar_h(x, y, w, h, fill, r=4):
    """Thanh ngang: góc tròn 4 px ở đầu dữ liệu, vuông ở gốc (w âm = mọc sang trái)."""
    if abs(w) < 0.5:
        return ""
    r = min(r, abs(w) / 2, h / 2)
    if w >= 0:
        return (f'<path d="M{x:.1f},{y:.1f} h{w - r:.1f} a{r},{r} 0 0 1 {r},{r} v{h - 2 * r:.1f} a{r},{r} 0 0 1 -{r},{r} '
                f'h-{w - r:.1f} z" fill="{fill}"/>')
    w = -w
    return (f'<path d="M{x:.1f},{y:.1f} h-{w - r:.1f} a{r},{r} 0 0 0 -{r},{r} v{h - 2 * r:.1f} a{r},{r} 0 0 0 {r},{r} '
            f'h{w - r:.1f} z" fill="{fill}"/>')


def bar_v(x, base, w, hgt, fill, r=4):
    """Cột: đầu dữ liệu bo 4 px; hgt dương mọc lên, âm mọc xuống."""
    if abs(hgt) < 0.5:
        return ""
    r = min(r, w / 2, abs(hgt) / 2)
    if hgt >= 0:
        y = base - hgt
        return (f'<path d="M{x:.1f},{base:.1f} v-{hgt - r:.1f} a{r},{r} 0 0 1 {r},-{r} h{w - 2 * r:.1f} a{r},{r} 0 0 1 {r},{r} '
                f'v{hgt - r:.1f} z" fill="{fill}"/>')
    hgt = -hgt
    return (f'<path d="M{x:.1f},{base:.1f} v{hgt - r:.1f} a{r},{r} 0 0 0 {r},{r} h{w - 2 * r:.1f} a{r},{r} 0 0 0 {r},-{r} '
            f'v-{hgt - r:.1f} z" fill="{fill}"/>')


def svg(w, h, body, label):
    return f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-label="{label}">{body}</svg>'


# ------------------------------------------------------------------ số từ mô hình
R, cf, cum, irr, npv, pb = fm.run()
Rref, *_ = fm.run(raw_self=260000)  # đối chứng: mua 100% xơ thô
PRICE, WASTE, LOSS, PROC = 338000, 3900, 0.18, 13960
rev_kg = PRICE + WASTE
ref = dict(raw=260000, loss=260000 * LOSS, proc=PROC)
ref_vck = sum(ref.values())
assert round(ref_vck) == round(Rref[1]["vck"]), "lệch model: biến phí/kg đối chứng"
dt_vck = R[2]["vck"]  # 2029+: 60% tự làm
gp_ref, gp_dt = rev_kg - ref_vck, rev_kg - dt_vck
gp_50 = rev_kg - R[1]["vck"]  # 2028: tự làm 50%
assert round(gp_50) == 74240 and round(gp_dt) == 84860, "lệch model: số dư đảm phí 50%/60%"


def cost81():
    W, H = 820, 150
    parts = [("Xơ thô mua ngoài", ref["raw"], GOLDL, "#10322A"), ("Hao hụt 18%", ref["loss"], "#5E9C86", ON),
             ("Chế biến", ref["proc"], "#9DB5AA", "#10322A")]
    x, out = 0.0, []
    for name, v, c, tc in parts:
        w = v / ref_vck * W
        out.append(f'<rect x="{x + (2 if x else 0):.1f}" y="0" width="{w - (2 if x else 0):.1f}" height="64" rx="4" fill="{c}"/>')
        if name == "Xơ thô mua ngoài":  # nhãn gộp xơ thô + hao hụt: 306.800 = 95,6% (bảng hòa vốn của tác giả)
            rl = ref["raw"] + ref["loss"]
            out.append(t(x + 22, 41, f"{vi(rl)} đ · {vi(rl / ref_vck * 100, 1)}% xơ thô + hao hụt", 24, tc, weight=600))
        x += w
    lg = [("Xơ thô mua ngoài · 260.000", GOLDL), (f"Hao hụt · {vi(ref['loss'])}", "#5E9C86"), (f"Chế biến · {vi(PROC)}", "#9DB5AA")]
    lx = 0
    for name, c in lg:
        out.append(f'<rect x="{lx}" y="98" width="14" height="14" rx="2" fill="{c}"/>' + t(lx + 24, 111, name, 19, ON2))
        lx += 300 if lx == 0 else 220
    return svg(W, H, "".join(out), "Cơ cấu chi phí biến đổi mỗi kg khi mua 100% xơ thô")


def gp():
    W, H = 820, 300
    mx = 100000
    rows = [("Mua 100% xơ thô", gp_ref, gp_ref / rev_kg, "#6F8F82"), ("Tự làm 50% · năm 2028", gp_50, gp_50 / rev_kg, "#C9A65A"),
            ("Tự làm 60% · từ 2029", gp_dt, gp_dt / rev_kg, GOLDL)]
    out = []
    for i, (name, v, m, c) in enumerate(rows):
        y = 6 + i * 98
        out.append(t(0, y + 18, name, 21, ON2))
        bw = v / mx * 560
        out.append(bar_h(0, y + 34, bw, 44, c))
        out.append(t(bw + 18, y + 68, f'{vi(v)} đ<tspan dx="18" font-size="21" font-weight="400" fill="{ON3}">biên {vi(m * 100, 1)}%</tspan>', 34, ON, weight=600))
    return svg(W, H, "".join(out), "Số dư đảm phí mỗi kg cúi ghép: mua 100% xơ thô, tự làm 50% và 60%")


def protect():
    W, H = 1696, 236
    y0, y1 = 2026, 2047
    X = lambda yr: 380 + (yr - y0) / (y1 - y0) * (W - 380 - 200)
    rows = [("Bằng độc quyền sáng chế", 2026.6, 2046.6, POS, "đến 05/08/2046"),
            ("Nếu chuyển sang giải pháp hữu ích", 2026.6, 2036.6, "#6FB3A5", "đến 05/08/2036"),
            ("Kế hoạch kinh doanh 5 năm", 2027, 2032, GOLD, "2027–2031")]
    out = []
    for yr in range(2026, 2047, 5):
        out.append(f'<line x1="{X(yr):.1f}" y1="0" x2="{X(yr):.1f}" y2="178" stroke="{RULE}" stroke-width="1"/>' + t(X(yr), 206, str(yr), 18, INK3, "middle", extra='class="num"'))
    for i, (name, a, b, c, note) in enumerate(rows):
        y = 18 + i * 54
        out.append(t(0, y + 22, name, 21, INK))
        out.append(f'<rect x="{X(a):.1f}" y="{y}" width="{X(b) - X(a):.1f}" height="30" rx="4" fill="{c}"/>')
        out.append(t(X(b) + 14, y + 22, note, 19, INK2))
    return svg(W, H, "".join(out), "Thời hạn bảo hộ so với kế hoạch kinh doanh")


def cash():
    W, H = 760, 430
    vals = [c / 1000 for c in cum]
    lo, hi = -35, 70
    base = 36 + hi / (hi - lo) * 330
    sy = lambda v: v / (hi - lo) * 330
    cw, gap = 76, (W - 80 - 5 * 76) / 4
    out = []
    for g in (-25, 0, 25, 50):
        y = base - sy(g)
        out.append(f'<line x1="56" y1="{y:.1f}" x2="{W}" y2="{y:.1f}" stroke="{INK3 if g == 0 else RULE}" stroke-width="1"/>' + t(44, y + 6, vi(g), 17, INK3, "end", extra='class="num"'))
    cx = []
    for i, v in enumerate(vals):
        x = 80 + i * (cw + gap)
        cx.append(x + cw / 2)
        out.append(bar_v(x, base, cw, sy(v), POS if v >= 0 else NEG))
        if 0 <= v < 8:
            out.append(t(x + cw + 10, base - sy(v) - 4, vi(v, 1), 22, INK, "start", 600))
        else:
            ly = base - sy(v) - 14 if v >= 0 else base - sy(v) + 30
            out.append(t(x + cw / 2, ly, vi(v, 1), 22, INK, "middle", 600))
        out.append(t(x + cw / 2, H - 6, str(2027 + i), 19, INK2, "middle"))
    # điểm hoàn vốn (nội suy trong năm 2029)
    frac = pb - 2
    px = cx[1] + frac * (cx[2] - cx[1])
    out.append(f'<line x1="{px:.1f}" y1="{base - sy(62):.1f}" x2="{px:.1f}" y2="{base:.1f}" stroke="{INK}" stroke-width="1.5"/>')
    out.append(f'<circle cx="{px:.1f}" cy="{base:.1f}" r="6" fill="{INK}" stroke="{PAPER}" stroke-width="2"/>')
    out.append(t(px - 12, base - sy(62) + 6, f"Hoàn vốn {vi(pb, 1)} năm", 20, INK, "end", 600))
    return svg(W, H, "".join(out), "Dòng tiền tự do lũy kế 2027–2031, tỷ đồng")


def sens():
    W = 1120
    cases = [("Cơ sở", {}), ("Sản lượng chỉ đạt 80%", dict(util_mult=.8)), ("Giá bán −5%", dict(price=321100)),
             ("Xơ thô tự làm 200.000 đ/kg", dict(raw_self=200000)), ("Xấu kép (giá −5% và xơ thô 200.000)", dict(price=321100, raw_self=200000)),
             ("Đối chứng: mua 100% xơ thô", dict(raw_self=260000))]
    rows = []
    for name, kw in cases:
        with contextlib.redirect_stdout(io.StringIO()):
            _, _, _, i2, n2, p2 = fm.run(**kw)
        rows.append((name, n2 / 1000, i2, p2))
    zero, sc = 600, 260 / 40  # 0 ở x=600; 40 tỷ = 260 px
    rh = 78
    H = 56 + rh * len(rows) + 10
    out = [t(0, 22, "KỊCH BẢN (5 NĂM)", 15, INK3, extra='letter-spacing="2"'), t(zero, 22, "NPV @12%, TỶ ĐỒNG", 15, INK3, "middle", extra='letter-spacing="2"'),
           t(W, 22, "IRR · HOÀN VỐN", 15, INK3, "end", extra='letter-spacing="2"'),
           f'<line x1="0" y1="38" x2="{W}" y2="38" stroke="{INK}" stroke-width="1.5"/>']
    for i, (name, n, ir, p) in enumerate(rows):
        y = 56 + i * rh
        last = i == len(rows) - 1
        out.append(t(0, y + 36, name, 22, INK, weight=600 if i == 0 else 400))
        out.append(bar_h(zero, y + 16, n * sc, 28, POS if n >= 0 else NEG))
        lx = zero + n * sc + (12 if n >= 0 else -12)
        out.append(t(lx, y + 38, vi(n, 1), 22, INK, "end" if n < 0 else "start", 600))
        irs = "âm" if ir != ir or ir < 0 else f"{ir * 100:.0f}%"
        ps = "> 5 năm" if p is None else f"{vi(p, 1)} năm"
        out.append(t(W, y + 36, f"{irs} · {ps}", 22, INK2, "end", extra='class="num"'))
        if not last:
            out.append(f'<line x1="0" y1="{y + rh - 6}" x2="{W}" y2="{y + rh - 6}" stroke="{RULE}" stroke-width="1"/>')
    out.append(f'<line x1="{zero}" y1="44" x2="{zero}" y2="{H - 8}" stroke="{INK3}" stroke-width="1"/>')
    return svg(W, H, "".join(out), "NPV theo kịch bản")


def vol():
    W, H = 1696, 250
    out = []
    cw = 150
    xs = [120 + i * 340 for i in range(5)]
    mx = 540
    base = 200
    for g in (0, 270, 540):
        y = base - g / mx * 170
        out.append(f'<line x1="60" y1="{y:.1f}" x2="{W}" y2="{y:.1f}" stroke="{INK3 if g == 0 else RULE}" stroke-width="1"/>' + t(48, y + 6, vi(g), 17, INK3, "end"))
    for i, r in enumerate(R):
        h = r["t"] / mx * 170
        out.append(bar_v(xs[i], base, cw, h, POS if i else "#6FB3A5"))
        out.append(t(xs[i] + cw / 2, base - h - 14, f"{vi(r['t'])} t", 24, INK, "middle", 600))
        out.append(t(xs[i] + cw / 2, base + 34, str(r["y"]) + (" · gia công" if i == 0 else ""), 19, INK2, "middle"))
    out.append(t(66, base - 170 - 10, "công suất nhà máy", 17, INK3))
    return svg(W, H, "".join(out), "Sản lượng cúi ghép theo năm, tấn")


def cust():
    W, H = 560, 250
    data = [(2027, 2), (2028, 6), (2029, 8), (2030, 9)]
    base, out = 200, []
    out.append(f'<line x1="0" y1="{base}" x2="{W}" y2="{base}" stroke="{INK3}" stroke-width="1"/>')
    for i, (y, n) in enumerate(data):
        x = 20 + i * 140
        h = n / 10 * 160
        out.append(bar_v(x, base, 80, h, POS))
        out.append(t(x + 40, base - h - 12, str(n), 26, INK, "middle", 600))
        out.append(t(x + 40, base + 32, str(y), 19, INK2, "middle"))
    return svg(W, H, "".join(out), "Số nhà máy sợi mua định kỳ theo năm (kế hoạch)")


def funds():
    W, H = 1696, 120
    a, b = 5, 25
    wa = a / (a + b) * W
    out = [f'<rect x="0" y="0" width="{wa - 2:.1f}" height="64" rx="4" fill="{GOLDL}"/>',
           f'<rect x="{wa + 2:.1f}" y="0" width="{W - wa - 2:.1f}" height="64" rx="4" fill="#2E6B5A"/>',
           t(20, 41, "Đợt 1 · 5 tỷ", 24, FOREST, weight=600), t(wa + 24, 41, "Đợt 2 · 25 tỷ · chỉ giải ngân khi qua đủ 5 cổng", 24, ON, weight=600),
           t(20, 104, "Q1/2027", 19, ON2), t(wa + 24, 104, "Q4/2027 · thiết bị nhà máy 45 t/tháng (16 hạng mục) + quyền khai thác công nghệ + đào tạo · trả theo nghiệm thu (đề xuất)", 19, ON2)]
    return svg(W, H, "".join(out), "Cơ cấu 30 tỷ đồng theo hai đợt")


def proc():
    W, H = 1696, 170
    rows = [("Tách xơ dùng nước + hóa chất", 64973, MUTE), ("Tách xơ dùng nước", 45431, MUTE), ("VietFiber · cơ học khô", 7714, POS)]
    out = []
    for i, (name, v, c) in enumerate(rows):
        y = i * 54
        out.append(t(0, y + 24, name, 21, INK, weight=600 if c == POS else 400))
        w = v / 70000 * 1100
        out.append(bar_h(400, y + 4, w, 28, c))
        out.append(t(400 + w + 14, y + 26, f"{vi(v)} đ/kg", 21, INK, weight=600))
    return svg(W, H, "".join(out), "Chi phí chế biến mỗi kg xơ theo công nghệ")


CHARTS = dict(proc=proc, cost81=cost81, gp=gp, protect=protect, cash=cash, sens=sens, vol=vol, cust=cust, funds=funds)

if __name__ == "__main__":
    n = 0
    for f in sorted((HERE / "slides").glob("*.html")):
        s = f.read_text(encoding="utf-8")
        new = re.sub(r"<!--chart:(\w+)-->.*?<!--/chart:\1-->", lambda m: f"<!--chart:{m[1]}-->{CHARTS[m[1]]()}<!--/chart:{m[1]}-->", s, flags=re.S)
        if new != s:
            f.write_text(new, encoding="utf-8")
            n += 1
    print(f"Đã cập nhật biểu đồ trong {n} slide. NPV {npv / 1000:.1f} tỷ · IRR {irr * 100:.0f}% · hoàn vốn {pb:.1f} năm · "
          f"số dư đảm phí/kg {vi(gp_ref)} → {vi(gp_dt)}")
