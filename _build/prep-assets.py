#!/usr/bin/env python3
"""Μετατροπή εικόνων/βίντεο/γραμματοσειρών σε μορφή site. Τρέχει μία φορά ανά repo.
Χρήση: prep-assets.py <repo_root> <old_images_dir> <old_hero_mp4> <fonts_dir> "<og title>" "<og subtitle>" """
import sys, os, shutil, subprocess, glob
from PIL import Image, ImageDraw, ImageFont
root, imgdir, hero, fontsrc, og_t, og_s = sys.argv[1:7]
os.chdir(root)
for d in ("photos","media","assets/fonts"): os.makedirs(d, exist_ok=True)

# --- fonts (self-hosted, χωρίς Google Fonts) ---
for fam, subs in (("commissioner", ("latin","latin-ext","greek","cyrillic")), ("inter", ("latin","latin-ext","greek","cyrillic"))):
    pkg = "@fontsource-variable/" + fam
    for s in subs:
        f = f"{fontsrc}/{pkg}/files/{fam}-{s}-wght-normal.woff2"
        if os.path.exists(f): shutil.copy(f, f"assets/fonts/{fam}-{s}.woff2")

# --- photos -> WebP 600 / 1600 ---
skip = {"norma-logo.png"}
for f in sorted(glob.glob(imgdir + "/*")):
    n = os.path.basename(f)
    if n in skip: continue
    stem = os.path.splitext(n)[0]
    im = Image.open(f).convert("RGB")
    for w, suf in ((160, "160"), (600, "600"), (1600, "1600")):
        c = im.copy()
        if c.width > w: c = c.resize((w, round(c.height * w / c.width)), Image.LANCZOS)
        c.save(f"photos/{stem}-{suf}.webp", "WEBP", quality=80, method=6)

# --- logo / favicon ---
lg = Image.open(imgdir + "/norma-logo.png").convert("RGBA")
for w in (200, 400): lg.resize((w, w), Image.LANCZOS).save(f"assets/logo-{w}.webp", "WEBP", quality=90, method=6)
lg.resize((180,180), Image.LANCZOS).save("apple-touch-icon.png")
lg.resize((48,48), Image.LANCZOS).save("favicon.png")
open("favicon.svg","w").write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#08263b"/><text x="32" y="45" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="40" fill="#fff">N</text></svg>')

# --- hero video: mp4 desktop + mobile + webm + poster ---
def ff(*a): subprocess.run(["ffmpeg","-y","-loglevel","error",*a], check=True)
shutil.copy(hero, "media/hero.mp4")
ff("-i", hero, "-an", "-vf", "scale=854:-2", "-c:v","libx264","-preset","veryfast","-crf","30","-movflags","+faststart","media/hero-mobile.mp4")
ff("-i", hero, "-an", "-vf", "scale=1280:-2", "-c:v","libvpx-vp9","-b:v","0","-crf","38","-row-mt","1","media/hero.webm")
ff("-i", hero, "-frames:v","1","-vf","scale=1280:-2","media/hero-poster.png")
Image.open("media/hero-poster.png").convert("RGB").save("media/hero-poster.webp","WEBP",quality=78,method=6); os.remove("media/hero-poster.png")

# --- OG image 1200x630 ---
bg = Image.open(imgdir + "/hero-building.png").convert("RGB")
r = max(1200/bg.width, 630/bg.height); bg = bg.resize((round(bg.width*r), round(bg.height*r)), Image.LANCZOS)
bg = bg.crop(((bg.width-1200)//2, (bg.height-630)//2, (bg.width-1200)//2+1200, (bg.height-630)//2+630))
ov = Image.new("RGB", (1200,630), (8,38,59)); bg = Image.blend(bg, ov, 0.72)
bg.paste(lg.resize((220,220), Image.LANCZOS), (70, 70), lg.resize((220,220), Image.LANCZOS))
d = ImageDraw.Draw(bg)
def font(sz):
    for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf","/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"):
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()
d.text((70, 330), og_t, font=font(64), fill="white")
d.text((70, 430), og_s, font=font(34), fill=(215,237,248))
d.rectangle((70, 410, 190, 416), fill=(75,232,146))
bg.save("og.jpg", quality=86)
print("ok")
