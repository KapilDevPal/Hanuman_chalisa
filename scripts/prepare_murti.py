#!/usr/bin/env python3
"""Turn a murti image into Mandir assets: transparent PNG + sindoor mask.

Works with images that already have transparency, or with a plain white/light
background (it is flood-filled away from the edges).

Usage:
    python3 -I scripts/prepare_murti.py <input image> <name>
    e.g. python3 -I scripts/prepare_murti.py ~/Downloads/sankat_mochan.png murti_sankatmochan

Writes assets/mandir/<name>.png and assets/mandir/<name>_mask.png.
Then set `image` and `mask` for that form in src/data/deities.ts.
"""
import sys
from collections import deque

from PIL import Image, ImageFilter

OUT = 'assets/mandir'
HEIGHT = 1200


def remove_light_background(im):
    rgb = im.convert('RGB')
    w, h = im.size
    px = rgb.load()
    mask = Image.new('L', im.size, 0)
    mp = mask.load()

    def light(p):
        return p[0] > 225 and p[1] > 225 and p[2] > 225

    q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
    while q:
        x, y = q.popleft()
        if mp[x, y] or not light(px[x, y]):
            continue
        mp[x, y] = 255
        if x > 0: q.append((x - 1, y))
        if x < w - 1: q.append((x + 1, y))
        if y > 0: q.append((x, y - 1))
        if y < h - 1: q.append((x, y + 1))
    alpha = mask.point(lambda v: 255 - v).filter(ImageFilter.GaussianBlur(0.8))
    out = im.convert('RGBA')
    out.putalpha(alpha)
    return out


def main():
    src, name = sys.argv[1], sys.argv[2]
    im = Image.open(src).convert('RGBA')
    if im.getchannel('A').getextrema()[0] == 255:  # fully opaque: strip the light background
        im = remove_light_background(im)
    a = im.getchannel('A')
    x0, y0, x1, y1 = a.point(lambda v: 255 if v >= 200 else 0).getbbox()
    im = im.crop((max(0, x0 - 8), max(0, y0 - 8), min(im.width, x1 + 8), min(im.height, y1 + 8)))
    im.putalpha(im.getchannel('A').point(lambda v: 0 if v < 24 else v))
    im = im.resize((round(im.width * HEIGHT / im.height), HEIGHT), Image.LANCZOS)
    im.save(f'{OUT}/{name}.png', optimize=True)
    sil = Image.new('RGBA', im.size, (255, 255, 255, 0))
    sil.putalpha(im.getchannel('A'))
    sil.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f'{OUT}/{name}_mask.png', optimize=True)
    print(f'wrote {OUT}/{name}.png {im.size} and {OUT}/{name}_mask.png')


if __name__ == '__main__':
    main()
