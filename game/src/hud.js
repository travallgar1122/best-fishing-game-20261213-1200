// Everything the player reads: the day's tally across the top, spot and
// bait along the bottom, the catch log, power and tension meters, and the
// big cards — start, shop, catch, and the end-of-day reckoning.

import { BAITS, KEYS_HELP, RARITY, SPOTS, TARGET_RARE, TARGET_SCORE, VIEW } from './config.js';
import { drawFish, roundRect } from './render.js';
import { UPGRADES, nextCost } from './shop.js';
import { SPECIES } from './species.js';
import { clamp } from './random.js';

const INK = '#f4f8fc';
const DIM = '#b9cddd';
const GOLD = '#ffd166';
const PANEL = 'rgba(7,17,29,0.78)';
const PANEL_EDGE = 'rgba(255,209,102,0.5)';

export function panel(ctx, x, y, w, h, r = 14, solid = false) {
  ctx.save();
  ctx.fillStyle = solid ? 'rgba(7,17,29,0.94)' : PANEL;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, r);
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, { size = 18, color = INK, align = 'left', weight = 700 } = {}) {
  ctx.save();
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 1;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function drawHud(ctx, state, time) {
  drawTopBar(ctx, state);
  if (state.mode !== 'start' && state.mode !== 'end') {
    drawSpotBaitBar(ctx, state);
    drawMiniLog(ctx, state);
  }
  if (state.mode === 'charging' || state.mode === 'casting') drawPowerMeter(ctx, state);
  if (state.mode === 'fight' && state.fight) drawTensionBar(ctx, state, time);
  if (state.toast && state.toastLeft > 0 && !state.shopOpen) drawToast(ctx, state);
  if (state.shopOpen || state.paused) return;
  if (state.mode === 'idle') {
    drawPrompt(ctx, 'Hold SPACE to charge your cast', '1/2/3 spot · Q/E bait · S shop');
  } else if (state.mode === 'waiting' && state.bite) {
    if (state.bite.biting) drawBiteAlert(ctx, state, time);
    else if (state.bite.stage === 'nibble') drawPrompt(ctx, 'Nibble… wait for the !', 'Twitching now might spook it');
    else drawPrompt(ctx, 'Waiting… tap SPACE to twitch the lure', `${state.landedSpot?.name ?? ''} · ${baitName(state)}`);
  } else if (state.mode === 'fight' && state.fight) {
    const f = state.fight;
    if (f.surge) drawPrompt(ctx, 'SURGE! Ease off!', 'Let it run, then reel again', '#ff9a7a');
    else if (f.surgeWarn > 0) drawPrompt(ctx, 'It is gathering itself…', 'Get ready to give line', GOLD);
    else drawPrompt(ctx, 'Hold SPACE to reel', 'Watch the tension bar');
  }
}

function baitName(state) {
  return BAITS.find((b) => b.id === state.baitId)?.name ?? state.baitId;
}

function drawTopBar(ctx, state) {
  panel(ctx, 16, 14, VIEW.w - 32, 66, 16);
  const mins = Math.max(0, Math.floor(state.timeLeft / 60));
  const secs = Math.max(0, Math.floor(state.timeLeft % 60));
  const clock = `${mins}:${String(secs).padStart(2, '0')}`;
  const urgent = state.timeLeft < 45 && state.mode !== 'end' && state.mode !== 'start';

  text(ctx, 'GOLDEN HOUR ANGLER', 36, 44, { size: 21, color: GOLD, weight: 900 });
  text(ctx, `${state.phaseName} · ${state.weather.icon} ${state.weather.name}`, 36, 68, { size: 15, color: DIM, weight: 600 });

  stat(ctx, 470, 'SCORE', `${state.score}`, `/ ${TARGET_SCORE}`);
  stat(ctx, 640, 'COINS', `${state.coins}`, '🪙');
  stat(ctx, 790, 'CAUGHT', `${state.catches.length}`, `rare+ ${state.rareCount}/${TARGET_RARE}`);
  stat(ctx, 960, 'DAY LEFT', clock, urgent ? 'hurry!' : 'until night', urgent ? '#ff9a7a' : INK);

  // Day progress ribbon with phase ticks.
  const bx = 36;
  const bw = VIEW.w - 72;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, bx, 86, bw, 7, 4);
  ctx.fill();
  const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, '#f2a56b');
  grad.addColorStop(0.45, '#ffe8a3');
  grad.addColorStop(0.68, '#ff9a4a');
  grad.addColorStop(0.86, '#e86a4a');
  grad.addColorStop(1, '#5a76b8');
  ctx.fillStyle = grad;
  roundRect(ctx, bx, 86, bw * clamp(state.dayProgress, 0, 1), 7, 4);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(bx + bw * clamp(state.dayProgress, 0, 1), 89.5, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stat(ctx, x, label, value, sub, color = INK) {
  text(ctx, label, x, 38, { size: 12.5, color: DIM, weight: 800 });
  text(ctx, value, x, 68, { size: 27, color, weight: 900 });
  const w = measure(ctx, value, 27, 900);
  text(ctx, sub, x + w + 8, 68, { size: 14.5, color: DIM, weight: 600 });
}

function measure(ctx, str, size, weight) {
  ctx.save();
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(str).width;
  ctx.restore();
  return w;
}

function drawSpotBaitBar(ctx, state) {
  panel(ctx, 16, VIEW.h - 134, 560, 118, 14);
  text(ctx, 'CASTING SPOT', 34, VIEW.h - 110, { size: 12.5, color: DIM, weight: 800 });
  SPOTS.forEach((spot, i) => {
    const x = 34 + i * 178;
    const chosen = state.spotId === spot.id;
    ctx.save();
    ctx.fillStyle = chosen ? 'rgba(255,209,102,0.22)' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, x, VIEW.h - 102, 166, 34, 9);
    ctx.fill();
    ctx.strokeStyle = chosen ? spot.color : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = chosen ? 2.4 : 1.2;
    roundRect(ctx, x, VIEW.h - 102, 166, 34, 9);
    ctx.stroke();
    ctx.restore();
    text(ctx, `${spot.key} ${spot.name}`, x + 83, VIEW.h - 79, {
      size: 15.5, align: 'center', color: chosen ? '#ffffff' : DIM, weight: chosen ? 900 : 700,
    });
  });
  text(ctx, 'BAIT', 34, VIEW.h - 36, { size: 12.5, color: DIM, weight: 800 });
  BAITS.forEach((bait, i) => {
    const x = 92 + i * 122;
    const chosen = state.baitId === bait.id;
    const unlocked = state.unlockedBaits.includes(bait.id);
    ctx.save();
    ctx.fillStyle = chosen ? 'rgba(255,209,102,0.22)' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, x, VIEW.h - 58, 112, 34, 9);
    ctx.fill();
    ctx.strokeStyle = chosen ? GOLD : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = chosen ? 2.4 : 1.2;
    roundRect(ctx, x, VIEW.h - 58, 112, 34, 9);
    ctx.stroke();
    ctx.restore();
    text(ctx, unlocked ? `${bait.icon} ${bait.name}` : '🔒 ???', x + 56, VIEW.h - 35, {
      size: 15, align: 'center', color: chosen ? '#ffffff' : unlocked ? DIM : '#7d90a4', weight: chosen ? 900 : 700,
    });
  });
}

function drawMiniLog(ctx, state) {
  const w = 372;
  const x = VIEW.w - w - 16;
  const y = VIEW.h - 134;
  panel(ctx, x, y, w, 118, 14);
  text(ctx, `CATCH LOG · ${state.catches.length} FISH · ${state.totalKg.toFixed(1)} KG`, x + 18, y + 26, {
    size: 13, color: DIM, weight: 800,
  });
  const last = state.catches.slice(-3).reverse();
  if (last.length === 0) {
    text(ctx, 'No fish yet. The lake is waiting.', x + 18, y + 56, { size: 16.5, color: DIM, weight: 600 });
    text(ctx, `Goal: ${TARGET_SCORE} pts + ${TARGET_RARE} rare-or-better`, x + 18, y + 82, { size: 15, color: GOLD, weight: 700 });
    return;
  }
  last.forEach((c, i) => {
    const ry = y + 50 + i * 24;
    ctx.save();
    ctx.fillStyle = RARITY[c.fish.species.rarity].color;
    ctx.beginPath();
    ctx.arc(x + 24, ry - 5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    text(ctx, `${c.fish.species.name} ${c.fish.kg.toFixed(2)}kg`, x + 40, ry, { size: 16.5, weight: 750 });
    text(ctx, `+${c.score} pts · +${c.coins}🪙`, x + w - 18, ry, { size: 15.5, color: GOLD, align: 'right', weight: 800 });
  });
}

function drawPowerMeter(ctx, state) {
  const w = 520;
  const x = (VIEW.w - w) / 2;
  const y = 202;
  panel(ctx, x - 18, y - 42, w + 36, 96, 14);
  text(ctx, state.mode === 'casting' ? 'CAST!' : 'CAST POWER — release in your spot', VIEW.w / 2, y - 14, {
    size: 17, align: 'center', color: GOLD, weight: 900,
  });
  // Spot bands along the meter, so power maps visibly to place.
  for (const spot of SPOTS) {
    const p0 = powerForSpotEdge(spot.x0, state.gear.rod);
    const p1 = powerForSpotEdge(spot.x1, state.gear.rod);
    ctx.save();
    ctx.fillStyle = spot.color;
    ctx.globalAlpha = state.spotId === spot.id ? 0.95 : 0.4;
    roundRect(ctx, x + (p0 / 100) * w, y, Math.max(6, ((p1 - p0) / 100) * w), 26, 6);
    ctx.fill();
    ctx.restore();
    text(ctx, spot.name.split(' ')[0].toUpperCase(), x + ((p0 + p1) / 200) * w, y + 46, {
      size: 12.5, align: 'center', color: DIM, weight: 800,
    });
  }
  const px = x + (state.power.value / 100) * w;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6;
  roundRect(ctx, px - 4, y - 8, 8, 42, 4);
  ctx.fill();
  ctx.restore();
  text(ctx, `${Math.round(state.power.value)}%`, px, y - 16, { size: 19, align: 'center', weight: 900 });
}

function powerForSpotEdge(x, rodLevel) {
  const reach = 800 + rodLevel * 26;
  return clamp(((x - 392) / reach) * 100, 0, 100);
}

function drawTensionBar(ctx, state, time) {
  const f = state.fight;
  const w = 620;
  const x = (VIEW.w - w) / 2;
  const y = 190;
  panel(ctx, x - 18, y - 44, w + 36, 112, 14);
  const name = f.fish.species.name;
  text(ctx, `🎣 ${name} · ${f.fish.kg.toFixed(2)} kg`, x, y - 16, { size: 19, weight: 900, color: RARITY[f.fish.species.rarity].color });
  text(ctx, `${Math.max(0, f.distance).toFixed(0)} m out`, x + w, y - 16, { size: 18, align: 'right', weight: 850 });

  // Tension track: green, amber, red, with the snap edge marked.
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57c96b');
  grad.addColorStop(0.55, '#a8d94e');
  grad.addColorStop(0.75, '#ffd166');
  grad.addColorStop(0.9, '#ff8a4a');
  grad.addColorStop(1, '#e83a32');
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  roundRect(ctx, x, y, w, 24, 8);
  ctx.fill();
  ctx.fillStyle = grad;
  const fill = clamp(f.tensionFrac, 0, 1) * w;
  if (fill > 4) {
    roundRect(ctx, x, y, fill, 24, 8);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, 24, 8);
  ctx.stroke();
  ctx.restore();
  const danger = f.danger;
  text(ctx, danger ? '⚠ LINE ABOUT TO SNAP — RELEASE!' : 'LINE TENSION', x, y + 46, {
    size: 14.5, weight: 900, color: danger && Math.sin(time * 14) > 0 ? '#ff7a5c' : DIM,
  });

  // Fish stamina.
  const sw = 250;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  roundRect(ctx, x + w - sw, y + 32, sw, 13, 6);
  ctx.fill();
  ctx.fillStyle = '#6ec6ff';
  if (f.staminaFrac > 0.01) {
    roundRect(ctx, x + w - sw, y + 32, sw * f.staminaFrac, 13, 6);
    ctx.fill();
  }
  ctx.restore();
  text(ctx, 'FISH STAMINA', x + w - sw, y + 62, { size: 11.5, color: DIM, weight: 800 });
}

function drawPrompt(ctx, main, sub, color = INK) {
  const w = Math.max(measure(ctx, main, 24, 900), measure(ctx, sub, 15.5, 600)) + 56;
  const x = (VIEW.w - w) / 2;
  const y = 596;
  panel(ctx, x, y, w, 66, 14);
  text(ctx, main, VIEW.w / 2, y + 30, { size: 24, align: 'center', weight: 900, color });
  text(ctx, sub, VIEW.w / 2, y + 54, { size: 15.5, align: 'center', color: DIM, weight: 600 });
}

function drawBiteAlert(ctx, state, time) {
  const pulse = 1 + Math.sin(time * 16) * 0.09;
  ctx.save();
  ctx.translate(state.lure.x, state.lure.y - 74);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e83a32';
  ctx.beginPath();
  ctx.arc(0, 0, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 0, 14);
  ctx.restore();
  drawPrompt(ctx, 'BITE! Press SPACE NOW!', 'Too early or too late and it is gone', '#ffb37a');
}

function drawToast(ctx, state) {
  const msg = state.toast;
  const w = measure(ctx, msg, 19, 800) + 48;
  const x = (VIEW.w - w) / 2;
  const y = 108;
  ctx.save();
  ctx.globalAlpha = clamp(state.toastLeft / 0.5, 0, 1);
  panel(ctx, x, y, w, 42, 12);
  text(ctx, msg, VIEW.w / 2, y + 28, { size: 19, align: 'center', weight: 800, color: GOLD });
  ctx.restore();
}

// --- Big cards -------------------------------------------------------------

export function drawStartCard(ctx, state, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,12,22,0.42)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 760;
  const h = 560;
  const x = (VIEW.w - w) / 2;
  const y = 118;
  panel(ctx, x, y, w, h, 22, true);
  text(ctx, '🌅 GOLDEN HOUR ANGLER', VIEW.w / 2, y + 66, { size: 44, align: 'center', weight: 950, color: GOLD });
  text(ctx, 'One lake. One sunset. Six minutes of light.', VIEW.w / 2, y + 100, {
    size: 20, align: 'center', color: DIM, weight: 650,
  });
  text(ctx, `Goal: score ${TARGET_SCORE} and land ${TARGET_RARE} rare-or-better fish before night.`, VIEW.w / 2, y + 138, {
    size: 19.5, align: 'center', weight: 800,
  });
  const lines = [
    'Pick a spot and a bait — they decide who answers.',
    'Hold SPACE to charge, release to land in your spot.',
    'Wait through the nibbles. Strike on the red !',
    'Reel hard, but give line when the fish surges.',
    'Sell every catch, upgrade your tackle, chase the Phantom Koi.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, VIEW.w / 2, y + 182 + i * 31, { size: 18.5, align: 'center', color: '#e6f0f8', weight: 620 });
  });
  // A preview row of the lake's residents.
  const preview = [SPECIES[0], SPECIES[3], SPECIES[6], SPECIES[11]];
  preview.forEach((sp, i) => {
    const fx = x + 130 + i * 168;
    drawFish(ctx, sp, fx, y + 372 + Math.sin(time * 2 + i * 1.6) * 5, 74, 1, time * 6 + i * 2, 0);
    text(ctx, sp.name, fx, y + 424, { size: 15.5, align: 'center', color: RARITY[sp.rarity].color, weight: 850 });
  });
  const pulse = 0.75 + Math.sin(time * 3.4) * 0.25;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Press SPACE or click to start fishing', VIEW.w / 2, y + 482, {
    size: 25, align: 'center', weight: 950, color: '#ffffff',
  });
  ctx.restore();
  text(ctx, '1/2/3 spot · Q/E bait · S shop · P pause · M mute · R new day', VIEW.w / 2, y + 520, {
    size: 15.5, align: 'center', color: DIM, weight: 650,
  });
  ctx.restore();
}

export function drawCatchCard(ctx, state, time) {
  const c = state.lastCatch;
  if (!c) return;
  const sp = c.fish.species;
  const w = 560;
  const h = 330;
  const x = (VIEW.w - w) / 2;
  const y = 196;
  ctx.save();
  ctx.fillStyle = 'rgba(5,12,22,0.38)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, x, y, w, h, 20, true);
  const rc = RARITY[sp.rarity];
  text(ctx, c.fish.trophy ? `🏆 TROPHY ${rc.label}` : rc.label, VIEW.w / 2, y + 44, {
    size: 19, align: 'center', weight: 950, color: rc.color,
  });
  text(ctx, sp.name, VIEW.w / 2, y + 86, { size: 40, align: 'center', weight: 950 });
  drawFish(ctx, sp, VIEW.w / 2, y + 152, 128, 1, time * 7, 0.12);
  text(ctx, `${c.fish.kg.toFixed(2)} kg · ${c.fish.cm} cm`, VIEW.w / 2, y + 222, {
    size: 24, align: 'center', weight: 900, color: GOLD,
  });
  text(ctx, `+${c.score} pts    +${c.coins} coins (sold)`, VIEW.w / 2, y + 256, {
    size: 20, align: 'center', weight: 850,
  });
  text(ctx, sp.note, VIEW.w / 2, y + 288, { size: 15.5, align: 'center', color: DIM, weight: 600 });
  text(ctx, c.isNewSpecies ? '✨ New species for your collection!' : 'SPACE / click to cast again', VIEW.w / 2, y + 314, {
    size: 15.5, align: 'center', color: c.isNewSpecies ? GOLD : DIM, weight: 750,
  });
  ctx.restore();
}

export function drawShop(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,12,22,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 1040;
  const h = 600;
  const x = (VIEW.w - w) / 2;
  const y = 104;
  panel(ctx, x, y, w, h, 20, true);
  text(ctx, '🧰 TACKLE SHOP', x + 36, y + 52, { size: 34, weight: 950, color: GOLD });
  text(ctx, `You have ${state.coins} coins · the day clock is paused`, x + w - 36, y + 52, {
    size: 19, align: 'right', weight: 850,
  });
  text(ctx, 'Every fish you land is sold on the spot. Spend it before night.', x + 36, y + 84, {
    size: 16.5, color: DIM, weight: 620,
  });

  UPGRADES.forEach((u, i) => {
    const ry = y + 108 + i * 76;
    const lvl = state.gear[u.id] || 0;
    const cost = nextCost(state.gear, u.id);
    const afford = cost !== null && state.coins >= cost;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, x + 28, ry, w - 56, 66, 12);
    ctx.fill();
    ctx.restore();
    text(ctx, `${u.icon} ${u.name}`, x + 52, ry + 30, { size: 21, weight: 900 });
    text(ctx, u.blurb, x + 52, ry + 54, { size: 14.5, color: DIM, weight: 600 });
    // Level pips.
    for (let p = 0; p < u.max; p++) {
      ctx.save();
      ctx.fillStyle = p < lvl ? GOLD : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(x + 470 + p * 24, ry + 26, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    text(ctx, u.effect(lvl), x + 470, ry + 54, { size: 14.5, color: '#a8d8b9', weight: 700 });
    const label = cost === null ? 'MAX' : `${i + 1} · Buy ${cost}🪙`;
    ctx.save();
    ctx.fillStyle = cost === null ? 'rgba(255,255,255,0.1)' : afford ? '#2e7d4f' : 'rgba(150,60,50,0.55)';
    roundRect(ctx, x + w - 218, ry + 12, 162, 42, 10);
    ctx.fill();
    ctx.restore();
    text(ctx, label, x + w - 137, ry + 40, { size: 18, align: 'center', weight: 900, color: afford || cost === null ? '#ffffff' : '#f0c9c2' });
    state.shopButtons[i] = { x: x + w - 218, y: ry + 12, w: 162, h: 42, id: u.id };
  });

  const logY = y + 108 + UPGRADES.length * 76 + 8;
  text(ctx, `TODAY'S LEDGER — ${state.catches.length} fish · ${state.totalKg.toFixed(1)} kg · ${state.score} pts · ${state.coinsEarned} coins earned`, x + 36, logY + 22, {
    size: 16.5, weight: 900, color: GOLD,
  });
  const recent = state.catches.slice(-4).reverse();
  if (recent.length === 0) {
    text(ctx, 'Nothing sold yet. Cast first, shop second.', x + 36, logY + 50, { size: 15.5, color: DIM, weight: 620 });
  } else {
    recent.forEach((c, i) => {
      text(ctx, `${c.fish.species.name} ${c.fish.kg.toFixed(2)}kg → ${c.coins}🪙`, x + 36 + i * 252, logY + 50, {
        size: 15.5, color: RARITY[c.fish.species.rarity].color, weight: 750,
      });
    });
  }
  text(ctx, 'Press 1–5 or click to buy · S / ESC to close', VIEW.w / 2, y + h - 22, {
    size: 16, align: 'center', color: DIM, weight: 700,
  });
  ctx.restore();
}

export function drawEndCard(ctx, state, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,10,20,0.52)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 980;
  const h = 620;
  const x = (VIEW.w - w) / 2;
  const y = 96;
  panel(ctx, x, y, w, h, 22, true);
  const won = state.score >= TARGET_SCORE && state.rareCount >= TARGET_RARE;
  text(ctx, won ? '🌙 A DAY WELL FISHED' : '🌙 NIGHT FALLS ON THE LAKE', VIEW.w / 2, y + 58, {
    size: 38, align: 'center', weight: 950, color: won ? GOLD : INK,
  });
  text(ctx, won
    ? `Target smashed: ${state.score} pts and ${state.rareCount} rare-or-better.`
    : `The goal was ${TARGET_SCORE} pts + ${TARGET_RARE} rare-or-better. The fish keep their secrets.`, VIEW.w / 2, y + 92, {
    size: 18.5, align: 'center', color: DIM, weight: 650,
  });

  // Grade stamp.
  const grade = state.grade;
  ctx.save();
  ctx.translate(x + w - 118, y + 128);
  ctx.rotate(-0.14);
  ctx.strokeStyle = grade === 'S' ? GOLD : '#9fc6e8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, grade, 0, 24, { size: 64, align: 'center', weight: 950, color: grade === 'S' ? GOLD : '#cfe6f8' });
  ctx.restore();
  text(ctx, 'DAY GRADE', x + w - 118, y + 204, { size: 13, align: 'center', color: DIM, weight: 850 });

  const biggest = state.biggest;
  const rows = [
    ['Fish landed', `${state.catches.length}`],
    ['Total weight', `${state.totalKg.toFixed(2)} kg`],
    ['Score', `${state.score} / ${TARGET_SCORE}`],
    ['Coins earned', `${state.coinsEarned} 🪙`],
    ['Rare or better', `${state.rareCount}`],
    ['Biggest fish', biggest ? `${biggest.fish.species.name} · ${biggest.fish.kg.toFixed(2)} kg` : '—'],
    ['Lines snapped', `${state.snapped}`],
    ['Bites missed', `${state.missed}`],
  ];
  rows.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const rx = x + 52 + col * 430;
    const ry = y + 150 + row * 52;
    text(ctx, label, rx, ry, { size: 16, color: DIM, weight: 750 });
    text(ctx, value, rx, ry + 28, { size: 23, weight: 900 });
  });

  // Collection grid: caught species in colour, the rest as silhouettes.
  const gy = y + 392;
  text(ctx, `COLLECTION — ${state.collection.size}/${SPECIES.length} SPECIES`, x + 52, gy, {
    size: 15, color: DIM, weight: 900,
  });
  SPECIES.forEach((sp, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const cx = x + 118 + col * 152;
    const cy = gy + 52 + row * 86;
    const got = state.collection.has(sp.id);
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    roundRect(ctx, cx - 68, cy - 34, 136, 76, 10);
    ctx.fill();
    if (!got) ctx.globalAlpha = 0.32;
    drawFish(ctx, sp, cx, cy - 4, 52, 1, time * 4 + i, 0);
    ctx.restore();
    text(ctx, got ? sp.name : '???', cx, cy + 34, {
      size: 13.5, align: 'center', weight: 800, color: got ? RARITY[sp.rarity].color : '#7d90a4',
    });
  });

  text(ctx, 'Press R or SPACE for a new day', VIEW.w / 2, y + h - 24, {
    size: 20, align: 'center', weight: 900, color: GOLD,
  });
  ctx.restore();
}

export function drawPauseCard(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,12,22,0.5)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, (VIEW.w - 520) / 2, 210, 520, 360, 20);
  text(ctx, '⏸ PAUSED', VIEW.w / 2, 272, { size: 36, align: 'center', weight: 950, color: GOLD });
  KEYS_HELP.forEach(([key, what], i) => {
    const y = 316 + i * 24;
    text(ctx, key, VIEW.w / 2 - 210, y, { size: 15.5, weight: 900, color: GOLD });
    text(ctx, what, VIEW.w / 2 - 60, y, { size: 15.5, color: DIM, weight: 620 });
  });
  text(ctx, 'P to resume', VIEW.w / 2, 548, { size: 16, align: 'center', color: DIM, weight: 750 });
  ctx.restore();
}
