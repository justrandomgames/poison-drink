# Poison Drink: PRD

**Game designer and owner:** Arthur · **Product lead:** Robert · **Status:** v1 live · **Last updated:** 2026-12-12

Poison Drink is the second game in Just Random Games, after Snack Picker. Read this together with the "Just Random Games: frame for a new game" brief, which covers ownership, the stack, hosting, testing and the hand-off. This PRD covers only what is specific to this game. **(default)** marks a choice nobody made explicitly; change it if playtesting says so.

## For Claude Code: how to start

1. Read the frame brief, then read Snack Picker (`~/Desktop/Code/snack-picker`), especially `docs/PRD.md`, `js/game.js`, `js/app.js`, `sw.js`, `index.html`, `tools/art/` and `docs/ART-SPEC.md`.
2. Create `~/Desktop/Code/poison-drink`, put this file at `docs/PRD.md`, and scaffold it from Snack Picker's patterns (see Technical approach).
3. Write `js/game.js` and its tests first, then the screens, then the art.
4. **Do not build the bonus game yet.** Which bonus game it is, and what unlocks it, are still open (see Open questions). Build the match flow so a bonus can slot in after the match result.
5. Play the whole game in the preview pane at 375×812 and 375×548, and test resuming after a reload. Commit and push only when Robert says.

## 1. Overview

Players sit at a swim-up pool bar with six tropical drinks, a new mix from twelve kinds each round. An inflatable pool flamingo paddles up, poisons one drink while everybody closes their eyes, in a sparkly cloud that hides which one, and the drinks shuffle. Players then take turns sipping drinks, one at a time. Whoever sips the poisoned drink loses the round. Three rounds make a match.

Each round is pure luck by design, and with an even number of drinks it's exactly 50/50.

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

Portrait only, laid out like the lamp from top to bottom:

| Zone | Contents |
|------|----------|
| Top bar | Two player chips (icon, name, score), round dots (● ○ ○), and the turn banner in the active player's colour ("Arthur's turn") |
| Canopy | Pearly pink-and-white striped, scalloped canopy across the top of the scene |
| Bar | A round bar with a chrome rim holding **6 drinks in 2 rows of 3**, six different kinds. This is the play area. |
| Pool | Aqua water with ripples. The flamingo float sits here between turns. |

- Each drink is a touch target at least 44pt wide and tall. The drinks are as big as the bar allows: neighbours overlap where their pictures are see-through margin, and only the middle of each picture takes taps (`HIT` in `js/layout.js`), so the tap areas never overlap. At 375pt wide that's about 129pt a drink (it was 110pt before 2026-12-12).
- The whole screen fits the visible area without scrolling (`100dvh`, safe-area insets). At 375×548 the canopy and the pool get shorter; the drinks keep their size.
- `js/layout.js` handles sizing, adapted from Snack Picker.

## 5. Gameplay

### 5.1 Round flow

1. **Round intro:** "Round 2 — Robert sips first."
2. **Everybody closes their eyes, and the flamingo poisons a drink:** the screen goes dark and says "Everybody close your eyes! Count to five out loud. No peeking!", then counts 1 to 5, one a second. Counting out loud is the cue to open (there's no sound), and the screen says "Open your eyes!" at five. In the dark, the flamingo paddles up to the bar, leans over, and a sparkle cloud of poison covers the **whole** bar. Eyes open on the sparkling cloud; the drinks visibly shuffle as it clears, and the flamingo floats back to the pool. Drinks can't be tapped until it's done. **The app never shows which drink was poisoned.** The shuffle is decoration only; the poisoned position is random. So a peek tells you nothing, and nobody can track the poisoned drink through the shuffle.
3. **Sipping:** the active player taps a drink.
   - **Safe:** a short sip animation (the glass tilts and the straw wiggles), then "Phew! Arthur's safe." The turn passes to the other player.
   - **Already sipped:** the message names whoever sipped it: "Arthur already sipped that one, try another." (or "Robert already sipped…" if the other player did). The player doesn't lose their turn.
   - **Poisoned:** the drink switches to its poisoned image (bubbling and fizzing over), then "Arthur got the poisoned drink! Blech!" The other player wins the round.
4. **Round result:** the winner's banner, confetti and balloons, and the score updates. A **Next round** button goes to step 1.

**Details**

- **A sipped drink shows its empty glass,** so everyone can see which drinks are gone. Tapping one shows a message and keeps the turn.
- **Drinks don't move during a round.** They shuffle only at the start, so remembering positions works.
- **The last drink:** if five safe sips happen, the sixth drink must be the poisoned one. The player still has to tap it, and the banner says "Only one drink left… gulp." **(default)**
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

- **Main game:** with N drinks and one poisoned, the poisoned drink is equally likely to be at any of the N positions in the sipping order. Each player owns N/2 of those positions, so **6 drinks gives exactly 50/50**. The number of drinks must stay even. With an odd number, the first sipper loses (N+1)/(2N) of the time: 60% with 5 drinks, 57% with 7.
- **There's no strategy.** Every unsipped drink is equally likely to be poisoned, so it doesn't matter which one you pick.
- **Rejected: one pick each, then reveal.** Each player's risk is 1/N, but with 6 drinks two out of three rounds would end with nobody poisoned.
- **Rejected: the poisoning happens in view, as a shell game, in the main rounds.** A player who tracks the shuffle perfectly never picks the poisoned drink. Players alternate, so whoever is forced to take the last drink always loses: with 6 drinks, that's the player who went second.
- **Starter switching doesn't change the odds** when the number of drinks is even. It's there so it feels fair.
- **How often someone wins 3–0:** each round is a coin flip, so a 3–0 for either player happens in 2 × (1/2)³ = **25%** of matches.

## 8. Celebration and copy

- Round wins and match wins get confetti and balloons (`js/effects.js` from Snack Picker, as is).
- The tone stays cartoonish: "Blech!", fizzing drinks, a smug flamingo. Nobody dies, and there are no skulls.
- Copy is short and friendly for kids and adults. Examples: "The flamingo is up to something…", "Phew! Arthur's safe.", "Arthur already sipped that one, try another.", "Arthur got the poisoned drink! Blech!", "Robert wins the round!"

## 9. Art

**Art direction:** based on Arthur's pool-bar lamp. Glossy, pearly resin miniatures, **lit from inside** like a night-light, with a soft glow coming through the clear glass and the water. The palette is pearly pink and white, aqua, and chrome. These are photo-realistic images made with the on-device pipeline (local FLUX.1-schnell, Apple Vision cutout, WebP), following Snack Picker's `tools/art/` and `docs/ART-SPEC.md`.

**Mood board notes (from the photos):** a scalloped canopy of alternating pearly pink and white panels with a little finial on top; a clear cylinder with a chrome pole; a round bar top with a chrome rim; the drinks as tiny clear-glass miniatures; aqua resin water with a crackled-ice texture; a glossy pearly pink flamingo float with a white face and a black-tipped beak.

**The lamp is a mood board, not something to copy.** The game gets its own canopy, bar and flamingo in the same spirit, not a lookalike of the product. **Don't commit the reference photos of the lamp.** The repo is public, and they were taken inside a home.

**Assets**

| Asset | Files | Notes |
|-------|-------|-------|
| Scene | `art/canopy.webp`, `art/bar.webp`, `art/pool.webp` | Three layers instead of one picture, so the canopy and pool can be cropped to fit short screens while the bar (with the drinks on it) keeps its size. No drinks and no flamingo in any of them. |
| Drinks | `art/drinks/<id>.webp` × 12 | Cutouts |
| Empty glasses | `art/drinks/<id>-empty.webp` × 12 | The same glass with nothing in it, shown once a drink is sipped. Generated with the drink's prompt rewritten as empty (the fruit cups as see-through glasses with the fruit's pattern, the coconut from above). |
| Poisoned drinks | `art/drinks/<id>-poison.webp` × 12 | A generated glowing purple-fizz cutout laid over each safe drink's rim (`tools/art/poison.py`), so the glass at the reveal is exactly the one the players saw. Not tinted with a colour filter, which looks fake on photos. |
| Flamingo | `art/flamingo-float.webp`, `art/flamingo-lean.webp`, `art/flamingo-smug.webp` | Inflatable pool flamingo: floating, leaning over the bar, and smug (shown when someone gets the poisoned drink) |
| App icons | SVG, 192, 512, 180 | The flamingo, or a drink with an umbrella |

**The twelve drinks** (all generic, with no brands, text or logos). Each round puts six different ones on the bar.

| id | Drink |
|----|-------|
| `pineapple` | Pineapple cup with a pink straw and an umbrella |
| `lime` | Green drink in a margarita glass with a sugared rim |
| `pink` | Pink drink in a hurricane glass with a lemon wheel |
| `blue` | Blue drink in a coupe with a cherry |
| `coconut` | Coconut cup with a paper umbrella |
| `sunset` | Orange-to-red highball with an orange slice |
| `watermelon` | Round glass with watermelon stripes, a green straw and a watermelon wedge |
| `strawberry` | Red smoothie in a tulip glass with whipped cream and a strawberry |
| `rainbow` | Rainbow-layered drink in a glass mug with an orange slice |
| `tea` | Iced tea in a tumbler with ice, a lemon wheel and mint |
| `cream` | Coconut cream drink in a goblet with a cherry and a pineapple wedge |
| `orange` | Orange juice in a rounded glass with a striped straw and an orange slice |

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
  drinks: ['blue', 'pineapple', 'lime', 'coconut', 'sunset', 'pink'], // id at each position after the shuffle
  poison: 3,              // position index; never rendered before it's revealed
  sipped: [null, null, null, null, null, null], // player index who sipped each position, or null
  starter: 0,             // player index
  turn: 0,                // whose turn it is
  shuffle: [[0, 4], [2, 5], ...], // swap list, for animation only
  loser: null             // player index once the poisoned drink is sipped
};

pickDrinks(rng) -> six different drink ids, in random order
newRound(rng, drinkIds, starter) -> round  // drinkIds from pickDrinks: a new mix each round
sip(round, position) -> { round, outcome: 'safe' | 'already' | 'poisoned' }
newMatch(rng, players) -> match            // random starter for round 1
recordRound(match, round) -> match         // updates the score, switches the starter, works out whether the match is over
```

- `shuffle` is a swap list that `app.js` animates. In the main game it's decoration, and `poison` is picked independently. Write the shuffle animator so it can be reused, because one bonus option (Flamingo Shuffle) needs a real, trackable shuffle.

### 10.2 Tests (`tests/*.test.js`, run with `node --test tests/*.test.js`)

- A safe sip switches the turn. An already-sipped drink keeps the turn and changes nothing. A poisoned sip sets `loser` and ends the round.
- The last-drink case: after five safe sips, the sixth position is the poisoned one.
- The starter switches A, B, A over three rounds. The match ends after exactly 3 rounds, with no ties.
- `poison` is always a valid position and is never a sipped one.
- **Fairness check:** simulate 100,000 rounds with random play and check the first sipper loses 50% of the time, ±1%.
- Every round has six different designs, and over many rounds each of the twelve shows up half the time.
- Loading an older saved shape upgrades it in `upgradeMatch`: saves from the lamp version with the first six drinks resume as they are; saves from the landscape versions (2026-12-06) keep the score, and a round in play starts over with new drinks and the same first sipper.

### 10.3 Saving and resuming

- Save on every state change and on `visibilitychange`. The saved round includes `poison`, so a resumed round keeps the same poisoned drink.
- Resume behind a **Keep playing** screen. If a save can't be resumed, start a new match and keep the players.
- If the app reloads during the flamingo's animation, resume straight into sipping behind **Keep playing** (the poison was already picked, so replaying the animation is skipped).
- `start()` sets `dataset.ready = '1'`, and the inline "Fix and reload" safety net is the same as Snack Picker's.

### 10.4 Preloading

- Preload the three scene layers, all 12 drink images and the flamingo poses before the first round, behind a short loading state with a 10-second cap. The poisoned images must be preloaded too, or the reveal pops in late.

## 11. Decisions log

| Date | Decision | Why |
|------|----------|-----|
| 2026-12-05 | Only the flamingo poisons a drink. Players never hide anything. | Arthur's design |
| 2026-12-05 | Players take turns sipping until someone gets the poisoned drink, like Snack Picker | One pick each leaves 2 out of 3 rounds with no loser when there are 6 drinks |
| 2026-12-05 | 6 drinks, 2 rows of 3; the count must stay even | An even count gives exactly 50/50. An odd count tilts against the first sipper (60/40 with 5 drinks). |
| 2026-12-05 | ~~Eyes closed while the flamingo poisons~~ (replaced below); the poisoned position is never shown, and the shuffle is decoration | A visible poisoning plus a trackable shuffle forces the last drink on the second player every time |
| 2026-12-05 | ~~Safe drinks look unchanged after a sip~~ (replaced 2026-12-12 by empty glasses); tapping one again shows a message and keeps the turn | The same feel as Snack Picker. Forgetting costs nothing but a message, so it doesn't change the odds |
| 2026-12-05 | Drinks keep their positions during a round | So remembering which drinks were sipped works |
| 2026-12-05 | The first sipper is random in round 1, then switches each round | It feels fair; the odds are unaffected |
| 2026-12-05 | 3 rounds, all played, with a running score and Play Again | Matches Snack Picker |
| 2026-12-05 | There will be a bonus game; which game and what unlocks it are still open | Arthur wants one |
| 2026-12-05 | Two players, portrait only, no sound | Frame-brief defaults |
| 2026-12-05 | The flamingo is an inflatable pool flamingo | It's in the lamp, and it's funnier and less dark than a real bird |
| 2026-12-05 | Photo-realistic AI art in the style of the lamp, made with the FLUX pipeline | Arthur's choice, and consistent with Snack Picker |
| 2026-12-05 | Poisoned drinks are separately generated images | A colour-filter tint looks fake on photos |
| 2026-12-05 | The lamp photos stay out of the repo | The repo is public, and the photos were taken inside a home |
| 2026-12-05 | Poisoned drinks fizz purple | The `lime` drink is already green. Confirmed by Robert. |
| 2026-12-05 | The player must still tap the last drink **(default)** | Drama |
| 2026-12-05 | ~~No eyes-closed step: everyone watches the flamingo poison the bar~~ (replaced 2026-12-06) | With eyes closed, nobody could see the "Open your eyes!" prompt, and the flamingo's animation played to no one. Watching leaks nothing, because the cloud covers the whole bar and the poisoned position is random. Odds stay exactly 50/50. |
| 2026-12-05 | "Already sipped" names whoever sipped it; the round stores who sipped each drink | "Arthur already sipped that one" is wrong when Robert sipped it |
| 2026-12-05 | The scene is three layers (canopy, bar, pool), not one picture | One picture can't line up with the drinks at both 812 and 548 tall |
| 2026-12-05 | On short screens the canopy and pool shrink; the drinks keep their size | Fixes a contradiction in the first draft of section 4 |
| 2026-12-05 | Poisoned images are the safe image with a generated purple fizz laid over the rim | Separately generated images wouldn't match, so the glass would change at the reveal. Image-to-image was tried first, but FLUX.1-schnell keeps the drink's colour from its first step, so the poison never showed. |
| 2026-12-05 | The flamingo reacts only to the poisoned sip in v1 (smug pose), not to safe sips | Every extra pose is another round of art fixes |
| 2026-12-06 | Everybody closes their eyes while the flamingo poisons: the screen goes dark, players count to five out loud, and "Open your eyes!" shows at five. Eyes open for the shuffle. | Arthur wants the close-your-eyes moment. Counting out loud fixes the cue problem from the 12-05 decision, and the dark screen makes peeking pointless. The odds don't change: the poison is picked independently of anything on screen, so it stays exactly 50/50. |
| 2026-12-06 | Tried and withdrawn 2026-12-12: a landscape eye-level bar where everyone watches the flamingo poison a drink and follows a real shuffle, first with six drinks of one design, then twelve drinks on two tiers | Robert put the game back to this lamp version and its pure-luck rules. Following the shuffle tilted rounds against the second sipper (PRD history, commits 83b8c43 to b65b7d7). |
| 2026-12-12 | Back to the lamp version (portrait, eyes closed, pure luck), with twelve drink designs: each round puts six different ones on the bar | Robert's call. Fairness is unchanged: the poison is still picked independently of the drinks and the shuffle, so six drinks stay exactly 50/50 whatever they look like. More kinds just make rounds look different. |
| 2026-12-12 | A sipped drink shows its empty glass (replaces "safe drinks look unchanged") | Robert's call. The odds don't change: an empty glass tells you only what everyone already saw, and tapping a sipped drink was already harmless. |
| 2026-12-12 | Bigger drinks (about 17% wider): neighbours overlap margin on margin, and only the middle of each picture takes taps | Robert asked for bigger drinks if they fit the bar. They still fit the bar's rim at 375×812 and 375×548. |

## 12. Open questions

1. **Which bonus game?** The options, with their fairness:
   - **Flamingo Shuffle** (Claude's recommendation): the flamingo poisons a drink in view and the drinks shuffle. Each player watches their own shuffle at the same speed and points to the poisoned drink. If both find it, or both miss, the next level is faster. You lose if you miss when the other player finds it. It's fair because both players play each level before anyone is compared. It's the only option that adds skill, and it reuses the shuffle animator.
   - **Double Trouble:** 8 drinks, 2 poisoned, and the first poisoned sip loses. **Not fair as is:** the first sipper loses 16 out of 28 ways the poisoned drinks can be placed (57%). It would need a deliberate handicap, such as the match winner sipping first, shown on screen.
   - **Beat the Clock:** 5 seconds to pick, or the flamingo picks a random drink for you. It's fair, but it's basically the main game with a timer.
2. **What unlocks the bonus?** A 3–0 sweep, like Snack Picker (25% of matches), or every match ends with one.
3. If it's Flamingo Shuffle: the starting speed, how much faster each level gets, and whether there's a limit if both players keep finding it. A suggested start: 5 swaps at 600ms, then +2 swaps and 15% faster each level, with a 200ms floor.
