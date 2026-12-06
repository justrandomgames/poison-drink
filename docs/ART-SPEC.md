# Poison Drink art spec

All the art is photo-realistic and **AI-generated on this Mac**. Nothing is uploaded. The look comes from Arthur's pool-bar lamp (a mood board only; the photos stay out of the repo): glossy, pearly resin miniatures, **lit from inside** like a night-light, in pearly pink and white, aqua and chrome.

| File | Size | Shown at | Notes |
|------|------|----------|-------|
| `art/drinks/<id>.webp` × 6 | 360 × 360, transparent | about 110–160 pt; three designs, four of each, in a round | The drink sits at the bottom of the square, so it rests on the bar |
| `art/drinks/<id>-poison.webp` × 6 | 360 × 360, transparent | same | The safe drink with the purple fizz laid over its rim, so the glass matches at the reveal |
| `art/flamingo-{float,lean,smug}.webp` | 480 × 480, transparent | 64–150 pt | Inflatable pool flamingo, facing left |
| `art/canopy.webp` | 1125 wide, transparent | full width across the top, cropped from the top on short screens | Scalloped pink-and-white umbrella edge, front view |
| `art/bamboo-wall.webp` | 1500 × 860 | full width behind the counter, cropped | The bar's back wall: a plain screen of bamboo poles with a warm sunset glow behind it. Nothing hangs on it, so the drinks stand out. The back tier's shelf reuses `counter.webp` |
| `art/counter.webp` | 1500 wide, transparent | full width, the top of it shown | Long counter, eye-level front view: pearly top, chrome edge, bamboo front. Empty |
| `art/water.webp` | 1500 × 640 | full width at the bottom, cropped | Pool water at eye level, ripples and sparkles |

The scene is landscape and seen from in the pool, at eye level. The drinks are shot from slightly above, which reads as the near edge of a counter at chin height.

## How the photos are made

1. **Generate:** [FLUX.1-schnell](https://huggingface.co/black-forest-labs/FLUX.1-schnell) (Apache-2.0, so fine for a public game) runs locally through [mflux](https://github.com/filipstrand/mflux), using the 4-bit build `dhairyashil/FLUX.1-schnell-mflux-4bit` (shared with Snack Picker, in `~/.venvs/snack-art`). Prompts are in `tools/art/prompts.json`; each uses one of three shared styles there:
   - **miniature** (drinks, flamingo): *"photorealistic product photo of a glossy pearlescent resin miniature [subject], softly illuminated from within like a decorative night light, … three-quarter view from slightly above, … plain seamless pale aqua background, … no text, no logos."* The pale aqua background is close to the scene's colours, so any fringe left in the clear glass blends in.
   - **fizz** (one picture, `tools/art/fizz.webp`): a glowing violet foam crown with bubbles and drips. Purple, never green, because the `lime` drink is green.
   - **scene** (canopy, wall, counter, water).
2. **Cut out:** Apple Vision's on-device subject lifting (`tools/art/cutout.swift`) removes the background. The wall and water aren't cut out. Vision sometimes punches holes through a solid object; `"fill_holes": true` (the canopy) fills them with the surrounding colour. Never set it on a drink: the clear glass should stay see-through.
3. **Fit:** `tools/art/generate.py` trims, centres and saves WebP with transparency. A `"retouch"` list of boxes (in the output picture) gets a feathered blur, for small marks that look like lettering or a logo (the old decorated wall needed it on a ukulele). Remeasure the boxes after a reseed.
4. **Poison:** `tools/art/poison.py` lays the top of the fizz over each safe drink's rim. Each drink's rim (centre x, rim y, rim width, in the 360 px art) is its `"rim"` in `prompts.json`. Image-to-image was tried first and doesn't work with FLUX.1-schnell: it keeps the drink's colour from its first step, so the poison never shows.

To redo one image, edit its line in `prompts.json` if needed, then:

```bash
python3 tools/art/generate.py drinks/lime 7   # 7 is a new seed; try others until it looks right
python3 tools/art/poison.py lime              # then remeasure its "rim" and rebuild its poisoned version
```

Each image's `"seed"` in `prompts.json` is the one that made the shipped picture, so `python3 tools/art/generate.py drinks/lime` remakes it. Record the new seed when you keep a redo.

Redo a drink's poisoned version after redoing the drink, so they still match. Each image takes about 2 minutes on an M4.

Review with the contact sheet (full size on dark and light, plus phone size):

```bash
python3 tools/art/sheet.py /tmp/sheet.png art/drinks/*.webp
```

After redrawing a picture the game already uses, save it under a new file name (rename its key in `prompts.json` and update the references), because phones can hold the old one in their caches, and bump `VERSION` in `sw.js` so phones drop their cached copies.

## Rules

- **Unbranded (hard rule):** no text, letters, numbers, logos, brand names or mascots, and no copy of a real product's look. The canopy, bar, wall and flamingo are our own, in the lamp's spirit, not a lookalike of the lamp.
- **Check every image** at full size and at phone size for halos, background showing through the glass, lettering, and anything that looks like a real brand. Regenerate any that fail.
- **Same camera and light** across the six drinks, so they look like they're on the same bar.
- **Tell-apart at a glance:** each drink has its own glass and colour, and the poisoned versions are clearly purple.
- **Cartoonish, not dark:** fizz and bubbles, no skulls.
