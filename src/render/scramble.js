// Scramble drawing (sim: src/sim/scramble.js, numbers and colours: SCRAMBLE.look in
// src/data/scramble.js): the alert hut, the pilot running to the jet and up the ladder,
// the ground crewman taking the ladder away, and the IL-78 tanker with its hose and basket
// (probe jets) or its boom (F-16s). People and the hut are code-drawn placeholders.
import { images, tinted, makeCanvas, shade } from './assets.js';
import { SCRAMBLE } from '../data/scramble.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const HUT_PX_PER_M = 24; // the hut is drawn once into a canvas at this resolution

// The hut, once (static scenery: never rebuilt per frame). Door and beacon are drawn live.
function buildHut() {
  const S = SCRAMBLE, L = S.look, k = HUT_PX_PER_M;
  const W = S.hutW, H = S.hutH, over = 0.5;
  const c = makeCanvas((W + over * 2) * k, (H + 0.2) * k);
  const x = c.getContext('2d');
  const X = (m) => (m + over) * k, Y = (m) => c.height - m * k;
  x.fillStyle = L.hutWall; x.fillRect(X(0), Y(H - 0.5), W * k, (H - 0.5) * k);
  x.fillStyle = L.hutBase; x.fillRect(X(0), Y(0.7), W * k, 0.7 * k);
  x.fillStyle = L.hutRoof; x.fillRect(X(-over), Y(H), (W + over * 2) * k, 0.55 * k);
  // Window (the pilot sits behind it) left of the door; the door is drawn live.
  const left = S.hutM - W / 2, door = S.doorM - left;
  const w0 = door - 5, w1 = door - 1.4;
  const [sill, top] = L.window;
  x.fillStyle = L.hutWindow; x.fillRect(X(w0), Y(top), (w1 - w0) * k, (top - sill) * k);
  x.strokeStyle = '#e9e4d6'; x.lineWidth = 0.18 * k;
  x.strokeRect(X(w0), Y(top), (w1 - w0) * k, (top - sill) * k);
  x.beginPath(); x.moveTo(X((w0 + w1) / 2), Y(top)); x.lineTo(X((w0 + w1) / 2), Y(sill)); x.stroke();
  // Sign over the window.
  x.fillStyle = '#1d4a2a'; x.fillRect(X(w0), Y(H - 0.65), (w1 - w0) * k, 0.75 * k);
  x.fillStyle = '#f2efe4'; x.font = `600 ${Math.round(0.55 * k)}px "Chakra Petch"`;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('ALERT', X((w0 + w1) / 2), Y(H - 0.65 / 2 - 0.27));
  return { canvas: c, wM: W + over * 2, hM: H + 0.2, over, win: [left + w0, left + w1, sill, top] };
}

// A person (feet at x, y; face +1 right). Angles are from straight down, + = forward.
function drawPerson(ctx, v, x, y, o) {
  const H = o.h, f = o.face, S = v.S;
  const P = (dx, dy) => [v.sx(x + dx * f), v.sy(y + dy)];
  const dir = (a, len) => [Math.sin(a) * len, -Math.cos(a) * len];
  const thigh = 0.25 * H, shin = 0.24 * H, upper = 0.17 * H, fore = 0.16 * H;
  let hip = [0, 0.5 * H], lean = 0;
  const legs = [], arms = [];
  const ph = o.phase || 0;
  if (o.pose === 'sit') {
    hip = [0, 0.28 * H];
    for (let i = 0; i < 2; i++) legs.push([Math.PI / 2, 0.05]);
    for (let i = 0; i < 2; i++) arms.push([0.35, 1.3]);
  } else if (o.pose === 'run') {
    lean = 0.18;
    for (let i = 0; i < 2; i++) {
      const p = ph + i * Math.PI;
      const a = 0.6 * Math.sin(p);
      legs.push([a, a - 0.25 - 1.1 * Math.max(0, Math.cos(p))]);
      const s = -0.65 * Math.sin(p);
      arms.push([s, s + 1.1]);
    }
  } else if (o.pose === 'climb') {
    lean = 0.12;
    for (let i = 0; i < 2; i++) {
      const p = ph + i * Math.PI;
      const a = 0.75 + 0.45 * Math.sin(p);
      legs.push([a, a - 1.5]);
      const s = 2.5 + 0.3 * Math.sin(p + Math.PI);
      arms.push([s, s + 0.25]);
    }
  } else if (o.pose === 'carry') {
    for (let i = 0; i < 2; i++) {
      const p = ph + i * Math.PI;
      const a = 0.4 * Math.sin(p);
      legs.push([a, a - 0.2 - 0.8 * Math.max(0, Math.cos(p))]);
      arms.push([0.9, 1.9]); // both hands up at the ladder
    }
  } else {
    for (let i = 0; i < 2; i++) { legs.push([i ? -0.08 : 0.08, i ? -0.08 : 0.08]); arms.push([0.08, 0.2]); }
  }
  // Feet on the ground (running bob): lift / drop the hip so the lowest foot touches.
  const feet = legs.map(([a, b]) => hip[1] + dir(a, thigh)[1] + dir(b, shin)[1]);
  if (o.pose !== 'sit' && o.pose !== 'climb') hip = [hip[0], hip[1] - Math.min(...feet)];
  const sh = [hip[0] + Math.sin(lean) * 0.31 * H, hip[1] + Math.cos(lean) * 0.31 * H];
  const lw = Math.max(1.5, 0.1 * H * S);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const limb = (from, a, la, b, lb, col, w) => {
    const k = [from[0] + dir(a, la)[0], from[1] + dir(a, la)[1]];
    const e = [k[0] + dir(b, lb)[0], k[1] + dir(b, lb)[1]];
    ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(...P(...from)); ctx.lineTo(...P(...k)); ctx.lineTo(...P(...e)); ctx.stroke();
    return e;
  };
  // Far side first (darker), then the body, then the near side.
  limb(hip, legs[1][0], thigh, legs[1][1], shin, o.far, lw);
  limb(sh, arms[1][0], upper, arms[1][1], fore, o.far, lw * 0.85);
  ctx.strokeStyle = o.suit; ctx.lineWidth = lw * 1.6;
  ctx.beginPath(); ctx.moveTo(...P(...hip)); ctx.lineTo(...P(...sh)); ctx.stroke();
  if (o.vest) { ctx.strokeStyle = o.vest; ctx.lineWidth = lw * 1.65; ctx.beginPath(); ctx.moveTo(...P(hip[0] + (sh[0] - hip[0]) * 0.45, hip[1] + (sh[1] - hip[1]) * 0.45)); ctx.lineTo(...P(...sh)); ctx.stroke(); }
  limb(hip, legs[0][0], thigh, legs[0][1], shin, o.suit, lw);
  limb(sh, arms[0][0], upper, arms[0][1], fore, o.suit, lw * 0.85);
  // Head.
  const hr = 0.075 * H;
  const hc = P(sh[0] + Math.sin(lean) * 0.1 * H, sh[1] + 0.1 * H);
  ctx.fillStyle = o.head;
  ctx.beginPath(); ctx.arc(hc[0], hc[1], hr * S, 0, Math.PI * 2); ctx.fill();
  if (o.visor) {
    ctx.fillStyle = o.visor;
    ctx.beginPath(); ctx.arc(hc[0], hc[1], hr * S * 0.98, f > 0 ? -0.5 : Math.PI - 0.6, f > 0 ? 0.6 : Math.PI + 0.5); ctx.closePath(); ctx.fill();
  }
  if (o.cap) { ctx.fillStyle = o.cap; ctx.fillRect(hc[0] - hr * S * 0.35, hc[1] - hr * S * 0.5, hr * S * 0.7, hr * S); } // ear defenders
}

// A ladder: two rails from (x0, y0) to (x1, y1), rungs every ladderRungM.
function drawLadder(ctx, v, x0, y0, x1, y1, col) {
  const L = SCRAMBLE.look, S = v.S;
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / len * 0.22, ny = (x1 - x0) / len * 0.22;
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.2, 0.13 * S); ctx.lineCap = 'round';
  ctx.beginPath();
  for (const s of [-1, 1]) { ctx.moveTo(v.sx(x0 + nx * s), v.sy(y0 + ny * s)); ctx.lineTo(v.sx(x1 + nx * s), v.sy(y1 + ny * s)); }
  for (let d = L.ladderRungM * 0.6; d < len; d += L.ladderRungM) {
    const px = x0 + (x1 - x0) * d / len, py = y0 + (y1 - y0) * d / len;
    ctx.moveTo(v.sx(px - nx), v.sy(py - ny)); ctx.lineTo(v.sx(px + nx), v.sy(py + ny));
  }
  ctx.stroke();
}

// A texture point of your jet in the world, from its render state (interpolated).
function jetPoint(d, st, [tx, ty]) {
  const lx = (tx - d.pivot[0]) * d.texM, ly = -(ty - d.pivot[1]) * d.texM;
  const c = Math.cos(st.pitch), s = Math.sin(st.pitch);
  return { x: st.x + lx * c - ly * s, y: st.y + lx * s + ly * c };
}

export class ScrambleDraw {
  constructor() { this.hut = null; this.aim = 0; }

  // The tanker's state between sim steps.
  tankerAt(scr, alpha) {
    const T = scr.tanker;
    if (!T) return null;
    return { x: T.prev.x + (T.x - T.prev.x) * alpha, y: T.prev.y + (T.y - T.prev.y) * alpha, t: T.t, vx: T.vx };
  }

  // Camera: framing the hut and the jet till the ladder is away; near the tanker,
  // something to frame with you (the renderer's two-jet framing).
  camFocus(flight) {
    const scr = flight.scr;
    if (!scr || scr.stage === 'go') return null;
    return { x: scr.home.x + SCRAMBLE.look.camAtM, zoom: SCRAMBLE.look.camZoom };
  }
  framePartner(flight, alpha) {
    const scr = flight.scr;
    if (!scr || !scr.tanker || scr.refuelled || flight.ac.crashed) return null;
    const T = this.tankerAt(scr, alpha);
    const q = scr.target(T);
    const a = flight.ac;
    if (Math.hypot(q.x - a.pos.x, q.y - a.pos.y) > SCRAMBLE.look.frameTankerM) return null;
    return { x: (q.x + T.x) / 2, y: (q.y + T.y) / 2 };
  }

  // Behind your jet: the hut, the IL-78's body.
  back(r, ctx, v, flight, alpha) {
    const scr = flight.scr, S = SCRAMBLE, L = S.look;
    if (!this.hut) this.hut = buildHut();
    const h = this.hut, light = r.lightBody;
    const left = scr.hutX - S.hutW / 2 - h.over;
    const x0 = v.sx(left), x1 = v.sx(left + h.wM);
    if (x1 > 0 && x0 < v.W) {
      ctx.drawImage(tinted(h.canvas, light, 'scrambleHut'), x0, v.groundY - h.hM * v.S, h.wM * v.S, h.hM * v.S);
      // Door: shut, then open once the siren has gone.
      const dx = S.doorM + scr.home.x, open = scr.stage !== 'hut';
      ctx.fillStyle = shade(open ? '#1a1b1a' : L.hutDoor, light);
      ctx.fillRect(v.sx(dx - 0.9), v.sy(L.doorH), 1.8 * v.S, L.doorH * v.S);
      if (open) { ctx.fillStyle = shade(L.hutDoor, light); ctx.fillRect(v.sx(dx + 0.9), v.sy(L.doorH), 0.35 * v.S, L.doorH * v.S); }
      // Beacon on the roof: flashes red from the siren till you're off the ground.
      const bx = v.sx(scr.hutX + S.hutW / 2 - 1.2), by = v.sy(S.hutH + 0.35);
      const on = scr.sirenAt != null && scr.airborneAt == null && (r.time % 0.6) < 0.32;
      ctx.fillStyle = on ? '#ff3b2a' : shade('#7a2a22', light);
      ctx.beginPath(); ctx.arc(bx, by, 0.38 * v.S, Math.PI, 0); ctx.fill();
      if (on) {
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, 3 * v.S);
        g.addColorStop(0, 'rgba(255,70,40,0.55)'); g.addColorStop(1, 'rgba(255,40,20,0)');
        ctx.fillStyle = g; ctx.fillRect(bx - 3 * v.S, by - 3 * v.S, 6 * v.S, 6 * v.S);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    this.tankerBody(r, ctx, v, flight, alpha);
  }

  // In front of your jet: ladder, pilot, crewman; the boom / hose and basket.
  front(r, ctx, v, flight, alpha, st) {
    const scr = flight.scr, L = SCRAMBLE.look, light = r.lightBody;
    const lad = scr.ladder, P = scr.pilot, C = scr.crew;
    const col = (hex) => shade(hex, light);
    const far = (hex) => shade(hex, light.map((l) => l * 0.72));
    const H = L.personM;
    if (v.sx(scr.hutX - 20) < v.W && v.sx(lad.footX + 20) > 0) {
      // Ladder: against the cockpit, carried, or laid down.
      if (lad.on) drawLadder(ctx, v, lad.footX, 0, lad.topX, lad.topY, col(L.ladder));
      else if (lad.carried) { const len = Math.hypot(lad.topX - lad.footX, lad.topY), y = 0.6 * H; drawLadder(ctx, v, lad.x - len / 2, y - 0.3, lad.x + len / 2, y + 0.3, col(L.ladder)); }
      else { const len = Math.hypot(lad.topX - lad.footX, lad.topY); drawLadder(ctx, v, lad.x - len / 2, 0.25, lad.x + len / 2, 0.25, col(L.ladder)); }
      // The pilot: behind the window while sitting.
      const pilot = { h: H, suit: col(L.pilotSuit), far: far(L.pilotSuit), head: col(L.pilotHelmet), visor: col(L.visor) };
      if (P.state === 'sit') {
        const w = this.hut.win;
        ctx.save();
        ctx.beginPath(); ctx.rect(v.sx(w[0]), v.sy(w[3]), (w[1] - w[0]) * v.S, (w[3] - w[2]) * v.S); ctx.clip();
        ctx.globalAlpha = 0.85;
        drawPerson(ctx, v, (w[0] + w[1]) / 2, 0, { ...pilot, face: 1, pose: 'sit' });
        ctx.restore();
      } else if (P.state !== 'in') {
        const pose = P.state === 'run' ? 'run' : P.state === 'climb' ? 'climb' : 'stand';
        const phase = pose === 'climb' ? P.climbT * Math.PI * 6 : P.x / L.strideM * Math.PI;
        drawPerson(ctx, v, P.x, P.y, { ...pilot, face: P.face, pose, phase });
      }
      // The crewman.
      {
        const pose = C.state === 'carry' ? 'carry' : C.walk ? 'run' : 'stand';
        drawPerson(ctx, v, C.x, 0, { h: H * 0.96, suit: col(L.crewSuit), far: far(L.crewSuit), vest: col(L.crewVest), head: col(L.skin), cap: col(L.crewVest),
          face: C.face, pose, phase: C.x / (L.strideM * 0.7) * Math.PI });
      }
    }
    this.tankerFront(r, ctx, v, flight, alpha, st);
  }

  tankerBody(r, ctx, v, flight, alpha) {
    const scr = flight.scr, K = SCRAMBLE.tanker;
    const T = this.tankerAt(scr, alpha);
    const img = images[K.sprite];
    if (!T || !img) return;
    const k = v.S * flight.data.texM;
    const x = v.sx(T.x), y = v.sy(T.y);
    if (x + img.width * k < 0 || x - img.width * k > v.W || y + img.height * k < 0 || y - img.height * k > v.H) return;
    ctx.save();
    ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-K.pivot[0], -K.pivot[1]);
    ctx.drawImage(tinted(img, r.lightBody), 0, 0);
    ctx.restore();
  }

  tankerFront(r, ctx, v, flight, alpha, st) {
    const scr = flight.scr, K = SCRAMBLE.tanker, L = SCRAMBLE.look;
    const T = this.tankerAt(scr, alpha);
    if (!T) return;
    const d = flight.data, k = v.S * d.texM, texM = d.texM;
    const contact = scr.ref.state === 'contact' && !flight.ac.crashed;
    const rec = flight.ac.crashed ? null : jetPoint(d, st, d.refuel.point);
    const dark = shade('#2b2d2f', r.lightBody);
    if (scr.boom) {
      const img = images[K.boomSprite];
      if (!img) return;
      // Lowered, telescoped half out; plugged in, swung and telescoped to your receptacle.
      const out = clamp(T.t / L.boomOutS, 0, 1);
      const root = K.boomRoot, tip = K.boomTip;
      const len0 = Math.hypot(tip[0] - root[0], tip[1] - root[1]);
      let aim = 0, ext = K.extendM * 0.5 / texM * out;
      if (rec && !scr.refuelled) {
        const rx = K.pivot[0] + (rec.x - T.x) / texM, ry = K.pivot[1] - (rec.y - T.y) / texM;
        const want = Math.atan2(ry - root[1], rx - root[0]) - Math.atan2(tip[1] - root[1], tip[0] - root[0]);
        const near = Math.hypot(rx - root[0], ry - root[1]) - len0;
        if (contact) { aim = clamp(want, -L.boomAimMax, L.boomAimMax); ext = clamp(near, 0, K.extendM / texM); }
        else if (near * texM < 30) aim = clamp(want, -L.boomAimMax, L.boomAimMax) * 0.6;
      }
      if (scr.refuelled) ext *= 0.3;
      this.aim += (aim - this.aim) * Math.min(1, r.dt * 6);
      ctx.save();
      ctx.translate(v.sx(T.x), v.sy(T.y)); ctx.scale(k, k); ctx.translate(-K.pivot[0], -K.pivot[1]);
      ctx.translate(root[0], root[1]); ctx.rotate(this.aim * out);
      // The inner tube first (under the boom's end), then the boom layer.
      const ux = (tip[0] - root[0]) / len0, uy = (tip[1] - root[1]) / len0;
      ctx.strokeStyle = shade('#8d9096', r.lightBody); ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ux * (len0 - 20), uy * (len0 - 20)); ctx.lineTo(ux * (len0 + ext), uy * (len0 + ext)); ctx.stroke();
      ctx.drawImage(tinted(img, r.lightBody), -root[0], -root[1]);
      ctx.restore();
      return;
    }
    // Hose and basket from the pod: reeled out, then trailing (in contact: on your probe).
    const pod = scr.tankerPoint(K.podTail, T);
    const out = clamp(T.t / L.hoseOutS, 0, 1);
    let b = scr.target(T);
    if (contact && rec) b = rec;
    else b = { x: pod.x + (b.x - pod.x) * out, y: pod.y + (b.y - pod.y) * out };
    const mx = (pod.x + b.x) / 2, my = (pod.y + b.y) / 2 - (contact ? 1.2 : 0.4) * out;
    ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1.2, L.hoseM * v.S); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(v.sx(pod.x), v.sy(pod.y)); ctx.quadraticCurveTo(v.sx(mx), v.sy(my), v.sx(b.x), v.sy(b.y)); ctx.stroke();
    // The drogue: a coupling, and a cone opening back toward you.
    const ang = Math.atan2(b.y - my, b.x - mx); // hose direction at the basket (pointing aft)
    const R = K.basketR;
    ctx.save();
    ctx.translate(v.sx(b.x), v.sy(b.y)); ctx.rotate(-ang); ctx.scale(v.S, v.S);
    ctx.fillStyle = dark; ctx.fillRect(-0.7, -0.22, 0.9, 0.44);
    ctx.fillStyle = shade('#d8d6cf', r.lightBody); ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.moveTo(0.1, -0.2); ctx.lineTo(1.5, -R); ctx.lineTo(1.5, R); ctx.lineTo(0.1, 0.2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = shade('#cfd2d4', r.lightBody); ctx.lineWidth = 0.12;
    ctx.beginPath(); ctx.moveTo(0.1, -0.2); ctx.lineTo(1.5, -R); ctx.moveTo(0.1, 0.2); ctx.lineTo(1.5, R); ctx.moveTo(0.1, 0); ctx.lineTo(1.5, 0); ctx.stroke();
    ctx.strokeStyle = shade('#e8e6df', r.lightBody); ctx.lineWidth = 0.2;
    ctx.beginPath(); ctx.ellipse(1.5, 0, 0.22, R, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // The tanker when it's off the screen: a green arrow at the edge with its range.
  marker(r, ctx, v, flight, alpha) {
    const scr = flight.scr, L = SCRAMBLE.look;
    if (!scr || !scr.tanker || scr.refuelled || flight.ac.crashed) return;
    const T = this.tankerAt(scr, alpha);
    const u = Math.max(1, v.H / 720), m0 = 30 * u;
    const x = v.sx(T.x), y = v.sy(T.y);
    const a = flight.ac, dist = Math.hypot(T.x - a.pos.x, T.y - a.pos.y);
    const txt = `TANKER ${dist < 1000 ? Math.round(dist) + ' M' : (dist / 1000).toFixed(1) + ' KM'}`;
    ctx.font = `700 ${Math.round(13 * u)}px "Chakra Petch"`;
    ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 4 * u;
    ctx.fillStyle = L.tankerCol;
    if (x > m0 && x < v.W - m0 && y > m0 && y < v.H - m0) {
      if (dist > 400) { ctx.textAlign = 'center'; ctx.fillText(txt, x, y - 12 * v.S - 10 * u); }
    } else {
      const right = x >= v.W / 2;
      const ax = right ? v.W - m0 : m0, ay = clamp(y, 140 * u, v.H - 90 * u);
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(y - ay, x - ax));
      ctx.beginPath(); ctx.moveTo(16 * u, 0); ctx.lineTo(-9 * u, -12 * u); ctx.lineTo(-4 * u, 0); ctx.lineTo(-9 * u, 12 * u); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.textAlign = right ? 'right' : 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, ax + (right ? -30 : 30) * u, ay);
      ctx.textBaseline = 'alphabetic';
    }
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
  }
}
