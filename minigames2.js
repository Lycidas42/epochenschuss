// Epochenschuss – weitere Minispiele (Runde 10, Nico: „viel mehr Minispiele, alle sehr unterschiedlich“).
// Jedes Spiel trägt sich in ESMini.GAMES (Liste im Challenges-Tab) und ESMini.REG (Spiel-Logik) ein.
(function (root) {
  'use strict';
  const M = root.ESMini, REG = M.REG, TAU = Math.PI * 2;
  M.GAMES.push(
    { id: 'maulwurf', icon: '🐹', name: 'Maulwurf hauen', desc: 'Hau 18 Maulwürfe zurück ins Loch. Igel nicht anfassen! 25 Sekunden.' },
    { id: 'flug', icon: '🐦', name: 'Vogelflug', desc: 'Tippe zum Flattern und flieg durch 10 Lücken zwischen den Säulen.' },
    { id: 'zielwurf', icon: '🎯', name: 'Zielwurf', desc: 'Zieh zurück und lass los: triff 5 Krüge mit höchstens 9 Würfen.' },
    { id: 'angeln', icon: '🎣', name: 'Angeln', desc: 'Tippe, um den Haken zu senken. Fang 6 Fische, aber keine Stiefel. 30 Sekunden.' },
    { id: 'labyrinth', icon: '🌀', name: 'Labyrinth', desc: 'Zieh die Kugel durchs Labyrinth zum Stern, ohne die Wände zu berühren. 3 Leben.' },
    { id: 'rechnen', icon: '🧮', name: 'Kopfrechnen', desc: 'Löse 8 Aufgaben in 40 Sekunden. Höchstens 2 Fehler.' },
    { id: 'reaktion', icon: '⚡', name: 'Schnellzünder', desc: 'Tippe, sobald die Lunte grün brennt. 5 Runden, im Schnitt unter 0,45 Sekunden. Nicht zu früh!' },
    { id: 'pumpe', icon: '🎈', name: 'Ballonpumpe', desc: 'Pump den Ballon und halte ihn 8 Sekunden lang im grünen Bereich. Zu viel und er platzt!' },
    { id: 'schiebe', icon: '🧩', name: 'Schiebepuzzle', desc: 'Schieb die Kanonen-Teile in die richtige Reihenfolge. Höchstens 60 Züge.' },
  );
  const T = (c, s, x, y, size, col, al) => { c.font = `700 ${size || 14}px Fredoka, system-ui, sans-serif`; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillStyle = col || '#fff'; c.fillText(s, x, y); };

  // ---------- Maulwurf hauen: 3×3 Löcher, Maulwürfe und Igel tauchen auf ----------
  REG.maulwurf = x => {
    const { c, cv, pt, st, W, H, burst, finish, hud, sky } = x;
    const holes = []; for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) holes.push({ x: 70 + q * 110, y: 150 + r * 100, up: 0, life: 0, hedge: false, hit: 0 });
    const G = { n: 0, time: 25, spawn: 0.5, oops: 0 };
    cv.addEventListener('pointerdown', e => { if (st.over) return; const [px, py] = pt(e);
      holes.forEach(h => { if (h.up > 0.5 && !h.hit && Math.abs(px - h.x) < 42 && py > h.y - 60 && py < h.y + 20) { h.hit = 0.3; h.life = Math.min(h.life, 0.3);
        if (h.hedge) { G.n = Math.max(0, G.n - 2); G.oops = 0.5; burst(h.x, h.y - 20, '#8a6a4a', 12); } else { G.n++; burst(h.x, h.y - 25, '#ffd23f', 12); } } });
      if (G.n >= 18) finish(true, '18 Maulwürfe erwischt!'); });
    G.step = dt => {
      G.time -= dt; G.spawn -= dt; G.oops = Math.max(0, G.oops - dt);
      if (G.spawn <= 0 && !st.over) { G.spawn = Math.max(0.35, 0.75 - st.t * 0.015); const free = holes.filter(h => h.life <= 0); if (free.length) { const h = free[Math.floor(Math.random() * free.length)]; h.life = 1.1 - Math.min(0.4, st.t * 0.015); h.hedge = Math.random() < 0.2; h.hit = 0; } }
      holes.forEach(h => { h.life -= dt; h.hit = Math.max(0, h.hit - dt); h.up += ((h.life > 0 ? 1 : 0) - h.up) * Math.min(1, dt * 14); });
      if (!st.over && G.time <= 0) finish(false, G.n + ' von 18 erwischt');
      sky(c, st.t); c.fillStyle = '#6a9a3a'; c.fillRect(0, 90, W, H - 90); c.fillStyle = 'rgba(0,0,0,0.06)'; for (let q = 0; q < 40; q++) c.fillRect((q * 73) % W, 95 + (q * 41) % (H - 100), 3, 6);
      holes.forEach(h => {
        c.fillStyle = '#3a2614'; c.beginPath(); c.ellipse(h.x, h.y, 40, 14, 0, 0, TAU); c.fill();
        if (h.up > 0.02) { c.save(); c.beginPath(); c.rect(h.x - 45, h.y - 90, 90, 90); c.clip(); const yy = h.y + 10 - h.up * 55;
          if (h.hedge) { c.fillStyle = '#6a4a2a'; for (let q = 0; q < 9; q++) { const a = Math.PI + q / 8 * Math.PI; c.beginPath(); c.moveTo(h.x + Math.cos(a) * 22, yy + 10 + Math.sin(a) * 22); c.lineTo(h.x + Math.cos(a) * 34, yy + 10 + Math.sin(a) * 34); c.lineTo(h.x + Math.cos(a + 0.2) * 22, yy + 10 + Math.sin(a + 0.2) * 22); c.fill(); } c.fillStyle = '#c9a07a'; c.beginPath(); c.arc(h.x, yy + 12, 22, 0, TAU); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(h.x - 7, yy + 6, 2.5, 0, TAU); c.arc(h.x + 7, yy + 6, 2.5, 0, TAU); c.arc(h.x, yy + 14, 3, 0, TAU); c.fill(); }
          else { c.fillStyle = '#6b4a35'; c.beginPath(); c.ellipse(h.x, yy + 14, 24, 28, 0, 0, TAU); c.fill(); c.fillStyle = '#e8b8a0'; c.beginPath(); c.ellipse(h.x, yy + 12, 9, 7, 0, 0, TAU); c.fill(); c.fillStyle = '#ff7a8a'; c.beginPath(); c.arc(h.x, yy + 8, 3.5, 0, TAU); c.fill();
            c.fillStyle = '#111'; if (h.hit) { c.font = '700 12px sans-serif'; c.textAlign = 'center'; c.fillText('x  x', h.x, yy - 4); } else { c.beginPath(); c.arc(h.x - 8, yy - 4, 2.6, 0, TAU); c.arc(h.x + 8, yy - 4, 2.6, 0, TAU); c.fill(); } c.fillStyle = '#fff'; c.fillRect(h.x - 3, yy + 17, 6, 5); }
          c.restore(); }
        c.fillStyle = '#5a3a1f'; c.beginPath(); c.ellipse(h.x, h.y + 4, 42, 10, 0, 0, Math.PI); c.fill();
        if (h.hit && !h.hedge) { c.save(); c.translate(h.x + 18, h.y - 60); c.rotate(-0.6 + h.hit * 2); c.fillStyle = '#8a5a2b'; c.fillRect(-3, 0, 6, 40); c.fillStyle = '#6b6f78'; c.fillRect(-14, -8, 28, 14); c.restore(); }
      });
      if (G.oops) T(c, 'Autsch! −2', W / 2, 70, 22, '#ff8a7a');
      hud(c, '🐹 ' + G.n + ' / 18', '⏱ ' + Math.max(0, Math.ceil(G.time)) + ' s');
    };
    return G;
  };

  // ---------- Vogelflug: tippen zum Flattern, durch Lücken fliegen ----------
  REG.flug = x => {
    const { c, cv, st, W, H, burst, finish, hud, sky } = x;
    const G = { y: H / 2, vy: 0, pipes: [], n: 0, spawn: 0.6, started: false };
    cv.addEventListener('pointerdown', () => { if (st.over) return; G.started = true; G.vy = -260; });
    G.step = dt => {
      if (G.started && !st.over) {
        G.vy += 820 * dt; G.y += G.vy * dt; if (G.y < 52) { G.y = 52; G.vy = Math.max(0, G.vy); } G.spawn -= dt;
        if (G.spawn <= 0) { G.spawn = 1.5; G.pipes.push({ x: W + 30, gap: 110 + Math.random() * (H - 260), done: false }); }
        G.pipes.forEach(p => { p.x -= 130 * dt; if (!p.done && p.x < 80) { p.done = true; G.n++; burst(90, G.y, '#ffd23f', 8); } });
        G.pipes = G.pipes.filter(p => p.x > -40);
        const hit = G.y > H - 30 || G.pipes.some(p => Math.abs(p.x - 90) < 32 && (G.y - 12 < p.gap - 62 || G.y + 12 > p.gap + 62));
        if (hit) { burst(90, G.y, '#fff', 20); finish(false, G.n + ' von 10 Lücken'); }
        else if (G.n >= 10) finish(true, '10 Lücken geschafft!');
      }
      sky(c, st.t);
      G.pipes.forEach(p => { [[50, p.gap - 62], [p.gap + 62, H - 22]].forEach(([a, b]) => { const g = c.createLinearGradient(p.x - 26, 0, p.x + 26, 0); g.addColorStop(0, '#8a8f98'); g.addColorStop(0.5, '#d9dde3'); g.addColorStop(1, '#6b6f78'); c.fillStyle = g; c.fillRect(p.x - 24, a, 48, b - a); c.fillStyle = '#c9a46a'; c.fillRect(p.x - 30, a === 50 ? b - 12 : a, 60, 12); }); });
      // Vogel
      c.save(); c.translate(90, G.y); c.rotate(Math.max(-0.5, Math.min(1, G.vy / 500)));
      c.fillStyle = '#f2a33a'; c.beginPath(); c.ellipse(0, 0, 16, 12, 0, 0, TAU); c.fill(); c.fillStyle = '#ffd88a'; c.beginPath(); c.ellipse(-2, 4, 9, 6, 0, 0, TAU); c.fill();
      const fl = Math.sin(st.t * 22) * (G.vy < 0 ? 1 : 0.3); c.fillStyle = '#d9822a'; c.beginPath(); c.ellipse(-4, -2 - fl * 6, 9, 5, -0.4 - fl * 0.6, 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(7, -4, 4, 0, TAU); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(8.5, -4, 2, 0, TAU); c.fill(); c.fillStyle = '#e2473b'; c.beginPath(); c.moveTo(13, 0); c.lineTo(21, 2); c.lineTo(13, 5); c.fill(); c.restore();
      if (!G.started) T(c, 'Tippen zum Losfliegen', W / 2, H / 2 - 60, 18, '#fff');
      hud(c, '🐦 ' + G.n + ' / 10', '');
    };
    return G;
  };

  // ---------- Zielwurf: Schleuder ziehen und loslassen, Krüge treffen ----------
  REG.zielwurf = x => {
    const { c, cv, pt, st, W, H, burst, finish, hud, sky } = x;
    const AX = 60, AY = H - 120;
    const G = { drag: null, ball: null, shots: 0, n: 0, jugs: [] };
    const jy = j => j.by + Math.sin(st.t * 2 + j.bob) * 6;
    const place = () => { G.jugs = []; for (let q = 0; q < 2; q++) G.jugs.push({ x: 190 + Math.random() * 140, by: 150 + Math.random() * 200, alive: true, bob: Math.random() * 6 }); };
    place();
    cv.addEventListener('pointerdown', e => { if (st.over || G.ball) return; G.drag = pt(e); });
    cv.addEventListener('pointermove', e => { if (G.drag) G.drag = pt(e); });
    const rel = () => { if (!G.drag || st.over) return; const dx = AX - G.drag[0], dy = AY - G.drag[1], d = Math.min(110, Math.hypot(dx, dy)); if (d > 15) { const a = Math.atan2(dy, dx); G.ball = { x: AX, y: AY, vx: Math.cos(a) * d * 5.4, vy: Math.sin(a) * d * 5.4 }; G.shots++; } G.drag = null; };
    cv.addEventListener('pointerup', rel); cv.addEventListener('pointercancel', rel);
    G.step = dt => {
      if (G.ball) { const b = G.ball; b.vy += 500 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        G.jugs.forEach(j => { if (j.alive && Math.hypot(b.x - j.x, b.y - jy(j)) < 22) { j.alive = false; G.n++; burst(j.x, jy(j), '#c0602a', 18); } });
        if (b.x > W + 20 || b.y > H || b.x < -20) { G.ball = null; if (G.jugs.every(j => !j.alive)) place(); if (G.n >= 5) finish(true, '5 Krüge getroffen!'); else if (G.shots >= 9) finish(false, G.n + ' von 5 Krügen'); } }
      sky(c, st.t);
      G.jugs.forEach(j => { if (!j.alive) return; const y = jy(j); c.fillStyle = '#5a3a1f'; c.fillRect(j.x - 1, 40, 2, y - 58); c.fillStyle = '#c0602a'; c.beginPath(); c.ellipse(j.x, y, 15, 18, 0, 0, TAU); c.fill(); c.fillRect(j.x - 7, y - 26, 14, 10); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(j.x - 9, y - 6, 4, 12); });
      // Schleuder
      c.strokeStyle = '#6b4a2a'; c.lineWidth = 8; c.beginPath(); c.moveTo(AX, H - 22); c.lineTo(AX, AY + 20); c.lineTo(AX - 14, AY - 8); c.moveTo(AX, AY + 20); c.lineTo(AX + 14, AY - 8); c.stroke();
      const pull = G.drag ? (() => { const dx = G.drag[0] - AX, dy = G.drag[1] - AY, d = Math.hypot(dx, dy), k = Math.min(1, 110 / (d || 1)); return [AX + dx * k, AY + dy * k]; })() : [AX, AY];
      c.strokeStyle = '#3a2614'; c.lineWidth = 3; c.beginPath(); c.moveTo(AX - 14, AY - 8); c.lineTo(pull[0], pull[1]); c.lineTo(AX + 14, AY - 8); c.stroke();
      if (G.drag) { const dx = AX - pull[0], dy = AY - pull[1]; let px = AX, py = AY, vx = dx * 5.4, vy = dy * 5.4; c.fillStyle = 'rgba(255,255,255,0.6)'; for (let q = 0; q < 10; q++) { for (let k = 0; k < 4; k++) { vy += 500 * 0.012; px += vx * 0.012; py += vy * 0.012; } c.beginPath(); c.arc(px, py, 2.5, 0, TAU); c.fill(); } }
      const bp = G.ball ? [G.ball.x, G.ball.y] : pull; c.fillStyle = '#555'; c.beginPath(); c.arc(bp[0], bp[1], 8, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.arc(bp[0] - 3, bp[1] - 3, 2.5, 0, TAU); c.fill();
      hud(c, '🏺 ' + G.n + ' / 5', 'Würfe ' + G.shots + ' / 9');
    };
    return G;
  };

  // ---------- Angeln: Haken senken, Fische fangen, Stiefel meiden ----------
  REG.angeln = x => {
    const { c, cv, st, W, H, burst, finish, hud } = x;
    const BX = W / 2, WY = 120;
    const G = { fish: [], n: 0, time: 30, hook: { y: WY - 20, st: 'up', got: null }, spawn: 0 };
    cv.addEventListener('pointerdown', () => { if (!st.over && G.hook.st === 'up') G.hook.st = 'down'; });
    G.step = dt => {
      G.time -= dt; G.spawn -= dt; const h = G.hook;
      if (G.spawn <= 0) { G.spawn = 0.7; const dir = Math.random() < 0.5 ? 1 : -1; G.fish.push({ x: dir > 0 ? -30 : W + 30, y: WY + 50 + Math.random() * (H - WY - 110), v: dir * (60 + Math.random() * 70), boot: Math.random() < 0.25, col: ['#ff8a3a', '#3fa9f5', '#ffd23f', '#ff6fae'][Math.floor(Math.random() * 4)] }); }
      G.fish.forEach(f => { if (f !== h.got) f.x += f.v * dt; }); G.fish = G.fish.filter(f => f === h.got || (f.x > -50 && f.x < W + 50));
      if (h.st === 'down') { h.y += 300 * dt; const f = G.fish.find(f => f !== h.got && Math.abs(f.x - BX) < 20 && Math.abs(f.y - h.y) < 14); if (f) { h.got = f; h.st = 'reel'; } else if (h.y > H - 40) h.st = 'reel'; }
      else if (h.st === 'reel') { h.y -= 340 * dt; if (h.got) { h.got.x = BX; h.got.y = h.y + 12; } if (h.y <= WY - 20) { h.y = WY - 20; h.st = 'up'; if (h.got) { const f = h.got; G.fish = G.fish.filter(q => q !== f); if (f.boot) { G.n = Math.max(0, G.n - 1); burst(BX, WY - 30, '#6b4a2a', 12); } else { G.n++; burst(BX, WY - 30, f.col, 14); } h.got = null; if (G.n >= 6) finish(true, '6 Fische gefangen!'); } } }
      if (!st.over && G.time <= 0) finish(false, G.n + ' von 6 Fischen');
      const g = c.createLinearGradient(0, 0, 0, WY); g.addColorStop(0, '#8ec5ff'); g.addColorStop(1, '#d8ecff'); c.fillStyle = g; c.fillRect(0, 0, W, WY);
      const wg = c.createLinearGradient(0, WY, 0, H); wg.addColorStop(0, '#2f8fb8'); wg.addColorStop(1, '#0f3a5c'); c.fillStyle = wg; c.fillRect(0, WY, W, H - WY);
      c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 2; c.beginPath(); for (let xx = 0; xx <= W; xx += 8) c.lineTo(xx, WY + Math.sin(xx * 0.06 + st.t * 3) * 2.5); c.stroke();
      c.fillStyle = '#3a6a2a'; for (let q = 0; q < 6; q++) { c.beginPath(); c.moveTo(20 + q * 64, H); c.quadraticCurveTo(10 + q * 64 + Math.sin(st.t + q) * 8, H - 40, 24 + q * 64, H - 70); c.lineTo(28 + q * 64, H); c.fill(); }
      // Boot + Angler-Rute
      c.fillStyle = '#8a5a2b'; c.beginPath(); c.moveTo(BX - 70, WY - 14); c.lineTo(BX + 50, WY - 14); c.lineTo(BX + 36, WY + 8); c.lineTo(BX - 58, WY + 8); c.fill(); c.strokeStyle = '#5a3a1f'; c.lineWidth = 3; c.beginPath(); c.moveTo(BX - 40, WY - 14); c.lineTo(BX, WY - 60); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(BX, WY - 60); c.lineTo(BX, h.y); c.stroke(); c.strokeStyle = '#ccc'; c.lineWidth = 2; c.beginPath(); c.arc(BX - 4, h.y, 5, 0, Math.PI); c.stroke();
      G.fish.forEach(f => { c.save(); c.translate(f.x, f.y); c.scale(f.v > 0 || f === h.got ? 1 : -1, 1); if (f === h.got) c.rotate(-1.4);
        if (f.boot) { c.fillStyle = '#4a3a2a'; c.fillRect(-8, -14, 14, 20); c.fillRect(-8, 2, 24, 8); c.fillStyle = '#2a2016'; c.fillRect(-8, 8, 24, 3); }
        else { c.fillStyle = f.col; c.beginPath(); c.ellipse(0, 0, 16, 8, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-14, 0); c.lineTo(-26, -8 + Math.sin(st.t * 12) * 2); c.lineTo(-26, 8 + Math.sin(st.t * 12) * 2); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(8, -2, 3, 0, TAU); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(9, -2, 1.5, 0, TAU); c.fill(); }
        c.restore(); });
      hud(c, '🐟 ' + G.n + ' / 6', '⏱ ' + Math.max(0, Math.ceil(G.time)) + ' s');
    };
    return G;
  };

  // ---------- Labyrinth: Kugel ziehen, Wände meiden ----------
  REG.labyrinth = x => {
    const { c, cv, pt, st, W, H, burst, finish, hud, star } = x;
    // 6×7-Gitter per Tiefensuche erzeugt
    const CO = 6, RO = 7, CS = 54, OX = (W - CO * CS) / 2, OY = 52;
    const cell = []; for (let r = 0; r < RO; r++) for (let q = 0; q < CO; q++) cell.push({ r, q, w: [1, 1, 1, 1], v: false }); // w: oben rechts unten links
    const at = (r, q) => cell[r * CO + q];
    (function dig(r, q) { const ce = at(r, q); ce.v = true; const d = [[-1, 0, 0, 2], [0, 1, 1, 3], [1, 0, 2, 0], [0, -1, 3, 1]].sort(() => Math.random() - 0.5);
      d.forEach(([dr, dq, a, b]) => { const nr = r + dr, nq = q + dq; if (nr >= 0 && nr < RO && nq >= 0 && nq < CO && !at(nr, nq).v) { ce.w[a] = 0; at(nr, nq).w[b] = 0; dig(nr, nq); } }); })(0, 0);
    const walls = []; cell.forEach(ce => { const x0 = OX + ce.q * CS, y0 = OY + ce.r * CS; if (ce.w[0]) walls.push([x0, y0, x0 + CS, y0]); if (ce.w[3]) walls.push([x0, y0, x0, y0 + CS]); if (ce.r === RO - 1 && ce.w[2]) walls.push([x0, y0 + CS, x0 + CS, y0 + CS]); if (ce.q === CO - 1 && ce.w[1]) walls.push([x0 + CS, y0, x0 + CS, y0 + CS]);
      if (ce.w[1] && ce.q < CO - 1) walls.push([x0 + CS, y0, x0 + CS, y0 + CS]); if (ce.w[2] && ce.r < RO - 1) walls.push([x0, y0 + CS, x0 + CS, y0 + CS]); });
    const start = [OX + CS / 2, OY + CS / 2], goal = [OX + (CO - 0.5) * CS, OY + (RO - 0.5) * CS];
    const G = { b: start.slice(), drag: false, lives: 3, grace: 0 };
    const segD = (px, py, [x1, y1, x2, y2]) => { const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - x1 - t * dx, py - y1 - t * dy); };
    cv.addEventListener('pointerdown', e => { const p = pt(e); if (Math.hypot(p[0] - G.b[0], p[1] - G.b[1]) < 40) G.drag = true; });
    const up = () => { G.drag = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointermove', e => { if (!G.drag || st.over) return; const p = pt(e);
      // in kleinen Schritten bewegen, damit man nicht durch Wände springt
      const steps = Math.ceil(Math.hypot(p[0] - G.b[0], p[1] - G.b[1]) / 4);
      for (let k = 0; k < steps; k++) { const nx = G.b[0] + (p[0] - G.b[0]) / (steps - k), ny = G.b[1] + (p[1] - G.b[1]) / (steps - k);
        if (walls.some(w => segD(nx, ny, w) < 9)) { if (G.grace <= 0) { G.lives--; G.grace = 0.8; burst(nx, ny, '#ff6a3a', 14); if (G.lives <= 0) finish(false, 'Zu oft angestoßen'); } G.b = start.slice(); G.drag = false; return; }
        G.b = [nx, ny]; }
      if (Math.hypot(G.b[0] - goal[0], G.b[1] - goal[1]) < 16) { burst(goal[0], goal[1], '#ffd23f', 24); finish(true, 'Ziel erreicht!'); } });
    G.step = dt => {
      G.grace -= dt;
      c.fillStyle = '#2a3a2a'; c.fillRect(0, 0, W, H); c.fillStyle = '#3a5a3a'; c.fillRect(OX, OY, CO * CS, RO * CS);
      c.strokeStyle = '#d9c9a0'; c.lineWidth = 6; c.lineCap = 'round'; walls.forEach(w => { c.beginPath(); c.moveTo(w[0], w[1]); c.lineTo(w[2], w[3]); c.stroke(); }); c.lineCap = 'butt';
      star(c, goal[0], goal[1], 14, st.t, '#ffd23f');
      c.fillStyle = G.grace > 0 && Math.sin(st.t * 40) > 0 ? '#ff8a7a' : '#4be3ff'; c.beginPath(); c.arc(G.b[0], G.b[1], 8, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(G.b[0] - 2.5, G.b[1] - 2.5, 2.5, 0, TAU); c.fill();
      if (!G.drag && !st.over) T(c, 'Kugel festhalten und ziehen', W / 2, H - 14, 13, 'rgba(255,255,255,0.7)');
      hud(c, '🌀 Labyrinth', '❤️ ' + G.lives);
    };
    return G;
  };

  // ---------- Kopfrechnen ----------
  REG.rechnen = x => {
    const { c, cv, pt, st, W, H, burst, finish, hud, rr } = x;
    const G = { n: 0, err: 0, time: 40, q: null, fl: 0, ok: false };
    const next = () => { const op = ['+', '−', '×'][Math.floor(Math.random() * (G.n < 3 ? 2 : 3))]; let a, b, r;
      if (op === '×') { a = 2 + Math.floor(Math.random() * 8); b = 2 + Math.floor(Math.random() * 8); r = a * b; } else if (op === '+') { a = 5 + Math.floor(Math.random() * 45); b = 5 + Math.floor(Math.random() * 45); r = a + b; } else { a = 20 + Math.floor(Math.random() * 60); b = 3 + Math.floor(Math.random() * (a - 5)); r = a - b; }
      const opts = new Set([r]); while (opts.size < 3) { const d = r + (Math.floor(Math.random() * 7) - 3) * (op === '×' ? a > 5 ? 1 : 2 : 1) + (Math.random() < 0.5 ? 10 : 0) * (Math.random() < 0.3 ? 1 : 0); if (d !== r && d >= 0) opts.add(d); }
      G.q = { s: a + ' ' + op + ' ' + b, r, o: [...opts].sort(() => Math.random() - 0.5) }; };
    next();
    cv.addEventListener('pointerdown', e => { if (st.over) return; const [px, py] = pt(e); if (py < 260 || py > 330) return; const i = Math.floor((px - 20) / ((W - 40) / 3)); if (i < 0 || i > 2) return;
      if (G.q.o[i] === G.q.r) { G.n++; G.ok = true; burst(20 + (i + 0.5) * (W - 40) / 3, 295, '#5ee07a', 14); } else { G.err++; G.ok = false; burst(20 + (i + 0.5) * (W - 40) / 3, 295, '#ff6a3a', 10); } G.fl = 0.35;
      if (G.n >= 8) finish(true, '8 Aufgaben gelöst!'); else if (G.err > 2) finish(false, 'Zu viele Fehler'); else next(); });
    G.step = dt => {
      G.time -= dt; G.fl -= dt; if (!st.over && G.time <= 0) finish(false, G.n + ' von 8 gelöst');
      c.fillStyle = '#23402f'; c.fillRect(0, 0, W, H); c.strokeStyle = '#8a5a2b'; c.lineWidth = 12; c.strokeRect(6, 6, W - 12, H - 12);
      c.fillStyle = 'rgba(255,255,255,0.05)'; for (let q = 0; q < 20; q++) c.fillRect((q * 83) % W, (q * 57) % H, 40, 2);
      if (G.fl > 0) { c.fillStyle = G.ok ? 'rgba(94,224,122,0.15)' : 'rgba(255,106,58,0.15)'; c.fillRect(0, 0, W, H); }
      T(c, G.q.s + ' = ?', W / 2, 170, 44, '#f4f1e8');
      G.q.o.forEach((o, i) => { const bw = (W - 40) / 3, bx = 20 + i * bw; c.fillStyle = '#f4f1e8'; rr(c, bx + 6, 262, bw - 12, 66, 12); c.fill(); T(c, String(o), bx + bw / 2, 296, 28, '#23402f'); });
      c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(30, H - 60, W - 60, 10); c.fillStyle = '#ffd23f'; c.fillRect(30, H - 60, (W - 60) * Math.max(0, G.time / 40), 10);
      hud(c, '🧮 ' + G.n + ' / 8', 'Fehler ' + G.err + ' / 2');
    };
    return G;
  };

  // ---------- Schnellzünder: Reaktionstest ----------
  REG.reaktion = x => {
    const { c, cv, st, W, H, burst, finish, hud } = x;
    const G = { round: 0, times: [], wait: 1.5 + Math.random() * 2, green: false, gt: 0, msg: '', mt: 0, early: 0 };
    cv.addEventListener('pointerdown', () => { if (st.over) return;
      if (G.green) { const rt = G.gt; G.times.push(rt); G.green = false; G.round++; G.msg = (rt * 1000 | 0) + ' ms'; G.mt = 1; burst(W / 2 + 60, 250, '#ffd23f', 24);
        if (G.round >= 5) { const avg = G.times.reduce((a, b) => a + b, 0) / G.times.length; avg < 0.45 ? finish(true, 'Schnitt ' + (avg * 1000 | 0) + ' ms!') : finish(false, 'Schnitt ' + (avg * 1000 | 0) + ' ms'); } else G.wait = 1.2 + Math.random() * 2.3; }
      else if (G.wait > 0) { G.early++; G.msg = 'Zu früh!'; G.mt = 1; G.wait = 1.2 + Math.random() * 2.3; if (G.early >= 3) finish(false, '3-mal zu früh getippt'); } });
    G.step = dt => {
      G.mt -= dt; if (G.green) G.gt += dt; else if (G.wait > 0 && (G.wait -= dt) <= 0) { G.green = true; G.gt = 0; }
      if (G.green && G.gt > 2) { G.green = false; G.times.push(2); G.round++; G.wait = 1.5; if (G.round >= 5) finish(false, 'Zu langsam'); }
      c.fillStyle = G.green ? '#1f4a2a' : '#3a1a1a'; c.fillRect(0, 0, W, H);
      // Kanone mit Lunte
      c.fillStyle = '#3b3f46'; c.save(); c.translate(W / 2 - 30, 280); c.rotate(-0.4); c.fillRect(0, -18, 120, 36); c.restore(); c.fillStyle = '#6b4a2a'; c.beginPath(); c.arc(W / 2 - 20, 300, 28, 0, TAU); c.fill(); c.fillStyle = '#3a2614'; c.beginPath(); c.arc(W / 2 - 20, 300, 8, 0, TAU); c.fill();
      c.strokeStyle = '#a0522d'; c.lineWidth = 3; c.beginPath(); c.moveTo(W / 2 - 30, 268); c.quadraticCurveTo(W / 2 - 70, 230, W / 2 - 100, 250); c.stroke();
      if (G.green) { c.fillStyle = '#5ee07a'; for (let q = 0; q < 6; q++) { c.beginPath(); c.arc(W / 2 - 100 + Math.cos(st.t * 30 + q) * 6, 250 + Math.sin(st.t * 30 + q) * 6, 3, 0, TAU); c.fill(); } T(c, 'JETZT!', W / 2, 140, 46, '#5ee07a'); }
      else T(c, G.wait > 0 ? 'Warte …' : '', W / 2, 140, 30, '#ff8a7a');
      if (G.mt > 0) T(c, G.msg, W / 2, 200, 24, '#fff');
      T(c, G.times.map(t => (t * 1000 | 0)).join(' · '), W / 2, H - 50, 14, 'rgba(255,255,255,0.7)');
      hud(c, '⚡ Runde ' + Math.min(5, G.round + 1) + ' / 5', 'Zu früh ' + G.early + ' / 3');
    };
    return G;
  };

  // ---------- Ballonpumpe: Wert im grünen Bereich halten ----------
  REG.pumpe = x => {
    const { c, cv, st, W, H, burst, finish, hud, sky } = x;
    const G = { v: 0.2, inside: 0, pump: 0, lo: 0.55, hi: 0.75, drift: 0 };
    cv.addEventListener('pointerdown', () => { if (st.over) return; G.v += 0.07; G.pump = 0.15; if (G.v >= 1) { burst(W / 2, 200, '#e2473b', 30); finish(false, 'Peng! Geplatzt'); } });
    G.step = dt => {
      G.pump = Math.max(0, G.pump - dt);
      if (!st.over) { G.v = Math.max(0, G.v - dt * (0.12 + st.t * 0.006)); G.drift += dt; const c0 = 0.65 + Math.sin(G.drift * 0.5) * 0.1; G.lo = c0 - 0.1; G.hi = c0 + 0.1; if (G.v >= G.lo && G.v <= G.hi) G.inside += dt; if (G.inside >= 8) finish(true, '8 Sekunden gehalten!'); if (st.t > 40) finish(false, Math.floor(G.inside) + ' von 8 Sekunden'); }
      sky(c, st.t);
      const r = 30 + G.v * 90, by = 240 - G.v * 30;
      c.strokeStyle = '#ddd'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(W / 2 - 40, by + r); c.quadraticCurveTo(W / 2 - 60, by + r + 40, W / 2 - 80, H - 80); c.stroke();
      const g = c.createRadialGradient(W / 2 - 40 - r * 0.3, by - r * 0.3, r * 0.1, W / 2 - 40, by, r); g.addColorStop(0, '#ff9a8a'); g.addColorStop(1, G.v > 0.9 ? '#ff2a1a' : '#e2473b'); c.fillStyle = g;
      c.beginPath(); c.ellipse(W / 2 - 40 + (G.v > 0.9 ? Math.sin(st.t * 60) * 2 : 0), by, r * 0.9, r, 0, 0, TAU); c.fill(); c.fillStyle = '#b8322a'; c.beginPath(); c.moveTo(W / 2 - 46, by + r - 2); c.lineTo(W / 2 - 34, by + r - 2); c.lineTo(W / 2 - 40, by + r + 8); c.fill();
      // Pumpe
      const px = W - 90, py = H - 120; c.fillStyle = '#5a6a7a'; c.fillRect(px, py - 60, 30, 80); c.fillStyle = '#3a4a5a'; c.fillRect(px - 20, py + 20, 70, 10); c.fillStyle = '#8a5a2b'; c.fillRect(px - 10, py - 90 + G.pump * 160, 50, 10); c.fillStyle = '#6b6f78'; c.fillRect(px + 12, py - 80 + G.pump * 160, 6, 22);
      // Anzeige
      const gx = W - 30, gy0 = 70, gh = 260; c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(gx, gy0, 16, gh); c.fillStyle = 'rgba(94,224,122,0.7)'; c.fillRect(gx, gy0 + gh * (1 - G.hi), 16, gh * (G.hi - G.lo)); c.fillStyle = '#ff6a3a'; c.fillRect(gx, gy0, 16, gh * 0.1);
      c.fillStyle = '#fff'; c.fillRect(gx - 6, gy0 + gh * (1 - Math.min(1, G.v)) - 2, 28, 4);
      T(c, 'Tippen = pumpen', W / 2, H - 40, 14, 'rgba(255,255,255,0.75)');
      hud(c, '🎈 ' + G.inside.toFixed(1).replace('.', ',') + ' / 8 s', '');
    };
    return G;
  };

  // ---------- Schiebepuzzle 3×3 ----------
  REG.schiebe = x => {
    const { c, cv, pt, st, W, H, burst, finish, hud, rr } = x;
    const N = 3, S = 96, OX = (W - N * S) / 2, OY = 90;
    let b = [1, 2, 3, 4, 5, 6, 7, 8, 0];
    const nb = i => [i - 3, i + 3, i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1].filter(j => j >= 0 && j < 9);
    let e = 8, prev = -1; for (let k = 0; k < 26; k++) { const o = nb(e).filter(j => j !== prev); const j = o[Math.floor(Math.random() * o.length)]; b[e] = b[j]; b[j] = 0; prev = e; e = j; }
    if (b.every((v, i) => v === (i + 1) % 9)) { b[e] = b[nb(e)[0]]; b[nb(e)[0]] = 0; }
    const G = { moves: 0, anim: {} };
    cv.addEventListener('pointerdown', ev => { if (st.over) return; const [px, py] = pt(ev); const q = Math.floor((px - OX) / S), r = Math.floor((py - OY) / S); if (q < 0 || q > 2 || r < 0 || r > 2) return; const i = r * 3 + q, z = b.indexOf(0);
      if (nb(z).includes(i)) { b[z] = b[i]; b[i] = 0; G.moves++; G.anim[b[z]] = { from: i, t: 0 }; if (b.every((v, k) => v === (k + 1) % 9)) { burst(W / 2, OY + 1.5 * S, '#ffd23f', 30); finish(true, 'In ' + G.moves + ' Zügen gelöst!'); } else if (G.moves >= 60) finish(false, '60 Züge verbraucht'); } });
    // Teile zeigen gemeinsam eine Kanone (Bild in 3×3 zerschnitten)
    const pic = document.createElement('canvas'); pic.width = pic.height = N * S; { const p = pic.getContext('2d'), Z = N * S;
      const g = p.createLinearGradient(0, 0, 0, Z); g.addColorStop(0, '#8ec5ff'); g.addColorStop(1, '#ffe0a8'); p.fillStyle = g; p.fillRect(0, 0, Z, Z); p.fillStyle = '#ffd23f'; p.beginPath(); p.arc(Z * 0.8, Z * 0.2, 30, 0, TAU); p.fill();
      p.fillStyle = '#6a9a3a'; p.fillRect(0, Z * 0.78, Z, Z * 0.22); p.save(); p.translate(Z * 0.4, Z * 0.62); p.rotate(-0.5); p.fillStyle = '#3b3f46'; p.fillRect(-20, -26, 170, 52); p.fillStyle = '#c98a2e'; p.fillRect(40, -28, 10, 56); p.fillRect(110, -28, 10, 56); p.fillStyle = '#1a1a1a'; p.beginPath(); p.ellipse(150, 0, 8, 22, 0, 0, TAU); p.fill(); p.restore();
      p.fillStyle = '#6b4a2a'; p.beginPath(); p.arc(Z * 0.36, Z * 0.72, 46, 0, TAU); p.fill(); p.strokeStyle = '#3a2614'; p.lineWidth = 6; for (let q = 0; q < 6; q++) { const a = q / 6 * TAU; p.beginPath(); p.moveTo(Z * 0.36, Z * 0.72); p.lineTo(Z * 0.36 + Math.cos(a) * 44, Z * 0.72 + Math.sin(a) * 44); p.stroke(); }
      p.fillStyle = '#333'; [0, 1, 2].forEach(q => { p.beginPath(); p.arc(Z * 0.72 + q * 20, Z * 0.84, 10, 0, TAU); p.fill(); }); }
    G.step = dt => {
      c.fillStyle = '#3a2616'; c.fillRect(0, 0, W, H); c.fillStyle = '#22160c'; rr(c, OX - 8, OY - 8, N * S + 16, N * S + 16, 12); c.fill();
      b.forEach((v, i) => { if (!v) return; let q = i % 3, r = Math.floor(i / 3); const a = G.anim[v]; if (a && a.t < 1) { a.t = Math.min(1, a.t + dt * 8); const fq = a.from % 3, fr = Math.floor(a.from / 3); q = fq + (q - fq) * a.t; r = fr + (r - fr) * a.t; }
        const sx = ((v - 1) % 3) * S, sy = Math.floor((v - 1) / 3) * S, dx = OX + q * S, dy = OY + r * S;
        c.save(); rr(c, dx + 2, dy + 2, S - 4, S - 4, 8); c.clip(); c.drawImage(pic, sx, sy, S, S, dx, dy, S, S); c.restore();
        c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2; rr(c, dx + 2, dy + 2, S - 4, S - 4, 8); c.stroke(); T(c, String(v), dx + 14, dy + 14, 12, 'rgba(0,0,0,0.5)'); });
      c.globalAlpha = 0.9; c.drawImage(pic, W / 2 - 40, OY + N * S + 18, 80, 80); c.globalAlpha = 1; T(c, 'Vorlage', W / 2 + 70, OY + N * S + 58, 13, 'rgba(255,255,255,0.7)');
      hud(c, '🧩 Züge ' + G.moves + ' / 60', '');
    };
    return G;
  };
})(window);
