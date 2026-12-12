// Start menu, pause menu and result screen (HTML).
import { AIRCRAFT, withSkin, LOCKS_ON } from '../data/aircraft.js';
import { BASES, baseOf, routesFrom, TIMES } from '../data/world.js';
import { KEY_HELP } from '../input.js';
import { AAMS } from '../data/combat.js';
import { OPPONENTS, opponentById, opponentsOf } from '../data/opponents.js';
import { MISSIONS, missionById } from '../data/missions.js';
import { SCRAMBLE } from '../data/scramble.js';
import { TUTORIAL, lessonById, nextLesson } from '../data/tutorial.js';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function loadSettings() {
  try {
    return { name: '', era: 'modern', aircraft: 'mushshak', mode: 'ferry', dest: 'masroor', opponent: 'mig21', time: 'day', quality: 'high', vol: { master: 0.8, engine: 0.7, effects: 0.8 }, ...JSON.parse(localStorage.getItem('shaheen.settings') || '{}') };
  } catch { return { name: '', aircraft: 'mushshak', mode: 'ferry', dest: 'masroor', opponent: 'mig21', time: 'day', quality: 'high', vol: { master: 0.8, engine: 0.7, effects: 0.8 } }; }
}
// Locked aircraft (owner 2026-12-10: the J-35 and KAAN): unlocked once any of
// aircraft.unlock.by is done: 'tutorial' = every lesson done (the wings), 'scramble' = a
// Scramble mission landed (settings.scrambleDone).
const DONE = { tutorial: (s) => !!s.wings, scramble: (s) => !!s.scrambleDone };
export const isUnlocked = (a, s) => !LOCKS_ON || !a.unlock || a.unlock.by.some((k) => DONE[k]?.(s));
// Names of the aircraft locked under settings `before` and unlocked under `after`.
export const newlyUnlocked = (before, after) => AIRCRAFT.filter((a) => a.unlock && !isUnlocked(a, before) && isUnlocked(a, after)).map((a) => a.name);

export function saveSettings(s) { localStorage.setItem('shaheen.settings', JSON.stringify(s)); }
const bestKey = (s) => `${s.aircraft}|${s.mode}|${s.mode === 'ferry' || s.mode === 'vip' ? s.dest : s.mode === 'dogfight' ? s.opponent : s.mode}`;
export function getBest(s) { try { return JSON.parse(localStorage.getItem('shaheen.best') || '{}')[bestKey(s)] || 0; } catch { return 0; } }
export function setBest(s, v) {
  let all = {};
  try { all = JSON.parse(localStorage.getItem('shaheen.best') || '{}'); } catch { /* reset */ }
  if (v > (all[bestKey(s)] || 0)) { all[bestKey(s)] = v; localStorage.setItem('shaheen.best', JSON.stringify(all)); return true; }
  return false;
}

// Start screen (owner 2026-11-21 revamp; 2026-12-04: fewer pages): one question per page.
// NAME (first time only, or CHANGE PILOT) -> FREE FLIGHT or MISSIONS ->
//   free flight: ERA -> FLIGHT (ferry / air to ground / air to air / Sherdils) -> AIRCRAFT
//                -> PAINT (J-10C, JF-17) -> DESTINATION (ferry) / OPPONENT (air to air)
//   missions:    MISSION -> AIRCRAFT (the mission's jets) -> PAINT
//   tutorial:    LESSON (owner 2026-12-04; first-time players land here after their name)
// -> FLY: the briefing (what to do, and the time of day, changed there).
// Enter = next, Esc = back, left / right = change the choice.
const STEPS = [
  { id: 'pilot', title: 'Enter your name' },
  { id: 'track', title: 'What do you want to fly?' },
  { id: 'era', title: 'Choose your era' },
  { id: 'mode', title: 'Choose your flight' },
  { id: 'mission', title: 'Choose your mission' },
  { id: 'lesson', title: 'Choose your lesson' },
  { id: 'aircraft', title: 'Choose your aircraft' },
  { id: 'skin', title: 'Choose your paint scheme' }, // owner 2026-12-04: J-10C and JF-17 only
  { id: 'dest', title: 'Choose your destination' },
  { id: 'opponent', title: 'Choose your opponent' },
];
const TRACKS = [
  { id: 'tutorial', label: 'Tutorial', note: 'New? Learn the controls here.' }, // owner 2026-12-04: first
  { id: 'missions', label: 'Missions', note: '' }, // owner 2026-12-04: in the centre
  { id: 'free', label: 'Free flight', note: 'Any aircraft, any era.' },
];
// Simple line icons (stroke = currentColor).
// Map pin before the home base on the aircraft cards (owner 2026-11-21).
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5A1.5 1.5 0 0 1 20 11.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 20.5v-9A1.5 1.5 0 0 1 5.5 10zm2.5 0h5V7a2.5 2.5 0 0 0-5 0z" fill="currentColor"/></svg>';
const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.6A2.6 2.6 0 1 1 12 6.4a2.6 2.6 0 0 1 0 5.2z" fill="currentColor"/></svg>';
const ICON = {
  // A jet on a dashed route from one base to another.
  ferry: '<svg viewBox="0 0 96 64"><path d="M10 50 Q48 4 86 50" fill="none" stroke-dasharray="5 5"/><circle cx="10" cy="52" r="4"/><circle cx="86" cy="52" r="4"/><path d="M38 24 l16 0 l8 -6 l3 0 l-4 7 l7 1 l0 3 l-7 1 l4 7 l-3 0 l-8 -6 l-16 0 z" fill="currentColor" stroke="none"/></svg>',
  // A bomb falling on a target on the ground.
  strike: '<svg viewBox="0 0 96 64"><path d="M48 6 c6 0 9 6 9 14 c0 8 -4 14 -9 18 c-5 -4 -9 -10 -9 -18 c0 -8 3 -14 9 -14 z" fill="currentColor" stroke="none"/><path d="M42 8 l-5 -5 h22 l-5 5"/><path d="M14 58 h68"/><path d="M30 52 l6 -8 M66 52 l-6 -8 M48 50 v-6"/></svg>',
  // Aerobatics (owner 2026-12-04): a smoke loop with a jet climbing round it.
  display: '<svg viewBox="0 0 96 64"><path d="M48 58 C20 58 18 30 30 18 C40 8 56 8 66 18 C76 28 72 46 60 52" fill="none" stroke-dasharray="4 4"/><path d="M8 58 h80"/><path d="M60 52 l-14 4" opacity="0.5"/><path d="M53 52 l12 -5 l4 -6 l2 1 l-2 6 l5 2 l-1 2 l-6 -1 l-2 6 l-2 0 l0 -6 l-9 2 z" fill="currentColor" stroke="none"/></svg>',
  // A gunsight on an enemy jet.
  dogfight: '<svg viewBox="0 0 96 64"><circle cx="48" cy="32" r="22"/><path d="M48 4 v12 M48 48 v12 M20 32 h12 M64 32 h12"/><path d="M36 33 l14 0 l6 -5 l3 0 l-3 6 l6 1 l0 2 l-6 1 l3 6 l-3 0 l-6 -5 l-14 0 z" fill="currentColor" stroke="none"/></svg>',
};
// Eras (owner 2026-11-22: redone): a Sabre (round nose intake) and a modern jet in afterburner.
ICON['1965'] = '<svg viewBox="0 0 96 64"><path d="M3 26 h11 M1 34 h10 M5 42 h11" opacity="0.5"/><path d="M86 30 L86 38 L72 40.5 L34 40 L20 38.5 L18 33 L22 31.5 L13 13 L20 13 L38 29 L58 28.5 Q65 20 74 27.5 Z" fill="currentColor" stroke="none"/><path d="M60 28.6 Q65 22.5 72 27.4 Z" fill="#000" stroke="none" opacity="0.4"/><path d="M58 37 L42 51 L49 51 L66 38 Z M28 34 L13 34.5 L14 37 L28 36.5 Z" fill="currentColor" stroke="none"/><ellipse cx="86" cy="34" rx="1.6" ry="3.2" fill="#000" stroke="none" opacity="0.7"/></svg>';
// Helicopters (owner 2026-12-10): a helicopter side on, the rotor a line over it.
ICON.heli = '<svg viewBox="0 0 96 64"><path d="M14 17 h68" stroke-width="3"/><path d="M48 17 v7"/><path d="M8 28 l4 -6 M8 22 l4 6" opacity="0.7"/><path d="M10 25 L38 28 Q44 23 56 23 Q70 23 76 31 Q80 37 76 42 L44 42 Q36 42 34 36 L11 28 Z" fill="currentColor" stroke="none"/><path d="M62 26 Q71 26 74 33 L62 33 Z" fill="#000" stroke="none" opacity="0.4"/><path d="M40 48 h36 M46 42 v6 M70 42 v6"/></svg>';
// Sea rescue (owner 2026-12-10, at sea 2026-12-12): a helicopter with the hoist cable down over the waves.
ICON.sea = '<svg viewBox="0 0 96 64"><path d="M22 9 h52" stroke-width="3"/><path d="M48 9 v5"/><path d="M14 17 L36 19 Q40 15 50 15 Q62 15 66 22 Q68 27 64 30 L40 30 Q34 30 32 26 L15 19 Z" fill="currentColor" stroke="none"/><path d="M38 34 h26"/><path d="M56 30 V50" stroke-dasharray="3 2"/><circle cx="56" cy="51" r="2.4" fill="currentColor"/><path d="M8 58 q6 -4 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0"/></svg>';
// Helicopter attack (2026-12-12): an attack helicopter over a ridge, a missile streaking ahead.
ICON.heliattack = '<svg viewBox="0 0 96 64"><path d="M18 10 h50" stroke-width="3"/><path d="M43 10 v5"/><path d="M6 20 L30 22 Q34 17 44 17 Q54 17 58 23 L62 26 L58 28 L36 29 Q30 29 28 25 L7 22 Z" fill="currentColor" stroke="none"/><path d="M34 33 h20"/><path d="M66 30 h14 l4 1 -4 1 h-14 z" fill="currentColor" stroke="none"/><path d="M58 31 h6" opacity="0.5" stroke-dasharray="2 2"/><path d="M4 60 L26 42 L36 48 L50 36 L66 50 L74 46 L92 60"/></svg>';
ICON.modern = '<svg viewBox="0 0 96 64"><path d="M18 31.5 L2 34.5 L18 37.5 Z" fill="currentColor" stroke="none" opacity="0.5"/><path d="M93 34 L78 31 Q71 23.5 62 28 L40 29 L32 28.5 L20 10 L15 10 L18 30 L18 38 L40 39 L50 42.5 L66 42.5 L70 38.5 L80 37 Z" fill="currentColor" stroke="none"/><path d="M63 28 Q71 24 77.5 30.8 Z" fill="#000" stroke="none" opacity="0.4"/><path d="M58 38 L38 48 L31 48 L42 38 Z M30 35 L14 34 L14 37 L30 37.5 Z" fill="currentColor" stroke="none"/></svg>';
// Free flight: a jet over a long dashed line. Missions: a siren with alert rays.
ICON.free = '<svg viewBox="0 0 96 64"><path d="M6 50 h84" stroke-dasharray="6 5"/><path d="M30 30 l22 0 l9 -8 l4 0 l-5 9 l9 1 l0 3 l-9 1 l5 9 l-4 0 l-9 -8 l-22 0 z" fill="currentColor" stroke="none"/></svg>';
ICON.missions = '<svg viewBox="0 0 96 64"><path d="M34 46 v-14 a14 14 0 0 1 28 0 v14 z" fill="currentColor" stroke="none"/><path d="M28 52 h40"/><path d="M48 6 v8 M24 14 l6 6 M72 14 l-6 6 M14 32 h8 M74 32 h8"/></svg>';
ICON.scramble = ICON.missions;
// VIP flying: an airliner under a star (the Air Marshal's).
ICON.vip = '<svg viewBox="0 0 96 64"><path d="M48 4 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 z" fill="currentColor" stroke="none"/><path d="M14 44 h52 l14 -3 l4 2 l-4 3 l-14 3 h-52 l-4 -4 z" fill="currentColor" stroke="none"/><path d="M14 44 l-6 -12 h6 l10 12 M40 46 l-12 10 h7 l16 -10" fill="currentColor" stroke="none"/><path d="M10 58 h76" stroke-dasharray="5 5"/></svg>';
// Tutorial: a mortarboard. Lessons: numbered roundels.
ICON.tutorial = '<svg viewBox="0 0 96 64"><path d="M48 12 L84 26 L48 40 L12 26 Z" fill="currentColor" stroke="none"/><path d="M28 33 v11 q20 10 40 0 v-11"/><path d="M80 28 v16"/></svg>';
const TIME_ICON = {
  dawn: '<svg viewBox="0 0 96 64"><path d="M8 48 h80"/><path d="M28 48 a20 20 0 0 1 40 0" fill="none"/><path d="M48 14 v8 M24 24 l5 5 M72 24 l-5 5"/></svg>',
  day: '<svg viewBox="0 0 96 64"><circle cx="48" cy="32" r="12"/><path d="M48 6 v8 M48 50 v8 M22 32 h8 M66 32 h8 M30 14 l5 5 M66 14 l-5 5 M30 50 l5 -5 M66 50 l-5 -5"/></svg>',
  dusk: '<svg viewBox="0 0 96 64"><path d="M8 48 h80 M20 56 h56"/><path d="M30 48 a18 18 0 0 1 36 0" fill="currentColor" stroke="none" opacity="0.5"/><path d="M30 48 a18 18 0 0 1 36 0"/></svg>',
  night: '<svg viewBox="0 0 96 64"><path d="M54 10 a22 22 0 1 0 18 34 a18 18 0 0 1 -18 -34 z"/><path d="M22 14 l1 3 3 1 -3 1 -1 3 -1 -3 -3 -1 3 -1 z M78 16 l1 2 2 1 -2 1 -1 2 -1 -2 -2 -1 2 -1 z" fill="currentColor"/></svg>',
};
// Era (owner 2026-11-22): the 1965 war (F-86, F-6, F-104, B-57) or modern day warfare
// (the rest). Missions are the same in both; the aircraft list shows the chosen era's.
const ERAS = [
  { id: '1965', label: '1965/71 War', note: 'Classic jets. Primitive weapons.' }, // owner 2026-11-22
  { id: 'modern', label: 'Modern day', note: 'The latest and greatest of the Pakistan Air Force.' },
  { id: 'heli', label: 'Helicopters', note: 'Rotary wing. Hover, and land anywhere.' }, // owner 2026-12-10: the third button
];
const ERA_IDS = ['1965', 'heli'];
const eraOf = (a) => a.era || 'modern';
const MODES = [
  { id: 'ferry', label: 'Ferry', note: 'Fly to another PAF base and land.' },
  { id: 'strike', label: 'Air to ground', note: 'Destroy ground targets, then land.' },
  { id: 'dogfight', label: 'Air to air', note: 'Shoot down the bandits, then land.' },
  { id: 'display', label: 'Aerobatics: Sherdils', note: 'Fly No. 2 in the Sherdils diamond.' },
];
// Name length (owner 2026-11-21): only what fits on the flying name tag (HUD .nameplate:
// 168 px wide, 10 px padding each side; .tagname 20 px bold, 0.22em spacing plus a
// 0.22em left pad). Measured in the tag's own font, so wide letters count for more.
const TAG = { font: '700 20px "Chakra Petch", sans-serif', px: 20, spacingEm: 0.22, innerPx: 148 };
let tagCtx = null;
function fitsTag(s) {
  tagCtx = tagCtx || document.createElement('canvas').getContext('2d');
  tagCtx.font = TAG.font;
  const t = s.trim().toUpperCase();
  return tagCtx.measureText(t).width + (t.length + 1) * TAG.spacingEm * TAG.px <= TAG.innerPx;
}
function fitName(s) { let t = s; while (t && !fitsTag(t)) t = t.slice(0, -1); return t; }
const MODE_NAME = { sea: 'SEA RESCUE', vip: 'VIP FLIGHT', scramble: 'SCRAMBLE', ferry: 'FERRY FLIGHT', strike: 'AIR TO GROUND', dogfight: 'AIR TO AIR', display: 'AEROBATICS · SHERDILS' };
// Which missions an aircraft can fly.
const modeOk = (m, a) => (a.modes || ['ferry']).includes(m);
// What it carries, by kind, one line each (owner 2026-11-21): "4 laser guided bombs", "20 mm cannon".
// Per mission (owner 2026-11-21): air to ground lists the strike weapon, air to air the
// missiles; the gun goes on both; ferry lists everything the jet can carry.
function armament(a, mode = 'ferry') {
  if (a.era === 'vip') return '<span>VIP transport · unarmed</span>';
  if (a.heli) return `<span>${a.kit}</span>`; // what it carries (weapons come with the attack missions)
  const out = [];
  if (mode !== 'dogfight' && a.strikeCapable && a.weaponLabel) out.push(`${a.bombCount} ${a.weaponLabel.toLowerCase()}s`);
  if (mode !== 'strike' && a.aam) out.push(`${a.aam.count} ${AAMS[a.aam.type].short} missiles`);
  const cal = a.gun && /(\d+)\s*MM/i.exec(a.gun.name);
  if (a.gun) out.push(cal ? `${cal[1]} mm cannon` : 'cannon');
  return (out.length ? out : ['Unarmed']).map((l) => `<span>${l}</span>`).join('');
}

export class Menu {
  constructor(root, settings, { onFly, onChange, sound }) {
    this.root = root;
    this.s = settings;
    this.onFly = onFly;
    this.onChange = onChange;
    this.sound = sound;
    this.step = 0;
    const base = import.meta.env.BASE_URL;
    const wings = (c) => `${base}sprites/paf_pilot_wings_${c}.png`;
    this.wingsSrc = wings;
    root.innerHTML = `
      <div class="menu-wrap sheet full">
        <div class="dhead"><span>PAKISTAN AIR FORCE</span><span class="mform"></span><span>RESTRICTED</span></div>
        <div class="mbody">
          <h2 class="steptitle"></h2>
          <section class="page" data-step="pilot">
            <input class="pname" maxlength="16" placeholder="YOUR NAME" spellcheck="false" autocomplete="off" />
            <div class="nameplate mplate"><div class="rank"></div><img class="wings" src="${wings('white')}" alt="" /><div class="tagname"></div></div>
          </section>
          <section class="page" data-step="track">
            <div class="mcards tracks">${TRACKS.map((t) => `
              <button class="mcard" data-v="${t.id}"><div class="micon">${ICON[t.id]}</div><b>${t.label}</b><small>${t.note}</small></button>`).join('')}
            </div>
            <button class="ghost chpilot">Change pilot</button>
          </section>
          <section class="page" data-step="mission">
            <div class="mcards missions">${MISSIONS.map((m) => `
              <button class="mcard" data-v="${m.id}"><div class="micon">${ICON[m.id] || ICON.missions}</div><b>${m.name}</b><small>${m.ready ? m.note : 'COMING SOON'}</small></button>`).join('')}
            </div>
          </section>
          <section class="page" data-step="lesson">
            <div class="mcards lessons">${TUTORIAL.lessons.map((l, i) => `
              <button class="mcard" data-v="${l.id}"><div class="lnum">${i + 1}</div><b>${l.name}</b><small>${l.note}</small><span class="ldone">DONE</span></button>`).join('')}
            </div>
          </section>
          <section class="page" data-step="era">
            <div class="mcards eras">${ERAS.map((e) => `
              <button class="mcard" data-v="${e.id}"><div class="micon">${ICON[e.id]}</div><b>${e.label}</b><small>${e.note}</small></button>`).join('')}
            </div>
          </section>
          <section class="page" data-step="mode">
            <div class="mcards">${MODES.map((m) => `
              <button class="mcard" data-v="${m.id}"><div class="micon">${ICON[m.id]}</div><b>${m.label}</b><small>${m.note}</small></button>`).join('')}
            </div>
          </section>
          <section class="page" data-step="aircraft">
            <div class="mcards acs">${AIRCRAFT.map((a) => `
              <button class="mcard accard${a.unlock ? ' bonus' : ''}" data-id="${a.id}">
                ${a.unlock ? `<span class="acbonus">BONUS</span><small class="aclock">${LOCK}${esc(a.unlock.note)}</small>` : ''}
                <div class="acimg"><img src="${base}sprites/${a.cardSprite || a.sprite}.png" alt="" />${[a.elevatorSprite, a.canardSprite].filter(Boolean).map((l) => `<img src="${base}sprites/${l}.png" alt="" />`).join('')}</div>
                <b>${a.name}</b>
                <span class="acrole">${a.role}</span>
                <small class="acwpn">${armament(a)}</small>
                <small class="achome">${PIN}${BASES[a.homeBase] ? baseOf(a.homeBase, eraOf(a)).name : ''}</small>
              </button>`).join('')}
            </div>
          </section>
          <section class="page" data-step="skin"><div class="mcards acs skins"></div></section>
          <section class="page" data-step="dest"><div class="mcards dest"></div></section>
          <section class="page" data-step="opponent">
            <div class="mcards">${OPPONENTS.map((o) => `
              <button class="mcard opcard" data-id="${o.id}">
                <div class="acimg"><img src="${base}sprites/${o.sprite}.png" alt="" /></div>
                <b>${o.name}</b>
                <span class="acrole diff"></span>
              </button>`).join('')}
            </div>
          </section>
        </div>
        <footer class="mfoot">
          <button class="ghost back">Back <kbd>Esc</kbd></button>
          <button class="fly next">Next <kbd>Enter</kbd></button>
        </footer>
      </div>`;
    const name = $('.pname', root);
    name.value = settings.name;
    name.addEventListener('input', () => {
      // Refuse what wouldn't fit on the wings tag.
      const fit = fitName(name.value);
      if (fit !== name.value) { const p = Math.min(name.selectionStart ?? fit.length, fit.length); name.value = fit; name.setSelectionRange(p, p); this.flashFull(); }
      this.s.name = name.value; saveSettings(this.s); this.refresh();
    });
    for (const b of root.querySelectorAll('.accard')) b.addEventListener('click', () => { if (!b.disabled) this.pick('aircraft', b.dataset.id); });
    for (const b of root.querySelectorAll('.opcard')) b.addEventListener('click', () => this.pick('opponent', b.dataset.id));
    for (const [sel, key] of [['.eras .mcard', 'era'], ['[data-step="mode"] .mcard', 'mode'], ['.tracks .mcard', 'track'], ['.missions .mcard', 'mission'], ['.lessons .mcard', 'lesson']]) {
      for (const b of root.querySelectorAll(sel)) b.addEventListener('click', () => { if (!b.disabled) this.pick(key, b.dataset.v); });
    }
    // Route boxes depend on the aircraft's home base: rebuilt in refresh().
    $('.mcards.dest', root).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) this.pick('dest', b.dataset.v); });
    $('.mcards.skins', root).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) this.pick('skin', b.dataset.v); });
    // Double click / second tap on the chosen box = next.
    root.addEventListener('dblclick', (e) => { if (e.target.closest('.mcard')) this.next(); });
    $('.next', root).addEventListener('click', () => this.next());
    $('.chpilot', root).addEventListener('click', () => { this.askName = true; this.goId('pilot'); });
    this.askName = !this.named(); // the name page: first time only (or CHANGE PILOT)
    $('.back', root).addEventListener('click', () => this.back());
    this.keyHandler = (e) => {
      if (!this.root.classList.contains('show')) return;
      if (e.code === 'Enter') { e.preventDefault(); this.next(); }
      else if (e.code === 'Escape') { e.preventDefault(); this.back(); }
      else if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault(); this.cycle(e.code === 'ArrowRight' ? 1 : -1);
      }
    };
    addEventListener('keydown', this.keyHandler);
    this.refresh();
  }

  // Name too long: the box shakes and says FULL for a moment.
  flashFull() {
    const n = $('.pname', this.root);
    n.classList.remove('full'); void n.offsetWidth; n.classList.add('full');
  }

  // Steps that apply: destination for a ferry flight, opponent for air to air.
  // Paint scheme only for aircraft that have more than one (skins in src/data/aircraft.js).
  steps() {
    const free = this.track() === 'free', tut = this.track() === 'tutorial';
    const ready = !tut && (free || this.mission().ready);
    return STEPS.filter((st) => ({
      pilot: this.askName,
      track: true,
      era: free, mode: free,
      mission: !free && !tut,
      lesson: tut,
      aircraft: ready,
      skin: ready && !!this.ac()?.skins,
      dest: (free && this.s.mode === 'ferry') || (!free && !tut && !!this.mission().dest),
      opponent: free && this.s.mode === 'dogfight',
    })[st.id]);
  }
  track() { return this.s.track === 'missions' || this.s.track === 'tutorial' ? this.s.track : 'free'; }
  mission() { return missionById(this.s.mission); }
  goId(id) { this.go(Math.max(0, this.steps().findIndex((x) => x.id === id))); }
  current() { return this.steps()[Math.min(this.step, this.steps().length - 1)]; }
  named() { return !!(this.s.name || '').trim(); }

  go(i) {
    this.step = Math.max(0, Math.min(i, this.steps().length - 1));
    this.sound.click();
    this.refresh();
    if (this.current().id === 'pilot') setTimeout(() => $('.pname', this.root).focus(), 0);
  }
  next() {
    if (this.current().id === 'pilot') {
      if (!this.named()) { $('.pname', this.root).focus(); return; }
      this.askName = false;
      // First time here: straight to the tutorial (owner 2026-12-04).
      if (!this.s.tutorialSeen) { this.s.tutorialSeen = true; this.s.track = 'tutorial'; saveSettings(this.s); this.goId('lesson'); return; }
      this.goId('track'); return;
    }
    if (this.step >= this.steps().length - 1) { if (this.track() !== 'missions' || this.mission().ready) this.fly(); return; }
    this.go(this.step + 1);
  }
  back() { if (this.step > 0) this.go(this.step - 1); }

  // Aircraft of the chosen era that can fly the chosen mission.
  era() { return ERA_IDS.includes(this.s.era) ? this.s.era : 'modern'; }
  fleet() {
    if (this.track() === 'missions') return AIRCRAFT.filter((a) => this.mission().aircraft.includes(a.id));
    // Tutorial: the lessons fly their own jet; the saved choice is left alone.
    return AIRCRAFT.filter((a) => eraOf(a) === this.era() && modeOk(this.s.mode, a) && isUnlocked(a, this.s));
  }
  // Missions some aircraft of the chosen era can fly (Sherdils: modern day only).
  modes() { return MODES.filter((m) => AIRCRAFT.some((a) => eraOf(a) === this.era() && modeOk(m.id, a))); }
  fixMode() { if (!this.modes().some((m) => m.id === this.s.mode)) this.s.mode = 'ferry'; }
  usable(a) { return !!a && this.fleet().includes(a); }

  // Left / right on a choice page.
  cycle(dir) {
    const id = this.current().id;
    let opts;
    if (id === 'aircraft') opts = this.fleet().map((a) => a.id);
    else if (id === 'mode') opts = this.modes().map((m) => m.id);
    else if (id === 'era') opts = ERAS.map((e) => e.id);
    else if (id === 'dest') opts = this.routes().map((r) => r.id);
    else if (id === 'opponent') opts = opponentsOf(this.era()).map((o) => o.id);
    else if (id === 'track') opts = TRACKS.map((t) => t.id);
    else if (id === 'mission') opts = MISSIONS.map((m) => m.id);
    else if (id === 'lesson') opts = TUTORIAL.lessons.map((l) => l.id);
    else if (id === 'skin') opts = this.ac().skins.map((k) => k.id);
    else return;
    const i = opts.indexOf(this.s[id]);
    this.pick(id, opts[(i + dir + opts.length) % opts.length]);
  }

  ac() { return AIRCRAFT.find((x) => x.id === this.s.aircraft); }

  // Ferry routes from the selected aircraft's home base.
  routes() { return routesFrom(this.ac().homeBase, this.era()); }

  // The chosen paint scheme of the selected aircraft (remembered per aircraft), or null.
  skinId() {
    const a = this.ac();
    if (!a?.skins) return null;
    const id = this.s.skins?.[a.id];
    return a.skins.some((k) => k.id === id) ? id : a.skins[0].id;
  }

  pick(key, v) {
    if (key === 'skin') { this.s.skins = { ...this.s.skins, [this.ac().id]: v }; this.s.skin = v; this.changed(true); return; }
    this.s[key] = v;
    this.fixMode();
    let visual = key === 'aircraft' || key === 'time';
    // Era and mission come first: keep the aircraft one of that era that can fly it.
    if (!this.usable(this.ac())) { this.s.aircraft = this.fleet()[0].id; visual = true; }
    this.changed(visual);
  }

  fly() {
    this.sound.click();
    const t = this.track();
    if (t === 'tutorial') { this.s.tutorialSeen = true; saveSettings(this.s); }
    this.onFly({ ...this.s, mode: t === 'missions' ? this.mission().id : t === 'tutorial' ? 'tutorial' : this.s.mode, lesson: lessonById(this.s.lesson).id });
  }

  changed(visual) {
    this.sound.click();
    if (!this.usable(this.ac())) this.s.aircraft = this.fleet()[0].id;
    this.fixDest();
    saveSettings(this.s);
    this.refresh();
    if (visual) this.onChange(this.s);
  }

  // Keep the route valid for the current home base (default: the near one).
  fixDest() {
    const routes = this.routes();
    if (!routes.some((r) => r.id === this.s.dest)) this.s.dest = routes[0].id;
  }

  refresh() {
    this.fixMode();
    if (!this.usable(this.ac())) this.s.aircraft = this.fleet()[0].id;
    this.fixDest();
    this.s.skin = this.skinId();
    const s = this.s;
    const r = this.root;
    const steps = this.steps();
    const cur = this.current();
    const a = this.ac();
    for (const p of r.querySelectorAll('.page')) p.classList.toggle('on', p.dataset.step === cur.id);
    $('.steptitle', r).textContent = cur.title;
    $('.mform', r).textContent = `FORM ${String(this.step + 1).padStart(2, '0')} / ${String(steps.length).padStart(2, '0')}`;
    for (const b of r.querySelectorAll('.tracks .mcard')) b.classList.toggle('sel', b.dataset.v === this.track());
    const done = s.tutDone || [];
    for (const b of r.querySelectorAll('.lessons .mcard')) { b.classList.toggle('sel', b.dataset.v === lessonById(s.lesson).id); b.classList.toggle('done', done.includes(b.dataset.v)); }
    for (const b of r.querySelectorAll('.missions .mcard')) { b.classList.toggle('sel', b.dataset.v === this.mission().id); b.classList.toggle('soon', !missionById(b.dataset.v).ready); }
    const name = (s.name || '').trim().toUpperCase();
    // Name page: the wings appear once there is a name.
    const np = $('[data-step="pilot"] .mplate', r);
    np.classList.toggle('on', !!name);
    $('.tagname', np).textContent = name;
    for (const b of r.querySelectorAll('.eras .mcard')) b.classList.toggle('sel', b.dataset.v === this.era());
    const modes = this.modes().map((m) => m.id);
    for (const b of r.querySelectorAll('[data-step="mode"] .mcard')) { b.classList.toggle('sel', b.dataset.v === s.mode); b.hidden = !modes.includes(b.dataset.v); }
    // Missions (owner 2026-12-04): every jet of the mission's era is listed, the ones that
    // can't fly it greyed out.
    const mis = this.track() === 'missions' ? this.mission().aircraft : null;
    const misEras = mis && new Set(AIRCRAFT.filter((x) => mis.includes(x.id)).map(eraOf));
    for (const b of r.querySelectorAll('.accard[data-id]')) {
      // Every jet is listed; the ones that don't fly this mission are greyed out.
      const acd = AIRCRAFT.find((x) => x.id === b.dataset.id);
      b.hidden = mis ? !misEras.has(eraOf(acd)) : eraOf(acd) !== this.era(); // only the chosen era's aircraft
      const locked = !isUnlocked(acd, s);
      b.classList.toggle('locked', locked);
      b.disabled = locked || (mis ? !mis.includes(acd.id) : !modeOk(s.mode, acd));
      const wl = armament(acd, mis ? 'dogfight' : s.mode);
      if (b._wpn !== wl) { b._wpn = wl; b.querySelector('.acwpn').innerHTML = wl; }
      b.classList.toggle('sel', b.dataset.id === s.aircraft);
    }
    // Opponents of the chosen era only, with that era's difficulty (the MiG-21 is HARD in 1965).
    const ops = opponentsOf(this.era());
    if (!ops.some((o) => o.id === s.opponent)) s.opponent = ops[0].id;
    for (const b of r.querySelectorAll('.opcard')) {
      const o = ops.find((x) => x.id === b.dataset.id);
      b.hidden = !o;
      if (o) {
        const d = b.querySelector('.diff');
        d.textContent = o.difficulty; d.className = `acrole diff ${o.difficulty.toLowerCase()}`;
        b.style.order = ops.indexOf(o);
      }
      b.classList.toggle('sel', b.dataset.id === s.opponent);
    }
    const routes = this.routes();
    const rk = routes.map((x) => x.id).join() + this.era();
    if (this.routeKey !== rk) {
      this.routeKey = rk;
      $('.mcards.dest', r).innerHTML = routes.map((x) => `<button class="mcard" data-v="${x.id}"><div class="micon">${ICON.ferry}</div><b>${baseOf(x.id, this.era()).name}</b><small>${x.km} km</small></button>`).join('');
    }
    for (const b of r.querySelectorAll('.mcards.dest .mcard')) b.classList.toggle('sel', b.dataset.v === s.dest);
    // Paint schemes of the selected aircraft: its picture in each.
    if (this.skinKey !== a.id) {
      this.skinKey = a.id;
      const base = import.meta.env.BASE_URL;
      $('.mcards.skins', r).innerHTML = (a.skins || []).map((k) => {
        const d = withSkin(a, k.id);
        const layers = [d.sprite, d.elevatorSprite, d.canardSprite].filter(Boolean).map((l) => `<img src="${base}sprites/${l}.png" alt="" />`).join('');
        return `<button class="mcard accard" data-v="${k.id}"><div class="acimg">${layers}</div><b>${k.name}</b></button>`;
      }).join('');
    }
    for (const b of r.querySelectorAll('.mcards.skins .mcard')) b.classList.toggle('sel', b.dataset.v === s.skin);
    const last = this.step >= steps.length - 1;
    const nx = $('.next', r);
    const soon = cur.id === 'mission' && !this.mission().ready;
    nx.innerHTML = soon ? 'Coming soon' : last ? 'FLY <kbd>Enter</kbd>' : 'Next <kbd>Enter</kbd>';
    nx.classList.toggle('go', last && !soon);
    nx.disabled = (cur.id === 'pilot' && !name) || soon;
    $('.back', r).style.visibility = this.step > 0 ? 'visible' : 'hidden';
  }

  show() {
    // A saved name from before the limit: trim it to the tag (fonts are loaded by now).
    const fit = fitName(this.s.name || '');
    if (fit !== this.s.name) { this.s.name = fit; $('.pname', this.root).value = fit; saveSettings(this.s); }
    this.askName = this.askName || !this.named();
    this.root.classList.add('show');
    this.refresh();
    if (this.current().id === 'pilot') setTimeout(() => $('.pname', this.root).focus(), 0);
  }
  hide() { this.root.classList.remove('show'); }
}

export class Pause {
  // Pause menu (owner 2026-11-21: simpler): three big buttons, one volume slider with a
  // mute button, graphics Low / Medium / High, and the controls behind a button.
  constructor(root, settings, { onResume, onRestart, onMenu, onVolume, onQuality }) {
    this.root = root;
    root.innerHTML = `
      <div class="modal debrief pausebox">
        <div class="dhead"><span>PAKISTAN AIR FORCE</span><span>PAUSED</span></div>
        <div class="pbtns">
          <button class="resume">Resume <kbd>Esc</kbd></button>
          <button class="restart">Restart <kbd>R</kbd></button>
          <button class="tomenu">Main menu</button>
        </div>
        <div class="psets">
          <div class="pset"><span>Volume</span>
            <div class="pvol"><button class="pmute" aria-label="Mute"></button><input type="range" min="0" max="100" class="pvolr" value="${Math.round(settings.vol.master * 100)}"></div>
          </div>
          <div class="pset"><span>Graphics</span>
            <div class="pseg">${[['low', 'Low'], ['medium', 'Medium'], ['high', 'High']].map(([v, t]) => `<button data-q="${v}">${t}</button>`).join('')}</div>
          </div>
        </div>
        <button class="pkeysbtn">Controls</button>
        <div class="klist">${KEY_HELP.map(([k, t]) => `<div><kbd>${k}</kbd><span>${t}</span></div>`).join('')}</div>
      </div>`;
    $('.resume', root).onclick = onResume;
    $('.restart', root).onclick = onRestart;
    $('.tomenu', root).onclick = onMenu;
    const vol = $('.pvolr', root), mute = $('.pmute', root);
    let before = settings.vol.master || 0.8;
    const showMute = () => { const off = +vol.value === 0; mute.classList.toggle('off', off); mute.textContent = off ? 'OFF' : 'ON'; };
    vol.oninput = () => { onVolume('master', vol.value / 100); showMute(); };
    mute.onclick = () => {
      if (+vol.value > 0) { before = vol.value / 100; vol.value = 0; } else vol.value = Math.round((before || 0.8) * 100);
      vol.oninput();
    };
    showMute();
    const seg = root.querySelectorAll('.pseg button');
    const showQ = (q) => { for (const b of seg) b.classList.toggle('sel', b.dataset.q === q); };
    for (const b of seg) b.onclick = () => { onQuality(b.dataset.q); showQ(b.dataset.q); };
    showQ(settings.quality);
    $('.pkeysbtn', root).onclick = () => root.querySelector('.pausebox').classList.toggle('showkeys');
  }
  show() { this.root.classList.add('show'); }
  hide() { this.root.classList.remove('show'); this.root.querySelector('.pausebox').classList.remove('showkeys'); }
  get open() { return this.root.classList.contains('show'); }
}

// Pre-flight pop-up in the debrief's style: the briefing. Enter = start, Esc = back
// to the menu. The flight waits. (Owner 2026-11-20: no pilot's-notes pages before it.)
export class Briefing {
  constructor(root, { onStart, onMenu, onTime }) {
    this.root = root;
    this.onStart = onStart;
    this.onMenu = onMenu;
    this.onTime = onTime;
    this.shownAt = 0;
  }

  show(f, opts) {
    this.f = f;
    this.opts = opts;
    this.renderBrief();
    this.shownAt = performance.now();
    this.root.classList.add('show');
  }

  next() { this.onStart(); }

  // The briefing (owner 2026-12-04: "just tell them what they have to do"): the mission's
  // name and its orders, a line each, and the time of day, which is chosen here (owner:
  // "make it clear there's an option to change it"): four boxes, click or left / right.
  renderBrief() {
    const f = this.f, opts = this.opts;
    const dep = f.bases[0];
    const n = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
    let head, orders;
    if (f.lesson) {
      head = `Lesson ${TUTORIAL.lessons.indexOf(f.lesson) + 1}: ${f.lesson.name}`;
      orders = [...f.lesson.brief, 'Do what the text at the top says.'];
    } else if (f.mode === 'display') {
      head = 'Sherdils display';
      orders = ['Fly No. 2, low in the diamond. Stay in the bracket.', 'Do what the big text at the top tells you: pull, push, smoke on, smoke off.'];
    } else if (f.mode === 'vip') {
      const par = f.vip.parS, mm = Math.floor(par / 60), ss = String(Math.round(par % 60)).padStart(2, '0');
      head = 'VIP flight';
      orders = [`The Air Marshal is on board. Fly him from ${dep.short} to ${f.dest.short}, ${(f.dest.x / 1000).toFixed(1)} km.`,
        'Smooth: tap the keys, no steep climbs or dives, ease the power, brake gently.',
        'Keep the comfort bar (right) full. Land softly.', `Target time ${mm}:${ss}.`];
    } else if (f.mode === 'sea') {
      const C = f.rescue, mm = Math.floor(C.leftNow / 60), ss = String(Math.floor(C.leftNow % 60)).padStart(2, '0');
      head = 'Sea rescue';
      orders = [`A pilot ejected over the sea and is in a life raft, ${((C.pilotX - dep.x) / 1000).toFixed(1)} km out from ${dep.short}. Orange smoke marks the spot.`,
        `They can hold on for about ${mm}:${ss}. Get there in time.`,
        'Hover low and steady over the raft. Space lowers the hoist cable.',
        'Hold steady while the pilot is winched up.', `Then fly on to ${f.dest.short} and land on her stern deck: it rises and falls with the swell.`];
    } else if (f.mode === 'scramble') {
      const ft = Math.round(SCRAMBLE.tanker.altM * 3.281 / 100) * 100;
      head = 'Scramble';
      orders = ['Siren: run to your jet (→) and climb in.', 'Start up (E), take off.', `Shoot down the ${f.df.opp.name}.`,
        `Refuel from the IL-78 at ${ft.toLocaleString('en')} ft: ease in, hold steady.`, 'Shoot down the second bandit, then land where you are sent.'];
    } else if (f.mode === 'dogfight') {
      const df = f.df;
      head = 'Air to air';
      orders = [`Take off from ${dep.short}.`, `Shoot down ${n(df.total, df.opp.name)}.`, 'Then land at the base you are sent to.'];
    } else if (f.heliAttack) {
      head = 'Helicopter attack';
      orders = [`Start up and lift off from ${dep.short}.`,
        'Stage 1: an armour column is coming down the road. Destroy it. It has an AA gun with it.',
        'Stage 2: their camp in the hills behind. Hide behind the ridges: AA guns can\'t see through them.',
        'V fires the 23 mm gun (hold). Space fires a missile once the target is locked.',
        `Then land on the pad at the ${f.dest.name.toLowerCase()} ahead.`];
    } else if (f.mode === 'strike') {
      const sams = f.defences.filter((t) => t.role === 'sam').length;
      head = 'Air to ground';
      orders = [`Take off from ${dep.short}.`, `Destroy ${n(f.objectives.length, 'target')}${sams ? `. Watch for ${n(sams, 'SAM site')}` : ''}.`, 'Then land at the base you are sent to.'];
      if (f.data.rocket) orders.splice(2, 0, 'Rockets: fly low (about 500 ft), nose a touch down; when the reticle on the ground turns green, Space.');
    } else {
      head = 'Ferry flight';
      orders = [`Take off from ${dep.short}.`, `Fly to ${f.dest.short} and land there.`];
    }
    this.root.innerHTML = `
      <div class="modal debrief brief ${!f.lesson && (f.mode === 'strike' || f.mode === 'dogfight' || f.mode === 'scramble' || f.mode === 'sea') ? 'warn' : 'ok'}">
        <div class="dhead"><span>PAKISTAN AIR FORCE</span><span>BRIEFING</span></div>
        <div class="stamp"><div class="shead">${esc(head.toUpperCase())}</div></div>
        <ol class="orders">${orders.map((o) => `<li>${esc(o)}</li>`).join('')}</ol>
        <div class="btime" ${f.lesson ? 'hidden' : ''}>
          <div class="btlab">TIME OF DAY <small>click or <kbd>&larr;</kbd> <kbd>&rarr;</kbd> to change</small></div>
          <div class="btopts">${Object.entries(TIMES).map(([k, t]) => `<button data-t="${k}" class="${k === opts.time ? 'sel' : ''}"><span class="micon">${TIME_ICON[k] || ''}</span>${esc(t.label)}</button>`).join('')}</div>
        </div>
        <div class="dfoot">
          <div class="mbtns">
            <button class="go">Start <kbd>Enter</kbd></button>
            <button class="tomenu ghost">Back <kbd>Esc</kbd></button>
          </div>
        </div>
      </div>`;
    $('.go', this.root).onclick = () => this.onStart();
    $('.tomenu', this.root).onclick = () => this.onMenu();
    for (const b of this.root.querySelectorAll('.btopts button')) b.onclick = () => this.setTime(b.dataset.t);
  }

  // Time of day: left / right steps through them; the world is rebuilt behind the briefing.
  cycleTime(dir) {
    if (this.f?.lesson) return; // tutorial: always day
    const ks = Object.keys(TIMES);
    this.setTime(ks[(ks.indexOf(this.opts.time) + dir + ks.length) % ks.length]);
  }
  setTime(t) {
    if (t === this.opts.time) return;
    this.opts.time = t;
    for (const b of this.root.querySelectorAll('.btopts button')) b.classList.toggle('sel', b.dataset.t === t);
    this.onTime(t);
  }

  // Ignore the Enter that opened it (menu FLY / Fly again fire on the same key press).
  get fresh() { return performance.now() - this.shownAt < 300; }
  hide() { this.root.classList.remove('show'); }
  get open() { return this.root.classList.contains('show'); }
}

export class Result {
  constructor(root, { onRetry, onMenu }) {
    this.root = root;
    this.onRetry = onRetry;
    this.onMenu = onMenu;
  }
  show(r, opts, newBest, best) {
    const a = r.tutorial ? AIRCRAFT.find((x) => x.id === r.tutorial.aircraft) : withSkin(AIRCRAFT.find((x) => x.id === opts.aircraft) || AIRCRAFT[0], opts.skin);
    const pilot = `${a.rank} ${(opts.name || 'Shaheen').toUpperCase()}`;
    const strike = r.mode === 'strike';
    const crash = r.grade === 'CRASH';
    const wrongBase = r.grade === 'WRONG BASE';
    const mm = Math.floor(r.timeS / 60), ss = Math.floor(r.timeS % 60);
    // Headline stamp: what happened to the mission (strike) or the delivery (ferry).
    let head, sub = '', tone;
    const shot = crash && r.reasons.some((x) => x.startsWith('Shot down'));
    const scr = r.mode === 'scramble';
    const vip = r.mode === 'vip' ? r.vip : null;
    const tut = r.tutorial;
    const nextL = tut && tut.complete ? nextLesson(tut.id) : null;
    const air = r.mode === 'dogfight' || scr;
    const show = r.mode === 'display';
    const cs = r.rescue;
    const failed = r.grade === 'FAILED';
    if (cs) {
      if (crash) { head = 'MISSION FAILED'; sub = 'AIRCRAFT LOST'; tone = 'bad'; }
      else if (failed) { head = 'MISSION FAILED'; sub = r.reasons[0]?.startsWith('Too late') ? 'TOO LATE FOR THE PILOT' : 'PILOT NOT RESCUED'; tone = 'bad'; }
      else if (cs.rescued) { head = 'MISSION SUCCESSFUL'; sub = 'PILOT RESCUED'; tone = 'ok'; }
      else { head = 'MISSION FAILED'; sub = 'PILOT LEFT BEHIND'; tone = 'bad'; }
    } else if (tut) {
      if (tut.complete) { head = 'LESSON COMPLETE'; sub = nextL ? `NEXT: ${nextL.name.toUpperCase()}` : 'TUTORIAL DONE · READY FOR THE REAL THING'; tone = 'ok'; }
      else { head = 'TRY AGAIN'; sub = crash ? 'AIRCRAFT LOST' : 'LESSON NOT FINISHED'; tone = 'bad'; }
    } else if (vip) {
      if (crash) { head = 'AIRCRAFT LOST'; sub = 'WITH THE AIR MARSHAL ON BOARD'; tone = 'bad'; }
      else { head = 'VIP FLIGHT COMPLETE'; sub = vip.title; tone = vip.comfort >= 85 ? 'ok' : vip.comfort >= 50 ? 'warn' : 'bad'; }
    } else if (show) {
      if (crash) { head = 'DISPLAY ABANDONED'; sub = r.reasons[0]?.startsWith('Mid-air') ? 'MID-AIR COLLISION' : 'AIRCRAFT LOST'; tone = 'bad'; }
      else { head = r.title; sub = `AVERAGE ${r.display.average}%`; tone = r.display.average >= 75 ? 'ok' : r.display.average >= 55 ? 'warn' : 'bad'; }
    } else if (air) {
      const { kills, total } = r.dogfight;
      if (crash) { head = 'MISSION FAILED'; sub = shot ? (r.ejected ? 'SHOT DOWN · PILOT EJECTED' : 'SHOT DOWN · PILOT LOST') : r.ejected ? 'AIRCRAFT LOST · PILOT EJECTED' : 'AIRCRAFT LOST'; tone = 'bad'; }
      else if (kills === total) { head = 'MISSION SUCCESSFUL'; sub = 'ALL BANDITS DESTROYED'; tone = 'ok'; }
      else if (kills > 0) { head = 'PARTIAL SUCCESS'; sub = `${total - kills} BANDIT${total - kills > 1 ? 'S' : ''} GOT AWAY`; tone = 'warn'; }
      else { head = 'MISSION FAILED'; sub = 'NO KILLS'; tone = 'bad'; }
    } else if (strike) {
      const { hit, total } = r.targets;
      if (crash) { head = 'MISSION FAILED'; sub = shot ? (r.ejected ? 'SHOT DOWN · PILOT EJECTED' : 'SHOT DOWN · PILOT LOST') : r.ejected ? 'AIRCRAFT LOST · PILOT EJECTED' : 'AIRCRAFT LOST'; tone = 'bad'; }
      else if (hit === total) { head = 'MISSION SUCCESSFUL'; sub = 'ALL TARGETS DESTROYED'; tone = 'ok'; }
      else if (hit > 0) { head = 'PARTIAL SUCCESS'; sub = `${total - hit} TARGET${total - hit > 1 ? 'S' : ''} SURVIVED`; tone = 'warn'; }
      else { head = 'MISSION FAILED'; sub = 'NO TARGETS DESTROYED'; tone = 'bad'; }
    } else if (crash) { head = 'AIRCRAFT LOST'; sub = 'FERRY FLIGHT NOT COMPLETED'; tone = 'bad'; }
    else if (wrongBase) { head = 'WRONG BASE'; sub = 'AIRCRAFT NOT DELIVERED'; tone = 'warn'; }
    else { head = 'FERRY FLIGHT COMPLETE'; sub = `AIRCRAFT DELIVERED TO ${r.dest.toUpperCase()}`; tone = 'ok'; }
    const landing = crash ? 'CRASHED' : wrongBase ? 'WRONG BASE' : `${r.grade}${r.fpm ? ` · ${Math.round(r.fpm)} FPM` : ''}`;
    const row = (k, v, cls = '') => `<div class="drow ${cls}"><span>${k}</span><i></i><b>${esc(v)}</b></div>`;
    const dfr = r.dogfight;
    const ds = r.display;
    const pctCls = (p) => (p >= 90 ? 'ok' : p >= 60 ? '' : p >= 40 ? 'warn' : 'bad');
    // Debrief (owner 2026-12-04: simplify, no rounds fired etc.): the outcome rows only.
    const recovery = row(air || strike || cs ? 'RECOVERY' : 'LANDING', (air || strike || cs) && !crash ? `${r.dest.toUpperCase()} · ${landing}` : landing, crash ? 'bad' : '');
    const rows = tut ? [
      row('LESSON', tut.name.toUpperCase()),
      row('STEPS DONE', `${tut.complete ? tut.count : tut.step - 1} / ${tut.count}`, tut.complete ? 'ok' : 'warn'),
    ].join('') : show ? [
      ...ds.figures.map((x) => row(x.name.toUpperCase(), `${x.pct}%`, pctCls(x.pct))),
      ds.figures.length < ds.count && row('NOT FLOWN', `${ds.count - ds.figures.length} FIGURE${ds.count - ds.figures.length > 1 ? 'S' : ''}`, 'bad'),
    ].filter(Boolean).join('') : vip ? [
      row('ROUTE', `${r.from} > ${r.dest}`.toUpperCase()),
      row('VIP COMFORT', `${vip.comfort}%`, pctCls(vip.comfort)),
      row('TIME', `${mm}:${String(ss).padStart(2, '0')} · TARGET ${Math.floor(vip.parS / 60)}:${String(Math.round(vip.parS % 60)).padStart(2, '0')}`, crash ? '' : r.timeS <= vip.parS ? 'ok' : 'warn'),
      recovery,
    ].join('') : cs ? [
      row('PILOT', cs.rescued ? 'RESCUED' : 'NOT RESCUED', cs.rescued ? 'ok' : 'bad'),
      cs.rescued && row('TIME TO SPARE', `${Math.floor(cs.leftS / 60)}:${String(Math.floor(cs.leftS % 60)).padStart(2, '0')}`, cs.leftS >= 60 ? 'ok' : 'warn'),
      cs.rescued && row('STEADY ON THE WINCH', `${cs.steadyPct}%`, pctCls(cs.steadyPct)),
      !failed && recovery,
    ].filter(Boolean).join('') : scr ? [
      row('SCRAMBLE TIME', r.scramble.scrambleS == null ? 'NOT AIRBORNE' : `${Math.round(r.scramble.scrambleS)} S`, r.scramble.scrambleS == null ? 'bad' : r.scramble.scrambleS <= SCRAMBLE.goodS ? 'ok' : 'warn'),
      row('BANDITS DESTROYED', `${dfr.kills} / ${dfr.total}`, dfr.kills === dfr.total ? 'ok' : dfr.kills ? 'warn' : 'bad'),
      row('AIR-TO-AIR REFUEL', r.scramble.refuelled ? 'DONE' : 'NOT DONE', r.scramble.refuelled ? 'ok' : 'bad'),
      recovery,
    ].join('') : air ? [
      row('BANDITS DESTROYED', `${dfr.kills} / ${dfr.total}`, dfr.kills === dfr.total ? 'ok' : dfr.kills ? 'warn' : 'bad'),
      recovery,
    ].join('') : strike ? [
      row('TARGETS DESTROYED', `${r.targets.hit} / ${r.targets.total}`, r.targets.hit === r.targets.total ? 'ok' : r.targets.hit ? 'warn' : 'bad'),
      recovery,
    ].join('') : [
      row('ROUTE', `${r.from} > ${r.dest}`.toUpperCase()),
      recovery,
    ].join('');
    if (tut?.wings) { this.showWings(opts, r.unlocked); return; }
    this.root.innerHTML = `
      <div class="modal debrief ${tone}">
        <div class="dhead"><span>PAKISTAN AIR FORCE</span><span>${tut ? 'TUTORIAL' : show ? 'DISPLAY REPORT' : vip ? 'VIP FLIGHT REPORT' : strike || air || cs ? 'MISSION DEBRIEF' : 'FERRY FLIGHT REPORT'}</span></div>
        <div class="dmeta">${esc(`${pilot} · ${a.name} · ${tut ? 'TUTORIAL' : show ? 'SHERDILS' : vip ? 'VIP FLIGHT' : cs ? 'SEA RESCUE' : scr ? 'SCRAMBLE' : air ? 'AIR TO AIR' : r.heliAttack ? 'HELICOPTER ATTACK' : strike ? 'AIR TO GROUND' : 'FERRY'}`.toUpperCase())}</div>
        <div class="stamp"><div class="shead">${head}</div><div class="ssub">${esc(sub)}</div></div>
        <div class="drows">${rows}</div>
        ${r.unlocked?.length ? `<div class="unlockbar">NEW AIRCRAFT UNLOCKED<b>${esc(r.unlocked.join(' · '))}</b><small>FREE FLIGHT · AIR TO AIR</small></div>` : ''}
        ${r.reasons.length ? `<ul class="reasons">${r.reasons.slice(0, 2).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        <div class="dfoot">
          ${tut ? '<div></div>' : `<div class="rscore">SCORE <b>${r.score}</b> ${newBest ? '<span class="nb">NEW BEST</span>' : best ? `<small>BEST ${best}</small>` : ''}</div>`}
          <div class="mbtns">
            <button class="retry">${nextL ? 'Next lesson' : tut ? 'Again' : 'Fly again'} <kbd>Enter</kbd></button>
            <button class="tomenu ghost">Main menu <kbd>Esc</kbd></button>
          </div>
        </div>
      </div>`;
    $('.retry', this.root).onclick = this.onRetry;
    $('.tomenu', this.root).onclick = this.onMenu;
    this.root.classList.add('show');
  }

  // All tutorial lessons done (owner 2026-12-04): the wings, and you're ready for combat.
  showWings(opts, unlocked) {
    const W = TUTORIAL.wings, base = import.meta.env.BASE_URL;
    const name = (opts.name || 'Shaheen').toUpperCase();
    this.root.innerHTML = `
      <div class="modal debrief ok wingsbox">
        <div class="dhead"><span>PAKISTAN AIR FORCE</span><span>TUTORIAL COMPLETE</span></div>
        <div class="wingshead">${esc(W.head)}</div>
        <div class="nameplate wingsplate"><img class="wings" src="${base}sprites/paf_pilot_wings_${W.badge}.png" alt="" /><div class="tagname">${esc(name)}</div></div>
        ${W.lines.map((l) => `<p class="wingsline">${esc(l)}</p>`).join('')}
        ${unlocked?.length ? `<div class="unlockbar">NEW AIRCRAFT UNLOCKED<b>${esc(unlocked.join(' · '))}</b><small>FREE FLIGHT · AIR TO AIR</small></div>` : ''}
        <div class="dfoot">
          <div></div>
          <div class="mbtns">
            <button class="tomenu">Main menu <kbd>Enter</kbd></button>
          </div>
        </div>
      </div>`;
    $('.tomenu', this.root).onclick = this.onMenu;
    this.root.classList.add('show');
  }
  hide() { this.root.classList.remove('show'); }
  get open() { return this.root.classList.contains('show'); }
}
