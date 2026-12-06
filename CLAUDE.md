# Poison Drink: repo guide for Claude

Arthur's game (designer and owner); Robert is product lead. Part of Just Random Games. Read `docs/PRD.md` first; the frame brief for every game is `~/Desktop/Code/snack-picker/docs/NEW-GAME-FRAME.md`, and Snack Picker is the reference implementation.

## Rules of the road

- **Rules are pure functions** in `js/game.js`: no DOM, RNG injected, plain JSON state, `{ round, outcome }` results. Every rule and every way a round or match ends has a test.
- **Check every rule change for fairness before building it**, with rough numbers, and log it in the PRD's decisions table with the date. The drink count, and the count of each design, must stay even (an odd count tilts against the first sipper when players guess; everyone sees the poisoned design, so the other designs are safe sips).
- **The shuffle never cheats.** Everyone watches the flamingo poison a drink, and the animation shows exactly the swaps in `round.shuffle`; `poison` is where that drink ends up. Following it is the skill, and it tilts against the second sipper (PRD section 7, chosen by Robert).
- Tests: `npm test` (runs `node --test tests/*.test.js`; the glob matters).
- Dev server: `npm run serve` on port **8766**, or the `poison-drink` entry in `.claude/launch.json`.
- Storage key `poison-drink:v1`. When the saved shape changes, upgrade old saves in `upgradeMatch` instead of throwing them away.
- Service worker: code network-first with `no-cache`, art cache-first. When a picture changes, give it a new file name (phones can hold the old one in caches) and bump `VERSION` in `sw.js`. Not registered on localhost.
- No runtime dependencies, CDNs, analytics or third-party requests. No sound. Landscape only (a phone held upright shows "Turn your phone sideways").
- **Art is unbranded** (no text, logos, brand looks). Regenerate with `tools/art/generate.py` and review every image with `tools/art/sheet.py` at full and phone size. See `docs/ART-SPEC.md`.
- **Never commit the lamp photos.** They live in `reference/` (git-ignored): the repo is public and they were taken in a home.
- The bonus game is not built yet: `bonusOffer()` in `app.js` is the slot on the results screen.

## Testing in the preview pane

- Play at 812×375 and 667×320 (landscape; the second is an iPhone SE with Safari's toolbar), cover every way a round ends, and reload mid-round to check resume.
- The hidden preview pane slows animations: check state with JavaScript (`localStorage['poison-drink:v1']`) instead of waiting on them.
- The page saves on `visibilitychange`, which overwrites a local-storage edit made just before a reload. Stub `Storage.prototype.setItem` first.

## Shipping

Commit and push only when Robert says. Commits end with the Claude co-author line. Deploy is a push to `main` (GitHub Pages, `CNAME` = `poisondrink.justrandomgames.com`).
