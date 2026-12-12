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
| **Plays in** | any browser, portrait; installs to the home screen; works offline after the first visit |
| **A match** | 3 rounds, a few minutes |
| **No** | ads, accounts, tracking, sound or downloads |

## What it is

A pool flamingo sneaks up to a swim-up bar and poisons one of six tropical drinks while everyone has their eyes closed. There are twelve kinds, and each round brings a new mix. Players take turns sipping. Whoever gets the poisoned drink loses the round ("Blech!"). It's pure luck and exactly 50/50, so a younger player and a grown-up are evenly matched.

The look is glossy little resin miniatures that glow from inside, like a night-light: a pink-and-white striped umbrella, a pearly round bar, aqua pool water and a pink inflatable flamingo.

## The card

Match Snack Picker's card: four art tiles, title, two short sentences, pills, "Play →".

**Title:** Poison Drink

**Description:**

> A sneaky flamingo poisoned one of the drinks. Take turns sipping, and don't get the poisoned one.

(Snack Picker's description is two lines; this is about the same length.)

**Pills:** 2 players · One phone · Works offline

**Art tiles** (all 360 × 360 WebP with transparency except the flamingo, which is 480 × 480; copy them into `assets/poison-drink/`):

| Tile | File in the game repo | Why |
|------|----------------------|-----|
| 1 | `art/flamingo-float.webp` | The villain, and the game's face |
| 2 | `art/drinks/pineapple.webp` | Reads as "tropical drink" at a glance |
| 3 | `art/drinks/blue.webp` | Colour contrast with the pink |
| 4 | `art/drinks/lime-poison.webp` | The payoff: the purple fizz says what the game is about |

All the art is AI-generated on Robert's Mac (FLUX.1-schnell, Apache-2.0), unbranded, and cleared for the public site. If the card needs one square image instead, use `icons/icon-512.png` (the flamingo on a pink-and-aqua gradient).

**Link:** the whole card links to https://poisondrink.justrandomgames.com/ in the same tab, like Snack Picker's.

## Tone

- Playful, short and plain, written for a kid to read. The same voice as Snack Picker's card and the site's hero ("Small games, just for fun").
- The poison is cartoon poison: purple fizz and "Blech!". **Don't** use skulls, "deadly", "toxic", death, or anything that sounds like alcohol or drinking games. The drinks are tropical drinks or mocktails, never cocktails or shots.
- Say "flamingo", never a brand or a mascot's name.

## Longer copy, if a page or post ever needs it

> **Poison Drink.** Six tropical drinks sit on a swim-up pool bar, a new mix of twelve kinds every round. Everybody closes their eyes and counts to five, and while you can't see, a sneaky pool flamingo paddles up and poisons one of them. Open your eyes, watch the drinks shuffle, then take turns sipping. Sip the poisoned one and it fizzes purple: blech, you lose the round. Best of three. Two players, one phone, no ads, no accounts, works offline.

## For the registry

- **Project:** Poison Drink, a Just Random Games game
- **Owner:** Arthur · **Product lead:** Robert
- **Status:** v1 built and live
- **Current focus:** the first family playtest, then choosing the bonus game (open questions 1–3 in `docs/PRD.md`)
- **PRD:** `~/Desktop/Code/poison-drink/docs/PRD.md`
