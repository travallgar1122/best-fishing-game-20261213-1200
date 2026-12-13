// GOLDEN HOUR ANGLER — shared constants for the whole lake.
// One lake, one sunset: a six-minute day that slides from dawn to night.

export const VIEW = { w: 1280, h: 800 };
export const WATER_Y = 468;          // the surface line, in canvas pixels
export const LAKE_FLOOR = 786;       // where the light gives up
export const DAY_SECONDS = 360;      // one full day of fishing
export const TARGET_SCORE = 1400;    // the day's goal, plus one rare-or-better fish
export const TARGET_RARE = 1;

export const ANGLER = { x: 196, dockY: 452 };   // feet on the dock
export const ROD_TIP = { x: 348, y: 300 };      // resting rod tip; bends under load

// The three casting spots. Landing the lure inside the spot you picked
// earns an attraction bonus, so the power meter is a skill, not a lottery.
export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1',
    x0: 420, x1: 648, depth: 0.35,
    blurb: 'Warm, weedy, full of small bold fish.',
    color: '#7fd08a',
  },
  {
    id: 'open', name: 'Open Water', key: '2',
    x0: 648, x1: 942, depth: 0.62,
    blurb: 'Sunlit middle water. Anything cruises here.',
    color: '#ffd166',
  },
  {
    id: 'deep', name: 'Deep Drop-off', key: '3',
    x0: 942, x1: 1246, depth: 0.95,
    blurb: 'Cold and dark. Slow bites, heavy fish.',
    color: '#8ecae6',
  },
];

// Baits. Each one tilts the species table and changes how the bite feels.
export const BAITS = [
  {
    id: 'worm', name: 'Worm', icon: '🪱',
    blurb: 'Honest and universal. Carp love it.',
    biteWindow: 0.95, attraction: 1.0, unlocked: true,
  },
  {
    id: 'grub', name: 'Grub', icon: '🐛',
    blurb: 'Wiggly. Shallows fish cannot resist.',
    biteWindow: 0.85, attraction: 1.25, unlocked: true,
  },
  {
    id: 'spoon', name: 'Spoon', icon: '🥄',
    blurb: 'Flashes like a fleeing fry. Predators only.',
    biteWindow: 0.72, attraction: 0.9, unlocked: false,
  },
  {
    id: 'fly', name: 'Dusk Fly', icon: '🪰',
    blurb: 'Lands soft, hooks gentle. Longest bite window.',
    biteWindow: 1.35, attraction: 0.85, unlocked: false,
  },
];

export const RARITY = {
  common:    { label: 'COMMON',    color: '#cfd8dc', scoreMul: 1,  coinMul: 1 },
  uncommon:  { label: 'UNCOMMON',  color: '#7fd08a', scoreMul: 1.6, coinMul: 1.7 },
  rare:      { label: 'RARE',      color: '#6ec6ff', scoreMul: 2.6, coinMul: 2.8 },
  epic:      { label: 'EPIC',      color: '#c792ff', scoreMul: 4.2, coinMul: 4.5 },
  legendary: { label: 'LEGENDARY', color: '#ffd700', scoreMul: 7,   coinMul: 8 },
};

export const PHASES = [
  { id: 'dawn',   name: 'Dawn',       until: 0.18 },
  { id: 'morning', name: 'Morning',   until: 0.42 },
  { id: 'golden', name: 'Golden Hour', until: 0.68 },
  { id: 'dusk',   name: 'Dusk',       until: 0.86 },
  { id: 'night',  name: 'Night',      until: 1.01 },
];

export const WEATHERS = [
  { id: 'clear',  name: 'Clear',  icon: '☀', biteMul: 1.0,  drift: 0,   blurb: 'Glass water. Fish see everything.' },
  { id: 'breeze', name: 'Breeze', icon: '🍃', biteMul: 1.15, drift: 14,  blurb: 'A ripple hides your line. Lure drifts.' },
  { id: 'rain',   name: 'Rain',   icon: '🌧', biteMul: 1.35, drift: 4,   blurb: 'Rain rings wake the whole lake up.' },
  { id: 'fog',    name: 'Fog',    icon: '🌫', biteMul: 0.9,  drift: 0,   blurb: 'Quiet and grey. Big fish feel brave.' },
];

export const KEYS_HELP = [
  ['1 / 2 / 3', 'pick a casting spot'],
  ['Q / E', 'change bait'],
  ['Hold SPACE', 'charge the cast, release to throw'],
  ['SPACE on "!"', 'set the hook'],
  ['Hold SPACE', 'reel — ease off when it surges'],
  ['Tap SPACE', 'twitch the lure while you wait'],
  ['S', 'tackle shop'],
  ['P', 'pause'],
  ['M', 'mute'],
  ['R', 'new day'],
];

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[1];
}

export function spotAtX(x) {
  for (const s of SPOTS) if (x >= s.x0 && x < s.x1) return s;
  return x < SPOTS[0].x0 ? SPOTS[0] : SPOTS[SPOTS.length - 1];
}

export function phaseAt(progress) {
  for (const p of PHASES) if (progress < p.until) return p;
  return PHASES[PHASES.length - 1];
}
