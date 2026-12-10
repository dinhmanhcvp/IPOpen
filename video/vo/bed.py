"""Nhạc nền nhẹ cho lời đọc video giới thiệu: pad ấm + bass trầm + một tiếng chuông mỏng ở mỗi lần đổi cảnh.
Tổng hợp hoàn toàn bằng mã (không mẫu âm thanh ngoài, không vướng bản quyền).
Chạy: python3 video/vo/bed.py <out.wav> <tổng giây> <mốc đổi cảnh, phân tách bằng dấu phẩy>
"""
import sys
import wave

import numpy as np

SR = 48000
out, DUR = sys.argv[1], float(sys.argv[2])
CUTS = [float(x) for x in sys.argv[3].split(",")]
N = int(SR * DUR)
rng = np.random.default_rng(2026)
L = np.zeros(N)
R = np.zeros(N)


def note(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def add(sig, start, pan=0.0, gain=1.0):
    i = int(start * SR)
    if i >= N:
        return
    sig = sig[: N - i] * gain
    L[i : i + len(sig)] += sig * np.cos((pan + 1) * np.pi / 4)
    R[i : i + len(sig)] += sig * np.sin((pan + 1) * np.pi / 4)


def lowpass(x, cutoff):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x))


def fade_env(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    e[:na] = np.sin(np.linspace(0, np.pi / 2, na)) ** 2
    e[-nr:] *= np.cos(np.linspace(0, np.pi / 2, nr)) ** 2
    return e


# Re trưởng / Si thứ, vòng 4 hợp âm, mỗi cảnh một hợp âm (MIDI)
CHORDS = [
    [50, 57, 62, 64, 66],  # Dadd9
    [47, 54, 59, 62, 66],  # Bm7
    [43, 50, 55, 59, 62],  # Gmaj7 (không quãng 7 chói)
    [45, 52, 57, 61, 64],  # A
]

starts = CUTS + [DUR]
for k in range(len(CUTS)):
    t0, t1 = starts[k], starts[k + 1]
    xf = 1.2  # chồng hợp âm 1,2 s để đổi cảnh liền mạch
    dur = (t1 - t0) + xf
    n = int(dur * SR)
    t = np.arange(n) / SR
    ch = CHORDS[k % len(CHORDS)]
    s = np.zeros(n)
    for m in ch[1:]:
        for det in (-0.05, 0.05):
            f = note(m) * 2 ** (det / 12)
            ph = rng.uniform(0, 2 * np.pi)
            s += np.sin(2 * np.pi * f * t + ph) + 0.25 * np.sin(4 * np.pi * f * t + ph) + 0.08 * np.sin(6 * np.pi * f * t + ph)
    s = lowpass(s, 900) * fade_env(n, 1.4 if k else 2.5, xf)
    s *= 1 + 0.08 * np.sin(2 * np.pi * 0.11 * t + k)
    add(s / 12, max(0, t0 - (xf if k else 0) / 2), -0.3, 0.55)
    add(s / 12, max(0, t0 - (xf if k else 0) / 2) + 0.011, 0.3, 0.55)
    bass = np.sin(2 * np.pi * note(ch[0] - 12) * t) * fade_env(n, 1.0, xf)
    add(bass, max(0, t0 - (xf if k else 0) / 2), 0, 0.10)
    # chuông mỏng báo đổi cảnh (bỏ cảnh đầu)
    if k:
        nb = int(3.0 * SR)
        tb = np.arange(nb) / SR
        f = note(ch[2] + 12)
        bell = (np.sin(2 * np.pi * f * tb) + 0.3 * np.sin(2 * np.pi * f * 2.76 * tb) * np.exp(-tb * 6)) * np.exp(-tb * 2.2)
        bell *= np.minimum(1, tb / 0.004)
        add(bell, t0, 0.2 if k % 2 else -0.2, 0.05)

# mở đầu và kết thúc mềm
e = fade_env(N, 1.5, 3.0)
L *= e
R *= e
peak = max(np.abs(L).max(), np.abs(R).max())
L, R = L / peak * 0.5, R / peak * 0.5
pcm = (np.stack([L, R], 1) * 32767).astype("<i2")
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("→", out, f"{DUR:.1f}s", len(CUTS), "cảnh")
