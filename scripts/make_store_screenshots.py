#!/usr/bin/env python3
"""Compose Google Play marketing screenshots (1080×1920) from raw app screenshots.

Each output: saffron→maroon gradient, a Hindi headline + English subline at the top,
and the app screenshot in a rounded phone frame below.

Usage:
    python3 -I scripts/make_store_screenshots.py <raw_dir> store-assets/play
Raw files expected in <raw_dir>: mandir.png aarti.png chalisa.png status.png stats.png jaap.png
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1080, 1920
FONT_BOLD = '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf'
FONT_REG = '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf'

SLIDES = [
    ('mandir', '01_mandir.png', 'घर बैठे मंदिर दर्शन', 'Your Mandir: Salasar Balaji, Panchmukhi & more'),
    ('aarti', '02_aarti.png', 'आरती करें, फूल चढ़ाएं', 'Aarti, flowers, shankh, bells & sindoor'),
    ('chalisa', '03_chalisa.png', 'पढ़ें और सुनें', 'Hanuman Chalisa with audio recitation'),
    ('status', '04_status.png', 'जय श्री राम स्टेटस', 'Make & share WhatsApp statuses'),
    ('stats', '05_stats.png', 'पुण्य कमाएं', 'Earn punya, unlock flowers & aarti plates'),
    ('jaap', '06_jaap.png', 'नाम जाप करें', 'Mantra jaap counter with daily goals'),
]


def gradient(w, h, top, mid, bottom):
    img = Image.new('RGB', (w, h))
    px = img.load()
    for y in range(h):
        t = y / (h - 1)
        if t < 0.5:
            a, b, f = top, mid, t / 0.5
        else:
            a, b, f = mid, bottom, (t - 0.5) / 0.5
        c = tuple(int(a[i] + (b[i] - a[i]) * f) for i in range(3))
        for x in range(w):
            px[x, y] = c
    return img


def rounded(img, r):
    mask = Image.new('L', img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, img.width - 1, img.height - 1), r, fill=255)
    out = img.convert('RGBA')
    out.putalpha(mask)
    return out


def centered(draw, y, text, font, fill):
    w = draw.textlength(text, font=font)
    draw.text(((W - w) / 2, y), text, font=font, fill=fill)


def make(raw_path, out_path, title, sub):
    bg = gradient(W, H, (226, 135, 58), (168, 23, 74), (43, 18, 6))
    d = ImageDraw.Draw(bg)
    centered(d, 96, title, ImageFont.truetype(FONT_BOLD, 84), (255, 244, 214))
    centered(d, 222, sub, ImageFont.truetype(FONT_REG, 40), (255, 231, 176))

    shot = Image.open(raw_path).convert('RGB')
    # phone: 78% of the width, keep the screenshot's aspect
    pw = int(W * 0.78)
    ph = int(shot.height * pw / shot.width)
    max_h = H - 330 - 40
    if ph > max_h:
        ph = max_h
        pw = int(shot.width * ph / shot.height)
    shot = shot.resize((pw, ph), Image.LANCZOS)
    x, y = (W - pw) // 2, 330

    # shadow + gold bezel
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((x - 10, y + 6, x + pw + 10, y + ph + 26), 60, fill=(0, 0, 0, 150))
    bg = Image.alpha_composite(bg.convert('RGBA'), shadow.filter(ImageFilter.GaussianBlur(24)))
    ImageDraw.Draw(bg).rounded_rectangle((x - 12, y - 12, x + pw + 12, y + ph + 12), 58, fill=(233, 196, 106, 255))
    bg.alpha_composite(rounded(shot, 48), (x, y))
    bg.convert('RGB').save(out_path, optimize=True)
    print('wrote', out_path)


def main():
    raw_dir, out_dir = sys.argv[1], sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    for key, name, title, sub in SLIDES:
        src = os.path.join(raw_dir, f'{key}.png')
        if os.path.exists(src):
            make(src, os.path.join(out_dir, name), title, sub)
        else:
            print('skip (no raw screenshot):', src)


if __name__ == '__main__':
    main()
