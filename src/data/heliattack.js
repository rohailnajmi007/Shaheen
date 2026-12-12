// Helicopter attack mission (owner 2026-12-12). No DOM.
// Owner's choices: the Z-10ME (Pakistan Army) from Kamra; two stages: first an enemy armour
// column on the road, then their camp in the hills behind it; the 23 mm gun (V) and guided
// missiles (Space, lock first), no rockets; the enemy fires guns only (AA guns, no SAMs);
// then land at an Army forward base ahead. Runs on the air-to-ground machinery
// (src/sim/flight.js, src/sim/combat.js): units from GROUND_UNITS, AA guns from AIR_DEFENCE.
// Distances in m from the home base's threshold.

export const HELI_ATTACK = {
  base: 'kamra',
  theme: 'north',
  // Stage 1: the column, on the road, driving slowly back toward you (vehicles gapM apart).
  column: { startM: 3600, gapM: 34, ms: 2.5, units: ['tank', 'apc', 'aaa', 'tank', 'apc'] },
  // Stage 2: their camp, in the valleys between ridges. Ridges: x = where it starts, w = its
  // width, h = its height (m); the helicopter can land on them, fly into them, hide behind
  // them (the AA guns can't see through a ridge, nor can rounds or missiles pass it).
  ridges: [
    { x: 4250, w: 340, h: 55 },
    { x: 4820, w: 280, h: 72 },
    { x: 5380, w: 320, h: 62 },
  ],
  camp: [
    { kind: 'bunker', x: 4640 }, { kind: 'aaa', x: 4730 },
    { kind: 'fuel', x: 5180 }, { kind: 'launcher', x: 5250 }, { kind: 'aaa', x: 5320 },
  ],
  // The Army forward base you land at: a helipad this far past the last ridge's end.
  fob: { gapM: 1500, padM: 36, name: 'Army forward base', short: 'FWD BASE' },
  look: {
    rock: '#7d7f86', rockDark: '#585b63', snow: '#eef2f6', snowShade: '#c9d3df', snowFrom: 0.78, // snow above this share of the height
    pad: '#5f625e', padMark: '#f2f2ee', sandbag: '#b7a77d', tent: '#6f7a4f', flagPole: '#cfd2d6',
  },
};
