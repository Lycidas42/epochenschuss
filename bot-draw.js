// Epochenschuss – gemeinsame Bot-Grafik und Bot-Bewegung für Farm und Tierhof (Runde 8, Nico: Bots detaillierter, klarere Bewegungen)
// Ein Bot fliegt sichtbar zum Ziel (Bogen, Schubflamme, schaut in Flugrichtung), arbeitet dort mit seinem Werkzeug
// (Fortschrittsring, Schild mit Tätigkeit) und fliegt danach zurück zu seinem Platz.
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const m = v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); return `rgb(${m(r)},${m(g)},${m(b)})`; };
  const ease = p => p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  const GO_MIN = 0.35, WORK = 0.75, QMAX = 4;

  // ---------- Bewegung ----------
  function mover(hx, hy, ph) { return { x: hx, y: hy, hx, hy, ph: ph || 0, q: [], job: null, st: 'home', t: 0, sx: hx, sy: hy, face: 1, tilt: 0, vx: 0 }; }
  // job: { tx, ty (0..1 Bildschirmanteil), tool, label, onWork() }
  function push(b, job) { if (b.q.length >= QMAX) { if (job.onWork) job.onWork(); return; } b.q.push(job); }
  function step(b, dt, W, H) {
    const px = b.x;
    if (!b.job && b.q.length) { b.job = b.q.shift(); b.st = 'go'; b.t = 0; b.sx = b.x; b.sy = b.y; b.dur = GO_MIN + Math.hypot((b.job.tx - b.x) * W, (b.job.ty - b.y) * H) / 520; }
    if (b.job) {
      const j = b.job;
      if (b.st === 'go') {
        b.t += dt / b.dur; const p = ease(Math.min(1, b.t));
        b.x = b.sx + (j.tx - b.sx) * p; b.y = b.sy + (j.ty - b.sy) * p - Math.sin(Math.PI * p) * 0.05;
        if (b.t >= 1) { b.st = 'work'; b.t = 0; if (j.onWork) j.onWork(); }
      } else if (b.st === 'work') {
        b.t += dt / WORK; b.x = j.tx + Math.sin(b.t * 18) * 0.002;
        if (b.t >= 1) { b.job = null; b.st = b.q.length ? 'go' : 'back'; b.t = 0; }
      }
    } else if (b.st === 'back' || b.st === 'home') {
      const dx = b.hx - b.x, dy = b.hy - b.y, d = Math.hypot(dx * W, dy * H);
      if (d > 1) { const sp = Math.min(1, dt * 3.2); b.x += dx * sp; b.y += dy * sp; b.st = 'back'; } else { b.x = b.hx; b.y = b.hy; b.st = 'home'; }
    }
    b.vx = (b.x - px) * W / Math.max(1e-3, dt);
    if (Math.abs(b.vx) > 8) b.face = b.vx > 0 ? 1 : -1;
    b.tilt += (Math.max(-0.35, Math.min(0.35, b.vx / 600)) - b.tilt) * Math.min(1, dt * 8);
  }

  // ---------- Werkzeuge (in der Greifhand, x nach vorn) ----------
  function tool(c, kind, w, t) {
    c.lineCap = 'round';
    switch (kind) {
      case 'fork': { // Heugabel mit Heu
        c.rotate(-0.5 + w * 1.2); c.strokeStyle = '#8a5a2b'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-4, 0); c.lineTo(10, 0); c.stroke();
        c.strokeStyle = '#9aa3ad'; c.lineWidth = 0.9; for (let q = -1; q <= 1; q++) { c.beginPath(); c.moveTo(10, q * 1.8); c.lineTo(16, q * 1.8); c.stroke(); }
        if (w < 0.6) { c.fillStyle = '#e2c25a'; c.beginPath(); c.ellipse(14, -2, 4.5, 2.6, 0, 0, TAU); c.fill(); c.strokeStyle = '#b8962e'; c.lineWidth = 0.6; for (let q = 0; q < 4; q++) { c.beginPath(); c.moveTo(11 + q * 2, -3); c.lineTo(12 + q * 2, -0.5); c.stroke(); } }
        break; }
      case 'scoop': { // Futterschaufel (Körner, Abfall, Möhren, Zucker)
        c.rotate(-0.3 + w * 1.4); c.strokeStyle = '#8a5a2b'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-3, 0); c.lineTo(7, 0); c.stroke();
        c.fillStyle = '#b8c0c8'; c.beginPath(); c.moveTo(7, -3); c.lineTo(14, -3.5); c.quadraticCurveTo(15, 0, 14, 3.5); c.lineTo(7, 3); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 0.6; c.stroke();
        if (w < 0.6) { c.fillStyle = '#f2d27a'; for (let q = 0; q < 6; q++) { c.beginPath(); c.arc(9 + q, -3 - (q % 2), 1, 0, TAU); c.fill(); } }
        break; }
      case 'can': { // Gießkanne
        c.rotate(w * 0.9); c.fillStyle = '#4bb8ff'; rr(c, -2, -5, 10, 8, 2); c.fill(); c.strokeStyle = '#2a7ac0'; c.lineWidth = 0.7; c.stroke();
        c.strokeStyle = '#4bb8ff'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(8, -1); c.lineTo(14, -6); c.stroke(); c.fillStyle = '#2a7ac0'; c.beginPath(); c.ellipse(14.5, -6.5, 1.6, 2.4, 0.8, 0, TAU); c.fill();
        c.strokeStyle = '#2a7ac0'; c.lineWidth = 1; c.beginPath(); c.arc(3, -5, 3.5, Math.PI, 0); c.stroke();
        if (w > 0.2 && w < 0.9) { c.rotate(-w * 0.9); c.fillStyle = '#7fc8ff'; for (let q = 0; q < 7; q++) { const s2 = (t * 3 + q / 7) % 1; c.beginPath(); c.arc(15 + q % 3, -4 + s2 * 18, 1.1, 0, TAU); c.fill(); } }
        break; }
      case 'bucket': { // Wassereimer
        c.rotate(w * 1.2); c.fillStyle = '#9aa3ad'; c.beginPath(); c.moveTo(0, -5); c.lineTo(10, -5); c.lineTo(9, 4); c.lineTo(1, 4); c.closePath(); c.fill(); c.strokeStyle = '#6d7680'; c.lineWidth = 0.8; c.stroke();
        c.beginPath(); c.arc(5, -5, 5.5, Math.PI, 0); c.stroke(); c.fillStyle = '#5ab4ff'; c.fillRect(1, -5, 8, 1.4);
        if (w > 0.25 && w < 0.9) { c.rotate(-w * 1.2); c.fillStyle = '#7fc8ff'; for (let q = 0; q < 7; q++) { const s2 = (t * 3 + q / 7) % 1; c.beginPath(); c.arc(11 + q % 3, -1 + s2 * 16, 1.2, 0, TAU); c.fill(); } }
        break; }
      case 'basket': { // Erntekorb
        c.fillStyle = '#a0703c'; c.beginPath(); c.moveTo(0, -2); c.lineTo(11, -2); c.lineTo(9.5, 5); c.lineTo(1.5, 5); c.closePath(); c.fill();
        c.strokeStyle = '#6b4423'; c.lineWidth = 0.6; for (let q = 1; q < 4; q++) { c.beginPath(); c.moveTo(q * 2.8, -2); c.lineTo(q * 2.6 + 0.5, 5); c.stroke(); } c.beginPath(); c.moveTo(0.6, 1.5); c.lineTo(10.4, 1.5); c.stroke();
        c.strokeStyle = '#8a5a2b'; c.lineWidth = 1.1; c.beginPath(); c.arc(5.5, -2, 5, Math.PI, 0); c.stroke();
        if (w > 0.4) { c.fillStyle = '#f6e6c8'; c.beginPath(); c.ellipse(4, -2.5, 2, 2.6, 0, 0, TAU); c.ellipse(7.5, -2.8, 2, 2.6, 0.2, 0, TAU); c.fill(); }
        break; }
      case 'shears': { // Schere
        const op = Math.abs(Math.sin(w * Math.PI * 4)) * 0.45; c.strokeStyle = '#c8ccd2'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(3, 0); c.lineTo(14, -op * 6); c.moveTo(3, 0); c.lineTo(14, op * 6); c.stroke();
        c.fillStyle = '#c0392b'; c.beginPath(); c.arc(1, -2, 2.2, 0, TAU); c.arc(1, 2, 2.2, 0, TAU); c.fill();
        break; }
      case 'sickle': { // Sichel
        c.rotate(-0.8 + Math.sin(w * Math.PI * 2) * 0.9); c.strokeStyle = '#8a5a2b'; c.lineWidth = 2; c.beginPath(); c.moveTo(-2, 0); c.lineTo(6, 0); c.stroke();
        c.strokeStyle = '#d8dde3'; c.lineWidth = 1.6; c.beginPath(); c.arc(11, -3, 6, 0.6, Math.PI + 0.4); c.stroke();
        break; }
      case 'seeds': { // Saatbeutel, streut Körner
        c.fillStyle = '#d8c08a'; c.beginPath(); c.moveTo(1, -4); c.lineTo(9, -4); c.quadraticCurveTo(12, 3, 5, 5); c.quadraticCurveTo(-2, 3, 1, -4); c.fill(); c.strokeStyle = '#8a6a3a'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(2, -3); c.lineTo(8, -3); c.stroke();
        if (w > 0.15 && w < 0.85) { c.fillStyle = '#e8d2a0'; for (let q = 0; q < 6; q++) { const s2 = (t * 2.5 + q / 6) % 1; c.beginPath(); c.arc(9 + s2 * 6 + q % 2, -2 + s2 * s2 * 16, 0.9, 0, TAU); c.fill(); } }
        break; }
      case 'crate': { // Kiste (Futter/Saatgut einkaufen)
        c.fillStyle = '#b8935a'; rr(c, 0, -5, 11, 9, 1.5); c.fill(); c.strokeStyle = '#7a5a2a'; c.lineWidth = 0.8; c.stroke(); c.beginPath(); c.moveTo(0, -0.5); c.lineTo(11, -0.5); c.moveTo(5.5, -5); c.lineTo(5.5, 4); c.stroke();
        break; }
      case 'coin': { // Geldbeutel (Händler)
        c.fillStyle = '#c99a2e'; c.beginPath(); c.arc(6, 0, 5, 0, TAU); c.fill(); c.fillStyle = '#8a6a1a'; c.fillRect(4, -6, 4, 2); c.fillStyle = '#ffe27a'; c.font = '700 6px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', 6, 0.5);
        if (w > 0.2) { const s2 = (t * 2) % 1; c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(6 + s2 * 4, -6 - s2 * 10, 1.8, 0, TAU); c.fill(); }
        break; }
      case 'brush': { // Bürste
        c.translate(Math.sin(w * Math.PI * 6) * 3, 0); c.fillStyle = '#a0703c'; rr(c, 2, -3, 12, 4, 1.5); c.fill(); c.fillStyle = '#e8d8b8'; for (let q = 0; q < 6; q++) c.fillRect(3 + q * 1.9, 1, 0.9, 3);
        break; }
      case 'smoker': { // Imker-Smoker
        c.fillStyle = '#9aa3ad'; rr(c, 2, -5, 7, 9, 2); c.fill(); c.fillStyle = '#6d7680'; c.beginPath(); c.moveTo(3, -5); c.lineTo(8, -5); c.lineTo(5.5, -9); c.fill();
        for (let q = 0; q < 3; q++) { const s2 = (t * 1.2 + q / 3) % 1; c.fillStyle = `rgba(235,235,235,${0.6 * (1 - s2)})`; c.beginPath(); c.arc(6 + s2 * 6, -10 - s2 * 10, 1.5 + s2 * 3.5, 0, TAU); c.fill(); }
        break; }
      case 'milk': { // Melkeimer
        c.fillStyle = '#dfe5ea'; c.beginPath(); c.moveTo(0, -4); c.lineTo(10, -4); c.lineTo(9, 5); c.lineTo(1, 5); c.closePath(); c.fill(); c.strokeStyle = '#8a929c'; c.lineWidth = 0.8; c.stroke();
        c.fillStyle = '#fff'; c.beginPath(); c.ellipse(5, -4, 5, 1.4, 0, 0, TAU); c.fill(); c.strokeStyle = '#8a929c'; c.beginPath(); c.arc(5, -4, 5.5, Math.PI, 0); c.stroke();
        if (w > 0.1 && w < 0.9) { c.fillStyle = '#fff'; for (let q = 0; q < 3; q++) { const s2 = (t * 4 + q / 3) % 1; c.fillRect(3 + q * 2, -14 + s2 * 9, 0.9, 2.4); } }
        break; }
      case 'spade': { // Trüffelspaten
        c.rotate(-0.4 + Math.sin(w * Math.PI * 3) * 0.5); c.strokeStyle = '#8a5a2b'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-2, 0); c.lineTo(9, 0); c.stroke();
        c.fillStyle = '#9aa3ad'; c.beginPath(); c.moveTo(9, -3); c.lineTo(15, -2.5); c.lineTo(16, 0); c.lineTo(15, 2.5); c.lineTo(9, 3); c.closePath(); c.fill();
        break; }
    }
  }
  // Kleines Symbol auf der Brustplatte je Aufgabe
  function badge(c, kind) {
    c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineWidth = 1.1; c.lineCap = 'round';
    switch (kind) {
      case 'fork': case 'scoop': c.beginPath(); c.arc(0, 0.6, 2.4, 0, Math.PI); c.fill(); c.fillRect(-2.6, -0.2, 5.2, 0.9); break; // Schale
      case 'can': case 'bucket': c.beginPath(); c.moveTo(0, -2.8); c.quadraticCurveTo(2.6, 0.6, 0, 2.4); c.quadraticCurveTo(-2.6, 0.6, 0, -2.8); c.fill(); break; // Tropfen
      case 'sickle': case 'basket': case 'shears': case 'milk': case 'brush': case 'smoker': case 'spade': c.beginPath(); c.moveTo(-2.4, 0); c.lineTo(-0.6, 2); c.lineTo(2.6, -2); c.stroke(); break; // Haken
      case 'seeds': for (let q = 0; q < 3; q++) { c.beginPath(); c.arc(-1.6 + q * 1.6, (q % 2) * 1.2 - 0.6, 0.8, 0, TAU); c.fill(); } break;
      case 'crate': c.strokeRect(-2.2, -1.6, 4.4, 3.4); c.beginPath(); c.moveTo(-2.2, 0); c.lineTo(2.2, 0); c.stroke(); break;
      case 'coin': c.font = '700 5px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', 0, 0.3); break;
    }
  }

  // ---------- Bot zeichnen ----------
  // o: { x, y, col, t, kind (Werkzeug), b (mover), gy (Bodenhöhe für Schatten), s (Größe), label }
  function draw(c, o) {
    const b = o.b, t = o.t, s = o.s || 1, col = o.col, working = b.st === 'work', moving = b.st === 'go' || b.st === 'back';
    const w = working ? b.t : 0, bob = Math.sin(t * 3 + b.ph) * (working ? 0.6 : 2);
    const x = o.x, y = o.y + bob;
    // Schatten am Boden
    if (o.gy != null) { const hgt = Math.max(0, o.gy - y), a = Math.max(0.08, 0.3 - hgt / 600); c.fillStyle = `rgba(0,0,0,${a})`; c.beginPath(); c.ellipse(x, o.gy, 9 * s * (1 - Math.min(0.5, hgt / 400)), 2.4 * s, 0, 0, TAU); c.fill(); }
    c.save(); c.translate(x, y); c.scale(s * b.face, s); c.rotate(b.tilt * b.face);
    // Schubflamme beim Fliegen
    if (moving) { const fl = 4 + Math.sin(t * 40) * 1.5; const g = c.createLinearGradient(0, 7, 0, 7 + fl * 2); g.addColorStop(0, 'rgba(120,220,255,0.95)'); g.addColorStop(1, 'rgba(120,220,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-3, 7); c.lineTo(3, 7); c.lineTo(0, 7 + fl * 2.2); c.closePath(); c.fill(); }
    c.fillStyle = '#4a525c'; rr(c, -3.5, 5.5, 7, 2.6, 1); c.fill(); // Düse
    // Rotor: Mast, Nabe, zwei Blätter mit Bewegungsunschärfe
    c.strokeStyle = '#4a525c'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -9); c.lineTo(0, -13); c.stroke();
    c.fillStyle = 'rgba(200,210,220,0.28)'; c.beginPath(); c.ellipse(0, -13.5, 11, 1.6, 0, 0, TAU); c.fill();
    const ra = t * 28 + b.ph; c.fillStyle = '#2f3740'; for (let q = 0; q < 2; q++) { const cw = Math.cos(ra + q * Math.PI) * 10; c.beginPath(); c.ellipse(cw / 2, -13.5, Math.abs(cw / 2) + 0.4, 1, 0, 0, TAU); c.fill(); }
    c.fillStyle = '#c8ccd2'; c.beginPath(); c.arc(0, -13.5, 1.5, 0, TAU); c.fill();
    // Antenne mit Blinklicht
    c.strokeStyle = '#6a727c'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-5, -9); c.lineTo(-7, -14); c.stroke(); c.fillStyle = Math.sin(t * 5 + b.ph) > 0.3 ? '#ff4a4a' : '#7a2a2a'; c.beginPath(); c.arc(-7, -14.5, 1.2, 0, TAU); c.fill();
    // hinterer Arm
    const arm = (sx, sy, a1, a2, front) => { const l1 = 5.5, l2 = 5; const ex = sx + Math.cos(a1) * l1, ey = sy + Math.sin(a1) * l1, hx = ex + Math.cos(a2) * l2, hy = ey + Math.sin(a2) * l2;
      c.strokeStyle = front ? '#6a727c' : '#4f565e'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.lineTo(hx, hy); c.stroke();
      c.fillStyle = front ? '#9aa3ad' : '#7d8690'; c.beginPath(); c.arc(sx, sy, 1.8, 0, TAU); c.arc(ex, ey, 1.4, 0, TAU); c.fill(); return [hx, hy, a2]; };
    arm(-8, -1, 2.2, 1.9 + Math.sin(t * 2 + b.ph) * 0.2, false);
    // Körper: Kapsel mit Metallverlauf, Farbstreifen, Nähten und Nieten
    const g = c.createLinearGradient(0, -10, 0, 7); g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, shade(col, 0.25)); g.addColorStop(0.6, col); g.addColorStop(1, shade(col, -0.35));
    c.fillStyle = g; rr(c, -9.5, -10, 19, 16.5, 6); c.fill(); c.strokeStyle = 'rgba(20,24,30,0.55)'; c.lineWidth = 0.9; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.35)'; rr(c, -7.5, -9, 8, 2.4, 1.2); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-9.5, 1.2); c.lineTo(9.5, 1.2); c.stroke();
    c.fillStyle = 'rgba(30,36,44,0.55)'; [[-7.6, -7.6], [7.6, -7.6], [-7.6, 4.4], [7.6, 4.4]].forEach(([rx, ry]) => { c.beginPath(); c.arc(rx, ry, 0.6, 0, TAU); c.fill(); });
    // Visier mit Augen (schaut in Flugrichtung, freut sich bei der Arbeit)
    c.fillStyle = '#16202b'; rr(c, -6.5, -7.4, 13, 6.4, 2.6); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 0.6; c.stroke();
    const look = moving ? 1.2 : 0, blink = !working && ((t * 0.7 + b.ph) % 3.5) < 0.1;
    c.fillStyle = '#7ff6ff'; c.strokeStyle = '#7ff6ff'; c.lineWidth = 1.1;
    [-2.6, 2.6].forEach(ex => { if (working) { c.beginPath(); c.arc(ex + look, -3.6, 1.6, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } else if (blink) c.fillRect(ex - 1.4 + look, -4.4, 2.8, 0.6); else { rr(c, ex - 1.2 + look, -5.6, 2.4, 3, 1); c.fill(); } });
    c.fillStyle = 'rgba(127,246,255,0.18)'; rr(c, -6.5, -7.4, 13, 6.4, 2.6); c.fill();
    // Brustplakette mit Aufgaben-Symbol
    c.fillStyle = shade(col, -0.45); c.beginPath(); c.arc(0, 3.4, 3.2, 0, TAU); c.fill(); c.save(); c.translate(0, 3.4); c.scale(0.8, 0.8); badge(c, o.kind); c.restore();
    // vorderer Arm mit Werkzeug
    const a1 = working ? 0.5 - Math.sin(w * Math.PI) * 0.5 : moving ? 1.1 : 1.3 + Math.sin(t * 2 + b.ph) * 0.15, a2 = working ? 0.1 + Math.sin(w * Math.PI * 2) * 0.25 : moving ? 0.6 : 0.4;
    const [hx, hy, ha] = arm(8, -1, a1, a2, true);
    c.save(); c.translate(hx, hy); c.rotate(ha - 0.2); c.strokeStyle = '#4f565e'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -1.4); c.lineTo(2, -2); c.moveTo(0, 1.4); c.lineTo(2, 2); c.stroke(); c.rotate(-(ha - 0.2)); tool(c, o.kind, w, t); c.restore();
    c.restore();
    // Fortschrittsring und Schild mit der Tätigkeit
    if (working && o.label) {
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2.4; c.beginPath(); c.arc(x, y - 1, 15 * s, 0, TAU); c.stroke();
      c.strokeStyle = col; c.beginPath(); c.arc(x, y - 1, 15 * s, -Math.PI / 2, -Math.PI / 2 + TAU * w); c.stroke();
      c.font = '700 10px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const tw = c.measureText(o.label).width + 10;
      c.fillStyle = 'rgba(20,24,30,0.78)'; rr(c, x - tw / 2, y - 31 * s, tw, 13, 6.5); c.fill(); c.fillStyle = '#fff'; c.fillText(o.label, x, y - 31 * s + 6.8);
    }
  }
  root.ESBot = { mover, push, step, draw };
})(window);
