// Tutorial (owner 2026-12-04: players found the controls hard). Four short lessons, one
// step at a time: the step's order written big on screen (do), the key under it (how), and
// one instructor line (say). The step is done when its check passes (src/sim/tutorial.js).
// First-time players are taken here straight after entering their name. No DOM here.
//
// Checks (and their numbers):
//   engine, cleared (rolled over the holding point), airborne, gearUp, gearDown,
//   altAbove / altBelow (ft), level (|VS| under maxFpm for holdS), throttleBack (max), slowBelow (kt), landed (on the runway, rolling), stopped,
//   wait (s: just read it), locked (missile locked / guided bomb on a target), fired (a store gone),
//   targets (all objectives destroyed), flares, aamLocked, aamFired, kill (bandit down).
// Lesson start: air = { aheadM | beforeM, altFt, kt } starts in the air (no take-off);
// strike / dogfight: easier settings for the lesson.

export const TUTORIAL = {
  time: 'day',          // always flown by day (owner 2026-12-04: no time of day in the tutorial)
  goodS: 1.3,           // "GOOD!" shows this long between steps
  endS: 2.5,            // after the last step, the lesson ends this long later
  strikePastM: 250,     // air to ground: this far past the last target left, you're brought round again
  // Each lesson flies the jet best suited to it (owner 2026-12-04), standard paint.
  lessons: [
    {
      id: 'basics', name: 'Take-off and flying', note: 'Engine, take-off, gear, climb, level off.',
      aircraft: 'mushshak', mode: 'ferry', // the PAF's first trainer: slow and forgiving
      brief: ['Mushshak, the PAF\'s first trainer.', 'Start up, take off, climb, level off, come back down.'],
      steps: [
        { check: 'engine', do: 'START THE ENGINE', how: 'PRESS E', say: 'Engine first. Press E.' },
        { check: 'cleared', do: 'TAXI TO THE HOLDING POINT', how: 'TAP ↑ FOR A LITTLE THROTTLE', say: 'A touch of throttle with UP. At the holding point you get full power by yourself.' },
        { check: 'airborne', do: 'TAKE OFF', how: 'AT ROTATE SPEED, HOLD ← TO LIFT THE NOSE', say: 'Watch the speed. At rotate speed, hold LEFT. Gently, don\'t scrape the tail!' },
        { check: 'gearUp', do: 'GEAR UP', how: 'PRESS G', say: 'Flying! Gear up with G.' },
        { check: 'altAbove', ft: 1000, do: 'CLIMB TO 1,000 FT', how: '← NOSE UP · → NOSE DOWN', say: 'Climb to a thousand feet. LEFT is nose up, RIGHT is nose down.' },
        { check: 'level', maxFpm: 400, holdS: 2, do: 'LEVEL OFF', how: 'TAP → TILL VS IS NEAR 0', say: 'Level off. VS on the panel near zero. Hold it there.' },
        { check: 'throttleBack', max: 0.8, do: 'THROTTLE BACK', how: 'HOLD ↓ TILL THR READS 80 OR LESS', say: 'Cruise power. Throttle back with DOWN. Watch THR on the panel.' },
        { check: 'altBelow', ft: 550, do: 'DESCEND TO 500 FT', how: '→ NOSE DOWN, GENTLY', say: 'Down to five hundred feet. Easy on the stick!' },
        { check: 'level', maxFpm: 400, holdS: 2, do: 'LEVEL OFF AGAIN', how: '← TILL VS IS NEAR 0', say: 'Catch it. Level.' },
        { check: 'wait', s: 4, do: 'Z ZOOM · H KEYS · ESC PAUSE', how: 'THAT\'S THE BASICS', say: 'Z zooms, H shows the keys, Esc pauses. Next: landing.' },
      ],
    },
    {
      id: 'landing', name: 'Landing', note: 'Slow down, gear down, touch down, brake.',
      aircraft: 'k8', mode: 'ferry', air: { beforeM: 6500, altFt: 1200, kt: 190 }, // the jet trainer
      brief: ['K-8 jet trainer, in the air, the runway ahead.', 'Slow down, gear down, land and stop.'],
      steps: [
        { check: 'slowBelow', kt: 150, do: 'SLOW DOWN BELOW 150 KT', how: 'HOLD ↓ THROTTLE · HOLD B FOR THE AIR BRAKE', say: 'Runway ahead. Too fast! Throttle back with DOWN, air brake with B.' },
        { check: 'gearDown', do: 'GEAR DOWN', how: 'PRESS G · FLAPS FOLLOW', say: 'Gear down, G. Flaps come with it.' },
        { check: 'near', m: 1500, ft: 500, do: 'DESCEND TOWARD THE RUNWAY', how: 'AIM FOR ITS START · NICE AND STEADY', say: 'Nose down a little. Aim for the start of the runway, nice and steady.' },
        { check: 'landed', do: 'TOUCH DOWN', how: 'JUST ABOVE IT: THROTTLE ↓, A LITTLE ←', say: 'Close to the ground, raise the nose a touch. Main wheels first!' },
        { check: 'stopped', do: 'BRAKES', how: 'HOLD B TILL YOU STOP', say: 'Down! Hold B, stop it!' },
      ],
    },
    {
      id: 'ground', name: 'Air to ground', note: 'Line up, bomb, destroy two targets.',
      aircraft: 'f16a', mode: 'strike', air: { aheadM: -6000, altFt: 1500, kt: 360 }, // laser-guided bombs
      strike: { objectives: 2, aaa: 0, sams: 0 },
      brief: ['F-16A with laser-guided bombs, in the air.', 'Two targets ahead: bomb both.'],
      steps: [
        { check: 'wait', s: 3, do: 'TARGETS AHEAD', how: 'FOLLOW THE AMBER ARROW', say: 'Two targets ahead. The amber arrow shows where.' },
        { check: 'altBelow', ft: 1100, do: 'GET DOWN TO 1,000 FT', how: '→ NOSE DOWN, GENTLY', say: 'Lower. A thousand feet. Gently!' },
        { check: 'locked', do: 'TARGET IN THE BRACKET', how: 'WATCH THE SIGHT, TOP LEFT · WAIT FOR GREEN', say: 'The sight top left: when the target sits in the bracket it goes green.' },
        { check: 'fired', do: 'RELEASE!', how: 'PRESS SPACE', say: 'Green! SPACE! Bombs away!' },
        { check: 'targets', do: 'DESTROY BOTH TARGETS', how: 'BRACKET · SPACE · OR THE GUN: HOLD V', say: 'Next one. Same again, or go low and use the gun, V.' },
      ],
    },
    {
      id: 'air', name: 'Air to air', note: 'Flares, missile lock, guns, shoot him down.',
      aircraft: 'j10c', mode: 'dogfight', opponent: 'mig21', total: 1, air: { aheadM: -2500, altFt: 5000, kt: 400 }, // air superiority
      brief: ['J-10C, in the air. One MiG-21.', 'Flares, missile, guns: shoot him down.'],
      steps: [
        { check: 'flares', do: 'PRACTISE FLARES', how: 'PRESS X', say: 'Missile coming at you? X for flares. Try it now.' },
        { check: 'bandit', do: 'FIND THE BANDIT', how: 'FOLLOW THE RED MARKER', say: 'Bandit inbound. Follow the red marker.' },
        { check: 'aamLocked', do: 'GET A MISSILE LOCK', how: 'NOSE ON HIM · KEEP HIM IN THE SEEKER', say: 'Nose on him. Hold it till you hear the lock tone.' },
        { check: 'aamFired', do: 'FIRE!', how: 'PRESS SPACE', say: 'LOCK! Space, fire!' },
        { check: 'kill', do: 'SHOOT HIM DOWN', how: 'MISSILE: SPACE · GUN: HOLD V', say: 'Finish him. Missile again, or get close and hold V.' },
      ],
    },
  ],
};

export const lessonById = (id) => TUTORIAL.lessons.find((l) => l.id === id) || TUTORIAL.lessons[0];
export const nextLesson = (id) => { const i = TUTORIAL.lessons.findIndex((l) => l.id === id); return i >= 0 ? TUTORIAL.lessons[i + 1] || null : null; };
