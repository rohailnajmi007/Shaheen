import './style.css';
import { loadImages, buildSoftSprites } from './render/assets.js';
import { Renderer } from './render/renderer.js';
import { Flight } from './sim/flight.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Hud } from './ui/hud.js';
import { Menu, Pause, Result, Briefing, loadSettings, saveSettings, getBest, setBest, newlyUnlocked } from './ui/screens.js';
import { AIRCRAFT, aircraftById } from './data/aircraft.js';
import { BASES, baseOf } from './data/world.js';
import { EJECT } from './data/combat.js';
import { MusicPlayer } from './ui/music.js';
import { nextLesson, TUTORIAL } from './data/tutorial.js';

const STEP = 1 / 120;

// 1965 film look (owner 2026-11-22): grain tile made once (light and dark specks, a few
// bigger dust spots), shown by CSS over the game during 1965 flights (body.era1965).
const FILM = { tilePx: 220, grain: 0.08, dust: 10 }; // owner 2026-11-22: grain toned down
(function makeGrain() {
  const c = document.createElement('canvas');
  c.width = c.height = FILM.tilePx;
  const x = c.getContext('2d');
  const img = x.createImageData(c.width, c.height);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() < 0.5 ? 0 : 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = Math.random() * 255 * FILM.grain * 2;
  }
  x.putImageData(img, 0, 0);
  for (let i = 0; i < FILM.dust; i++) {
    x.fillStyle = Math.random() < 0.6 ? 'rgba(20,14,8,0.55)' : 'rgba(255,248,230,0.5)';
    x.beginPath(); x.arc(Math.random() * c.width, Math.random() * c.height, 0.6 + Math.random() * 1.4, 0, Math.PI * 2); x.fill();
  }
  document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()})`);
})();
// dim: dusk / night flights get even less grain (owner 2026-11-22; body.filmDim in style.css).
const setFilm = (on, dim = false) => { document.body.classList.toggle('era1965', !!on); document.body.classList.toggle('filmDim', !!on && dim); };

const canvas = document.getElementById('game');
const settings = loadSettings();
const input = new Input();
const sound = new Sound();
sound.setVolumes(settings.vol);
const renderer = new Renderer(canvas);
// Background music: starts with the first click / key press (owner 2026-11-22).
const musicEl = document.getElementById('music');
const music = new MusicPlayer(musicEl);
sound.onSong = (on) => music.duck(on); // the crash song takes over while it plays
renderer.quality = settings.quality;

let mode = 'menu';
let flight = null;
let flightOpts = null;
let acc = 0;
let last = performance.now();
let endTimer = -1;
let demoT = 0;
let fpsEl = null;
let fps = { n: 0, t: 0, v: 0 };

const hud = new Hud(document.getElementById('hud'), input);
const menu = new Menu(document.getElementById('menu'), settings, {
  onFly: (o) => startFlight(o),
  onChange: (o) => setupDemo(o),
  sound,
});
const pause = new Pause(document.getElementById('pause'), settings, {
  onResume: () => togglePause(false),
  onRestart: () => { togglePause(false); startFlight(flightOpts); },
  onMenu: () => toMenu(true),
  onVolume: (k, v) => { settings.vol[k] = v; sound.setVolumes(settings.vol); saveSettings(settings); },
  onQuality: (q) => { settings.quality = q; renderer.quality = q; saveSettings(settings); renderer.resize(); },
});
// Debrief's main button: fly again, or (tutorial, lesson done) the next lesson.
function retry() {
  const t = flight?.result?.tutorial;
  if (t?.wings) { toMenu(true); return; } // the wings screen: Enter = main menu
  const n = t && t.complete ? nextLesson(t.id) : null;
  if (n) { settings.lesson = n.id; saveSettings(settings); startFlight({ ...flightOpts, lesson: n.id }); }
  else startFlight(flightOpts);
}
const result = new Result(document.getElementById('result'), {
  onRetry: () => retry(),
  onMenu: () => toMenu(true),
});
const briefing = new Briefing(document.getElementById('briefing'), {
  onStart: () => { briefing.hide(); last = performance.now(); },
  onMenu: () => { briefing.hide(); toMenu(); },
  // Time of day is picked on the briefing (owner 2026-12-04): rebuild the world in it.
  onTime: (t) => {
    settings.time = t; saveSettings(settings);
    flightOpts.time = t;
    renderer.setupWorld({ bases: flight.bases, themeStops: flight.themeStops, seaFromX: flight.seaFromX, timeId: t });
    setFilm(flight.data.era === '1965', t === 'dusk' || t === 'night');
  },
});

function setupDemo(o) {
  // Backdrop: the selected aircraft's home base.
  const d = aircraftById(o.aircraft, o.skin);
  const home = BASES[d.homeBase] ? baseOf(d.homeBase, d.era) : BASES.risalpur;
  renderer.setupWorld({
    bases: [{ ...home, x: 0, visible: true }],
    themeStops: [{ x: -1000, theme: home.theme }, { x: 99999, theme: home.theme }],
    timeId: o.time,
  });
  renderer.cam.zoom = 0.9;
  const others = AIRCRAFT.filter((a) => a.id !== d.id && a.id !== 'mushshak' && a.era === d.era);
  demoPlanes = [d, others[0], others[1]];
}
let demoPlanes = [];

function startFlight(o) {
  // Tutorial: dawn, day or dusk at random (never night); no choice on its briefing.
  if (o.mode === 'tutorial') o = { ...o, time: TUTORIAL.times[Math.floor(Math.random() * TUTORIAL.times.length)] };
  renderer.resetScale();
  sound.unlock();
  flightOpts = o;
  flight = new Flight({ aircraftId: o.aircraft, skin: o.skin, mode: o.mode, dest: o.dest, name: o.name, opponent: o.opponent, lesson: o.lesson });
  renderer.setupWorld({ bases: flight.bases, themeStops: flight.themeStops, seaFromX: flight.seaFromX, timeId: o.time });
  renderer.cam.zoom = 1; renderer.cam.look = 0; renderer.cam.lead = 0;
  renderer.burnX = null;
  sound.startFlight(flight.data);
  // A new random song for every flight / mission (owner 2026-12-10); switching to the 1965
  // playlist already changes the song.
  if (!music.setEra(flight.data.era) && !flight.lesson) music.change();
  setFilm(flight.data.era === '1965', o.time === 'dusk' || o.time === 'night');
  hud.start(flight, o);
  menu.hide(); result.hide(); pause.hide();
  briefing.show(flight, o);
  mode = 'flight';
  endTimer = -1;
  acc = 0;
}

// front: back to the mission page of the start screen, the one after the name (owner
// 2026-11-21: from a mission, not the sortie order); the briefing's Esc goes back to the order instead.
function toMenu(front = false) {
  sound.stopFlight();
  setFilm(false);
  pause.hide(); result.hide(); hud.hide(); briefing.hide();
  flight = null;
  mode = 'menu';
  setupDemo(settings);
  if (front) menu.step = Math.max(0, menu.steps().findIndex((x) => x.id === 'track')); // FREE FLIGHT / MISSIONS (owner 2026-12-04), or the name if none yet
  menu.refresh();
  menu.show();
}

function togglePause(on = !pause.open) {
  if (mode !== 'flight') return;
  if (on) { pause.show(); sound.ctx?.suspend(); sound.pauseSong(true); } else { pause.hide(); sound.ctx?.resume(); sound.pauseSong(false); last = performance.now(); }
}

function soundFx(f) {
  for (const e of f.fx) {
    switch (e.type) {
      case 'touchdown': sound.thump(Math.min(1, e.fpm / f.data.hardFpm)); break;
      case 'explosion': sound.explosion(e.rocket ? 0.4 : e.big ? 1 : 0.7); break;
      case 'rocketFire': sound.whoosh(); break;
      case 'crash': sound.explosion(0.5 + e.severity * 0.5); sound.playCrashSong(); break;
      case 'gear': sound.gearMotor(f.data.gearTransitS); break;
      case 'gearLocked': sound.clunk(); break;
      case 'missileLaunch': sound.whoosh(); break;
      case 'bombRelease': sound.clunk(); break;
      case 'engineStart': sound.click(); break;
      case 'revealed': sound.chime(true); break;
      case 'refuelDone': sound.chime(true); break;
      // Scramble.
      case 'siren': sound.siren(e.s); break;
      case 'ladderClimb': sound.clank(); break;
      case 'canopyClose': sound.clunk(); break;
      case 'ladderAway': sound.clank(); break;
      case 'tankerCalled': sound.chime(true); break;
      case 'refuelContact': sound.clunk(); sound.chime(true); break;
      case 'refuelBounce': sound.clank(); break;
      case 'refuelDisconnect': sound.clank(); sound.chime(false); break;
      case 'tutStep': sound.chime(true); break; // tutorial: step done
      case 'aaaFire': sound.aaaThud(Math.max(0.15, 1 - e.dist / 2500)); break;
      case 'banditGun': sound.aaaThud(Math.max(0.2, 1 - e.dist / 2000)); break;
      case 'banditDown': sound.explosion(0.8); break;
      case 'samLaunch': sound.launch(); break;
      case 'countermeasure': sound.pop(); break;
      case 'eject': sound.launch(); sound.clunk(); break;
      case 'chute': sound.burst({ freq: 500, dur: 0.5, vol: 0.3 }); break;
      case 'sonicBoom': sound.sonicBoom(); break;
      case 'cleared': sound.chime(true); break;
      case 'aamLaunch': sound.whoosh(); if (e.rail) sound.burst({ freq: 700, dur: 0.5, vol: 0.5 }); break;
      case 'aamIgnite': sound.burst({ freq: 600, dur: 0.6, vol: 0.45 }); break;
      case 'aamLocked': sound.lockBeep(); break;
      case 'banditAam': sound.launch(); break;
      case 'aamNoLock': sound.tone(300, 0.12, 0.08, 'square'); break;
      case 'smokeOn': sound.burst({ freq: 2500, type: 'highpass', dur: 0.4, vol: 0.15 }); break;
      case 'figureDone': sound.chime(e.pct >= 75); break; // aerobatics: figure scored
      case 'cue': sound.tone(e.n ? 660 : 990, e.n ? 0.08 : 0.18, 0.07); break; // aerobatics: 3, 2, 1, NOW
      case 'acHit': sound.metalHit(e.bandit ? 0.45 : 1); break;
      case 'airBurst': sound.explosion(0.45 * (e.power || 1)); break;
      default: break;
    }
  }
}

function handleActions() {
  for (const a of input.actions()) {
    if (mode === 'menu') continue;
    if (briefing.open) {
      if (a === 'pause') { briefing.hide(); toMenu(); }
      continue;
    }
    if (result.open) {
      if (a === 'restart') retry();
      if (a === 'pause') toMenu(true);
      continue;
    }
    if (a === 'pause') { togglePause(); continue; }
    if (pause.open) { if (a === 'restart') { togglePause(false); startFlight(flightOpts); } continue; }
    if (a === 'restart') { startFlight(flightOpts); continue; }
    if (a === 'zoom') { const z = [1, 0.7, 1.35]; renderer.cam.userZoom = z[(z.indexOf(renderer.cam.userZoom) + 1) % z.length]; continue; }
    if (a === 'hud') { hud.toggleKeys(); continue; }
    if (a === 'mute') { music.setMuted(sound.toggleMute()); continue; }
    flight.action(a);
  }
}

addEventListener('keydown', (e) => {
  sound.unlock();
  music.start();
  if (briefing.open && e.code === 'Enter' && !briefing.fresh) { e.preventDefault(); briefing.next(); return; }
  if (briefing.open && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); briefing.cycleTime(e.code === 'ArrowRight' ? 1 : -1); return; }
  if (result.open && e.code === 'Enter') { e.preventDefault(); retry(); }
  if (e.code === 'F3') { e.preventDefault(); fpsEl.classList.toggle('show'); }
});
// Any click / tap (not on the music player itself) also starts the music if it isn't playing
// yet; several event kinds because browsers differ in which ones count as a user gesture.
for (const ev of ['pointerdown', 'pointerup', 'click', 'touchend']) {
  addEventListener(ev, (e) => { sound.unlock(); if (!musicEl.contains(e.target)) music.start(); }, { capture: true, passive: true });
}
music.start(); // straight away where the browser allows autoplay
addEventListener('resize', () => renderer.resize());
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'flight' && !result.open) togglePause(true); });

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.1) dt = 0.1;
  fps.n++; fps.t += dt;
  if (fps.t > 0.5) { fps.v = Math.round(fps.n / fps.t); fps.n = 0; fps.t = 0; fpsEl.textContent = `${fps.v} FPS · ${canvas.width}×${canvas.height}`; }
  handleActions();
  // Music playlist by era: the start screen's choice, or the jet being flown.
  // Missions (menu or flight) use the modern songs.
  const missions = mode === 'flight' && flight ? flight.mode === 'scramble' : settings.track === 'missions';
  music.setEra(missions ? 'missions' : mode === 'flight' && flight ? flight.data.era : settings.era);
  music.setQuiet(mode === 'flight' && !!flight?.lesson); // no music in the tutorial
  if (mode === 'menu') {
    music.setScene('menu');
    demoT += dt;
    renderer.renderDemo(demoT, dt, demoPlanes);
    return;
  }
  if (pause.open) return;
  // Music: quieter while flying, louder in the briefing and the debrief (owner 2026-11-22).
  music.setScene(briefing.open || result.open ? 'menu' : 'flight');
  if (briefing.open) { renderer.renderFlight(flight, 0, dt); return; } // waits for the pilot
  acc += dt;
  const st = input.state();
  while (acc >= STEP) {
    flight.step(STEP, st);
    acc -= STEP;
  }
  renderer.renderFlight(flight, acc / STEP, dt);
  renderer.noteFrame(dt);
  soundFx(flight);
  for (const e of flight.fx) {
    if (e.type === 'end') endTimer = e.result.grade === 'CRASH' ? 3.5 : 1.2; // crash: time to watch the wreck settle
  }
  flight.fx.length = 0;
  const a = flight.ac;
  const cb = flight.armed ? flight.cb : null;
  sound.update(a, a.onGround, {
    // Engine silent once the flight is over or the jet crashed (owner 2026-11-21).
    engineOff: a.crashed || flight.state === 'done',
    stall: a.stalled && !a.onGround && !a.crashed, gear: a.gearWarning && !a.crashed,
    gun: !!cb && cb.firing, lock: !!cb && cb.radarLock,
    seek: flight.df && !a.crashed ? flight.df.seeker : null, seekFrac: flight.df ? flight.df.lockFrac : 0, missile: !!cb && !a.crashed && cb.incoming().length > 0,
  });
  hud.update(dt, sound);
  if (endTimer > 0) {
    endTimer -= dt;
    // Ejected: hold the debrief until the pilot is down (or EJECT.resultWaitS).
    const e = flight.eject;
    if (endTimer <= 0 && e && !e.landed && e.t < EJECT.resultWaitS) endTimer = 0.1;
    if (endTimer <= 0) {
      const r = flight.result;
      const before = { ...settings };
      // Scramble landed (owner 2026-12-10): unlocks the J-35 and the KAAN.
      if (r.mode === 'scramble' && r.grade !== 'CRASH' && !settings.scrambleDone) { settings.scrambleDone = true; saveSettings(settings); }
      // Tutorial progress: the lessons done (ticked on the lesson page).
      if (r.tutorial?.complete && !(settings.tutDone || []).includes(r.tutorial.id)) { settings.tutDone = [...(settings.tutDone || []), r.tutorial.id]; saveSettings(settings); }
      // All lessons done, the first time: the wings screen.
      if (r.tutorial?.complete && !settings.wings && TUTORIAL.lessons.filter((l) => !l.heli).every((l) => settings.tutDone.includes(l.id))) { settings.wings = true; saveSettings(settings); r.tutorial.wings = true; }
      r.unlocked = newlyUnlocked(before, settings); // shown on the debrief
      const nb = setBest(flightOpts, r.score);
      result.show(r, flightOpts, nb && r.score > 0, getBest(flightOpts));
    }
  }
}

async function boot() {
  fpsEl = document.getElementById('fps');
  await Promise.all([loadImages(), document.fonts.load('600 16px "Chakra Petch"').catch(() => {}), document.fonts.load('16px "Black Ops One"').catch(() => {})]);
  buildSoftSprites();
  setupDemo(settings);
  document.getElementById('loading').remove();
  menu.show();
  requestAnimationFrame((t) => { last = t; frame(t); });
}
boot();

if (import.meta.env.DEV) window.__shaheen = { get flight() { return flight; }, renderer, hud, input };
