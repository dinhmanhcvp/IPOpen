"""Ghép lời MC (ElevenLabs, giọng "Đức – Clear, Calm Master of Ceremonies") vào phim v2.

Cắt từng câu trong bản đọc theo mốc từ của Whisper (asr.py → <file>.words.json), cắt ở chỗ lặng nhất giữa hai câu,
đặt câu vào giây `t` trong lines.json, hạ nhạc + SFX dưới giọng, chuẩn hóa -14 LUFS rồi ghép với hình v2 (không render lại hình).

python video/film/vo/mix.py raw/take1.mp3 [--from raw/fix1.mp3:2,14 ...]
  --from: lấy các câu (số thứ tự từ 1) từ một bản đọc lại thay cho bản chính.
→ video/film/dist/vo.wav, video/film/dist/mix_v3.wav, "video/DuaTex OS - Phim san pham v3.mp4"
"""
import json, re, subprocess, sys, wave
from pathlib import Path

import imageio_ffmpeg
import numpy as np

HERE = Path(__file__).parent
FILM = HERE.parent
FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 48000
BED = FILM / "dist" / "soundtrack.wav"  # nhạc + SFX của bản v2 (soundtrack.py)
VIDEO = FILM.parent / "DuaTex OS - Phim san pham v2.mp4"
OUT = FILM.parent / "DuaTex OS - Phim san pham v3.mp4"
DUCK_DB = -9.0  # nhạc dưới giọng còn ~35%
GAP = 0.15  # khoảng lặng tối thiểu giữa hai câu sau khi đặt (giây)


def decode(path):
    pcm = subprocess.run([FF, "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.int16).astype(np.float32) / 32768


def norm(w):
    return re.sub(r"[^\w]", "", w.lower())


def find_lines(src, idx, lines):
    """Trả về {số câu: mẫu âm thanh} cho các câu idx (thứ tự tăng) tìm trong bản đọc src."""
    audio = decode(src)
    words = json.load(open(Path(src).with_suffix(".words.json"), encoding="utf-8"))
    toks = [norm(w["w"]) for w in words]
    starts, p = [], 0
    for i in idx:
        key = re.compile(lines[i]["key"])
        while p < len(toks) and not key.match(f"{toks[p]} {toks[p + 1] if p + 1 < len(toks) else ''}"):
            p += 1
        assert p < len(toks), f"không tìm thấy câu {i + 1} ({lines[i]['key']}) trong {src}"
        starts.append(p)
        p += 1
    # Envelope 10 ms để cắt ở chỗ lặng nhất giữa từ cuối câu trước và từ đầu câu sau (mốc Whisper lệch ~0,1 s).
    hop = SR // 100
    env = np.sqrt(np.convolve(audio ** 2, np.ones(hop) / hop, "same"))[::hop]

    def quiet(a, b):
        a, b = int(max(a, 0) * 100), int(min(b, len(audio) / SR) * 100)
        return (a + int(np.argmin(env[a:b]))) / 100 if b > a else a / 100

    out = {}
    for k, (i, s) in enumerate(zip(idx, starts)):
        e = starts[k + 1] if k + 1 < len(starts) else len(words)
        # Bản sửa chỉ chứa đúng các câu cần lấy, nên câu cuối kéo tới hết file.
        a = quiet(words[s - 1]["b"] - 0.1, words[s]["a"] + 0.1) if s > 0 else 0.0
        b = quiet(words[e - 1]["b"] - 0.1, words[e]["a"] + 0.1) if e < len(words) else len(audio) / SR
        clip = audio[int(a * SR):int(b * SR)]
        on = np.flatnonzero(np.abs(clip) > 10 ** (-45 / 20))  # bỏ lặng hai đầu, chừa 40 ms
        clip = clip[max(on[0] - int(0.04 * SR), 0):on[-1] + int(0.04 * SR)]
        f = int(0.012 * SR)
        clip[:f] *= np.linspace(0, 1, f)
        clip[-f:] *= np.linspace(1, 0, f)
        out[i] = clip
    return out


def lufs(path):
    log = subprocess.run([FF, "-hide_banner", "-i", str(path), "-af", "ebur128", "-f", "null", "-"],
                         capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])


def write(path, x):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())


def main():
    lines = json.load(open(HERE / "lines.json", encoding="utf-8"))
    argv = sys.argv[1:]
    take = HERE / argv[0]
    override = {}
    for spec in [argv[i + 1] for i, a in enumerate(argv) if a == "--from"]:
        src, nums = spec.rsplit(":", 1)
        override[HERE / src] = [int(n) - 1 for n in nums.split(",")]
    # Tìm đủ mọi câu trong bản chính để ranh giới đúng; câu có bản sửa thì ghi đè sau.
    clips = find_lines(take, list(range(len(lines))), lines)
    for src, idx in override.items():
        clips.update(find_lines(src, sorted(idx), lines))

    with wave.open(str(BED)) as w:
        assert w.getframerate() == SR and w.getnchannels() == 2
        bed = np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, 2).astype(np.float32) / 32768
    n = len(bed)
    vo = np.zeros(n, np.float32)
    gain_db = np.zeros(n, np.float32)
    print(" #    t    hết  dài  câu")
    for i, ln in enumerate(lines):
        c, t = clips[i], ln["t"]
        end = t + len(c) / SR
        nxt = lines[i + 1]["t"] if i + 1 < len(lines) else n / SR - 1.0
        print(f"{i + 1:2d} {t:5.1f} {end:5.1f} {len(c) / SR:4.1f}  {ln['text'][:60]}")
        assert end + GAP <= nxt, f"câu {i + 1} dài {len(c) / SR:.2f} s, chồng lên câu sau ({end:.2f} > {nxt - GAP:.2f})"
        a = int(t * SR)
        vo[a:a + len(c)] += c
        # Hạ nhạc: bắt đầu 0,15 s trước lời (để cú nhấn ngay trước câu còn nguyên), trả lại trong 0,4 s sau lời.
        d0, d1 = int((t - 0.15) * SR), int(end * SR)
        r_in, r_out = int(0.15 * SR), int(0.4 * SR)
        gain_db[d0:d1] = DUCK_DB
        gain_db[d0:d0 + r_in] = np.minimum(gain_db[d0:d0 + r_in], np.linspace(0, DUCK_DB, r_in))
        gain_db[d1:d1 + r_out] = np.minimum(gain_db[d1:d1 + r_out], np.linspace(DUCK_DB, 0, r_out))

    dist = FILM / "dist"
    write(dist / "vo.wav", np.repeat(vo[:, None], 2, 1))
    write(dist / "bed.wav", bed)
    # Giọng to hơn nhạc gốc 1 dB; cộng với mức hạ 9 dB thì lời nổi trên nhạc ~10 dB.
    vo_gain = 10 ** ((lufs(dist / "bed.wav") + 1.0 - lufs(dist / "vo.wav")) / 20)
    mix = bed * 10 ** (gain_db[:, None] / 20) + vo[:, None] * vo_gain
    write(dist / "mix_v3.wav", mix * 0.5)  # chừa đầu cho loudnorm

    # loudnorm hai lượt (lượt 2 tuyến tính) → -14 LUFS, đỉnh thật ≤ -1,5 dBTP.
    m = subprocess.run([FF, "-hide_banner", "-i", str(dist / "mix_v3.wav"), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
                        "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    j = json.loads(m[m.rindex("{"):m.rindex("}") + 1])
    ln = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:"
          f"measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
    subprocess.run([FF, "-v", "error", "-y", "-i", str(VIDEO), "-i", str(dist / "mix_v3.wav"), "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-af", f"{ln},aresample={SR}", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
                    "-shortest", str(OUT)], check=True)
    print("→", OUT, f"({lufs(OUT):.1f} LUFS)")


if __name__ == "__main__":
    main()
