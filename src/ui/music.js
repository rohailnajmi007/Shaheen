// Background music player (owner 2026-11-22): bottom right, the song's title with play /
// pause and next. Plays its own <audio> element (not through the Web Audio graph), so the
// pause screen (which suspends that graph) does not cut the music; mute (M) silences it.
// Tracks and volumes: MUSIC in src/data/music.js.
import { MUSIC } from '../data/music.js';

const ICON = {
  note: '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.6" fill="currentColor"/><circle cx="17.5" cy="16" r="2.6" fill="currentColor"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M5 5l9 7-9 7zM16 5h3v14h-3z" fill="currentColor"/></svg>',
};

export class MusicPlayer {
  constructor(root) {
    this.root = root;
    this.tracks = MUSIC.tracks;
    this.i = 0;
    this.el = new Audio();
    this.el.preload = 'auto';
    this.el.addEventListener('ended', () => this.next(true));
    // Tracks with a start time begin there (owner: Sher Dil and Jazba from 0:23).
    this.el.addEventListener('loadedmetadata', () => {
      const st = this.tracks[this.i].start || 0;
      if (st > 0 && this.el.currentTime < st && st < this.el.duration) this.el.currentTime = st;
    });
    this.el.addEventListener('error', () => { this.failed = true; this.render(); });
    this.wanted = false;  // the player wants music (play pressed, or the automatic start)
    this.started = false; // it has really played once (the browser let it)
    this.muted = false;
    this.ducked = false;  // the crash song is playing
    this.level = 0;       // current fade level 0..1
    this.scene = 'menu';  // 'menu' (louder) or 'flight' (quieter, in the background)
    this.sceneVol = MUSIC.vol;
    this.sceneTimer = null;
    this.fadeTo = 0;
    this.timer = null;
    if (!this.tracks.length) { root.style.display = 'none'; return; }
    root.innerHTML = `
      <span class="mnote">${ICON.note}</span>
      <span class="mtitle"></span>
      <button class="mbtn mplay" tabindex="-1" aria-label="Play or pause"></button>
      <button class="mbtn mnext" tabindex="-1" aria-label="Next song">${ICON.next}</button>`;
    // Buttons never keep the keyboard focus (Space fires the weapon, not the button).
    for (const b of root.querySelectorAll('button')) b.addEventListener('mousedown', (e) => e.preventDefault());
    root.querySelector('.mplay').addEventListener('click', () => this.toggle());
    root.querySelector('.mnext').addEventListener('click', () => this.next());
    this.era = 'modern';
    this.load(this.list()[0]); // the era's first track: Aasmaan (owner 2026-11-22)
    this.render();
  }

  // The playlist (indexes into tracks): the era's songs, starting with that playlist's
  // first song (MUSIC.firstSong: modern Aasmaan, missions Sher Dil, 1965 its own).
  list() {
    const era = this.era === '1965' ? '1965' : 'modern';
    let l = this.tracks.map((t, i) => ((t.era || 'modern') === era ? i : -1)).filter((i) => i >= 0);
    if (!l.length) l = this.tracks.map((t, i) => i);
    const k = l.findIndex((i) => this.tracks[i].title === MUSIC.firstSong?.[this.era]);
    return k > 0 ? [...l.slice(k), ...l.slice(0, k)] : l;
  }

  // Playlist: 'modern', '1965' (start-screen choice, or the jet being flown) or 'missions'
  // (owner 2026-12-04: the missions start with Sher Dil). A new playlist starts at its first song.
  setEra(era) {
    era = era === '1965' || era === 'missions' ? era : 'modern';
    if (era === this.era) return;
    this.era = era;
    const first = this.list()[0];
    if (first === this.i) return;
    if (!this.wanted || !this.started || this.el.paused) { this.level = 0; this.apply(); this.load(first); if (this.wanted) this.play(); return; }
    this.fade(0, () => { this.load(first); this.play(); });
  }

  // Louder in the menus, briefing and debrief; quieter while flying (same song).
  setScene(scene) {
    if (scene === this.scene) return;
    this.scene = scene;
    const to = scene === 'flight' ? MUSIC.flightVol : MUSIC.vol;
    clearInterval(this.sceneTimer);
    const from = this.sceneVol, t0 = performance.now(), ms = MUSIC.fadeS * 1000;
    this.sceneTimer = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      this.sceneVol = from + (to - from) * k;
      this.apply();
      if (k >= 1) clearInterval(this.sceneTimer);
    }, 40);
  }

  // Start playing (owner 2026-11-22: music must start by itself, no key press needed).
  // Browsers may block sound until the page has had a click / tap / key press, so this is
  // called on page load (works where autoplay is allowed) and again on every click, tap and
  // key until the music is really playing; a blocked try just waits for the next one.
  start() {
    if (!this.tracks.length || this.userPaused) return;
    this.wanted = true;
    if (this.el.paused && !this.pending) this.play();
  }

  load(i) {
    this.i = ((i % this.tracks.length) + this.tracks.length) % this.tracks.length;
    this.failed = false;
    this.el.src = this.tracks[this.i].file;
    this.render();
  }

  play() {
    this.pending = true;
    const p = this.el.play();
    const ok = () => { this.pending = false; this.started = true; this.fade(this.target()); this.render(); };
    if (p && p.then) p.then(ok).catch(() => { this.pending = false; this.render(); /* blocked (no click yet) or missing: retried on the next click / key */ });
    else ok();
    this.render();
  }

  toggle() {
    if (!this.started) { this.userPaused = false; this.start(); return; }
    this.wanted = !this.wanted;
    this.userPaused = !this.wanted; // paused by the player: clicks elsewhere don't restart it
    if (this.wanted) this.play();
    else this.fade(0, () => this.el.pause());
    this.render();
  }

  // Next track (auto: the last one ended, so no fade-out needed).
  next(auto = false) {
    const l = this.list();
    const go = () => { this.load(l[(l.indexOf(this.i) + 1) % l.length]); if (this.wanted) this.play(); };
    if (auto || !this.wanted || this.el.paused) { this.level = 0; this.apply(); go(); } else this.fade(0, go);
  }

  setMuted(m) { this.muted = m; this.apply(); }
  // Crash song on / off: the music makes room for it.
  duck(on) { this.ducked = on; if (this.wanted && !this.el.paused) this.fade(this.target()); }

  // Silent during tutorial lessons (owner 2026-12-04); the song keeps running underneath.
  setQuiet(on) { if (on === !!this.quiet) return; this.quiet = on; if (this.wanted && !this.el.paused) this.fade(this.target()); }
  target() { return this.quiet ? 0 : this.ducked ? MUSIC.duck : 1; }
  apply() { this.el.volume = this.muted ? 0 : Math.max(0, Math.min(1, this.level * this.sceneVol)); }

  fade(to, done) {
    clearInterval(this.timer);
    const from = this.level, t0 = performance.now(), ms = MUSIC.fadeS * 1000;
    this.timer = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      this.level = from + (to - from) * k;
      this.apply();
      if (k >= 1) { clearInterval(this.timer); if (done) done(); }
    }, 40);
  }

  render() {
    if (!this.tracks.length) return;
    const t = this.tracks[this.i];
    this.root.querySelector('.mtitle').textContent = this.failed ? `${t.title} (missing)` : t.title;
    this.root.querySelector('.mplay').innerHTML = this.wanted ? ICON.pause : ICON.play;
    this.root.classList.toggle('on', this.wanted && this.started);
  }
}
