// Helicopter attack mission (owner 2026-12-12). No DOM.
// Owner's choices: the Z-10ME (Pakistan Army) from Kamra; two stages: first the enemy camp in
// the hills, then their armour column on the road beyond (order reversed by the owner, 2026-12-12); the 23 mm gun (V) and guided
// missiles (Space, lock first), no rockets; the enemy fires guns only (AA guns, no SAMs);
// then land at an Army forward base ahead. Runs on the air-to-ground machinery
// (src/sim/flight.js, src/sim/combat.js): units from GROUND_UNITS, AA guns from AIR_DEFENCE.
// Distances in m from the home base's threshold.

export const HELI_ATTACK = {
  base: 'kamra',
  theme: 'north',
  // Stage 2: the column, on the road past the hills, driving slowly toward you (vehicles gapM
  // apart); the lead vehicle halts at stopM (the foot of the hills).
  column: { startM: 4700, stopM: 4200, gapM: 34, ms: 2.5, units: ['tank', 'apc', 'aaa', 'tank', 'apc'] },
  // Stage 1: their camp, in the valleys between ridges. Ridges: x = where it starts, w = its
  // width, h = its height (m); the helicopter can land on them, fly into them, hide behind
  // them (the AA guns can't see through a ridge, nor can rounds or missiles pass it).
  ridges: [
    { x: 2600, w: 340, h: 55 },
    { x: 3170, w: 280, h: 72 },
    { x: 3730, w: 320, h: 62 },
  ],
  camp: [
    { kind: 'bunker', x: 2990 }, { kind: 'aaa', x: 3080 },
    { kind: 'fuel', x: 3530 }, { kind: 'launcher', x: 3600 }, { kind: 'aaa', x: 3670 },
  ],
  // The Army forward base you land at: a helipad this far past the column's last vehicle.
  fob: { gapM: 1500, padM: 36, name: 'Army forward base', short: 'FWD BASE' },
  look: {
    rock: '#7d7f86', rockDark: '#585b63', snow: '#eef2f6', snowShade: '#c9d3df', snowFrom: 0.78, // snow above this share of the height
    pad: '#5f625e', padMark: '#f2f2ee', sandbag: '#b7a77d', tent: '#6f7a4f', flagPole: '#cfd2d6',
  },
};
