# Helicopters

Owner request 2026-12-10: a new section of the game. The era page (Free flight) has a
third button, **Helicopters**, next to 1965/71 War and Modern day. Four helicopters from
the owner's art. The Alouette III is the trainer, with its own tutorial lesson. Rescue
and attack missions for the others: the sea rescue is done, more to come (owner).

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
- **Lean (owner 2026-12-10; fourth pass 2026-12-12):** the owner asked for a much bigger lean, then
  rejected a quick, springy one (it bounced past level when let go) as cartoonish; on 2026-12-12
  the ~1.5 s lean was "way too sluggish" and looked "pinned to the wall on a pivot".
  - Size: forward up to `maxTiltDeg` (30-40), back up to `backTiltDeg` (30).
  - Movement: the lean rate builds up (`tiltAccelDeg`), is capped at `tiltRateDeg` and eases
    off as the lean arrives (`tiltEase`). Never overshoots. Full lean (and back to level):
    about 0.9 s (Mi-17 1.1 s, heavy; Z-10ME 0.8 s). Keys let go, it settles back to level a
    little slower (owner 2026-12-12: `returnSlow` 0.7, ~1.35 s; Mi-17 ~1.55 s). Checked headless: no overshoot.
  - **It turns about its centre of mass** (`cg`, texture px, near the rotor mast at mid
    fuselage), not its wheels: the body no longer swings round the wheel point.
- Leaning back while moving forward brakes harder (`flareGain` 1.4). From top speed to
    10 kt: 8-10 s leaning back, 32-44 s with the keys let go (`coastDrag`, a little
    slowing even when level).
  - Backwards it drags far more (`backDragMult`): 35-42 kt at most.
  - Top speeds are unchanged (drag sized with the bigger lean).
- `pos.x` / `vel.x` are world (+x right).
- Measured (headless, 2026-12-10): lift-off 6-9 s after engine start, climb 1,000-1,300
  ft/min, sink with Up let go 820-930 ft/min, top speeds 111-157 kt.

## On the wheels (owner 2026-12-12)

It can't lean on the ground; it rocks on its wheels (`wheels.rear` / `wheels.front`, texture
px contact points; the Z-10ME has a tail wheel at the back, its mains in front).
- Right: the rear wheels lift, it sits on the front ones, up to `rockFwdDeg` (5). Left: the
  front ones lift, up to `rockBackDeg` (4). How far scales with how much the rotor carries
  (lift share from `rockFrom` 0.5 to 1): with Up held, the full amount; with the rotor idling,
  about 2 degrees; rotor stopped, nothing. Rocks at `rockRateDeg`, settles back at `settleRateDeg`.
- Up + Right: it tips onto the front wheels, lifts off from them, and leans further only as
  the wheels clear the ground (no leaning into the ground just after lift-off).
- Touchdown: the first wheel to touch (rear when nose up, front when nose down) takes it;
  it then settles onto the others. Contact is the lowest wheel, not the origin point.

## Size (owner 2026-12-12)

The helicopters were drawn twice true size like the jets: far too big. Now `HELI_SCALE`
(1.25) x true size (`texM` = HELI_SCALE / 32 in `HELI_COMMON`, `src/data/aircraft.js`). The
sea rescue's people, raft and frigate use the same scale (frigate deck now ~27 m long, ~6 m
above the sea). Physics points (hoist, rotor, wheels) follow from texture px x texM.

## Landing

Anywhere flat: a field, a base, the runway.
- Crash: harder than `hardFpm` (750 ft/min), tilted more than `maxTouchDeg` (14) at the first wheel's touch (rotor strike),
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

## Sea rescue (owner 2026-12-12; was the combat rescue of 2026-12-10)

The owner didn't like the pilot down in the desert: it is now over the sea, the pilot in a
small life raft. Missions page, fourth card (mode `sea`). Owner's choices (2026-12-12): a
survival clock (no enemy over the sea), a frigate with a **rolling deck** to land on, the
same winch as before. Still Mi-17 and AW139, rope and people drawn in code, light gusts.
- Data: `SEA_RESCUE` in `src/data/rescue.js`. Sim: `src/sim/rescue.js`. Drawing: `src/render/rescue.js`.
- **Route:** take off from Masroor (Karachi; my pick: the coastal base, whatever the helicopter's
  home). The coast is 1.9 km out (`seaFromM`): a beach and surf, then open sea (theme
  `opensea`: no tree line, water to the horizon; the ground is water past the coast:
  `drawCoast` in `src/render/renderer.js`). The raft is 3.5 km out; the frigate 2.6 km past it
  (the helicopter only faces right, so the way home is forward, to the ship).
- **The pilot:** sits in an orange raft riding the swell (0.5 m, 6 s), waving; the parachute
  floats behind; orange smoke from a floating canister. Off-screen marker: PILOT IN THE SEA,
  then (pilot aboard) the ship.
- **Survival clock:** the pilot holds on 4:45 from the start (`survivalS`); not on the hook by
  then = mission failed ("Too late").
- **Pickup:** as before. Hover low and steady (slower than 6 kt, |V/S| under 350 ft/min), Space
  lowers the hoist (stops on the water), the hook within 4 m of the pilot and 3 m above the raft,
  the pilot clips on, 7 s of steady winching.
- **The frigate:** PNS Tughril (F261), Type 054A/P, from the owner's art
  (`docs/reference/frigate_source.jpg`). `python tools/make_ship_sprite.py [--debug]`
  removes the background and caption, trims, and prints the stern deck and a solid outline
  (masts, rails, aerials left out) per 40 px column for collisions; numbers go in
  `SEA_RESCUE.ship`. Twice true size like the aircraft (268 m); stern deck 44 m long, ~10 m
  above the sea.
  - The deck rises and falls (heave 1 m, 9 s). Touchdown sink is measured against the deck:
    landing as it comes up is harder (up to ~140 ft/min extra). Prompt: DECK RISING / FALLING.
  - Standing on the deck, it carries the helicopter up and down; lifting off, it leaves with
    the deck's speed (no touching down again at once).
  - Flying into the ship's outline, or the rotor disc (hub height, its full radius) into it,
    = crash. The Mi-17's rotor reaches 21 m ahead: land in the rear half of the deck.
  - Landing on the deck ends the mission (graded like any landing); rolling off it = in the sea.
  - No shadow drawn over the ship; the ship is on the radar strip.
- **Ditching:** any touchdown on the water = crash ("Ditched in the sea"). Landing on the land
  before the coast is fine (lift off again).
- **Helicopter floor:** `Heli.floorAt(x)` (set by the mission) gives the surface under it:
  `{ y, vy, water, deck }`; null = flat ground at 0 (all other flights unchanged).
- **Debrief:** pilot rescued or not, the pilot's time to spare, how steady you held the winch,
  the recovery (PNS TUGHRIL and the landing grade).
- **Score:** the landing, plus 1000 for the rescue, 3 a second to spare, up to 300 for a
  steady winch.
- **Measured (headless bot, 2026-12-12):** pilot aboard with 82-105 s to spare; deck landings
  PERFECT to FIRM (40-320 ft/min) depending on the heave, in both helicopters.

## Helicopter attack (owner 2026-12-12)

Mission card "Helicopter attack", Z-10ME only, from Kamra (north theme). Numbers in
`src/data/heliattack.js` (`HELI_ATTACK`); sim in `src/sim/flight.js` (`heliAttack`, runs as
mode `strike` on the air-to-ground machinery); drawing in `src/render/heliattack.js`.

- **Owner's choices:** two stages (an armour column on the road, then their camp in the hills
  behind it); gun + missiles only (no rockets); the enemy has guns only (AA guns, no SAMs);
  land at a forward base ahead.
- **Order (owner 2026-12-12, reversed):** the hills and camp first, the column after.
- **Stage 1:** three rocky, snow-capped ridges (55-72 m, from 2.6 km out) with the camp in the
  valleys between them (bunker, AA gun, fuel, launcher, AA gun).
- **Stage 2:** a column (tank, APC, AA gun, tank, APC) on the road past the hills, 4.7 km
  out, driving slowly toward you (2.5 m/s, my pick: no deadline); it halts at the foot of
  the hills (`column.stopM`). The ridges are real terrain: you can land
  on them, fly into them (crash) or hit them with the rotor (crash), and hide behind them:
  AA guns, gun rounds and missiles can't see or pass through a ridge, and a missile only
  locks with a clear line of sight. Pop up over the crest, lock, fire, drop back.
- **Weapons:** V = 23 mm cannon (hold, 300 rounds, nose gun aimed 4° down, pipper on the
  ground / ridge face); Space = AKD-10 guided missile after the lock box shows (8, 250 m to
  2.5 km). Armed once airborne (no gear to raise). The missiles are painted on the art, so
  they aren't drawn again on the pylons. 8 missiles for 10 targets: the gun is needed.
- **End:** the Army forward base, a helipad 1.5 km past the column (pad, sandbags,
  tents, flag, windsock); land on the pad. Shown on the radar with the ridges' outlines.
- **Camera:** the jets' attack-run zoom is off for helicopters (they're already close in).
- **Measured (headless bot, 2026-12-12):** 8 missiles, 8 kills (5 targets, 3 AA guns),
  locks on the camp only after popping up over a ridge; landed on the pad. The AA gun hits
  the helicopter and the gun kills it.
- **AA guns vs helicopters (owner 2026-12-12: too hard to dodge):** their aim error is 4.5x
  (`AIR_DEFENCE.aaa.heliErrMul`). Hovering in the open 550 m from one for 30 s: ~63%
  airframe damage before, ~17% now (20 runs each).
- **Engine spool-up (owner 2026-12-12):** 4 s to full rotor speed (was 8), Mi-17 5 s (was 10).

## Next (owner 2026-12-12)

- Then the **flood supply drop** (Mi-17 over flooded Sindh: people on rooftops and dry
  patches, Space drops supply bundles).
- Pitched, not chosen yet: forest fire water bucket, mountain rescue.

## Earlier next steps

- Rescue missions (Space lowers the rope) and attack missions (Space fires).
- Touch controls are still the jets' (the throttle slider lifts at more than half).
