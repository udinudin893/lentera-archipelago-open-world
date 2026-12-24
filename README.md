# Lentera Archipelago — Lantern Courier of the Nine Isles

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/udinudin893/lentera-archipelago-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/udinudin893/lentera-archipelago-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An original open-world courier game for the [make.fun](https://make.fun) best open world game bounty.
You are the lantern courier of the Nine Isles: walk the roads and plank bridges, board the wind-cart,
sail the golden skiff between isles, and deliver eight parcels between nine named landmarks —
Saltwind Harbor, Brine Market, Emberlight Lighthouse, Willow Shrine, Copper Mill, Reed Village,
Star Observatory, Mist Chapel and the Sunken Bell Tower. Follow the golden route on the minimap or
the full parchment map (M), gather 24 lantern shards, and ring the sunken bell.

## Play

Static files, no build step, no network: serve `game/` with any static server, or run

```sh
node serve.ts        # then open http://localhost:8080
```

Controls: WASD/arrows walk · Shift sprint · E board cart/skiff, collect and deliver ·
M full map (click a landmark to pin it) · H help · P pause · N mute · hold mouse to steer.
A full day-night cycle turns over the isles; your lantern lights the night roads.

## Layout

- `game/` — the playable game (`index.html`, `style.css`, `src/` modules split by job:
  world data, world rendering, actors, HUD/map, audio, main loop)
- `screenshots/` — four real browser renders of the game (cover first)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output` and writes
  `dossier.json` via the kit's vendored `vendor/makefun-game.ts` (unchanged)
- `shots.json` — the screenshot stagings (`?shot=cover|map|harbor|night`)

MIT licensed. All art, names and sounds are original and drawn in code.
