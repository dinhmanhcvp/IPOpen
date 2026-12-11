"""Họa tiết chìm cho slide (SVG, sinh bằng code, không ngẫu nhiên).

Chạy: python3 deck/textures.py  → deck/assets/tex/*.svg
- lattice-*: mắt dứa (lưới thoi, mỗi ô có vảy nhỏ) – họa tiết thương hiệu, lặp lại.
- fiber-*:   bó xơ chải song song, uốn nhẹ – gợi cúi ghép; một khung 1920×1080.
- crown-*:   ngọn lá dứa nét mảnh – dấu chìm cho slide tối mở/kết.
- dots-d:    lưới chấm kiểu bản vẽ – slide nền tảng số.
Hậu tố -l dùng trên nền sáng, -d trên nền tối.
"""
import math
from pathlib import Path

OUT = Path(__file__).parent / "assets" / "tex"
OUT.mkdir(parents=True, exist_ok=True)
FOREST, GOLDL, ON = "#10322A", "#E3AE45", "#F3F1EA"


def write(name, w, h, body):
    (OUT / name).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>\n')


def lattice(color, op):
    w, h = 44, 52
    eye = lambda cx, cy: f'M{cx - 5:.1f} {cy + 5:.1f}L{cx:.1f} {cy - 1:.1f}L{cx + 5:.1f} {cy + 5:.1f}'
    eyes = " ".join(eye(x, y) for x, y in [(22, 26), (0, 0), (44, 0), (0, 52), (44, 52)])
    return w, h, (f'<g fill="none" stroke="{color}" stroke-opacity="{op}" stroke-width="1" stroke-linecap="round">'
                  f'<path d="M0 0L{w} {h}M{w} 0L0 {h}"/><path d="{eyes}" stroke-width="1.3"/></g>')


def fiber(color, op_lo, op_hi, n=64):
    W, H = 1920, 1080
    paths = []
    for i in range(n):
        f = i / (n - 1)
        pts = []
        for x in range(-40, W + 81, 40):
            u = x / W
            # bó xơ: hẹp ở trái, xòe dần sang phải, hai sóng chậm chồng nhau
            y = (H * (0.92 - 0.55 * u)
                 + (f - 0.5) * (120 + 520 * u)
                 + 26 * math.sin(2 * math.pi * (u * 1.3 + f * 0.35))
                 + 12 * math.sin(2 * math.pi * (u * 3.1 + f * 0.9)))
            pts.append((x, y))
        d = f"M{pts[0][0]} {pts[0][1]:.1f}" + "".join(f"L{x} {y:.1f}" for x, y in pts[1:])
        op = op_lo + (op_hi - op_lo) * (0.5 + 0.5 * math.sin(i * 1.7))
        paths.append(f'<path d="{d}" stroke-opacity="{op:.3f}"/>')
    return W, H, f'<g fill="none" stroke="{color}" stroke-width="1.1" stroke-linejoin="round">{"".join(paths)}</g>'


def crown(color, op):
    W, H = 1400, 960
    bx, by = W / 2, H - 30
    leaves = []
    k = 15
    for i in range(k):
        a = math.radians(-78 + 156 * i / (k - 1))            # góc so với phương thẳng đứng
        L = 520 + 300 * math.cos(a) ** 2 - 40 * (i % 2)       # lá giữa dài hơn
        bend = 0.22 * math.sin(a)                              # lá ngoài cong xuống
        tip = (bx + L * math.sin(a + bend), by - L * math.cos(a + bend) * 0.98)
        nx, ny = math.cos(a), math.sin(a)                      # pháp tuyến để tạo bề rộng lá
        wdt = 44
        m = (bx + 0.5 * L * math.sin(a + bend * 0.4), by - 0.5 * L * math.cos(a + bend * 0.4))
        leaves.append(
            f'<path d="M{bx:.1f} {by:.1f}Q{m[0] + nx * wdt:.1f} {m[1] + ny * wdt:.1f} {tip[0]:.1f} {tip[1]:.1f}'
            f'Q{m[0] - nx * wdt:.1f} {m[1] - ny * wdt:.1f} {bx:.1f} {by:.1f}Z"/>'
            f'<path d="M{bx:.1f} {by:.1f}Q{m[0]:.1f} {m[1]:.1f} {tip[0]:.1f} {tip[1]:.1f}" stroke-opacity="{op * 0.55:.3f}"/>')
    return W, H, (f'<g fill="none" stroke="{color}" stroke-opacity="{op}" stroke-width="1.4" stroke-linejoin="round">'
                  f'{"".join(leaves)}</g>')


def dots(color, op):
    return 32, 32, f'<circle cx="16" cy="16" r="1.4" fill="{color}" fill-opacity="{op}"/>'


for name, (w, h, body) in {
    "fiber-l.svg": fiber(FOREST, 0.10, 0.22),
    "fiber-d.svg": fiber(GOLDL, 0.10, 0.24),
    "crown-d.svg": crown(GOLDL, 0.30),
    "crown-l.svg": crown(FOREST, 0.12),
}.items():
    write(name, w, h, body)


# Bản "đã làm mờ dần" vẽ sẵn cho cả khung 1920×1080: độ đậm từng ô giảm theo khoảng cách tới góc,
# thay cho mask-image của CSS (Chrome in mask thành ảnh raster, làm PDF nặng gấp 3).
def fade(dx, dy, rx, ry):
    d = math.hypot(dx / rx, dy / ry)
    return max(0.0, 1.0 - d) ** 1.3


def lattice_corner(color, op, corner, rx=1000, ry=840):
    W, H, w, h = 1920, 1080, 44, 52
    ox, oy = {"tr": (W, 0), "tl": (0, 0), "bl": (0, H)}[corner]
    out = []
    for j in range(-1, H // h + 2):
        for i in range(-1, W // w + 2):
            x0, y0 = i * w, j * h
            cx, cy = x0 + w / 2, y0 + h / 2
            a = op * fade(cx - ox, cy - oy, rx, ry)
            if a < 0.004:
                continue
            out.append(f'<path d="M{x0} {y0}L{x0 + w} {y0 + h}M{x0 + w} {y0}L{x0} {y0 + h}" stroke-opacity="{a:.3f}"/>'
                       f'<path d="M{cx - 5} {cy + 5}L{cx} {cy - 1}L{cx + 5} {cy + 5}" stroke-opacity="{a:.3f}" stroke-width="1.3"/>')
    return W, H, f'<g fill="none" stroke="{color}" stroke-width="1" stroke-linecap="round">{"".join(out)}</g>'


def dots_fade(color, op):
    W, H, g = 1920, 1080, 32
    ux, uy = math.cos(math.radians(25)), math.sin(math.radians(25))   # hướng 115° của CSS cũ
    lo, hi = 0.30, 0.75
    out = []
    for j in range(H // g + 1):
        for i in range(W // g + 1):
            x, y = i * g + 16, j * g + 16
            t = ((x - W / 2) * ux + (y - H / 2) * uy) / (abs(W / 2 * ux) + abs(H / 2 * uy)) * 0.5 + 0.5
            k = min(1.0, max(0.0, (t - lo) / (hi - lo)))
            if k <= 0:
                continue
            out.append(f'<circle cx="{x}" cy="{y}" r="1.4" fill-opacity="{op * k:.3f}"/>')
    return W, H, f'<g fill="{color}">{"".join(out)}</g>'


for name, (w, h, body) in {
    "lattice-l-tr.svg": lattice_corner(FOREST, 0.17, "tr"),
    "lattice-l-bl.svg": lattice_corner(FOREST, 0.17, "bl"),
    "lattice-d-tr.svg": lattice_corner(GOLDL, 0.20, "tr"),
    "lattice-d-tl.svg": lattice_corner(GOLDL, 0.20, "tl", rx=960, ry=670),
    "dots-d-fade.svg": dots_fade(ON, 0.14),
}.items():
    write(name, w, h, body)
print("→", OUT, sorted(p.name for p in OUT.iterdir()))
