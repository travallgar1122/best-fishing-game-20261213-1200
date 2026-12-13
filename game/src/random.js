// Seeded randomness. One mulberry32 stream drives every gameplay roll,
// so ?seed= replays the same day and screenshots are reproducible.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.next = mulberry32(this.seed);
  }

  float() {
    return this.next();
  }

  range(lo, hi) {
    return lo + this.next() * (hi - lo);
  }

  int(lo, hi) {
    return Math.floor(this.range(lo, hi + 1));
  }

  chance(p) {
    return this.next() < p;
  }

  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }

  // Weighted pick over [{ item, weight }]; weights need not sum to 1.
  weighted(entries) {
    let total = 0;
    for (const e of entries) total += Math.max(0, e.weight);
    if (total <= 0) return entries.length ? entries[0].item : null;
    let roll = this.next() * total;
    for (const e of entries) {
      roll -= Math.max(0, e.weight);
      if (roll <= 0) return e.item;
    }
    return entries[entries.length - 1].item;
  }

  // A bell-ish roll in [0,1] centred on 0.5, for fish weights: most fish
  // are ordinary, a few are the ones you tell stories about.
  bell() {
    return (this.next() + this.next() + this.next()) / 3;
  }
}

export function seedFromUrl() {
  const raw = new URLSearchParams(location.search).get('seed');
  const n = raw === null ? NaN : Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n >>> 0 : 20261213;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function easeOut(t) {
  return 1 - (1 - t) * (1 - t);
}

export function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}
