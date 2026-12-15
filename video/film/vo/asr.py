"""Chép lời bản đọc bằng faster-whisper (mốc từng từ) để soát chữ và tìm điểm cắt câu.
python video/film/vo/asr.py <audio> <out.json> [model]"""
import json, subprocess, sys
import imageio_ffmpeg, numpy as np
from faster_whisper import WhisperModel

src, out = sys.argv[1], sys.argv[2]
# Giải mã bằng ffmpeg: bản PyAV trong máy không khớp faster-whisper.
pcm = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-i", src, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                     capture_output=True, check=True).stdout
audio = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
model = WhisperModel(sys.argv[3] if len(sys.argv) > 3 else "medium", device="cpu", compute_type="int8")
segs, _ = model.transcribe(audio, language="vi", word_timestamps=True, beam_size=5, vad_filter=False)
words = [{"w": w.word.strip(), "a": round(w.start, 3), "b": round(w.end, 3)} for s in segs for w in s.words]
json.dump(words, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(" ".join(w["w"] for w in words))
