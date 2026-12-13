// The lake's twelve residents. Every species is drawn procedurally from
// these numbers — body shape, palette, markings — and fights its own way:
// surge pattern, stamina and temper all live here.

export const SPECIES = [
  {
    id: 'sunperch', name: 'Sunperch', rarity: 'common',
    spots: { reeds: 10, open: 6, deep: 1 },
    baits: { worm: 1.2, grub: 1.8, spoon: 0.4, fly: 1.0 },
    phases: { dawn: 1.2, morning: 1.4, golden: 1.2, dusk: 0.7, night: 0.2 },
    kg: [0.08, 0.45], cmPerKg: 62, baseScore: 40, baseCoins: 6,
    body: { len: 1.0, tall: 0.62, tail: 'fan', stripes: 5, fin: 'spiny' },
    colors: { back: '#e8873a', belly: '#ffe3a3', fin: '#c95f1e', stripe: '#8a4a1d' },
    fight: { stamina: 22, surge: 0.5, surgeEvery: [2.2, 3.6], temper: 0.7 },
    note: 'A coin of sunset with fins. Bites anything that wiggles.',
  },
  {
    id: 'reedpike', name: 'Reed Pike', rarity: 'uncommon',
    spots: { reeds: 9, open: 4, deep: 1 },
    baits: { worm: 0.6, grub: 0.8, spoon: 2.2, fly: 0.5 },
    phases: { dawn: 1.5, morning: 1.0, golden: 1.3, dusk: 1.1, night: 0.4 },
    kg: [0.6, 2.8], cmPerKg: 46, baseScore: 130, baseCoins: 18,
    body: { len: 1.9, tall: 0.34, tail: 'fork', stripes: 0, fin: 'back' },
    colors: { back: '#4a7c43', belly: '#d8e6b0', fin: '#35592f', stripe: '#2c4a28' },
    fight: { stamina: 46, surge: 1.15, surgeEvery: [1.6, 2.8], temper: 1.2 },
    note: 'Lives in the reeds like a green knife. Hits a spoon hard.',
  },
  {
    id: 'mirrorcarp', name: 'Mirror Carp', rarity: 'common',
    spots: { reeds: 5, open: 8, deep: 4 },
    baits: { worm: 2.0, grub: 1.1, spoon: 0.2, fly: 0.4 },
    phases: { dawn: 1.0, morning: 1.1, golden: 1.2, dusk: 1.0, night: 0.8 },
    kg: [0.8, 4.2], cmPerKg: 34, baseScore: 110, baseCoins: 16,
    body: { len: 1.45, tall: 0.58, tail: 'fan', stripes: 0, fin: 'soft', scales: true },
    colors: { back: '#b8863b', belly: '#f2ddae', fin: '#8f6526', stripe: '#7a551f' },
    fight: { stamina: 58, surge: 0.8, surgeEvery: [2.4, 4.0], temper: 0.9 },
    note: 'Slow, strong, patient. Rewards a worm and a quiet hand.',
  },
  {
    id: 'embertrout', name: 'Ember Trout', rarity: 'rare',
    spots: { reeds: 2, open: 7, deep: 6 },
    baits: { worm: 0.7, grub: 1.0, spoon: 1.4, fly: 2.2 },
    phases: { dawn: 1.8, morning: 0.9, golden: 1.9, dusk: 1.4, night: 0.3 },
    kg: [0.4, 1.9], cmPerKg: 48, baseScore: 260, baseCoins: 38,
    body: { len: 1.6, tall: 0.42, tail: 'fork', stripes: 0, fin: 'soft', spots: true },
    colors: { back: '#7a4a8c', belly: '#ffb37a', fin: '#e8873a', stripe: '#5a3570' },
    fight: { stamina: 44, surge: 1.3, surgeEvery: [1.3, 2.4], temper: 1.4 },
    note: 'Only rises when the light turns amber. A fly fisherman\'s prize.',
  },
  {
    id: 'mooncat', name: 'Moon Catfish', rarity: 'rare',
    spots: { reeds: 1, open: 3, deep: 10 },
    baits: { worm: 1.9, grub: 0.7, spoon: 0.3, fly: 0.2 },
    phases: { dawn: 0.5, morning: 0.3, golden: 0.8, dusk: 1.8, night: 2.4 },
    kg: [1.5, 7.5], cmPerKg: 26, baseScore: 320, baseCoins: 46,
    body: { len: 1.8, tall: 0.5, tail: 'fan', stripes: 0, fin: 'soft', whiskers: true },
    colors: { back: '#3d4a6b', belly: '#aebad4', fin: '#2c3752', stripe: '#232c42' },
    fight: { stamina: 85, surge: 1.0, surgeEvery: [2.6, 4.2], temper: 1.0 },
    note: 'Whiskers like antennae, weight like a wet log. Owns the night.',
  },
  {
    id: 'glasseel', name: 'Glass Eel', rarity: 'uncommon',
    spots: { reeds: 4, open: 5, deep: 7 },
    baits: { worm: 1.4, grub: 1.2, spoon: 0.5, fly: 0.8 },
    phases: { dawn: 0.8, morning: 0.7, golden: 1.0, dusk: 1.6, night: 1.9 },
    kg: [0.15, 0.9], cmPerKg: 95, baseScore: 150, baseCoins: 22,
    body: { len: 2.6, tall: 0.2, tail: 'ribbon', stripes: 0, fin: 'ribbon', glass: true },
    colors: { back: '#9fd8d4', belly: '#e8fbf8', fin: '#6fb8b2', stripe: '#5a9a94' },
    fight: { stamina: 34, surge: 0.9, surgeEvery: [1.1, 2.0], temper: 1.5 },
    note: 'Nearly invisible, entirely uncooperative. Slips every grip.',
  },
  {
    id: 'crownbass', name: 'Crown Bass', rarity: 'epic',
    spots: { reeds: 3, open: 8, deep: 6 },
    baits: { worm: 0.8, grub: 1.0, spoon: 2.4, fly: 1.2 },
    phases: { dawn: 1.4, morning: 1.0, golden: 1.7, dusk: 1.2, night: 0.5 },
    kg: [1.2, 5.6], cmPerKg: 32, baseScore: 520, baseCoins: 80,
    body: { len: 1.5, tall: 0.6, tail: 'fan', stripes: 1, fin: 'spiny', crown: true },
    colors: { back: '#2e6b4f', belly: '#e8f2c8', fin: '#1e4a35', stripe: '#173d2b' },
    fight: { stamina: 78, surge: 1.45, surgeEvery: [1.5, 2.6], temper: 1.35 },
    note: 'The lake\'s landlord. Jumps, shakes, and dares you to hold on.',
  },
  {
    id: 'dusksalmon', name: 'Dusk Salmon', rarity: 'epic',
    spots: { reeds: 0, open: 6, deep: 8 },
    baits: { worm: 0.5, grub: 0.6, spoon: 1.8, fly: 1.9 },
    phases: { dawn: 1.1, morning: 0.6, golden: 1.5, dusk: 2.2, night: 0.9 },
    kg: [1.0, 4.8], cmPerKg: 36, baseScore: 480, baseCoins: 74,
    body: { len: 1.75, tall: 0.44, tail: 'fork', stripes: 0, fin: 'soft', spots: true },
    colors: { back: '#8c4a5a', belly: '#ffd9c4', fin: '#6e3545', stripe: '#5a2a38' },
    fight: { stamina: 72, surge: 1.35, surgeEvery: [1.4, 2.5], temper: 1.3 },
    note: 'Runs upstream in its dreams. Every surge is a sprint.',
  },
  {
    id: 'pebbledace', name: 'Pebble Dace', rarity: 'common',
    spots: { reeds: 8, open: 5, deep: 2 },
    baits: { worm: 1.3, grub: 1.6, spoon: 0.6, fly: 1.1 },
    phases: { dawn: 1.1, morning: 1.5, golden: 1.0, dusk: 0.6, night: 0.15 },
    kg: [0.05, 0.3], cmPerKg: 70, baseScore: 30, baseCoins: 5,
    body: { len: 1.15, tall: 0.4, tail: 'fork', stripes: 1, fin: 'soft' },
    colors: { back: '#7a8a99', belly: '#eef3f6', fin: '#5a6a78', stripe: '#42525f' },
    fight: { stamina: 14, surge: 0.4, surgeEvery: [2.6, 4.2], temper: 0.6 },
    note: 'Small, silver, fearless. The first fish of every childhood.',
  },
  {
    id: 'lanternperch', name: 'Lantern Perch', rarity: 'rare',
    spots: { reeds: 2, open: 5, deep: 9 },
    baits: { worm: 1.0, grub: 1.3, spoon: 1.1, fly: 0.6 },
    phases: { dawn: 0.4, morning: 0.3, golden: 0.7, dusk: 1.7, night: 2.6 },
    kg: [0.3, 1.4], cmPerKg: 50, baseScore: 290, baseCoins: 42,
    body: { len: 1.25, tall: 0.66, tail: 'fan', stripes: 4, fin: 'spiny', glow: true },
    colors: { back: '#274b73', belly: '#ffe9a3', fin: '#e8b93a', stripe: '#16293f' },
    fight: { stamina: 40, surge: 1.05, surgeEvery: [1.7, 2.9], temper: 1.15 },
    note: 'Carries its own light into the drop-off. Glows when hooked.',
  },
  {
    id: 'willowtench', name: 'Willow Tench', rarity: 'uncommon',
    spots: { reeds: 9, open: 4, deep: 2 },
    baits: { worm: 1.8, grub: 1.0, spoon: 0.25, fly: 0.5 },
    phases: { dawn: 1.3, morning: 1.0, golden: 1.1, dusk: 1.2, night: 0.7 },
    kg: [0.5, 2.4], cmPerKg: 40, baseScore: 140, baseCoins: 20,
    body: { len: 1.4, tall: 0.56, tail: 'fan', stripes: 0, fin: 'soft' },
    colors: { back: '#5a6b2e', belly: '#e6e2a8', fin: '#c95f3a', stripe: '#44511f' },
    fight: { stamina: 52, surge: 0.75, surgeEvery: [2.2, 3.8], temper: 0.85 },
    note: 'Olive and gold, with red eyes and a stubborn streak.',
  },
  {
    id: 'phantomkoi', name: 'Phantom Koi', rarity: 'legendary',
    spots: { reeds: 1, open: 3, deep: 5 },
    baits: { worm: 0.7, grub: 0.8, spoon: 0.6, fly: 1.6 },
    phases: { dawn: 0.9, morning: 0.4, golden: 1.6, dusk: 1.8, night: 1.2 },
    kg: [2.0, 9.0], cmPerKg: 24, baseScore: 1200, baseCoins: 220,
    body: { len: 1.65, tall: 0.52, tail: 'ribbon', stripes: 0, fin: 'ribbon', patches: true, glow: true },
    colors: { back: '#f4f0e6', belly: '#ffffff', fin: '#e85a3a', stripe: '#d43a2a' },
    fight: { stamina: 110, surge: 1.6, surgeEvery: [1.6, 2.8], temper: 1.5 },
    note: 'White as moonlight, red as a seal stamp. Seen once a season.',
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// How likely each species is to answer this cast. Spot, bait, time of day
// and weather all tilt the table; fog emboldens the heavy deep fish.
const RARITY_WEIGHT = { common: 1, uncommon: 0.55, rare: 0.24, epic: 0.09, legendary: 0.028 };

export function speciesWeights({ spotId, baitId, phaseId, weatherId, inSpot }) {
  return SPECIES.map((sp) => {
    let w = (sp.spots[spotId] ?? 0) * (sp.baits[baitId] ?? 0.5) * (sp.phases[phaseId] ?? 1)
      * RARITY_WEIGHT[sp.rarity];
    if (weatherId === 'fog' && (sp.rarity === 'epic' || sp.rarity === 'legendary')) w *= 1.8;
    if (weatherId === 'rain' && sp.rarity === 'common') w *= 1.3;
    if (inSpot && (sp.rarity === 'rare' || sp.rarity === 'epic' || sp.rarity === 'legendary')) w *= 1.45;
    return { item: sp, weight: w };
  });
}

// Roll one fish: weight on a bell curve, length from weight, and a small
// chance the individual itself out-ranks its species (a trophy common).
export function rollFish(rng, species) {
  const t = rng.bell();
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * Math.pow(t, 1.25);
  const cm = Math.round(kg * species.cmPerKg * rng.range(0.92, 1.08) + 6);
  const trophy = t > 0.93;
  return { species, kg, cm, trophy, sizeT: t };
}

export function fishValue(fish) {
  const sp = fish.species;
  const sizeMul = 0.55 + fish.sizeT * 1.15 + (fish.trophy ? 0.6 : 0);
  return {
    score: Math.round(sp.baseScore * sizeMul),
    coins: Math.max(2, Math.round(sp.baseCoins * sizeMul)),
  };
}
