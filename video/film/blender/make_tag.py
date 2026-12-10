"""Ảnh thẻ hồ sơ lô gắn trên thùng cúi (mã QR + mã lô) cho cảnh 3D. Chạy: python3 make_tag.py <qr.png> <out.png>"""
import sys
from PIL import Image, ImageDraw, ImageFont

qr = Image.open(sys.argv[1]).convert("RGB")
W, H = 600, 820
im = Image.new("RGB", (W, H), (246, 243, 234))
d = ImageDraw.Draw(im)
d.rectangle([0, 0, W, 120], fill=(18, 53, 43))
bold = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
mono = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
d.text((40, 30), "DứaTex", font=ImageFont.truetype(bold, 56), fill=(246, 243, 234))
d.text((330, 52), "HỒ SƠ LÔ", font=ImageFont.truetype(mono, 30), fill=(233, 185, 73))
q = qr.resize((440, 440), Image.NEAREST)
im.paste(q, ((W - 440) // 2, 160))
d.text((W // 2, 650), "TC-A-08-03-01", font=ImageFont.truetype(mono, 44), fill=(14, 42, 34), anchor="mm")
d.text((W // 2, 720), "Cúi ghép xơ dứa · 50,0 kg", font=ImageFont.truetype(mono, 26), fill=(60, 80, 70), anchor="mm")
d.ellipse([W // 2 - 18, 128, W // 2 + 18, 164], outline=(150, 140, 120), width=4)
im.save(sys.argv[2])
