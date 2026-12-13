// The tackle shop, open between casts (and any time you press S — the
// day clock politely waits). Every upgrade changes a number the player
// can feel: cast reach, line strength, reel speed, baits, cooler room.

export const UPGRADES = [
  {
    id: 'rod', name: 'Rod', icon: '🎣', max: 5,
    costs: [40, 90, 170, 300, 480],
    blurb: 'Longer casts, softer hands: tension builds slower.',
    effect: (lvl) => `reach +${lvl * 26}px · tension −${lvl * 7}%`,
  },
  {
    id: 'line', name: 'Line', icon: '🧵', max: 5,
    costs: [35, 80, 150, 260, 420],
    blurb: 'Braided line that forgives a late release.',
    effect: (lvl) => `snap limit ${100 + lvl * 9}`,
  },
  {
    id: 'reel', name: 'Reel', icon: '⚙️', max: 5,
    costs: [45, 100, 190, 320, 500],
    blurb: 'Win ground faster and tire fish sooner.',
    effect: (lvl) => `reel speed +${lvl * 19}%`,
  },
  {
    id: 'lurebox', name: 'Lure Box', icon: '🧰', max: 2,
    costs: [60, 140],
    blurb: 'Level 1 unlocks the Spoon. Level 2 unlocks the Dusk Fly.',
    effect: (lvl) => (lvl === 0 ? 'worm + grub' : lvl === 1 ? '+ spoon' : '+ spoon + dusk fly'),
  },
  {
    id: 'cooler', name: 'Cooler', icon: '🧊', max: 4,
    costs: [30, 70, 140, 240],
    blurb: 'A bigger cooler pays a freshness bonus on every fish.',
    effect: (lvl) => `coin bonus +${lvl * 12}%`,
  },
];

export function upgradeById(id) {
  return UPGRADES.find((u) => u.id === id);
}

export function nextCost(gear, id) {
  const u = upgradeById(id);
  const lvl = gear[id] || 0;
  return lvl >= u.max ? null : u.costs[lvl];
}

// Returns a result the HUD can narrate; mutates gear/coins only on success.
export function buyUpgrade(state, id) {
  const u = upgradeById(id);
  const lvl = state.gear[id] || 0;
  if (lvl >= u.max) return { ok: false, message: `${u.name} is already top of the range.` };
  const cost = u.costs[lvl];
  if (state.coins < cost) {
    return { ok: false, message: `Need ${cost} coins for ${u.name} — you have ${state.coins}.` };
  }
  state.coins -= cost;
  state.gear[id] = lvl + 1;
  if (id === 'lurebox') {
    state.unlockedBaits = state.gear.lurebox >= 2
      ? ['worm', 'grub', 'spoon', 'fly']
      : ['worm', 'grub', 'spoon'];
    return { ok: true, message: state.gear.lurebox >= 2 ? 'Dusk Fly unlocked!' : 'Spoon unlocked!' };
  }
  return { ok: true, message: `${u.name} upgraded to level ${state.gear[id]}.` };
}

export function coolerBonus(gear) {
  return 1 + (gear.cooler || 0) * 0.12;
}
