# Project Shaheen (working title)

2D side-view flight game around the Pakistan Air Force: fly real PAF
aircraft between named PAF bases (start up, take off, fly, land). Inspired by
TU-95 (lo-fi "fly A to B", but much less clunky) and Air Offense Command (side
view, plane flies right over a scrolling landscape; its ground attack comes later).

Read before working: `docs/GAME_DESIGN.md` (long-term vision, NOT a to-do list),
`docs/ROADMAP.md` (phased chunks), `docs/PROTOTYPE_SPEC.md` (current milestone),
`docs/DEPLOYMENT.md`.

**The game is now JavaScript** (ported from Godot in 2026-11, PR #1; the Godot
version is tag `godot-final`). Older notes still name Godot files: the behaviour
still applies; `docs/notes/TECH.md` "Godot to JS map" says where it lives now.

## Current focus: prototype only
Career, money, unlocks, mission planner, weapons, weather, mobile, back end are
out of scope until the owner says otherwise.

## How we work
- One roadmap chunk (or owner request) at a time. Nothing from later phases
  "while you're at it": leave a TODO in the roadmap.
- End of each chunk: summarise, say how to test (keys, what should happen), stop.
- Keep the game runnable (`npm run dev`, `npm run build` clean) at every step.
- Feel over realism: arcade flight model, believable but fun and readable.
- Data-driven: aircraft in `src/data/aircraft.js` (air-to-air opponents in `src/data/opponents.js`), bases/routes/themes/times of
  day in `src/data/world.js`, not hard-coded in sim or render code.
- Every tunable number is exposed: a data field, or a named constant at the top
  of its module.
- Git: small commits per step; **always ask before pushing**. Remote `origin` =
  github.com/rohailnajmi007/Shaheen, branch `main`.
- **Deploy (Vercel) only when the owner asks**: it publishes publicly.
- Update `docs/ROADMAP.md` when a chunk or request is done, and the matching
  `docs/notes/*.md` file when a decision there changes.

## Tech
- JavaScript (ES modules), Vite 7, Canvas 2D for the world, HTML/CSS for HUD and
  menus, Web Audio for sound. Web first (Vercel, https://shaheen-paf.vercel.app).
  No back end; saves in `localStorage`.
- `npm install`, `npm run dev` (http://localhost:5173), `npm run build` (-> `dist/`).
- Checks: `npm run build` must be clean. Headless sim tests: Node scripts in the
  scratchpad importing `src/sim/flight.js` (no DOM there). Visual checks need the
  browser. Details: `docs/notes/TECH.md`.

## Rules that bite often
- **Never rebuild static scenery every frame** (web lag). Scenery is drawn once
  into offscreen canvas tiles; frames only `drawImage` them and draw moving parts.
- `src/sim/` and `src/data/` must not touch the DOM (they run in Node for tests).
- Aircraft look must not change by accident: sprites in `public/sprites/` come
  from `tools/make_aircraft_sprites.py` / `tools/make_badge.py` (owner's art in
  `docs/reference/`); sprite positions (`pivot`, `gearTravel`, `lights`, ...) in
  `src/data/aircraft.js` are texture px.
- Units: physics SI; screen scale `v.S` px/m = viewport height / 720 * 7.2 * zoom.
  Aircraft origin = main wheel contact point (`pivot`).
- Layout: `src/sim` (physics, rules), `src/render` (canvas), `src/ui` (HTML HUD,
  menus), `src/data` (numbers), `public/` (static files), `tools/` (Python art
  tools), `docs/` (not part of the build).
- Touch controls show on phones/tablets only (touch screen, no mouse or touchpad); on a touch-screen laptop only after a real touch, hidden again by any key or the mouse (`isTouch` in `src/ui/touch.js`, owner 2026-12-05).
- Controls (source of truth: `src/input.js`): Up/Down throttle (hold), Left nose
  up, Right nose down (WASD too), E engine, G gear (flaps follow the gear
  automatically: no flap key), B brake, Space fire weapon, V gun (hold),
  X flares/chaff, E eject (once shot down) (air-to-ground mission), Space smoke (K-8 ferry and
  Sherdils display), Z zoom, H help, M mute,
  Esc/P pause, R restart, F3 FPS. (Old F1 debug label: not ported yet.)
  Helicopters (owner 2026-12-10): Up = rotor lift (hold; let go and it sinks), Right = lean
  forward, Left = lean back (slow down, crawl backwards); always faces right (no turning
  round); no Down key, E engine; Space = hoist cable in sea rescue; Z-10ME attack mission: V = 23 mm gun (hold), Space = guided missile (after a lock).
- Instructor (2026-11-20: full coaching for the trainer, urgent lines only for fighters). Lines: aggressive, short shouted English, occasional censored curse
  (d*mn, h*ll, sh*tting, f*ck), nothing corny, under ~110 characters.
- Ranks (owner, 2026-11-21): trainers (Mushshak, K-8) AVN CDT, Mirage V and F-7PG FLT LT, JF-17 and
  F-16A SQN LDR, F-16D and J-10C WG CDR. 1965 (my picks, 2026-11-22): T-33 (trainer, 2026-12-04) AVN CDT, F-86 and F-6 FLT LT, F-104 and B-57 SQN LDR. VIP jets (2026-12-04, my picks): Phenom 100 FLT LT, Falcon 20 and C-130 SQN LDR, Gulfstream IV-SP and A321 WG CDR. J-35 and KAAN (2026-12-10, my picks): WG CDR. Helicopters (2026-12-10, my picks): Alouette III AVN CDT, AW139 FLT LT, Mi-17 SQN LDR, Z-10ME (Army) MAJ. Badge shows the abbreviation only. Wings: white (cadet, FLT LT), blue SQN LDR, red WG CDR.
- Home bases (start of every flight, owner 2026-11-21): Mushshak and K-8 Risalpur; F-16A and F-7PG
  Mushaf (Sargodha); F-16D Shahbaz (Jacobabad, desert); Mirage V and JF-17 Masroor
  (Karachi); J-10C Kamra (snowy north).
  1965 era (2026-11-22): T-33 Risalpur, F-86 and F-104 Sargodha (Mushaf), F-6 Mauripur (Masroor), B-57 Peshawar (the Kamra
  airfield); bases show 1965 names (`baseOf` in `src/data/world.js`).
  VIP jets (2026-12-04): Nur Khan (Rawalpindi), the VIP mission's only base of departure.
  J-35 Kamra, KAAN Mushaf (2026-12-10, my picks; air to air only, unlocked by tutorial / Scramble).
  Helicopters (owner 2026-12-10): Alouette III Risalpur, Mi-17 and AW139 Nur Khan, Z-10ME Kamra.
  `homeBase` in `src/data/aircraft.js`. After a mission you land at any other base, at random.

## Visual style
Side view, plane flies left to right, camera follows with look-ahead and zooms out
with speed and on bomb runs, parallax layers, four times of day. Renders at full
window resolution (the port dropped the old 640x360 pixel scaling; owner accepted).
Aircraft are the owner's sprite art, unchanged from the Godot version. Stylised
bases, never real layouts or satellite imagery. Placeholders at final size.
Chakra Petch SemiBold font.

## Content and sensitivity
Real PAF base and aircraft names; scenery stylised and invented, no sensitive
detail. Use a stylised placeholder roundel; the real PAF emblem may need ISPR/PAF
permission (owner decides later).

## Detailed notes (read the one for the area you're touching)
- `docs/notes/FLIGHT_MODEL.md`: lift/drag/stall, flaps, takeoff and landing roll,
  tail strikes, bounce, landing judge and grades, crashes, G effects, measured numbers
- `docs/notes/AIRCRAFT.md`: aircraft list and order, per-aircraft data and art,
  sprite tool, gear/tailplane layers, cockpit styles, lights
- `docs/notes/WORLD.md`: shared world and bases, Masroor/Mushaf scenery,
  refuelling stop, parked aircraft, landmarks, night mode, camera framing
- `docs/notes/UI.md`: start screen steps, HUD layout and parts, radar,
  instructor portrait, result screen, saves
- `docs/notes/COMBAT.md`: air-to-ground mission, bombs, targets, bomb sight
- `docs/notes/SCRAMBLE.md`: Scramble mission (alert hut, walking pilot, ladder, IL-78
  tanker, boom / probe refuelling, assist)
- `docs/notes/AEROBATICS.md`: Sherdils display mode (formation, figures, scoring, clear HUD, the parade-ground venue in Islamabad)
- `docs/notes/HELICOPTERS.md`: the helicopters (Alouette III, Mi-17, Z-10ME, AW139), their flight model and controls, rotor art and drawing, landing anywhere, the helicopter lesson, rescue missions (sea rescue, the frigate)
- `docs/notes/VIP.md`: VIP flying mission (Nur Khan, comfort bar, target time, the five VIP jets)
- `docs/notes/TECH.md`: stack, project structure, Godot to JS map, rendering,
  performance rules, testing recipes, git, sprite tools
