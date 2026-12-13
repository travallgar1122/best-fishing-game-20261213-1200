// Rendering the lake: layered sky, sun path on the water, pine ridges,
// the dock and its angler, and every fish drawn from its species numbers.
// All procedural canvas work — no images, no fonts, no network.

import { ANGLER, ROD_TIP, SPOTS, VIEW, WATER_Y } from './config.js';
import { hash01, skyAt } from './lake.js';
import { clamp, lerp } from './random.js';

export function drawScene(ctx, state, time) {
  const sky = skyAt(state.dayProgress);
  drawSky(ctx, sky, state, time);
  drawRidges(ctx, sky);
  drawWater(ctx, sky, state, time);
  drawUnderwater(ctx, sky, state, time);
  drawSpotBands(ctx, state, time);
  drawReeds(ctx, time, state.weather.id);
  drawDockAndAngler(ctx, state, time);
  drawWeather(ctx, state, time);
  return sky;
}

function drawSky(ctx, sky, state, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.55, sky.mid);
  grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, WATER_Y + 2);

  // Stars fade in with the night.
  if (sky.night > 0.03) {
    ctx.save();
    for (let i = 0; i < 130; i++) {
      const x = hash01(i * 3 + 1) * VIEW.w;
      const y = hash01(i * 7 + 2) * 330;
      const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + i);
      ctx.globalAlpha = sky.night * tw * 0.9;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, hash01(i) > 0.85 ? 2.4 : 1.4, hash01(i) > 0.85 ? 2.4 : 1.4);
    }
    ctx.restore();
  }

  // Sun (or moon) with a halo that carries the golden hour.
  const sunX = sky.sunX * VIEW.w;
  const sunY = 60 + sky.sunY * (WATER_Y - 120);
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 300);
  halo.addColorStop(0, hexA(sky.sun, 0.85));
  halo.addColorStop(0.25, hexA(sky.low, 0.34 * sky.glow + 0.08));
  halo.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 320, sunY - 320, 640, 640);
  ctx.beginPath();
  ctx.arc(sunX, sunY, sky.night > 0.6 ? 30 : 40, 0, Math.PI * 2);
  ctx.fillStyle = sky.sun;
  ctx.fill();
  if (sky.night > 0.6) {
    ctx.beginPath();
    ctx.arc(sunX - 13, sunY - 8, 26, 0, Math.PI * 2);
    ctx.fillStyle = sky.top;
    ctx.globalAlpha = 0.55;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Slow clouds, lit from below at the golden stops.
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const speed = 4 + hash01(i * 11) * 7;
    const x = ((hash01(i * 13) * 1500 + time * speed) % 1560) - 160;
    const y = 52 + hash01(i * 17) * 190;
    const s = 0.55 + hash01(i * 19) * 0.85;
    ctx.globalAlpha = 0.16 + sky.glow * 0.2;
    ctx.fillStyle = sky.night > 0.5 ? '#2c3a5e' : '#ffffff';
    cloudPuff(ctx, x, y, s);
    ctx.globalAlpha *= 0.55;
    ctx.fillStyle = sky.low;
    cloudPuff(ctx, x, y + 13 * s, s * 0.92);
  }
  ctx.restore();

  // Birds heading home, more of them at dusk.
  const birds = state.dayProgress > 0.55 && state.dayProgress < 0.9 ? 9 : 4;
  ctx.save();
  ctx.strokeStyle = 'rgba(20,24,40,0.75)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < birds; i++) {
    const bx = ((hash01(i * 23) * 1400 + time * (16 + i * 2.2)) % 1460) - 90;
    const by = 92 + hash01(i * 29) * 150 + Math.sin(time * 0.9 + i * 2) * 7;
    const flap = Math.sin(time * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by - flap);
    ctx.quadraticCurveTo(bx - 3, by + 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by + 3, bx + 11, by - flap);
    ctx.stroke();
  }
  ctx.restore();
}

function cloudPuff(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 74 * s, 20 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 44 * s, y + 7 * s, 46 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 48 * s, y + 6 * s, 52 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 4 * s, y - 13 * s, 44 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function ridgePath(ctx, baseY, amp, seed, jag) {
  ctx.beginPath();
  ctx.moveTo(-20, WATER_Y + 2);
  for (let x = -20; x <= VIEW.w + 20; x += 26) {
    const n = hash01(seed + Math.round(x / 26));
    const n2 = hash01(seed + 500 + Math.round(x / 78));
    const y = baseY - n2 * amp - n * jag;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.w + 20, WATER_Y + 2);
  ctx.closePath();
}

function drawRidges(ctx, sky) {
  ctx.fillStyle = sky.hillFar;
  ridgePath(ctx, WATER_Y - 66, 150, 101, 26);
  ctx.fill();
  ctx.fillStyle = sky.hillNear;
  ridgePath(ctx, WATER_Y - 8, 92, 733, 18);
  ctx.fill();

  // Pine silhouettes along the near ridge, denser on the right shore.
  ctx.fillStyle = sky.hillNear;
  for (let i = 0; i < 46; i++) {
    const x = 300 + hash01(i * 31 + 5) * 980;
    const base = WATER_Y - 6 - hash01(i * 37) * 58;
    const h = 34 + hash01(i * 41) * 54;
    pineTree(ctx, x, base, h);
  }
  for (let i = 0; i < 10; i++) {
    const x = 8 + hash01(i * 43 + 9) * 210;
    const base = WATER_Y - 4 - hash01(i * 47) * 30;
    pineTree(ctx, x, base, 52 + hash01(i * 53) * 66);
  }
}

function pineTree(ctx, x, baseY, h) {
  const w = h * 0.34;
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x + w * 0.42, baseY - h * 0.55);
  ctx.lineTo(x + w * 0.2, baseY - h * 0.55);
  ctx.lineTo(x + w * 0.55, baseY - h * 0.18);
  ctx.lineTo(x + w * 0.16, baseY - h * 0.18);
  ctx.lineTo(x + w * 0.16, baseY);
  ctx.lineTo(x - w * 0.16, baseY);
  ctx.lineTo(x - w * 0.16, baseY - h * 0.18);
  ctx.lineTo(x - w * 0.55, baseY - h * 0.18);
  ctx.lineTo(x - w * 0.2, baseY - h * 0.55);
  ctx.lineTo(x - w * 0.42, baseY - h * 0.55);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, sky, state, time) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW.h);
  grad.addColorStop(0, sky.waterTop);
  grad.addColorStop(0.35, mixCss(sky.waterTop, sky.waterDeep, 0.55));
  grad.addColorStop(1, sky.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, VIEW.w, VIEW.h - WATER_Y);

  // The sun path: a shimmering column under the sun.
  const sunX = sky.sunX * VIEW.w;
  ctx.save();
  for (let row = 0; row < 26; row++) {
    const y = WATER_Y + 8 + row * 12.5;
    const spread = 26 + row * 7.5;
    for (let k = 0; k < 5; k++) {
      const seed = row * 17 + k * 131;
      const wob = Math.sin(time * 1.9 + seed) * 12;
      const x = sunX + (hash01(seed) - 0.5) * spread * 2 + wob;
      const len = 14 + hash01(seed + 7) * (30 + row * 2.4);
      ctx.globalAlpha = (0.5 - row * 0.014) * (0.35 + sky.glow * 0.75);
      ctx.fillStyle = sky.sun;
      ctx.beginPath();
      ctx.ellipse(x, y, len, 1.7 + row * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Wind ripple strokes across the surface.
  const wind = state.weather.id === 'breeze' ? 1 : state.weather.id === 'rain' ? 0.5 : 0.35;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 64; i++) {
    const y = WATER_Y + 6 + hash01(i * 59) * 300;
    const drift = time * (9 + wind * 26) * (0.5 + hash01(i * 61));
    const x = ((hash01(i * 67) * 1400 + drift) % 1420) - 70;
    const len = 16 + hash01(i * 71) * 44;
    ctx.globalAlpha = 0.1 + wind * 0.16 * hash01(i * 73);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 1.6, x + len, y);
    ctx.stroke();
  }
  ctx.restore();

  // Bright surface line.
  ctx.fillStyle = hexA(sky.low, 0.75);
  ctx.fillRect(0, WATER_Y - 1, VIEW.w, 2.4);
}

function drawUnderwater(ctx, sky, state, time) {
  // Light shafts slanting down from the surface.
  ctx.save();
  ctx.globalAlpha = 0.05 + sky.glow * 0.05;
  ctx.fillStyle = sky.sun;
  for (let i = 0; i < 6; i++) {
    const x = 430 + i * 150 + Math.sin(time * 0.24 + i * 2.1) * 22;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 44, WATER_Y);
    ctx.lineTo(x + 118, VIEW.h);
    ctx.lineTo(x + 30, VIEW.h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Rocks and weed beds along the floor.
  ctx.save();
  for (let i = 0; i < 15; i++) {
    const x = 330 + hash01(i * 79 + 3) * 930;
    const r = 16 + hash01(i * 83) * 40;
    ctx.fillStyle = 'rgba(10,22,34,0.55)';
    ctx.beginPath();
    ctx.ellipse(x, VIEW.h - 6, r, r * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 42; i++) {
    const x = 350 + hash01(i * 89 + 7) * 910;
    const h = 42 + hash01(i * 97) * 110;
    const sway = Math.sin(time * 0.9 + i * 1.3) * 7;
    ctx.strokeStyle = `rgba(46,120,86,${0.34 + hash01(i) * 0.3})`;
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, VIEW.h);
    ctx.quadraticCurveTo(x + sway * 0.4, VIEW.h - h * 0.6, x + sway, VIEW.h - h);
    ctx.stroke();
  }
  ctx.restore();

  // The ambient school, dimmed by depth.
  for (const f of state.ambient) {
    const depthFade = clamp(1 - (f.y - WATER_Y) / 340, 0.35, 0.92);
    ctx.save();
    ctx.globalAlpha = depthFade * 0.82;
    drawFish(ctx, f.species, f.x, f.y, 46 * f.scale, f.dir, time * 6 + f.wobble * 4, 0);
    ctx.restore();
  }

  // Rising bubbles near the weed.
  ctx.save();
  ctx.strokeStyle = 'rgba(220,245,255,0.55)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 22; i++) {
    const bx = 380 + hash01(i * 101) * 860;
    const rise = ((time * (14 + hash01(i * 103) * 20) + hash01(i * 107) * 300) % 300);
    const by = VIEW.h - 14 - rise;
    if (by < WATER_Y + 12) continue;
    ctx.globalAlpha = 0.5 * (1 - rise / 320);
    ctx.beginPath();
    ctx.arc(bx + Math.sin(time * 2 + i) * 3, by, 1.6 + hash01(i * 109) * 2.6, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSpotBands(ctx, state, time) {
  const showLabels = ['idle', 'charging', 'casting', 'start'].includes(state.mode) && !state.shopOpen;
  for (const spot of SPOTS) {
    const chosen = state.spotId === spot.id;
    ctx.save();
    ctx.globalAlpha = chosen ? 0.16 + Math.sin(time * 3) * 0.035 : 0.055;
    ctx.fillStyle = spot.color;
    ctx.fillRect(spot.x0, WATER_Y + 3, spot.x1 - spot.x0, 118);
    ctx.globalAlpha = chosen ? 0.85 : 0.3;
    ctx.strokeStyle = spot.color;
    ctx.lineWidth = chosen ? 2.6 : 1.4;
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.moveTo(spot.x0 + 4, WATER_Y + 8);
    ctx.lineTo(spot.x1 - 4, WATER_Y + 8);
    ctx.stroke();
    ctx.setLineDash([]);
    if (showLabels) {
      ctx.globalAlpha = 1;
      ctx.font = `700 ${chosen ? 19 : 16}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      const label = `${spot.key} · ${spot.name.toUpperCase()}`;
      const w = ctx.measureText(label).width + 22;
      const cx = (spot.x0 + spot.x1) / 2;
      ctx.fillStyle = 'rgba(8,18,30,0.72)';
      roundRect(ctx, cx - w / 2, WATER_Y + 16, w, 30, 8);
      ctx.fill();
      ctx.strokeStyle = spot.color;
      ctx.lineWidth = chosen ? 2.2 : 1.2;
      roundRect(ctx, cx - w / 2, WATER_Y + 16, w, 30, 8);
      ctx.stroke();
      ctx.fillStyle = chosen ? '#ffffff' : '#cfe3f2';
      ctx.fillText(label, cx, WATER_Y + 37);
    }
    ctx.restore();
  }
}

function drawReeds(ctx, time, weatherId) {
  const swayAmp = weatherId === 'breeze' ? 7 : 3.4;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const x = 392 + hash01(i * 113 + 4) * 196;
    const h = 40 + hash01(i * 127) * 62;
    const sway = Math.sin(time * 1.15 + i * 0.9) * swayAmp;
    ctx.strokeStyle = i % 3 ? 'rgba(52,110,66,0.9)' : 'rgba(84,140,74,0.9)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 26);
    ctx.quadraticCurveTo(x + sway * 0.35, WATER_Y - h * 0.55, x + sway, WATER_Y - h);
    ctx.stroke();
    if (hash01(i * 131) > 0.62) {
      ctx.fillStyle = '#6b4a2a';
      ctx.beginPath();
      ctx.ellipse(x + sway, WATER_Y - h - 7, 4.4, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function rodTipFor(state) {
  const bend = state.mode === 'fight' && state.fight
    ? state.fight.tensionFrac * 46
    : state.mode === 'charging'
      ? state.power.value * 0.34
      : 0;
  return { x: ROD_TIP.x + bend * 0.55, y: ROD_TIP.y + bend, bend };
}

function drawDockAndAngler(ctx, state, time) {
  const bob = Math.sin(time * 1.3) * 1.6;
  // Dock posts and planks.
  ctx.save();
  ctx.fillStyle = '#3a2a1e';
  for (const px of [36, 128, 222, 308]) ctx.fillRect(px, ANGLER.dockY + 8, 15, 128);
  for (let i = 0; i < 9; i++) {
    const x = 8 + i * 40;
    ctx.fillStyle = i % 2 ? '#6b4a2f' : '#7a5638';
    ctx.fillRect(x, ANGLER.dockY + bob * 0.3, 37, 15);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, ANGLER.dockY + 12 + bob * 0.3, 37, 3);
  }
  // A tackle box and a lantern on the dock; the lantern earns its keep at night.
  ctx.fillStyle = '#a83a32';
  roundRect(ctx, 52, ANGLER.dockY - 30, 52, 30, 5);
  ctx.fill();
  ctx.fillStyle = '#7c2a24';
  ctx.fillRect(52, ANGLER.dockY - 19, 52, 5);
  const night = clamp((state.dayProgress - 0.8) / 0.16, 0, 1);
  if (night > 0.04) {
    const lg = ctx.createRadialGradient(300, ANGLER.dockY - 24, 4, 300, ANGLER.dockY - 24, 130);
    lg.addColorStop(0, `rgba(255,205,110,${0.55 * night})`);
    lg.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(160, ANGLER.dockY - 160, 280, 280);
  }
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(292, ANGLER.dockY - 42, 17, 42);
  ctx.fillStyle = night > 0.1 ? '#ffd98a' : '#8a94a4';
  ctx.fillRect(296, ANGLER.dockY - 36, 9, 22);

  // The angler: a warm silhouette with a hat, leaning into the fight.
  const lean = state.mode === 'fight' && state.fight ? state.fight.tensionFrac * 9 : 0;
  const ax = ANGLER.x + lean;
  const feetY = ANGLER.dockY + bob * 0.3;
  ctx.strokeStyle = '#1d2436';
  ctx.lineCap = 'round';
  ctx.lineWidth = 16;
  ctx.beginPath(); // legs
  ctx.moveTo(ax - 4, feetY - 62);
  ctx.lineTo(ax - 13, feetY - 4);
  ctx.moveTo(ax + 5, feetY - 62);
  ctx.lineTo(ax + 17, feetY - 4);
  ctx.stroke();
  ctx.lineWidth = 23;
  ctx.beginPath(); // torso, slight forward hunch
  ctx.moveTo(ax, feetY - 58);
  ctx.lineTo(ax + 9 + lean * 0.5, feetY - 116);
  ctx.stroke();
  // Head + hat.
  ctx.fillStyle = '#1d2436';
  ctx.beginPath();
  ctx.arc(ax + 13 + lean * 0.5, feetY - 132, 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(ax + 14 + lean * 0.5, feetY - 140, 26, 6.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(ax + 1 + lean * 0.5, feetY - 156, 27, 15);
  // Scarf in the sunset colour, fluttering.
  ctx.strokeStyle = '#e8873a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(ax + 4 + lean * 0.5, feetY - 118);
  ctx.quadraticCurveTo(ax - 22, feetY - 112 + Math.sin(time * 3.1) * 4, ax - 40, feetY - 98 + Math.sin(time * 3.7) * 6);
  ctx.stroke();

  // Arms to the rod handle, then the rod itself, bending with load.
  const tip = rodTipFor(state);
  const handX = ax + 46 + lean * 0.4;
  const handY = feetY - 96;
  ctx.strokeStyle = '#1d2436';
  ctx.lineWidth = 10.5;
  ctx.beginPath();
  ctx.moveTo(ax + 9 + lean * 0.5, feetY - 112);
  ctx.quadraticCurveTo(ax + 34, feetY - 104, handX, handY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ax + 7 + lean * 0.5, feetY - 104);
  ctx.quadraticCurveTo(ax + 30, feetY - 88, handX - 14, handY + 13);
  ctx.stroke();

  ctx.strokeStyle = '#141a28';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(handX - 26, handY + 24);
  ctx.quadraticCurveTo(
    (handX + tip.x) / 2 + 14,
    (handY + tip.y) / 2 - 26 + tip.bend * 0.35,
    tip.x, tip.y,
  );
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a24a';
  ctx.beginPath();
  ctx.arc(handX - 4, handY + 17, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6d2a';
  ctx.beginPath();
  ctx.arc(handX - 4, handY + 17, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return tip;
}

// The line from rod tip to lure/fish. Sag when slack, a singing straight
// curve under tension; colour shifts toward red as the snap approaches.
export function drawLine(ctx, state, lureX, lureY) {
  const tip = rodTipFor(state);
  const tension = state.mode === 'fight' && state.fight ? state.fight.tensionFrac : 0.12;
  const sag = lerp(64, 4, clamp(tension, 0, 1));
  const midX = (tip.x + lureX) / 2;
  const midY = Math.max(tip.y, lureY) + sag - Math.abs(lureX - tip.x) * 0.06;
  ctx.save();
  ctx.strokeStyle = tension > 0.8 ? 'rgba(255,120,90,0.95)' : 'rgba(240,248,255,0.88)';
  ctx.lineWidth = tension > 0.8 ? 2.4 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, lureX, lureY);
  ctx.stroke();
  ctx.restore();
}

export function drawBobber(ctx, x, y, dip, time) {
  const bobY = y + Math.sin(time * 2.4) * 2 + dip * 13;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 2; i++) {
    const r = 12 + ((time * 22 + i * 17) % 34);
    ctx.globalAlpha = 0.5 * (1 - r / 48);
    ctx.beginPath();
    ctx.ellipse(x, y + 3, r, r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(x, bobY, 9, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#e83a32';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, bobY, 9, 0, Math.PI);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(x - 1.6, bobY - 19, 3.2, 11);
  ctx.beginPath();
  ctx.arc(x, bobY - 20, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  ctx.restore();
  return bobY;
}

export function drawLure(ctx, x, y, baitId, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.45, 1.45);
  ctx.shadowColor = 'rgba(255,233,163,0.9)';
  ctx.shadowBlur = 9;
  ctx.rotate(Math.sin(time * 9) * 0.24);
  if (baitId === 'spoon') {
    ctx.fillStyle = '#e8eef4';
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 6, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e83a32';
    ctx.beginPath();
    ctx.ellipse(-3, -1, 6, 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (baitId === 'fly') {
    ctx.strokeStyle = '#f4f0e6';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(i * 4.4, -9 - Math.abs(i));
      ctx.stroke();
    }
    ctx.fillStyle = '#8c4a2a';
    ctx.beginPath();
    ctx.ellipse(0, 1, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (baitId === 'grub') {
    ctx.fillStyle = '#f2e2b8';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-8 + i * 5.4, Math.sin(i * 1.4) * 2.4, 4.6 - i * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = '#c95f6e';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, 2);
    ctx.quadraticCurveTo(-4, -6, 2, 1);
    ctx.quadraticCurveTo(7, 6, 12, -1);
    ctx.stroke();
  }
  ctx.restore();
}

// One procedural fish. `size` is body length in px; `swim` is a phase for
// the tail beat; `flash` whitens it briefly when it breaks the surface.
export function drawFish(ctx, species, x, y, size, dir, swim, flash = 0) {
  const b = species.body;
  const c = species.colors;
  const L = size * b.len;
  const H = size * b.tall;
  const beat = Math.sin(swim) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(beat * 0.35);
  if (b.glass) ctx.globalAlpha *= 0.62;
  if (b.glow) {
    ctx.shadowColor = c.fin;
    ctx.shadowBlur = 22;
  }

  // Tail.
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  const tailX = -L / 2;
  const sway = Math.sin(swim) * H * 0.34;
  if (b.tail === 'ribbon') {
    ctx.moveTo(tailX + 4, 0);
    ctx.quadraticCurveTo(tailX - L * 0.34, sway - H * 0.3, tailX - L * 0.42, sway);
    ctx.quadraticCurveTo(tailX - L * 0.34, sway + H * 0.3, tailX + 4, 0);
  } else if (b.tail === 'fork') {
    ctx.moveTo(tailX + 4, 0);
    ctx.lineTo(tailX - L * 0.3, sway - H * 0.62);
    ctx.lineTo(tailX - L * 0.18, sway);
    ctx.lineTo(tailX - L * 0.3, sway + H * 0.62);
  } else {
    ctx.moveTo(tailX + 4, 0);
    ctx.quadraticCurveTo(tailX - L * 0.3, sway - H * 0.66, tailX - L * 0.34, sway);
    ctx.quadraticCurveTo(tailX - L * 0.3, sway + H * 0.66, tailX + 4, 0);
  }
  ctx.closePath();
  ctx.fill();

  // Body: back colour over belly colour, clipped to one silhouette.
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(L / 2, 0);
    ctx.quadraticCurveTo(L * 0.18, -H * 0.62, -L * 0.22, -H * 0.44);
    ctx.quadraticCurveTo(-L / 2, -H * 0.2, -L / 2, 0);
    ctx.quadraticCurveTo(-L / 2, H * 0.2, -L * 0.22, H * 0.44);
    ctx.quadraticCurveTo(L * 0.18, H * 0.62, L / 2, 0);
    ctx.closePath();
  };
  bodyPath();
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, c.back);
  grad.addColorStop(0.55, c.back);
  grad.addColorStop(0.78, c.belly);
  grad.addColorStop(1, c.belly);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  bodyPath();
  ctx.clip();
  if (b.stripes > 0) {
    ctx.fillStyle = c.stripe;
    ctx.globalAlpha *= 0.72;
    for (let i = 0; i < b.stripes; i++) {
      const sx = L * 0.3 - i * (L * 0.62 / Math.max(1, b.stripes));
      ctx.beginPath();
      ctx.ellipse(sx, 0, L * 0.045, H * 0.58, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha /= 0.72;
  }
  if (b.spots) {
    ctx.fillStyle = c.stripe;
    for (let i = 0; i < 16; i++) {
      const sx = (hash01(i * 7 + species.id.length) - 0.5) * L * 0.82;
      const sy = (hash01(i * 11 + 3) - 0.62) * H * 0.8;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2 + hash01(i * 13) * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (b.scales) {
    ctx.strokeStyle = 'rgba(255,240,200,0.65)';
    ctx.lineWidth = 1.6;
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(-L * 0.34 + i * L * 0.14 + (r % 2) * 7, -H * 0.22 + r * H * 0.24, L * 0.075, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  }
  if (b.patches) {
    ctx.fillStyle = c.stripe;
    ctx.beginPath();
    ctx.ellipse(L * 0.16, -H * 0.2, L * 0.17, H * 0.3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-L * 0.24, H * 0.12, L * 0.13, H * 0.24, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(L * 0.38, -H * 0.08, H * 0.17, 0, Math.PI * 2);
    ctx.fill();
  }
  if (flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${flash * 0.55})`;
    ctx.fillRect(-L / 2, -H / 2, L, H);
  }
  ctx.restore();

  // Dorsal fin.
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  if (b.fin === 'spiny') {
    ctx.moveTo(L * 0.16, -H * 0.46);
    for (let i = 0; i < 5; i++) {
      const fx = L * 0.16 - i * L * 0.09;
      ctx.lineTo(fx - L * 0.04, -H * (0.78 - i * 0.05));
      ctx.lineTo(fx - L * 0.085, -H * 0.44);
    }
  } else if (b.fin === 'back') {
    ctx.moveTo(-L * 0.12, -H * 0.42);
    ctx.quadraticCurveTo(-L * 0.3, -H * 0.72, -L * 0.44, -H * 0.3);
    ctx.lineTo(-L * 0.3, -H * 0.34);
  } else if (b.fin === 'ribbon') {
    ctx.moveTo(L * 0.3, -H * 0.4);
    ctx.quadraticCurveTo(-L * 0.1, -H * 0.85, -L * 0.46, -H * 0.24);
    ctx.quadraticCurveTo(-L * 0.1, -H * 0.5, L * 0.3, -H * 0.34);
  } else {
    ctx.moveTo(L * 0.14, -H * 0.46);
    ctx.quadraticCurveTo(-L * 0.08, -H * 0.78, -L * 0.3, -H * 0.4);
    ctx.quadraticCurveTo(-L * 0.08, -H * 0.44, L * 0.14, -H * 0.4);
  }
  ctx.closePath();
  ctx.fill();

  // Pectoral fin, beating.
  ctx.save();
  ctx.translate(L * 0.16, H * 0.18);
  ctx.rotate(0.5 + Math.sin(swim * 1.4) * 0.4);
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  ctx.ellipse(0, H * 0.2, L * 0.07, H * 0.3, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (b.crown) {
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    const cx = L * 0.34;
    const cy = -H * 0.52;
    ctx.moveTo(cx - 13, cy);
    ctx.lineTo(cx - 13, cy - 13);
    ctx.lineTo(cx - 5, cy - 5);
    ctx.lineTo(cx, cy - 17);
    ctx.lineTo(cx + 6, cy - 5);
    ctx.lineTo(cx + 13, cy - 13);
    ctx.lineTo(cx + 13, cy);
    ctx.closePath();
    ctx.fill();
  }
  if (b.whiskers) {
    ctx.strokeStyle = c.belly;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.46, H * 0.08 * s);
      ctx.quadraticCurveTo(L * 0.62, H * 0.3 * s, L * 0.58, H * 0.52 * s);
      ctx.stroke();
    }
  }

  // Eye and gill line.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(L * 0.34, -H * 0.14, Math.max(2.6, H * 0.085), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14202e';
  ctx.beginPath();
  ctx.arc(L * 0.352, -H * 0.14, Math.max(1.6, H * 0.05), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,20,30,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(L * 0.24, 0, H * 0.42, -1.1, 1.1);
  ctx.stroke();
  ctx.restore();
}

// Splash particles + expanding rings, owned by main but drawn here.
export function drawParticles(ctx, particles) {
  ctx.save();
  for (const p of particles) {
    if (p.kind === 'drop') {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1) * 0.9;
      ctx.fillStyle = '#eaf6ff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ring') {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1) * 0.65;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r, p.r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'spark') {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color || '#ffd166';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawWeather(ctx, state, time) {
  const w = state.weather.id;
  if (w === 'rain') {
    ctx.save();
    ctx.strokeStyle = 'rgba(200,225,245,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const speed = 620 + hash01(i * 139) * 260;
      const x = ((hash01(i * 149) * 1400 + time * 90) % 1380) - 50;
      const y = (hash01(i * 151) * 900 + time * speed) % 860 - 30;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
    ctx.restore();
  } else if (w === 'fog') {
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const y = 300 + i * 52;
      const x = ((hash01(i * 157) * 1500 + time * (7 + i * 2)) % 1700) - 220;
      const grad = ctx.createRadialGradient(x, y, 10, x, y, 330);
      grad.addColorStop(0, 'rgba(225,235,242,0.34)');
      grad.addColorStop(1, 'rgba(225,235,242,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - 340, y - 90, 680, 180);
    }
    ctx.restore();
  }
  // Fireflies once the light is gone.
  const night = clamp((state.dayProgress - 0.84) / 0.14, 0, 1);
  if (night > 0.05) {
    ctx.save();
    for (let i = 0; i < 26; i++) {
      const x = 120 + hash01(i * 163) * 1080 + Math.sin(time * 0.7 + i * 2.4) * 26;
      const y = 380 + hash01(i * 167) * 240 + Math.cos(time * 0.9 + i * 1.9) * 16;
      const pulse = Math.max(0, Math.sin(time * 1.6 + i * 2.7));
      ctx.globalAlpha = night * pulse * 0.95;
      ctx.fillStyle = '#ffe98a';
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(x, y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

export function hexA(css, alpha) {
  if (css.startsWith('#')) {
    const n = Number.parseInt(css.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
  }
  const m = css.match(/rgb\((\d+),(\d+),(\d+)\)/);
  if (m) return `rgba(${m[1]},${m[2]},${m[3]},${alpha})`;
  return css;
}

function mixCss(a, b, t) {
  const pa = a.match(/\d+/g).map(Number);
  const pb = b.match(/\d+/g).map(Number);
  return `rgb(${Math.round(lerp(pa[0], pb[0], t))},${Math.round(lerp(pa[1], pb[1], t))},${Math.round(lerp(pa[2], pb[2], t))})`;
}
