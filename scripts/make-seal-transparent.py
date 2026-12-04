#!/usr/bin/env python3
"""
Remove the white box behind the municipal seal, and only that.

The source seal is an RGB PNG: the white margin around the circular seal is a
blank rectangle of pixels, which reads as a white box on any tinted surface --
the header, the hero, the auth panel.

The trap is that white is also *part of the artwork*: 210,073 of the image's
white pixels sit inside the outer ring (the letter band behind "BAYAN NG
LIDLIDDA", the space around the shield). Deleting every white pixel would punch
holes through the seal.

So this floods inward from the four edges and clears only the white that is
*connected to the outside*. Everything enclosed by ink keeps its white. The
result is saved as RGBA PNG at the same path and the same pixel dimensions, so
no layout changes anywhere.

Usage:  python3 scripts/make-seal-transparent.py
Requires Pillow.
"""
from collections import deque
from pathlib import Path

from PIL import Image

SRC = Path(__file__).resolve().parent.parent / "public" / "images" / "lidlidda-seal.png"

# Near-white, not pure white: the seal was scanned, so its margin sits around
# 250-255 with a little noise. The threshold is high enough that the pale
# #F7F9FD panels inside the shield are untouched.
WHITE = 246


def near_white(p) -> bool:
    return p[0] > WHITE and p[1] > WHITE and p[2] > WHITE


def main() -> None:
    im = Image.open(SRC).convert("RGBA")
    w, h = im.size
    px = im.load()

    # Flood the transparent-from-outside region. `outside[y][x]` marks whites
    # reachable from an edge without crossing ink.
    outside = [[False] * w for _ in range(h)]
    q: deque[tuple[int, int]] = deque()

    def seed(x: int, y: int) -> None:
        if 0 <= x < w and 0 <= y < h and not outside[y][x] and near_white(px[x, y]):
            outside[y][x] = True
            q.append((x, y))

    for x in range(w):
        seed(x, 0)
        seed(x, h - 1)
    for y in range(h):
        seed(0, y)
        seed(w - 1, y)

    while q:
        x, y = q.popleft()
        seed(x + 1, y)
        seed(x - 1, y)
        seed(x, y + 1)
        seed(x, y - 1)

    cleared = 0
    for y in range(h):
        for x in range(w):
            if outside[y][x]:
                px[x, y] = (255, 255, 255, 0)
                cleared += 1

    im.save(SRC, "PNG", optimize=True)
    pct = cleared / (w * h)
    print(f"cleared {cleared} px of outside white ({pct:.1%}) — {w}x{h} RGBA PNG saved")


if __name__ == "__main__":
    main()
