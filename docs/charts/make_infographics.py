"""Infographic cho bản thuyết minh (i01–i07). Số tài chính lấy và đối chiếu với model/financial_model.py.
Chạy: python3 docs/charts/make_infographics.py  -> docs/figures/i*.png"""
import os, sys, io, contextlib, math
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch, Rectangle, Circle, Ellipse, Polygon, Wedge

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "model"))
with contextlib.redirect_stdout(io.StringIO()):
    import financial_model as fm
OUT = os.path.join(ROOT, "docs", "figures")

G = "#12352B"; G2 = "#2E6B57"; G3 = "#7FA99A"; G4 = "#DCE7DF"; C = "#F6F3EA"; Y = "#E9B949"; Y2 = "#FBF0D3"
R = "#B5462F"; R2 = "#F6DED8"; GR = "#8A8F8C"; INK = "#1E2A26"; TAN = "#C9AE7C"; TAN2 = "#E8DCC2"
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10, "savefig.dpi": 220, "savefig.bbox": "tight", "savefig.pad_inches": 0.1})

def vn(x, d=0):
    s = f"{x:,.{d}f}"
    return s.replace(",", "X").replace(".", ",").replace("X", ".")
def canvas(w, h):
    fig = plt.figure(figsize=(w, h)); ax = fig.add_axes([0, 0, 1, 1]); ax.set_xlim(0, w); ax.set_ylim(0, h); ax.axis("off")
    return fig, ax
def box(ax, x, y, w, h, fc, ec="none", r=0.12, lw=1.2, ls="-", z=1):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle=f"round,pad=0,rounding_size={r}", fc=fc, ec=ec, lw=lw, ls=ls, zorder=z))
def arrow(ax, a, b, col=GR, lw=1.4, ms=13, z=2, style="-|>", ls="-"):
    ax.add_patch(FancyArrowPatch(a, b, arrowstyle=style, mutation_scale=ms, color=col, lw=lw, zorder=z, linestyle=ls, shrinkA=0, shrinkB=0))
def save(fig, name):
    fig.savefig(os.path.join(OUT, name), facecolor="white"); plt.close(fig)

# ---------------- số từ mô hình ----------------
R0, cf, cum, irr, npv, pb = fm.run()
r30 = R0[3]
PRICE, WASTE, RAW_BUY, RAW_SELF, LOSS, PROC, SS = 338000, 3900, 260000, 170000, .18, 13960, .6
RAW_AVG = (1 - SS) * RAW_BUY + SS * RAW_SELF
RAW_LOSS = RAW_AVG * (1 + LOSS)
GM = PRICE + WASTE - RAW_LOSS - PROC
assert abs(GM - (r30["rev"] - r30["vc"]) * 1e6 / (r30["t"] * 1000)) < 1e-6, "lệch mô hình"
assert round(GM) == 84860
T30 = r30["t"]                       # 486 t
RAW_SELF_T = T30 * (1 + LOSS) * SS   # ~344 t xơ thô tự làm
LEAF_T = RAW_SELF_T * 70             # ~24.100 t lá
LEAF_MONEY = LEAF_T * 1000 * 300 / 1e9  # tỷ đồng

# =========================================================================
# i01 – Từ lá đến sợi: xơ thô, bông hóa, cúi là gì
# =========================================================================
fig, ax = canvas(11, 5.0)
cols = 6; cw = 11 / cols
names = ["Lá dứa", "Xơ thô", "Xơ bông hóa", "Cúi ghép", "Sợi pha", "Hàng dệt kim"]
expl = ["Phần bỏ đi sau thu hoạch quả,\nthường bị đốt tại ruộng",
        "Bó xơ vừa tách khỏi lá,\nphơi khô; còn cứng, dính",
        "Xơ được làm tơi thành từng\nsợi mảnh, mềm như bông",
        "Dải xơ đã chải thẳng, xếp\nsong song, cuộn trong thùng",
        "Cúi dứa pha 10–30%\nvới bông, kéo thành sợi",
        "Tất, đồ lót, khăn –\nhàng mặc sát người"]
qty = ["~83 kg", "1,18 kg", "", "1 kg", "~5 kg sợi pha 20%", ""]
steps = ["tách xơ, ép, phơi", "làm tơi\n(bông hóa)", "chải, ghép\nthành dải", "kéo sợi", "dệt kim"]
cy = 3.25
def icon(i, cx):
    if i == 0:   # lá
        for k, (ang, ln) in enumerate([(-28, .95), (-12, 1.1), (0, 1.2), (12, 1.1), (28, .95)]):
            a = math.radians(90 + ang); tip = (cx + ln * math.cos(a), cy - .45 + ln * math.sin(a))
            left = (cx - .07, cy - .45); right = (cx + .07, cy - .45)
            ax.add_patch(Polygon([left, tip, right], fc=[G2, G, G2, G, G2][k], ec="none"))
    elif i == 1:  # bó xơ thô
        for k in range(9):
            y = cy - .32 + k * .08
            xs = [cx - .62 + j * .155 for j in range(9)]
            ax.plot(xs, [y + .025 * math.sin(j * 1.7 + k) for j in range(9)], color=TAN if k % 2 else "#A88B57", lw=2.4, solid_capstyle="round")
        ax.add_patch(Rectangle((cx - .06, cy - .4), .12, .82, fc=G2, ec="none"))
    elif i == 2:  # bông
        for dx, dy, r in [(-.32, -.08, .28), (.0, .08, .34), (.32, -.06, .28), (-.12, -.22, .26), (.18, -.22, .26)]:
            ax.add_patch(Circle((cx + dx, cy + dy), r, fc="#FBF8F0", ec=TAN, lw=1.1))
    elif i == 3:  # thùng cúi
        ax.add_patch(Rectangle((cx - .45, cy - .5), .9, .75, fc=G, ec="none"))
        ax.add_patch(Ellipse((cx, cy - .5), .9, .22, fc=G, ec="none"))
        ax.add_patch(Ellipse((cx, cy + .25), .9, .24, fc=G2, ec="none"))
        for k in range(4):
            ax.add_patch(Ellipse((cx, cy + .29), .78 - k * .17, .19 - k * .04, fc="none", ec="#FBF8F0", lw=2.2))
    elif i == 4:  # ống sợi
        ax.add_patch(Polygon([(cx - .2, cy - .5), (cx + .2, cy - .5), (cx + .1, cy + .5), (cx - .1, cy + .5)], fc=TAN2, ec="none"))
        for k in range(10):
            y = cy - .4 + k * .085; hw = .38 - k * .012
            ax.plot([cx - hw, cx + hw], [y, y + .04], color=G2 if k % 2 else G3, lw=2.6, solid_capstyle="round")
    elif i == 5:  # chiếc tất
        ax.add_patch(Polygon([(cx - .22, cy + .5), (cx + .12, cy + .5), (cx + .12, cy - .12), (cx + .5, cy - .3), (cx + .44, cy - .52),
                              (cx - .05, cy - .5), (cx - .22, cy - .25)], fc=Y, ec="none"))
        ax.add_patch(Rectangle((cx - .22, cy + .36), .34, .14, fc=G2, ec="none"))
for i in range(cols):
    cx = cw * (i + .5)
    hl = i == 3
    box(ax, cx - cw / 2 + .08, 1.05, cw - .16, 3.2, Y2 if hl else C, ec=Y if hl else "none", lw=2.2)
    icon(i, cx)
    ax.text(cx, 2.38, names[i], ha="center", fontsize=11.5, fontweight="bold", color=G)
    ax.text(cx, 1.92, expl[i], ha="center", va="center", fontsize=8.1, color=INK, linespacing=1.25)
    if qty[i]:
        ax.text(cx, 1.3, qty[i], ha="center", fontsize=9, fontweight="bold", color=G2)
    if i < cols - 1:
        x0 = cw * (i + 1)
        ax.add_patch(Circle((x0, cy), .2, fc="white", ec=GR, lw=1, zorder=3))
        ax.text(x0, cy, "›", ha="center", va="center", fontsize=14, color=G, zorder=4, fontweight="bold")
        ax.text(x0, 4.42, steps[i], ha="center", va="center", fontsize=7.8, color=GR, style="italic", linespacing=1.1)
ax.text(cw * 3.5, 4.82, "SẢN PHẨM DỨATEX BÁN", ha="center", fontsize=8.5, fontweight="bold", color="#8A6A10")
bands = [(0, 2, "Trạm tách xơ tại HTX · Phần 1 sáng chế", G2), (2, 4, "Nhà máy DứaTex · Phần 2 sáng chế", G), (4, 6, "Khách hàng: nhà máy sợi, dệt kim", Y)]
for a, b, t, col in bands:
    x0, x1 = cw * a + .1, cw * b - .1
    box(ax, x0, .42, x1 - x0, .42, col, r=.08)
    ax.text((x0 + x1) / 2, .63, t, ha="center", va="center", fontsize=9.2, fontweight="bold", color="white" if col != Y else G)
ax.text(5.5, .12, "Khối lượng quy về 1 kg cúi: 70 kg lá cho 1 kg xơ thô (Báo Nhân Dân); hao hụt 18% từ xơ thô đến cúi (VietFiber). Cúi đã chải sẵn nên nhà máy sợi bỏ được khâu xé bông và khâu chải.",
        ha="center", fontsize=7.6, color=GR, style="italic")
save(fig, "i01_tu_la_den_soi.png")

# =========================================================================
# i02 – Mô hình kinh doanh (Business Model Canvas)
# =========================================================================
fig, ax = canvas(11, 5.3)
W, H = 11, 5.3; top_y = 1.65; top_h = 3.6; cw5 = W / 5
blocks = [
    (0, top_y, cw5, top_h, "Đối tác chính", G, ["VietFiber – công nghệ,", "gia công 2027, máy, đào tạo", "HTX trồng dứa – lá,", "nhân công, sân phơi", "Nhà máy sợi đối tác", "Ngân hàng – hạn mức", "vốn lưu động"]),
    (cw5, top_y + top_h / 2, cw5, top_h / 2, "Hoạt động chính", G2, ["Thu mua lá, tách xơ thô", "Bông hóa, tạo cúi, QC", "Bán hàng có kỹ sư hỗ trợ"]),
    (cw5, top_y, cw5, top_h / 2, "Nguồn lực chính", G2, ["Quyền sử dụng sáng chế", "+ bí quyết", "Nhà máy 45 t/tháng; 4–5 trạm", "Nền tảng dữ liệu DứaTex OS"]),
    (2 * cw5, top_y, cw5, top_h, "Giá trị đề xuất", "#8A6A10", ["Xơ tự nhiên nội địa,", "truy xuất từng lô", "Cúi dùng ngay – bỏ khâu chải", "0 m³ nước chế biến", "CO₂ theo lô; gói dữ liệu", "cho hộ chiếu số (DPP)", "của nhãn hàng"]),
    (3 * cw5, top_y + top_h / 2, cw5, top_h / 2, "Quan hệ khách hàng", G2, ["Hợp đồng khung năm", "Kỹ sư + chuyên gia", "VietFiber chạy thử cùng"]),
    (3 * cw5, top_y, cw5, top_h / 2, "Kênh", G2, ["Bán trực tiếp qua bộ mẫu", "Hội chợ dệt may", "Mạng lưới VietFiber", "Nhà phân phối (xuất khẩu)"]),
    (4 * cw5, top_y, cw5, top_h, "Phân khúc khách hàng", G, ["1. Nhà máy kéo sợi", "   trong nước (2027–28)", "2. Doanh nghiệp dệt kim,", "   dệt thoi xuất khẩu", "3. Thương hiệu bền vững,", "   nhà phân phối EU, Mỹ,", "   Nhật (2029+)"]),
]
for x, y, w, h, t, col, lines in blocks:
    hl = t == "Giá trị đề xuất"
    box(ax, x + .05, y + .05, w - .1, h - .1, Y2 if hl else C, ec=Y if hl else "#D9D3C3", lw=1.6 if hl else .8, r=.08)
    ax.text(x + .18, y + h - .3, t.upper(), fontsize=8.6, fontweight="bold", color=col)
    for k, ln in enumerate(lines):
        ax.text(x + .18, y + h - .62 - k * .25, ln, fontsize=8.3, color=INK)
# số nổi bật
ax.text(2.5 * cw5, top_y + .5, f"{vn(GM)} đ/kg", ha="center", fontsize=15, fontweight="bold", color=G)
ax.text(2.5 * cw5, top_y + .25, "số dư đảm phí ở năm ổn định (24,8%)", ha="center", fontsize=8, color=G2)
bot = [(0, W / 2, "Cơ cấu chi phí", ["Xơ thô + hao hụt ≈ 95% chi phí biến đổi (243.080 đ/kg)", "Chế biến 13.960 đ/kg · chi phí cố định 3,84 tỷ/năm", "Khấu hao 3,2 tỷ/năm (nhà máy 25 tỷ/10 năm; trạm/5 năm)"]),
       (W / 2, W / 2, "Dòng doanh thu", ["Cúi và xơ bông hóa 338.000 đ/kg – 98,9% doanh thu", "Phế phẩm 3.900 đ/kg – 1,1%", f"Năm 2030: {vn(r30['rev'] / 1000, 1)} tỷ doanh thu, {vn(r30['ni'] / 1000, 1)} tỷ lợi nhuận sau thuế"])]
for x, w, t, lines in bot:
    box(ax, x + .05, .05, w - .1, 1.5, C, ec="#D9D3C3", lw=.8, r=.08)
    ax.text(x + .18, 1.25, t.upper(), fontsize=8.6, fontweight="bold", color=G)
    for k, ln in enumerate(lines):
        ax.text(x + .18, .9 - k * .3, "• " + ln, fontsize=8.4, color=INK)
save(fig, "i02_mo_hinh_kinh_doanh.png")

# =========================================================================
# i03 – Phễu bán hàng và chu kỳ mua
# =========================================================================
fig, ax = canvas(11, 4.2)
levels = [("20", "bộ mẫu thử", "cúi ghép 5–10 kg\n+ hồ sơ kỹ thuật", G3), ("8", "nhà máy chạy thử", "lô 200–500 kg,\nkỹ sư có mặt", G2), ("≥5", "hợp đồng khung", "tổng ≥250 t/năm,\ngiá ≥304.400 đ/kg", G)]
cx = 2.2; top = 3.85; hh = 1.1
for k, (n, t, s, col) in enumerate(levels):
    w0 = 4.0 - k * .8; w1 = 4.0 - (k + 1) * .8
    y1 = top - k * (hh + .08); y0 = y1 - hh
    ax.add_patch(Polygon([(cx - w0 / 2, y1), (cx + w0 / 2, y1), (cx + w1 / 2, y0), (cx - w1 / 2, y0)], fc=col, ec="none"))
    ax.text(cx, y0 + hh * .64, n, ha="center", va="center", fontsize=20, fontweight="bold", color="white")
    ax.text(cx, y0 + hh * .3, t, ha="center", va="center", fontsize=8.6, color="white", fontweight="bold")
    ax.text(cx + w0 / 2 + .12, y0 + hh / 2, s, va="center", fontsize=8.3, color=INK, linespacing=1.2)
# chu kỳ mua
tl = [("Tuần 0", "Nhận bộ mẫu"), ("Tuần 2–4", "Thử nội bộ"), ("Tháng 2", "Chạy thử\n200–500 kg"), ("Tháng 3–4", "Đơn nhỏ\n1–2 t"), ("Tháng 4–6", "Hợp đồng\nkhung")]
x0, x1, yl = 6.9, 10.6, 2.35
ax.text(x0, 3.75, "CHU KỲ MUA CỦA MỘT NHÀ MÁY (3–6 THÁNG)", fontsize=9, fontweight="bold", color=G)
ax.plot([x0, x1], [yl, yl], color=G3, lw=3, solid_capstyle="round")
for k, (a, b) in enumerate(tl):
    x = x0 + k * (x1 - x0) / 4
    ax.add_patch(Circle((x, yl), .13, fc=G if k == 4 else "white", ec=G, lw=2, zorder=3))
    ax.text(x, yl + .38, a, ha="center", fontsize=8.4, fontweight="bold", color=G)
    ax.text(x, yl - .32, b, ha="center", va="top", fontsize=8, color=INK, linespacing=1.15)
box(ax, x0 - .35, .25, x1 - x0 + .45, .62, Y2, ec=Y, lw=1.4, r=.08)
ax.text((x0 + x1) / 2, .56, "Gửi mẫu trong Q1/2027 → đủ 5 hợp đồng khung\ntrước Q3/2027 = cổng (1) để giải ngân đợt 2", ha="center", va="center", fontsize=8.6, color=G, fontweight="bold")
save(fig, "i03_pheu_ban_hang.png")

# =========================================================================
# i04 – Năm giả thuyết và cổng giải ngân
# =========================================================================
fig, ax = canvas(11, 4.9)
box(ax, .1, 1.55, 1.9, 2.4, G2, r=.12)
ax.text(1.05, 3.45, "ĐỢT 1", ha="center", fontsize=9, color="white", fontweight="bold")
ax.text(1.05, 2.85, "5 tỷ", ha="center", fontsize=22, color="white", fontweight="bold")
ax.text(1.05, 2.15, "Q1/2027\n2 trạm · 96 t qua\ngia công · 20 mẫu", ha="center", va="center", fontsize=8, color="white", linespacing=1.2)
hyp = [("H1", "Giá bán", "≥5 hợp đồng ở\n≥304.400 đ/kg"), ("H2", "Chạy thử", "≥6/8 lô đạt\nchỉ tiêu khách"), ("H3", "Xơ thô tự làm", "≤200.000 đ/kg\n(đo 6 tháng)"),
       ("H4", "Kháng khuẩn", "đạt → mới dùng\nkhi chào hàng"), ("H5", "Nguồn lá", "≥80% kế hoạch\nlá theo tuần")]
gx = 2.3
ax.text(gx + 2.45, 4.62, "9 THÁNG ĐO BẰNG DỮ LIỆU THẬT (DỨATEX OS)", ha="center", fontsize=9, color=G, fontweight="bold")
for k, (h, t, s) in enumerate(hyp):
    x = gx + k * 1.0
    gate = h in ("H1", "H2", "H3")
    box(ax, x, 1.75, .92, 2.55, Y2 if gate else C, ec=Y if gate else "#D9D3C3", lw=1.4 if gate else .8, r=.08)
    ax.text(x + .46, 3.95, h, ha="center", fontsize=13, fontweight="bold", color=G)
    ax.text(x + .46, 3.45, t, ha="center", fontsize=7.8, fontweight="bold", color=G2)
    ax.text(x + .46, 2.95, s, ha="center", va="center", fontsize=7.3, color=INK, linespacing=1.2)
    if gate:
        ax.text(x + .46, 2.1, "điều kiện\ngiải ngân", ha="center", va="center", fontsize=6.8, color="#8A6A10", fontweight="bold", linespacing=1.05)
arrow(ax, (2.0, 2.75), (2.28, 2.75))
# cổng
gx2 = 7.4
ax.add_patch(Rectangle((gx2, 1.2), .18, 3.3, fc=G, ec="none"))
ax.add_patch(Rectangle((gx2 + .62, 1.2), .18, 3.3, fc=G, ec="none"))
ax.add_patch(Rectangle((gx2 - .05, 4.38), .9, .16, fc=Y, ec="none"))
ax.text(gx2 + .4, 4.72, "CỔNG Q3/2027", ha="center", fontsize=8.5, fontweight="bold", color=G)
arrow(ax, (7.3, 2.75), (gx2 - .02, 2.75))
arrow(ax, (gx2 + .82, 3.25), (8.6, 3.25), col=G2, lw=2)
arrow(ax, (gx2 + .82, 1.95), (8.6, 1.4), col=R, lw=1.6)
ax.text(gx2 + .4, 2.75, "đủ\n5 cổng?", ha="center", va="center", fontsize=8, color=G, fontweight="bold", rotation=0)
box(ax, 8.65, 2.55, 2.25, 1.45, G, r=.12)
ax.text(9.78, 3.68, "ĐẠT → ĐỢT 2 · 25 tỷ", ha="center", fontsize=8.8, color=Y, fontweight="bold")
ax.text(9.78, 3.05, "Gói chuyển giao +\nnhà máy 45 t/tháng\n(83% tổng vốn)", ha="center", va="center", fontsize=8, color="white", linespacing=1.2)
box(ax, 8.65, .55, 2.25, 1.35, R2, ec=R, lw=1.1, r=.12)
ax.text(9.78, 1.6, "KHÔNG ĐẠT", ha="center", fontsize=8.8, color=R, fontweight="bold")
ax.text(9.78, 1.06, "Dừng ở quy mô gia công\nvốn đã giải ngân: 5 tỷ", ha="center", va="center", fontsize=8, color=INK, linespacing=1.2)
ax.text(5.5, .2, "5 cổng giải ngân đợt 2: (1) ≥5 hợp đồng khung, ≥250 t/năm · (2) xơ thô đo thực tế ≤200.000 đ/kg · (3) QC đạt · (4) hợp đồng chuyển giao đã ký · (5) hạn mức vốn lưu động được duyệt",
        ha="center", fontsize=7.8, color=GR, style="italic")
save(fig, "i04_cong_giai_ngan.png")

# =========================================================================
# i05 – Ai nhận được gì: dòng sản phẩm và dòng tiền
# =========================================================================
fig, ax = canvas(11, 4.3)
actors = [("Nông dân\ntrồng dứa", G3), ("HTX &\ntrạm tách xơ", G2), ("DứaTex\nHub", G), ("Nhà máy sợi\n& dệt kim", Y), ("Nhãn hàng\nthời trang", "#D9A33A")]
xs = [1.15 + k * 2.175 for k in range(5)]; yc = 2.45
for (t, col), x in zip(actors, xs):
    ax.add_patch(Circle((x, yc), .62, fc=col, ec="white", lw=3, zorder=3))
    ax.text(x, yc, t, ha="center", va="center", fontsize=8.6, fontweight="bold", color="white" if col in (G, G2, G3) else G, zorder=4, linespacing=1.1)
prod = ["lá dứa", "xơ thô", "cúi ghép + gói dữ liệu lô", "sợi, vải"]
gain = [f"~{vn(LEAF_MONEY, 1)} tỷ đ/năm tiền lá\nvốn bị đốt bỏ", "~11 tỷ đ/năm công tách xơ,\nphơi; ~48 lao động", "số dư đảm phí 84.860 đ/kg\nlợi nhuận 27,4 tỷ/năm", "dòng sợi biên cao;\nbỏ khâu chải; ~9 khách", "dữ liệu cho hộ chiếu số\nvà báo cáo bền vững"]
for k in range(4):
    a, b = xs[k] + .66, xs[k + 1] - .66
    arrow(ax, (a, yc + .22), (b, yc + .22), col=G2, lw=2)
    ax.text((a + b) / 2, yc + .42, prod[k], ha="center", fontsize=7.8, color=G2, fontweight="bold")
    arrow(ax, (b, yc - .22), (a, yc - .22), col=Y, lw=1.6, ls="--")
ax.text(5.5, yc - .85, "← tiền thanh toán chảy ngược chiều (tiền lá trả ≤24 giờ qua QR)", ha="center", fontsize=7.4, color="#8A6A10", style="italic")
for x, g in zip(xs, gain):
    box(ax, x - 1.0, .2, 2.0, .95, C, ec="#D9D3C3", lw=.8, r=.08)
    ax.text(x, .67, g, ha="center", va="center", fontsize=7.7, color=INK, linespacing=1.2)
# VietFiber và địa phương
box(ax, 2.2, 3.45, 3.4, .78, G4, ec=G2, lw=1, r=.1)
ax.text(3.9, 3.84, "VietFiber: ~4,3 tỷ phí gia công 2027\n+ gói chuyển giao 25 tỷ + bán máy tách xơ", ha="center", va="center", fontsize=7.9, color=G, linespacing=1.2)
arrow(ax, (3.9, 3.45), (xs[2] - .3, yc + .58), col=G2, lw=1.1, ls=":")
box(ax, 6.2, 3.45, 3.6, .78, G4, ec=G2, lw=1, r=.1)
ax.text(8.0, 3.84, f"Địa phương: không đốt ~{vn(round(LEAF_T, -2))} t lá/năm\n~70 việc làm trực tiếp", ha="center", va="center", fontsize=7.9, color=G, linespacing=1.2)
save(fig, "i05_gia_tri_cac_ben.png")

# =========================================================================
# i06 – DứaTex OS: bốn lớp quanh một LÔ
# =========================================================================
fig, ax = canvas(11, 5.6)
chain = ["Phiếu lá\n(theo hộ, thửa)", "Lô xơ thô\n(mã QR, cấp A/B/C)", "Kiện xơ\nđã bông hóa", "Thùng cúi\n(QR cho khách)", "Đơn hàng"]
ax.text(5.5, 5.32, "MỘT ĐỐI TƯỢNG TRUNG TÂM: LÔ – MỖI BƯỚC GHI KHỐI LƯỢNG VÀO/RA/PHẾ, ĐIỆN NĂNG, NGƯỜI KÝ", ha="center", fontsize=8.8, fontweight="bold", color=G)
cwid = 1.78; gap = (10.6 - 5 * cwid) / 4
for k, t in enumerate(chain):
    x = .2 + k * (cwid + gap)
    box(ax, x, 4.2, cwid, .85, G, r=.1)
    ax.text(x + cwid / 2, 4.62, t, ha="center", va="center", fontsize=8.2, color="white", fontweight="bold", linespacing=1.15)
    if k < 4:
        arrow(ax, (x + cwid + .03, 4.62), (x + cwid + gap - .03, 4.62), col=Y, lw=2)
layers = [("S · NGUỒN", "Nông dân, HTX, trạm", ["S1 Ứng dụng trạm (chạy khi mất mạng)", "S2 Giá lá theo cấp xơ", "S3 Dự báo lá từ ảnh vệ tinh", "S4 Phân cấp xơ thô từ ảnh"], "Trả tiền lá ≤24 giờ\n100% lô có hồ sơ", G2, False),
          ("M · NHÀ MÁY", "Quản đốc, công nhân, QC", ["M1 Cân vào/ra/phế 3 cụm công đoạn", "M2 Gợi ý thông số máy", "M3 Cảm biến dòng điện, rung, nhiệt", "M4 Trợ lý trả lời từ quy trình"], "Hao hụt theo công đoạn\ndừng máy <3%", G, False),
          ("T · THỊ TRƯỜNG", "Kinh doanh, khách, nhà đầu tư", ["T1 Phòng chạy thử số", "T2 Quản lý khách hàng", "T3 Hồ sơ lô qua QR · T4 CO₂, nước", "T5 Xác minh không đốt · T6 Dòng tiền"], "Hồ sơ ≤24 giờ sau giao\n≥6/8 chạy thử đạt", "#8A6A10", False),
          ("N · MẠNG LƯỚI", "VietFiber, nhà máy nhận chuyển giao", ["N1 So sánh ẩn danh giữa nhà máy", "N2 Học viện số", "N3 Đo sản lượng minh bạch", ""], "Đề xuất – cần thống nhất\nvới tác giả", GR, True)]
lw_ = 2.55; lg = (10.6 - 4 * lw_) / 3
for k, (t, u, feats, kpi, col, prop) in enumerate(layers):
    x = .2 + k * (lw_ + lg)
    box(ax, x, .85, lw_, 2.95, "white", ec=col, lw=1.8, ls="--" if prop else "-", r=.1)
    box(ax, x, 3.3, lw_, .5, col, r=.1)
    ax.text(x + lw_ / 2, 3.55, t, ha="center", va="center", fontsize=9.5, color="white", fontweight="bold")
    ax.text(x + .13, 3.05, u, fontsize=7.6, color=GR, style="italic")
    for j, f in enumerate(feats):
        ax.text(x + .13, 2.68 - j * .33, f, fontsize=7.6, color=INK)
    box(ax, x + .1, .95, lw_ - .2, .55, G4 if not prop else "#EEECE5", r=.06)
    ax.text(x + lw_ / 2, 1.22, kpi, ha="center", va="center", fontsize=7.4, color=G if not prop else GR, fontweight="bold", linespacing=1.15)
    arrow(ax, (x + lw_ / 2, 3.83), (x + lw_ / 2, 4.17), col=col, lw=1.2, ms=9, style="<|-|>")
ax.text(5.5, .42, "Luật trước, học máy sau  ·  AI gợi ý, người duyệt, có nhật ký  ·  Bản ghi chỉ thêm, không sửa  ·  Trang công khai chỉ hiện HTX và vùng",
        ha="center", fontsize=8.2, color=G, fontweight="bold")
ax.text(5.5, .12, "Bản demo chạy được 5 cảnh tại platform/ (dữ liệu mô phỏng).", ha="center", fontsize=7.4, color=GR, style="italic")
save(fig, "i06_duatex_os.png")

# =========================================================================
# i07 – Cây chỉ số điều hành (năm 2030)
# =========================================================================
fig, ax = canvas(11, 5.75)
def node(x, y, w, h, title, val, col=G, thr=None, thr_col=R, big=False):
    box(ax, x, y, w, h, "white", ec=col, lw=1.8, r=.08)
    ax.text(x + .12, y + h - .26, title, fontsize=7.9, color=GR)
    ax.text(x + .12, y + (.3 if thr else h / 2 - .12), val, fontsize=15 if big else 11.5, fontweight="bold", color=col)
    if thr:
        ax.text(x + w - .1, y + .12, thr, ha="right", fontsize=7, color=thr_col, fontweight="bold")
def link(a, b):
    ax.plot([a[0], (a[0] + b[0]) / 2, (a[0] + b[0]) / 2, b[0]], [a[1], a[1], b[1], b[1]], color="#C9C4B5", lw=1.4, zorder=0)
node(.1, 2.0, 2.15, 1.25, "Số dư đảm phí / kg (2030)", f"{vn(GM)} đ", G, "24,8% doanh thu", G2, big=True)
lvl1 = [(3.85, "Doanh thu / kg", f"{vn(PRICE + WASTE)}", None), (2.1, "− Xơ thô gồm hao hụt / kg", f"{vn(RAW_LOSS)}", None), (.35, "− Chế biến / kg", f"{vn(PROC)}", None)]
for y, t, v, thr in lvl1:
    node(2.85, y, 2.15, .95, t, v, G2)
    link((2.25, 2.62), (2.85, y + .47))
leaves = [(4.35, "Giá bán", f"{vn(PRICE)}", "an toàn ≥304.400", 3.85), (3.45, "Phế phẩm", f"{vn(WASTE)}", None, 3.85),
          (2.55, "Giá xơ thô bình quân", f"{vn(RAW_AVG)}", None, 2.1), (1.65, "Hao hụt (vào − ra)/ra", "18%", "cảnh báo >18%", 2.1),
          (.35, "Điện (trong chế biến)", "5.021", "cảnh báo >5.021", .35)]
for y, t, v, thr, py in leaves:
    node(5.6, y, 2.15, .78, t, v, G2 if thr is None else G, thr, R if thr and "an toàn" in thr else "#8A6A10")
    link((5.0, py + .47), (5.6, y + .39))
lv3 = [(3.0, "Xơ thô tự làm", f"{vn(RAW_SELF)}", "mốc ≤200.000 · an toàn ≤217.500"), (2.1, "Xơ thô mua ngoài", f"{vn(RAW_BUY)}", None), (1.2, "Tỷ lệ tự làm", "60%", "cảnh báo thấp hơn KH 10 điểm")]
for y, t, v, thr in lv3:
    node(8.35, y, 2.55, .78, t, v, G if thr else G2, thr, "#8A6A10")
    link((7.75, 2.94), (8.35, y + .39))
ax.text(.1, 5.5, "số dư đảm phí/kg = giá bán + phế phẩm − giá xơ thô bình quân × (1 + hao hụt) − chế biến", fontsize=9, color=G, fontweight="bold")
ax.text(.1, .05, "Đơn vị: đ/kg cúi. Số từ mô hình tài chính (năm 2030); ngưỡng = điểm NPV 5 năm bằng 0 hoặc mốc giải ngân. Mỗi nhánh lấy dữ liệu tự động từ DứaTex OS.", fontsize=7.4, color=GR, style="italic")
save(fig, "i07_cay_chi_so.png")
print("ok i01–i07")
