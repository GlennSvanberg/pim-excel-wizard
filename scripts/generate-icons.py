"""One-off raster icons matching public/favicon.svg (run from repo root: python scripts/generate-icons.py)."""

from __future__ import annotations

import sys
from pathlib import Path

try:
    from PIL import Image, ImageDraw
except ImportError:
    print("Install Pillow: pip install pillow", file=sys.stderr)
    sys.exit(1)

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"

BG = (30, 41, 59, 255)
GREEN = (22, 163, 74, 255)
LINE = (241, 245, 249)
GRID = (220, 252, 231)


def draw_icon(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = max(2, round(size * 7 / 32))
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=r, fill=BG)

    x0 = round(size * 8 / 32)
    for i, yf in enumerate([11 / 32, 16 / 32, 21 / 32]):
        y = round(size * yf)
        ww = round(size * (0.28125 + 0.0625 * i))
        lw = max(1, round(size * 1.5 / 32))
        d.line([(x0, y), (x0 + ww, y)], fill=LINE, width=lw)

    gx0 = round(size * 19 / 32)
    gy0 = round(size * 9 / 32)
    gw = round(size * 8 / 32)
    gh = round(size * 14 / 32)
    rr = max(1, round(size * 1.5 / 32))
    d.rounded_rectangle([gx0, gy0, gx0 + gw, gy0 + gh], radius=rr, fill=GREEN)

    glw = max(1, round(size / 32))
    for i in range(3):
        yy = gy0 + round(gh * (3 / 14 + i * 3 / 14))
        wlen = round(gw * (0.5 - 0.1 * i))
        d.line(
            [(gx0 + round(gw * 0.25), yy), (gx0 + round(gw * 0.25) + wlen, yy)],
            fill=GRID,
            width=glw,
        )

    return img


def main() -> None:
    PUBLIC.mkdir(parents=True, exist_ok=True)

    for s in (192, 512):
        draw_icon(s).save(PUBLIC / f"icon-{s}.png", "PNG")

    draw_icon(180).save(PUBLIC / "apple-touch-icon.png", "PNG")

    im32 = draw_icon(32)
    im16 = im32.resize((16, 16), Image.Resampling.LANCZOS)
    im32.save(
        PUBLIC / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32)],
        append_images=[im16],
    )
    print("Wrote favicon.ico, apple-touch-icon.png, icon-192.png, icon-512.png")


if __name__ == "__main__":
    main()
