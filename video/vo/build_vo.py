"""Ghép lời đọc ElevenLabs vào video giới thiệu.

Chạy: python3 video/vo/build_vo.py [video/vo/raw.mp3]
1. Nhận dạng ngược file lời đọc bằng ElevenLabs Speech-to-Text (khóa API do proxy của môi trường chèn vào),
   in bảng so từng đoạn với kịch bản `loi-doc.txt` để soát lỗi đọc.
2. Cắt lời theo 13 đoạn ↔ 13 cảnh, đặt mỗi đoạn vào đầu cảnh. Cảnh nào lời dài hơn thì giữ khung hình cuối của cảnh
   lâu thêm (trước lúc mờ dần), không đẩy nhanh giọng.
3. Nhạc nền `bed.py` đổi hợp âm theo cảnh, tự nhỏ đi khi có lời; chuẩn âm lượng −16 LUFS.
→ video/DuaTex Hub - Video gioi thieu (long tieng).mp4
"""
import difflib
import json
import math
import os
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
VO = ROOT / "video/vo"
SRC = ROOT / "video/DuaTex Hub - Video gioi thieu.mp4"
OUT = Path(os.environ.get("VO_OUT", ROOT / "video/DuaTex Hub - Video gioi thieu (long tieng).mp4"))
TMP = Path(os.environ.get("VO_TMP", "/tmp/duatex-vo"))
TMP.mkdir(parents=True, exist_ok=True)
RAW = Path(sys.argv[1]) if len(sys.argv) > 1 else VO / "raw.mp3"

# Cảnh của video (make_video.mjs tại ff65bb6): tên, giây, loại
SCENES = [("cover", 5), ("van-de", 8), ("sang-che", 14), ("phat-hien", 10), ("giai-phap", 10), ("journey", 15),
          ("tram", 8), ("lot", 8), ("dieu-hanh", 8), ("tai-chinh", 11), ("do-nhay", 9), ("goi-von", 10), ("doi-ngu", 6)]
FADE = 0.4   # mờ vào/ra đã có sẵn trong từng cảnh
LEAD = 0.55  # lời bắt đầu sau khi cảnh hiện rõ
TAIL = 0.55  # lời dứt trước khi cảnh mờ đi


def run(args, **kw):
    return subprocess.run(args, check=True, **kw)


def ff(*args):
    run(["ffmpeg", "-loglevel", "error", "-y", *args])


def norm(s):
    s = unicodedata.normalize("NFC", s.lower()).replace("-", " ")
    return re.findall(r"[\wÀ-ỹ.,%]+", s)


def tok(s):
    return [re.sub(r"[.,]+$", "", w) for w in norm(s) if re.sub(r"[.,]+$", "", w)]


# 1. Nhận dạng ngược ---------------------------------------------------------------------------------
paras = [p.strip() for p in (VO / "loi-doc.txt").read_text().strip().split("\n\n")]
assert len(paras) == len(SCENES), (len(paras), len(SCENES))
stt_file = RAW.with_suffix(".stt.json")
if not stt_file.exists():
    r = subprocess.run(["curl", "-sS", "-X", "POST", "https://api.elevenlabs.io/v1/speech-to-text",
                        "-F", "model_id=scribe_v1", "-F", "language_code=vie", "-F", "timestamps_granularity=word",
                        "-F", f"file=@{RAW}"], capture_output=True, text=True, check=True)
    d = json.loads(r.stdout)
    if "words" not in d:
        sys.exit("STT lỗi: " + r.stdout[:400])
    stt_file.write_text(json.dumps(d, ensure_ascii=False, indent=1))
d = json.loads(stt_file.read_text())
words = [w for w in d["words"] if w["type"] == "word"]
wt = [tok(w["text"]) for w in words]
# mỗi từ nhận dạng có thể là 1 token ("63.000") – giữ chỉ số từ gốc cho từng token
stt_tokens, stt_owner = [], []
for i, ts in enumerate(wt):
    for t in ts:
        stt_tokens.append(t)
        stt_owner.append(i)

scr_tokens, scr_para = [], []
for k, p in enumerate(paras):
    for t in tok(p):
        scr_tokens.append(t)
        scr_para.append(k)

sm = difflib.SequenceMatcher(None, scr_tokens, stt_tokens, autojunk=False)
m = {}
for a, b, n in sm.get_matching_blocks():
    for x in range(n):
        m[a + x] = b + x

# đầu mỗi đoạn: từ nhận dạng khớp đầu tiên của đoạn, lùi theo số token chưa khớp phía trước
first = []
for k in range(len(paras)):
    idx = [i for i, p in enumerate(scr_para) if p == k]
    hit = next(i for i in idx if i in m)
    j = stt_owner[max(0, m[hit] - (hit - idx[0]))]
    # chỉnh về khoảng lặng dài nhất quanh đó (ranh giới đoạn là chỗ nghỉ dài nhất)
    if k:
        cand = range(max(1, j - 3), min(len(words), j + 4))
        j = max(cand, key=lambda i: words[i]["start"] - words[i - 1]["end"])
    first.append(j)
first[0] = 0
last = [first[k + 1] - 1 for k in range(len(paras) - 1)] + [len(words) - 1]

print("\n=== Soát lời đọc (kịch bản ↔ nhận dạng) ===")
issues = 0
for k, p in enumerate(paras):
    heard = " ".join(w["text"] for w in words[first[k] : last[k] + 1])
    a, b = tok(p), tok(heard)
    diffs = [(" ".join(a[i1:i2]), " ".join(b[j1:j2])) for op, i1, i2, j1, j2 in
             difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes() if op != "equal"]
    print(f"\n[{k + 1:02d} {SCENES[k][0]}] {words[first[k]]['start']:.2f}–{words[last[k]]['end']:.2f}s")
    print("  nghe:", heard)
    for x, y in diffs:
        issues += 1
        print(f"  ≠ kịch bản «{x}» | nghe «{y}»")
print(f"\n{issues} chỗ khác (số viết bằng chữ ↔ chữ số là bình thường; cần nghe lại các chỗ khác chữ)\n")

# 2. Xếp lời theo cảnh --------------------------------------------------------------------------------
raw_dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(RAW)]))
t, plan = 0.0, []
for k, (name, sec) in enumerate(SCENES):
    s0, s1 = words[first[k]]["start"], words[last[k]]["end"]
    speech = s1 - s0
    ext = max(0.0, math.ceil((LEAD + speech + TAIL - sec) * 10) / 10)
    # cắt ở giữa khoảng lặng hai bên để không mất hơi thở đầu/cuối
    c0 = 0.0 if k == 0 else (words[last[k - 1]]["end"] + s0) / 2
    c1 = raw_dur if k == len(SCENES) - 1 else (s1 + words[first[k + 1]]["start"]) / 2
    c0, c1 = max(c0, s0 - 0.25), min(c1, s1 + 0.35)
    plan.append(dict(name=name, sec=sec, ext=ext, start=t, cut0=c0, cut1=c1, at=t + LEAD - (s0 - c0), speech=speech))
    t += sec + ext
TOTAL = t
for p in plan:
    print(f"{p['name']:<10} cảnh {p['sec']:>4.1f}s  lời {p['speech']:5.2f}s  giữ thêm {p['ext']:.1f}s")
print(f"Tổng: {TOTAL:.1f}s (gốc {sum(s for _, s in SCENES)}s)")
RAW.with_suffix(".plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1))

# 3. Hình: giữ khung cuối của cảnh trước lúc mờ, thêm ghi công giọng đọc ở cảnh cuối --------------------------
credit = TMP / "credit.png"
fs = ROOT / "platform/node_modules/@fontsource/ibm-plex-mono/500.css"
html = TMP / "credit.html"
html.write_text(f"""<!DOCTYPE html><html><head><meta charset="utf-8"><link rel="stylesheet" href="file://{fs}"><style>
html,body{{margin:0;width:1920px;height:1080px;background:transparent}}
p{{position:absolute;right:173px;bottom:44px;margin:0;font:500 12px/1 'IBM Plex Mono',monospace;letter-spacing:.16em;text-transform:uppercase;color:#7F978B}}
</style></head><body><p>Giọng đọc AI · ElevenLabs</p></body></html>""")
run(["node", "-e", f"""const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage({{viewport:{{width:1920,height:1080}}}});
await p.goto('file://{html}');await p.evaluate(()=>document.fonts.ready);await p.screenshot({{path:'{credit}',omitBackground:true}});await b.close();}})();"""])

parts, labels, o = [], [], 0.0
for i, p in enumerate(plan):
    a, e = o, o + p["sec"]
    if p["ext"] > 0:
        parts.append(f"[0:v]trim=start={a}:end={e - FADE},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration={p['ext']}[v{i}a];"
                     f"[0:v]trim=start={e - FADE}:end={e},setpts=PTS-STARTPTS[v{i}b];")
        labels += [f"[v{i}a]", f"[v{i}b]"]
    else:
        parts.append(f"[0:v]trim=start={a}:end={e},setpts=PTS-STARTPTS[v{i}];")
        labels.append(f"[v{i}]")
    o = e
last_start = plan[-1]["start"]
vf = "".join(parts) + "".join(labels) + f"concat=n={len(labels)}:v=1:a=0[vc];" \
     f"[vc][1:v]overlay=0:0:enable='gte(t,{last_start + 0.2})'[v]"
video = TMP / "video.mp4"
ff("-i", str(SRC), "-loop", "1", "-i", str(credit), "-filter_complex", vf, "-map", "[v]", "-t", f"{TOTAL:.3f}",
   "-r", "30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "19", "-an", str(video))

# 4. Tiếng: lời + nhạc nền, nhạc tự nhỏ khi có lời, chuẩn −16 LUFS ---------------------------------------------
segs, labs = [], []
for i, p in enumerate(plan):
    dur = p["cut1"] - p["cut0"]
    ms = int(round(p["at"] * 1000))
    segs.append(f"[0:a]atrim=start={p['cut0']:.3f}:end={p['cut1']:.3f},asetpts=PTS-STARTPTS,"
                f"afade=t=in:d=0.03,afade=t=out:st={max(0, dur - 0.08):.3f}:d=0.08,adelay={ms}|{ms}[s{i}];")
    labs.append(f"[s{i}]")
voice = TMP / "voice.wav"
ff("-i", str(RAW), "-filter_complex", "".join(segs) + "".join(labs) +
   f"amix=inputs={len(labs)}:normalize=0,aresample=48000,highpass=f=70,"
   "acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160:makeup=2,"
   f"apad=whole_dur={TOTAL:.3f}[a]", "-map", "[a]", "-ac", "2", "-t", f"{TOTAL:.3f}", str(voice))

bed = TMP / "bed.wav"
run([sys.executable, str(VO / "bed.py"), str(bed), f"{TOTAL:.3f}", ",".join(f"{p['start']:.3f}" for p in plan)])

mix = TMP / "mix.wav"
graph = ("[1:a]volume=-15dB[bd];[bd][0:a]sidechaincompress=threshold=0.015:ratio=5:attack=60:release=700:makeup=1[duck];"
         "[0:a][duck]amix=inputs=2:normalize=0[m]")
ff("-i", str(voice), "-i", str(bed), "-filter_complex", graph, "-map", "[m]", str(mix))
meas = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(mix), "-af", "loudnorm=I=-16:TP=-1.5:LRA=9:print_format=json",
                       "-f", "null", "-"], capture_output=True, text=True).stderr
j = json.loads(meas[meas.rindex("{"):])
ln = (f"loudnorm=I=-16:TP=-1.5:LRA=9:measured_I={j['input_i']}:measured_TP={j['input_tp']}:"
      f"measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
ff("-i", str(video), "-i", str(mix), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", ln + ",aresample=48000",
   "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(OUT))
print("→", OUT, f"{TOTAL:.1f}s")
