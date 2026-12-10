# Helicopters

Owner request 2026-12-10: a new section of the game. The era page (Free flight) has a
third button, **Helicopters**, next to 1965/71 War and Modern day. Four helicopters from
the owner's art. The Alouette III is the trainer, with its own tutorial lesson. Rescue
and attack missions for the others come next (owner).

## The four

| Helicopter | Role | Rank | Home base | Top speed | Weight | Rotor |
|---|---|---|---|---|---|---|
| Alouette III | trainer | AVN CDT | Risalpur | 113 kt | 2.2 t | 3 blades, 11 m |
| Mi-17 | transport | SQN LDR | Nur Khan | 135 kt | 11.1 t | 5 blades, 21.3 m |
| Z-10ME (Pakistan Army) | attack | MAJ | Kamra | 162 kt | 5.8 t | 5 blades, 13 m |
| AW139 | utility / rescue | FLT LT | Nur Khan | 167 kt | 6.4 t | 5 blades, 13.8 m |

- Home bases were the owner's pick ("spread out"). Ranks are my picks; the Z-10ME is an Army
  helicopter, so it gets an Army rank (Major).
- Data: `HELI_COMMON` and the four entries at the end of `src/data/aircraft.js`
  (`era: 'heli'`, `heli: true`, `modes: ['ferry']` for now).
- Cards show `kit` (what it carries) in place of the weapons line.

## Controls (owner 2026-12-10)

- **Up (hold):** rotor lift. Let go and the lift drops: it sinks, slowly.
- **Right:** lean forward and fly on. **Left:** lean back: slow down, then crawl backwards.
- **It always faces right** (owner 2026-12-10: no turning round; never add features the owner
  didn't ask for without asking first).
- **No Down key.** Space is kept for the rescue rope or the guns (missions to come).
- **E:** engine. The rotor takes `engineSpoolS` (8-10 s) to spin up; it cannot lift off before.
- **No hover assist** (owner: realistic): it keeps drifting and sinking unless you fly it.
  You hover by tapping Up on and off.
- Key help in the HUD: `HELI_KEY_HELP` in `src/input.js`.

## Flight model (`src/sim/heli.js`)

`Heli` extends the jet `Aircraft` (fuel, engine, G and events are shared), with its own
controls, pitch and forces.
- Lift = weight x `liftIdle`..`liftMax` (with the collective) x rotor rpm squared, along the
  tilted disc. Up ramps the collective in `collectiveS`.
- Drag: horizontal sized so `maxSpeedKt` is the top speed at `maxTiltDeg`; vertical so the
  most it sinks with Up let go is `sinkMs`.
- The body's pitch shows the disc tilt: nose down speeding up, nose up slowing down.
- **Lean (owner 2026-12-10, third pass):** the owner asked for a much bigger lean, then
  rejected a quick, springy one (it bounced past level when let go) as cartoonish.
  - Size: forward up to `maxTiltDeg` (30-40), back up to `backTiltDeg` (30; owner: 15 was too little).
  - Movement: the lean rate builds up (`tiltAccelDeg`), is capped at `tiltRateDeg` (25-34
    deg/s; owner: 7-11, 11-16, 14-21 were too slow) and eases off as the lean arrives (`tiltEase`). It
    never overshoots: full lean takes about 1.5 s, and so does letting go back to level.
  - Leaning back while moving forward brakes harder (`flareGain` 1.4). From top speed to
    10 kt: 8-10 s leaning back, 32-44 s with the keys let go (`coastDrag`, a little
    slowing even when level).
  - Backwards it drags far more (`backDragMult`): 35-42 kt at most.
  - Top speeds are unchanged (drag sized with the bigger lean).
- `pos.x` / `vel.x` are world (+x right).
- Measured (headless, 2026-12-10): lift-off 6-9 s after engine start, climb 1,000-1,300
  ft/min, sink with Up let go 820-930 ft/min, top speeds 111-157 kt.

## Landing

Anywhere flat: a field, a base, the runway.
- Crash: harder than `hardFpm` (750 ft/min), tilted more than `maxTouchDeg` (rotor strike),
  or faster than `maxTouchKt` along the ground (tips over).
- Otherwise it rolls to a stop (`groundBrake`).
  - At the destination base: the flight ends, graded like the jets (`perfectFpm` etc.).
  - At a base on the way: the refuelling stop.
  - Anywhere else: you may lift off again; the instructor says how far the destination is.
- Flown 9 km back past the home base: lost.
- No taxi: the helicopter starts where the jets start their taxi and lifts straight off.
- On-screen prompt on the ground: START THE ENGINE, ROTOR SPINNING UP (%), LIFT OFF (`heliCue`).

## Art and rotors

- Owner's art in `docs/reference/{alouette3,mi17,z10me,aw139}_source.png`.
- `python tools/make_heli_sprites.py [name] [--debug]`:
  - removes the background and the caption;
  - cuts the main rotor blades off (all but the hub and mast) and the tail rotor blades;
  - fills the holes in the boom behind them, clears enclosed white (the Alouette's open tail
    boom and rotor guard);
  - drops loose specks;
  - scales from the real rotor diameter (twice true size, like the jets);
  - prints `pivot`, `rotor.hub`, `rotor.r`, `tailRotor.hub`, `tailRotor.r`.
- The game draws the rotors (`src/render/heli.js`):
  - **Main rotor, edge-on:** each blade is a bar from the hub, length r x cos(angle); far blades
    a touch higher (`DISC_TILT`). Stopped, the tips sag (`droop`) and straighten as it spins
    up. Tip colour (`tip`).
  - **Tail rotor, face-on:** spokes round the hub, tip colour or the AW139's red stripes.
  - Spinning up, the blades fade into a blurred disc (`BLUR`).
  - Turn rates: `revS` (real main rotor speeds; tail rotors slowed so they don't strobe).
- Sound (`src/audio.js`, `HELI_SOUND`): band-passed roar chopped at the blade passing rate
  (`revS` x blades) over a turbine whine.
- Camera: looks ahead either way (`HELI_LOOK` in `src/render/renderer.js`).

## Tutorial

Fifth lesson, "Helicopter" (`heli: true` in `src/data/tutorial.js`). Not one of the four
lessons for the wings, so the wings and the KAAN unlock are unchanged. Alouette III from
Risalpur.

Steps:
1. Engine.
2. Wait for the rotor.
3. Lift off.
4. Climb to 150 ft.
5. Hover 3 s (|V/S| < 250 ft/min, < 12 kt).
6. Fly right to 50 kt.
7. Slow down below 10 kt (lean back).
8. Land anywhere.

New checks: `rotor`, `hover`, `fastAbove`. A bot flies it in about 70 s.

## Combat rescue (CSAR, owner 2026-12-10)

The first of four rescue missions. The owner liked all four ideas (combat rescue, flood,
mountain, sea) and chose combat rescue first. Missions page, fourth card. Owner's choices:
Mi-17 and AW139; rope and people drawn in code; light gusts. Kept to what was proposed: no
enemy fire.
- Data: `CSAR` in `src/data/rescue.js`. Sim: `src/sim/rescue.js`. Drawing: `src/render/rescue.js`.
- **Route:** take off from Nur Khan; the pilot is down 3.5 km out over desert (enemy ground).
  Afterwards fly on to a friendly base 6 km further (any other base, at random, shown from
  the start). The helicopter only faces right, so the way out is forward.
- **The pilot:** waves next to a parachute; orange smoke marks the spot. An off-screen
  marker shows the distance.
- **The enemy:** a squad of six walks toward the pilot from 750 m past them (2.6 m/s, about
  4:45). If they get within 12 m before the pilot is on the hook: mission failed.
- **Pickup:**
  - Hover low and steady over the pilot: slower than 6 kt, |V/S| under 350 ft/min.
  - Space lowers the hoist cable (4 m/s, 45 m long; Space again raises it). The hook trails
    behind as you move.
  - With the hook within 4 m of the pilot, low, and you steady, the pilot clips on.
  - The pilot is then winched up in 7 s of steady hovering; the winch stops while you aren't
    steady.
  - Hoist point per helicopter: `hoist` (texture px) in `src/data/aircraft.js`.
- **Touching down within 200 m of the pilot:** mission failed (use the hoist).
- **Gusts:** a sideways push up to 0.5 m/s², changing every 3-7 s, eased in (`windAx` on
  the helicopter).
- **Prompts at the top:**
  - FLY TO THE DOWNED PILOT (km, the enemy's time).
  - HOVER OVER THE PILOT.
  - CABLE DOWN (hook short / past, fly lower).
  - WINCHING UP %, or STEADY! (winch stopped).
  - PILOT ON BOARD.
- **Briefing and debrief:** the debrief shows the pilot rescued or not, time to spare, how
  steady you held the winch, and the recovery landing. Failed without a crash = grade
  `FAILED` (`failMission` in `src/sim/flight.js`).
- **Score:** the landing, plus 1000 for the rescue, 3 a second to spare, up to 300 for a
  steady winch.
- **Measured (headless bot, careful hover):** the pilot on board with about 90 s to spare,
  in both helicopters.

## Next (owner)

- Flood, mountain and sea rescue (agreed ideas, to build next).

## Earlier next steps

- Rescue missions (Space lowers the rope) and attack missions (Space fires).
- Touch controls are still the jets' (the throttle slider lifts at more than half).
