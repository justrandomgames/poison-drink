# Poison Drink: marketing brief for the website

For the session that manages www.justrandomgames.com (`~/Desktop/Code/justrandomgames`) and the project registry. This covers the game's card on the home page and its registry entry. The game repo doesn't touch the website.

## The facts

| | |
|---|---|
| **Name** | Poison Drink |
| **URL** | https://poisondrink.justrandomgames.com/ |
| **Repo** | `justrandomgames/poison-drink` (public), local `~/Desktop/Code/poison-drink` |
| **Designer and owner** | Arthur |
| **Product lead** | Robert |
| **Players** | 2, passing one phone |
| **Plays in** | any browser, with the phone held sideways; installs to the home screen; works offline after the first visit |
| **A match** | 3 rounds, a few minutes |
| **No** | ads, accounts, tracking, sound or downloads |

## What it is

You're floating in the pool at a swim-up bar. Twelve tropical drinks sit on a two-tier bar, four each of three kinds. A pool flamingo sneaks up and poisons one of them right in front of you, then the drinks shuffle, fast. Players take turns sipping, trying to avoid the one they followed. Whoever gets the poisoned drink loses the round ("Blech!"). Sharp eyes help, but the shuffle is quick enough that a younger player and a grown-up are well matched.

The look is glossy little resin miniatures that glow from inside, like a night-light: a pink-and-white striped umbrella overhead, a two-tier bamboo bar glowing in the sunset, aqua pool water and a pink inflatable flamingo.

## The card

Match Snack Picker's card: four art tiles, title, two short sentences, pills, "Play →".

**Title:** Poison Drink

**Description:**

> A sneaky flamingo poisons one drink, then shuffles them all. Follow it, take turns sipping, and don't get the poisoned one.

(Snack Picker's description is two lines; this is about the same length.)

**Pills:** 2 players · One phone · Works offline

(The game is played with the phone sideways. That doesn't need a pill; the game asks players to turn the phone.)

**Art tiles** (all 360 × 360 WebP with transparency except the flamingo, which is 480 × 480; copy them into `assets/poison-drink/`):

| Tile | File in the game repo | Why |
|------|----------------------|-----|
| 1 | `art/flamingo-float.webp` | The villain, and the game's face |
| 2 | `art/drinks/pineapple.webp` | Reads as "tropical drink" at a glance |
| 3 | `art/drinks/lime.webp` | A second kind: each round mixes three |
| 4 | `art/drinks/pineapple-poison.webp` | The payoff: the same drink with the purple fizz says what the game is about |

All the art is AI-generated on Robert's Mac (FLUX.1-schnell, Apache-2.0), unbranded, and cleared for the public site. If the card needs one square image instead, use `icons/icon-512.png` (the flamingo on a pink-and-aqua gradient).

**Link:** the whole card links to https://poisondrink.justrandomgames.com/ in the same tab, like Snack Picker's.

## Tone

- Playful, short and plain, written for a kid to read. The same voice as Snack Picker's card and the site's hero ("Small games, just for fun").
- The poison is cartoon poison: purple fizz and "Blech!". **Don't** use skulls, "deadly", "toxic", death, or anything that sounds like alcohol or drinking games. The drinks are tropical drinks or mocktails, never cocktails or shots.
- Say "flamingo", never a brand or a mascot's name.

## Longer copy, if a page or post ever needs it

> **Poison Drink.** Twelve tropical drinks sit on a two-tier swim-up pool bar, four each of three kinds. A sneaky pool flamingo paddles up and poisons one of them while you watch, then the drinks shuffle, faster and faster. Keep your eye on it, because it looks just like three others! Take turns sipping, and if you sip the poisoned one it fizzes purple: blech, you lose the round. Best of three. Two players, one phone, no ads, no accounts, works offline.

## For the registry

- **Project:** Poison Drink, a Just Random Games game
- **Owner:** Arthur · **Product lead:** Robert
- **Status:** v1 built and live
- **Current focus:** the first family playtest, then choosing the bonus game (open questions 1–3 in `docs/PRD.md`)
- **PRD:** `~/Desktop/Code/poison-drink/docs/PRD.md`
