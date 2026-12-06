# Poison Drink

A two-player, pass-and-play game for one phone, held sideways. An inflatable pool flamingo poisons one of twelve tropical drinks (three designs, four of each) at a swim-up bar while you watch, the drinks shuffle fast, and you take turns sipping, trying to avoid the one you followed. Whoever sips the poisoned drink loses the round. Three rounds make a match.

Designed by Arthur, part of [Just Random Games](https://www.justrandomgames.com). Requirements are in [docs/PRD.md](docs/PRD.md).

## Play

Open https://poisondrink.justrandomgames.com on a phone. To make it full screen on iPhone, tap Share → **Add to Home Screen**. After the first visit it works offline.

## Develop

Plain HTML, CSS and JavaScript modules. There's no build step and no dependencies.

```bash
npm run serve   # http://localhost:8766
npm test        # rules and layout tests (Node 20+)
```

| Path | What it is |
|------|------------|
| `js/game.js` | Rules as pure functions: rounds, sipping, scoring |
| `js/app.js` | Screens, input and animation |
| `js/layout.js` | Scene sizing, landscape: canopy, back wall, two tiers of 6 drinks, counter, water |
| `js/shuffle.js` | Animates the shuffle exactly as the rules apply it, up to three swaps at a time |
| `js/drinks.js` | The six drinks and the art file list |
| `js/icons.js` | Grey player icons, generated from Phosphor Icons |
| `js/effects.js` | Confetti and balloons |
| `art/` | Photos (AI-generated on-device); how to redo one is in [docs/ART-SPEC.md](docs/ART-SPEC.md) |
| `tools/art/` | Photo pipeline: prompts, local FLUX generation, Vision cutout |
| `sw.js` | Offline cache. Bump `VERSION` when art changes, so phones re-download it. |

The service worker isn't registered on `localhost`, so caching doesn't get in the way during development.

## Privacy

No accounts, analytics, trackers or third-party requests. The game in progress is saved only in this browser's local storage so a reload doesn't lose it.

## Credits

Player icons: [Phosphor Icons](https://phosphoricons.com) (MIT licence, see `vendor/phosphor-LICENSE`).
