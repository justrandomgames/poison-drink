"""Make Poison Drink's photo-realistic art on this Mac. Nothing is uploaded.

    python3 tools/art/generate.py                   # every image missing from art/
    python3 tools/art/generate.py drinks/lime 7     # redo one image with seed 7 (try others until it looks right)
    python3 tools/art/generate.py drinks/lime-poison 7 0.5   # redo a poisoned drink, with image strength 0.5

1. Generate with FLUX.1-schnell (Apache-2.0) through mflux, 4-bit, 4 steps.
   Poisoned drinks are image-to-image from their safe drink's raw photo, so the glass matches.
2. Cut out with Apple Vision (tools/art/cutout, compiled from cutout.swift), unless "cut" is false.
3. Trim, fit and save WebP with transparency.

Needs macOS 14+, Pillow, and mflux in ~/.venvs/snack-art (shared with Snack Picker):
    uv venv ~/.venvs/snack-art --python 3.11 && VIRTUAL_ENV=~/.venvs/snack-art uv pip install mflux
Raw generations go to tools/art/raw/ (not committed). Prompts live in prompts.json.
After changing any art, bump VERSION in sw.js so phones drop their cached copies.
"""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
MFLUX = os.environ.get("MFLUX", str(Path.home() / ".venvs/snack-art/bin/mflux-generate"))
MODEL = ["--model", "dhairyashil/FLUX.1-schnell-mflux-4bit", "--base-model", "schnell", "--steps", "4"]
CUTOUT = HERE / "cutout"


def generate(key, spec, styles, seed, strength=None):
    raw = HERE / "raw" / f"{key}.png"
    raw.parent.mkdir(parents=True, exist_ok=True)
    prompt = styles[spec["style"]].format(subject=spec["subject"])
    cmd = [MFLUX, *MODEL, "--seed", str(seed), "--prompt", prompt, "--output", str(raw)]
    if "from" in spec:
        src = HERE / "raw" / f"{spec['from']}.png"
        if not src.exists():
            sys.exit(f"{key}: generate {spec['from']} first")
        w, h = Image.open(src).size
        cmd += ["--image-path", str(src), "--image-strength", str(strength or spec["strength"]),
                "--width", str(w), "--height", str(h)]
    else:
        cmd += ["--width", str(spec["w"]), "--height", str(spec["h"])]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0 or not raw.exists():
        sys.exit(f"{key}: mflux failed\n{res.stderr[-2000:]}")
    return raw


def cut(raw):
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "cut.png"
        res = subprocess.run([str(CUTOUT), str(raw), str(out)], capture_output=True, text=True)
        if res.returncode != 0 or not out.exists():
            sys.exit(f"cutout failed for {raw}: {res.stdout.strip()} {res.stderr.strip()}")
        return Image.open(out).convert("RGBA")


def fit(img, spec):
    W, H = spec["out"]
    if spec.get("cut", True):
        bbox = img.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
        if bbox:
            img = img.crop(bbox)
    if H == 0:  # fixed width, natural height (canopy, bar)
        scale = W / img.width
        return img.resize((W, round(img.height * scale)), Image.LANCZOS)
    if not spec.get("cut", True):  # full-frame texture: cover-crop
        scale = max(W / img.width, H / img.height)
        img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
        x, y = (img.width - W) // 2, (img.height - H) // 2
        return img.crop((x, y, x + W, y + H))
    fill = spec.get("fill", 0.9)
    scale = min(W * fill / img.width, H * fill / img.height)
    img = img.resize((max(1, round(img.width * scale)), max(1, round(img.height * scale))), Image.LANCZOS)
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    # Centred, sitting at the bottom of the margin so things look like they rest on the bar.
    canvas.alpha_composite(img, ((W - img.width) // 2, H - img.height - round(H * (1 - fill) / 2)))
    return canvas


def make(key, spec, styles, seed, strength=None):
    raw = generate(key, spec, styles, seed, strength)
    img = cut(raw) if spec.get("cut", True) else Image.open(raw).convert("RGB")
    img = fit(img, spec)
    dst = ROOT / "art" / f"{key}.webp"
    dst.parent.mkdir(parents=True, exist_ok=True)
    img.save(dst, "WEBP", quality=80 if spec.get("cut", True) else 72, method=6, exact=False)
    print(f"{key}: seed {seed}, {img.width}x{img.height}, {dst.stat().st_size // 1024} KB", flush=True)


def main():
    if not CUTOUT.exists():
        subprocess.run(["swiftc", "-O", str(HERE / "cutout.swift"), "-o", str(CUTOUT)], check=True)
    specs = json.loads((HERE / "prompts.json").read_text())
    styles = specs.pop("_style")
    if len(sys.argv) > 1:
        key = sys.argv[1]
        seed = int(sys.argv[2]) if len(sys.argv) > 2 else 1000
        strength = float(sys.argv[3]) if len(sys.argv) > 3 else None
        make(key, specs[key], styles, seed, strength)
        return
    # Safe drinks before their poisoned versions, which are made from them.
    for i, (key, spec) in enumerate(sorted(specs.items(), key=lambda kv: "from" in kv[1])):
        if not (ROOT / "art" / f"{key}.webp").exists():
            make(key, spec, styles, 1000 + i)


if __name__ == "__main__":
    main()
