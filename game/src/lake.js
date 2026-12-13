// The lake itself: sky palettes across the day, weather that rolls in,
// and the ambient life (swimming silhouettes, birds, fireflies) that makes
// the water feel occupied even between casts.

import { PHASES, WEATHERS, WATER_Y } from './config.js';
import { clamp, lerp } from './random.js';

// Palette keyframes at day-progress stops. Render lerps between neighbours
// so dawn melts into morning into golden hour without a visible seam.
const SKY_STOPS = [
  { at: 0.00, top: '#2c3e63', mid: '#7a6a9c', low: '#f2a56b', sun: '#ffd9a0', sunY: 0.86, waterTop: '#4a6a8c', waterDeep: '#16283d', hillFar: '#4a5578', hillNear: '#2e3a52', glow: 0.55 },
  { at: 0.20, top: '#4a86c4', mid: '#9cc4e4', low: '#ffe8c4', sun: '#fff3c4', sunY: 0.52, waterTop: '#5a94b8', waterDeep: '#1d4258', hillFar: '#6a86a4', hillNear: '#3d5a52', glow: 0.35 },
  { at: 0.45, top: '#3f7ab8', mid: '#a8cfe8', low: '#fff0d0', sun: '#fff8dc', sunY: 0.30, waterTop: '#4f96bc', waterDeep: '#1a405a', hillFar: '#7290ac', hillNear: '#40645a', glow: 0.25 },
  { at: 0.62, top: '#3a5a94', mid: '#c47a6b', low: '#ffb347', sun: '#ffdf8a', sunY: 0.78, waterTop: '#7a6a7c', waterDeep: '#1c2c44', hillFar: '#5a4a6e', hillNear: '#33283f', glow: 0.95 },
  { at: 0.80, top: '#232a4e', mid: '#6b4460', low: '#e86a4a', sun: '#ffb37a', sunY: 0.97, waterTop: '#3d4468', waterDeep: '#101a2e', hillFar: '#3a3454', hillNear: '#1f1c33', glow: 0.7 },
  { at: 1.00, top: '#0a1026', mid: '#16203e', low: '#2c3a5e', sun: '#e8eefc', sunY: 0.34, waterTop: '#1c2c4a', waterDeep: '#060d1a', hillFar: '#1a2440', hillNear: '#0d1424', glow: 0.3 },
];

function hexRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  const r = Math.round(lerp(ca[0], cb[0], t));
  const g = Math.round(lerp(ca[1], cb[1], t));
  const bl = Math.round(lerp(ca[2], cb[2], t));
  return `rgb(${r},${g},${bl})`;
}

export function skyAt(progress) {
  const p = clamp(progress, 0, 1);
  let i = 0;
  while (i < SKY_STOPS.length - 2 && p > SKY_STOPS[i + 1].at) i++;
  const a = SKY_STOPS[i];
  const b = SKY_STOPS[i + 1];
  const t = clamp((p - a.at) / Math.max(0.0001, b.at - a.at), 0, 1);
  const out = {};
  for (const key of ['top', 'mid', 'low', 'sun', 'waterTop', 'waterDeep', 'hillFar', 'hillNear']) {
    out[key] = mixHex(a[key], b[key], t);
  }
  out.sunY = lerp(a.sunY, b.sunY, t);
  out.glow = lerp(a.glow, b.glow, t);
  out.night = clamp((p - 0.84) / 0.14, 0, 1);
  out.sunX = lerp(0.24, 0.78, p);
  return out;
}

// Weather changes on a slow clock, never mid-fight (that would feel rigged).
export class WeatherClock {
  constructor(rng) {
    this.rng = rng;
    this.current = WEATHERS[0];
    this.untilChange = 50;
    this.announced = '';
  }

  update(dt, canChange) {
    this.untilChange -= dt;
    if (this.untilChange > 0 || !canChange) return null;
    const next = this.rng.weighted([
      { item: WEATHERS[0], weight: 4 },
      { item: WEATHERS[1], weight: 3 },
      { item: WEATHERS[2], weight: 2 },
      { item: WEATHERS[3], weight: 1.6 },
    ]);
    this.untilChange = this.rng.range(42, 70);
    if (next.id === this.current.id) return null;
    this.current = next;
    return next;
  }
}

// Ambient fish that cruise under the surface whether or not you cast.
// They are scenery with opinions: they scatter from a splash.
export function makeAmbientFish(rng, speciesList) {
  const fish = [];
  for (let i = 0; i < 11; i++) {
    const sp = speciesList[i % speciesList.length];
    fish.push({
      species: sp,
      x: rng.range(380, 1230),
      y: WATER_Y + rng.range(46, 250),
      dir: rng.chance(0.5) ? 1 : -1,
      speed: rng.range(9, 26),
      scale: rng.range(0.5, 1.05),
      wobble: rng.range(0, Math.PI * 2),
      scatter: 0,
    });
  }
  return fish;
}

export function updateAmbientFish(fish, dt, time, splashX) {
  for (const f of fish) {
    if (splashX !== null && Math.abs(f.x - splashX) < 150) {
      f.scatter = 1;
      f.dir = f.x < splashX ? -1 : 1;
    }
    const burst = 1 + f.scatter * 3.2;
    f.x += f.dir * f.speed * burst * dt;
    f.y += Math.sin(time * 0.7 + f.wobble) * 4.5 * dt;
    f.scatter = Math.max(0, f.scatter - dt * 0.55);
    if (f.x > 1262) f.dir = -1;
    if (f.x < 330) f.dir = 1;
    f.y = clamp(f.y, WATER_Y + 34, WATER_Y + 286);
  }
}

export function phaseName(progress) {
  for (const p of PHASES) if (progress < p.until) return p.name;
  return 'Night';
}

// Deterministic pseudo-random from an integer seed, for stars, pine trees
// and other scenery that must sit still between frames.
export function hash01(n) {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
