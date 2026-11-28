# Wattle on the Run — The Great Turkey Breakout

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Aritoys89/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Aritoys89/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

An original turkey escape game, built for the [make.fun turkey-run-game-01 bounty](https://make.fun/bounty/turkey-run-game-01). Thanksgiving is coming, the oven is hot and the carving knife is sharp — and Wattle the turkey has other plans.

![Title screen](screenshots/1-title.jpg)

## The game

A three-lane endless runner with a finish line. You are Wattle, sprinting 1,500 m across the farm to the gate of Freedom Woods, with Farmer Hank — carving knife in hand — running you down from behind.

- **Three stages** that grow meaner as you run: the Farmyard (hay bales, fences), the Orchard (the first thrown knives), and the Kitchen Yard (glowing ovens under the farmhouse's "TURKEY DINNER" sign).
- **Dodge or jump**: hop hay bales and fences, change lanes to avoid ovens that are far too tall to jump, and watch for carving knives thrown at head height — only a lane change, or the very top of a jump, saves you.
- **The farmer is a real chase**: he reads your lane a beat late, creeps closer all run long, and surges forward every time you stumble. If his hand reaches your tail feathers, it's dinner. A HUD meter shows how close he is; when it flashes, he's on your tail.
- **Snacks and bonuses**: corn is +10 (some of it tossed in the air — jump for it), pumpkins are +25 and make the farmer slip, and clearing a danger by a feather earns a "CLOSE! +5" near-miss bonus.
- **Three hearts**, a score, a distance-and-progress HUD, and two endings: burst through the gate into Freedom Woods, or get caught — both with your stats and a one-key restart.
- **Juice**: parallax farm scenery, screen shake, feather bursts, dust, floating score popups, and a full synthesized WebAudio soundtrack and effects — no audio files, no images, no network. Every sprite is drawn in code at run time.

## Controls

| Input | Action |
| --- | --- |
| ↑ / W, ↓ / S | Change lane |
| Space / → / D / click | Jump (also starts and restarts) |
| Enter | Start / restart |
| M | Sound on/off |

## Play it locally

Node 22, no build step, no dependencies:

```sh
node serve.ts            # then open http://localhost:8080
```

The game is the static site in `game/` — `game/index.html` opens in a desktop browser and plays fully offline.

## Screenshots

| | |
| --- | --- |
| ![A run in the farmyard](screenshots/2-play.jpg) | ![The kitchen yard](screenshots/3-kitchen.jpg) |
| ![Caught](screenshots/4-caught.jpg) | |

The screenshots are real renders of the game's own code, staged deterministically by `game/src/shots.js` (open the game with `?shot=play&seed=7` and friends to see the scenes).

## How it is put together

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/src/config.js` — every tuning number and the autumn palette.
- `game/src/world.js` — the simulation: spawning, physics, collisions, the farmer, scoring.
- `game/src/render.js` — all canvas art: sky, farm, turkey, farmer, obstacles, HUD, screens.
- `game/src/audio.js` — synthesized WebAudio effects and the running folk loop.
- `game/src/input.js` — keyboard and mouse.
- `game/src/random.js` — the seeded generator that makes screenshot scenes reproducible.
- `game/src/shots.js` — the deterministic screenshot scenes.
- `game/src/main.js` — boot, the main loop, and the wiring between them.

## License

MIT — see `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?ref=k7c6ejze&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
