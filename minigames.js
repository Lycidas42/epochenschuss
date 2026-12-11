// Epochenschuss – Minispiele (Runde 9, Nico): kurze Spiele, die bei Erfolg kleine Boni geben.
// ESMini.play(id, host, done): zeichnet ins Element host, ruft done(gewonnen, text) am Ende auf.
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const GAMES = [
    { id: 'sterne', icon: '⭐', name: 'Sternenfang', desc: 'Fang 15 fallende Sterne mit dem Korb. Bomben kosten 3 Sterne. 25 Sekunden.' },
    { id: 'tauben', icon: '🎯', name: 'Tontauben', desc: 'Tippe 12 fliegende Tontauben an, bevor sie wieder fallen. 25 Sekunden.' },
    { id: 'memory', icon: '🃏', name: 'Memory', desc: 'Finde alle 8 Paare mit höchstens 24 Zügen.' },
    { id: 'turm', icon: '🧱', name: 'Turmbau', desc: 'Lass 8 schwingende Blöcke aufeinander fallen. Nach 3 Fehlwürfen ist Schluss.' },
  ];
  const W = 360, H = 440;
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
  function star(c, x, y, r, rot, col) {
    c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.beginPath();
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, rad = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
    c.closePath(); c.fill(); c.strokeStyle = 'rgba(120,80,0,0.6)'; c.lineWidth = 1.2; c.stroke(); c.restore();
  }
  function sky(c, t) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b3a67'); g.addColorStop(1, '#f2a65a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 30; i++) { const x = (i * 97.3) % W, y = (i * 53.1) % (H * 0.5); c.globalAlpha = 0.3 + 0.3 * Math.sin(t * 2 + i); c.fillRect(x, y, 1.6, 1.6); } c.globalAlpha = 1;
    c.fillStyle = '#5a7a3a'; c.beginPath(); c.moveTo(0, H - 40); c.quadraticCurveTo(W * 0.3, H - 70, W * 0.6, H - 45); c.quadraticCurveTo(W * 0.85, H - 30, W, H - 50); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    c.fillStyle = '#7a5a3a'; c.fillRect(0, H - 22, W, 22);
  }
  function hud(c, left, right) {
    c.fillStyle = 'rgba(0,0,0,0.45)'; rr(c, 8, 8, W - 16, 30, 10); c.fill();
    c.font = '700 15px Fredoka, system-ui, sans-serif'; c.fillStyle = '#fff'; c.textBaseline = 'middle';
    c.textAlign = 'left'; c.fillText(left, 18, 23); c.textAlign = 'right'; c.fillText(right, W - 18, 23);
  }

  function play(id, host, done) {
    host.innerHTML = '';
    const cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; cv.className = 'mg-cv'; cv.style.touchAction = 'none'; host.appendChild(cv);
    const c = cv.getContext('2d'); c.scale(dpr, dpr);
    const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    const st = { t: 0, over: false, parts: [] };
    const burst = (x, y, col, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, sp = 60 + Math.random() * 140; st.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.6, col }); } };
    const parts = dt => { st.parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt; }); st.parts = st.parts.filter(p => p.life > 0); st.parts.forEach(p => { c.globalAlpha = Math.max(0, p.life / 0.6); c.fillStyle = p.col; c.fillRect(p.x - 2, p.y - 2, 4, 4); }); c.globalAlpha = 1; };
    let G; // aktuelles Spiel
    const finish = (win, txt) => { if (st.over) return; st.over = true; st.end = { win, txt, t: 0 }; setTimeout(() => done(win, txt), 1300); };

    if (id === 'sterne') {
      G = { x: W / 2, items: [], n: 0, spawn: 0, time: 25 };
      const mv = e => { G.x = Math.max(30, Math.min(W - 30, pt(e)[0])); };
      cv.addEventListener('pointermove', mv); cv.addEventListener('pointerdown', mv);
      G.step = dt => {
        G.time -= dt; G.spawn -= dt;
        if (G.spawn <= 0) { G.spawn = 0.42 - Math.min(0.2, st.t * 0.006); G.items.push({ x: 20 + Math.random() * (W - 40), y: 40, v: 130 + Math.random() * 80 + st.t * 4, bomb: Math.random() < 0.22, rot: 0 }); }
        G.items.forEach(it => { it.y += it.v * dt; it.rot += dt * 3;
          if (!it.got && it.y > H - 62 && it.y < H - 36 && Math.abs(it.x - G.x) < 34) { it.got = true; if (it.bomb) { G.n = Math.max(0, G.n - 3); burst(it.x, it.y, '#ff6a3a', 18); G.shake = 0.3; } else { G.n++; burst(it.x, it.y, '#ffd23f', 10); } } });
        G.items = G.items.filter(it => !it.got && it.y < H + 20);
        G.shake = Math.max(0, (G.shake || 0) - dt);
        if (G.n >= 15) finish(true, '15 Sterne gefangen!'); else if (G.time <= 0) finish(false, G.n + ' von 15 Sternen');
        sky(c, st.t); c.save(); if (G.shake) c.translate(Math.sin(st.t * 80) * 4, 0);
        G.items.forEach(it => { if (it.bomb) { c.fillStyle = '#222'; c.beginPath(); c.arc(it.x, it.y, 11, 0, TAU); c.fill(); c.strokeStyle = '#c98a3e'; c.lineWidth = 2; c.beginPath(); c.moveTo(it.x + 5, it.y - 8); c.quadraticCurveTo(it.x + 10, it.y - 16, it.x + 6, it.y - 18); c.stroke(); c.fillStyle = Math.sin(st.t * 30) > 0 ? '#ffd23f' : '#ff6a3a'; c.beginPath(); c.arc(it.x + 6, it.y - 18, 2.6, 0, TAU); c.fill(); }
          else star(c, it.x, it.y, 12, it.rot, '#ffd23f'); });
        // Korb
        const bx = G.x, by = H - 48; c.fillStyle = '#8a5a2b'; c.beginPath(); c.moveTo(bx - 34, by - 12); c.lineTo(bx + 34, by - 12); c.lineTo(bx + 26, by + 16); c.lineTo(bx - 26, by + 16); c.closePath(); c.fill();
        c.strokeStyle = '#5a3a1f'; c.lineWidth = 1.5; for (let q = -2; q <= 2; q++) { c.beginPath(); c.moveTo(bx + q * 12, by - 12); c.lineTo(bx + q * 9.5, by + 16); c.stroke(); } for (let q = 0; q < 3; q++) { c.beginPath(); c.moveTo(bx - 32 + q * 3, by - 4 + q * 7); c.lineTo(bx + 32 - q * 3, by - 4 + q * 7); c.stroke(); }
        c.fillStyle = '#c98a3e'; rr(c, bx - 37, by - 15, 74, 5, 2); c.fill();
        c.restore(); hud(c, '⭐ ' + G.n + ' / 15', '⏱ ' + Math.max(0, Math.ceil(G.time)) + ' s');
      };
    } else if (id === 'tauben') {
      G = { items: [], n: 0, spawn: 0.4, time: 25 };
      cv.addEventListener('pointerdown', e => { const [x, y] = pt(e); let hit = false;
        G.items.forEach(it => { if (!it.hit && Math.hypot(it.x - x, it.y - y) < 26) { it.hit = true; hit = true; G.n++; burst(it.x, it.y, '#e2763c', 16); } });
        G.flash = { x, y, t: 0.25, hit }; });
      G.step = dt => {
        G.time -= dt; G.spawn -= dt;
        if (G.spawn <= 0) { G.spawn = 0.85 + Math.random() * 0.4; const n = Math.random() < 0.3 ? 2 : 1; for (let k = 0; k < n; k++) { const L = Math.random() < 0.5; G.items.push({ x: L ? -10 : W + 10, y: H - 40, vx: (L ? 1 : -1) * (90 + Math.random() * 90), vy: -(300 + Math.random() * 90), rot: 0 }); } }
        G.items.forEach(it => { it.x += it.vx * dt; it.y += it.vy * dt; it.vy += 260 * dt; it.rot += dt * 8; });
        G.items = G.items.filter(it => !it.hit && it.y < H + 30);
        if (G.n >= 12) finish(true, '12 Tontauben getroffen!'); else if (G.time <= 0) finish(false, G.n + ' von 12 Tauben');
        sky(c, st.t);
        G.items.forEach(it => { c.save(); c.translate(it.x, it.y); c.scale(1, 0.45 + 0.2 * Math.abs(Math.sin(it.rot))); c.fillStyle = '#e2763c'; c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fill(); c.fillStyle = '#b5532a'; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.arc(-5, -5, 4, 0, TAU); c.fill(); c.restore(); });
        if (G.flash) { G.flash.t -= dt; c.strokeStyle = G.flash.hit ? '#5ee07a' : 'rgba(255,255,255,0.7)'; c.lineWidth = 2; c.beginPath(); c.arc(G.flash.x, G.flash.y, 26 - G.flash.t * 40, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(G.flash.x - 8, G.flash.y); c.lineTo(G.flash.x + 8, G.flash.y); c.moveTo(G.flash.x, G.flash.y - 8); c.lineTo(G.flash.x, G.flash.y + 8); c.stroke(); if (G.flash.t <= 0) G.flash = null; }
        hud(c, '🎯 ' + G.n + ' / 12', '⏱ ' + Math.max(0, Math.ceil(G.time)) + ' s');
      };
    } else if (id === 'memory') {
      const ic = ['⭐', '🔥', '💎', '🍀', '⚡', '🌙', '🎈', '🍎'], deck = ic.concat(ic).sort(() => Math.random() - 0.5);
      G = { cards: deck.map((s, i) => ({ s, i, open: 0, done: false, flip: 0 })), sel: [], moves: 0, wait: 0, pairs: 0 };
      const cw = 74, ch = 86, gx = (W - cw * 4 - 12 * 3) / 2, gy = 62;
      const pos = i => [gx + (i % 4) * (cw + 12), gy + Math.floor(i / 4) * (ch + 10)];
      cv.addEventListener('pointerdown', e => { if (G.wait > 0 || st.over) return; const [x, y] = pt(e);
        G.cards.forEach(cd => { const [px, py] = pos(cd.i); if (x > px && x < px + cw && y > py && y < py + ch && !cd.open && !cd.done && G.sel.length < 2) { cd.open = 1; G.sel.push(cd); } });
        if (G.sel.length === 2) { G.moves++; const [a, b] = G.sel; if (a.s === b.s) { a.done = b.done = true; G.pairs++; G.sel = []; const [px, py] = pos(b.i); burst(px + cw / 2, py + ch / 2, '#ffd23f', 14); } else G.wait = 0.75; } });
      G.step = dt => {
        if (G.wait > 0) { G.wait -= dt; if (G.wait <= 0) { G.sel.forEach(cd => { cd.open = 0; }); G.sel = []; } }
        G.cards.forEach(cd => { const tg = cd.open || cd.done ? 1 : 0; cd.flip += (tg - cd.flip) * Math.min(1, dt * 12); });
        if (G.pairs === 8) finish(true, 'Alle Paare in ' + G.moves + ' Zügen!'); else if (G.moves >= 24 && G.wait <= 0 && !G.sel.length) finish(false, 'Keine Züge mehr');
        sky(c, st.t);
        G.cards.forEach(cd => { const [px, py] = pos(cd.i), f = Math.abs(cd.flip * 2 - 1), face = cd.flip > 0.5;
          c.save(); c.translate(px + cw / 2, py + ch / 2); c.scale(Math.max(0.05, f), 1);
          c.fillStyle = 'rgba(0,0,0,0.3)'; rr(c, -cw / 2 + 2, -ch / 2 + 3, cw, ch, 10); c.fill();
          if (face) { c.fillStyle = cd.done ? '#fff6d0' : '#fff'; rr(c, -cw / 2, -ch / 2, cw, ch, 10); c.fill(); c.font = '34px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(cd.s, 0, 2); if (cd.done) { c.strokeStyle = '#ffd23f'; c.lineWidth = 3; rr(c, -cw / 2, -ch / 2, cw, ch, 10); c.stroke(); } }
          else { const g = c.createLinearGradient(0, -ch / 2, 0, ch / 2); g.addColorStop(0, '#c0602a'); g.addColorStop(1, '#8a3a1a'); c.fillStyle = g; rr(c, -cw / 2, -ch / 2, cw, ch, 10); c.fill(); c.strokeStyle = 'rgba(255,220,150,0.6)'; c.lineWidth = 2; rr(c, -cw / 2 + 5, -ch / 2 + 5, cw - 10, ch - 10, 7); c.stroke(); c.font = '700 22px Fredoka, system-ui'; c.fillStyle = 'rgba(255,230,180,0.85)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 1); }
          c.restore(); });
        hud(c, '🃏 Paare ' + G.pairs + ' / 8', 'Züge ' + G.moves + ' / 24');
      };
    } else if (id === 'turm') {
      G = { stack: [{ x: W / 2, w: 120 }], drop: null, miss: 0, cam: 0, sw: 0 };
      const BH = 30, base = H - 22;
      cv.addEventListener('pointerdown', () => { if (G.drop || st.over) return; G.drop = { x: W / 2 + Math.sin(G.sw) * 120, y: 70 - G.cam, vy: 0, w: 100 }; });
      G.step = dt => {
        G.sw += dt * (1.6 + G.stack.length * 0.15);
        const topY = base - G.stack.length * BH, top = G.stack[G.stack.length - 1];
        G.cam += ((Math.max(0, G.stack.length - 6) * BH) - G.cam) * Math.min(1, dt * 4);
        if (G.drop) { const d = G.drop; d.vy += 900 * dt; d.y += d.vy * dt;
          if (!d.fall && d.y + BH >= topY) { const ov = d.w / 2 + top.w / 2 - Math.abs(d.x - top.x);
            if (ov > d.w * 0.4) { G.stack.push({ x: d.x, w: d.w }); G.drop = null; burst(d.x, topY + G.cam, '#ffd23f', 10); d.y = topY - BH; }
            else { d.fall = true; d.vx = d.x > top.x ? 120 : -120; G.miss++; } }
          if (d.fall) { d.x += d.vx * dt; if (d.y + G.cam > H + 40) G.drop = null; } }
        if (G.stack.length >= 9) finish(true, 'Turm aus 8 Blöcken!'); else if (G.miss >= 3 && !G.drop) finish(false, (G.stack.length - 1) + ' von 8 Blöcken');
        sky(c, st.t);
        c.save(); c.translate(0, G.cam);
        const block = (x, y, w, col) => { c.fillStyle = 'rgba(0,0,0,0.3)'; rr(c, x - w / 2 + 2, y + 2, w, BH, 4); c.fill(); c.fillStyle = col; rr(c, x - w / 2, y, w, BH, 4); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - w / 2, y + BH / 2); c.lineTo(x + w / 2, y + BH / 2); for (let q = -w / 2 + 20; q < w / 2; q += 26) { c.moveTo(x + q, y); c.lineTo(x + q, y + BH / 2); c.moveTo(x + q + 13, y + BH / 2); c.lineTo(x + q + 13, y + BH); } c.stroke(); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x - w / 2 + 3, y + 2, w - 6, 3); };
        G.stack.forEach((b, i) => block(b.x, base - (i + 1) * BH, b.w, i ? ['#c0602a', '#d9a93a', '#8a929c', '#b07a3e'][i % 4] : '#5a4a3a'));
        if (G.drop) block(G.drop.x, G.drop.y, G.drop.w, '#e2473b');
        c.restore();
        if (!G.drop && !st.over) { const x = W / 2 + Math.sin(G.sw) * 120; c.strokeStyle = '#ddd'; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2, 40); c.lineTo(x, 70); c.stroke(); block(x, 70, 100, '#e2473b'); }
        hud(c, '🧱 ' + (G.stack.length - 1) + ' / 8', '❌ ' + G.miss + ' / 3');
      };
    }
    if (!G && REG[id]) G = REG[id]({ c, cv, pt, st, burst, finish, W, H, sky, hud, rr, star, TAU });
    if (!G) { done(false, 'Unbekanntes Spiel'); return () => {}; }
    let last = performance.now(), alive = true;
    function frame(now) {
      if (!alive) return;
      if (!host.isConnected || host.closest('[hidden]')) { alive = false; return; } // Fenster geschlossen
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; st.t += dt;
      if (!st.over) G.step(dt); else { G.step(0); st.end.t += dt; }
      parts(dt);
      if (st.end) { const k = Math.min(1, st.end.t * 3); c.fillStyle = `rgba(0,0,0,${0.45 * k})`; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2); c.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); c.font = '800 30px Fredoka, system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = st.end.win ? '#5ee07a' : '#ff8a7a'; c.fillText(st.end.win ? 'Geschafft!' : 'Leider nicht', 0, -14); c.font = '600 16px Fredoka, system-ui'; c.fillStyle = '#fff'; c.fillText(st.end.txt, 0, 18); c.restore(); }
    }
    requestAnimationFrame(frame);
    return () => { alive = false; };
  }
  const REG = {}; // weitere Spiele (crafting.js, minigames2.js) tragen sich hier ein
  root.ESMini = { GAMES, play, REG };
})(window);
