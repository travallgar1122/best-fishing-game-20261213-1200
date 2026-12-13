// The fight: distance, tension and stamina. Hold to reel and the line
// sings tighter; when the fish surges — telegraphed by a lean and a
// warning — you must give line or hear the snap. Reading the surge, not
// mashing, is what lands heavy fish on light line.

import { WATER_Y } from './config.js';
import { clamp } from './random.js';

export class Fight {
  constructor(rng, fish, startX, gear) {
    this.rng = rng;
    this.fish = fish;
    this.gear = gear; // { rod, line, reel } levels
    this.distance = clamp((startX - 360) / 9, 34, 96); // metres-ish, 0 = landed
    this.startDistance = this.distance;
    this.tension = 26;
    this.stamina = fish.species.fight.stamina * (0.75 + fish.sizeT * 0.7);
    this.maxStamina = this.stamina;
    this.x = startX;
    this.y = WATER_Y + 70 + fish.species.spots.deep * 6;
    this.vx = 0;
    this.surge = null;        // { dir, left, power } while surging
    this.surgeWarn = 0;       // seconds of telegraph before a surge
    this.nextSurge = rng.range(1.4, 2.6);
    this.state = 'fighting';  // fighting | landed | snapped | escaped
    this.time = 0;
    this.jump = 0;            // 0..1 surface leap animation
    this.events = [];
    this.reelClickAcc = 0;
  }

  get tensionLimit() {
    return 100 + this.gear.line * 9;
  }

  get tensionFrac() {
    return clamp(this.tension / this.tensionLimit, 0, 1.15);
  }

  get staminaFrac() {
    return clamp(this.stamina / this.maxStamina, 0, 1);
  }

  get danger() {
    return this.tensionFrac > 0.82;
  }

  update(dt, reeling) {
    if (this.state !== 'fighting') return this.drainEvents();
    this.time += dt;
    const f = this.fish.species.fight;
    const tired = 1 - this.staminaFrac; // 0 fresh, 1 spent

    // --- surge scheduling: warn, then surge, then rest ---
    if (this.surge) {
      this.surge.left -= dt;
      if (this.surge.left <= 0) {
        this.surge = null;
        const [lo, hi] = f.surgeEvery;
        this.nextSurge = this.rng.range(lo, hi) * (1 + tired * 0.7);
      }
    } else if (this.surgeWarn > 0) {
      this.surgeWarn -= dt;
      if (this.surgeWarn <= 0) {
        const dir = this.rng.chance(0.72) ? 1 : -1; // mostly away, sometimes across
        this.surge = {
          dir,
          left: this.rng.range(0.65, 1.15),
          power: f.surge * (0.65 + this.fish.sizeT * 0.7) * (1 - tired * 0.55),
        };
        this.events.push('surge');
        if (this.fish.species.id === 'crownbass' && this.rng.chance(0.55)) {
          this.jump = 1;
          this.events.push('jump');
        }
      }
    } else {
      this.nextSurge -= dt * (0.7 + f.temper * 0.45);
      if (this.nextSurge <= 0) {
        this.surgeWarn = 0.55;
        this.events.push('surge-warn');
      }
    }

    // --- tension: reeling loads it, surging loads it faster ---
    const rodGive = 1 - this.gear.rod * 0.07;
    if (reeling) {
      this.tension += (30 + this.fish.kg * 4.5) * rodGive * dt;
      if (this.surge) this.tension += 74 * this.surge.power * rodGive * dt;
    } else {
      this.tension -= 46 * dt;
      if (this.surge) this.tension += 17 * this.surge.power * dt;
    }
    this.tension = clamp(this.tension, 4, this.tensionLimit + 30);

    // --- distance: reel wins ground, surges take it back ---
    const reelSpeed = (17.5 + this.gear.reel * 3.0) * (1 + tired * 0.25);
    if (reeling && this.tensionFrac < 0.98) {
      this.distance -= reelSpeed * dt * (this.surge ? 0.25 : 1);
      this.stamina -= (10.5 + this.gear.reel * 1.4) * dt;
      this.reelClickAcc += dt;
      if (this.reelClickAcc > 0.09) {
        this.reelClickAcc = 0;
        this.events.push('reel-click');
      }
    }
    if (this.surge) {
      this.distance += 15 * this.surge.power * dt * (reeling ? 0.45 : 1);
      this.stamina -= 3.2 * dt;
    } else if (!reeling) {
      this.distance += 2.1 * f.temper * (1 - tired * 0.6) * dt;
    }
    this.stamina = Math.max(0, this.stamina);
    this.distance = clamp(this.distance, 0, 118);

    // A spent fish comes to hand almost on its own.
    if (this.stamina <= 0 && this.distance > 0) {
      this.distance = Math.max(0, this.distance - 9 * dt);
    }

    // --- fish position: pinned between dock and its distance ---
    const targetX = 372 + this.distance * 8.6 + (this.surge ? this.surge.dir * 26 : 0);
    this.vx += (targetX - this.x) * 3.4 * dt;
    this.vx *= Math.pow(0.0018, dt);
    this.x += this.vx * dt * 3.2;
    const depthTarget = WATER_Y + 26 + this.distance * 1.15 + (this.surge ? 34 : 0);
    this.y += (clamp(depthTarget, WATER_Y + 18, WATER_Y + 240) - this.y) * Math.min(1, dt * 2.2);
    if (this.jump > 0) this.jump = Math.max(0, this.jump - dt * 1.5);

    // --- endings ---
    if (this.tension >= this.tensionLimit) {
      this.state = 'snapped';
      this.events.push('snapped');
    } else if (this.distance <= 0.5) {
      this.state = 'landed';
      this.events.push('landed');
    } else if (this.distance >= 117.5) {
      this.state = 'escaped';
      this.events.push('escaped');
    }
    return this.drainEvents();
  }

  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }
}
