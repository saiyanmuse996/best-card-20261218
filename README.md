# Emberfall — Duel of the Four Suits

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/saiyanmuse996/best-card-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/saiyanmuse996/best-card-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

**A three-lane card battler in a single browser tab.** Thirty-two original
cards across four suits — 🔥 Ember burns fast, 🌊 Tide heals and draws,
🌿 Thorn grows roots, ⭐ Star bends fate — five duelists on a ladder from a
street spark to the Sovereign of Suits, and a draft mode that deals you a
deck of your own making.

## How it plays

- Spend **crystals ◆** (one more each turn, up to ten) to summon creatures
  into the three lanes: **Ember Peaks**, **Tidewater**, **Thornwood**.
- Every card shows its **cost**, **⚔ attack** and **♥ health** at a glance,
  plus a keyword line: *Swift* strikes the turn it lands, *Guard* intercepts
  blows meant for its hero, *Grows* gains +1/+1 every turn.
- End your turn and every creature strikes across its lane — or the enemy
  hero if the lane stands empty. Then the duelist answers with a deck built
  from their own two suits and a brain that trades, guards and goes face.
- Spells scorch lanes, rain embers, heal, draw and bloom. An empty deck
  bites back with fatigue. First hero to fall loses.
- **Campaign ladder** — five bosses (24♥ to 42♥), unlocked one by one,
  progress kept between visits. **Draft mode** — pick 1 of 3, twelve times,
  two copies each, then duel with the deck you built.
- Keyboard and mouse: **1–7** pick a card, **Q/W/E** choose a lane,
  **Space** ends the turn, **Esc** deselects. WebAudio sound, animated ember
  table, damage floaters, a running duel log — no files, no network.

## Run it

Static files only: serve `game/` with any HTTP server (or `node serve.ts`)
and open it in a desktop browser. `main.ts` (Node 22) hands the entry in:
it copies `game/` and `screenshots/` to `/output` and writes the dossier
with the vendored make.fun library.

## Layout

- `game/index.html` — table, title and end screens, all styling
- `game/src/cards.js` — the 32-card pool, four suits, five bosses, decks
- `game/src/main.js` — rules engine, boss AI, rendering, sound, draft
- `screenshots/` — cover duel, title screen, victory, defeat (real renders)
