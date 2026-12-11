// Epochenschuss – Werkbank (Runde 10, Nico): Anbauteile für die Kanone selbst craften.
// Jedes Teil hat ein eigenes Minispiel; geschafft = eine Stufe mehr (JS.craftDone), Bonus siehe JS.CRAFTS.
(function (root) {
  'use strict';
  const REG = root.ESMini.REG;

  // Werkstatt-Hintergrund: Holzwand, Werkbank, Lampe
  function shop(x) {
    const { c, W, H, st } = x;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a2616'); g.addColorStop(1, '#22160c'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2; for (let y = 30; y < H - 90; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    // Werkzeuge an der Wand
    c.fillStyle = '#6b6f78'; c.fillRect(30, 60, 6, 40); c.fillRect(22, 56, 22, 10); c.fillStyle = '#8a5a2b'; c.fillRect(W - 50, 54, 5, 46); c.fillStyle = '#9aa3ad'; c.beginPath(); c.arc(W - 47, 54, 10, Math.PI, 0); c.fill();
    const lg = c.createRadialGradient(W / 2, 50, 4, W / 2, 50, 220); lg.addColorStop(0, `rgba(255,210,120,${0.28 + 0.04 * Math.sin(st.t * 3)})`); lg.addColorStop(1, 'rgba(255,210,120,0)'); c.fillStyle = lg; c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(W / 2, 44, 7, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#222'; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, 37); c.stroke();
    c.fillStyle = '#7a4e28'; c.fillRect(0, H - 90, W, 18); c.fillStyle = '#5a3a1f'; c.fillRect(0, H - 72, W, 72); c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(0, H - 90, W, 3);
  }
  const txt = (c, s, x, y, size, col) => { c.font = `700 ${size || 14}px Fredoka, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col || '#fff'; c.fillText(s, x, y); };

  // 1) Rohr schmieden: Timing-Leiste, 6 gute Schläge aus 10
  REG.c_rohr = x => {
    const { c, cv, W, H, st, burst, finish, hud, rr } = x;
    const G = { ph: 0, good: 0, tries: 0, hit: 0, msg: null, zone: 0.5 };
    const newZone = () => { G.zone = 0.2 + Math.random() * 0.6; };
    newZone();
    cv.addEventListener('pointerdown', () => {
      if (st.over || G.hit > 0) return;
      const m = (Math.sin(G.ph) + 1) / 2; G.tries++; G.hit = 0.25;
      if (Math.abs(m - G.zone) < 0.085) { G.good++; burst(W / 2 - 60 + G.good * 20, H - 130, '#ffd23f', 16); G.msg = { t: 0.7, s: 'Gut!', col: '#5ee07a' }; newZone(); }
      else { burst(W / 2, H - 130, '#ff8a3a', 6); G.msg = { t: 0.7, s: 'Daneben', col: '#ff8a7a' }; }
      if (G.good >= 6) finish(true, 'Das Rohr ist fertig geschmiedet!');
      else if (G.tries >= 10) finish(false, G.good + ' von 6 guten Schlägen');
    });
    G.step = dt => {
      G.ph += dt * (2.4 + G.good * 0.35); G.hit = Math.max(0, G.hit - dt);
      shop(x);
      // Amboss
      c.fillStyle = '#4a4f57'; c.beginPath(); c.moveTo(W / 2 - 90, H - 150); c.lineTo(W / 2 + 70, H - 150); c.quadraticCurveTo(W / 2 + 120, H - 148, W / 2 + 130, H - 135); c.lineTo(W / 2 + 60, H - 128); c.lineTo(W / 2 + 40, H - 108); c.lineTo(W / 2 + 55, H - 90); c.lineTo(W / 2 - 75, H - 90); c.lineTo(W / 2 - 60, H - 108); c.lineTo(W / 2 - 80, H - 128); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(W / 2 - 88, H - 150, 155, 4);
      // glühendes Rohr: wird mit jedem guten Schlag runder und länger
      const k = G.good / 6, len = 120 + k * 50, th = 26 - k * 6, heat = 0.6 + 0.4 * Math.sin(st.t * 4);
      const rg = c.createLinearGradient(0, H - 150 - th, 0, H - 150); rg.addColorStop(0, `rgb(255,${200 + 40 * heat},120)`); rg.addColorStop(0.5, `rgb(255,${120 + 40 * heat},40)`); rg.addColorStop(1, '#a8321a');
      c.fillStyle = rg; rr(c, W / 2 - len / 2, H - 150 - th, len, th, 6 + k * 6); c.fill();
      c.strokeStyle = 'rgba(90,20,0,0.5)'; c.lineWidth = 1.5; for (let q = 0; q < 6 - G.good; q++) { c.beginPath(); c.moveTo(W / 2 - len / 2 + 14 + q * (len - 28) / 5, H - 150 - th); c.lineTo(W / 2 - len / 2 + 20 + q * (len - 28) / 5, H - 150); c.stroke(); }
      c.fillStyle = '#2a1a0a'; c.beginPath(); c.ellipse(W / 2 + len / 2 - 2, H - 150 - th / 2, 4, th / 2 - 3, 0, 0, Math.PI * 2); c.fill();
      // Hammer
      const sw = G.hit > 0 ? 0.1 : -0.9; c.save(); c.translate(W / 2 + 120, H - 230); c.rotate(sw);
      c.fillStyle = '#8a5a2b'; c.fillRect(-110, -5, 110, 10); c.fillStyle = '#6b6f78'; rr(c, -130, -22, 30, 44, 5); c.fill(); c.fillStyle = 'rgba(255,255,255,0.2)'; c.fillRect(-128, -20, 6, 40); c.restore();
      // Timing-Leiste
      const bx = 30, by = 62, bw = W - 60; c.fillStyle = 'rgba(0,0,0,0.5)'; rr(c, bx, by, bw, 22, 11); c.fill();
      c.fillStyle = '#ffd23f'; rr(c, bx + (G.zone - 0.085) * bw, by + 2, 0.17 * bw, 18, 9); c.fill();
      const m = (Math.sin(G.ph) + 1) / 2; c.fillStyle = '#fff'; rr(c, bx + m * bw - 4, by - 5, 8, 32, 4); c.fill();
      if (G.msg && (G.msg.t -= dt) > 0) txt(c, G.msg.s, W / 2, 112, 22, G.msg.col);
      txt(c, 'Tippen = Hammerschlag', W / 2, H - 40, 14, 'rgba(255,255,255,0.7)');
      hud(c, '🔨 ' + G.good + ' / 6', 'Versuche ' + G.tries + ' / 10');
    };
    return G;
  };

  // 2) Kugeln gießen: gedrückt halten = gießen, zwischen den Linien loslassen
  REG.c_form = x => {
    const { c, cv, W, H, st, burst, finish, hud, rr } = x;
    const G = { i: 0, ok: 0, fail: 0, fill: 0, pour: false, res: [], band: [0.7, 0.82], wait: 0 };
    const nextBand = () => { const lo = 0.55 + Math.random() * 0.3; G.band = [lo, lo + 0.1]; };
    nextBand();
    const stop = () => {
      if (!G.pour || st.over) return; G.pour = false;
      const okk = G.fill >= G.band[0] && G.fill <= G.band[1]; G.res.push(okk); okk ? G.ok++ : G.fail++;
      burst(70 + G.i * 74, H - 150, okk ? '#ffd23f' : '#888', okk ? 18 : 8); G.i++; G.wait = 0.6;
      if (G.ok >= 3) finish(true, 'Die Kugelform ist gegossen!'); else if (G.fail >= 2) finish(false, G.ok + ' von 3 Kugeln passen');
    };
    cv.addEventListener('pointerdown', () => { if (!st.over && G.wait <= 0 && G.i < 4) { G.pour = true; G.fill = 0; } });
    cv.addEventListener('pointerup', stop); cv.addEventListener('pointerleave', stop); cv.addEventListener('pointercancel', stop);
    G.step = dt => {
      if (G.wait > 0 && (G.wait -= dt) <= 0) { G.fill = 0; nextBand(); }
      if (G.pour) { G.fill += dt * 0.55; if (G.fill > 1.05) { G.fill = 1.05; stop(); } }
      shop(x);
      // Formen
      for (let q = 0; q < 4; q++) {
        const fx = 70 + q * 74, fy = H - 150; c.fillStyle = '#4a4f57'; rr(c, fx - 30, fy - 50, 60, 60, 8); c.fill(); c.fillStyle = '#2a2d33'; c.beginPath(); c.arc(fx, fy - 20, 22, 0, Math.PI * 2); c.fill();
        let f = q < G.i ? 1 : q === G.i ? Math.min(1, G.fill) : 0;
        if (f > 0) { c.save(); c.beginPath(); c.arc(fx, fy - 20, 22, 0, Math.PI * 2); c.clip(); const lg = c.createLinearGradient(0, fy + 2, 0, fy - 42); lg.addColorStop(0, '#ff7a1a'); lg.addColorStop(1, '#ffe08a'); c.fillStyle = q < G.i ? (G.res[q] ? '#c9a46a' : '#6a4a3a') : lg; c.fillRect(fx - 22, fy + 2 - 44 * f, 44, 44 * f); c.restore(); }
        if (q < G.i) txt(c, G.res[q] ? '✓' : '✗', fx, fy + 24, 18, G.res[q] ? '#5ee07a' : '#ff8a7a');
        if (q === G.i && !st.over) { // Ziellinien
          c.strokeStyle = '#5ee07a'; c.lineWidth = 2; [G.band[0], G.band[1]].forEach(b => { const y = fy + 2 - 44 * b; c.beginPath(); c.moveTo(fx - 30, y); c.lineTo(fx + 30, y); c.stroke(); });
        }
      }
      // Gießkelle
      const kx = 70 + Math.min(3, G.i) * 74, tilt = G.pour ? 0.7 : 0.1;
      c.save(); c.translate(kx - 34, H - 260); c.rotate(tilt); c.fillStyle = '#5a5f67'; c.beginPath(); c.arc(0, 0, 26, 0, Math.PI); c.fill(); c.fillStyle = '#ff9a3a'; c.fillRect(-24, -2, 48, 6); c.fillStyle = '#8a5a2b'; c.fillRect(-90, -6, 66, 8); c.restore();
      if (G.pour) { c.fillStyle = '#ffb04a'; c.fillRect(kx - 4, H - 240, 7, 70); for (let q = 0; q < 3; q++) { c.fillStyle = 'rgba(255,200,90,0.7)'; c.beginPath(); c.arc(kx + Math.sin(st.t * 20 + q) * 6, H - 175 + q * 4, 3, 0, Math.PI * 2); c.fill(); } }
      txt(c, 'Gedrückt halten = gießen, loslassen zwischen den grünen Linien', W / 2, H - 40, 12, 'rgba(255,255,255,0.75)');
      hud(c, '⚙️ ' + G.ok + ' / 3', 'Fehlgüsse ' + G.fail + ' / 2');
    };
    return G;
  };

  // 3) Zündschnur flechten: Reihenfolge merken und nachtippen
  REG.c_lunte = x => {
    const { c, cv, W, H, st, pt, burst, finish, hud, rr } = x;
    const COL = ['#e2473b', '#ffd23f', '#3fa9f5'], LX = [W / 2 - 90, W / 2, W / 2 + 90];
    const G = { round: 0, seq: [], show: 0, pos: 0, flash: [-1, 0], braid: 0, err: 0 };
    const start = () => { G.seq = []; const n = 3 + G.round; for (let q = 0; q < n; q++) G.seq.push(Math.floor(Math.random() * 3)); G.show = 0.9 + n * 0.6; G.pos = 0; };
    start();
    cv.addEventListener('pointerdown', e => {
      if (st.over || G.show > 0) return; const [px, py] = pt(e); if (py < 110 || py > H - 60) return;
      const lane = px < W / 2 - 45 ? 0 : px > W / 2 + 45 ? 2 : 1; G.flash = [lane, 0.25];
      if (lane === G.seq[G.pos]) { G.pos++; G.braid += 1; burst(LX[lane], H - 150, COL[lane], 6);
        if (G.pos >= G.seq.length) { G.round++; if (G.round >= 3) finish(true, 'Die Zündschnur ist geflochten!'); else start(); } }
      else { G.err++; G.flash = [lane, 0.4]; burst(LX[lane], H - 150, '#555', 10); if (G.err >= 2) finish(false, 'Verheddert in Runde ' + (G.round + 1)); else { G.show = 0.9 + G.seq.length * 0.6; G.pos = 0; } }
    });
    G.step = dt => {
      shop(x);
      let showLane = -1;
      if (G.show > 0) { G.show -= dt; const tt = 0.9 + G.seq.length * 0.6 - G.show - 0.6; const k = Math.floor(tt / 0.6); if (tt > 0 && k < G.seq.length && tt - k * 0.6 < 0.45) showLane = G.seq[k]; }
      G.flash[1] -= dt;
      for (let q = 0; q < 3; q++) {
        const on = showLane === q || (G.flash[0] === q && G.flash[1] > 0);
        c.fillStyle = on ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.2)'; rr(c, LX[q] - 40, 110, 80, H - 230, 14); c.fill();
        // Strang hängt von oben
        c.strokeStyle = COL[q]; c.lineWidth = on ? 12 : 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(LX[q], 120); for (let y = 120; y < H - 170; y += 10) c.lineTo(LX[q] + Math.sin(y * 0.05 + st.t * 2 + q) * 5, y); c.stroke();
        c.fillStyle = COL[q]; c.beginPath(); c.arc(LX[q], H - 150, on ? 24 : 18, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 2; c.stroke();
      }
      // geflochtene Schnur auf der Werkbank wächst
      const n = G.braid; for (let q = 0; q < n; q++) { const bx = 24 + q * 13; if (bx > W - 20) break; c.fillStyle = COL[q % 3]; c.beginPath(); c.ellipse(bx, H - 82, 8, 5, q % 2 ? 0.6 : -0.6, 0, Math.PI * 2); c.fill(); }
      txt(c, G.show > 0 ? 'Merk dir die Reihenfolge …' : 'Jetzt nachtippen: ' + G.pos + ' / ' + G.seq.length, W / 2, 80, 16, G.show > 0 ? '#ffd23f' : '#fff');
      hud(c, '🧶 Runde ' + Math.min(3, G.round + 1) + ' / 3', 'Fehler ' + G.err + ' / 2');
    };
    return G;
  };

  // 4) Linse schleifen: im Ring kreisen, Fortschritt füllt sich
  REG.c_visier = x => {
    const { c, cv, W, H, st, pt, burst, finish, hud } = x;
    const CX = W / 2, CY = 230, R1 = 70, R2 = 110;
    const G = { prog: 0, slip: 0, down: false, last: null, time: 20, grace: 0, trail: [] };
    cv.addEventListener('pointerdown', e => { G.down = true; G.last = pt(e); });
    const up = () => { G.down = false; G.last = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointermove', e => {
      if (!G.down || st.over) return; const p = pt(e), d = Math.hypot(p[0] - CX, p[1] - CY);
      if (d < R1 || d > R2) { if (G.grace <= 0) { G.slip++; G.grace = 0.8; burst(p[0], p[1], '#ff8a7a', 8); if (G.slip >= 3) finish(false, 'Linse zerkratzt'); } G.last = p; return; }
      if (G.last) { const a0 = Math.atan2(G.last[1] - CY, G.last[0] - CX), a1 = Math.atan2(p[1] - CY, p[0] - CX); let da = Math.abs(a1 - a0); if (da > Math.PI) da = Math.PI * 2 - da; G.prog += da / (Math.PI * 2) / 6; }
      G.last = p; G.trail.push({ x: p[0], y: p[1], l: 0.5 }); if (Math.random() < 0.3) burst(p[0], p[1], '#e8f4ff', 1);
      if (G.prog >= 1) finish(true, 'Das Visier ist geschliffen!');
    });
    G.step = dt => {
      G.time -= dt; G.grace -= dt; if (!st.over && G.time <= 0) finish(false, Math.round(G.prog * 100) + ' % geschliffen');
      shop(x);
      // Ring
      c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.arc(CX, CY, R2, 0, Math.PI * 2); c.arc(CX, CY, R1, 0, Math.PI * 2, true); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.setLineDash([6, 6]); c.lineWidth = 2; c.beginPath(); c.arc(CX, CY, R2, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(CX, CY, R1, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      // Linse wird klarer
      const p = Math.min(1, G.prog), lg = c.createRadialGradient(CX - 20, CY - 20, 5, CX, CY, R1 - 6);
      lg.addColorStop(0, `rgba(255,255,255,${0.3 + 0.6 * p})`); lg.addColorStop(1, `rgba(${120 + 80 * p},${140 + 90 * p},${150 + 100 * p},0.95)`);
      c.fillStyle = lg; c.beginPath(); c.arc(CX, CY, R1 - 8, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#c9a46a'; c.lineWidth = 6; c.beginPath(); c.arc(CX, CY, R1 - 8, 0, Math.PI * 2); c.stroke();
      if (p < 1) { c.fillStyle = `rgba(90,80,70,${0.5 * (1 - p)})`; for (let q = 0; q < 14; q++) { c.beginPath(); c.arc(CX + Math.cos(q * 2.4) * 35, CY + Math.sin(q * 3.1) * 35, 5, 0, Math.PI * 2); c.fill(); } }
      if (p > 0.6) { c.fillStyle = `rgba(255,255,255,${(p - 0.6) * 2})`; c.beginPath(); c.ellipse(CX - 18, CY - 22, 14, 6, -0.6, 0, Math.PI * 2); c.fill(); }
      G.trail.forEach(q => { q.l -= dt; c.fillStyle = `rgba(255,255,255,${Math.max(0, q.l)})`; c.beginPath(); c.arc(q.x, q.y, 5, 0, Math.PI * 2); c.fill(); }); G.trail = G.trail.filter(q => q.l > 0);
      // Fortschritt
      c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(40, H - 120, W - 80, 14); c.fillStyle = '#4be3ff'; c.fillRect(40, H - 120, (W - 80) * p, 14);
      txt(c, 'Im hellen Ring kreisen', W / 2, H - 40, 14, 'rgba(255,255,255,0.75)');
      hud(c, '🔭 ' + Math.round(p * 100) + ' %', '⏱ ' + Math.max(0, Math.ceil(G.time)) + ' s · ✗ ' + G.slip + '/3');
    };
    return G;
  };
})(window);
