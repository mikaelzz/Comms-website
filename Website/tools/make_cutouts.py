"""Generate transparent cutouts from the provided art.

Originals in assets/ are never modified; cutouts are written as new files.
- Monochrome logo: global white-key with smoothstep alpha, recolored to ink.
- Character art: flood fill from image borders (background is contiguous),
  interior whites stay opaque, then 1px alpha feather.
"""
import sys
from collections import deque
from PIL import Image, ImageFilter

ASSETS = r"C:\Users\Michał\Desktop\Website\assets"


def smoothstep(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def logo_cutout(path, out, ink=(42, 76, 155)):
    img = Image.open(path).convert("RGBA")
    px = img.load()
    w, h = img.size
    lo, hi = 6.0, 55.0  # distance-from-white ramp for alpha
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            d = 255.0 - min(r, g, b)  # 0 = pure white
            alpha = round(255 * smoothstep(lo, hi, d))
            px[x, y] = (ink[0], ink[1], ink[2], alpha)
    img.save(out)
    print("logo:", img.size)


def flood_cutout(path, out, tol=238):
    img = Image.open(path).convert("RGB")
    w, h = img.size
    pix = img.load()
    bg = bytearray(w * h)  # 1 = background
    q = deque()

    def is_bg(x, y):
        r, g, b = pix[x, y]
        return min(r, g, b) >= tol

    for x in range(w):
        for y in (0, h - 1):
            if is_bg(x, y) and not bg[y * w + x]:
                bg[y * w + x] = 1
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg(x, y) and not bg[y * w + x]:
                bg[y * w + x] = 1
                q.append((x, y))

    while q:
        x, y = q.popleft()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not bg[ny * w + nx] and is_bg(nx, ny):
                bg[ny * w + nx] = 1
                q.append((nx, ny))

    rgba = img.convert("RGBA")
    px = rgba.load()
    for y in range(h):
        for x in range(w):
            if bg[y * w + x]:
                px[x, y] = (255, 255, 255, 0)

    # feather the cut edge so it sits nicely on pastel backgrounds
    alpha = rgba.getchannel("A").filter(ImageFilter.GaussianBlur(0.8))
    rgba.putalpha(alpha)
    rgba.save(out)
    kept = sum(1 for v in bg if not v)
    print(out.split("\\")[-1], rgba.size, f"kept {kept * 100.0 / (w * h):.1f}% opaque")


if __name__ == "__main__":
    logo_cutout(ASSETS + r"\logo-original.png", ASSETS + r"\logo.png")
    flood_cutout(ASSETS + r"\majkel-body-original.png", ASSETS + r"\majkel-body.png", tol=244)
    flood_cutout(ASSETS + r"\majkel-head-original.png", ASSETS + r"\majkel-head.png", tol=242)
