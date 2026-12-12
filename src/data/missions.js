// Missions (owner 2026-12-04): the MISSIONS side of the start screen (FREE FLIGHT is the
// ferry / air to ground / air to air / Sherdils flights). Each mission: which jets fly it;
// ready: false shows the card as COMING SOON (can't be picked yet). No DOM here.
export const MISSIONS = [
  {
    id: 'scramble',
    name: 'Scramble',
    note: 'Run to your jet, intercept, refuel from the IL-78, land.',
    // Owner: only these. F-16s take the IL-78's boom on top of the fuselage; the J-10C and
    // JF-17 put their probes in its basket.
    aircraft: ['f16a', 'f16d', 'j10c', 'jf17'],
    ready: true,
  },
  {
    // Owner 2026-12-04: the second mission. An Air Marshal on board from PAF Base Nur
    // Khan to the base you choose (dest: the destination page): smooth and on time.
    id: 'vip',
    name: 'VIP flying',
    note: 'Fly the Air Marshal smoothly, land softly, arrive on time.',
    aircraft: ['phenom', 'falcon20', 'gulfstream', 'c130', 'a321'],
    dest: true,
    ready: true,
  },
  {
    // Owner 2026-12-10: helicopter rescue. Owner 2026-12-12: over the sea (it was a combat
    // rescue in the desert). Mi-17 and AW139 (owner). Numbers: SEA_RESCUE in src/data/rescue.js.
    id: 'sea',
    name: 'Sea rescue',
    note: 'Winch a ditched pilot out of the sea, land on a rolling frigate deck.',
    aircraft: ['mi17', 'aw139'],
    ready: true,
  },
  {
    // Owner 2026-12-12: helicopter attack, Z-10ME. Flies on the air-to-ground machinery
    // (mode: 'strike'); numbers: HELI_ATTACK in src/data/heliattack.js.
    id: 'heliattack',
    name: 'Helicopter attack',
    note: 'Hit an armour column, then their camp in the hills. Land at the forward base.',
    aircraft: ['z10me'],
    mode: 'strike',
    ready: true,
  },
];

export const missionById = (id) => MISSIONS.find((m) => m.id === id) || MISSIONS[0];
