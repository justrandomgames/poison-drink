# Poison Drink art spec

All the art is photo-realistic and **AI-generated on this Mac**. Nothing is uploaded. The look comes from Arthur's pool-bar lamp (a mood board only; the photos stay out of the repo): glossy, pearly resin miniatures, **lit from inside** like a night-light, in pearly pink and white, aqua and chrome.

| File | Size | Shown at | Notes |
|------|------|----------|-------|
| `art/drinks/<id>.webp` × 6 | 360 × 360, transparent | about 100 × 100 pt | The drink sits at the bottom of the square, so it rests on the bar |
| `art/drinks/<id>-poison.webp` × 6 | 360 × 360, transparent | same | Made from the safe drink's raw photo (image-to-image), so the glass matches at the reveal |
| `art/flamingo-{float,lean,smug}.webp` | 480 × 480, transparent | 64–150 pt | Inflatable pool flamingo, facing left |
| `art/canopy.webp` | 1125 wide, transparent | full width, cropped from the top on short screens | Scalloped pink-and-white canopy edge |
| `art/bar.webp` | 1125 wide, transparent | stretched to the bar's ellipse | Round bar top with a chrome rim, empty |
| `art/pool.webp` | 750 × 1300 | full width, cropped | Aqua resin water texture |

## How the photos are made

1. **Generate:** [FLUX.1-schnell](https://huggingface.co/black-forest-labs/FLUX.1-schnell) (Apache-2.0, so fine for a public game) runs locally through [mflux](https://github.com/filipstrand/mflux), using the 4-bit build `dhairyashil/FLUX.1-schnell-mflux-4bit` (shared with Snack Picker, in `~/.venvs/snack-art`). Prompts are in `tools/art/prompts.json`; each uses one of three shared styles there:
   - **miniature** (drinks, flamingo): *"photorealistic product photo of a glossy pearlescent resin miniature [subject], softly illuminated from within like a decorative night light, … three-quarter view from slightly above, … plain seamless pale aqua background, … no text, no logos."* The pale aqua background is close to the scene's colours, so any fringe left in the clear glass blends in.
   - **poison** (image-to-image from the safe drink, strength about 0.45): *"… now overflowing with bubbling glowing bright purple fizz …"*. Purple, never green, because the `lime` drink is green.
   - **scene** (canopy, bar, pool).
2. **Cut out:** Apple Vision's on-device subject lifting (`tools/art/cutout.swift`) removes the background. The pool isn't cut out.
3. **Fit:** `tools/art/generate.py` trims, centres and saves WebP with transparency.

To redo one image, edit its line in `prompts.json` if needed, then:

```bash
python3 tools/art/generate.py drinks/lime 7              # 7 is a new seed; try others until it looks right
python3 tools/art/generate.py drinks/lime-poison 7 0.5   # a poisoned drink, with image strength 0.5
```

Redo a drink's poisoned version after redoing the drink, so they still match. Each image takes about 2 minutes on an M4.

Review with the contact sheet (full size on dark and light, plus phone size):

```bash
python3 tools/art/sheet.py /tmp/sheet.png art/drinks/*.webp
```

After changing any art, bump `VERSION` in `sw.js` so phones drop their cached copies.

## Rules

- **Unbranded (hard rule):** no text, letters, numbers, logos, brand names or mascots, and no copy of a real product's look. The canopy, bar and flamingo are our own, in the lamp's spirit, not a lookalike of the lamp.
- **Check every image** at full size and at phone size for halos, background showing through the glass, lettering, and anything that looks like a real brand. Regenerate any that fail.
- **Same camera and light** across the six drinks, so they look like they're on the same bar.
- **Tell-apart at a glance:** each drink has its own glass and colour, and the poisoned versions are clearly purple.
- **Cartoonish, not dark:** fizz and bubbles, no skulls.
