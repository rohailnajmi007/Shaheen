# VIP flying notes

Owner request 2026-12-04: a new mission, the second on the Missions page. An Air Marshal is on board; fly from **PAF Base Nur Khan** (Rawalpindi) to the base you choose, as smoothly as you can, land softly and arrive in good time. A smooth-flying contest: no sudden climbs or descents, no jerking the aircraft about.

## Flow
- Start screen: MISSIONS -> VIP FLYING -> AIRCRAFT (the five VIP jets) -> DESTINATION (`dest: true` on the mission in `src/data/missions.js`). Briefing: route and distance, how to fly smooth, the target time.
- Every VIP flight starts at Nur Khan (`homeBase: 'nurkhan'`) and goes straight to the chosen base, nothing in between: Kamra 8 km, Risalpur 11.5, Mushaf 16, Shahbaz 23, Masroor 29 (`VIP_ROUTE_M` in `src/data/world.js`; short flights, owner: "not too long"). Scenery blends from the Rawalpindi city to the destination's theme halfway.
- Normal taxi, take-off and landing. The destination's runway is stretched to at least 2,600 m on a VIP flight (`VIP.runwayM`; owner 2026-12-05: the big jets were very hard to stop on the 1,200-1,500 m runways); its buildings spread out along it. The flight ends when you stop on the runway; the debrief shows route, VIP comfort, time against the target, landing, and the kind of roughness that cost most.

## Comfort (`src/data/vip.js`, `src/sim/vip.js`)
- Starts at 100 % and only goes down. Each step the roughness is added up; comfort drains at `drainPerS` (1.0 %/s) x roughness (capped at `maxRough` 4). Eased 2026-12-05 (owner: we could hardly fly without losing comfort). Kinds, each counted past a free limit, divided by a step:
  - felt G (seat axis, `Aircraft.gLoad`): free within 0.45 G of 1 G;
  - fore-aft push (power, air brake, wheel brakes, a steep nose): free up to 0.8 G (a full-power take-off is free);
  - climb over 5,000 ft/min, sink over 3,500 ft/min (2,000 below 1,500 ft);
  - attitude past 22 deg nose up or 14 deg down; upside down (flat 4);
  - pitch rate over 6 deg/s (jerky);
  - stall (flat 3), overspeed (flat 1).
- Touchdown: PERFECT 0, GOOD -2, FIRM -6, HARD -15 (a nose-wheel-first touchdown counts one grade worse); a bounce -5 more.
- Measured (headless, `scratchpad/viptap.mjs`): at cruise a 0.1 s tap on the pitch key costs nothing, 0.2 s up to ~0.4 %, a 0.4 s hold ~2-5 %. (Measured before the 2026-12-05 easing.) A smooth bot (analog stick) lands every jet on every route with 90-100 %; a keyboard-style bang-bang bot now keeps ~96 % in the air (was ~53 %).
- The card on the right (the weapon card's place): VIP COMFORT %, the bar, SMOOTH in green or what's rough now in amber (e.g. CLIMB TOO STEEP, BUMPY · EASE THE STICK), and TIME / TARGET. The Air Marshal speaks (top centre: three gold stars over AIR MARSHAL in gold, his line in white under it; `say(..., who)` in the sim, `.itext .who` in the HUD): at the start, the first time each kind of roughness shows, as comfort passes 90 / 75 / 50 / 25 %, and on landing.

## Time and score
- Target time = 95 s (start, taxi, take-off, landing roll) + route / (0.75 x the jet's top speed). Smooth bot runs land within about 10 % either side of it.
- Score = landing (as a ferry flight: PERFECT 1000 ... HARD 300) + comfort % x 10 + time (300, minus 5 a second over the target). Best scores are kept per jet and destination. Result title by comfort: FIVE-STAR FLIGHT (95+), SMOOTH RIDE (85+), A FEW BUMPS (70+), ROUGH RIDE (50+), AIR MARSHAL NOT AMUSED.

## Aircraft (`src/data/aircraft.js`, `era: 'vip'`: listed only for this mission)
- Owner's art: `docs/reference/<id>_vip_source.png`; `tools/make_vip_sprites.py` (uses the 1965 tool's cutting; new options `flip: False` for art already facing right and `slide` for legs that go straight up). Moving tailplane on all; gear legs swing up into the body, the C-130's wheels slide up into the fuselage and pods. The C-130's props are drawn still in the art; running, a faint blur disc is drawn over each (`propDiscs`).
- Phenom 100 (FLT LT), Falcon 20 (SQN LDR), Gulfstream IV-SP (WG CDR), C-130 Hercules (SQN LDR), Airbus A321 (WG CDR): ranks my picks. Drawn widths 25-59 m (the small jets ~2x like the fighters, the A321 ~1.3x so it fits); the big ones get a wider camera (`camZoom`).
- Shared (`VIP_COMMON`): T/W about 0.4, slow gentle pitch (pitch rate 9-14 deg/s, pitch acceleration 18-32), soft brakes (0.5) and air brake (0.6) so braking doesn't lurch, flaps and gear with real drag (approaches come down without floating), no G effects, urgent-only instructor lines.

## Nur Khan (`src/data/world.js`)
- `nurkhan` (owner 2026-12-05: Nur, not Noor): 1800 m runway, theme `pindi`: a busy city (owner: near Rawalpindi), no trees: a skyline, a sprawl of rooftops on the rise (`urban`) and streets of buildings in front (`drawStreet` in `src/render/scenery.js`: plaster blocks, shops and signboards, roof tanks, masts, billboards, the odd mosque), the Margalla hills behind and, small and hazy (owner 2026-12-05: in the background, not too obvious), the owner's Faisal Mosque, Pakistan Monument and Shuhada monument (`isb_far` in `src/render/landmarks.js`). No squadron boards, nothing parked out in front of the city. The owner's C-130 front view (`c130nk_front` in `tools/make_aircraft_sprites.py`) stands inside three big hangars mid-runway (`hangarPlane`; owner 2026-12-05: parked in the open it cluttered the city skyline). In place of a welcome sign, the owner's photo of the base wall (the Nur Khan crest over HOME OF AIR MOBILITY) as a freestanding wall at 76 m, 9 m tall, in view at the start (`decor`; built by `python tools/make_vip_sprites.py board` from `docs/reference/nurkhan_board_source.jpg`). `vipOnly`: not a ferry or recovery base for the other missions.
- The side view has no turns: "smooth turns" means smooth pitch, power and brakes here.
