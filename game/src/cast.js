// Casting: the power meter, the lure's parabola, the splash, and the
// waiting game — approach, nibbles, and the bite window you must read.

import { ROD_TIP, WATER_Y, spotAtX } from './config.js';
import { clamp } from './random.js';

// The meter sweeps up and down; a better rod widens the sweet band and
// stretches the whole cast further across the lake.
export class PowerMeter {
  constructor() {
    this.value = 0;
    this.dir = 1;
    this.speed = 118; // percent per second
  }

  reset() {
    this.value = 0;
    this.dir = 1;
  }

  update(dt) {
    this.value += this.dir * this.speed * dt;
    if (this.value >= 100) {
      this.value = 100;
      this.dir = -1;
    } else if (this.value <= 0) {
      this.value = 0;
      this.dir = 1;
    }
  }
}

// Where a given power lands, given the rod. The three spot bands are drawn
// on the water, so a player can learn "about 70% is the drop-off".
export function castLandingX(power, rodLevel) {
  const reach = 800 + rodLevel * 26;
  return 392 + (power / 100) * reach;
}

export function powerForX(x, rodLevel) {
  const reach = 800 + rodLevel * 26;
  return clamp(((x - 392) / reach) * 100, 0, 100);
}

// The lure in flight: a simple parabola from rod tip to landing point,
// with the line trailing behind it.
export class LureFlight {
  constructor(targetX, power) {
    this.fromX = ROD_TIP.x;
    this.fromY = ROD_TIP.y;
    this.targetX = targetX;
    this.power = power;
    this.t = 0;
    this.duration = 0.72 + power / 100 * 0.55;
    this.apex = 120 + power * 1.35;
    this.x = this.fromX;
    this.y = this.fromY;
    this.done = false;
  }

  update(dt) {
    this.t += dt / this.duration;
    if (this.t >= 1) {
      this.t = 1;
      this.done = true;
    }
    const t = this.t;
    this.x = this.fromX + (this.targetX - this.fromX) * t;
    const baseY = this.fromY + (WATER_Y - this.fromY) * t;
    this.y = baseY - Math.sin(t * Math.PI) * this.apex;
    return this.done;
  }
}

// The wait: a chosen fish approaches, nibbles (bobber dips, soft blips),
// then commits — the "!" bite window. Twitching the lure speeds the
// approach but a twitch during a nibble can spook a shy fish.
export class BiteSequence {
  constructor(rng, fish, opts) {
    this.fish = fish;
    this.stage = 'approach'; // approach -> nibble -> bite -> gone
    const attraction = opts.attraction; // bait, spot bonus, weather
    this.approachLeft = rng.range(2.2, 5.2) / Math.max(0.45, attraction);
    this.nibblesLeft = rng.int(1, 3);
    this.nibbleTimer = 0;
    this.nibbleDip = 0;      // 0..1 bobber dip for rendering
    this.biteLeft = 0;
    this.biteWindow = opts.biteWindow;
    this.interest = 0;       // twitches add interest
    this.rng = rng;
    this.events = [];
  }

  twitch() {
    if (this.stage === 'approach') {
      this.interest += 1;
      this.approachLeft = Math.max(0.35, this.approachLeft - 0.85);
      this.events.push('twitch');
      return 'interest';
    }
    if (this.stage === 'nibble') {
      // Twitching on a nibble is a coin flip weighted by the fish's temper.
      if (this.rng.chance(0.34 * this.fish.species.fight.temper)) {
        this.stage = 'gone';
        this.events.push('spooked');
        return 'spooked';
      }
      this.nibblesLeft = Math.max(0, this.nibblesLeft - 1);
      this.events.push('twitch');
      return 'interest';
    }
    return 'none';
  }

  update(dt) {
    this.nibbleDip = Math.max(0, this.nibbleDip - dt * 2.6);
    if (this.stage === 'approach') {
      this.approachLeft -= dt;
      if (this.approachLeft <= 0) {
        this.stage = 'nibble';
        this.nibbleTimer = this.rng.range(0.5, 1.1);
        this.events.push('first-nibble');
      }
    } else if (this.stage === 'nibble') {
      this.nibbleTimer -= dt;
      if (this.nibbleTimer <= 0) {
        this.nibbleDip = 1;
        this.events.push('nibble');
        this.nibblesLeft -= 1;
        if (this.nibblesLeft < 0) {
          this.stage = 'bite';
          this.biteLeft = this.biteWindow;
          this.nibbleDip = 1;
          this.events.push('bite');
        } else {
          this.nibbleTimer = this.rng.range(0.55, 1.25);
        }
      }
    } else if (this.stage === 'bite') {
      this.nibbleDip = 1;
      this.biteLeft -= dt;
      if (this.biteLeft <= 0) {
        this.stage = 'gone';
        this.events.push('missed');
      }
    }
    const out = this.events;
    this.events = [];
    return out;
  }

  get biting() {
    return this.stage === 'bite';
  }
}

export function landingReport(x, chosenSpotId) {
  const landed = spotAtX(x);
  return { landed, inSpot: landed.id === chosenSpotId };
}
