// GOLDEN HOUR ANGLER — the day's conductor. Owns the state machine
// (start → idle → charging → casting → waiting → fight → caught → end),
// input, particles, and the frame loop. Everything else is a module.

import { BAITS, DAY_SECONDS, SPOTS, TARGET_RARE, TARGET_SCORE, VIEW, WATER_Y, phaseAt, spotById } from './config.js';
import { Rng, clamp, seedFromUrl } from './random.js';
import { SPECIES, fishValue, rollFish, speciesWeights } from './species.js';
import { WeatherClock, makeAmbientFish, phaseName, updateAmbientFish } from './lake.js';
import { BiteSequence, LureFlight, PowerMeter, castLandingX, landingReport } from './cast.js';
import { Fight } from './fight.js';
import { buyUpgrade, coolerBonus } from './shop.js';
import { LakeAudio } from './audio.js';
import { drawBobber, drawFish, drawLine, drawLure, drawParticles, drawScene } from './render.js';
import { drawCatchCard, drawEndCard, drawHud, drawPauseCard, drawShop, drawStartCard } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.width = VIEW.w;
  canvas.height = VIEW.h;
  canvas.style.width = `${Math.floor(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const audio = new LakeAudio();
let state = null;
let elapsed = 0;
let lastFrame = performance.now();

function newDay(seed) {
  const rng = new Rng(seed);
  const s = {
    seed,
    rng,
    mode: 'start',
    frozen: false,
    paused: false,
    shopOpen: false,
    shopButtons: [],
    timeLeft: DAY_SECONDS,
    dayProgress: 0.06,
    phaseName: 'Dawn',
    weatherClock: new WeatherClock(rng),
    weather: null,
    score: 0,
    coins: 25,
    coinsEarned: 0,
    catches: [],
    collection: new Set(),
    rareCount: 0,
    totalKg: 0,
    biggest: null,
    snapped: 0,
    missed: 0,
    spotId: 'open',
    baitId: 'worm',
    unlockedBaits: ['worm', 'grub'],
    gear: { rod: 0, line: 0, reel: 0, lurebox: 0, cooler: 0 },
    power: new PowerMeter(),
    flight: null,
    lure: { x: 348, y: 300 },
    bite: null,
    fight: null,
    landedSpot: null,
    lastCatch: null,
    catchTimer: 0,
    holding: false,
    toast: '',
    toastLeft: 0,
    particles: [],
    ambient: makeAmbientFish(rng, SPECIES),
    grade: 'C',
    creakTimer: 0,
    birdTimer: 6,
  };
  s.weather = s.weatherClock.current;
  return s;
}

function toast(message, seconds = 2.6) {
  state.toast = message;
  state.toastLeft = seconds;
  statusEl.textContent = message;
}

function spawnSplash(x, big = false) {
  const n = big ? 42 : 22;
  for (let i = 0; i < n; i++) {
    const angle = -Math.PI / 2 + state.rng.range(-0.85, 0.85);
    const speed = state.rng.range(60, big ? 300 : 190);
    state.particles.push({
      kind: 'drop', x, y: WATER_Y + 2,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      r: state.rng.range(1.6, 3.6), life: 0, maxLife: state.rng.range(0.4, 0.85),
    });
  }
  for (let i = 0; i < 3; i++) {
    state.particles.push({
      kind: 'ring', x, y: WATER_Y + 4, r: 8 + i * 16,
      vx: 0, vy: 0, grow: 46 + i * 14, life: 0, maxLife: 1.15,
    });
  }
}

function spawnSparkles(x, y, color) {
  for (let i = 0; i < 26; i++) {
    const angle = state.rng.range(0, Math.PI * 2);
    const speed = state.rng.range(30, 150);
    state.particles.push({
      kind: 'spark', x, y, color,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60,
      r: state.rng.range(1.8, 3.4), life: 0, maxLife: state.rng.range(0.5, 1.1),
    });
  }
}

function updateParticles(dt) {
  for (const p of state.particles) {
    p.life += dt;
    if (p.kind === 'ring') {
      p.r += p.grow * dt;
    } else {
      p.vy += (p.kind === 'drop' ? 640 : 190) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }
  state.particles = state.particles.filter((p) => p.life < p.maxLife);
}

// --- The cast → wait → hook → fight loop -----------------------------------

function beginCharge() {
  state.mode = 'charging';
  state.power.reset();
  state.power.speed = 118;
}

function releaseCast() {
  const power = state.power.value;
  const targetX = castLandingX(power, state.gear.rod);
  state.flight = new LureFlight(targetX, power);
  state.mode = 'casting';
  audio.castWhoosh(power);
}

function lureLanded() {
  const x = state.flight.targetX;
  state.lure = { x, y: WATER_Y };
  const report = landingReport(x, state.spotId);
  state.landedSpot = report.landed;
  spawnSplash(x, false);
  audio.splash(false);
  updateAmbientFish(state.ambient, 0.001, elapsed, x);

  const bait = BAITS.find((b) => b.id === state.baitId);
  const phase = phaseAt(state.dayProgress);
  const species = state.rng.weighted(speciesWeights({
    spotId: report.landed.id,
    baitId: state.baitId,
    phaseId: phase.id,
    weatherId: state.weather.id,
    inSpot: report.inSpot,
  }));
  const fish = rollFish(state.rng, species);
  const attraction = bait.attraction * state.weather.biteMul * (report.inSpot ? 1.5 : 0.8);
  state.bite = new BiteSequence(state.rng, fish, {
    attraction,
    biteWindow: bait.biteWindow,
  });
  state.mode = 'waiting';
  toast(report.inSpot
    ? `Perfect cast into ${report.landed.name}!`
    : `Landed in ${report.landed.name}${report.landed.id !== state.spotId ? ' — not your spot' : ''}.`, 2.2);
}

function setHook() {
  const fish = state.bite.fish;
  state.fight = new Fight(state.rng, fish, state.lure.x, state.gear);
  state.bite = null;
  state.mode = 'fight';
  audio.hookSet();
  spawnSplash(state.lure.x, true);
  toast(`Hooked a ${fish.species.name}!`, 1.8);
}

function scareFish(reason) {
  state.bite = null;
  state.mode = 'idle';
  state.missed += 1;
  toast(reason, 2.4);
}

function landFish() {
  const fish = state.fight.fish;
  const value = fishValue(fish);
  const coins = Math.round(value.coins * coolerBonus(state.gear));
  const isNew = !state.collection.has(fish.species.id);
  const record = { fish, score: value.score, coins, isNewSpecies: isNew };
  state.catches.push(record);
  state.collection.add(fish.species.id);
  state.score += value.score;
  state.coins += coins;
  state.coinsEarned += coins;
  state.totalKg += fish.kg;
  if (['rare', 'epic', 'legendary'].includes(fish.species.rarity)) state.rareCount += 1;
  if (!state.biggest || fish.kg > state.biggest.fish.kg) state.biggest = record;
  state.lastCatch = record;
  state.fight = null;
  state.mode = 'caught';
  state.catchTimer = 4.2;
  spawnSplash(392, true);
  spawnSparkles(430, WATER_Y - 90, fish.species.rarity === 'legendary' ? '#ffd700' : '#ffd166');
  audio.landedFanfare(['rare', 'epic', 'legendary'].includes(fish.species.rarity));
  setTimeout(() => audio.coin(), 420);
  statusEl.textContent = `Caught a ${fish.species.name}, ${fish.kg.toFixed(2)} kilograms, worth ${coins} coins.`;
}

function fightEnded(kind) {
  const name = state.fight.fish.species.name;
  state.fight = null;
  state.mode = 'idle';
  if (kind === 'snapped') {
    state.snapped += 1;
    audio.snap();
    toast(`💥 The line snapped! The ${name} keeps your ${baitLabel()}.`, 3);
  } else {
    state.missed += 1;
    toast(`The ${name} shook free at the last moment…`, 2.8);
  }
}

function baitLabel() {
  return BAITS.find((b) => b.id === state.baitId)?.name.toLowerCase() ?? 'bait';
}

function endDay() {
  state.mode = 'end';
  const ratio = state.score / TARGET_SCORE;
  state.grade = ratio >= 1.6 && state.rareCount >= 3 ? 'S'
    : ratio >= 1 && state.rareCount >= TARGET_RARE ? 'A'
      : ratio >= 0.65 ? 'B' : 'C';
  statusEl.textContent = `Day over. Score ${state.score}, ${state.catches.length} fish, grade ${state.grade}.`;
}

// --- Update ------------------------------------------------------------------

function update(dt) {
  elapsed += dt;
  updateParticles(dt);
  updateAmbientFish(state.ambient, dt, elapsed, null);
  if (state.toastLeft > 0) state.toastLeft -= dt;
  if (state.frozen || state.paused || state.shopOpen) return;

  const playing = ['idle', 'charging', 'casting', 'waiting', 'fight', 'caught'].includes(state.mode);
  if (playing) {
    state.timeLeft -= dt;
    state.dayProgress = clamp(1 - state.timeLeft / DAY_SECONDS, 0, 1);
    state.phaseName = phaseName(state.dayProgress);
    const changed = state.weatherClock.update(dt, state.mode !== 'fight');
    if (changed) {
      state.weather = changed;
      toast(`${changed.icon} Weather: ${changed.name}. ${changed.blurb}`, 3.2);
    }
    if (state.timeLeft <= 0 && state.mode !== 'fight' && state.mode !== 'caught') {
      state.timeLeft = 0;
      endDay();
      return;
    }
  }

  if (state.mode === 'charging') {
    state.power.update(dt);
    state.lure = { x: 348 - state.power.value * 0.5, y: 300 + state.power.value * 0.4 };
  } else if (state.mode === 'casting' && state.flight) {
    const done = state.flight.update(dt);
    state.lure = { x: state.flight.x, y: state.flight.y };
    state.particles.push({
      kind: 'spark', x: state.lure.x, y: state.lure.y, color: '#ffe9a3',
      vx: 0, vy: 12, r: 2.6, life: 0, maxLife: 0.42,
    });
    if (done) lureLanded();
  } else if (state.mode === 'waiting' && state.bite) {
    // Breeze and rain push the bobber; the fish follows the lure.
    state.lure.x = clamp(state.lure.x + state.weather.drift * dt, 400, 1252);
    state.lure.y = WATER_Y;
    for (const ev of state.bite.update(dt)) {
      if (ev === 'nibble' || ev === 'first-nibble') audio.nibble();
      else if (ev === 'bite') audio.biteAlarm();
      else if (ev === 'missed') scareFish('Too slow — it spat the bait and vanished.');
      else if (ev === 'spooked') scareFish('Spooked! Twitching on a nibble is a gamble.');
    }
  } else if (state.mode === 'fight' && state.fight) {
    const events = state.fight.update(dt, state.holding);
    for (const ev of events) {
      if (ev === 'reel-click') audio.reelClick();
      else if (ev === 'surge') spawnSplash(state.fight.x, true);
      else if (ev === 'jump') { spawnSplash(state.fight.x, true); audio.splash(true); }
      else if (ev === 'landed') landFish();
      else if (ev === 'snapped') fightEnded('snapped');
      else if (ev === 'escaped') fightEnded('escaped');
    }
    if (state.fight && state.fight.tensionFrac > 0.72) {
      state.creakTimer -= dt;
      if (state.creakTimer <= 0) {
        state.creakTimer = 0.34;
        audio.tensionCreak(state.fight.tensionFrac);
      }
    }
    if (state.mode === 'fight' && state.fight && Math.random() < dt * 2.2) {
      spawnSplash(state.fight.x + state.rng.range(-30, 30), false);
    }
  } else if (state.mode === 'caught') {
    state.catchTimer -= dt;
    if (state.catchTimer <= 0) dismissCatch();
  }

  // Occasional birdsong in daylight.
  state.birdTimer -= dt;
  if (state.birdTimer <= 0) {
    state.birdTimer = state.rng.range(5, 13);
    if (state.dayProgress < 0.85 && audio.ctx) audio.birdChirp();
  }
}

function dismissCatch() {
  if (state.timeLeft <= 0) {
    endDay();
    return;
  }
  state.mode = 'idle';
  state.lastCatch = null;
}

// --- Render ------------------------------------------------------------------

function render() {
  drawScene(ctx, state, elapsed);

  if (state.mode === 'casting' || state.mode === 'charging') {
    drawLine(ctx, state, state.lure.x, state.lure.y);
    drawLure(ctx, state.lure.x, state.lure.y, state.baitId, elapsed);
  } else if (state.mode === 'waiting' && state.bite) {
    const fish = state.bite.fish;
    const approach = state.bite.stage === 'approach'
      ? clamp(1 - state.bite.approachLeft / 4, 0, 1)
      : 1;
    const fx = state.lure.x + (1 - approach) * 190;
    const fy = WATER_Y + 64 - approach * 30 + Math.sin(elapsed * 2.2) * 4;
    ctx.save();
    ctx.globalAlpha = 0.55 + approach * 0.45;
    drawFish(ctx, fish.species, fx, fy, 54 + fish.sizeT * 40, -1, elapsed * 6.5, 0);
    ctx.restore();
    drawLine(ctx, state, state.lure.x, state.lure.y);
    const bobY = drawBobber(ctx, state.lure.x, WATER_Y, state.bite.nibbleDip, elapsed);
    drawLure(ctx, state.lure.x, bobY + 26, state.baitId, elapsed);
  } else if (state.mode === 'fight' && state.fight) {
    const f = state.fight;
    const leap = f.jump > 0 ? Math.sin(f.jump * Math.PI) * 86 : 0;
    const fy = f.y - leap;
    const nearSurface = fy < WATER_Y + 60;
    if (nearSurface || leap > 0) spawnFightSpray(f.x);
    drawFish(ctx, f.fish.species, f.x, fy, 58 + f.fish.sizeT * 54, f.surge && f.surge.dir > 0 ? 1 : -1, elapsed * 11, leap > 20 ? 0.5 : 0);
    drawLine(ctx, state, f.x + (f.surge && f.surge.dir > 0 ? -34 : 34), fy - 6);
    if (f.surgeWarn > 0) {
      ctx.save();
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd166';
      ctx.shadowColor = 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = 5;
      ctx.fillText('…', f.x, fy - 74);
      ctx.restore();
    }
  } else if (state.mode === 'idle' || state.mode === 'start') {
    drawLine(ctx, state, 392, WATER_Y - 6);
    drawBobber(ctx, 392, WATER_Y, 0, elapsed);
  }

  drawParticles(ctx, state.particles);
  drawHud(ctx, state, elapsed);
  if (state.mode === 'start') drawStartCard(ctx, state, elapsed);
  if (state.mode === 'caught') drawCatchCard(ctx, state, elapsed);
  if (state.shopOpen) drawShop(ctx, state);
  if (state.mode === 'end') drawEndCard(ctx, state, elapsed);
  if (state.paused) drawPauseCard(ctx);
}

let sprayAcc = 0;
function spawnFightSpray(x) {
  sprayAcc += 1;
  if (sprayAcc % 4 !== 0) return;
  state.particles.push({
    kind: 'drop', x: x + (Math.random() - 0.5) * 70, y: WATER_Y,
    vx: (Math.random() - 0.5) * 130, vy: -Math.random() * 190 - 50,
    r: 1.8 + Math.random() * 2.2, life: 0, maxLife: 0.55,
  });
}

// --- Input -------------------------------------------------------------------

function pressAction() {
  audio.ensure();
  if (state.shopOpen || state.paused) return;
  if (state.mode === 'start') {
    state.mode = 'idle';
    toast('Pick a spot, hold SPACE, and cast into the light.', 3);
  } else if (state.mode === 'idle') {
    beginCharge();
  } else if (state.mode === 'waiting' && state.bite) {
    if (state.bite.biting) setHook();
    else {
      const result = state.bite.twitch();
      if (result === 'spooked') scareFish('Spooked! Twitching on a nibble is a gamble.');
      else if (result === 'interest') {
        spawnSplash(state.lure.x, false);
        audio.nibble();
      }
    }
  } else if (state.mode === 'caught') {
    dismissCatch();
  } else if (state.mode === 'end') {
    restart();
  }
}

function releaseAction() {
  if (state.mode === 'charging') releaseCast();
}

function restart() {
  const seed = state.seed;
  state = newDay(seed);
  state.mode = 'idle';
  toast('A new day on the lake. Good luck, angler.', 2.6);
}

function cycleBait(dir) {
  const ids = BAITS.map((b) => b.id);
  let i = ids.indexOf(state.baitId);
  for (let step = 0; step < ids.length; step++) {
    i = (i + dir + ids.length) % ids.length;
    if (state.unlockedBaits.includes(ids[i])) break;
  }
  state.baitId = ids[i];
  const bait = BAITS[i];
  toast(`${bait.icon} ${bait.name} — ${bait.blurb}`, 2.4);
  audio.uiClick();
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === ' ') {
    event.preventDefault();
    if (!event.repeat) {
      state.holding = true;
      pressAction();
    }
    return;
  }
  if (event.repeat) return;
  audio.ensure();
  if (key === '1' || key === '2' || key === '3') {
    if (state.shopOpen) {
      buyFromShop(Number(key) - 1);
    } else {
      state.spotId = SPOTS[Number(key) - 1].id;
      toast(`${SPOTS[Number(key) - 1].name} — ${SPOTS[Number(key) - 1].blurb}`, 2.2);
      audio.uiClick();
    }
  } else if (key === '4' || key === '5') {
    if (state.shopOpen) buyFromShop(Number(key) - 1);
  } else if (key === 'q') cycleBait(-1);
  else if (key === 'e') cycleBait(1);
  else if (key === 's') {
    if (state.mode !== 'start' && state.mode !== 'end') {
      state.shopOpen = !state.shopOpen;
      audio.uiClick();
    }
  } else if (key === 'escape') {
    state.shopOpen = false;
    state.paused = false;
  } else if (key === 'p') {
    state.paused = !state.paused;
  } else if (key === 'm') {
    audio.setMuted(!audio.muted);
    toast(audio.muted ? '🔇 Sound off' : '🔊 Sound on', 1.6);
  } else if (key === 'r') {
    restart();
  } else if (key === 'enter') {
    pressAction();
  }
});

window.addEventListener('keyup', (event) => {
  if (event.key === ' ') {
    state.holding = false;
    releaseAction();
  }
});

function buyFromShop(index) {
  const ids = ['rod', 'line', 'reel', 'lurebox', 'cooler'];
  const result = buyUpgrade(state, ids[index]);
  toast(result.message, 2.6);
  if (result.ok) audio.coin();
  else audio.denied();
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.w,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.h,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(event);
  audio.ensure();
  if (state.shopOpen) {
    for (const btn of state.shopButtons) {
      if (btn && p.x >= btn.x && p.x <= btn.x + btn.w && p.y >= btn.y && p.y <= btn.y + btn.h) {
        const result = buyUpgrade(state, btn.id);
        toast(result.message, 2.6);
        if (result.ok) audio.coin();
        else audio.denied();
        return;
      }
    }
    return;
  }
  // Spot and bait chips along the bottom.
  if (p.y > VIEW.h - 118 && p.x < 576) {
    if (p.y < VIEW.h - 50) {
      const i = Math.floor((p.x - 34) / 178);
      if (SPOTS[i]) {
        state.spotId = SPOTS[i].id;
        toast(`${SPOTS[i].name} — ${SPOTS[i].blurb}`, 2.2);
        audio.uiClick();
        return;
      }
    } else {
      const i = Math.floor((p.x - 92) / 122);
      if (BAITS[i] && state.unlockedBaits.includes(BAITS[i].id)) {
        state.baitId = BAITS[i].id;
        toast(`${BAITS[i].icon} ${BAITS[i].name} — ${BAITS[i].blurb}`, 2.4);
        audio.uiClick();
        return;
      }
    }
  }
  // Clicking a spot band on the water selects it while idle.
  if (state.mode === 'idle' && p.y > WATER_Y && p.y < WATER_Y + 130 && p.x > 400) {
    const spot = SPOTS.find((s) => p.x >= s.x0 && p.x < s.x1);
    if (spot && spot.id !== state.spotId) {
      state.spotId = spot.id;
      toast(`${spot.name} — ${spot.blurb}`, 2.2);
      audio.uiClick();
      return;
    }
  }
  state.holding = true;
  pressAction();
});

window.addEventListener('pointerup', () => {
  if (state.holding) {
    state.holding = false;
    releaseAction();
  }
});

// --- Boot ----------------------------------------------------------------------

state = newDay(seedFromUrl());
const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(state, shot, { spawnSplash, spawnSparkles });
window.__goldenHourAngler = { get state() { return state; }, audio };

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
