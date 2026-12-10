// Tutorial (owner 2026-12-04: players found the controls hard). Four short lessons, one
// step at a time: the step's order written big on screen (do), the key under it (how), and
// no instructor talk or warnings. The step is done when its check passes (src/sim/tutorial.js).
// First-time players are taken here straight after entering their name. No DOM here.
//
// Checks (and their numbers):
//   engine, cleared (rolled over the holding point), airborne, gearUp, gearDown,
//   altAbove / altBelow (ft), level (|VS| under maxFpm for holdS), throttleBack (max), slowBelow (kt), landed (on the runway, rolling), stopped,
//   wait (s: just read it), locked (missile locked / guided bomb on a target), fired (a store gone),
//   targets (all objectives destroyed), flares, aamLocked, aamFired, kill (bandit down),
//   helicopters: rotor (up to speed), hover (|VS| under maxFpm and slower than kt, for holdS),
//   fastAbove (kt), facing (dir: 1 right, -1 left).
// Lesson start: air = { aheadM | beforeM, altFt, kt } starts in the air (no take-off);
// strike / dogfight: easier settings for the lesson.

export const TUTORIAL = {
  times: ['dawn', 'day', 'dusk'], // one at random, never night; no time-of-day choice (owner 2026-12-04)
  goodS: 1.3,           // "GOOD!" shows this long between steps
  endS: 2.5,            // after the last step, the lesson ends this long later
  strikePastM: 250,     // air to ground: this far past the last target left, you're brought round again
  // Each lesson flies the jet best suited to it (owner 2026-12-04), standard paint.
  lessons: [
    // Owner 2026-12-04: keep it simple. Each step: one short order and the key, nothing
    // else (no instructor talk, no warnings). {rotate} = the jet's rotate speed.
    {
      id: 'basics', name: 'Take-off and flying', note: 'Engine, take-off, gear, climb, level off.',
      aircraft: 'mushshak', mode: 'ferry', // the PAF's first trainer: slow and forgiving
      // Written on screen first, introS seconds, before the first order (owner 2026-12-04).
      intro: { t: 'WELCOME TO PAF ACADEMY ASGHAR KHAN', s: 'TODAY YOU WILL LEARN THE BASICS OF FLYING', introS: 5 },
      brief: ['Mushshak, the PAF\'s first trainer.', 'Take off, climb, level off, come back down.'],
      steps: [
        { check: 'engine', do: 'START THE ENGINE', how: 'PRESS E' },
        { check: 'cleared', do: 'ROLL TO THE RUNWAY', how: 'HOLD ↑ FOR A MOMENT' },
        { check: 'airborne', do: 'TAKE OFF', how: 'AT {rotate} KT, HOLD ←' },
        { check: 'gearUp', do: 'GEAR UP', how: 'PRESS G' },
        { check: 'altAbove', ft: 1000, do: 'CLIMB TO 1,000 FT', how: 'HOLD ←' },
        { check: 'level', maxFpm: 400, holdS: 2, do: 'FLY LEVEL', how: 'TAP → OR ← TILL V/S IS 0' },
        { check: 'throttleBack', max: 0.8, do: 'LESS POWER', how: 'HOLD ↓' },
        { check: 'altBelow', ft: 550, do: 'DESCEND TO 500 FT', how: 'HOLD →' },
        { check: 'level', maxFpm: 400, holdS: 2, do: 'FLY LEVEL', how: 'TAP ← OR → TILL V/S IS 0' },
        { check: 'wait', s: 4, do: 'WELL DONE', how: 'Z ZOOM · H KEYS · ESC PAUSE' },
      ],
    },
    {
      id: 'landing', name: 'Landing', note: 'Slow down, gear down, touch down, brake.',
      aircraft: 'k8', mode: 'ferry', air: { beforeM: 6500, altFt: 1200, kt: 190 }, // the jet trainer
      brief: ['K-8 jet trainer, in the air, the runway ahead.', 'Slow down, gear down, land and stop.'],
      steps: [
        { check: 'slowBelow', kt: 150, do: 'SLOW DOWN', how: 'HOLD ↓ AND B' },
        { check: 'gearDown', do: 'GEAR DOWN', how: 'PRESS G' },
        { check: 'near', m: 1500, ft: 500, do: 'FLY DOWN TO THE RUNWAY', how: 'TAP → · AIM FOR ITS START' },
        { check: 'landed', do: 'LAND', how: 'JUST ABOVE THE GROUND, TAP ←' },
        { check: 'stopped', do: 'STOP', how: 'HOLD B' },
      ],
    },
    {
      id: 'ground', name: 'Air to ground', note: 'Line up, bomb, destroy two targets.',
      aircraft: 'f16a', mode: 'strike', air: { aheadM: -6000, altFt: 1500, kt: 360 }, // laser-guided bombs
      strike: { objectives: 2, aaa: 0, sams: 0 },
      brief: ['F-16A with laser-guided bombs, in the air.', 'Two targets ahead: bomb both.'],
      steps: [
        { check: 'altBelow', ft: 1100, do: 'DESCEND TO 1,000 FT', how: 'HOLD →' },
        { check: 'locked', do: 'FLY TO THE TARGET', how: 'WAIT TILL THE SIGHT (TOP LEFT) TURNS GREEN' },
        { check: 'fired', do: 'DROP!', how: 'PRESS SPACE' },
        { check: 'targets', do: 'BOMB THE OTHER TARGET', how: 'WAIT FOR GREEN · PRESS SPACE' },
      ],
    },
    {
      id: 'air', name: 'Air to air', note: 'Flares, missile lock, guns, shoot him down.',
      aircraft: 'j10c', mode: 'dogfight', opponent: 'mig21', total: 1, air: { aheadM: -2500, altFt: 5000, kt: 400 }, // air superiority
      brief: ['J-10C, in the air. One MiG-21.', 'Flares, missile, guns: shoot him down.'],
      steps: [
        { check: 'flares', do: 'TRY YOUR FLARES', how: 'PRESS X' },
        { check: 'bandit', do: 'FLY AT THE MIG-21', how: '{bandit}' },
        { check: 'aamLocked', do: 'LOCK ON', how: 'NOSE AT HIM · WAIT FOR THE BEEP' },
        { check: 'aamFired', do: 'FIRE!', how: 'PRESS SPACE' },
        { check: 'kill', do: 'SHOOT HIM DOWN', how: 'SPACE AGAIN · OR HOLD V FOR THE GUN' },
      ],
    },
    // Helicopter lesson (owner 2026-12-10: the Alouette III, the first training helicopter).
    // heli: not one of the four lessons for the wings.
    {
      id: 'heli', name: 'Helicopter', note: 'Lift off, hover, fly, turn round, land.', heli: true,
      aircraft: 'alouette3', mode: 'ferry',
      intro: { t: 'HELICOPTER TRAINING', s: 'THE ALOUETTE III, THE PAF\'S TRAINING HELICOPTER', introS: 4 },
      brief: ['Alouette III, on the ground at Risalpur.', 'Lift off, hover, fly, turn round and land.'],
      steps: [
        { check: 'engine', do: 'START THE ENGINE', how: 'PRESS E' },
        { check: 'rotor', do: 'WAIT FOR THE ROTOR', how: 'IT SPINS UP BY ITSELF' },
        { check: 'airborne', do: 'LIFT OFF', how: 'HOLD ↑' },
        { check: 'altAbove', ft: 150, do: 'CLIMB TO 150 FT', how: 'KEEP HOLDING ↑' },
        { check: 'hover', maxFpm: 250, kt: 12, holdS: 3, do: 'HOVER', how: 'TAP ↑ ON AND OFF · KEEP V/S NEAR 0' },
        { check: 'fastAbove', kt: 50, do: 'FLY RIGHT', how: 'HOLD → · KEEP TAPPING ↑' },
        { check: 'facing', dir: -1, do: 'TURN ROUND', how: 'HOLD ← · IT SLOWS, THEN TURNS' },
        { check: 'landed', do: 'LAND', how: 'SLOW DOWN · SINK · TAP ↑ JUST ABOVE THE GROUND' },
      ],
    },
  ],
  // Rearmed / brought round in the air-to-ground lesson: shown this long in place of the order.
  flashS: 2.5,
  // All four lessons done: the wings (owner 2026-12-04).
  wings: { badge: 'white', head: 'CONGRATULATIONS, PILOT', lines: ['You have earned your wings.', 'You\'re now ready for combat.'] },
};

export const lessonById = (id) => TUTORIAL.lessons.find((l) => l.id === id) || TUTORIAL.lessons[0];
export const nextLesson = (id) => { const i = TUTORIAL.lessons.findIndex((l) => l.id === id); return i >= 0 ? TUTORIAL.lessons[i + 1] || null : null; };
