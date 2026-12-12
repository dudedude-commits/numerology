import os, sys
from PIL import Image, ImageEnhance, ImageOps
src, dst = sys.argv[1], sys.argv[2]
files = sorted(os.listdir(src))
majors = [f for f in files if f[:2].isdigit()]
suits = {'Wands':'wands','Cups':'cups','Swords':'swords','Pentacles':'pentacles'}
jobs = [(f, f"major-{int(f[:2]):02d}") for f in majors]
for k, v in suits.items():
    for n in range(1, 15): jobs.append((f"{k}{n:02d}.png", f"{v}-{n:02d}"))
assert len(jobs) == 78
total = 0
for f, cid in jobs:
    im = Image.open(os.path.join(src, f)).convert('RGB')
    w, h = im.size
    im = im.crop((0, 0, w, h - 44))  # убираем английскую подпись внизу
    im = ImageEnhance.Color(im).enhance(0.82)
    sep = ImageOps.colorize(ImageOps.grayscale(im), black='#1b1410', white='#f3e6c8')
    im = Image.blend(im, sep, 0.14)
    im = ImageEnhance.Contrast(im).enhance(1.04)
    out = os.path.join(dst, cid + '.webp')
    im.save(out, 'WEBP', quality=82, method=6)
    total += os.path.getsize(out)
print('ok', total // 1024, 'KB')
