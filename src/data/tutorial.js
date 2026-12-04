// Tutorial (owner 2026-12-04: players found the controls hard). Four short lessons, one
// step at a time: the step's order written big on screen (do), the key under it (how), and
// one instructor line (say). The step is done when its check passes (src/sim/tutorial.js).
// First-time players are taken here straight after entering their name. No DOM here.
//
// Checks (and their numbers):
//   engine, cleared (rolled over the holding point), airborne, gearUp, gearDown,
//   altAbove / altBelow (ft), level (|VS| under maxFpm for holdS), throttleBack (out of
//   afterburner), slowBelow (kt), landed (on the runway, rolling), stopped,
//   wait (s: just read it), locked (air to ground missile locked), fired (a store gone),
//   targets (all objectives destroyed), flares, aamLocked, aamFired, kill (bandit down).
// Lesson start: air = { aheadM | beforeM, altFt, kt } starts in the air (no take-off);
// strike / dogfight: easier settings for the lesson.

export const TUTORIAL = {
  aircraft: 'jf17',     // every lesson (standard paint)
  goodS: 1.3,           // "GOOD!" shows this long between steps
  endS: 2.5,            // after the last step, the lesson ends this long later
  strikePastM: 250,     // air to ground: this far past the last target left, you're brought round again
  lessons: [
    {
      id: 'basics', name: 'Take-off and flying', note: 'Engine, take-off, gear, climb, level off.',
      mode: 'ferry',
      brief: ['Start up, taxi and take off.', 'Gear up, climb, level off, come back down.'],
      steps: [
        { check: 'engine', do: 'START THE ENGINE', how: 'PRESS E', say: 'Engine first. Press E.' },
        { check: 'cleared', do: 'TAXI TO THE HOLDING POINT', how: 'TAP ↑ FOR A LITTLE THROTTLE', say: 'A touch of throttle with UP. At the holding point you get full power by yourself.' },
        { check: 'airborne', do: 'TAKE OFF', how: 'AT ROTATE SPEED, HOLD ← TO LIFT THE NOSE', say: 'Watch the speed. At rotate speed, hold LEFT. Gently, don\'t scrape the tail!' },
        { check: 'gearUp', do: 'GEAR UP', how: 'PRESS G', say: 'Flying! Gear up with G before you rip it off.' },
        { check: 'altAbove', ft: 2000, do: 'CLIMB TO 2,000 FT', how: '← NOSE UP · → NOSE DOWN', say: 'Climb to two thousand feet. LEFT is nose up, RIGHT is nose down.' },
        { check: 'level', maxFpm: 500, holdS: 2, do: 'LEVEL OFF', how: 'TAP → TILL VS IS NEAR 0', say: 'Level off. VS on the panel near zero. Hold it there.' },
        { check: 'throttleBack', do: 'THROTTLE BACK', how: 'HOLD ↓ · OUT OF AFTERBURNER', say: 'Afterburner drinks fuel like water. Throttle back with DOWN.' },
        { check: 'altBelow', ft: 1200, do: 'DESCEND TO 1,000 FT', how: '→ NOSE DOWN, GENTLY', say: 'Down to a thousand feet. Easy on the stick!' },
        { check: 'level', maxFpm: 500, holdS: 2, do: 'LEVEL OFF AGAIN', how: '← TILL VS IS NEAR 0', say: 'Catch it. Level.' },
        { check: 'wait', s: 4, do: 'Z ZOOM · H KEYS · ESC PAUSE', how: 'THAT\'S THE BASICS', say: 'Z zooms, H shows the keys, Esc pauses. Next: landing.' },
      ],
    },
    {
      id: 'landing', name: 'Landing', note: 'Slow down, gear down, touch down, brake.',
      mode: 'ferry', air: { beforeM: 11000, altFt: 1800, kt: 240 },
      brief: ['You start in the air, the runway ahead.', 'Slow down, gear down, land and stop.'],
      steps: [
        { check: 'slowBelow', kt: 200, do: 'SLOW DOWN BELOW 200 KT', how: 'HOLD ↓ THROTTLE · HOLD B FOR THE AIR BRAKE', say: 'Runway ahead. Too fast! Throttle back with DOWN, air brake with B.' },
        { check: 'gearDown', do: 'GEAR DOWN', how: 'PRESS G · FLAPS FOLLOW', say: 'Gear down, G. Flaps come with it.' },
        { check: 'near', m: 1500, ft: 600, do: 'DESCEND TOWARD THE RUNWAY', how: 'AIM FOR ITS START · GLIDE MARKER ON THE PANEL', say: 'Nose down a little. Aim for the start of the runway, nice and steady.' },
        { check: 'landed', do: 'TOUCH DOWN', how: 'JUST ABOVE IT: THROTTLE ↓, A LITTLE ←', say: 'Close to the ground, raise the nose a touch. Main wheels first!' },
        { check: 'stopped', do: 'BRAKES', how: 'HOLD B TILL YOU STOP', say: 'Down! Hold B, stop it!' },
      ],
    },
    {
      id: 'ground', name: 'Air to ground', note: 'Lock a target, fire, destroy it.',
      mode: 'strike', air: { aheadM: -7000, altFt: 1500, kt: 380 },
      strike: { objectives: 2, aaa: 0, sams: 0 },
      brief: ['You start in the air, two targets ahead.', 'Lock, fire, destroy both.'],
      steps: [
        { check: 'wait', s: 3, do: 'TARGETS AHEAD', how: 'FOLLOW THE AMBER ARROW', say: 'Two targets ahead. The amber arrow shows where.' },
        { check: 'locked', do: 'GET A LOCK', how: 'KEEP FLYING AT THEM · WAIT FOR LOCKED', say: 'Point at them. The weapon card says LOCKED when it\'s ready.' },
        { check: 'fired', do: 'FIRE!', how: 'PRESS SPACE', say: 'Locked! SPACE! Send it!' },
        { check: 'targets', do: 'DESTROY BOTH TARGETS', how: 'LOCK · SPACE · OR THE GUN: HOLD V', say: 'Next one. Lock and fire again, or go low and use the gun, V.' },
      ],
    },
    {
      id: 'air', name: 'Air to air', note: 'Flares, missile lock, guns, shoot him down.',
      mode: 'dogfight', opponent: 'mig21', total: 1, air: { aheadM: -2500, altFt: 5000, kt: 400 },
      brief: ['You start in the air. One MiG-21.', 'Flares, missile, guns: shoot him down.'],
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
