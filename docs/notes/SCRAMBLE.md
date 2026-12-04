# Scramble mission

Owner's design (2026-12-04). First entry under MISSIONS on the start screen
(`src/data/missions.js`). Jets: F-16A, F-16D, J-10C, JF-17 only (owner).

## Files
- `src/data/scramble.js`: every number and colour (`SCRAMBLE`, `SCRAMBLE.tanker`,
  `SCRAMBLE.refuel`, `SCRAMBLE.look`).
- `src/sim/scramble.js`: the `Scramble` class (no DOM). `Flight` makes one when
  `mode === 'scramble'`, with a `Dogfight` of `total = 2` bandits.
- `src/render/scramble.js`: `ScrambleDraw` (hut, people, ladder, tanker, hose / boom,
  tanker marker, camera framing). Called from `renderer.renderFlight`.
- Per jet in `src/data/aircraft.js`: `cockpit` (ladder top, texture px) and
  `refuel: { kind: 'boom' | 'probe', point }` (receptacle / probe tip). Paint schemes
  carry their own in `look`.

## Order of play
1. **Hut**: you sit behind the hut window (`sitS`), then the siren (`sirenS`; the roof
   beacon flashes until you're airborne) and SCRAMBLE! SCRAMBLE!
2. **Run**: left / right (the stick keys) walk the pilot; the jet gets no input and
   holds its brakes. At the ladder foot he climbs in (`climbS`).
3. **Crew**: the crewman walks to the ladder and carries it clear (`carryM`). E (engine)
   works only after this. The camera is zoomed in on the hut and jet (`look.camZoom`)
   until then.
4. **Take off**: crossing the holding point (just ahead of the jet) is the clearance.
   Scramble time = siren to wheels off; under `goodS` earns `pointsPerSecond`.
5. **Bandit 1**, then the second one is held (`df.phase = 'hold'`) and the IL-78 is
   called in at `altM` (1,500 m, 4,900 ft), `aheadM` ahead, flying level at `kt`.
6. **Refuel**: get your probe / receptacle within `contactM` (`boomContactM`) of the
   basket / boom tip closing slower than `maxCloseMs` (faster: it bounces off). Drift
   past `holdM` and it disconnects. While plugged in, `refuel.assist` holds your speed
   (auto-throttle) and adds a little stick to keep you level with it (owner: throttle
   and pitch together were too hard). Fills a full tank in 1 / `fillPerS` s; you start
   with `fuelFrac` of a tank.
7. **Bandit 2** `nextBanditS` after you're full, then the landing base is revealed.

## Drawing
- People, hut and ladder are code-drawn placeholders (no owner art yet), at about 2.2x
  true size like the jets (`look.personM`). The hut is drawn once to a canvas (static);
  door, beacon, people and ladder are drawn live.
- IL-78: `il78_body` + `il78_elevator` (the boom, its own layer) from the owner's art
  (`tools/make_aircraft_sprites.py` config `il78`). Boom: lowered over `boomOutS`,
  half-telescoped; in contact it swings (up to `boomAimMax`) and telescopes to your
  receptacle. Hose: reeled out from the left wing pod over `hoseOutS`, trailing with a
  sway; in contact the basket sits on your probe.
- Off screen the tanker has a green edge arrow with its range; within `frameTankerM`
  the camera frames you and the tanker (two-jet framing).
- HUD: the big prompt box (taxi cue) gives each step (RUN TO YOUR JET, JOIN THE TANKER,
  UP / DOWN / FORWARD / BACK, REFUELLING n%).

## Testing
Headless: drive `Flight` with `mode: 'scramble'` in Node (walk input = pitch -1).
Visual: CDP script that jumps the jet beside the tanker and forces contact.
