# Aerobatics: Sherdils display

Owner request 2026-12-04: an aerobatic display mode after the Sherdils (the PAF's
aerobatic team, K-8s from the PAF Academy at Risalpur). The screen must be very clear:
instruments only, no radar, no lock-on boxes.

## How it plays
- Start screen, MISSION step: **Aerobatics: Sherdils**, the fourth card after Air to air.
  Modern era only (the card is hidden in 1965; the menu falls back to Ferry if it was
  picked). Only the K-8 flies it (`modes` in `src/data/aircraft.js`).
- You are **Sherdil 2, the low wing of a 4-ship diamond** (side view): the lead in front,
  you below and behind him, No. 3 above and behind (far side: drawn behind, a little
  darker), No. 4 in the slot behind the lead.
- The flight starts **airborne on the run-in** over the parade ground in Islamabad (owner 2026-12-05; was Risalpur), in formation (no taxi,
  no take-off, no landing yet). Five figures, each flown over the show centre (the
  middle of the parade square): **Arrival** (low flypast), **Diamond loop**,
  **Roller coaster** (pull / push waves), **Climb and push-over** (60 degrees up, then
  negative G over the top), **Bomb burst** (pull to the vertical, then BREAK: the team
  splits and you're free). About 2 minutes in all.
- Between figures the screen fades to black, shows the figure's score and the next one,
  and the team is put back on the next run-in with you exactly in your slot (old smoke
  cleared).
- **Hold your slot**: a faint corner-tick bracket turned with the lead marks it (green
  when you're in it). **You fly the nose only** (high / low). **Auto-throttle** (owner
  2026-12-04, after playing: throttle and pitch together was far too hard): the game sets
  your throttle and air brake to hold your place along the lead's line
  (`DISPLAY.autoThrottle`: his throttle + 0.06 per m you're behind + 0.35 per m/s he's
  pulling away; air brake when more than 6 m ahead and closing). The throttle and B key
  hints and the touch throttle slider are hidden in this mode; B still works.
- **Imperfect formation** (owner 2026-12-04: the three looked glued together): drawn
  only, so your slot and the scoring are untouched. Each jet wanders on its own, slowly
  (`DISPLAY.wobble`: lead +-0.5 m / 0.35 m / 0.3 deg; No. 3 and 4 +-1.4-1.6 m fore/aft,
  0.8-0.9 m up/down, 0.7-0.8 deg pitch, each at its own rates and random phases), and
  the wingmen follow the lead's pitch changes late (No. 3 0.22 s, No. 4 0.3 s), so in a
  pull the lead starts and they follow.
- **Smoke**: Space on the command (SMOKE ON / SMOKE OFF). Your smoke is green (K-8
  colour 0); lead and No. 4 white, No. 3 green.
- **Commands written on screen** (owner 2026-12-04, after playing: the lead talking in the
  corner box was hard to read while flying): no radio lines in the display at all (the
  instructor box is hidden; `Flight.say` is muted while `disp` runs). Big text across the
  top centre (`Display.cue`, HUD `.dispcue`), one at a time, in this order:
  - the command just given (`cue` of the segment, e.g. SMOKE ON · PULL UP, PUSH DOWN,
    PUSH OVER, LEVEL OUT, SMOKE OFF, BREAK!), green, with NOW, for `cue.nowS` (2.2 s);
  - the next command counted down, amber, READY · 3 / 2 / 1, when its moment is
    predictable (a level run to a point, a timed hold), `cue.leadS` (3 s) ahead;
  - REJOIN (more than `lostM` from the slot for 1.5 s), red;
  - SMOKE ON / OFF · PRESS SPACE (touch: TAP SMOKE) when your smoke doesn't match his
    after the grace, red;
  - NOSE UP / NOSE DOWN · TOO LOW / TOO HIGH when you're more than `cue.correctM` (8 m)
    off the slot up or down in his frame (clears under `clearM`, 4 m), red. Fore / aft is
    the auto-throttle's job, so there's no "power" call;
  - through a long manoeuvre, the segment's `keep` (KEEP PULLING, HOLD THE CLIMB, HOLD
    VERTICAL, KEEP PUSHING), smaller, white.
  Beeps: 660 Hz on 3, 2, 1 and 990 Hz on the command (event `cue`).
- Mid-air: closer than 6 m to the lead = crash. Crossing No. 3 / No. 4 in the side view is
  not a collision (in a real diamond they are off to the side).

## Scoring
- Slot keeping counts only while the lead's smoke is on (what the crowd sees): 100% inside
  `tightM` (7 m) of the slot, falling to 0 at `looseM` (45 m) (owner 2026-12-04: too hard;
  was 5 / 35).
- Smoke timing: share of the figure your smoke matches his, with `smokeGraceS` (0.7 s)
  after each of his switches.
- Figure % = 75% slot + 25% smoke. Display score = average % x 20 (max 2000), kept as the
  best score per aircraft and mode.
- Grades by average: 90+ SHERDIL STANDARD, 75+ DISPLAY READY, 55+ NEEDS PRACTICE,
  else BACK TO THE CIRCUIT. Crash: DISPLAY ABANDONED (MID-AIR COLLISION / AIRCRAFT LOST).
- Measured headless (bot, nose keys only, auto-throttle, new tolerances): copying the
  lead's attitude 0.25 s late ~1900 (SHERDIL STANDARD); 0.4 s late ~1880; 0.6 s late
  ~1700 (DISPLAY READY). The loop and bomb burst are the hard figures. Hands off: no
  collision any more, ~680 (BACK TO THE CIRCUIT). (Before auto-throttle, with throttle
  too: 0.2 s ~1840, 0.5 s ~1500, hands off crashed into the lead in the first loop.)

## Screen
- `#hud.display` (src/style.css): radar hidden (its column kept, so the panel stays top
  right), no weapon card, name tag, touch EJECT, taxi cue or instructor box (hidden, its
  column kept). Kept: the cockpit panel, warnings. Top centre, no card: figure name and
  n/5, then SLOT x% (green while in the slot) / SMOKE; under it the big command
  (`.dispcue`, see "Commands written on screen"). Between figures a big card: figure
  and %, NEXT: figure.
- Touch: SMOKE only (lights green while on); no throttle slider.
- Camera (`DISPLAY.cam`): fixed zoom 0.62 (Z still changes it), centred between you and
  the lead; low down it sinks so the ground stays near the bottom, but the highest jet
  stays below `topH` (30%) of the screen, clear of the HUD.

## Code
- Numbers and figures: `src/data/display.js` (`DISPLAY`, `FIGURES`, `BREAK_PATHS`).
  Figures are segment lists for the lead's autopilot: `level` (altitude and speed hold
  until x from the show centre or t s), `pull` (pitch rate until turned n deg), `to`
  (rate until a pitch), `hold` (pitch for t s), `break`. Each can switch the lead's smoke
  and carry an on-screen command (`cue`, and `keep` while it runs).
- `src/sim/display.js` (`Display`): the lead is a normal `Aircraft` on that autopilot,
  so your identical jet can always follow (he flies at most ~22 deg/s and 0.92 throttle;
  you have 30 deg/s and full power). No. 3 and No. 4 are exact points in his frame
  (`framePoint`) until the break, then fly their own fixed-rate arcs. Scoring, the on-screen
  command (`cue` getter, countdown beeps), fade and reposition.
- `Flight`: mode `display` (one "base", `DISPLAY_VENUE`, the parade ground; starts airborne; `finishDisplay` ends it
  with the result after the break), `Flight.disp`. Renderer: `team`, `drawSlotMark`,
  `updateDisplayCam`, team smoke in `emitContinuous`, black fade. Particle pool raised to
  3500 (four smoke trails).
- Headless check: a Node script driving `Flight` with mode `display` and a bot.

## TODO (owner to decide)
- Formation take-off and landing (the display now starts and ends airborne; the venue has no runway).
- More figures (an inverted pass needs a roll, which the side view can't show yet).
- Other slots (fly No. 3 or No. 4), and the Mushshak as a cadet aerobatic display.

## The venue: parade ground, Islamabad (owner 2026-12-05)
- In place of Risalpur (owner: get rid of the old background). `DISPLAY_VENUE` in `src/data/world.js` (`venue: true`: no runway, hangars, taxiway or airfield lights; `buildVenue` in `src/render/scenery.js`, `drawParadeGround` in the renderer). 2400 m long; the show centre (`Display.showX`) is its middle, 1200 m.
- Back to front: grandstands packed with people (`grandstand`: stepped tiers, coloured heads and shoulders, the odd waved flag, a green and white canopy, pennants; `stands` [start, width]), flagpoles with Pakistan's flag every 75 m, the troops drawn up under their flags along the whole square (the owner's parade art, `parade_troops`, repeated, every other block mirrored), and the review jeep with the officers taking the salute at the show centre (`parade_jeep`). The square: pale concrete with white march lines. All drawn larger than life (troops 13 m, stands 20 m) so they read from the display's wide camera.
- Behind: theme `margalla` (green Margalla hills, green rises and trees, grass) and the owner's Islamabad landmarks (`landmarks: ['isb']` in `src/render/landmarks.js`): the Pakistan Monument before the centre, the Faisal Mosque behind it, the Shuhada monument after.
- Art: `docs/reference/{pakistan_monument,faisal_mosque,shuhada,parade}_source.jpg`, cut by `tools/make_landmark_sprites.py` (crop off the caption and the plaza in front, white background flood-filled away from the edges, light parade ground under the troops cleared) into `public/sprites/lm_*.png`, `parade_*.png`. Image landmarks (`IMAGE` in landmarks.js): lit by the time of day and blended into the haze.
