"""Vẽ toàn bộ hình cho bản thuyết minh. Mọi số tài chính lấy từ model/financial_model.py (run()).
Chạy: python3 docs/charts/make_charts.py  -> docs/figures/*.png"""
import os, sys, io, contextlib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch, Rectangle

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "model"))
with contextlib.redirect_stdout(io.StringIO()):
    import financial_model as fm
OUT = os.path.join(ROOT, "docs", "figures")
os.makedirs(OUT, exist_ok=True)

# Bảng màu thương hiệu DứaTex (đồng bộ với deck)
G = "#12352B"; G2 = "#2E6B57"; G3 = "#7FA99A"; C = "#F6F3EA"; Y = "#E9B949"; R = "#B5462F"; GR = "#8A8F8C"; INK = "#1E2A26"
plt.rcParams.update({
    "font.family": "DejaVu Sans", "font.size": 10, "axes.edgecolor": "#C9C4B5", "axes.labelcolor": INK,
    "xtick.color": INK, "ytick.color": INK, "axes.spines.top": False, "axes.spines.right": False,
    "axes.titleweight": "bold", "axes.titlesize": 11.5, "axes.titlecolor": G, "figure.dpi": 100,
    "savefig.dpi": 220, "savefig.bbox": "tight", "savefig.pad_inches": 0.12, "axes.grid": False,
})
def vn(x, d=0):
    s = f"{x:,.{d}f}"
    return s.replace(",", "X").replace(".", ",").replace("X", ".")
def save(fig, name, src=None):
    # Nguồn ghi trong chú thích hình ở bản thuyết minh (docs/thuyet-minh.md), không vẽ vào ảnh.
    fig.savefig(os.path.join(OUT, name), facecolor="white"); plt.close(fig)

R0, cf, cum, irr, npv, pb = fm.run()
Y5 = [r["y"] for r in R0]
MODEL = "mô hình tài chính DứaTex Hub (model/financial_model.py)"

# ---------- Logo ----------
fig = plt.figure(figsize=(3.2, 1.0)); ax = fig.add_axes([0, 0, 1, 1]); ax.axis("off"); ax.set_xlim(0, 3.2); ax.set_ylim(0, 1)
for i, (dx, h) in enumerate([(0.18, .62), (0.30, .78), (0.42, .62)]):
    ax.add_patch(FancyBboxPatch((dx, .14), .09, h, boxstyle="round,pad=0,rounding_size=.045", fc=[G2, G, Y][i], ec="none"))
ax.text(.66, .56, "DứaTex", fontsize=26, fontweight="bold", color=G, va="center")
ax.text(.68, .2, "HUB · xơ có hồ sơ", fontsize=10, color=G2, va="center")
fig.savefig(os.path.join(OUT, "logo.png"), dpi=300, transparent=True); plt.close(fig)

# ---------- H1: Hành trình 1 kg xơ ----------
fig, ax = plt.subplots(figsize=(10, 2.9)); ax.axis("off"); ax.set_xlim(0, 10); ax.set_ylim(0, 3)
steps = [("Lá dứa\nsau thu hoạch", "~80 kg lá\n~25.000 đ cho\nngười trồng", G3),
         ("Trạm tách xơ\ntại HTX", "Phần 1 sáng chế\nmáy 30–70 kg/ca", G2),
         ("Xơ thô khô\ngắn mã QR", "~1,18 kg\n(hao hụt 18%)", G2),
         ("Nhà máy\nbông hóa khô", "Phần 2 sáng chế\n0 m³ nước", G),
         ("Cúi ghép\n1 kg", "246 g CO₂\n(VietFiber–CCS)", G),
         ("Nhà máy sợi\n& dệt kim", "~5 kg sợi\npha 20% dứa", Y)]
w = 1.42; gap = (10 - 6 * w) / 5
for i, (t, s, col) in enumerate(steps):
    x = i * (w + gap)
    ax.add_patch(FancyBboxPatch((x, 1.45), w, 1.2, boxstyle="round,pad=0.02,rounding_size=0.12", fc=col, ec="none"))
    ax.text(x + w / 2, 2.05, t, ha="center", va="center", color="white" if col != Y else G, fontsize=9.5, fontweight="bold")
    ax.text(x + w / 2, 0.85, s, ha="center", va="center", color=INK, fontsize=8.3)
    if i < 5:
        ax.add_patch(FancyArrowPatch((x + w + .02, 2.05), (x + w + gap - .02, 2.05), arrowstyle="-|>", mutation_scale=12, color=GR, lw=1.2))
ax.add_patch(Rectangle((0, .18), 10, .05, fc=Y, ec="none"))
ax.text(5, .02, "Mã lô đi theo từ thửa dứa đến thùng cúi: khối lượng vào/ra/phế, điện năng, người ký ở mỗi bước", ha="center", fontsize=8.3, color=G, style="italic")
save(fig, "h01_hanh_trinh.png", "VietFiber (tỷ lệ lá/xơ, CO₂, nước); Báo Nhân Dân (70 kg lá/kg xơ); tính toán của đội.")

# ---------- H2: So sánh công nghệ ----------
fig, axs = plt.subplots(1, 3, figsize=(10, 2.9))
labs = ["Nước +\nhóa chất", "Dùng\nnước", "Cơ học khô\n(sáng chế)"]
data = [([64973, 45431, 7714], "Chi phí chế biến (đ/kg)"), ([400, 400, 0], "Nước sạch (m³/tấn xơ)"), ([3924, None, 246], "Phát thải (kg CO₂/tấn xơ)")]
for ax, (vals, title) in zip(axs, data):
    v = [x if x is not None else 0 for x in vals]
    b = ax.bar(labs, v, color=[GR, G3, G], width=.62)
    for rect, x in zip(b, vals):
        ax.text(rect.get_x() + rect.get_width() / 2, rect.get_height() + max(v) * .03, "n/a" if x is None else vn(x), ha="center", fontsize=9, color=INK, fontweight="bold")
    ax.set_title(title); ax.set_yticks([]); ax.spines["left"].set_visible(False); ax.set_ylim(0, max(v) * 1.2)
axs[2].text(0, 3924 * .5, "3.678–\n3.924", ha="center", color="white", fontsize=8)
save(fig, "h02_cong_nghe.png", "Hồ sơ chuyển giao công nghệ VietFiber (21/11/2026); số phát thải do VietFiber tính cùng CCS.")

# ---------- H3: Waterfall kinh tế đơn vị ----------
def waterfall(ax, raw, title):
    rev = 341900; loss = raw * .18; proc = 13960; gp = rev - raw - loss - proc
    items = [("Doanh thu\n(xơ+phế)", rev, "t"), ("Xơ thô\nbình quân", -raw, "d"), ("Hao hụt\n18%", -loss, "d"), ("Chế biến", -proc, "d"), ("Số dư đảm phí", gp, "t")]
    run = 0
    for i, (lab, v, k) in enumerate(items):
        if k == "t":
            ax.bar(i, v, color=G if i == 0 else Y, width=.6); y = v
        else:
            ax.bar(i, -v, bottom=run + v, color=R if i == 1 else "#D9A08F", width=.6); y = run
        run = v if k == "t" else run + v
        ax.text(i, (y if k == "t" else y) + 7000, vn(abs(v)), ha="center", fontsize=8.5, fontweight="bold", color=INK)
    ax.set_xticks(range(5)); ax.set_xticklabels([x[0] for x in items], fontsize=8.3)
    ax.set_ylim(0, 380000); ax.set_yticks([]); ax.spines["left"].set_visible(False); ax.set_title(title)
    ax.text(4, gp + 30000, f"{gp / rev * 100:.1f}%".replace(".", ","), ha="center", color=G, fontsize=10, fontweight="bold")
fig, axs = plt.subplots(1, 2, figsize=(10, 3.3), sharey=True)
waterfall(axs[0], 260000, "Phương án tham chiếu: mua 100% xơ thô")
waterfall(axs[1], 206000, "DứaTex Hub: tự làm 60% xơ thô (từ 2029)")
fig.suptitle("Số dư đảm phí trên 1 kg xơ bông hóa (đồng/kg)", x=0.02, ha="left", fontsize=11, color=G, fontweight="bold", y=1.03)
save(fig, "h03_kinh_te_don_vi.png", "Bảng tính hòa vốn VietFiber (biến phí 320.760 đ/kg); " + MODEL + ".")

# ---------- H4: Quy mô thị trường ----------
fig, ax = plt.subplots(figsize=(10, 3.0))
rows = [("Nhu cầu xơ dệt may toàn cầu (2026)", 135e6, GR), ("Nhu cầu xơ dứa cho dệt may toàn cầu (2026)", 108300, G3),
        ("Nhu cầu xơ dứa cho dệt may toàn cầu (2034)", 190500, G3), ("Thị trường có thể phục vụ – ước tính tác giả (2034)", 20000, G2),
        ("Kế hoạch DứaTex Hub (2030)", 486, Y), ("Thị trường có thể phục vụ – ước tính tác giả (2026)", 71.5, G2)]
for i, (lab, v, col) in enumerate(rows):
    ax.barh(i, v, color=col, height=.62); ax.text(v * 1.25, i, vn(v, 1 if v < 100 else 0) + " tấn", va="center", fontsize=9, fontweight="bold")
ax.set_xscale("log"); ax.set_xlim(10, 3e9); ax.set_yticks(range(len(rows))); ax.set_yticklabels([r[0] for r in rows], fontsize=8.8); ax.invert_yaxis()
ax.set_xlabel("tấn (thang logarit)"); ax.set_title("Từ thị trường tổng đến kế hoạch của dự án")
save(fig, "h04_thi_truong.png", "Hồ sơ chuyển giao công nghệ VietFiber, mục III (số liệu tác giả cung cấp); kế hoạch sản lượng của đội.")

# ---------- H5: Bản đồ định vị ----------
fig, ax = plt.subplots(figsize=(7.2, 4.6))
ax.set_xlim(0, 10); ax.set_ylim(0, 10); ax.axhline(5, color="#DDD8CA", lw=1); ax.axvline(5, color="#DDD8CA", lw=1)
pts = [("DứaTex Hub", 2.3, 8.6, Y, 420), ("Ecofa – Bảo Lân\n(tơ, sợi, vải dứa)", 8.2, 5.6, G2, 300),
       ("Xơ dứa nhập khẩu\n(PH, ID, TH)", 2.0, 2.0, GR, 260), ("Bông hữu cơ\n(có chứng nhận)", 3.8, 6.2, G3, 260),
       ("Phương án tham chiếu\n(mua xơ thô, bán xơ rời/cúi)", 3.0, 3.4, "#B7B2A3", 240)]
for lab, x, y, col, s in pts:
    ax.scatter(x, y, s=s, color=col, edgecolor=G, lw=.8, zorder=3); ax.text(x + .35, y, lab, va="center", fontsize=8.6, color=INK, fontweight="bold" if lab.startswith("DứaTex") else None)
ax.set_xlabel("Mức tích hợp dọc vào sản phẩm cuối  →  (cạnh tranh với khách hàng)"); ax.set_ylabel("Dữ liệu truy xuất theo lô  →")
ax.set_xticks([]); ax.set_yticks([])
for (x, y, t) in [(.2, 9.6, "Nhà cung cấp trung lập, có hồ sơ"), (5.2, 9.6, "Chuỗi khép kín, có hồ sơ"), (.2, .3, "Hàng hóa đại trà"), (5.2, .3, "Thương hiệu riêng")]:
    ax.text(x, y, t, fontsize=8, color=GR, style="italic")
ax.set_title("Định vị cạnh tranh (đánh giá định tính của đội)")
save(fig, "h05_dinh_vi.png", "Đội tổng hợp từ VnBusiness, Mekong ASEAN (Ecofa), hồ sơ VietFiber; vị trí là đánh giá định tính, không phải số đo.")

# ---------- H6: KQKD ----------
fig, ax = plt.subplots(figsize=(10, 3.3))
rev = [r["rev"] / 1000 for r in R0]; ni = [r["ni"] / 1000 for r in R0]; gp = [r["gp"] / 1000 for r in R0]
x = range(5); w = .26
ax.bar([i - w for i in x], rev, w, color=G, label="Doanh thu"); ax.bar(x, gp, w, color=G3, label="Số dư đảm phí"); ax.bar([i + w for i in x], ni, w, color=Y, label="Lợi nhuận sau thuế")
for i in x:
    ax.text(i - w, rev[i] + 3, vn(rev[i], 1), ha="center", fontsize=8); ax.text(i + w, ni[i] + 3, vn(ni[i], 1), ha="center", fontsize=8, fontweight="bold")
ax.set_xticks(list(x)); ax.set_xticklabels([f"{r['y']}\n{vn(r['t'])} tấn" for r in R0]); ax.set_ylabel("tỷ đồng"); ax.set_ylim(0, 190)
ax2 = ax.twinx(); ax2.plot(list(x), [n / r * 100 for n, r in zip(ni, rev)], color=R, marker="o", lw=1.8, label="Biên LNST (%)")
ax2.set_ylim(0, 25); ax2.set_ylabel("Biên LNST (%)", color=R); ax2.spines["right"].set_visible(True); ax2.tick_params(colors=R)
h1, l1 = ax.get_legend_handles_labels(); h2, l2 = ax2.get_legend_handles_labels(); ax.legend(h1 + h2, l1 + l2, frameon=False, ncol=4, loc="upper left", fontsize=8.5)
ax.set_title("Doanh thu, số dư đảm phí và lợi nhuận sau thuế 2027–2031")
save(fig, "h06_ket_qua_kinh_doanh.png", MODEL + ".")

# ---------- H7: Dòng tiền ----------
fig, ax = plt.subplots(figsize=(10, 3.2))
fcf = [c / 1000 for c in cf]; cu = [c / 1000 for c in cum]
ax.bar(Y5, fcf, color=[R if v < 0 else G for v in fcf], width=.55, label="Dòng tiền tự do")
ax.plot(Y5, cu, color=Y, marker="o", lw=2.2, label="Lũy kế"); ax.axhline(0, color=GR, lw=.8)
for yy, v, c in zip(Y5, fcf, cu):
    ax.text(yy - .3, v + (2 if v > 0 else -5), vn(v, 1), ha="center", fontsize=8.5); ax.text(yy + .1, c + (3 if c > 0 else -6), vn(c, 1), fontsize=8.5, color="#8C6A12", fontweight="bold")
ax.axvline(2026.5 + pb, color=G2, ls="--", lw=1); ax.text(2026.5 + pb + .05, 50, f"Hoàn vốn ≈ {vn(pb, 1)} năm", color=G2, fontsize=9, fontweight="bold")
ax.set_ylabel("tỷ đồng"); ax.set_xticks(Y5); ax.legend(frameon=False, loc="upper left", fontsize=8.5); ax.set_title("Dòng tiền tự do và lũy kế (vốn đầu tư 26,5 tỷ năm 2027)")
save(fig, "h07_dong_tien.png", MODEL + "; dòng tiền cuối năm, không tính giá trị cuối kỳ.")

# ---------- H8: Tornado ----------
sc = [("Giá bán –10%", dict(price=304200)), ("Xấu kép: giá –5% & xơ thô 200k", dict(price=321100, raw_self=200000)),
      ("Xơ thô tự làm 200.000 đ/kg", dict(raw_self=200000)), ("Giá bán –5%", dict(price=321100)),
      ("Sản lượng 80% kế hoạch", dict(util_mult=.8)), ("Giá mua xơ thô +5%", dict(raw_buy=273000))]
vals = [(n, fm.run(**k)[4] / 1000, fm.run(**k)[3]) for n, k in sc]
fig, ax = plt.subplots(figsize=(10, 3.2))
base = npv / 1000
for i, (n, v, ir) in enumerate(vals):
    ax.barh(i, v - base, left=base, color=R if v < 0 else G3, height=.6)
    ax.text(min(v, base) - 1, i, f"NPV {vn(v, 1)} · IRR {vn(ir * 100, 0)}%", ha="right", va="center", fontsize=8.5)
ax.axvline(base, color=G, lw=1.5); ax.axvline(0, color=R, lw=1, ls="--")
ax.text(base + .4, len(vals) - .45, f"Cơ sở: NPV {vn(base, 1)} tỷ · IRR {vn(irr * 100, 0)}%", color=G, fontsize=9, fontweight="bold")
ax.text(.4, -0.75, "NPV = 0", color=R, fontsize=8.5)
ax.set_yticks(range(len(vals))); ax.set_yticklabels([v[0] for v in vals], fontsize=9); ax.set_xlim(-32, 52); ax.set_xlabel("NPV @12%, 5 năm (tỷ đồng)")
ax.set_title("Độ nhạy: biến nào kéo NPV về 0 nhanh nhất")
save(fig, "h08_do_nhay.png", MODEL + ".")

# ---------- H9: Hòa vốn ----------
import numpy as np
q = np.linspace(0, 540, 200)
fixed = 3840 + 3200  # triệu: định phí tiền mặt + khấu hao, năm ổn định
ebit_dt = q * 1000 * 84860 / 1e9 - fixed / 1000; ebit_buy = q * 1000 * 21140 / 1e9 - fixed / 1000
fig, ax = plt.subplots(figsize=(10, 3.2))
ax.plot(q, ebit_dt, color=G, lw=2.2, label="DứaTex Hub (số dư đảm phí 84.860 đ/kg)"); ax.plot(q, ebit_buy, color=GR, lw=2, ls="--", label="Chỉ mua xơ thô (21.140 đ/kg)")
ax.axhline(0, color=INK, lw=.8)
for be, col in [(fixed / 84.86, G), (fixed / 21.14, GR)]:
    ax.scatter([be], [0], color=col, zorder=3, s=40); ax.text(be, 2.5, f"{vn(be)} t\n({vn(be / 540 * 100)}% CS)", ha="center", fontsize=8.5, color=col, fontweight="bold")
ax.axvspan(324, 486, color=Y, alpha=.18); ax.text(405, 30, "Vùng kế hoạch\n2028–2031", ha="center", fontsize=8.5, color="#8C6A12")
ax.set_xlabel("Sản lượng xơ bông hóa (tấn/năm; công suất thiết kế 540 t)"); ax.set_ylabel("EBIT (tỷ đồng/năm)"); ax.legend(frameon=False, fontsize=8.5, loc="upper left")
ax.set_title("Điểm hòa vốn: cùng định phí 7,04 tỷ/năm (tiền mặt 3,84 + khấu hao 3,2)")
save(fig, "h09_hoa_von.png", MODEL + "; năm ổn định 2030.")

# ---------- H10: Sử dụng vốn ----------
fig, ax = plt.subplots(figsize=(10, 2.2))
uses = [("Gói chuyển giao + 16 hạng mục thiết bị", 25.0, G), ("VLĐ thí điểm", 2.5, G2), ("2 trạm, 4 máy tách xơ", 1.5, G3), ("Mẫu thử, kiểm định, DứaTex OS", .6, Y), ("Pháp lý, dự phòng", .4, GR)]
left = 0
for n, v, col in uses:
    ax.barh(0, v, left=left, color=col, height=.5, edgecolor="white")
    if v >= 1.4: ax.text(left + v / 2, 0, f"{vn(v, 1)} tỷ", ha="center", va="center", color="white", fontsize=9, fontweight="bold")
    left += v
ax.annotate("", xy=(0, .45), xytext=(5, .45), arrowprops=dict(arrowstyle="<->", color=G2)); ax.text(2.5, .55, "Đợt 1 · Q1/2027 · 5 tỷ", ha="center", fontsize=8.8, color=G2, fontweight="bold")
ax.annotate("", xy=(5, .45), xytext=(30, .45), arrowprops=dict(arrowstyle="<->", color=G)); ax.text(17.5, .55, "Đợt 2 · Q4/2027 · 25 tỷ – chỉ giải ngân khi qua đủ 5 cổng", ha="center", fontsize=8.8, color=G, fontweight="bold")
ax.set_xlim(0, 30); ax.set_ylim(-.5, .8); ax.axis("off")
from matplotlib.patches import Patch
ax.legend(handles=[Patch(color=c, label=f"{n} ({vn(v, 1)})") for n, v, c in uses], ncol=3, frameon=False, fontsize=8, loc="upper center", bbox_to_anchor=(.5, -.02))
save(fig, "h10_su_dung_von.png", "Kế hoạch gọi vốn của đội (tỷ đồng). Đợt 1 thực tế gồm trạm, VLĐ, mẫu thử và pháp lý = 5 tỷ.")

# ---------- H11: Ma trận rủi ro ----------
risks = {("TB", "Cao"): ["R1", "R2"], ("Cao", "TB"): ["R3"], ("TB", "TB"): ["R4", "R6", "R7", "R8"], ("Thấp", "TB"): ["R5"], ("Thấp", "Thấp"): ["R9"], ("TB", "Thấp"): ["R10"]}
lv = ["Thấp", "TB", "Cao"]
col = {0: "#E4EFE9", 1: "#F6E7B8", 2: "#F2C9BD", 3: "#E8A08C", 4: "#C9604A"}
fig, ax = plt.subplots(figsize=(5.6, 4.2))
for i, l in enumerate(lv):
    for j, imp in enumerate(lv):
        ax.add_patch(Rectangle((i, j), 1, 1, fc=col[i + j], ec="white", lw=2))
        rs = risks.get((l, imp), [])
        ax.text(i + .5, j + .5, "  ".join(rs), ha="center", va="center", fontsize=11, fontweight="bold", color=INK)
ax.set_xlim(0, 3); ax.set_ylim(0, 3); ax.set_xticks([.5, 1.5, 2.5]); ax.set_xticklabels(lv); ax.set_yticks([.5, 1.5, 2.5]); ax.set_yticklabels(lv)
ax.set_xlabel("Khả năng xảy ra"); ax.set_ylabel("Mức tác động"); ax.set_title("Ma trận rủi ro (sau khi có biện pháp phòng ngừa)")
for s in ax.spines.values(): s.set_visible(False)
save(fig, "h11_ma_tran_rui_ro.png", "Đánh giá của đội; mã rủi ro R1–R10 tra ở Bảng rủi ro, mục II.7.")

# ---------- H12: Lộ trình Gantt ----------
fig, ax = plt.subplots(figsize=(10, 3.4))
tasks = [("Thành lập công ty, ký VietFiber + 2 HTX", 0, 1, G2), ("2 trạm, 4 máy tách xơ; gia công tại VietFiber", 0, 4, G2),
         ("20 bộ mẫu → 8 chạy thử → hợp đồng khung", 1, 3, G3), ("Đo giá thành xơ thô (H3); kiểm nghiệm xơ (H2, H4)", 1, 3, G3),
         ("MỐC GIẢI NGÂN ĐỢT 2", 2.8, .4, R), ("Chuyển giao + lắp đặt nhà máy 45 t/tháng", 3, 2, G),
         ("Vận hành nhà máy 60% → 80% → 90%", 4, 16, G), ("Mở rộng 8 → 12 máy; trạm phía Bắc", 4, 8, Y), ("Xuất khẩu; thêm xơ tre, gai, lanh", 8, 12, Y)]
for i, (n, s, d, c) in enumerate(tasks):
    ax.barh(i, d, left=s, color=c, height=.6); ax.text(-.2, i, n, ha="right", va="center", fontsize=8.6)
ax.set_yticks([]); ax.invert_yaxis(); ax.set_xlim(0, 20)
ax.set_xticks([0, 4, 8, 12, 16]); ax.set_xticklabels(["2027", "2028", "2029", "2030", "2031"]); ax.spines["left"].set_visible(False)
for k in range(0, 21, 4): ax.axvline(k, color="#E6E1D3", lw=.8, zorder=0)
ax.set_title("Lộ trình theo quý, 2027–2031")
save(fig, "h12_lo_trinh.png", "Kế hoạch triển khai của đội.")
print("ok", sorted(os.listdir(OUT)))
