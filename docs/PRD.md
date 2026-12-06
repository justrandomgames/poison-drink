# Poison Drink: PRD

**Game designer and owner:** Arthur · **Product lead:** Robert · **Status:** v1 live · **Last updated:** 2026-12-06

Poison Drink is the second game in Just Random Games, after Snack Picker. Read this together with the "Just Random Games: frame for a new game" brief, which covers ownership, the stack, hosting, testing and the hand-off. This PRD covers only what is specific to this game. **(default)** marks a choice nobody made explicitly; change it if playtesting says so.

## For Claude Code: how to start

1. Read the frame brief, then read Snack Picker (`~/Desktop/Code/snack-picker`), especially `docs/PRD.md`, `js/game.js`, `js/app.js`, `sw.js`, `index.html`, `tools/art/` and `docs/ART-SPEC.md`.
2. Create `~/Desktop/Code/poison-drink`, put this file at `docs/PRD.md`, and scaffold it from Snack Picker's patterns (see Technical approach).
3. Write `js/game.js` and its tests first, then the screens, then the art.
4. **Do not build the bonus game yet.** Which bonus game it is, and what unlocks it, are still open (see Open questions). Build the match flow so a bonus can slot in after the match result.
5. Play the whole game in the preview pane at 812×375 and 667×320 (landscape), and test resuming after a reload. Commit and push only when Robert says.

## 1. Overview

You're in the pool at a swim-up bar with twelve tropical drinks on two tiers: three designs, picked at random each round, four of each. An inflatable pool flamingo paddles up and poisons one of them while everyone watches, then the drinks shuffle, fast. Players take turns sipping, one drink at a time, trying to avoid the one they followed through the shuffle. Whoever sips the poisoned drink loses the round. Three rounds make a match.

Following the shuffle is the skill: everyone can see which design was poisoned, so the question is which of its four lookalikes it is. A player who isn't sure is guessing, and with random picks it's exactly 50/50. Players who follow it well tilt the round against the second sipper (see Fairness); that's a known, chosen trade-off.

## 2. Goals and non-goals

**Goals**

- A quick, funny pass-and-play game for two people on one phone. A round takes under a minute.
- Suspense on every sip, plus a payoff when someone gets the poisoned drink.
- Fair: no first-move advantage, and no strategy that beats luck in the main game.
- A photo-realistic look based on Arthur's pool-bar lamp.

**Non-goals (v1)**

- Online play, accounts, leaderboards, match history.
- More than two players.
- Sound.
- Landscape layout.
- Any skill element in the main rounds. If skill comes in, it comes in through the bonus game.

## 3. Players and setup

The same as Snack Picker:

- Two players. Each has a typed name, a colour (Player 1 pink, Player 2 blue) and a grey Phosphor icon, with a random-icon button. No Apple products or logos.
- Messages use the player's name ("Phew! Arthur's safe."). Banners use the player's colour.
- **Play Again** keeps the same players. **New players** returns to setup.

## 4. The screen

**Landscape only.** You're in the pool, looking at a swim-up bar at eye level. From top to bottom:

| Zone | Contents |
|------|----------|
| Top bar | Sits on the canopy: two player chips (icon, name, score) at the ends, the turn banner in the active player's colour ("Arthur's turn"), and the round dots (● ○ ○) with the menu |
| Canopy | Pearly pink-and-white striped, scalloped umbrella edge overhead, with its chrome pole behind the drinks |
| Back wall | A plain bamboo screen with a warm sunset glow behind it. Nothing hangs on it, so the drinks stand out. |
| Bar | **Two tiers of 6 drinks:** a raised back shelf, and in front of it the counter (a pearly top with a chrome edge and a bamboo front). The back tier stands just above the front one, so every drink shows. This is the play area. |
| Water | Aqua pool water in the foreground. The flamingo float sits here between turns, big and close, in the bottom right corner and partly out of the picture. |

- Drinks are as big as the screen allows: about 110pt on an iPhone SE in Safari (667 × 320), 138pt at 812 × 375 and 157pt on a big phone, up from 100–124pt in one row. Their pictures' see-through margins overlap their neighbours', so only the glass takes taps (`.hit`), and those never overlap. The tiers stay inside the notch's safe area.
- The whole screen fits the visible area without scrolling (`100dvh`, safe-area insets). The canopy, counter and water get only what the two tiers leave.
- A phone held upright shows "Turn your phone sideways". The manifest asks for landscape when installed.
- The round-over card is a wide strip over the water, so the fizzing drink stays in view.
- `js/layout.js` handles sizing.

## 5. Gameplay

### 5.1 Round flow

1. **Round intro:** "Round 2 — Robert sips first."
2. **The flamingo poisons a drink, and everyone watches:** "Watch the flamingo…" The flamingo paddles up to one drink, leans over it from behind (the drink stays in front, so everyone sees which), and the drink fizzes purple with sparkles while the flamingo looks smug. Then the fizz sinks in and the drink looks like its lookalikes again. The flamingo paddles home, the banner says "Keep your eye on the poisoned drink!", and the drinks shuffle, across both tiers: 16 steps that start gently and speed up (from about 0.43 s to 0.17 s a step, about 5 s in all), with up to three swaps at once. Every step swaps two of the poisoned drink's lookalikes, picked evenly, so the poisoned one moves in half of those swaps and nothing but where it went tells it apart. The animation shows exactly the swaps the rules use, so a player who follows it really does know. Drinks can't be tapped until it's done.
3. **Sipping:** the active player taps a drink.
   - **Safe:** a short sip animation (the glass tilts and the straw wiggles), then "Phew! Arthur's safe." The turn passes to the other player.
   - **Already sipped:** the message names whoever sipped it: "Arthur already sipped that one, try another." (or "Robert already sipped…" if the other player did). The player doesn't lose their turn.
   - **Poisoned:** the drink switches to its poisoned image (bubbling and fizzing over), then "Arthur got the poisoned drink! Blech!" The other player wins the round.
4. **Round result:** the winner's banner, confetti and balloons, and the score updates. A **Next round** button goes to step 1.

**Details**

- **Three designs, four drinks of each,** in a random order. The three are picked at random each round and are never exactly last round's three.
- **Sipped drinks fade,** so players can see which are left. Following the shuffle is the skill; remembering which identical glasses were sipped would only add noise. Tapping a faded drink still shows the message and keeps the turn. **(default)**
- **Drinks don't move during a round.** They shuffle only at the start.
- **Resuming** during the flamingo or the shuffle shows the round intro again and replays it all from the start, the same drink and the same shuffle. Nothing in it is secret.
- **The last drink:** if eleven safe sips happen, the twelfth drink must be the poisoned one. The player still has to tap it, and the banner says "Only one drink left… gulp." **(default)**
- A round always has exactly one loser, so there are no ties or draws.

### 5.2 Who sips first

- Round 1: random.
- After that, the starter switches each round (A, B, A).
- A new match picks randomly again. **(default)**

## 6. Rounds and scoring

- A match is **three rounds, all played**, with a running score, the same as Snack Picker. A three-round match can't end in a tie.
- **Match result:** the winner, the final score, confetti and balloons, and the **Play Again** and **New players** buttons.
- **Bonus game:** yes, but which game and what unlocks it are open (see Open questions). Leave room for a "Bonus game unlocked!" step between the match result and Play Again.

## 7. Fairness

Every rule change gets checked against these numbers before it's built.

- **Players who guess:** with N drinks and one poisoned, the poisoned drink is equally likely to be at any of the N positions in the sipping order. Each player owns N/2 of those positions, so **12 drinks gives exactly 50/50**. The number of drinks must stay even. With an odd number, the first sipper loses (N+1)/(2N) of the time: 60% with 5 drinks, 57% with 7.
- **Players who know only the design (since 2026-12-06, three designs):** everyone sees which design was poisoned, so a player who lost track sips the other designs first. Those 8 sips are safe, and 8 is even, so the first sipper also starts the guessing among the 4 lookalikes, which is 50/50 too. **Every design must come in an even number:** with 5, 4 and 3 the first sipper would lose only 42% of the time. `newRound` refuses an odd number of a design, and a test pins the 50/50.
- **Players who follow the shuffle (since 2026-12-06):** a player who knows where the poison is never sips it. With 11 safe drinks the first sipper takes the 1st, 3rd, … 11th, so if both follow it, **the second sipper is left with the poison every time**. Simulated, 100,000 rounds each, with each player following the shuffle with chance p, and a player who doesn't sipping the other designs first:

  | p (chance of following it) | 0 | 25% | 50% | 75% | 90% | 100% |
  |---|---|---|---|---|---|---|
  | First sipper loses, 12 drinks in 3 designs | 50% | 35% | 21% | 10% | 4% | 0% |
  | Round-1 starter wins the match | 50% | 58% | 69% | 83% | 93% | 100% |
  | *Before: first sipper loses, 6 identical drinks* | *50%* | *41%* | *30%* | *16%* | *7%* | *0%* |

  Three designs make the tilt steeper at the same p, and p is likely higher too, since only 4 lookalikes can be mixed up instead of 6. Rounds are also longer: 10.5 to 12 sips, of which about 8 are the other designs, safe for everyone. Watch both in the playtest.

  Re-shuffling after every sip barely helps (34% at p = 50%, measured with 6 drinks). Robert chose this anyway on 2026-12-06: you avoid the poison if you can follow it, and how sure you are and when your turn falls are part of the game. The vigorous shuffle keeps p low. If playtests show the second sipper losing too often, the fix on file is **4 rounds** (each player starts 2, a 2–2 tie goes to one sudden-death round with a random starter), which cancels the tilt across a match. `tests/game.test.js` has a test that pins the perfect-tracking case.
- **Rejected: one pick each, then reveal.** Each player's risk is 1/N, but with 6 drinks two out of three rounds would end with nobody poisoned (more with 12).
- **First rejected, then chosen (2026-12-06): the poisoning happens in view, as a shell game.** See above.
- **Starter switching doesn't change the odds** when the number of drinks is even. It's there so it feels fair.
- **How often someone wins 3–0:** when players guess, each round is a coin flip, so a 3–0 for either player happens in 2 × (1/2)³ = **25%** of matches.

## 8. Celebration and copy

- Round wins and match wins get confetti and balloons (`js/effects.js` from Snack Picker, as is).
- The tone stays cartoonish: "Blech!", fizzing drinks, a smug flamingo. Nobody dies, and there are no skulls.
- Copy is short and friendly for kids and adults. Examples: "Watch the flamingo…", "Keep your eye on the poisoned drink!", "Phew! Arthur's safe.", "Arthur already sipped that one, try another.", "Arthur got the poisoned drink! Blech!", "Robert wins the round!"

## 9. Art

**Art direction:** based on Arthur's pool-bar lamp. Glossy, pearly resin miniatures, **lit from inside** like a night-light, with a soft glow coming through the clear glass and the water. The palette is pearly pink and white, aqua, and chrome. These are photo-realistic images made with the on-device pipeline (local FLUX.1-schnell, Apple Vision cutout, WebP), following Snack Picker's `tools/art/` and `docs/ART-SPEC.md`.

**Mood board notes (from the photos):** a scalloped canopy of alternating pearly pink and white panels with a little finial on top; a clear cylinder with a chrome pole; a round bar top with a chrome rim; the drinks as tiny clear-glass miniatures; aqua resin water with a crackled-ice texture; a glossy pearly pink flamingo float with a white face and a black-tipped beak.

**The lamp is a mood board, not something to copy.** The game gets its own canopy, bar and flamingo in the same spirit, not a lookalike of the product. **Don't commit the reference photos of the lamp.** The repo is public, and they were taken inside a home.

**Assets**

| Asset | Files | Notes |
|-------|-------|-------|
| Scene | `art/canopy.webp`, `art/bamboo-wall.webp`, `art/counter.webp`, `art/water.webp` | Layers instead of one picture, so the canopy and pool can be cropped to fit short screens while the tiers keep their size. The back shelf is the counter picture again, a little darker. The wall is a plain bamboo screen. No drinks and no flamingo in any of them. |
| Drinks | `art/drinks/<id>.webp` × 6 | Cutouts |
| Poisoned drinks | `art/drinks/<id>-poison.webp` × 6 | A generated glowing purple-fizz cutout laid over each safe drink's rim (`tools/art/poison.py`), so the glass at the reveal is exactly the one the players saw. Not tinted with a colour filter, which looks fake on photos. |
| Flamingo | `art/flamingo-float.webp`, `art/flamingo-lean.webp`, `art/flamingo-smug.webp` | Inflatable pool flamingo: floating, leaning over the bar, and smug (shown when someone gets the poisoned drink) |
| App icons | SVG, 192, 512, 180 | The flamingo, or a drink with an umbrella |

**The six drinks** (all generic, with no brands, text or logos)

| id | Drink |
|----|-------|
| `pineapple` | Pineapple cup with a pink straw and an umbrella |
| `lime` | Green drink in a margarita glass with a sugared rim |
| `pink` | Pink drink in a hurricane glass with a lemon wheel |
| `blue` | Blue drink in a coupe with a cherry |
| `coconut` | Coconut cup with a paper umbrella |
| `sunset` | Orange-to-red highball with an orange slice |

**What the poisoned drinks look like:** bubbling, glowing **purple** fizz spilling over the rim. They can't be green, because the `lime` drink is already green and players need to tell the poisoned drink apart at a glance.

**Art risks and checks**

- **Clear glass is the weak spot for cutouts.** Generate each drink on a plain background close to the bar's colour, so any fringe blends in. Check every image at full size and at phone size for halos, background showing through the glass, lettering, and anything that looks like a real brand. Regenerate any that fail. Expect several rounds.
- Keep the camera angle and lighting the same across all drinks, so they look like they're sitting on the same bar.
- The prompt base, refined in `docs/ART-SPEC.md`: *"photorealistic product photo of a glossy pearlescent resin miniature [drink], softly illuminated from within like a decorative night light, three-quarter view, plain [colour] background, no text, no logos."*

## 10. Technical approach

The frame brief's stack and patterns, unchanged: static HTML, CSS and JS modules; no build step, no framework, no runtime dependencies.

| Item | Value |
|------|-------|
| Repo | `justrandomgames/poison-drink` (public) |
| Local folder | `~/Desktop/Code/poison-drink` |
| Subdomain / `CNAME` | `poisondrink.justrandomgames.com` |
| Dev port | **8766** (Snack Picker uses 8765), in `package.json` and `.claude/launch.json` |
| Storage key | `poison-drink:v1` |
| Service worker | Snack Picker's pattern with new cache names. Code is network-first with `no-cache`; art is cache-first. Not registered on localhost. |

### 10.1 Rules as pure functions (`js/game.js`)

- No DOM. The random-number generator is injected so tests can control it.
- State is plain JSON, so it can be saved as is. Each function returns `{ round, outcome }`, the same as Snack Picker.

```js
// Shapes (illustrative)
round = {
  drinks: ['lime', 'pink', 'lime', ...], // 12: the design at each position before the shuffle, 4 each of 3
                          // (positions 0–5 are the back tier, 6–11 the front, left to right)
  poisonedAt: 5,          // the drink the flamingo poisons, in view, before the shuffle
  shuffle: [[[0, 4]], [[2, 5]], [[1, 3], [0, 11], [6, 8]], ...], // steps of up to three swaps, animated exactly
  poison: 3,              // where that drink ends up: follow(poisonedAt, 12, shuffle)
  sipped: [null, ...],    // 12: player index who sipped each position, or null
  starter: 0,             // player index
  turn: 0,                // whose turn it is
  phase: 'poisoning',     // poisoning (the flamingo and the shuffle) -> sipping -> over
  loser: null             // player index once the poisoned drink is sipped
};

newRound(rng, starter, lastDesigns) -> round
drinksNow(round) -> designs        // by position: before the shuffle while poisoning, after it from then on
sip(round, position) -> { round, outcome: 'safe' | 'already' | 'poisoned' }
newMatch(rng, players) -> match            // random starter for round 1
recordRound(match, rng) -> match           // updates the score, switches the starter, works out whether the match is over
```

- `shuffle` is what `app.js` animates (`js/shuffle.js`), and the animation must show exactly those swaps: players follow it. Swaps in one step never share a drink, so they can run at the same time.

### 10.2 Tests (`tests/*.test.js`, run with `node --test tests/*.test.js`)

- A safe sip switches the turn. An already-sipped drink keeps the turn and changes nothing. A poisoned sip sets `loser` and ends the round.
- Twelve drinks, four each of three designs, in a random order; never exactly last round's three designs.
- The shuffle: 16 steps of up to three swaps that never share a drink; every step swaps two lookalikes of the poisoned drink, and it's in half of those swaps.
- The last-drink case: after eleven safe sips, the twelfth position is the poisoned one.
- The starter switches A, B, A over three rounds. The match ends after exactly 3 rounds, with no ties.
- `poison` is always a valid position and is never a sipped one, and it's where the poisoned drink ends up after the shuffle.
- The known tilt: with perfect following, the second sipper always gets the poison.
- **Fairness check:** simulate 100,000 rounds with random play and check the first sipper loses 50% of the time, ±1%. The same for players who know only the poisoned design and sip the others first.
- Loading an older saved shape upgrades it (`upgradeMatch`). Shape 1 (six different drinks, hidden poison) and shape 2 (six drinks of one design) restart a round in progress and keep the score.

### 10.3 Saving and resuming

- Save on every state change and on `visibilitychange`. The saved round includes `poison`, so a resumed round keeps the same poisoned drink.
- Resume behind a **Keep playing** screen. If a save can't be resumed, start a new match and keep the players.
- If the app reloads during the flamingo or the shuffle, the round intro shows again and it all replays from the start.
- `start()` sets `dataset.ready = '1'`, and the inline "Fix and reload" safety net is the same as Snack Picker's.

### 10.4 Preloading

- Preload the scene layers, all 12 drink images and the flamingo poses before the first round, behind a short loading state with a 10-second cap. The poisoned images must be preloaded too, or the reveal pops in late.

## 11. Decisions log

| Date | Decision | Why |
|------|----------|-----|
| 2026-12-05 | Only the flamingo poisons a drink. Players never hide anything. | Arthur's design |
| 2026-12-05 | Players take turns sipping until someone gets the poisoned drink, like Snack Picker | One pick each leaves 2 out of 3 rounds with no loser when there are 6 drinks |
| 2026-12-05 | ~~6 drinks, 2 rows of 3~~ (12 in two tiers of 6 since 2026-12-06); the count must stay even | An even count gives exactly 50/50. An odd count tilts against the first sipper (60/40 with 5 drinks). |
| 2026-12-05 | ~~Eyes closed while the flamingo poisons~~ (replaced below); ~~the poisoned position is never shown, and the shuffle is decoration~~ (replaced 2026-12-06) | A visible poisoning plus a trackable shuffle forces the last drink on the second player every time |
| 2026-12-05 | ~~Safe drinks look unchanged after a sip~~ (sipped drinks fade since 2026-12-06); tapping one again shows a message and keeps the turn | The same feel as Snack Picker. Forgetting costs nothing but a message, so it doesn't change the odds |
| 2026-12-05 | Drinks keep their positions during a round | So remembering which drinks were sipped works |
| 2026-12-05 | The first sipper is random in round 1, then switches each round | It feels fair; the odds are unaffected |
| 2026-12-05 | 3 rounds, all played, with a running score and Play Again | Matches Snack Picker |
| 2026-12-05 | There will be a bonus game; which game and what unlocks it are still open | Arthur wants one |
| 2026-12-05 | Two players, ~~portrait only~~ (landscape since 2026-12-06), no sound | Frame-brief defaults |
| 2026-12-05 | The flamingo is an inflatable pool flamingo | It's in the lamp, and it's funnier and less dark than a real bird |
| 2026-12-05 | Photo-realistic AI art in the style of the lamp, made with the FLUX pipeline | Arthur's choice, and consistent with Snack Picker |
| 2026-12-05 | Poisoned drinks are separately generated images | A colour-filter tint looks fake on photos |
| 2026-12-05 | The lamp photos stay out of the repo | The repo is public, and the photos were taken inside a home |
| 2026-12-05 | Poisoned drinks fizz purple | The `lime` drink is already green. Confirmed by Robert. |
| 2026-12-05 | The player must still tap the last drink **(default)** | Drama |
| 2026-12-05 | ~~No eyes-closed step: everyone watches the flamingo poison the bar~~ (replaced 2026-12-06) | With eyes closed, nobody could see the "Open your eyes!" prompt, and the flamingo's animation played to no one. Watching leaks nothing, because the cloud covers the whole bar and the poisoned position is random. Odds stay exactly 50/50. |
| 2026-12-05 | "Already sipped" names whoever sipped it; the round stores who sipped each drink | "Arthur already sipped that one" is wrong when Robert sipped it |
| 2026-12-05 | The scene is layers (now canopy, wall, counter, water), not one picture | One picture can't line up with the drinks at both 812 and 548 tall |
| 2026-12-05 | On short screens the canopy and pool shrink; the drinks keep their size | Fixes a contradiction in the first draft of section 4 |
| 2026-12-05 | Poisoned images are the safe image with a generated purple fizz laid over the rim | Separately generated images wouldn't match, so the glass would change at the reveal. Image-to-image was tried first, but FLUX.1-schnell keeps the drink's colour from its first step, so the poison never showed. |
| 2026-12-05 | The flamingo reacts only to the poisoned sip in v1 (smug pose), not to safe sips | Every extra pose is another round of art fixes |
| 2026-12-06 | ~~Everybody closes their eyes while the flamingo poisons~~ (replaced the same day, below): the screen goes dark, players count to five out loud, and "Open your eyes!" shows at five. Eyes open for the shuffle. | Arthur wants the close-your-eyes moment. Counting out loud fixes the cue problem from the 12-05 decision, and the dark screen makes peeking pointless. The odds don't change: the poison is picked independently of anything on screen, so it stays exactly 50/50. |
| 2026-12-06 | Landscape only (replaces the frame brief's portrait default) | Robert's call: one row of six drinks on a real bar needs the width. Drinks are about 100–120pt, bigger than in portrait. |
| 2026-12-06 | The scene is seen from in the pool at eye level: umbrella canopy overhead, a ~~themed~~ back wall (plain since later that day), ~~one row of 6 drinks~~ (two tiers of 6 since later that day) on a counter, water in front | Robert: the round bar read as an overhead shot of a plate of drinks. Layout only, so the odds don't change. |
| 2026-12-06 | ~~All six drinks are one design, picked at random each round (never the round before's)~~ (replaced the same day, below) | Robert and Arthur: identical drinks make following the shuffle the game |
| 2026-12-06 | Everyone watches the flamingo poison a drink, then the drinks shuffle vigorously (14 steps, speeding up, most steps two swaps at once); players follow the poisoned drink and avoid it | Robert and Arthur. Fairness checked first (section 7): it tilts against the second sipper the better players follow the shuffle. Robert chose it knowing that; 4 rounds is the fix on file. |
| 2026-12-06 | Sipped drinks fade **(default)** | With identical glasses, remembering which were sipped would be noise on top of following the shuffle |
| 2026-12-06 | Resuming during the poisoning or shuffle replays it from the start | Players need to see it to follow the drink; nothing in it is secret |
| 2026-12-06 | **12 drinks in two tiers of 6, three random designs, 4 of each,** never exactly last round's three | Robert. Fairness checked first (section 7): an even number of each design keeps guessing at 50/50 (5/4/3 would be 42%). The tilt from following gets steeper (21% at p = 50%, was 30%) and rounds get longer (about 8 safe sips of the other designs). Flagged to Robert for the playtest. |
| 2026-12-06 | The shuffle: 16 steps of up to three swaps; every step swaps two of the poisoned drink's lookalikes, picked evenly | With visible designs, only swaps among lookalikes can lose a player. Picking them evenly means the poisoned drink moves no more often than its lookalikes, so how recently a drink moved gives nothing away. |
| 2026-12-06 | The back wall is plain bamboo, with no decorations | Robert |
| 2026-12-06 | Bigger drinks (as big as the two tiers allow) and a bigger flamingo (1.35 × a drink), which floats in the bottom right corner partly out of the picture | Robert. Layout only. The poisoned drink stays in front of the flamingo while it's poisoned. |

## 12. Open questions

1. **Which bonus game?** The options, with their fairness:
   - **Flamingo Shuffle** (Claude's recommendation): the flamingo poisons a drink in view and the drinks shuffle. Each player watches their own shuffle at the same speed and points to the poisoned drink. If both find it, or both miss, the next level is faster. You lose if you miss when the other player finds it. It's fair because both players play each level before anyone is compared. It's the only option that adds skill, and it reuses the shuffle animator. **Note (2026-12-06):** the main game now has a visible poisoning and a trackable shuffle, so this option overlaps it. It would still differ (each player gets their own shuffle and points to the poison, which is fair at any skill), but a bonus that feels different may be better.
   - **Double Trouble:** 8 drinks, 2 poisoned, and the first poisoned sip loses. **Not fair as is:** the first sipper loses 16 out of 28 ways the poisoned drinks can be placed (57%). It would need a deliberate handicap, such as the match winner sipping first, shown on screen.
   - **Beat the Clock:** 5 seconds to pick, or the flamingo picks a random drink for you. It's fair, but it's basically the main game with a timer.
2. **What unlocks the bonus?** A 3–0 sweep, like Snack Picker (25% of matches), or every match ends with one.
3. If it's Flamingo Shuffle: the starting speed, how much faster each level gets, and whether there's a limit if both players keep finding it. A suggested start: 5 swaps at 600ms, then +2 swaps and 15% faster each level, with a 200ms floor.
