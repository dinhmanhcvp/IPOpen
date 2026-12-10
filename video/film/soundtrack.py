"""Nhạc + SFX cho bản v2 của phim DứaTex OS (96 s), dựng theo kỹ thuật video tham chiếu LangEase (xem REF_LANGEASE.md).

Nhạc: lấy file nhạc tham chiếu, kéo về 120 BPM (giữ cao độ), cắt theo ô nhịp và xếp lại:
  0–21 s   intro lọc thấp (nghe "bị bịt"), mở dần từ 13 s   ← chương vấn đề + sáng chế
  21–31 s  intro đầy đủ, phách mạnh rơi đúng 31 s (logo DứaTex OS)
  31–89 s  đoạn groove 8 ô nhịp lặp nối chéo                ← chương sản phẩm
  89 s →   outro gốc, trùng cảnh kết
SFX: tổng hợp bằng mã, đặt theo dist/sfx.json (film.js ghi mốc, render.mjs xuất ra).

Chạy:  python video/film/soundtrack.py [file_nhạc] [--bpm 118.22] [--downbeat 10.85] [--intro-bars 5] [--groove-bars 8]
       → video/film/dist/soundtrack.wav
Thay nhạc: đưa file khác + đo lại BPM và giây của phách mạnh đầu đoạn groove (downbeat).
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).parent
DIST = HERE / "dist"
SR = 48000
DUR = 96.0
N = int(SR * DUR)
BPM = 120.0
BAR = 4 * 60 / BPM  # 2,0 s
DROP = 31.0  # phách mạnh đầu groove = logo DứaTex OS (film.js)
OUTRO = 89.0  # cảnh kết (film.js)
rng = np.random.default_rng(2026)


def opt(name, default):
    return type(default)(sys.argv[sys.argv.index(name) + 1]) if name in sys.argv else default


args = [a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith("--") and not sys.argv[i - 1].startswith("--")]
SRC = Path(args[0]) if args else HERE.parent / "ref_langease" / "ref_audio.webm"
SRC_BPM = opt("--bpm", 118.22)
SRC_DOWN = opt("--downbeat", 10.85)
INTRO_BARS = opt("--intro-bars", 5)
GROOVE_BARS = opt("--groove-bars", 8)


def read_wav(p):
    with wave.open(str(p)) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(float) / 32768
        return x.reshape(-1, w.getnchannels())


def lp(x, cutoff):
    X = np.fft.rfft(x, axis=0)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= (1 / np.sqrt(1 + (f / cutoff) ** 4))[:, None]
    return np.fft.irfft(X, len(x), axis=0)


# ---------- Nhạc ----------
def build_music():
    ratio = BPM / SRC_BPM
    tmp = DIST / "music_120.wav"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(SRC), "-af", f"atempo={ratio:.5f}", "-ar", str(SR), "-ac", "2", str(tmp)], check=True)
    src = read_wav(tmp)
    down = SRC_DOWN / ratio  # phách mạnh đầu groove trong file đã kéo
    intro = (down - INTRO_BARS * BAR, down)
    groove = (down, down + GROOVE_BARS * BAR)
    out = np.zeros((N, 2))
    XF = int(0.04 * SR)

    def put(seg, at, end=None, gain=1.0):
        a, b = int(seg[0] * SR), int(seg[1] * SR)
        clip = src[max(a - XF, 0):b + XF].copy()
        i = int(at * SR) - (a - max(a - XF, 0))
        if end is not None:
            clip = clip[: int(end * SR) + XF - i]
        n = min(len(clip), N - i)
        clip = clip[:n]
        r = np.ones(n)
        r[:XF] = np.linspace(0, 1, XF)
        if n > 2 * XF:
            r[-XF:] = np.linspace(1, 0, XF)
        out[i:i + n] += clip * r[:, None] * gain

    # 1–31: intro × 3 (lần đầu có nhịp lấy đà trước phách 1)
    put((max(intro[0] - 0.7, 0), intro[1]), 1.0 - min(0.7, intro[0]))
    put(intro, 1.0 + INTRO_BARS * BAR)
    put(intro, DROP - INTRO_BARS * BAR)
    # 31–89: groove lặp
    t = DROP
    while t < OUTRO - 0.01:
        put(groove, t, end=OUTRO)
        t += GROOVE_BARS * BAR
    # 89 →: outro
    put((groove[1], len(src) / SR), OUTRO)

    # Lọc thấp đầu phim, mở dần 13 → 21 s
    w = np.clip((np.arange(N) / SR - 13) / 8, 0, 1) ** 1.5
    pre = int(22 * SR)
    muff = lp(out[:pre], 700)
    out[:pre] = muff * (1 - w[:pre, None]) * 0.7 + out[:pre] * w[:pre, None]
    return out


# ---------- SFX tổng hợp ----------
def env_exp(n, k):
    return np.exp(-np.arange(n) / SR * k)


def noise(n):
    return rng.normal(size=n)


def lp1(x, c):
    return lp(x[:, None], c)[:, 0]


def bp(x, lo, hi):
    return lp1(x, hi) - lp1(x, lo)


def tick():
    n = int(0.06 * SR)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 3200 * t) * 0.5 + bp(noise(n), 2500, 9000) * 0.6) * env_exp(n, 90)


def pop():
    n = int(0.18 * SR)
    t = np.arange(n) / SR
    f = 380 + 900 * np.exp(-t * 40)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 26) * 0.9


def click():
    n = int(0.08 * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * 2400 * t) * env_exp(n, 160) + 0.5 * noise(n) * env_exp(n, 420)


def count():
    n = int(0.03 * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * 4200 * t) * env_exp(n, 150) * 0.5


def whoosh(dur=0.9, lo=350, hi=2600):
    n = int(dur * SR)
    t = np.arange(n) / SR
    e = np.exp(-((t - dur * 0.6) ** 2) / (2 * (dur * 0.17) ** 2))
    return bp(noise(n), lo, hi) * e


def whip():
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    x = t / 0.5
    s = bp(noise(n), 700, 7000) * np.exp(-((x - 0.3) ** 2) / 0.012) * 1.2
    s += np.sin(2 * np.pi * np.cumsum(1400 - 1100 * x) / SR) * np.exp(-((x - 0.3) ** 2) / 0.008) * 0.25
    return s


def swoosh():
    return whoosh(0.45, 900, 6000) * 0.9


def slide():
    return whoosh(0.6, 250, 1800) * 0.8


def zoom():
    return whoosh(1.2, 120, 900) * 1.1


def riser(dur=4.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = t / dur
    hp = noise(n)
    s = (1 - x) * lp1(hp, 1500) + x * bp(hp, 3000, 12000)
    s *= x ** 2.2
    s += np.sin(2 * np.pi * np.cumsum(200 + 900 * x ** 2) / SR) * 0.25 * x ** 2
    return s * 0.9


def impact():
    n = int(2.4 * SR)
    t = np.arange(n) / SR
    f = 34 + 50 * np.exp(-t * 6)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.8)
    s += lp1(noise(n), 2500) * np.exp(-t * 7) * 0.6
    return s * 1.1


def chime():
    n = int(1.6 * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for k, f in enumerate((1318.5, 1760, 2349.3, 2637)):  # E6 A6 D7 E7
        d = int(k * 0.06 * SR)
        s[d:] += np.sin(2 * np.pi * f * t[: n - d]) * np.exp(-t[: n - d] * 3.2) * (0.5 - 0.08 * k)
    return s * 0.7


def confetti():
    n = int(1.2 * SR)
    s = np.zeros(n)
    for _ in range(40):
        d = int(rng.uniform(0, 0.9) * SR)
        m = int(0.02 * SR)
        s[d:d + m] += bp(noise(m), 3000, 10000) * env_exp(m, 200) * rng.uniform(0.2, 0.6)
    return s


def shimmer():
    n = int(1.0 * SR)
    t = np.arange(n) / SR
    s = bp(noise(n), 4000, 14000) * np.sin(np.pi * t / 1.0) ** 2 * 0.5
    for f in (2093, 2637, 3136, 4186):
        s += np.sin(2 * np.pi * f * t * (1 + 0.3 * t)) * (t / 1.0) ** 2 * 0.08
    return s


BANK = {"tick": (tick, 0.10), "pop": (pop, 0.22), "click": (click, 0.35), "count": (count, 0.12), "whoosh": (whoosh, 0.30),
        "whip": (whip, 0.38), "swoosh": (swoosh, 0.26), "slide": (slide, 0.22), "zoom": (zoom, 0.22), "riser": (riser, 0.30),
        "impact": (impact, 0.75), "chime": (chime, 0.20), "confetti": (confetti, 0.30), "shimmer": (shimmer, 0.35)}


def build_sfx(events):
    out = np.zeros((N, 2))
    cache = {}
    for k, e in enumerate(events):
        fn, g = BANK[e["type"]]
        if e["type"] not in cache or e["type"] in ("whoosh", "swoosh", "confetti", "riser"):  # tiếng ồn: mỗi lần một mẫu khác
            cache[e["type"]] = fn()
        s = cache[e["type"]] * g * e["gain"]
        lead = len(s) / SR if e["type"] == "riser" else 0.0  # riser: film.js ghi giây kết thúc (cú nhấn)
        i = int((e["t"] - lead) * SR)
        if i < 0 or i >= N:
            continue
        n = min(len(s), N - i)
        pan = 0.0 if e["type"] in ("impact", "riser", "chime", "shimmer") else (0.35 if k % 2 else -0.35)
        out[i:i + n, 0] += s[:n] * np.cos((pan + 1) * np.pi / 4)
        out[i:i + n, 1] += s[:n] * np.sin((pan + 1) * np.pi / 4)
    return out


if __name__ == "__main__":
    DIST.mkdir(exist_ok=True)
    events = json.loads((DIST / "sfx.json").read_text(encoding="utf-8"))
    music = build_music()
    fx = build_sfx(events)
    mix = music * 0.85 + fx
    fade = np.ones(N)
    fo = int(1.2 * SR)
    fade[-fo:] = np.linspace(1, 0, fo)
    mix *= fade[:, None]
    mix /= max(np.abs(mix).max() / 0.89, 1e-9)
    out = DIST / "soundtrack.wav"
    with wave.open(str(out), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype("<i2").tobytes())
    print("->", out, f"({len(events)} SFX)")
