"""App icons from the flamingo art: icons/icon-512.png, icon-192.png, apple-touch-icon.png (180)
and icon.svg (a rounded square with the 256 px picture embedded, so it matches the PNGs).

Usage: python3 tools/art/icons.py
"""
import base64
import io
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent.parent
OUT = ROOT / "icons"


def icon(size: int, rounded: bool) -> Image.Image:
    # Aqua water below, warm pearly pink glow above, then the flamingo float sitting in the water.
    bg = Image.new("RGBA", (size, size))
    d = ImageDraw.Draw(bg)
    for y in range(size):
        t = y / (size - 1)
        if t < 0.62:
            k = t / 0.62
            c = (int(255 - 20 * k), int(214 - 30 * k), int(232 - 10 * k))
        else:
            k = (t - 0.62) / 0.38
            c = (int(95 - 60 * k), int(214 - 60 * k), int(216 - 40 * k))
        d.line([(0, y), (size, y)], fill=(*c, 255))
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([size * 0.12, size * 0.05, size * 0.88, size * 0.75], fill=(255, 245, 250, 150))
    bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(size * 0.08)))
    fl = Image.open(ROOT / "art/flamingo-float.webp").convert("RGBA")
    fl = fl.crop(fl.getchannel("A").getbbox())
    scale = min(size * 0.86 / fl.width, size * 0.8 / fl.height)  # fill most of the icon, enlarging if needed
    fl = fl.resize((round(fl.width * scale), round(fl.height * scale)), Image.LANCZOS)
    bg.alpha_composite(fl, ((size - fl.width) // 2, int(size * 0.93) - fl.height))
    if rounded:
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.22), fill=255)
        bg.putalpha(mask)
    return bg


def main():
    OUT.mkdir(exist_ok=True)
    big = icon(1024, rounded=False)  # iOS and Android round the corners themselves
    for name, px in [("icon-512.png", 512), ("icon-192.png", 192), ("apple-touch-icon.png", 180)]:
        big.resize((px, px), Image.LANCZOS).convert("RGB").save(OUT / name, optimize=True)
    buf = io.BytesIO()
    icon(256, rounded=True).save(buf, "PNG", optimize=True)
    data = base64.b64encode(buf.getvalue()).decode()
    (OUT / "icon.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 256 256">'
        f'<image width="256" height="256" href="data:image/png;base64,{data}"/></svg>\n'
    )
    print("icons written")


if __name__ == "__main__":
    main()
