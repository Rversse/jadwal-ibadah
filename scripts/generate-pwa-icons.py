#!/usr/bin/env python3
"""Generate the PWA icons used by Jadwal Ibadah.

Requirements:
    python -m pip install Pillow

Run from the repository root:
    python scripts/generate-pwa-icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public"
BG = "#17382D"
GOLD = "#D9C184"
PALE = "#F3E8C9"


def make_icon(size: int, maskable: bool = False) -> Image.Image:
    image = Image.new("RGBA", (size, size), BG)
    draw = ImageDraw.Draw(image)
    # Keep maskable artwork inside the central 80% safe zone.
    scale = 0.58 if maskable else 0.68
    cx = cy = size / 2
    radius = size * scale / 2
    moon_r = radius * 0.76
    mx, my = cx - radius * 0.05, cy - radius * 0.05
    draw.ellipse((mx - moon_r, my - moon_r, mx + moon_r, my + moon_r), fill=GOLD)

    cut_r = moon_r * 0.86
    cut_x, cut_y = mx + moon_r * 0.43, my - moon_r * 0.27
    draw.ellipse((cut_x - cut_r, cut_y - cut_r, cut_x + cut_r, cut_y + cut_r), fill=BG)

    sx, sy = cx + radius * 0.60, cy - radius * 0.62
    r1, r2 = size * 0.045, size * 0.014
    points = [
        (sx, sy - r1), (sx + r2, sy - r2), (sx + r1, sy),
        (sx + r2, sy + r2), (sx, sy + r1), (sx - r2, sy + r2),
        (sx - r1, sy), (sx - r2, sy - r2),
    ]
    draw.polygon(points, fill=PALE)

    dot = size * 0.018
    dot_x, dot_y = cx + radius * 0.45, cy + radius * 0.45
    draw.ellipse((dot_x - dot, dot_y - dot, dot_x + dot, dot_y + dot), fill=GOLD)
    return image.convert("RGB")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    icons = [
        ("pwa-192.png", 192, False),
        ("pwa-512.png", 512, False),
        ("pwa-maskable-512.png", 512, True),
    ]
    for filename, size, maskable in icons:
        destination = OUT / filename
        make_icon(size, maskable).save(destination, format="PNG", optimize=True)
        print(f"Generated {destination.relative_to(ROOT)} ({size}x{size})")


if __name__ == "__main__":
    main()
