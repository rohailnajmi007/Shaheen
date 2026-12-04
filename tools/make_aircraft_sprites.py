"""Builds aircraft sprites from the owner's art (plane on a white background).

    python tools/make_aircraft_sprites.py            # all aircraft
    python tools/make_aircraft_sprites.py f16        # one aircraft
(needs Pillow: pip install pillow)

For each aircraft in CONFIGS it removes the white background and writes
aligned layers to public/sprites/<name>_<layer>.png:
  body - the aircraft (minus gear/prop if those are split out)
  gear - landing gear cut from the art (slides up to retract), optional
  prop - propeller blades (shown while the engine runs), optional
Front-view configs (k8_front, jf17_front, f16_front) make parked-aircraft scenery.
  elevator - the tailplane cut out of the art (drawn rotating with the
             stick), optional. The body under it is the owner's picture of
             the same art without the tailplane (under_src)
  canard   - the same for a foreplane (J-10C canards); config key "canard"
Textures are stored at TEXTURE_SCALE x the on-screen size and drawn scaled
down with mipmaps, so they look like the art rather than blocky.
It prints texture-space positions to copy into src/data/aircraft.js (pivot, gearTravel, lights, ...).
"""
import sys
from collections import deque
from PIL import Image, ImageDraw

TEXTURE_SCALE = 4   # texture px per world px

CONFIGS = {
    "super_mushshak": {
        "src": "docs/reference/super_mushshak_sprite_source.png",
        "display_width": 70,   # world px (owner: "original size")
        # Gear = pixels below a cut line inside each x range: (x0, x1, cut y at x0, cut y at x1).
        "gear_regions": [(440, 585, 231, 231), (600, 735, 233, 210)],
        "gear_cut_y": 231,
        # Propeller blades: right of min_x, outside the spinner band.
        "prop": {"min_x": 724, "spinner_y": (148, 198)},
        "points": {"flap_hinge": (368, 126), "prop_center": (742, 173)},
    },
    "f16": {
        # Owner's F-16D art (No. 11 Sqn "Falcons", 10805), drawn with the gear
        # DOWN: the gear is cut to its own layer and slides up into the body.
        # (Old retracted-gear art: docs/reference/f16d_old_sprite_source.png.)
        "src": "docs/reference/f16_sprite_source.png",
        "display_width": 115,  # world px; the F-16 is ~2x the Mushshak's length
        # Main gear below the fuselage; nose gear = strut column + wheel below the tank.
        "gear_regions": [(274, 326, 249, 249), (473, 482, 255, 255), (462, 492, 270, 270)],
        # Travel = wheel bottom up to y 245, so the main wheel hides fully in the body.
        "gear_cut_y": 245,
        "prop": None,
        "points": {"nozzle": (50, 184), "main_wheel": (295, 0), "elevator_hinge": (128, 202),
                   "light_landing": (477, 262)},
        # All-moving tailplane, in OUTPUT texture px (see the f16a config).
        # Owner's picture of the same art WITHOUT the tailplane (2026-11-18) is the
        # body under it; under_offset = where it sits on the source.
        "elevator": {"poly": [(0, 131), (14, 108), (78, 106), (79, 111), (52, 117), (32, 123), (13, 131)],
                     "under_src": "docs/reference/f16_no_tailplane_source.png", "under_offset": (-5, 2)},
    },
    "f16a": {
        # Owner's F-16A art (No. 9 Sqn "Griffins", 84717). Same pose and size as
        # the F-16D, gear retracted: gear drawn in code, tailplane cut to its own layer.
        # Owner's pair (2026-11-18): the art with the tailplane, and the same art
        # WITHOUT it (full nozzle and the fixed shelf under the tailplane). The
        # no-tailplane picture is the body; the tailplane layer is the difference.
        # (Same art as the older f16a_sprite_source.png, shifted by (15, 4) px.)
        "src": "docs/reference/f16a_with_tailplane_source.png",
        "display_width": 115,
        "gear_regions": [],
        "prop": None,
        # Gear tops sit hidden behind the stores/fuselage; the wheels reach the same
        # height below the fuselage as on the F-16D (fin top to wheel = 275 src px).
        "points": {"nozzle": (71, 185), "main_gear_top": (363, 254), "nose_gear_top": (498, 252),
                   "wheel_bottom": (0, 307), "elevator_hinge": (143, 203)},
        # under_offset: where the no-tailplane picture sits on the with-tailplane one.
        # poly: the tailplane outline in OUTPUT texture px (cut from the with-tailplane art).
        "elevator": {"under_src": "docs/reference/f16a_no_tailplane_source.png", "under_offset": (5, -12),
                     "poly": [(0, 131), (14, 110), (79, 108), (80, 112), (50, 118), (30, 123), (12, 131)]},
    },
    "mirage5": {
        "src": "docs/reference/mirage5_sprite_source.png",   # owner's art with the gear down
        "display_width": 118,  # world px; 15.5 m, about the F-16's length
        "gear_regions": [(285, 336, 266, 266), (548, 596, 219, 219)],   # main wheel, nose gear
        "gear_cut_y": 219,
        "prop": None,
        "points": {"nozzle": (55, 182), "main_wheel": (312, 0), "light_nav_near": (160, 208),
                   "light_nav_far": (185, 203), "light_tail": (55, 140), "light_beacon": (38, 38),
                   "light_landing": (575, 252)},
    },
    "jf17": {
        # Owner's JF-17 Thunder art (No. 16 Sqn "Black Panthers" style, 23-323,
        # 2026-11-19), gear down, missiles under the wing as drawn. Owner's pair:
        # the art WITH the all-moving tailplane (src) and WITHOUT it (under_src);
        # same scale, the no-tailplane picture sits at (11, 21) on this one
        # (found by matching the fin and nozzle). Tailplane = what differs.
        "src": "docs/reference/jf17_with_tailplane_source.png",
        "display_width": 114,  # world px; JF-17 is 14.9 m, a touch shorter than the F-16
        # Main gear below the stores (the missile fin next to it stays on the body), nose gear.
        "gear_regions": [(255, 295, 251, 251), (505, 537, 244, 244)],
        "gear_cut_y": 247,
        "prop": None,
        "points": {"nozzle": (50, 197), "main_wheel": (274, 289), "elevator_hinge": (120, 222),
                   "light_nav_near": (300, 214), "light_nav_far": (330, 209), "light_tail": (68, 150),
                   "light_beacon": (100, 44), "light_landing": (522, 250)},
        # poly_src: the tailplane outline in SOURCE px (converted to texture px).
        "elevator": {"under_src": "docs/reference/jf17_no_tailplane_source.png", "under_offset": (11, 21),
                     "poly_src": [(37, 226), (55, 217), (70, 211), (161, 214), (161, 224), (106, 238), (80, 232), (50, 231)]},
    },
    "j10c": {
        # Owner's J-10C art (22-105, 2026-11-20), gear up (gear drawn in code), PL-15
        # under the wing as drawn. Owner's pair: WITH the canards (src) and WITHOUT
        # them (under_src). The pair is NOT the same scale: the no-canard picture
        # is scaled x0.972 and sits at (-6, 7) on this one (found by matching the
        # outlines). Phone share buttons and the captions are blanked.
        "src": "docs/reference/j10c_with_canards_source.png",
        "erase": [(560, 0, 758, 60), (0, 226, 758, 241)],
        "display_width": 122,  # world px; J-10C is 16.9 m, a bit longer than the F-16
        "gear_regions": [],
        "prop": None,
        "points": {"nozzle": (72, 163), "main_gear_top": (330, 192), "nose_gear_top": (505, 184),
                   "wheel_bottom": (0, 246), "canard_hinge": (440, 152),
                   "light_nav_near": (300, 172), "light_nav_far": (318, 168), "light_tail": (88, 120),
                   "light_beacon": (92, 16), "light_landing": (505, 190)},
        # poly_src: the canard (and its shaded underside) in SOURCE px.
        "canard": {"under_src": "docs/reference/j10c_no_canards_source.png", "under_scale": 0.972,
                   "under_offset": (-6, 7), "under_erase": [(220, 0, 470, 38), (0, 228, 755, 251)],
                   "poly_src": [(384, 141), (428, 142), (448, 143), (468, 145), (495, 150), (495, 157),
                                (483, 160), (472, 166), (440, 171), (404, 171), (401, 160), (393, 151)]},
    },
    "j10c_camo": {
        # Owner's J-10C camouflage skin (22-105, 2026-12-04), nose LEFT (flipped), gear DOWN
        # (cut to legs that fold up: tools/split_modern_gear.py). Only the picture WITH the
        # canards: the body under them is blended in (inpaint_lerp). Coordinates in the
        # unflipped source. Same length on screen as the standard J-10C.
        "src": "docs/reference/j10c_camo_source.png", "flip": True, "src_unflipped": True,
        "erase": [(0, 0, 150, 14)],  # phone share buttons (flipped coordinates)
        "unflip": [(712, 104, 753, 139), (686, 141, 752, 161)],  # flag, serial
        "display_width": 122,
        # Nose gear (strut, brace, wheel); main gear below the PL-15 (its fin stays on the body).
        "gear_regions": [(283, 321, 263, 263), (514, 546, 276, 276), (546, 558, 285, 285)],
        "gear_cut_y": 263,
        "prop": None,
        "points": {"nozzle": (792, 212), "main_wheel": (536, 320), "nose_wheel": (297, 320), "canard_hinge": (335, 203),
                   "light_nav_near": (560, 240), "light_nav_far": (545, 236), "light_tail": (800, 170),
                   "light_beacon": (790, 48), "light_landing": (300, 268), "gun_port": (330, 248),
                   "aam_near": (600, 268), "aam_far": (560, 266)},
        "canard": {"inpaint_lerp": True, "under_erase": [(0, 0, 150, 14)],
                   "poly_src": [(271, 199), (285, 196), (330, 195), (365, 193), (380, 190), (397, 189), (399, 195),
                                (386, 198), (372, 203), (362, 211), (346, 215), (310, 216), (285, 212), (272, 206)]},
    },
    "jf17_grey": {
        # Owner's JF-17 grey skin (23-319, "Haiders", 2026-12-04), nose LEFT (flipped), gear
        # DOWN (legs: tools/split_modern_gear.py). Only the picture WITH the tailplane: the
        # body under it is blended in (inpaint_lerp); its tip past the nozzle is cleared.
        "src": "docs/reference/jf17_grey_source.png", "flip": True, "src_unflipped": True,
        "erase": [(0, 0, 150, 14)],
        "unflip": [(110, 204, 196, 226), (752, 44, 778, 68), (728, 84, 772, 114), (686, 120, 772, 142), (778, 40, 808, 146)],
        "display_width": 114,
        "gear_regions": [(240, 281, 255, 255), (508, 557, 279, 279)],
        "gear_cut_y": 255,
        "prop": None,
        "points": {"nozzle": (838, 205), "main_wheel": (532, 318), "nose_wheel": (262, 318), "elevator_hinge": (735, 238),
                   "light_nav_near": (540, 215), "light_nav_far": (520, 210), "light_tail": (790, 150),
                   "light_beacon": (770, 24), "light_landing": (262, 262), "gun_port": (300, 248),
                   "hard_near": (520, 258), "hard_far": (500, 262)},
        "elevator": {"inpaint_lerp": True, "under_erase": [(0, 0, 150, 14)],
                     "inpaint_clear": [[(812, 233), (845, 233), (845, 246), (812, 246)]],
                     "poly_src": [(690, 231), (760, 231), (800, 232), (812, 229), (830, 228), (832, 234), (818, 240),
                                  (800, 243), (770, 248), (745, 250), (715, 248), (695, 240)]},
    },
    "il78": {
        # Owner's IL-78 Midas tanker (R09-001, 2026-12-04) for the scramble mission. Nose LEFT
        # (flipped); always airborne: the gear goes to its own layer (not drawn). The boom
        # under the tail is the "elevator" layer here (saved as il78_elevator.png; the F-16
        # takes it; drawn fixed, the extension is drawn in code). Coordinates: unflipped source.
        "src": "docs/reference/il78_tanker_source.jpg", "flip": True, "src_unflipped": True,
        "erase": [(0, 1170, 2752, 1536)],  # caption (flipped coordinates; full width)
        "unflip": [(340, 840, 540, 900), (2225, 465, 2355, 565)],  # R09-001, flag
        "display_width": 357,  # world px: 46.6 m at the fighters' scale (F-16 15 m = 115)
        "gear_regions": [(1200, 1470, 1035, 1035), (540, 690, 1058, 1058)],
        "gear_cut_y": 1035,
        "prop": None,
        "points": {"pod_tail": (1700, 890), "boom_root": (2230, 940), "boom_tip": (2612, 1142), "tail": (2700, 780)},
        "elevator": {"inpaint_lerp": True, "under_erase": [(0, 1170, 2752, 1536)],
                     "poly_src": [(2222, 918), (2262, 914), (2322, 933), (2332, 955), (2418, 984), (2424, 972), (2472, 972),
                                  (2474, 996), (2458, 1036), (2622, 1138), (2622, 1162), (2588, 1164), (2418, 1077),
                                  (2238, 988), (2214, 952)]},
    },
    "k8": {
        # Owner's K-8 Karakoram art (822, 2026-11-21), gear down, nose LEFT (flipped).
        # Only the picture WITH the tailplane: the body under it is made by continuing
        # each row's fuselage colour into the tailplane outline (inpaint_until_x; past
        # that x it is background). Coordinates in the unflipped source.
        "src": "docs/reference/k8_sprite_source.png", "flip": True, "src_unflipped": True,
        # Phone share buttons, and the ground line under the art beside the wheels (flipped coordinates).
        "erase": [(0, 0, 160, 14), (0, 353, 314, 358), (378, 353, 668, 358), (716, 353, 860, 358)],
        "unflip": [(195, 225, 275, 262), (676, 145, 750, 162), (733, 92, 768, 120)],  # 822, serial, flag
        "display_width": 90,  # world px; K-8 is 11.6 m
        "gear_regions": [(140, 192, 288, 288), (480, 545, 313, 313)],
        "gear_cut_y": 290,
        "body_clear_below": 140,
        "prop": None,
        "points": {"nozzle": (826, 228), "main_wheel": (511, 357), "elevator_hinge": (782, 198),
                   "light_nav_near": (560, 300), "light_nav_far": (575, 296), "light_tail": (836, 197),
                   "light_beacon": (790, 32), "light_landing": (175, 300)},
        "elevator": {"inpaint_until_x": 818, "inpaint_color": (228, 229, 231, 255),
                     "poly_src": [(722, 189), (760, 186), (800, 181), (818, 186), (836, 196), (835, 204),
                                  (816, 216), (790, 217), (760, 207), (735, 201)]},
    },
    "f7pg": {
        # Owner's F-7PG art (No. 20-style "Tigers", 801; 2026-11-21), gear down, nose
        # LEFT (flipped). Owner's pair f7pg_pair_source.png: WITH the tailplane (top,
        # f7pg_with_elevator_source.png) and WITHOUT it (bottom, f7pg_no_elevator_source.png,
        # caption blanked). The two are drawn differently (stores and tail proportions
        # move), so the body is the WITH picture and only the strip under the tailplane
        # is filled from the WITHOUT picture, shifted so its nozzle lines up.
        # All coordinates here are in the UNFLIPPED source (src_unflipped).
        "src": "docs/reference/f7pg_with_elevator_source.png", "flip": True, "src_unflipped": True,
        "display_width": 112,  # world px; 14.9 m incl. the pitot, like the JF-17
        # Nose gear below the fuselage; main gear strut + wheel (the stores behind it
        # are filled back in from the next column: gear_fill).
        "gear_regions": [(265, 307, 205, 205), (568, 619, 223, 223), (584, 604, 201, 201)],
        "gear_fill": [(568, 619, 201, 245)],
        "gear_cut_y": 201,  # travel deep enough to hide the nose wheel too
        # Lettering, mirrored back after the flip (Tigers, 801, fin serial/name, cockpit text).
        "unflip": [(506, 122, 650, 163), (214, 155, 258, 181), (864, 26, 906, 40), (842, 44, 874, 57), (302, 132, 336, 146)],
        "prop": None,
        "points": {"nozzle": (890, 170), "main_wheel": (593, 266), "elevator_hinge": (840, 167),
                   "gun_port": (330, 196), "light_nav_near": (700, 186), "light_nav_far": (712, 182),
                   "light_tail": (895, 122), "light_beacon": (620, 104), "light_landing": (286, 210)},
        "elevator": {"patch_src": "docs/reference/f7pg_no_elevator_source.png", "patch_box": (774, 157, 900, 177),
                     "patch_shift": (-12, 0), "patch_clear_from_x": 894,
                     "poly_src": [(777, 166), (781, 161), (793, 160), (933, 160), (934, 163), (966, 163),
                                  (966, 171), (933, 172), (931, 174), (793, 174), (779, 170)]},
    },
    # Air-to-air opponents (owner 2026-11-21): bandit art, no gear (always airborne).
    # MiG-21 and Rafale art points left: flipped to fly right like everything else.
    "mig21": {
        "src": "docs/reference/mig21_opponent_source.png", "flip": True,
        "display_width": 118,  # 15.8 m incl. the pitot, about the F-16's length
        "unflip": [(698, 92, 741, 109)],  # serial CU251
        "gear_regions": [], "prop": None, "points": {},  # nozzle etc.: read off the output (flipped)
    },
    "su30": {
        "src": "docs/reference/su30_opponent_source.png",
        "display_width": 160,  # 21.9 m: much bigger than the others
        "gear_regions": [], "prop": None, "points": {"nozzle": (60, 190)},
    },
    "rafale": {
        "src": "docs/reference/rafale_opponent_source.png", "flip": True,
        "display_width": 116,  # 15.3 m
        "unflip": [(691, 83, 736, 99)],  # serial RB001
        "gear_regions": [], "prop": None, "points": {},  # nozzle etc.: read off the output (flipped)
    },
    # 1965 opponents (owner 2026-11-22): Gnat (easy) and Hunter (medium); the owner's picture
    # of both, cut in two (caption erased). Art points left: flipped; serials and fin flags flipped back.
    "hunter": {
        "src": "docs/reference/hunter_opponent_source.png", "flip": True,
        "display_width": 104,  # 14 m
        "unflip": [(662, 142, 707, 158), (678, 54, 716, 86)],  # serial BA341, fin flag
        "gear_regions": [], "prop": None, "points": {},
    },
    "gnat": {
        "src": "docs/reference/gnat_opponent_source.png", "flip": True,
        "display_width": 70,  # 9 m: tiny
        "unflip": [(635, 132, 700, 158), (670, 68, 712, 101)],  # serial IE133, fin flag
        "gear_regions": [], "prop": None, "points": {},
    },
    # Weapons (owner's art, 2026-11-18), drawn under the jets on a strike
    # mission and when falling/flying. display_width is in world px like the
    # aircraft (aircraft art is ~2x true scale; so are these): texture width =
    # display_width x 4 = the weapon's length in aircraft texture px.
    "agm88": {   # AGM-88 HARM, F-16D (4.2 m). Art points left: flipped to point right.
        "src": "docs/reference/agm88_harm_source.png", "flip": True,
        "display_width": 32, "gear_regions": [], "prop": None, "points": {},
    },
    "gbu12": {   # GBU-12 Paveway II laser-guided bomb, F-16A (3.3 m)
        "src": "docs/reference/gbu12_source.png",
        "display_width": 25, "gear_regions": [], "prop": None, "points": {},
    },
    "raad": {    # Ra'ad (Hatf-VIII) air-launched cruise missile, JF-17 (4.85 m), owner's art 2026-11-19
        "src": "docs/reference/raad_source.png",
        "display_width": 37, "gear_regions": [], "prop": None, "points": {},
    },
    # Air-to-air missiles (owner's art 2026-11-21); "largest" keeps only the missile
    # (captions and phone buttons are separate shapes). Lengths at the 2x art scale.
    # The art points left: flipped so the nose leads (owner 2026-11-21: they flew backwards).
    "aim120": {"src": "docs/reference/aim120_clean_source.png", "largest": True, "flip": True,
               "display_width": 29, "gear_regions": [], "prop": None, "points": {}},   # 3.65 m, F-16s
    "pl15": {"src": "docs/reference/pl15_source.png", "largest": True, "flip": True,
             "display_width": 32, "gear_regions": [], "prop": None, "points": {}},     # ~4 m, JF-17, J-10C
    "aim9": {"src": "docs/reference/aim9_source.png", "largest": True, "flip": True,
             "display_width": 23, "gear_regions": [], "prop": None, "points": {}},     # 2.85 m, F-7PG, Mirage
    "mk82": {    # Mk 82 unguided bomb, Mirage V (2.2 m); the "Mk 82" caption is erased
        "src": "docs/reference/mk82_source.png", "erase": [(180, 79, 330, 97)],
        "display_width": 17, "gear_regions": [], "prop": None, "points": {},
    },
    # Base decoration (owner 2026-11-21): the "Falcons' Hearth" 1965 memorial at Risalpur.
    "falcons_hearth": {
        "src": "docs/reference/falcons_hearth_source.png",
        "display_width": 60, "gear_regions": [], "prop": None, "points": {},
    },
    # Squadron emblems for the big billboards (owner 2026-11-21), cut from one sheet
    # (crop = box on the source). Nishan-e-Haider medal: its own picture.
    "emblem_no8": {"src": "docs/reference/squadron_emblems_source.png", "crop": (20, 0, 249, 286), "display_width": 40, "gear_regions": [], "prop": None, "points": {}},
    "emblem_no9": {"src": "docs/reference/squadron_emblems_source.png", "crop": (528, 10, 783, 271), "display_width": 40, "gear_regions": [], "prop": None, "points": {}},
    "emblem_no26": {"src": "docs/reference/squadron_emblems_source.png", "crop": (252, 143, 533, 433), "display_width": 40, "gear_regions": [], "prop": None, "points": {}},
    "emblem_no29": {"src": "docs/reference/squadron_emblems_source.png", "crop": (534, 287, 782, 527), "display_width": 40, "gear_regions": [], "prop": None, "points": {}},
    "emblem_no15": {"src": "docs/reference/squadron_emblems_source.png", "crop": (32, 289, 233, 527), "display_width": 40, "gear_regions": [], "prop": None, "points": {}},
    "emblem_no11": {"src": "docs/reference/emblem_no11_arrows_source.png", "display_width": 40, "gear_regions": [], "prop": None, "points": {}},
    "emblem_no5": {"src": "docs/reference/emblem_no5_falcons_source.png", "display_width": 40, "gear_regions": [], "prop": None, "points": {}},
    # F-16C front view (owner's art 2026-11-21), parked on No. 5 Sqn's line at Shahbaz.
    "f16c_front": {"src": "docs/reference/f16c_front_source.png", "erase": [(680, 0, 833, 55)],
                   "display_width": 42, "gear_regions": [], "prop": None, "points": {}},
    "nishan_e_haider": {"src": "docs/reference/nishan_e_haider_source.png", "display_width": 30, "gear_regions": [], "prop": None, "points": {}},
    # Front views for parked aircraft (base scenery, not flyable). "erase" blanks
    # the phone share/copy/download buttons in the top-right of the screenshots.
    "k8_front": {
        "src": "docs/reference/k8_front_source.png",
        "display_width": 40,   # K-8 span 9.6 m
        "erase": [(680, 0, 853, 50)],
        "gear_regions": [], "prop": None, "points": {},
    },
    "jf17_front": {
        "src": "docs/reference/jf17_front_source.png",
        "display_width": 40,   # JF-17 span 9.45 m incl. wingtip missiles
        "erase": [(680, 0, 846, 50)],
        "gear_regions": [], "prop": None, "points": {},
    },
    "j10c_front": {
        "src": "docs/reference/j10c_front_source.png",  # owner's art 2026-11-21 (Kamra apron)
        "display_width": 41,   # J-10C span 9.75 m incl. the wingtip rails
        "gear_regions": [], "prop": None, "points": {},
    },
    # C-130 front view (owner's art 2026-11-21), inside the hangars at the fighter bases.
    "c130_front": {"src": "docs/reference/c130_front_source.png", "erase": [(770, 0, 960, 60)],
                   "display_width": 160, "gear_regions": [], "prop": None, "points": {}},
    # C-130 front view for Nur Khan (owner's art 2026-12-05), parked on its apron. erase: the caption.
    "c130nk_front": {"src": "docs/reference/c130_front_nurkhan_source.jpg", "erase": [(1050, 1220, 1700, 1380)],
                     "display_width": 160, "gear_regions": [], "prop": None, "points": {}},   # span 40.4 m
    # Mirage V front view (owner's art 2026-11-21), parked at Mushaf.
    "mirage5_front": {"src": "docs/reference/mirage5_front_source.png", "erase": [(670, 0, 808, 50)],
                      "display_width": 33, "gear_regions": [], "prop": None, "points": {}},
    # 1965/71 front views (owner's art 2026-12-04), parked at the 1965 bases. erase: the phone
    # buttons (top right), the ground line and the caption under it.
    "f86_front": {"src": "docs/reference/f86_front_source.png", "erase": [(680, 0, 832, 48), (0, 345, 832, 365)],
                  "display_width": 46, "gear_regions": [], "prop": None, "points": {}},   # span 11.3 m
    "f6_front": {"src": "docs/reference/f6_front_source.png", "erase": [(680, 0, 800, 48), (0, 338, 800, 398)], "holes": 30,
                 "display_width": 38, "gear_regions": [], "prop": None, "points": {}},    # span 9.0 m
    "f104_front": {"src": "docs/reference/f104_front_source.png", "erase": [(660, 0, 832, 48), (0, 342, 832, 397)],
                   "display_width": 36, "gear_regions": [], "prop": None, "points": {}},  # span 7.7 m with tip tanks (a little big so it reads)
    "b57_front": {"src": "docs/reference/b57_front_source.png", "erase": [(680, 0, 856, 48), (0, 357, 856, 375)],
                  "display_width": 80, "gear_regions": [], "prop": None, "points": {}},   # span 19.5 m
    "f16_front": {
        "src": "docs/reference/f16_front_source.png",
        "display_width": 42,   # F-16 span 9.96 m incl. wingtip missiles
        "erase": [(680, 0, 852, 50)],
        "gear_regions": [], "prop": None, "points": {},
    },
}


def is_bg(p):
    return min(p[:3]) >= 232


def remove_background(im):
    w, h = im.size
    px = im.load()
    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h - 1))
    for y in range(h):
        q.append((0, y)); q.append((w - 1, y))
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y * w + x]:
            continue
        seen[y * w + x] = 1
        if not is_bg(px[x, y]):
            continue
        px[x, y] = (0, 0, 0, 0)
        q.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    # Soften the light halo left from anti-aliasing against white.
    for _ in range(2):
        clear = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a == 0 or min(r, g, b) < 215 or max(r, g, b) - min(r, g, b) > 25:
                    continue
                if any(0 <= x + dx < w and 0 <= y + dy < h and px[x + dx, y + dy][3] == 0
                       for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    clear.append((x, y))
        for x, y in clear:
            px[x, y] = (0, 0, 0, 0)


def unflip_cfg(cfg, w):
    """Configs written in the unflipped source's coordinates -> flipped coordinates."""
    fx = lambda x: w - 1 - x
    c = dict(cfg)
    c["gear_regions"] = [(fx(x1), fx(x0), y1, y0) for x0, x1, y0, y1 in cfg["gear_regions"]]
    c["gear_fill"] = [(fx(x1), fx(x0), y0, y1) for x0, x1, y0, y1 in cfg.get("gear_fill", [])]
    c["points"] = {k: (fx(x), y) for k, (x, y) in cfg["points"].items()}
    for key in ("elevator", "canard"):
        if cfg.get(key):
            e = dict(cfg[key])
            e["poly_src"] = [(fx(x), y) for x, y in e["poly_src"]]
            c[key] = e
    return c


def inpaint_lerp(raw, poly, clear=()):
    """The body under a moving part when there is no picture without it: each row of the
    part's outline (poly, raw px) is filled with a blend from the colour just left of it to
    the colour just right of it (one side only where the other is background). Inside the
    clear polygons it becomes background (where the part sticks out past the body)."""
    under = raw.copy()
    m = Image.new("L", raw.size, 0)
    ImageDraw.Draw(m).polygon(poly, fill=255)
    cm = Image.new("L", raw.size, 0)
    for c in clear:
        ImageDraw.Draw(cm).polygon(c, fill=255)
    mp, cp, up = m.load(), cm.load(), under.load()
    for y in range(raw.height):
        xs = [x for x in range(raw.width) if mp[x, y]]
        if not xs:
            continue
        x0, x1 = min(xs), max(xs)
        lc = up[max(0, x0 - 2), y]
        rc = up[min(raw.width - 1, x1 + 2), y]
        if is_bg(lc) and is_bg(rc):
            lc = rc = (255, 255, 255, 255)
        elif is_bg(lc):
            lc = rc
        elif is_bg(rc):
            rc = lc
        for x in xs:
            f = (x - x0) / max(1, x1 - x0)
            up[x, y] = tuple(round(a + (b - a) * f) for a, b in zip(lc, rc))[:3] + (255,)
        for x in xs:
            if cp[x, y]:
                up[x, y] = (255, 255, 255, 255)
    return under


def orient(im, cfg):
    if cfg.get("flip"):
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
        # Text (serials) inside these SOURCE boxes is flipped back so it reads correctly.
        for x0, y0, x1, y1 in cfg.get("unflip", []):
            bx = (im.width - x1, y0, im.width - x0, y1)
            im.paste(im.crop(bx).transpose(Image.FLIP_LEFT_RIGHT), bx[:2])
    return im


def fill_gear_holes(img, orig, boxes):
    """Where the gear was cut out in front of the stores, continue the stores: each
    hole pixel takes the nearest body pixel to its left in the same row (needs body
    on both sides). orig = the picture before the cut (what was opaque)."""
    bp, op = img.load(), orig.load()
    w = img.width
    for x0, x1, y0, y1 in boxes:
        for y in range(y0, y1 + 1):
            src_x = next((x for x in range(x0 - 1, max(-1, x0 - 40), -1) if bp[x, y][3] > 0), None)
            right = any(bp[x, y][3] > 0 for x in range(x1 + 1, min(w, x1 + 60)))
            if src_x is None or not right:
                continue
            for x in range(x0, x1 + 1):
                if bp[x, y][3] == 0 and op[x, y][3] > 0:
                    bp[x, y] = bp[src_x, y]


def build(name, cfg):
    im = Image.open(cfg["src"]).convert("RGBA")
    if cfg.get("src_unflipped"):
        raw = im.copy()
        cfg = unflip_cfg(cfg, im.width)
        e = cfg.get("elevator") or cfg.get("canard")
        if e and e.get("inpaint_lerp"):
            # Polygons back to the unflipped source (configs are written in it).
            back = lambda pts: [(raw.width - 1 - x, y) for x, y in pts]
            e["under_img"] = orient(inpaint_lerp(raw, back(e["poly_src"]), e.get("inpaint_clear", [])), cfg)
            e["under_offset"] = (0, 0)
        elif e and e.get("inpaint_until_x"):
            # No picture without the tailplane: continue each row's colour from just left
            # of the outline up to inpaint_until_x, background beyond.
            under = raw.copy()
            m = Image.new("L", raw.size, 0)
            src_poly = [(raw.width - 1 - x, y) for x, y in e["poly_src"]]  # back to unflipped
            ImageDraw.Draw(m).polygon(src_poly, fill=255)
            mp, up = m.load(), under.load()
            for y in range(raw.height):
                xs = [x for x in range(raw.width) if mp[x, y]]
                if not xs:
                    continue
                c = tuple(e["inpaint_color"]) if e.get("inpaint_color") else up[max(0, min(xs) - 2), y]
                for x in xs:
                    up[x, y] = c if x <= e["inpaint_until_x"] else (255, 255, 255, 255)
            e["under_img"] = orient(under, cfg)
            e["under_offset"] = (0, 0)
        elif e and e.get("patch_src"):
            # Body under the tailplane: the WITH picture, with the strip under the
            # tailplane copied from the WITHOUT picture (shifted), right of
            # patch_clear_from_x cleared to background (past the nozzle).
            p = Image.open(e["patch_src"]).convert("RGBA")
            x0, y0, x1, y1 = e["patch_box"]
            sx, sy = e["patch_shift"]
            under = raw.copy()
            under.paste(p.crop((x0 - sx, y0 - sy, x1 - sx, y1 - sy)), (x0, y0))
            under.paste((255, 255, 255, 255), (e["patch_clear_from_x"], y0, x1 + 80, y1))
            e["under_img"] = orient(under, cfg)
            e["under_offset"] = (0, 0)
    im = orient(im, cfg)
    if cfg.get("crop"):
        c = Image.new("RGBA", im.size, (255, 255, 255, 255))
        c.paste(im.crop(cfg["crop"]), cfg["crop"][:2])
        im = c
    for box in cfg.get("erase", []):
        im.paste((255, 255, 255, 255), box)
    remove_background(im)
    w, h = im.size
    px = im.load()
    if cfg.get("holes"):
        # Background trapped inside the outline (between wing and fuselage): pure-white
        # pockets of at least `holes` px are cleared too.
        seen = bytearray(w * h)
        white = lambda p: p[3] > 0 and min(p[:3]) >= 248
        for sy in range(h):
            for sx in range(w):
                if seen[sy * w + sx] or not white(px[sx, sy]):
                    continue
                comp = []; q = deque([(sx, sy)]); seen[sy * w + sx] = 1
                while q:
                    cx, cy = q.popleft(); comp.append((cx, cy))
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx] and white(px[nx, ny]):
                            seen[ny * w + nx] = 1; q.append((nx, ny))
                if len(comp) >= cfg["holes"]:
                    for cx, cy in comp:
                        px[cx, cy] = (0, 0, 0, 0)
    if cfg.get("largest"):
        # Keep only the biggest opaque shape.
        seen = bytearray(w * h); best = []
        for sy in range(h):
            for sx in range(w):
                if seen[sy * w + sx] or px[sx, sy][3] == 0:
                    continue
                comp = []; q = deque([(sx, sy)]); seen[sy * w + sx] = 1
                while q:
                    cx, cy = q.popleft(); comp.append((cx, cy))
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx] and px[nx, ny][3] > 0:
                            seen[ny * w + nx] = 1; q.append((nx, ny))
                if len(comp) > len(best):
                    best = comp
        keep = set(best)
        for yy in range(h):
            for xx in range(w):
                if px[xx, yy][3] and (xx, yy) not in keep:
                    px[xx, yy] = (0, 0, 0, 0)
    layers = {"body": im.copy()}
    if cfg["gear_regions"]:
        layers["gear"] = Image.new("RGBA", im.size, (0, 0, 0, 0))
    if cfg["prop"]:
        layers["prop"] = Image.new("RGBA", im.size, (0, 0, 0, 0))
    bp = layers["body"].load()
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0:
                continue
            if "gear" in layers and any(x0 <= x <= x1 and y >= y0 + (y1 - y0) * (x - x0) / (x1 - x0)
                                        for x0, x1, y0, y1 in cfg["gear_regions"]):
                layers["gear"].putpixel((x, y), px[x, y]); bp[x, y] = (0, 0, 0, 0)
            elif "prop" in layers and x >= cfg["prop"]["min_x"] and not (
                    cfg["prop"]["spinner_y"][0] <= y <= cfg["prop"]["spinner_y"][1]):
                layers["prop"].putpixel((x, y), px[x, y]); bp[x, y] = (0, 0, 0, 0)

    fill_gear_holes(layers["body"], im, cfg.get("gear_fill", []))
    box = im.getbbox()
    out_w = cfg["display_width"] * TEXTURE_SCALE
    k = out_w / (box[2] - box[0])
    out_h = round((box[3] - box[1]) * k)
    out = {layer: img.crop(box).resize((out_w, out_h), Image.LANCZOS) for layer, img in layers.items()}
    moving = "elevator" if cfg.get("elevator") else "canard" if cfg.get("canard") else None
    if moving and (cfg[moving].get("under_src") or cfg[moving].get("under_img")):
        # The owner's art also exists WITHOUT the tailplane (or canards): that picture
        # is the body, and the moving layer is what differs between the two.
        e = cfg[moving]
        under = Image.new("RGBA", im.size, (255, 255, 255, 255))
        src2 = e["under_img"] if "under_img" in e else Image.open(e["under_src"]).convert("RGBA")
        for b in e.get("under_erase", []):
            src2.paste((255, 255, 255, 255), b)
        if e.get("under_scale"):
            src2 = src2.resize((round(src2.width * e["under_scale"]), round(src2.height * e["under_scale"])), Image.LANCZOS)
        under.paste(src2, e["under_offset"])
        remove_background(under)
        # The gear is its own layer: cut the same gear areas out of this picture too.
        upx = under.load()
        for y in range(h):
            for x in range(w):
                if any(x0 <= x <= x1 and y >= y0 + (y1 - y0) * (x - x0) / (x1 - x0)
                       for x0, x1, y0, y1 in cfg["gear_regions"]):
                    upx[x, y] = (0, 0, 0, 0)
        if cfg.get("gear_fill"):
            fill_gear_holes(under, im, cfg["gear_fill"])
        under = under.crop(box).resize((out_w, out_h), Image.LANCZOS)
        mask = Image.new("L", (out_w, out_h), 0)
        poly = e["poly"] if "poly" in e else [((x - box[0]) * k, (y - box[1]) * k) for x, y in e["poly_src"]]
        ImageDraw.Draw(mask).polygon(poly, fill=255)
        elev = Image.new("RGBA", (out_w, out_h), (0, 0, 0, 0))
        elev.paste(out["body"], (0, 0), mask)
        out[moving] = elev
        out["body"] = under
    if cfg.get("body_clear_below"):
        # Stray ground-line pixels under the body (texture px rows from here down).
        bpx = out["body"].load()
        for y in range(cfg["body_clear_below"], out["body"].height):
            for x in range(out["body"].width):
                bpx[x, y] = (0, 0, 0, 0)
    for layer, img in out.items():
        img.save("public/sprites/%s_%s.png" % (name, layer))

    def t(x, y):
        return round((x - box[0]) * k, 1), round((y - box[1]) * k, 1)

    print("== %s: texture %dx%d, sprite_scale %s" % (name, out_w, out_h, 1 / TEXTURE_SCALE))
    if cfg["gear_regions"]:
        print("  sprite_wheel_bottom_y =", out_h)
        print("  sprite_gear_travel =", round(out_h - t(0, cfg["gear_cut_y"])[1], 1))
    for key, pt in cfg["points"].items():
        print("  %s -> %s" % (key, t(*pt)))


if __name__ == "__main__":
    names = sys.argv[1:] or list(CONFIGS)
    for n in names:
        build(n, CONFIGS[n])
