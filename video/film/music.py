"""Nhạc nền tổng hợp cho phim DứaTex OS (96 s, 96 BPM) – không dùng mẫu âm thanh ngoài, không vướng bản quyền.
Chạy: python3 video/film/music.py → video/film/dist/music.wav
Mốc thời gian khớp film.js: 7 / 13 / 23 / 30,9 (logo) / 33 / 41 / 49 / 57 / 65 / 72,5 / 80 / 88,5 / 96.
"""
import wave
from pathlib import Path

import numpy as np

SR = 48000
DUR = 96.0
N = int(SR * DUR)
rng = np.random.default_rng(2026)
t_all = np.arange(N) / SR
L = np.zeros(N)
R = np.zeros(N)

BPM = 96
BEAT = 60 / BPM
GROOVE = 30.9  # cú nhấn logo (film.js: #s4b), lưới nhịp bắt đầu từ đây


def note(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    if i >= N:
        return
    sig = sig[: N - i] * gain
    L[i : i + len(sig)] += sig * np.cos((pan + 1) * np.pi / 4)
    R[i : i + len(sig)] += sig * np.sin((pan + 1) * np.pi / 4)


def env(n, a, r, sustain=True):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na) if na else 1
    if nr:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def lp_fast(x, cutoff):
    # bản nhanh cho cutoff cố định: lọc trong miền tần số
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x))


def pad(chord, start, dur, gain=0.08):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for m in chord:
        for det in (-0.07, 0.0, 0.07):
            f = note(m) * 2 ** (det / 12)
            ph = rng.uniform(0, 2 * np.pi)
            # sóng răng cưa mềm (5 hài)
            s += sum(np.sin(2 * np.pi * f * h * t + ph * h) / h for h in range(1, 6))
    s = lp_fast(s, 1400) * env(n, min(1.2, dur / 3), min(1.6, dur / 2))
    s *= 1 + 0.15 * np.sin(2 * np.pi * 0.2 * t)
    add(s / len(chord) / 3, start, -0.25, gain)
    add(s / len(chord) / 3, start + 0.012, 0.25, gain)


def kick(start, gain=0.9):
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    f = 48 + 110 * np.exp(-t * 28)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7.5)
    s += 0.25 * rng.normal(size=n) * np.exp(-t * 90)
    add(s, start, 0, gain)


def hat(start, gain=0.10, open_=False):
    n = int((0.25 if open_ else 0.06) * SR)
    t = np.arange(n) / SR
    s = rng.normal(size=n)
    s = s - lp_fast(s, 7000)
    s *= np.exp(-t * (14 if open_ else 70))
    add(s, start, 0.3, gain)


def clap(start, gain=0.22):
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    s = rng.normal(size=n)
    s = lp_fast(s - lp_fast(s, 900), 5000)
    e = np.exp(-t * 18)
    for d in (0.0, 0.011, 0.022):
        e += np.exp(-np.maximum(t - d, 0) * 120) * (t >= d) * 0.6
    add(s * e, start, -0.1, gain)


def pluck(m, start, gain=0.10, pan=0.0):
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    f = note(m)
    s = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)) * np.exp(-t * 6)
    s *= env(n, 0.004, 0.05)
    add(s, start, pan, gain)
    add(s * 0.35, start + BEAT * 0.75, -pan, gain)  # tiếng vọng chấm nhịp


def sub_boom(start, gain=0.9):
    n = int(2.6 * SR)
    t = np.arange(n) / SR
    f = 34 + 40 * np.exp(-t * 6)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6)
    noise = lp_fast(rng.normal(size=n), 2500) * np.exp(-t * 5) * 0.5
    add(s + noise, start, 0, gain)


def riser(start, dur, gain=0.25):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = t / dur
    s = rng.normal(size=n)
    hp = s - lp_fast(s, 300)
    # trộn dần dải cao: âm "vút" lên
    bright = hp - lp_fast(hp, 3000)
    s = (1 - x) * lp_fast(hp, 1500) + x * bright
    s *= x ** 2.2
    tone = np.sin(2 * np.pi * np.cumsum(200 + 900 * x ** 2) / SR) * 0.25 * x ** 2
    add(s + tone, start, 0, gain)


def whoosh(center, gain=0.16, dur=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = rng.normal(size=n)
    band = lp_fast(s, 2200) - lp_fast(s, 400)
    e = np.exp(-((t - dur * 0.55) ** 2) / (2 * (dur * 0.16) ** 2))
    add(band * e, center - dur * 0.55, -0.5, gain * 0.8)
    add(band[::-1] * e, center - dur * 0.55, 0.5, gain * 0.6)


def ui_click(start, gain=0.25):
    n = int(0.05 * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 160) + 0.4 * rng.normal(size=n) * np.exp(-t * 400)
    add(s, start, 0.15, gain)
    n2 = int(0.4 * SR)
    t2 = np.arange(n2) / SR
    add(np.sin(2 * np.pi * note(88) * t2) * np.exp(-t2 * 9) * 0.5, start + 0.08, 0.2, gain * 0.6)


# ---------- Cấu trúc ----------
# 0–13: nền trầm u ám (vấn đề)
n = int(13.4 * SR)
tt = np.arange(n) / SR
drone = sum(np.sin(2 * np.pi * note(m) * tt + k) for k, m in enumerate((33, 40, 45)))
drone = lp_fast(drone, 500) * env(n, 2.5, 1.5) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.11 * tt))
air = lp_fast(rng.normal(size=n), 900) * env(n, 3.0, 2.0) * 0.6
add((drone * 0.13 + air * 0.10), 0, 0, 1.0)
pad([57, 60, 64], 7.0, 6.4, 0.12)

# 13–30,9: hợp âm mở ra (sáng chế, chuyển sang DứaTex OS)
PROG = [[57, 60, 64], [53, 57, 60], [48, 55, 60, 64], [55, 59, 62]]  # Am F C G
for k, ch in enumerate(PROG):
    pad(ch, 13.0 + k * 2.5, 2.9, 0.2)
for k, ch in enumerate(PROG[:3]):
    pad(ch, 23.0 + k * 2.6, 2.8, 0.2)
for b in range(int((28.0 - 15.0) / (BEAT / 2))):
    tb = 15.0 + b * BEAT / 2
    if tb < 22.4:
        pluck([69, 72, 76, 79][b % 4], tb, 0.1, 0.3 if b % 2 else -0.3)
riser(GROOVE - 5.8, 5.8, 0.22)
sub_boom(GROOVE, 1.0)
whoosh(GROOVE, 0.2, 1.4)

# 30,9–80: nhịp chính
bars = int((80.0 - GROOVE) / (4 * BEAT))
arp = {0: [69, 72, 76, 72], 1: [65, 69, 72, 69], 2: [67, 72, 76, 72], 3: [67, 71, 74, 71]}
for bar in range(bars):
    t0 = GROOVE + bar * 4 * BEAT
    ch = bar // 2 % 4
    pad(PROG[ch], t0, 4 * BEAT + 0.3, 0.075)
    bass = PROG[ch][0] - 12
    for b in range(4):
        tb = t0 + b * BEAT
        if bar >= 1 or b >= 2:
            kick(tb, 0.75 if b in (0, 2) else 0.45)
        if bar >= 2 and b in (1, 3):
            clap(tb, 0.16)
        for h in range(2):
            hat(tb + h * BEAT / 2, 0.06 if h == 0 else 0.09)
        # bass mềm theo nốt chủ
        nn = int(BEAT * 0.9 * SR)
        tn = np.arange(nn) / SR
        bs = np.sin(2 * np.pi * note(bass) * tn) + 0.3 * np.sin(4 * np.pi * note(bass) * tn)
        add(bs * np.exp(-tn * 3.0) * env(nn, 0.01, 0.06), tb + BEAT / 2, 0, 0.13)
        for e8 in range(2):
            if bar >= 1:
                pluck(arp[ch][(b * 2 + e8) % 4] + (12 if bar % 4 == 3 and e8 else 0), tb + e8 * BEAT / 2, 0.045, 0.35 if e8 else -0.35)

# 80–88,5: phần cao trào (con số) – dồn trống rồi nhấn ở kết
t0 = 80.0
for b in range(int(8.4 / BEAT)):
    tb = t0 + b * BEAT
    kick(tb, 0.7)
    hat(tb + BEAT / 2, 0.1, open_=True)
    if b % 2:
        clap(tb, 0.18)
pad([57, 60, 64, 67], 80.0, 4.3, 0.10)
pad([53, 57, 60, 64], 84.2, 4.3, 0.10)
for k in range(16):
    clap(86.5 + k * (2.0 / 16), 0.05 + 0.01 * k)
riser(85.8, 2.7, 0.18)
sub_boom(88.5, 0.9)

# 88,5–96: kết, lắng xuống
pad([48, 55, 60, 64, 67], 88.5, 7.5, 0.26)
for k, m in enumerate([72, 76, 79, 84]):
    pluck(m, 89.0 + k * BEAT, 0.1, -0.3 + 0.2 * k)

# Chuyển cảnh + tiếng bấm
for c in (7.0, 13.0, 33.0, 41.0, 49.0, 57.0, 65.0, 72.5, 80.0):
    whoosh(c, 0.13)
for c in (59.1, 68.6):
    ui_click(c, 0.28)

# ---------- Hậu kỳ: vọng nhẹ, nén mềm, chuẩn hóa ----------
ir_n = int(1.8 * SR)
ir_t = np.arange(ir_n) / SR
irL = rng.normal(size=ir_n) * np.exp(-ir_t * 3.2)
irR = rng.normal(size=ir_n) * np.exp(-ir_t * 3.2)
irL, irR = lp_fast(irL, 5000) * 0.012, lp_fast(irR, 5000) * 0.012


def conv(x, h):
    m = len(x) + len(h) - 1
    nfft = 1 << (m - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(h, nfft), nfft)[: len(x)]


Lw = L + conv(L, irL)
Rw = R + conv(R, irR)
mix = np.stack([Lw, Rw], 1)
mix = np.tanh(mix * 1.6) / np.tanh(1.6)
fade = np.ones(N)
fi, fo = int(0.8 * SR), int(2.5 * SR)
fade[:fi] = np.linspace(0, 1, fi)
fade[-fo:] = np.linspace(1, 0, fo)
mix *= fade[:, None]
mix /= np.abs(mix).max() / 0.89

out = Path(__file__).parent / "dist" / "music.wav"
out.parent.mkdir(exist_ok=True)
with wave.open(str(out), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
print("→", out)
