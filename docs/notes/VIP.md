# VIP flying notes

Owner request 2026-12-04: a new mission, the second on the Missions page. An Air Marshal is on board; fly from **PAF Base Nur Khan** (Rawalpindi) to the base you choose, as smoothly as you can, land softly and arrive in good time. A smooth-flying contest: no sudden climbs or descents, no jerking the aircraft about.

## Flow
- Start screen: MISSIONS -> VIP FLYING -> AIRCRAFT (the five VIP jets) -> DESTINATION (`dest: true` on the mission in `src/data/missions.js`). Briefing: route and distance, how to fly smooth, the target time.
- Every VIP flight starts at Nur Khan (`homeBase: 'nurkhan'`) and goes straight to the chosen base, nothing in between: Kamra 8 km, Risalpur 11.5, Mushaf 16, Shahbaz 23, Masroor 29 (`VIP_ROUTE_M` in `src/data/world.js`; short flights, owner: "not too long"). Scenery blends from the Rawalpindi city to the destination's theme halfway.
- Normal taxi, take-off and landing. The flight ends when you stop on the runway; the debrief shows route, VIP comfort, time against the target, landing, and the kind of roughness that cost most.

## Comfort (`src/data/vip.js`, `src/sim/vip.js`)
- Starts at 100 % and only goes down. Each step the roughness is added up; comfort drains at `drainPerS` (1.5 %/s) x roughness (capped at `maxRough` 4). Kinds, each counted past a free limit, divided by a step:
  - felt G (seat axis, `Aircraft.gLoad`): free within 0.3 G of 1 G;
  - fore-aft push (power, air brake, wheel brakes, a steep nose): free up to 0.6 G (a full-power take-off is free);
  - climb over 3,500 ft/min, sink over 2,500 ft/min (1,500 below 1,500 ft);
  - attitude past 18 deg nose up or 10 deg down; upside down (flat 4);
  - pitch rate over 4 deg/s (jerky);
  - stall (flat 3), overspeed (flat 1).
- Touchdown: PERFECT 0, GOOD -3, FIRM -10, HARD -25 (a nose-wheel-first touchdown counts one grade worse); a bounce -8 more.
- Measured (headless, `scratchpad/viptap.mjs`): at cruise a 0.1 s tap on the pitch key costs nothing, 0.2 s up to ~0.4 %, a 0.4 s hold ~2-5 %. A smooth bot (analog stick) lands every jet on every route with 90-100 %.
- The card on the right (the weapon card's place): VIP COMFORT %, the bar, SMOOTH in green or what's rough now in amber (e.g. CLIMB TOO STEEP, BUMPY · EASE THE STICK), and TIME / TARGET. The Air Marshal speaks (top centre, "AIR MARSHAL: ..."): at the start, the first time each kind of roughness shows, as comfort passes 90 / 75 / 50 / 25 %, and on landing.

## Time and score
- Target time = 95 s (start, taxi, take-off, landing roll) + route / (0.75 x the jet's top speed). Smooth bot runs land within about 10 % either side of it.
- Score = landing (as a ferry flight: PERFECT 1000 ... HARD 300) + comfort % x 10 + time (300, minus 5 a second over the target). Best scores are kept per jet and destination. Result title by comfort: FIVE-STAR FLIGHT (95+), SMOOTH RIDE (85+), A FEW BUMPS (70+), ROUGH RIDE (50+), AIR MARSHAL NOT AMUSED.

## Aircraft (`src/data/aircraft.js`, `era: 'vip'`: listed only for this mission)
- Owner's art: `docs/reference/<id>_vip_source.png`; `tools/make_vip_sprites.py` (uses the 1965 tool's cutting; new options `flip: False` for art already facing right and `slide` for legs that go straight up). Moving tailplane on all; gear legs swing up into the body, the C-130's wheels slide up into the fuselage and pods. The C-130's props are drawn still in the art; running, a faint blur disc is drawn over each (`propDiscs`).
- Phenom 100 (FLT LT), Falcon 20 (SQN LDR), Gulfstream IV-SP (WG CDR), C-130 Hercules (SQN LDR), Airbus A321 (WG CDR): ranks my picks. Drawn widths 25-59 m (the small jets ~2x like the fighters, the A321 ~1.3x so it fits); the big ones get a wider camera (`camZoom`).
- Shared (`VIP_COMMON`): T/W about 0.4, slow gentle pitch (pitch rate 9-14 deg/s, pitch acceleration 18-32), soft brakes (0.5) and air brake (0.6) so braking doesn't lurch, flaps and gear with real drag (approaches come down without floating), no G effects, urgent-only instructor lines.

## Nur Khan (`src/data/world.js`)
- `nurkhan` (owner 2026-12-05: Nur, not Noor): 1800 m runway, theme `pindi`: a busy city (owner: near Rawalpindi), no trees: a skyline, a sprawl of rooftops on the rise (`urban`) and streets of buildings in front (`drawStreet` in `src/render/scenery.js`: plaster blocks, shops and signboards, roof tanks, masts, billboards, the odd mosque), the Margalla hills and the Faisal Mosque behind (`src/render/landmarks.js`). No squadron boards. Three C-130s on the apron behind the start (the owner's C-130 front view, `c130nk_front` in `tools/make_aircraft_sprites.py`; the old C-130 front views looked terrible). In place of a welcome sign, the owner's photo of the base wall (the Nur Khan crest over HOME OF AIR MOBILITY) as a freestanding wall at 76 m, 9 m tall, in view at the start (`decor`; built by `python tools/make_vip_sprites.py board` from `docs/reference/nurkhan_board_source.jpg`). `vipOnly`: not a ferry or recovery base for the other missions.
- The side view has no turns: "smooth turns" means smooth pitch, power and brakes here.
