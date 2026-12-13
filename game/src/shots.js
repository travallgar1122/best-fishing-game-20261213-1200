// Screenshot autopilot: ?shot=hook|cast|shop|end&seed=1 stages a real,
// representative moment of play — same state, same renderer, no mock-ups.
// The day clock freezes so the frame is stable while it is captured.

import { WATER_Y } from './config.js';
import { Fight } from './fight.js';
import { LureFlight } from './cast.js';
import { speciesById } from './species.js';

function fakeCatch(speciesId, kg, cm, score, coins, sizeT = 0.7) {
  return {
    fish: { species: speciesById(speciesId), kg, cm, trophy: sizeT > 0.93, sizeT },
    score,
    coins,
    isNewSpecies: false,
  };
}

function seedLedger(state) {
  state.catches = [
    fakeCatch('sunperch', 0.32, 26, 44, 7, 0.62),
    fakeCatch('mirrorcarp', 2.41, 88, 138, 20, 0.55),
    fakeCatch('embertrout', 1.18, 63, 318, 46, 0.71),
    fakeCatch('reedpike', 1.86, 92, 176, 24, 0.66),
    fakeCatch('crownbass', 3.92, 132, 742, 112, 0.84),
  ];
  state.collection = new Set(state.catches.map((c) => c.fish.species.id));
  state.score = state.catches.reduce((sum, c) => sum + c.score, 0);
  state.coinsEarned = state.catches.reduce((sum, c) => sum + c.coins, 0);
  state.coins = 25 + state.coinsEarned;
  state.totalKg = state.catches.reduce((sum, c) => sum + c.fish.kg, 0);
  state.rareCount = 2;
  state.biggest = state.catches[4];
}

export function applyShot(state, shot, fx) {
  state.frozen = true;
  seedLedger(state);

  if (shot === 'hook') {
    // Cover: golden hour, a Crown Bass at the surface on a singing line.
    state.mode = 'fight';
    state.dayProgress = 0.64;
    state.phaseName = 'Golden Hour';
    state.timeLeft = 130;
    state.spotId = 'open';
    state.baitId = 'spoon';
    state.unlockedBaits = ['worm', 'grub', 'spoon'];
    state.gear = { rod: 2, line: 1, reel: 1, lurebox: 1, cooler: 1 };
    const fish = { species: speciesById('crownbass'), kg: 4.35, cm: 141, trophy: false, sizeT: 0.9 };
    state.fight = new Fight(state.rng, fish, 905, state.gear);
    state.fight.x = 898;
    state.fight.y = WATER_Y + 34;
    state.fight.distance = 38;
    state.fight.tension = 96;
    state.fight.stamina = state.fight.maxStamina * 0.46;
    state.fight.surge = { dir: 1, left: 0.8, power: 1.35 };
    state.lure = { x: 898, y: WATER_Y + 20 };
    fx.spawnSplash(898, true);
    fx.spawnSplash(846, false);
    fx.spawnSparkles(898, WATER_Y - 40, '#ffd166');
  } else if (shot === 'cast') {
    // The throw itself: power near the drop-off band, lure mid-flight.
    state.mode = 'casting';
    state.dayProgress = 0.58;
    state.phaseName = 'Golden Hour';
    state.timeLeft = 151;
    state.spotId = 'deep';
    state.baitId = 'fly';
    state.unlockedBaits = ['worm', 'grub', 'spoon', 'fly'];
    state.gear = { rod: 1, line: 1, reel: 0, lurebox: 2, cooler: 0 };
    state.power.value = 84;
    state.flight = new LureFlight(1068, 84);
    state.flight.t = 0.85;
    state.flight.update(0);
    state.lure = { x: state.flight.x, y: state.flight.y };
    fx.spawnSparkles(state.lure.x - 26, state.lure.y + 8, '#ffe9a3');
    state.toast = 'Casting to the Deep Drop-off…';
    state.toastLeft = 99;
  } else if (shot === 'shop') {
    state.mode = 'idle';
    state.shopOpen = true;
    state.dayProgress = 0.7;
    state.phaseName = 'Dusk';
    state.timeLeft = 108;
    state.gear = { rod: 2, line: 2, reel: 1, lurebox: 1, cooler: 1 };
    state.unlockedBaits = ['worm', 'grub', 'spoon'];
    state.coins = 186;
    state.baitId = 'spoon';
    state.spotId = 'deep';
  } else if (shot === 'end') {
    state.mode = 'end';
    state.dayProgress = 0.99;
    state.phaseName = 'Night';
    state.timeLeft = 0;
    state.catches.push(
      fakeCatch('mooncat', 5.12, 139, 468, 67, 0.78),
      fakeCatch('lanternperch', 0.94, 54, 356, 51, 0.72),
      fakeCatch('phantomkoi', 6.48, 162, 1680, 308, 0.88),
    );
    state.collection = new Set(state.catches.map((c) => c.fish.species.id));
    state.score = state.catches.reduce((sum, c) => sum + c.score, 0);
    state.coinsEarned = state.catches.reduce((sum, c) => sum + c.coins, 0);
    state.coins = 25 + state.coinsEarned - 320;
    state.totalKg = state.catches.reduce((sum, c) => sum + c.fish.kg, 0);
    state.rareCount = 5;
    state.biggest = state.catches[state.catches.length - 1];
    state.snapped = 2;
    state.missed = 3;
    state.grade = 'S';
  } else if (shot === 'start') {
    state.mode = 'start';
    state.dayProgress = 0.62;
    state.phaseName = 'Golden Hour';
    state.catches = [];
    state.collection = new Set();
    state.score = 0;
    state.coins = 25;
    state.totalKg = 0;
    state.rareCount = 0;
  }
}
