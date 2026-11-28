# FEAST OR FLEE — A Turkey's Great Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Biggals12/turkey-run-game-01-v2/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Biggals12/turkey-run-game-01-v2/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A 3D turkey-escape lane runner built for the [make.fun turkey-run-game-01 bounty](https://make.fun/c/turkey-run-game-01).

Thanksgiving is at 6. Dinner is YOU. Wattle the turkey has 1500 metres of farmyard,
cornfield, barn, kitchen, feast hall and wildwood between him and freedom — with Farmer
Otis (and his tractor, and Cook Mabel's knife storm, and Chef Brisket's oven gauntlet)
right behind him.

## How to play

| Key | Action |
| --- | --- |
| ← → | Dodge between 3 lanes |
| SPACE | Jump (press again mid-air to flap) |
| ↓ | Duck under beams and knives — hold near a haystack to hide |
| SHIFT | Sprint on stamina (drains, refills when you run) |
| P | Pause · M mute · R restart · C change mode (title) |

Grab corn to push Otis back, golden corn for a bigger push, feathers for a shield,
cranberries to freeze Otis, and 12 relics across 6 legs — each one a real edge.
Clear legs to earn stars (18 max). Escape the wildwood to win, or keep running
endless.

## Modes

- **Classic** — the full escape: 6 legs, 3 bosses, 3 lives.
- **Stealth** — haystacks hide you longer; Otis searches harder.
- **Sprint** — faster world, corn worth double, Otis closes faster.

## Tech

- Three.js (vendored `game/vendor/three.min.js`, r128) — code-drawn low-poly art, no assets.
- Pure ES modules, zero network requests, offline. Procedural WebAudio music + SFX.
- Seeded RNG (`game/src/random.js`) — reproducible runs, posed screenshots.
- `?shot=title|chase|kitchen|escaped&seed=N` renders one posed screenshot frame.
- `?selftest=1` runs a headless autopilot sim and reports distance/score/lives.

## Run it

```bash
node serve.ts          # then open http://localhost:8080
```

## Files

```
game/index.html        entrypoint (WebGL canvas + 2D HUD overlay)
game/src/config.js     tuning, legs, bosses, relics, modes
game/src/world.js      pure simulation (no DOM, no rendering)
game/src/render3d.js   three.js scene, props, camera
game/src/turkey.js     Wattle the turkey (code-built model)
game/src/farmer.js     Farmer Otis (state-driven model)
game/src/overlay.js    HUD + title/pause/caught/escaped screens
game/src/audio.js      procedural WebAudio
game/src/input.js      keyboard / mouse / touch
game/src/shots.js      posed screenshot scenes
game/src/main.js       boot, loop, state machine, self-test
game/src/particles.js  feather / corn / dust particles
game/src/random.js     seeded mulberry32 RNG
main.ts                makefun entrypoint (stdlib only)
```

License: MIT.
