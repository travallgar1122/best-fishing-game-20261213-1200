# GOLDEN HOUR ANGLER

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/travallgar1122/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/travallgar1122/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

An original fishing game for the make.fun bounty
[best-fishing-game-20261213-1200](https://make.fun/bounty/best-fishing-game-20261213-1200).

One lake, one sunset. You have six minutes of light — dawn melting through
morning and golden hour into dusk and night — to score 1400 points and land
at least one rare-or-better fish. Pick one of three casting spots (Reed
Shallows, Open Water, Deep Drop-off) and a bait (worm, grub, and the spoon
and dusk fly you unlock in the shop); spot, bait, time of day and weather
all decide which of the lake's twelve species answers. Hold to charge the
cast and release to land inside your spot, wait through the nibbles, strike
on the red **!**, then play the tension bar: reel hard, but give line when
the fish surges or hear the snap. Every catch is weighed, scored, sold, and
logged; the coins upgrade your rod, line, reel, lure box and cooler between
casts. Somewhere in the drop-off at dusk, the Phantom Koi is waiting.

Everything is drawn with the 2D canvas — sky, sun path, pine ridges, the
dock, twelve procedural fish — and every sound is synthesised with WebAudio.
It uses no libraries, fonts, images or network requests.

## Controls

| Key | Action |
| --- | --- |
| 1 / 2 / 3 | pick a casting spot |
| Q / E | change bait |
| Hold Space | charge the cast, release to throw |
| Space on "!" | set the hook |
| Hold Space | reel — ease off when it surges |
| Tap Space | twitch the lure while you wait |
| S | tackle shop (1–5 or click to buy) |
| P | pause |
| M | mute |
| R | new day |

Mouse and touch work too: click the spot/bait chips or a spot band on the
water, then hold and release to cast and reel.

## Run it locally

Requires Node.js 22.18 or later.

```sh
node serve.ts            # then open http://localhost:8080
```

Build the hand-in (copies `game/` and `screenshots/`, writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game staged by its own autopilot
(`?shot=hook|cast|shop|end&seed=1`, see `shots.json`). A `?seed=` parameter
replays the same day.

## Layout

- `game/index.html` is the page; `game/src/` holds one ES module per job:
  `config`, `random`, `species`, `lake`, `cast`, `fight`, `shop`, `audio`,
  `render`, `hud`, `shots`, `main`.
- `main.ts` builds the hand-in, `serve.ts` is the local static server, and
  `vendor/makefun-game.ts` is the make.fun library (unchanged).

## License

MIT, see [LICENSE](LICENSE).
