// Epochenschuss – Tierhof (Canvas 2D): eigene Ansicht je Tierart mit Stall, Futtertrog, Tränke und detaillierten Tieren
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
  const hsh = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const BOT_COL = { fuetter: '#ff8a3d', traenk: '#4bb8ff', hirte: '#5ee07a', futter: '#c9a0ff' };
  const FOOD_COL = { heu: ['#e2c25a', '#b8962e'], abfall: ['#c97a3a', '#7aa040'], koerner: ['#f2d27a', '#c9a040'], moehren: ['#ff8a2a', '#4f9a3a'], zucker: ['#ffe9a0', '#f2c84a'] };
  const PROD_COL = { milch: '#ffffff', wolle: '#f4efe0', trueffel: '#5a3a22', ei: '#f6e6c8', kaese: '#f2c84a', angora: '#fbf6f0', daunen: '#ffffff', alpaka: '#e8b878', honig: '#f2a81e' };

  function makeAnimalRenderer(canvas) {
    const c = canvas.getContext('2d');
    let W = 1, H = 1, dpr = 1;
    let parts = [], texts = [], tools = [];
    const bots = {};
    function resize() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    const COLS = 3, ROWS = 2, NP = COLS * ROWS;
    const HZ = () => H * 0.36;
    function field() { const top = H * 0.4, fx = W * 0.03, fw = W * 0.94, fh = H - top - 4; return { fx, top, fw, fh, cw: fw / COLS, ch: fh / ROWS }; }
    function slot(i) { const f = field(), col = i % COLS, row = Math.floor(i / COLS); return { x: f.fx + col * f.cw + 3, y: f.top + row * f.ch + 2, w: f.cw - 6, h: f.ch - 4 }; }
    function slotAt(px, py) { for (let i = 0; i < NP; i++) { const b = slot(i); if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return i; } return -1; }
    const scaleOf = b => Math.max(0.55, Math.min(1.6, b.w / 92, b.h / 66));

    // ---------- Landschaftsteile ----------
    function sky(t, top, bot) {
      const hz = HZ(), g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, top); g.addColorStop(0.65, bot); g.addColorStop(1, '#f2f7dc');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      const sx = W * 0.86, sy = H * 0.08, sr = Math.min(W, H) * 0.04;
      const sg = c.createRadialGradient(sx, sy, sr * 0.4, sx, sy, sr * 4); sg.addColorStop(0, 'rgba(255,246,190,0.9)'); sg.addColorStop(1, 'rgba(255,246,190,0)'); c.fillStyle = sg; c.fillRect(sx - sr * 4, sy - sr * 4, sr * 8, sr * 8);
      c.fillStyle = '#fff6c0'; c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
      for (let k = 0; k < 4; k++) { const x = ((t * (3 + k) + k * 210) % (W + 160)) - 80, y = H * (0.05 + (k % 3) * 0.035), s = 8 + k * 2.4; c.fillStyle = 'rgba(160,190,215,0.45)'; c.beginPath(); c.arc(x + 2, y + 3, s, 0, TAU); c.arc(x + s + 2, y + 6, s * 0.8, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.92)'; c.beginPath(); c.arc(x, y, s, 0, TAU); c.arc(x + s, y + 3, s * 0.8, 0, TAU); c.arc(x - s, y + 4, s * 0.7, 0, TAU); c.arc(x + s * 0.3, y - s * 0.5, s * 0.7, 0, TAU); c.fill(); }
    }
    function hills(col1, col2, hz, amp) {
      c.fillStyle = col1; c.beginPath(); c.moveTo(0, hz); for (let x = 0; x <= W; x += 6) c.lineTo(x, hz * (0.62 + amp * Math.sin(x * 0.008 + 1.3) + 0.05 * Math.sin(x * 0.03))); c.lineTo(W, hz); c.fill();
      c.fillStyle = col2; c.beginPath(); c.moveTo(0, hz); for (let x = 0; x <= W; x += 6) c.lineTo(x, hz * (0.8 + 0.06 * Math.sin(x * 0.013 + 0.4))); c.lineTo(W, hz + 2); c.lineTo(0, hz + 2); c.fill();
    }
    function tree(x, y, s, col, dark) {
      c.fillStyle = '#6b4423'; c.fillRect(x - s * 0.08, y - s * 0.5, s * 0.16, s * 0.5);
      c.fillStyle = dark; c.beginPath(); c.arc(x, y - s * 0.62, s * 0.36, 0, TAU); c.arc(x - s * 0.24, y - s * 0.48, s * 0.26, 0, TAU); c.arc(x + s * 0.24, y - s * 0.5, s * 0.27, 0, TAU); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(x - s * 0.05, y - s * 0.68, s * 0.27, 0, TAU); c.arc(x - s * 0.2, y - s * 0.54, s * 0.17, 0, TAU); c.fill();
    }
    function ground(top, bot, dots) {
      const hz = HZ(), g = c.createLinearGradient(0, hz, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, hz, W, H - hz);
      for (let k = 0; k < 70; k++) { c.fillStyle = dots[k % dots.length]; c.fillRect(hsh(k) * W, hz + 3 + hsh(k + 99) * (H - hz), 1.5, 3); }
    }
    function plankFence(y, col, dark) {
      c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(0, y - 3); c.lineTo(W, y - 3); c.moveTo(0, y - 11); c.lineTo(W, y - 11); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, y - 12); c.lineTo(W, y - 12); c.stroke();
      for (let x = 8; x < W; x += 26) { c.fillStyle = dark; rr(c, x, y - 17, 5, 19, 1.5); c.fill(); c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(x, y - 17, 1.5, 19); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x, y - 17, 5, 1.5); }
    }
    function barn(x, by, w, h, wall, roof) {
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(x + w / 2, by, w * 0.62, 4, 0, 0, TAU); c.fill();
      const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, wall[0]); g.addColorStop(1, wall[1]); c.fillStyle = g; c.fillRect(x, by - h, w, h);
      c.strokeStyle = 'rgba(60,20,10,0.3)'; c.lineWidth = 1; for (let px = x + 5; px < x + w; px += 5) { c.beginPath(); c.moveTo(px, by - h); c.lineTo(px, by); c.stroke(); }
      c.fillStyle = roof; c.beginPath(); c.moveTo(x - 6, by - h + 1); c.lineTo(x + w * 0.22, by - h - h * 0.45); c.lineTo(x + w * 0.78, by - h - h * 0.45); c.lineTo(x + w + 6, by - h + 1); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.2)'; for (let k = 1; k < 4; k++) { const yy = by - h + 1 - h * 0.45 * k / 4; c.beginPath(); c.moveTo(x - 6 + (w * 0.22 + 6) * k / 4, yy); c.lineTo(x + w + 6 - (w * 0.22 + 6) * k / 4, yy); c.stroke(); }
      c.fillStyle = '#f4efe0'; c.fillRect(x - 6, by - h, w + 12, 2.2);
    }
    function milkCan(x, y, s) { const g = c.createLinearGradient(x - 4 * s, 0, x + 4 * s, 0); g.addColorStop(0, '#9aa3ad'); g.addColorStop(0.5, '#eef2f6'); g.addColorStop(1, '#7d8690'); c.fillStyle = g; rr(c, x - 4 * s, y - 11 * s, 8 * s, 11 * s, 2 * s); c.fill(); c.fillRect(x - 2.5 * s, y - 14 * s, 5 * s, 3 * s); c.fillStyle = '#6d7680'; c.fillRect(x - 3 * s, y - 15 * s, 6 * s, 1.5 * s); c.strokeStyle = '#6d7680'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x - 4 * s, y - 6 * s); c.lineTo(x + 4 * s, y - 6 * s); c.stroke(); }
    function hayBale(x, y, s) { c.fillStyle = '#d9b24a'; rr(c, x - 9 * s, y - 9 * s, 18 * s, 9 * s, 2 * s); c.fill(); c.strokeStyle = 'rgba(140,100,30,0.6)'; c.lineWidth = 1; for (let k = 1; k < 6; k++) { c.beginPath(); c.moveTo(x - 9 * s + k * 3 * s, y - 9 * s); c.lineTo(x - 9 * s + k * 3 * s - 1, y); c.stroke(); } c.strokeStyle = '#8a5a2b'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 3 * s, y - 9 * s); c.lineTo(x - 3 * s, y); c.moveTo(x + 3 * s, y - 9 * s); c.lineTo(x + 3 * s, y); c.stroke(); }

    // ---------- Szenen je Tierart ----------
    function sceneKuh(t) {
      sky(t, '#5fb3ea', '#a9dcf5'); const hz = HZ();
      hills('#9cc76f', '#86b955', hz, 0.1);
      for (let k = 0; k < 6; k++) { const x = (k + 0.5) * W / 6 + 10; tree(x, hz * (0.8 + 0.06 * Math.sin(x * 0.013 + 0.4)) + 3, 9 + (k % 3) * 3, '#7fbf5a', '#4f8a3a'); }
      ground('#7fb24f', '#5e9a3a', ['rgba(40,90,20,0.35)', 'rgba(200,230,140,0.35)', 'rgba(255,255,255,0.5)']);
      // Kuhstall mit Stalltür, Heuboden und Laterne
      const bw = Math.min(120, W * 0.26), bh = H * 0.17, bx = W * 0.04;
      barn(bx, hz, bw, bh, ['#c4473a', '#9c3226'], '#6e2318');
      c.fillStyle = '#3a2416'; c.fillRect(bx + bw * 0.4, hz - bh - bh * 0.32, bw * 0.2, bh * 0.26); c.fillStyle = '#e2c25a'; c.fillRect(bx + bw * 0.41, hz - bh - bh * 0.15, bw * 0.18, bh * 0.09);
      const dx = bx + bw * 0.3, dw = bw * 0.4, dh = bh * 0.7; c.fillStyle = '#2a1a10'; c.fillRect(dx, hz - dh, dw, dh);
      c.fillStyle = '#7a2a1f'; c.fillRect(dx, hz - dh, dw * 0.5, dh * 0.5); c.strokeStyle = '#f4efe0'; c.lineWidth = 1.6; c.strokeRect(dx, hz - dh, dw * 0.5, dh * 0.5); c.beginPath(); c.moveTo(dx, hz - dh); c.lineTo(dx + dw * 0.5, hz - dh * 0.5); c.stroke();
      c.strokeRect(dx, hz - dh, dw, dh);
      c.fillStyle = '#3a2416'; c.beginPath(); c.ellipse(dx + dw * 0.75, hz - dh * 0.55, dw * 0.12, dh * 0.12, 0, 0, TAU); c.fill(); // Kuh schaut aus dem Stall
      c.fillStyle = '#f4efe0'; c.beginPath(); c.ellipse(dx + dw * 0.75, hz - dh * 0.5, dw * 0.1, dh * 0.1, 0, 0, TAU); c.fill(); c.fillStyle = '#f0a0a0'; c.beginPath(); c.ellipse(dx + dw * 0.75, hz - dh * 0.42, dw * 0.07, dh * 0.05, 0, 0, TAU); c.fill();
      const lx = bx + bw * 0.24, lg = 0.6 + 0.3 * Math.sin(t * 3); c.fillStyle = `rgba(255,210,100,${0.25 * lg})`; c.beginPath(); c.arc(lx, hz - dh * 0.9, 8, 0, TAU); c.fill(); c.fillStyle = '#ffd27a'; rr(c, lx - 2, hz - dh * 0.95, 4, 5, 1); c.fill();
      // Heuraufe, Milchkannen, Heuballen
      milkCan(bx + bw + 10, hz + 1, 1); milkCan(bx + bw + 20, hz + 1, 0.9); hayBale(bx + bw + 40, hz + 1, 1.1); hayBale(bx + bw + 48, hz - 8, 0.9);
      // Weidetor
      const gx = W * 0.62; c.strokeStyle = '#a0703c'; c.lineWidth = 2.5; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(gx, hz - 2 - k * 4); c.lineTo(gx + 34, hz - 2 - k * 4); c.stroke(); } c.beginPath(); c.moveTo(gx, hz - 14); c.lineTo(gx + 34, hz - 2); c.stroke();
      plankFence(H * 0.395, '#a0703c', '#8a5a2b');
    }
    function sceneSchaf(t) {
      sky(t, '#6aa9d8', '#b9dcef'); const hz = HZ();
      // Berge mit Schnee
      c.fillStyle = '#9fb3c6'; c.beginPath(); c.moveTo(0, hz); for (let x = 0; x <= W; x += 8) c.lineTo(x, hz * (0.4 + 0.16 * Math.abs(Math.sin(x * 0.009 + 0.6)) + 0.04 * Math.sin(x * 0.05))); c.lineTo(W, hz); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.85)'; for (let x = 0; x <= W; x += 8) { const y = hz * (0.4 + 0.16 * Math.abs(Math.sin(x * 0.009 + 0.6)) + 0.04 * Math.sin(x * 0.05)); if (y < hz * 0.47) c.fillRect(x, y, 8, 3); }
      hills('#a8cf78', '#93c164', hz, 0.08);
      // Schafe in der Ferne
      for (let k = 0; k < 5; k++) { const x = W * (0.45 + k * 0.1), y = hz * 0.84 + Math.sin(k * 3) * 2; c.fillStyle = '#f4efe0'; c.beginPath(); c.ellipse(x, y, 3.5, 2.2, 0, 0, TAU); c.fill(); c.fillStyle = '#333'; c.fillRect(x + 3, y - 1.5, 1.6, 1.6); }
      ground('#8fc45f', '#6fa846', ['rgba(40,90,20,0.3)', 'rgba(230,240,180,0.4)', 'rgba(150,150,150,0.5)']);
      // Trockensteinmauer
      const my = hz + 2; for (let x = 0; x < W; x += 9) for (let r = 0; r < 2; r++) { c.fillStyle = ['#a7a29a', '#8f8a82', '#b8b2a8'][(x / 9 + r) % 3 | 0]; rr(c, x + (r ? 4 : 0), my - 7 - r * 5, 8, 5, 2); c.fill(); }
      // Schäferhütte aus Stein mit Schieferdach, Rauch, Schurbank
      const hx = W * 0.06, hw = Math.min(80, W * 0.18), hh = H * 0.13;
      c.fillStyle = '#b8b2a8'; c.fillRect(hx, hz - hh, hw, hh); for (let k = 0; k < 18; k++) { c.fillStyle = k % 2 ? 'rgba(90,85,80,0.35)' : 'rgba(255,255,255,0.18)'; c.fillRect(hx + hsh(k) * (hw - 8), hz - hh + hsh(k + 7) * (hh - 5), 8, 4); }
      c.fillStyle = '#4a5560'; c.beginPath(); c.moveTo(hx - 5, hz - hh); c.lineTo(hx + hw / 2, hz - hh - hh * 0.7); c.lineTo(hx + hw + 5, hz - hh); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.15)'; c.lineWidth = 1; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(hx - 5 + k * hw * 0.12, hz - hh - k * hh * 0.17); c.lineTo(hx + hw + 5 - k * hw * 0.12, hz - hh - k * hh * 0.17); c.stroke(); }
      c.fillStyle = '#6b4423'; c.fillRect(hx + hw * 0.4, hz - hh * 0.62, hw * 0.2, hh * 0.62); c.fillStyle = '#ffe9a8'; c.fillRect(hx + hw * 0.12, hz - hh * 0.7, hw * 0.16, hh * 0.25);
      c.fillStyle = '#7a7268'; c.fillRect(hx + hw * 0.72, hz - hh - hh * 0.55, 6, hh * 0.3); const sm = (t * 0.5) % 1; c.fillStyle = `rgba(230,230,230,${0.6 * (1 - sm)})`; c.beginPath(); c.arc(hx + hw * 0.72 + 3 + sm * 8, hz - hh - hh * 0.55 - sm * 16, 3 + sm * 5, 0, TAU); c.fill();
      // Hütehund liegt vor der Hütte
      const dgx = hx + hw + 14, dgy = hz + 1; c.fillStyle = '#2b2b2b'; c.beginPath(); c.ellipse(dgx, dgy - 4, 9, 4, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(dgx + 4, dgy - 3, 4, 2.5, 0, 0, TAU); c.fill(); c.fillStyle = '#2b2b2b'; c.beginPath(); c.arc(dgx + 9, dgy - 6, 3.5, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(dgx + 9, dgy - 6, 3, 2); c.fillStyle = '#2b2b2b'; c.beginPath(); c.moveTo(dgx - 9, dgy - 5); c.quadraticCurveTo(dgx - 15, dgy - 8 + Math.sin(t * 6) * 2, dgx - 16, dgy - 4); c.lineWidth = 2; c.strokeStyle = '#2b2b2b'; c.stroke();
      // Wollsäcke
      [[W * 0.8, 1], [W * 0.84, 0.85]].forEach(([x, s2]) => { c.fillStyle = '#d8c8a0'; rr(c, x - 7 * s2, hz - 14 * s2, 14 * s2, 14 * s2, 4 * s2); c.fill(); c.fillStyle = '#f4efe0'; c.beginPath(); c.arc(x, hz - 14 * s2, 5 * s2, Math.PI, 0); c.fill(); });
      plankFence(H * 0.395, '#b5926a', '#8a6a4a');
    }
    function sceneSchwein(t) {
      sky(t, '#68b0e0', '#b2dcf0'); const hz = HZ();
      hills('#9cc76f', '#8ab85c', hz, 0.07);
      // Apfelbaum
      const ax = W * 0.86, ay = hz + 2; c.fillStyle = '#6b4423'; c.fillRect(ax - 3, ay - 30, 6, 30); c.fillStyle = '#4f8a3a'; c.beginPath(); c.arc(ax, ay - 38, 16, 0, TAU); c.arc(ax - 12, ay - 30, 10, 0, TAU); c.arc(ax + 12, ay - 31, 11, 0, TAU); c.fill(); c.fillStyle = '#e2473b'; for (let k = 0; k < 7; k++) { c.beginPath(); c.arc(ax + (hsh(k) - 0.5) * 30, ay - 30 - hsh(k + 4) * 18, 2, 0, TAU); c.fill(); }
      ground('#8a7a4a', '#6a5634', ['rgba(60,40,20,0.4)', 'rgba(120,160,70,0.5)', 'rgba(170,140,90,0.4)']);
      // Grasränder
      c.fillStyle = '#7fae4f'; c.fillRect(0, hz, W, 5);
      // Schlammpfützen
      for (let k = 0; k < 3; k++) { const x = W * (0.25 + k * 0.28), y = H * 0.38; c.fillStyle = '#4a3420'; c.beginPath(); c.ellipse(x, y, 26, 4, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.15)'; c.beginPath(); c.ellipse(x - 6, y - 1, 8, 1.2, 0, 0, TAU); c.fill(); }
      // Schweinestall aus Holz mit Strohdach
      const sx = W * 0.04, sw = Math.min(110, W * 0.24), sh = H * 0.13;
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(sx + sw / 2, hz, sw * 0.6, 4, 0, 0, TAU); c.fill();
      for (let k = 0; k < sw; k += 7) { c.fillStyle = k / 7 % 2 ? '#8a5a2b' : '#9c6a36'; c.fillRect(sx + k, hz - sh, 7, sh); }
      c.strokeStyle = 'rgba(40,20,5,0.4)'; c.lineWidth = 1; for (let k = 7; k < sw; k += 7) { c.beginPath(); c.moveTo(sx + k, hz - sh); c.lineTo(sx + k, hz); c.stroke(); }
      c.fillStyle = '#d9b24a'; c.beginPath(); c.moveTo(sx - 8, hz - sh + 2); c.lineTo(sx + sw / 2, hz - sh - sh * 0.75); c.lineTo(sx + sw + 8, hz - sh + 2); c.fill();
      c.strokeStyle = 'rgba(140,100,30,0.6)'; for (let k = 0; k < 14; k++) { const x0 = sx - 6 + k * (sw + 12) / 14; c.beginPath(); c.moveTo(x0, hz - sh + 2); c.lineTo(x0 + (sx + sw / 2 - x0) * 0.25, hz - sh + 2 - (sh * 0.77) * 0.25); c.stroke(); }
      c.fillStyle = '#2a1a10'; rr(c, sx + sw * 0.35, hz - sh * 0.65, sw * 0.3, sh * 0.65, 6); c.fill();
      c.fillStyle = '#f2a8b0'; c.beginPath(); c.ellipse(sx + sw * 0.5, hz - sh * 0.22, sw * 0.09, sh * 0.15, 0, 0, TAU); c.fill(); c.fillStyle = '#d97a86'; c.fillRect(sx + sw * 0.47, hz - sh * 0.22, 1.5, 2); c.fillRect(sx + sw * 0.52, hz - sh * 0.22, 1.5, 2);
      // Abfalleimer und Sack Kartoffeln
      const ex = sx + sw + 16; c.fillStyle = '#7d8690'; rr(c, ex - 6, hz - 13, 12, 13, 2); c.fill(); c.fillStyle = '#9aa3ad'; c.fillRect(ex - 7, hz - 14, 14, 2.5); c.fillStyle = '#7aa040'; c.beginPath(); c.arc(ex - 2, hz - 15, 2.5, 0, TAU); c.fill(); c.fillStyle = '#c97a3a'; c.beginPath(); c.arc(ex + 2, hz - 16, 2.2, 0, TAU); c.fill();
      c.fillStyle = '#b8935a'; rr(c, ex + 10, hz - 14, 12, 14, 4); c.fill(); c.fillStyle = '#8a6a3a'; c.fillRect(ex + 12, hz - 14, 8, 2);
      // Stall-Gatter aus Brettern
      plankFence(H * 0.395, '#9c6a36', '#7a4a22');
    }
    function sceneHuhn(t) {
      sky(t, '#62b4e6', '#b0def4'); const hz = HZ();
      hills('#a6cf74', '#94c262', hz, 0.08);
      // Sonnenblumen
      for (let k = 0; k < 6; k++) { const x = W * (0.55 + k * 0.07), y = hz + 1, h2 = 18 + (k % 3) * 4; c.strokeStyle = '#4f8a3a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h2); c.stroke(); c.fillStyle = '#ffd23f'; for (let q = 0; q < 8; q++) { const a = q / 8 * TAU + t * 0.2; c.beginPath(); c.ellipse(x + Math.cos(a) * 3.5, y - h2 + Math.sin(a) * 3.5, 2, 1, a, 0, TAU); c.fill(); } c.fillStyle = '#6b4423'; c.beginPath(); c.arc(x, y - h2, 2.4, 0, TAU); c.fill(); }
      ground('#d8bf86', '#c2a46a', ['rgba(120,90,40,0.35)', 'rgba(255,240,200,0.5)', 'rgba(150,120,70,0.4)']);
      c.fillStyle = '#8fbf5a'; c.fillRect(0, hz, W, 4);
      // Körner verstreut
      for (let k = 0; k < 40; k++) { c.fillStyle = '#e8c86a'; c.fillRect(hsh(k * 3) * W, H * 0.37 + hsh(k * 7) * 5, 1.5, 1.2); }
      // Hühnerstall auf Stelzen mit Rampe, Nistkästen und Fenster
      const cx = W * 0.06, cw = Math.min(90, W * 0.2), ch = H * 0.1, cy = hz - 12;
      c.fillStyle = '#6b4423'; [cx + 4, cx + cw - 8].forEach(px => c.fillRect(px, cy, 4, 12));
      c.fillStyle = '#e8d8b0'; c.fillRect(cx, cy - ch, cw, ch); c.strokeStyle = 'rgba(120,90,50,0.35)'; c.lineWidth = 1; for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(cx, cy - ch * k / 5); c.lineTo(cx + cw, cy - ch * k / 5); c.stroke(); }
      c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(cx - 6, cy - ch + 1); c.lineTo(cx + cw / 2, cy - ch - ch * 0.8); c.lineTo(cx + cw + 6, cy - ch + 1); c.fill(); c.fillStyle = '#f4efe0'; c.fillRect(cx - 6, cy - ch, cw + 12, 2);
      c.fillStyle = '#3a2416'; c.beginPath(); c.arc(cx + cw * 0.5, cy - ch * 0.35, ch * 0.22, Math.PI, 0); c.fill(); c.fillRect(cx + cw * 0.5 - ch * 0.22, cy - ch * 0.35, ch * 0.44, ch * 0.35);
      c.fillStyle = '#ffe9a8'; c.fillRect(cx + cw * 0.12, cy - ch * 0.75, cw * 0.14, ch * 0.3); c.strokeStyle = '#6b4423'; c.strokeRect(cx + cw * 0.12, cy - ch * 0.75, cw * 0.14, ch * 0.3);
      c.strokeStyle = '#8a5a2b'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + cw * 0.5, cy); c.lineTo(cx + cw * 0.5 + 20, hz + 1); c.stroke(); c.strokeStyle = '#6b4423'; c.lineWidth = 1; for (let k = 1; k < 5; k++) { const qx = cx + cw * 0.5 + k * 4, qy = cy + k * 12 / 5 + 1; c.beginPath(); c.moveTo(qx - 2, qy); c.lineTo(qx + 2, qy); c.stroke(); }
      // Nistkästen seitlich
      c.fillStyle = '#a0703c'; c.fillRect(cx + cw, cy - ch * 0.6, 14, ch * 0.6); c.fillStyle = '#d9b24a'; c.fillRect(cx + cw + 2, cy - ch * 0.35, 10, ch * 0.2); c.fillStyle = '#f6e6c8'; c.beginPath(); c.ellipse(cx + cw + 7, cy - ch * 0.37, 2, 2.6, 0, 0, TAU); c.fill();
      // Hahn auf dem Zaunpfosten
      const rx = W * 0.47, ry = H * 0.375 - 17; drawHen(rx, ry, 0.85, { st: 'idle' }, t, 0, true);
      // Maschendrahtzaun
      const fy = H * 0.395; c.strokeStyle = 'rgba(200,205,210,0.55)'; c.lineWidth = 0.7; for (let x = 0; x < W; x += 6) { c.beginPath(); c.moveTo(x, fy - 16); c.lineTo(x + 6, fy); c.moveTo(x + 6, fy - 16); c.lineTo(x, fy); c.stroke(); }
      for (let x = 8; x < W; x += 40) { c.fillStyle = '#8a5a2b'; rr(c, x, fy - 18, 4, 20, 1.5); c.fill(); }
      c.strokeStyle = '#a0703c'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, fy - 17); c.lineTo(W, fy - 17); c.stroke();
    }

    // ---------- Tiere (Seitenansicht, Blick nach rechts, Füße bei y = 0) ----------
    function leg(x, y0, len, w, col, hoof, bend) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y0); c.lineTo(x + (bend || 0), -2); c.stroke(); if (hoof) { c.fillStyle = hoof; rr(c, x + (bend || 0) - w / 2 - 0.3, -2.6, w + 0.6, 2.8, 1); c.fill(); } }
    function drawCow(x, y, S, a, t, k) {
      const eat = a.st === 'grow' ? Math.max(0, Math.sin(t * 1.3 + k * 2)) : 0, chew = a.st === 'grow' ? Math.sin(t * 9) * 0.6 : 0;
      const milk = a.st === 'ready' ? 1 : a.st === 'grow' ? a.k : 0.15;
      c.save(); c.translate(x, y); c.scale(S, S);
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(2, 0, 26, 4, 0, 0, TAU); c.fill();
      // Schwanz
      const sw = Math.sin(t * 2.4 + k) * 4; c.strokeStyle = '#e8e0cc'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-22, -30); c.quadraticCurveTo(-27, -20, -25 + sw * 0.4, -10); c.stroke(); c.fillStyle = '#2b2b2b'; c.beginPath(); c.ellipse(-25 + sw * 0.4, -9, 2, 3.4, 0.2, 0, TAU); c.fill();
      // hintere Beine (dunkler)
      leg(-12, -18, 16, 4.6, '#d8d0bc', '#3a3a3a', 0.6); leg(15, -18, 16, 4.6, '#d8d0bc', '#3a3a3a', -0.4);
      // Euter
      c.fillStyle = '#f2a8b0'; c.beginPath(); c.ellipse(-5, -15 + milk * 0.5, 4 + milk * 3.5, 2.6 + milk * 2.6, 0, 0, TAU); c.fill();
      c.fillStyle = '#e8909a'; for (let q = -1; q <= 1; q += 2) { c.beginPath(); c.ellipse(-5 + q * (2 + milk * 1.6), -12 + milk * 2.8, 0.9, 1.8, 0, 0, TAU); c.fill(); }
      // Körper mit Flecken und Schattierung
      const g = c.createLinearGradient(0, -36, 0, -15); g.addColorStop(0, '#fbf8ef'); g.addColorStop(1, '#ddd5c0');
      c.fillStyle = g; c.beginPath(); c.moveTo(-23, -30); c.quadraticCurveTo(-24, -37, -15, -37); c.lineTo(14, -36); c.quadraticCurveTo(22, -36, 22, -28); c.quadraticCurveTo(22, -18, 14, -17); c.lineTo(-15, -17); c.quadraticCurveTo(-24, -18, -23, -30); c.fill();
      c.save(); c.clip(); c.fillStyle = '#2b2b2b';
      [[-14, -31, 6, 4.5, 0.3], [2, -34, 5, 3.5, -0.2], [8, -24, 4.5, 4, 0.5], [-4, -22, 3.5, 2.5, 0], [-20, -22, 3, 4, 0.2]].forEach(([sx, sy, rx, ry, ro], q) => { c.beginPath(); c.ellipse(sx + hsh(k * 5 + q) * 3, sy, rx, ry, ro, 0, TAU); c.fill(); });
      c.restore();
      c.strokeStyle = 'rgba(120,110,90,0.35)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-10, -26); c.quadraticCurveTo(-6, -22, -2, -26); c.stroke();
      // vordere Beine
      leg(-16, -18, 16, 5, '#f4efe0', '#2b2b2b', -0.3); leg(11, -18, 16, 5, '#f4efe0', '#2b2b2b', 0.3);
      // Kopf (senkt sich beim Fressen)
      c.save(); c.translate(19, -31); c.rotate(eat * 0.75);
      c.fillStyle = '#efe8d6'; rr(c, -2, -5, 9, 9, 4); c.fill(); // Hals
      c.fillStyle = '#2b2b2b'; c.beginPath(); c.ellipse(4, -6, 2.6, 1.2, -0.6, 0, TAU); c.fill(); // Ohr hinten
      c.fillStyle = '#e8dfc6'; c.beginPath(); c.moveTo(3, -9); c.quadraticCurveTo(1, -14, 4, -15); c.quadraticCurveTo(4, -12, 6, -10); c.fill(); // Horn
      c.fillStyle = '#f7f3e8'; rr(c, 3, -9, 11, 12, 5); c.fill();
      c.fillStyle = '#2b2b2b'; c.beginPath(); c.ellipse(8, -6, 3.5, 3, 0.3, 0, TAU); c.fill(); // Fleck am Kopf
      c.fillStyle = '#f2a8b0'; rr(c, 9, -1 + chew * 0.3, 7, 6, 3); c.fill();
      c.fillStyle = '#c0707a'; c.beginPath(); c.ellipse(13, 1 + chew * 0.3, 0.9, 1.2, 0, 0, TAU); c.ellipse(15, 1 + chew * 0.3, 0.8, 1.1, 0, 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(10, -5, 1.8, 0, TAU); c.fill(); c.fillStyle = '#111'; const bl = (t * 0.7 + k) % 4 < 0.12; if (bl) c.fillRect(9, -5, 2.6, 0.7); else { c.beginPath(); c.arc(10.4, -5, 1.1, 0, TAU); c.fill(); }
      c.fillStyle = '#f7f3e8'; c.beginPath(); c.ellipse(4, -7, 3.6, 1.6, -0.5 + Math.sin(t * 3 + k) * 0.15, 0, TAU); c.fill(); c.fillStyle = '#f2b8c0'; c.beginPath(); c.ellipse(4, -7, 2.2, 0.8, -0.5 + Math.sin(t * 3 + k) * 0.15, 0, TAU); c.fill();
      c.fillStyle = '#f2ead6'; c.beginPath(); c.moveTo(6, -9); c.quadraticCurveTo(9, -14, 12, -13); c.quadraticCurveTo(9, -12, 8, -9); c.fill();
      // Halsband mit Glocke
      c.strokeStyle = '#8a3a2a'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(0, -4); c.lineTo(3, 4); c.stroke(); const bs = Math.sin(t * 4 + k) * 0.25; c.save(); c.translate(3, 4); c.rotate(bs); c.fillStyle = '#e2b64a'; c.beginPath(); c.moveTo(-2.4, 0); c.lineTo(2.4, 0); c.lineTo(3, 4.5); c.lineTo(-3, 4.5); c.fill(); c.fillStyle = '#8a6a1a'; c.beginPath(); c.arc(0, 4.8, 0.9, 0, TAU); c.fill(); c.restore();
      c.restore();
      c.restore();
    }
    function drawSheep(x, y, S, a, t, k) {
      const wool = a.st === 'ready' ? 1 : a.st === 'grow' ? 0.35 + 0.65 * a.k : 0.3, eat = a.st === 'grow' ? Math.max(0, Math.sin(t * 1.5 + k * 2)) : 0;
      c.save(); c.translate(x, y); c.scale(S, S);
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(1, 0, 20, 3.5, 0, 0, TAU); c.fill();
      leg(-9, -14, 13, 2.8, '#2f2f2f', '#111', 0.4); leg(10, -14, 13, 2.8, '#2f2f2f', '#111', -0.3);
      // Haut darunter (sichtbar, wenn frisch geschoren)
      c.fillStyle = '#e8d2c0'; c.beginPath(); c.ellipse(0, -21, 15, 8, 0, 0, TAU); c.fill();
      // Wolle aus vielen Locken, wächst mit
      const R = 4 + wool * 4.2, cx0 = 0, cy0 = -22 - wool * 2;
      const pts = []; for (let q = 0; q < 14; q++) { const an = q / 14 * TAU; pts.push([cx0 + Math.cos(an) * (12 + wool * 5), cy0 + Math.sin(an) * (6 + wool * 3.5)]); }
      c.fillStyle = '#d8d0c0'; pts.forEach(([px, py]) => { c.beginPath(); c.arc(px + 0.8, py + 1, R, 0, TAU); c.fill(); });
      c.fillStyle = '#f7f3ea'; pts.forEach(([px, py]) => { c.beginPath(); c.arc(px, py, R, 0, TAU); c.fill(); });
      c.beginPath(); c.ellipse(cx0, cy0, 12 + wool * 5, 6 + wool * 3.5, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(190,180,160,0.55)'; c.lineWidth = 0.8; for (let q = 0; q < 9; q++) { const px = cx0 + (hsh(k * 3 + q) - 0.5) * (20 + wool * 8), py = cy0 + (hsh(k * 5 + q) - 0.5) * (8 + wool * 5); c.beginPath(); c.arc(px, py, 1.8 + wool, 0.3, 2.8); c.stroke(); }
      leg(-13, -14, 13, 3, '#3a3a3a', '#111', -0.3); leg(6, -14, 13, 3, '#3a3a3a', '#111', 0.3);
      // Kopf
      c.save(); c.translate(13 + wool * 3, -25 - wool * 2); c.rotate(eat * 0.8);
      c.fillStyle = '#2f2f2f'; c.beginPath(); c.ellipse(6, 1, 5, 4, 0.3, 0, TAU); c.fill(); c.beginPath(); c.ellipse(9.5, 3.5, 2.8, 2.4, 0.3, 0, TAU); c.fill();
      c.fillStyle = '#2f2f2f'; c.beginPath(); c.ellipse(2.5, -1.5, 4, 1.4, -0.4 + Math.sin(t * 2.6 + k) * 0.2, 0, TAU); c.fill(); c.fillStyle = '#5a4a48'; c.beginPath(); c.ellipse(2.5, -1.5, 2.6, 0.7, -0.4 + Math.sin(t * 2.6 + k) * 0.2, 0, TAU); c.fill();
      c.fillStyle = '#f7f3ea'; c.beginPath(); c.arc(4, -3, 3, 0, TAU); c.arc(6.5, -3.5, 2.4, 0, TAU); c.fill(); // Locke auf dem Kopf
      c.fillStyle = '#fff'; c.beginPath(); c.arc(8, 0, 1.4, 0, TAU); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(8.4, 0.2, 0.8, 0, TAU); c.fill();
      c.fillStyle = '#c07a80'; c.beginPath(); c.arc(11.2, 4.4, 0.7, 0, TAU); c.fill();
      c.restore();
      c.restore();
    }
    function drawPig(x, y, S, a, t, k) {
      const dig = a.st === 'grow' ? Math.max(0, Math.sin(t * 2 + k * 2)) : a.st === 'ready' ? 0.4 : 0;
      c.save(); c.translate(x, y); c.scale(S, S);
      c.fillStyle = 'rgba(60,35,15,0.35)'; c.beginPath(); c.ellipse(1, 0, 24, 4, 0, 0, TAU); c.fill();
      leg(-11, -10, 9, 4.4, '#e88d9a', '#5a3a2a', 0.3); leg(12, -10, 9, 4.4, '#e88d9a', '#5a3a2a', -0.3);
      // Ringelschwanz
      c.strokeStyle = '#f2a0ac'; c.lineWidth = 1.6; c.beginPath(); const tw = Math.sin(t * 5 + k) * 0.4; for (let q = 0; q <= 20; q++) { const an = q / 20 * TAU * 1.4 + tw, r = 1 + q * 0.18, px = -23 - Math.cos(an) * r, py = -20 + Math.sin(an) * r; q ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
      // Körper
      const g = c.createLinearGradient(0, -32, 0, -8); g.addColorStop(0, '#ffc4cc'); g.addColorStop(1, '#e88d9a');
      c.fillStyle = g; c.beginPath(); c.ellipse(0, -19, 22, 12, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(-4, -26, 12, 3, -0.1, 0, TAU); c.fill();
      c.fillStyle = 'rgba(110,70,35,0.6)'; [[-12, -14, 4, 2.5], [6, -11, 5, 2], [-3, -24, 2.5, 1.8], [14, -20, 2, 2]].forEach(([sx, sy, rx, ry], q) => { c.beginPath(); c.ellipse(sx + hsh(k + q) * 2, sy, rx, ry, 0.3, 0, TAU); c.fill(); });
      leg(-15, -10, 9, 4.8, '#f4a8b4', '#5a3a2a', -0.2); leg(8, -10, 9, 4.8, '#f4a8b4', '#5a3a2a', 0.2);
      // Kopf mit Rüssel, senkt sich zum Wühlen
      c.save(); c.translate(18, -22); c.rotate(dig * 0.55);
      c.fillStyle = '#f7b4be'; c.beginPath(); c.ellipse(4, 0, 8, 7.5, 0, 0, TAU); c.fill();
      c.fillStyle = '#e88d9a'; c.beginPath(); c.moveTo(-1, -6); c.lineTo(3, -13); c.lineTo(6, -5); c.fill(); // Ohr
      c.fillStyle = '#f7b4be'; c.beginPath(); c.moveTo(4, -6); c.quadraticCurveTo(9, -12, 11, -9); c.quadraticCurveTo(10, -5, 7, -4); c.fill();
      c.fillStyle = '#f28d9c'; rr(c, 9, -1, 5.5, 7, 2.6); c.fill(); c.fillStyle = '#b8606c'; c.beginPath(); c.ellipse(12.6, 1.5, 0.7, 1.2, 0, 0, TAU); c.ellipse(12.6, 4, 0.7, 1.2, 0, 0, TAU); c.fill();
      c.fillStyle = '#111'; c.beginPath(); c.arc(6, -2, 1.1, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(6, -2.6, 0.6, 0.6);
      c.strokeStyle = '#c0707a'; c.lineWidth = 0.8; c.beginPath(); c.arc(8, 4, 2.2, 0.2, 1.4); c.stroke();
      c.restore();
      c.restore();
    }
    function drawHen(x, y, S, a, t, k, rooster) {
      const peck = a.st === 'grow' ? Math.max(0, Math.sin(t * 4 + k * 2)) ** 3 : 0;
      c.save(); c.translate(x, y); c.scale(S, S);
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, 0, 10, 2.5, 0, 0, TAU); c.fill();
      // Beine mit Zehen
      c.strokeStyle = '#f2a33a'; c.lineWidth = 1.4; [-2.5, 2.5].forEach(lx => { c.beginPath(); c.moveTo(lx, -8); c.lineTo(lx, 0); c.moveTo(lx, 0); c.lineTo(lx + 3, 0.5); c.moveTo(lx, 0); c.lineTo(lx - 2, 0.6); c.stroke(); });
      // Schwanzfedern
      const tc = rooster ? ['#1f5a4a', '#2c3e8a', '#1a1a1a'] : ['#b8742e', '#9c5a22', '#d08a3a'];
      tc.forEach((cl, q) => { c.fillStyle = cl; c.beginPath(); c.moveTo(-8, -12); c.quadraticCurveTo(-16 - q * 2, -24 + q * 3 - (rooster ? 5 : 0), -10 - q, -26 + q * 4 - (rooster ? 4 : 0)); c.quadraticCurveTo(-10, -18, -6, -13); c.fill(); });
      // Körper
      const g = c.createLinearGradient(0, -20, 0, -6); g.addColorStop(0, rooster ? '#d8582a' : '#e2934a'); g.addColorStop(1, rooster ? '#9c3a1a' : '#b86a2a');
      c.fillStyle = g; c.beginPath(); c.moveTo(-10, -12); c.quadraticCurveTo(-10, -6, -2, -6); c.quadraticCurveTo(8, -6, 9, -13); c.quadraticCurveTo(8, -19, 2, -19); c.quadraticCurveTo(-6, -19, -10, -12); c.fill();
      // Flügel mit Federlinien
      c.fillStyle = rooster ? '#7a2a14' : '#a85e24'; c.beginPath(); c.ellipse(-1, -12.5, 6, 3.6, -0.2, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,220,170,0.4)'; c.lineWidth = 0.6; for (let q = 0; q < 3; q++) { c.beginPath(); c.moveTo(-6 + q * 2, -11 + q * 0.5); c.quadraticCurveTo(-2 + q * 2, -9.5, 3 + q, -11); c.stroke(); }
      // Kopf (pickt)
      c.save(); c.translate(6, -17); c.rotate(peck * 1.1);
      c.fillStyle = rooster ? '#e8a040' : '#e2934a'; c.beginPath(); c.arc(1.5, -3, 3.8, 0, TAU); c.fill();
      c.fillStyle = '#e2473b'; c.beginPath(); c.arc(0, -7, 1.4, 0, TAU); c.arc(1.8, -7.6, 1.5, 0, TAU); c.arc(3.6, -7, 1.3, 0, TAU); if (rooster) { c.arc(-1.6, -6.4, 1.3, 0, TAU); c.arc(2, -9, 1.4, 0, TAU); } c.fill();
      c.beginPath(); c.ellipse(4.2, -0.6, 1, 1.8, 0, 0, TAU); c.fill(); // Kehllappen
      c.fillStyle = '#f2a33a'; c.beginPath(); c.moveTo(4.6, -3.8); c.lineTo(7.6, -2.8); c.lineTo(4.6, -1.8); c.fill();
      c.fillStyle = '#111'; c.beginPath(); c.arc(2.8, -3.8, 0.8, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(2.9, -4.3, 0.4, 0.4);
      c.restore();
      c.restore();
    }
    // ---------- Runde 8: neue Tiere (Ziege, Kaninchen, Ente, Alpaka, Bienen) ----------
    const OL = 'rgba(40,28,18,0.55)'; // Kontur
    function outl(w) { c.strokeStyle = OL; c.lineWidth = w || 0.9; c.stroke(); }
    function eye(x, y, r, t, k) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); const bl = (t * 0.6 + k * 0.7) % 4 < 0.12; c.fillStyle = '#1a1410'; if (bl) c.fillRect(x - r, y - 0.3, r * 2, 0.7); else { c.beginPath(); c.arc(x + r * 0.25, y, r * 0.62, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + r * 0.45, y - r * 0.3, r * 0.22, 0, TAU); c.fill(); } }
    function drawGoat(x, y, S, a, t, k) {
      const eat = a.st === 'grow' ? Math.max(0, Math.sin(t * 1.4 + k * 2)) : 0, chew = a.st === 'grow' ? Math.sin(t * 10) * 0.5 : 0, milk = a.st === 'ready' ? 1 : a.st === 'grow' ? a.k : 0.15;
      const brown = k % 2 === 1, body = brown ? ['#c8a27a', '#9c7650'] : ['#f6f2ea', '#d8d0c2'], dark = brown ? '#6a4a2e' : '#b8ada0';
      c.save(); c.translate(x, y); c.scale(S, S);
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(1, 0, 20, 3.5, 0, 0, TAU); c.fill();
      leg(-10, -15, 14, 3.2, dark, '#3a2a1a', 0.5); leg(11, -15, 14, 3.2, dark, '#3a2a1a', -0.4);
      // Euter
      c.fillStyle = '#f0b0b4'; c.beginPath(); c.ellipse(-4, -13 + milk * 0.4, 3 + milk * 2.6, 2 + milk * 2, 0, 0, TAU); c.fill(); outl(0.6);
      // Stummelschwanz
      c.fillStyle = body[1]; c.beginPath(); c.ellipse(-17, -27 + Math.sin(t * 6 + k) * 0.8, 2.2, 4, -0.6, 0, TAU); c.fill();
      // Körper
      const g = c.createLinearGradient(0, -31, 0, -13); g.addColorStop(0, body[0]); g.addColorStop(1, body[1]);
      c.fillStyle = g; c.beginPath(); c.moveTo(-17, -24); c.quadraticCurveTo(-18, -31, -10, -31); c.lineTo(10, -31); c.quadraticCurveTo(17, -30, 16, -22); c.quadraticCurveTo(15, -14, 9, -14); c.lineTo(-11, -14); c.quadraticCurveTo(-18, -15, -17, -24); c.fill(); outl();
      if (brown) { c.fillStyle = '#4a3220'; c.beginPath(); c.moveTo(-12, -31); c.quadraticCurveTo(0, -33, 12, -31); c.lineTo(12, -29); c.quadraticCurveTo(0, -31, -12, -29); c.fill(); }
      c.strokeStyle = 'rgba(120,100,80,0.35)'; c.lineWidth = 0.7; for (let q = 0; q < 6; q++) { c.beginPath(); c.moveTo(-12 + q * 4, -22); c.lineTo(-13 + q * 4, -17); c.stroke(); }
      leg(-13, -15, 14, 3.4, body[0], '#2a1a10', -0.3); leg(8, -15, 14, 3.4, body[0], '#2a1a10', 0.3);
      // Kopf mit Hörnern und Bart
      c.save(); c.translate(14, -28); c.rotate(eat * 0.7 - 0.1);
      c.fillStyle = body[0]; rr(c, -2, -4, 7, 9, 3); c.fill();
      c.strokeStyle = '#8a7a62'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(3, -8); c.quadraticCurveTo(0, -15, -4, -14); c.stroke(); c.strokeStyle = '#a8987c'; c.lineWidth = 1; c.beginPath(); c.moveTo(3.5, -8.5); c.quadraticCurveTo(0.5, -14, -3.5, -13.5); c.stroke();
      c.fillStyle = body[0]; c.beginPath(); c.moveTo(1, -8); c.quadraticCurveTo(11, -10, 13, -2); c.quadraticCurveTo(13, 2, 9, 2); c.quadraticCurveTo(4, 1, 1, -2); c.closePath(); c.fill(); outl();
      c.fillStyle = dark; c.beginPath(); c.ellipse(1, -4, 4.5, 1.6, 0.5 + Math.sin(t * 3 + k) * 0.2, 0, TAU); c.fill();
      c.fillStyle = '#e8b8b0'; c.beginPath(); c.ellipse(12, -0.5 + chew * 0.3, 1.8, 1.5, 0, 0, TAU); c.fill(); c.fillStyle = '#7a4a40'; c.beginPath(); c.arc(12.8, -1, 0.5, 0, TAU); c.fill();
      c.fillStyle = brown ? '#5a4030' : '#e8e2d6'; c.beginPath(); c.moveTo(8, 1.5); c.lineTo(10, 1.5); c.lineTo(9, 7 + chew * 0.4); c.fill(); // Bart
      // Ziegenauge mit waagrechter Pupille
      c.fillStyle = '#e8c860'; c.beginPath(); c.ellipse(7, -5, 1.8, 1.5, 0, 0, TAU); c.fill(); c.fillStyle = '#1a1410'; const bl = (t * 0.6 + k) % 4 < 0.12; c.fillRect(5.6, -5.3, 2.8, bl ? 0.4 : 0.8);
      c.restore();
      c.restore();
    }
    function drawRabbit(x, y, S, a, t, k) {
      const fluff = a.st === 'ready' ? 1 : a.st === 'grow' ? 0.3 + 0.7 * a.k : 0.3, hop = a.st === 'idle' ? 0 : Math.max(0, Math.sin(t * 2.2 + k * 1.7)) ** 6 * 4, nib = a.st === 'grow' ? Math.sin(t * 14) * 0.4 : 0;
      const cols = [['#f6f2ec', '#d8cfc4'], ['#b8a088', '#8a7058'], ['#7a7470', '#55504c']][k % 3];
      c.save(); c.translate(x, y - hop); c.scale(S * 1.15, S * 1.15);
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, hop / S, 13 - hop * 0.5, 2.6, 0, 0, TAU); c.fill();
      // Hinterlauf
      c.fillStyle = cols[1]; c.beginPath(); c.ellipse(-6, -2, 7, 2.6, 0, 0, TAU); c.fill();
      // Körper mit Angora-Fell (wird flauschiger)
      const R = 9 + fluff * 3;
      c.fillStyle = cols[1]; for (let q = 0; q < 12; q++) { const an = q / 12 * TAU; c.beginPath(); c.arc(-3 + Math.cos(an) * R * 0.85 + 0.6, -9 + Math.sin(an) * R * 0.6 + 0.8, 2 + fluff * 2, 0, TAU); c.fill(); }
      c.fillStyle = cols[0]; for (let q = 0; q < 12; q++) { const an = q / 12 * TAU; c.beginPath(); c.arc(-3 + Math.cos(an) * R * 0.85, -9 + Math.sin(an) * R * 0.6, 2 + fluff * 2, 0, TAU); c.fill(); }
      c.beginPath(); c.ellipse(-3, -9, R * 0.9, R * 0.62, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(150,130,110,0.4)'; c.lineWidth = 0.6; for (let q = 0; q < 7; q++) { c.beginPath(); c.arc(-8 + q * 2.4, -9 + hsh(q + k) * 5 - 2, 1.6 + fluff, 0.2, 2.6); c.stroke(); }
      // Puschelschwanz
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-3 - R * 0.95, -10, 2.6 + fluff, 0, TAU); c.fill();
      // Vorderpfote
      c.fillStyle = cols[0]; c.beginPath(); c.ellipse(5, -1.2, 3, 1.6, 0, 0, TAU); c.fill(); outl(0.6);
      // Kopf
      c.save(); c.translate(7, -13); c.rotate(nib * 0.08);
      c.fillStyle = cols[0]; c.beginPath(); c.ellipse(1, 0, 5.4, 4.6, 0.1, 0, TAU); c.fill(); outl(0.8);
      // Ohren (wackeln)
      const ew = Math.sin(t * 1.7 + k) * 0.12;
      [[-1.5, -0.35 + ew], [1, -0.05 - ew]].forEach(([ex, ro]) => { c.save(); c.translate(ex, -3); c.rotate(ro); c.fillStyle = cols[0]; c.beginPath(); c.ellipse(0, -6, 2.1, 6, 0, 0, TAU); c.fill(); outl(0.7); c.fillStyle = '#f2b8c0'; c.beginPath(); c.ellipse(0, -6, 1.1, 4.6, 0, 0, TAU); c.fill(); c.restore(); });
      eye(2.2, -1, 1.4, t, k);
      c.fillStyle = '#e88a9a'; c.beginPath(); c.moveTo(5.6, 0.8 + nib); c.lineTo(6.6, 0.2 + nib); c.lineTo(6.6, 1.6 + nib); c.fill();
      c.strokeStyle = 'rgba(80,60,50,0.6)'; c.lineWidth = 0.4; for (let q = -1; q <= 1; q++) { c.beginPath(); c.moveTo(5.8, 1.4); c.lineTo(10, 1 + q * 1.6); c.stroke(); }
      c.restore();
      c.restore();
    }
    function drawDuck(x, y, S, a, t, k) {
      const dab = a.st === 'grow' ? Math.max(0, Math.sin(t * 1.8 + k * 2)) ** 2 : 0, wad = Math.sin(t * 3 + k) * 0.8, drake = k % 2 === 0;
      c.save(); c.translate(x, y); c.scale(S * 1.2, S * 1.2);
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, 0, 11, 2.4, 0, 0, TAU); c.fill();
      // Watschelfüße
      c.fillStyle = '#f29a2a'; [-3, 3].forEach((fx, q) => { const lift = q ? Math.max(0, wad) : Math.max(0, -wad); c.beginPath(); c.moveTo(fx - 1, -lift); c.lineTo(fx + 4, 0.6 - lift); c.lineTo(fx + 3.4, -1.4 - lift); c.closePath(); c.fill(); c.fillRect(fx - 0.6, -6, 1.2, 6 - lift); });
      // Körper
      const g = c.createLinearGradient(0, -16, 0, -3); g.addColorStop(0, drake ? '#d8d2c8' : '#c8a070'); g.addColorStop(1, drake ? '#a8a29a' : '#8a6438');
      c.fillStyle = g; c.beginPath(); c.moveTo(-12, -12); c.quadraticCurveTo(-13, -4, -3, -4); c.lineTo(5, -4); c.quadraticCurveTo(11, -5, 10, -11); c.quadraticCurveTo(8, -15, 1, -15); c.lineTo(-7, -14); c.quadraticCurveTo(-11, -16, -14, -17); c.quadraticCurveTo(-12, -14, -12, -12); c.fill(); outl();
      if (!drake) { c.strokeStyle = 'rgba(70,40,15,0.45)'; c.lineWidth = 0.6; for (let q = 0; q < 8; q++) { c.beginPath(); c.arc(-8 + q * 2.2, -9 + (q % 2) * 2, 1.4, 0.3, 2.8); c.stroke(); } }
      // Flügel mit blauem Spiegel
      c.fillStyle = drake ? '#8a847c' : '#7a5228'; c.beginPath(); c.ellipse(-2, -10, 7, 3.4, -0.15, 0, TAU); c.fill(); outl(0.6);
      c.fillStyle = '#3a5ad8'; c.fillRect(-5, -9.4, 4, 1.4); c.fillStyle = '#fff'; c.fillRect(-5, -8, 4, 0.5);
      // Hals und Kopf
      c.save(); c.translate(6, -13); c.rotate(dab * 1.3);
      if (drake) { c.fillStyle = '#fff'; c.fillRect(-1, 1, 5, 1.3); }
      c.fillStyle = drake ? '#1f7a4a' : '#b8905e'; c.beginPath(); c.moveTo(-1, 2); c.quadraticCurveTo(-1, -6, 3, -8); c.quadraticCurveTo(7, -9, 7, -5); c.quadraticCurveTo(6, -1, 4, 2); c.fill(); outl(0.7);
      if (drake) { c.fillStyle = 'rgba(120,255,200,0.35)'; c.beginPath(); c.ellipse(3, -6, 2, 1, -0.4, 0, TAU); c.fill(); }
      c.fillStyle = drake ? '#e8c43a' : '#e89a3a'; c.beginPath(); c.moveTo(6, -6); c.quadraticCurveTo(11, -6.5, 11, -4.6); c.quadraticCurveTo(9, -3.6, 6, -4); c.fill(); outl(0.5);
      c.fillStyle = '#1a1410'; c.beginPath(); c.arc(4.4, -6.2, 0.8, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(4.6, -6.6, 0.35, 0.35);
      c.restore();
      c.restore();
    }
    function drawAlpaca(x, y, S, a, t, k) {
      const wool = a.st === 'ready' ? 1 : a.st === 'grow' ? 0.3 + 0.7 * a.k : 0.3, eat = a.st === 'grow' ? Math.max(0, Math.sin(t * 1.2 + k * 2)) : 0, chew = a.st === 'grow' ? Math.sin(t * 8) * 0.5 : 0;
      const cols = [['#f4e8d4', '#d8c4a4'], ['#c8946a', '#9a6a44'], ['#7a5a4a', '#56403a'], ['#e8e0d8', '#c4bab0']][k % 4];
      c.save(); c.translate(x, y); c.scale(S * 0.95, S * 0.95);
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(0, 0, 18, 3.4, 0, 0, TAU); c.fill();
      leg(-9, -16, 15, 3.4, cols[1], '#3a2a1a', 0.4); leg(9, -16, 15, 3.4, cols[1], '#3a2a1a', -0.3);
      // Körper aus Wolle
      const R = 3.2 + wool * 3, bw = 13 + wool * 3, bh = 7 + wool * 2.6;
      c.fillStyle = cols[1]; for (let q = 0; q < 14; q++) { const an = q / 14 * TAU; c.beginPath(); c.arc(Math.cos(an) * bw + 0.7, -22 + Math.sin(an) * bh + 0.8, R, 0, TAU); c.fill(); }
      c.fillStyle = cols[0]; for (let q = 0; q < 14; q++) { const an = q / 14 * TAU; c.beginPath(); c.arc(Math.cos(an) * bw, -22 + Math.sin(an) * bh, R, 0, TAU); c.fill(); }
      c.beginPath(); c.ellipse(0, -22, bw, bh, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(120,90,60,0.35)'; c.lineWidth = 0.7; for (let q = 0; q < 8; q++) { c.beginPath(); c.arc((hsh(q + k * 3) - 0.5) * bw * 1.6, -22 + (hsh(q * 2 + k) - 0.5) * bh * 1.4, 1.6 + wool, 0.2, 2.7); c.stroke(); }
      // bunte Quaste am Ohr kommt später, erst Beine vorne
      leg(-12, -16, 15, 3.6, cols[0], '#2a1a10', -0.3); leg(6, -16, 15, 3.6, cols[0], '#2a1a10', 0.3);
      // langer Hals mit Wolle
      c.save(); c.translate(11, -25); c.rotate(eat * 0.9);
      c.fillStyle = cols[0]; c.beginPath(); c.moveTo(-3, 2); c.quadraticCurveTo(-2, -12, 1, -18); c.lineTo(7, -18); c.quadraticCurveTo(6, -8, 5, 2); c.fill(); outl(0.7);
      for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(1 + (q % 2) * 2, -4 - q * 3, 2 + wool, 0, TAU); c.fill(); }
      // Kopf
      c.save(); c.translate(4, -19); c.scale(1.45, 1.45);
      c.fillStyle = cols[0]; c.beginPath(); c.ellipse(0, 0, 4.6, 4, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(4.6, 1.4 + chew * 0.2, 3.2, 2.4, 0.2, 0, TAU); c.fill(); outl(0.7);
      c.fillStyle = cols[0]; [[-2.6, -0.3], [0.6, 0.2]].forEach(([ex, ro]) => { c.save(); c.translate(ex, -3); c.rotate(ro + Math.sin(t * 2 + k) * 0.1); c.beginPath(); c.ellipse(0, -3, 1.3, 3.4, 0, 0, TAU); c.fill(); outl(0.5); c.restore(); });
      c.fillStyle = cols[1]; c.beginPath(); c.arc(-0.6, -3.6, 2.4 + wool, 0, TAU); c.fill(); // Stirnlocke
      c.fillStyle = ['#e2473b', '#3a8ad8', '#f2b81a', '#8a3ad8'][k % 4]; c.beginPath(); c.arc(-2.8, -6.6, 1.3, 0, TAU); c.fill(); c.fillRect(-3.3, -6, 1, 2.4); // Ohrquaste
      eye(1.6, -0.6, 1.4, t, k);
      c.fillStyle = '#3a2a22'; c.beginPath(); c.arc(7.2, 0.6, 0.55, 0, TAU); c.fill(); c.strokeStyle = '#3a2a22'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(7, 2.2 + chew * 0.3); c.lineTo(5.6, 2.8 + chew * 0.3); c.stroke();
      c.restore(); c.restore();
      c.restore();
    }
    // Bienenvolk: Bienenkasten (Beute) mit Fluglöchern, Bienen schwärmen aus, Honig tropft, wenn fertig
    function drawBees(x, y, S, a, t, k) {
      const busy = a.st === 'grow' ? 1 : a.st === 'ready' ? 0.6 : a.st === 'idle' ? 0.3 : 0.25, fill = a.st === 'ready' ? 1 : a.st === 'grow' ? a.k : 0;
      c.save(); c.translate(x, y); c.scale(S, S);
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(0, 0, 18, 3, 0, 0, TAU); c.fill();
      // Ständer
      c.fillStyle = '#6b4423'; c.fillRect(-13, -6, 3, 6); c.fillRect(10, -6, 3, 6); c.fillRect(-15, -7, 30, 2.2);
      // zwei Zargen in Gelb und Weiß
      const box = (yy, h, col, col2) => { const g = c.createLinearGradient(-14, 0, 14, 0); g.addColorStop(0, col2); g.addColorStop(0.4, col); g.addColorStop(1, col2); c.fillStyle = g; c.fillRect(-14, yy, 28, h); c.strokeStyle = OL; c.lineWidth = 0.8; c.strokeRect(-14, yy, 28, h); c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(-9, yy + h * 0.35, 18, 1.6); };
      box(-19, 12, '#f2d060', '#c8a030'); box(-31, 12, '#f4efe0', '#c8c0ae');
      c.fillStyle = '#2a1a10'; c.fillRect(-6, -9.5, 12, 2); // Flugloch
      c.fillStyle = '#c8a030'; c.fillRect(-8, -7.6, 16, 1.4); // Anflugbrett
      // Dach
      c.fillStyle = '#6a7a8a'; c.beginPath(); c.moveTo(-17, -31); c.lineTo(0, -38); c.lineTo(17, -31); c.closePath(); c.fill(); outl(0.8); c.fillStyle = '#8a9aaa'; c.fillRect(-17, -32, 34, 1.6);
      // Honig quillt heraus, wenn fertig
      if (fill > 0) { c.fillStyle = `rgba(240,170,30,${0.35 + fill * 0.6})`; c.beginPath(); c.moveTo(-14, -19); c.lineTo(-14 + 28 * fill, -19); c.lineTo(-14 + 28 * fill, -18); c.lineTo(-14, -18); c.fill();
        if (a.st === 'ready') for (let q = 0; q < 3; q++) { const d = ((t * 0.6 + q / 3) % 1); c.fillStyle = '#f2a81e'; c.beginPath(); c.ellipse(-9 + q * 9, -18 + d * 10, 1.2, 1.2 + d * 1.6, 0, 0, TAU); c.fill(); } }
      // Bienen fliegen in Schleifen um den Kasten
      const nb = Math.round(3 + busy * 7);
      for (let q = 0; q < nb; q++) { const ph = t * (1.6 + hsh(q + k) * 1.4) + q * 2.1, bx = Math.cos(ph) * (14 + hsh(q * 3) * 12) + Math.sin(ph * 2.3) * 4, by = -24 + Math.sin(ph * 1.3) * (10 + hsh(q) * 8);
        c.save(); c.translate(bx, by); c.fillStyle = 'rgba(255,255,255,0.75)'; const fl = Math.abs(Math.sin(t * 40 + q)) * 1.6 + 0.5; c.beginPath(); c.ellipse(-0.6, -1.6, 1.4, fl, -0.4, 0, TAU); c.ellipse(0.8, -1.6, 1.4, fl, 0.4, 0, TAU); c.fill();
          c.fillStyle = '#f2c21a'; c.beginPath(); c.ellipse(0, 0, 2.2, 1.4, 0, 0, TAU); c.fill(); c.fillStyle = '#1a1410'; c.fillRect(-0.9, -1.3, 0.7, 2.6); c.fillRect(0.5, -1.3, 0.7, 2.6); c.restore(); }
      c.restore();
    }
    function sceneZiege(t) {
      sky(t, '#6aaee0', '#c0e0f2'); const hz = HZ();
      // schroffe Felsberge
      c.fillStyle = '#8a8478'; c.beginPath(); c.moveTo(0, hz); for (let x = 0; x <= W; x += 10) c.lineTo(x, hz * (0.3 + 0.22 * Math.abs(Math.sin(x * 0.011 + 1.2)) + 0.05 * Math.sin(x * 0.07))); c.lineTo(W, hz); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.18)'; for (let x = 0; x <= W; x += 10) { const yy = hz * (0.3 + 0.22 * Math.abs(Math.sin(x * 0.011 + 1.2)) + 0.05 * Math.sin(x * 0.07)); c.fillRect(x, yy, 4, hz - yy); }
      hills('#a4c470', '#8cb05a', hz, 0.07);
      ground('#9cbc64', '#7ea248', ['rgba(60,80,30,0.35)', 'rgba(230,240,180,0.4)', 'rgba(140,130,110,0.55)']);
      // Kletterfelsen mit Ziege obendrauf
      const rx = W * 0.72, ry = hz + 2; c.fillStyle = '#9a9488'; c.beginPath(); c.moveTo(rx - 34, ry); c.lineTo(rx - 22, ry - 22); c.lineTo(rx - 6, ry - 30); c.lineTo(rx + 12, ry - 24); c.lineTo(rx + 30, ry); c.fill(); outl(1);
      c.fillStyle = 'rgba(255,255,255,0.2)'; c.beginPath(); c.moveTo(rx - 22, ry - 22); c.lineTo(rx - 6, ry - 30); c.lineTo(rx - 4, ry - 20); c.fill();
      drawGoat(rx - 6, ry - 28, 0.6, { st: 'idle' }, t, 1);
      // Käserei-Hütte aus Holz mit Käselaiben
      const hx = W * 0.05, hw = Math.min(96, W * 0.22), hh = H * 0.13;
      for (let q = 0; q < hw; q += 6) { c.fillStyle = q / 6 % 2 ? '#8a5a2b' : '#9c6a36'; c.fillRect(hx + q, hz - hh, 6, hh); }
      c.fillStyle = '#5a6a7a'; c.beginPath(); c.moveTo(hx - 6, hz - hh + 1); c.lineTo(hx + hw / 2, hz - hh - hh * 0.6); c.lineTo(hx + hw + 6, hz - hh + 1); c.fill(); outl(1);
      c.fillStyle = '#2a1a10'; c.fillRect(hx + hw * 0.38, hz - hh * 0.6, hw * 0.24, hh * 0.6);
      c.fillStyle = '#f2d060'; c.font = '700 9px Fredoka, system-ui'; c.textAlign = 'center'; c.fillText('KÄSEREI', hx + hw / 2, hz - hh + 9);
      for (let q = 0; q < 3; q++) { const kx = hx + hw + 12 + q * 13, ky = hz; c.fillStyle = '#f2c84a'; c.beginPath(); c.ellipse(kx, ky - 3, 6, 3.4, 0, 0, TAU); c.fill(); c.fillRect(kx - 6, ky - 6, 12, 3); c.fillStyle = '#f6d870'; c.beginPath(); c.ellipse(kx, ky - 6, 6, 2.2, 0, 0, TAU); c.fill(); outl(0.6); }
      plankFence(H * 0.395, '#a0703c', '#8a5a2b');
    }
    function sceneKaninchen(t) {
      sky(t, '#66b6e8', '#b8e2f6'); const hz = HZ();
      hills('#9ccc6c', '#86bc58', hz, 0.08);
      ground('#86b850', '#6aa03c', ['rgba(40,90,20,0.3)', 'rgba(220,240,160,0.4)', 'rgba(255,255,255,0.4)']);
      // Gemüsegarten: Möhrenreihen
      for (let r = 0; r < 2; r++) for (let q = 0; q < 10; q++) { const px = W * 0.5 + q * W * 0.045, py = hz - 2 + r * 7; c.fillStyle = '#6a4a2a'; c.beginPath(); c.ellipse(px, py, 4, 1.4, 0, 0, TAU); c.fill(); c.fillStyle = '#ff8a2a'; c.beginPath(); c.moveTo(px - 1.6, py - 1); c.lineTo(px + 1.6, py - 1); c.lineTo(px, py + 1.6); c.fill(); c.strokeStyle = '#4f9a3a'; c.lineWidth = 1.2; for (let l = -1; l <= 1; l++) { c.beginPath(); c.moveTo(px, py - 1); c.lineTo(px + l * 2.2, py - 6 - Math.abs(l)); c.stroke(); } }
      // Kaninchenstall mit Gitter und Rampe
      const sx = W * 0.05, sw = Math.min(100, W * 0.24), sh = H * 0.11, sy = hz - 8;
      c.fillStyle = '#6b4423'; c.fillRect(sx + 3, sy, 4, 8); c.fillRect(sx + sw - 7, sy, 4, 8);
      c.fillStyle = '#c89a5a'; c.fillRect(sx, sy - sh, sw, sh); outl(1);
      c.fillStyle = '#2a2018'; c.fillRect(sx + sw * 0.08, sy - sh * 0.8, sw * 0.5, sh * 0.65); c.strokeStyle = '#b8bcc0'; c.lineWidth = 0.7; for (let q = 0; q <= 8; q++) { c.beginPath(); c.moveTo(sx + sw * 0.08 + q * sw * 0.0625, sy - sh * 0.8); c.lineTo(sx + sw * 0.08 + q * sw * 0.0625, sy - sh * 0.15); c.stroke(); }
      c.fillStyle = '#f6f2ec'; c.beginPath(); c.ellipse(sx + sw * 0.3, sy - sh * 0.3, 6, 4, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(sx + sw * 0.36, sy - sh * 0.55, 1.4, 4, 0.3, 0, TAU); c.fill();
      c.fillStyle = '#7a4a22'; c.fillRect(sx + sw * 0.64, sy - sh * 0.75, sw * 0.28, sh * 0.6);
      c.fillStyle = '#a8542a'; c.beginPath(); c.moveTo(sx - 5, sy - sh + 1); c.lineTo(sx + sw / 2, sy - sh - sh * 0.55); c.lineTo(sx + sw + 5, sy - sh + 1); c.fill(); outl(1);
      c.strokeStyle = '#8a5a2b'; c.lineWidth = 3; c.beginPath(); c.moveTo(sx + sw * 0.78, sy); c.lineTo(sx + sw + 16, hz + 1); c.stroke();
      // Gießkanne und Salatköpfe
      c.fillStyle = '#5a9ad8'; rr(c, W * 0.36, hz - 10, 12, 10, 2); c.fill(); c.strokeStyle = '#5a9ad8'; c.lineWidth = 2; c.beginPath(); c.moveTo(W * 0.36 + 12, hz - 6); c.lineTo(W * 0.36 + 19, hz - 12); c.stroke();
      for (let q = 0; q < 3; q++) { c.fillStyle = q % 2 ? '#7ac850' : '#5aa83a'; c.beginPath(); c.arc(W * 0.42 + q * 10, hz - 3, 4.5, 0, TAU); c.fill(); }
      plankFence(H * 0.395, '#c8a070', '#a07a4a');
    }
    function sceneEnte(t) {
      sky(t, '#70b8e4', '#c4e6f6'); const hz = HZ();
      hills('#98c870', '#84b85c', hz, 0.07);
      ground('#8cc05a', '#70a842', ['rgba(40,90,20,0.3)', 'rgba(220,240,160,0.4)', 'rgba(255,255,255,0.4)']);
      // Teich mit Seerosen, Schilf und Steg
      const px = W * 0.62, py = H * 0.36, pw = W * 0.3;
      c.fillStyle = '#4a8ab8'; c.beginPath(); c.ellipse(px, py, pw, H * 0.04, 0, 0, TAU); c.fill(); c.fillStyle = '#6aaee0'; c.beginPath(); c.ellipse(px, py - 1, pw * 0.92, H * 0.03, 0, 0, TAU); c.fill();
      for (let q = 0; q < 4; q++) { const wx = px - pw * 0.6 + ((t * 8 + q * 40) % (pw * 1.2)); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(wx - 5, py + (q % 2) * 3); c.lineTo(wx + 5, py + (q % 2) * 3); c.stroke(); }
      [[px - pw * 0.4, py + 2], [px + pw * 0.3, py - 2], [px + pw * 0.05, py + 3]].forEach(([lx, ly], q) => { c.fillStyle = '#4f9a3a'; c.beginPath(); c.arc(lx, ly, 4, 0.3, TAU - 0.3); c.lineTo(lx, ly); c.fill(); if (q !== 1) { c.fillStyle = '#ffb8d0'; c.beginPath(); c.arc(lx + 1, ly - 1.5, 1.8, 0, TAU); c.fill(); } });
      for (let q = 0; q < 9; q++) { const sx2 = px + pw * 0.75 + q * 3, sh2 = 14 + hsh(q) * 10; c.strokeStyle = '#5a8a3a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(sx2, py + 2); c.quadraticCurveTo(sx2 + Math.sin(t + q) * 2, py - sh2 / 2, sx2 + Math.sin(t * 1.3 + q) * 3, py - sh2); c.stroke(); if (q % 3 === 0) { c.fillStyle = '#6a4a2a'; c.fillRect(sx2 + Math.sin(t * 1.3 + q) * 3 - 1.2, py - sh2 - 1, 2.4, 6); } }
      c.fillStyle = '#9c6a36'; c.fillRect(px - pw * 0.95, py - 4, pw * 0.4, 3); for (let q = 0; q < 3; q++) c.fillRect(px - pw * 0.95 + q * pw * 0.18, py - 4, 2, 9);
      drawDuck(px + pw * 0.1 + Math.sin(t * 0.3) * pw * 0.3, py + 1, 0.55, { st: 'idle' }, t, 0);
      // Entenhaus auf Pfählen am Ufer
      const hx = W * 0.06, hw = Math.min(80, W * 0.2), hh = H * 0.1;
      c.fillStyle = '#6b4423'; c.fillRect(hx + 4, hz - 6, 3, 6); c.fillRect(hx + hw - 7, hz - 6, 3, 6);
      c.fillStyle = '#f2e2b8'; c.fillRect(hx, hz - 6 - hh, hw, hh); outl(1);
      c.fillStyle = '#3a8a6a'; c.beginPath(); c.moveTo(hx - 5, hz - 6 - hh + 1); c.lineTo(hx + hw / 2, hz - 6 - hh - hh * 0.6); c.lineTo(hx + hw + 5, hz - 6 - hh + 1); c.fill(); outl(1);
      c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(hx + hw / 2, hz - 6, hh * 0.4, Math.PI, 0); c.fill();
      c.fillStyle = '#d9b24a'; c.beginPath(); c.ellipse(hx + hw + 14, hz - 1, 9, 3, 0, 0, TAU); c.fill(); c.fillStyle = '#f6f2e0'; for (let q = 0; q < 3; q++) { c.beginPath(); c.ellipse(hx + hw + 9 + q * 5, hz - 3, 1.8, 1.2, 0, 0, TAU); c.fill(); }
      plankFence(H * 0.395, '#a0703c', '#8a5a2b');
    }
    function sceneAlpaka(t) {
      sky(t, '#5ea6e0', '#bcdcf2'); const hz = HZ();
      // hohe Anden mit Schnee
      c.fillStyle = '#8496aa'; c.beginPath(); c.moveTo(0, hz); [[0, 0.55], [0.12, 0.22], [0.25, 0.45], [0.4, 0.12], [0.55, 0.4], [0.7, 0.18], [0.85, 0.42], [1, 0.25]].forEach(([fx2, fy2]) => c.lineTo(fx2 * W, hz * fy2)); c.lineTo(W, hz); c.fill();
      c.fillStyle = '#f4f8fb'; [[0.12, 0.22], [0.4, 0.12], [0.7, 0.18]].forEach(([fx2, fy2]) => { const mx = fx2 * W, my = hz * fy2; c.beginPath(); c.moveTo(mx - 18, my + 14); c.lineTo(mx, my); c.lineTo(mx + 18, my + 14); c.lineTo(mx + 6, my + 10); c.lineTo(mx - 4, my + 15); c.fill(); });
      hills('#b8c87a', '#a0b464', hz, 0.07);
      ground('#b4bc70', '#98a458', ['rgba(90,80,30,0.3)', 'rgba(240,240,190,0.4)', 'rgba(140,120,90,0.5)']);
      // Lehmhütte mit Strohdach und bunten Decken
      const hx = W * 0.05, hw = Math.min(90, W * 0.21), hh = H * 0.12;
      c.fillStyle = '#c8865a'; c.fillRect(hx, hz - hh, hw, hh); outl(1); c.fillStyle = 'rgba(255,255,255,0.12)'; for (let q = 0; q < 10; q++) c.fillRect(hx + hsh(q) * (hw - 6), hz - hh + hsh(q + 4) * (hh - 3), 6, 2);
      c.fillStyle = '#d9b24a'; c.beginPath(); c.moveTo(hx - 7, hz - hh + 2); c.lineTo(hx + hw / 2, hz - hh - hh * 0.6); c.lineTo(hx + hw + 7, hz - hh + 2); c.fill(); outl(1);
      c.fillStyle = '#2a1a10'; c.fillRect(hx + hw * 0.4, hz - hh * 0.62, hw * 0.2, hh * 0.62);
      // Wäscheleine mit gewebten Decken
      const lx0 = hx + hw + 10, lx1 = lx0 + Math.min(90, W * 0.22); c.strokeStyle = '#6b4423'; c.lineWidth = 2; c.beginPath(); c.moveTo(lx0, hz); c.lineTo(lx0, hz - 26); c.moveTo(lx1, hz); c.lineTo(lx1, hz - 26); c.stroke(); c.strokeStyle = '#555'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(lx0, hz - 25); c.quadraticCurveTo((lx0 + lx1) / 2, hz - 21, lx1, hz - 25); c.stroke();
      for (let q = 0; q < 3; q++) { const dx = lx0 + 6 + q * (lx1 - lx0 - 12) / 3, dw = (lx1 - lx0 - 12) / 3 - 3, sw2 = Math.sin(t * 1.5 + q) * 1.2; ['#e2473b', '#f2b81a', '#3a8ad8', '#2aa86a', '#8a3ad8'].forEach((col, r) => { c.fillStyle = col; c.fillRect(dx + sw2 * r * 0.2, hz - 23 + r * 3, dw, 3); }); c.fillStyle = '#fff'; for (let r = 0; r < 4; r++) c.fillRect(dx + 2 + r * dw / 4, hz - 17, 1.4, 1.4); }
      // Kaktus
      const kx = W * 0.88; c.fillStyle = '#5a9a4a'; rr(c, kx - 3, hz - 26, 6, 26, 3); c.fill(); rr(c, kx - 10, hz - 18, 4, 10, 2); c.fill(); rr(c, kx + 6, hz - 22, 4, 12, 2); c.fill(); c.fillRect(kx - 8, hz - 10, 6, 3); c.fillRect(kx + 2, hz - 12, 6, 3);
      plankFence(H * 0.395, '#a0703c', '#8a5a2b');
    }
    function sceneBiene(t) {
      sky(t, '#68b4e6', '#c4e6f4'); const hz = HZ();
      hills('#a4d07a', '#90c066', hz, 0.08);
      // Lavendelfeld
      for (let r = 0; r < 4; r++) for (let x = W * 0.45; x < W; x += 9) { const yy = hz * (0.86 + r * 0.04); c.fillStyle = r % 2 ? '#8a6ad8' : '#9a7ae8'; c.beginPath(); c.ellipse(x + (r % 2) * 4, yy, 4, 2.2, 0, 0, TAU); c.fill(); }
      ground('#90c460', '#74aa48', ['rgba(40,90,20,0.3)', 'rgba(255,240,140,0.6)', 'rgba(255,170,220,0.6)']);
      // Blumen am Boden
      for (let q = 0; q < 16; q++) { const fx2 = hsh(q * 5) * W, fy2 = hz + 2 + hsh(q * 9) * (H * 0.03); c.fillStyle = ['#ffd23f', '#ff8ab4', '#fff', '#b58cff'][q % 4]; for (let p = 0; p < 5; p++) { const an = p / 5 * TAU; c.beginPath(); c.arc(fx2 + Math.cos(an) * 1.8, fy2 + Math.sin(an) * 1.8, 1.3, 0, TAU); c.fill(); } c.fillStyle = '#e2a020'; c.beginPath(); c.arc(fx2, fy2, 1, 0, TAU); c.fill(); }
      // Imkerhaus mit Honiggläsern
      const hx = W * 0.05, hw = Math.min(96, W * 0.23), hh = H * 0.13;
      c.fillStyle = '#e8d2a0'; c.fillRect(hx, hz - hh, hw, hh); outl(1);
      c.strokeStyle = '#8a5a2b'; c.lineWidth = 2; c.strokeRect(hx + 1, hz - hh + 1, hw - 2, hh - 2); c.beginPath(); c.moveTo(hx + 1, hz - hh + 1); c.lineTo(hx + hw / 2, hz - hh * 0.5); c.lineTo(hx + hw - 1, hz - hh + 1); c.stroke();
      c.fillStyle = '#b8442a'; c.beginPath(); c.moveTo(hx - 6, hz - hh + 1); c.lineTo(hx + hw / 2, hz - hh - hh * 0.55); c.lineTo(hx + hw + 6, hz - hh + 1); c.fill(); outl(1);
      c.fillStyle = '#2a1a10'; c.fillRect(hx + hw * 0.62, hz - hh * 0.62, hw * 0.2, hh * 0.62);
      // Bienenkorb (Strohkorb) neben dem Haus
      const bx = hx + hw + 18, by = hz; for (let q = 0; q < 5; q++) { c.fillStyle = q % 2 ? '#d9b24a' : '#c89a3a'; c.beginPath(); c.ellipse(bx, by - 3 - q * 4.4, 11 - q * 1.6, 3, 0, 0, TAU); c.fill(); } c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(bx, by - 3, 2, Math.PI, 0); c.fill();
      // Regal mit Honiggläsern
      const rx = bx + 22; c.fillStyle = '#8a5a2b'; c.fillRect(rx, hz - 14, 34, 2); c.fillRect(rx, hz - 1, 34, 2); c.fillRect(rx, hz - 14, 2, 15); c.fillRect(rx + 32, hz - 14, 2, 15);
      for (let q = 0; q < 4; q++) { c.fillStyle = '#f2a81e'; rr(c, rx + 3 + q * 7.5, hz - 9, 6, 8, 1.4); c.fill(); c.fillStyle = '#fff'; c.fillRect(rx + 3 + q * 7.5, hz - 10.5, 6, 2); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(rx + 4 + q * 7.5, hz - 8, 1.2, 5); }
      plankFence(H * 0.395, '#a0703c', '#8a5a2b');
    }
    const DRAW = { kuh: drawCow, schaf: drawSheep, schwein: drawPig, huhn: drawHen, ziege: drawGoat, kaninchen: drawRabbit, ente: drawDuck, alpaka: drawAlpaca, biene: drawBees };
    const SCENE = { kuh: sceneKuh, schaf: sceneSchaf, schwein: sceneSchwein, huhn: sceneHuhn, ziege: sceneZiege, kaninchen: sceneKaninchen, ente: sceneEnte, alpaka: sceneAlpaka, biene: sceneBiene };

    // ---------- Produkte, Futter, Tröge ----------
    function prodIcon(id, x, y, s) {
      c.save(); c.translate(x, y); c.scale(s, s);
      if (id === 'milch') { const g = c.createLinearGradient(-6, 0, 6, 0); g.addColorStop(0, '#9aa3ad'); g.addColorStop(0.5, '#eef2f6'); g.addColorStop(1, '#7d8690'); c.fillStyle = g; c.beginPath(); c.moveTo(-6, -8); c.lineTo(6, -8); c.lineTo(4.5, 2); c.lineTo(-4.5, 2); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, -8, 6, 1.8, 0, 0, TAU); c.fill(); c.strokeStyle = '#6d7680'; c.lineWidth = 1; c.beginPath(); c.arc(0, -8, 6.5, Math.PI, 0); c.stroke(); }
      else if (id === 'wolle') { c.fillStyle = '#f4efe0'; c.beginPath(); c.arc(0, -4, 6, 0, TAU); c.fill(); c.strokeStyle = '#c8b89a'; c.lineWidth = 0.8; for (let q = 0; q < 4; q++) { c.beginPath(); c.arc(0, -4, 5, q * 0.8, q * 0.8 + 2.2); c.stroke(); } c.beginPath(); c.moveTo(5, -2); c.quadraticCurveTo(9, 1, 7, 3); c.stroke(); }
      else if (id === 'trueffel') { c.fillStyle = '#4a2e1a'; c.beginPath(); c.arc(-1.5, -3, 4, 0, TAU); c.arc(2.5, -4, 3.5, 0, TAU); c.arc(0.5, -6.5, 3, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.18)'; for (let q = 0; q < 6; q++) c.fillRect(-3 + hsh(q) * 6, -8 + hsh(q + 3) * 7, 1, 1); }
      else if (id === 'ei') { c.fillStyle = '#f6e6c8'; c.beginPath(); c.ellipse(0, -4, 3.8, 5, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(-1.2, -6, 1, 1.6, -0.3, 0, TAU); c.fill(); }
      else if (id === 'kaese') { c.fillStyle = '#f2c84a'; c.beginPath(); c.moveTo(-7, 0); c.lineTo(7, 0); c.lineTo(7, -6); c.lineTo(-7, -9); c.closePath(); c.fill(); c.fillStyle = '#f8dc78'; c.beginPath(); c.moveTo(-7, -9); c.lineTo(7, -6); c.lineTo(4, -8); c.closePath(); c.fill(); c.fillStyle = '#d8a830'; [[-3, -4], [2, -2], [4, -5]].forEach(([hx, hy]) => { c.beginPath(); c.arc(hx, hy, 1.1, 0, TAU); c.fill(); }); }
      else if (id === 'angora' || id === 'alpaka') { c.fillStyle = id === 'angora' ? '#fbf6f0' : '#e8b878'; for (let q = 0; q < 6; q++) { c.beginPath(); c.arc(-4 + q * 1.6, -4 + Math.sin(q * 2) * 2, 3.2, 0, TAU); c.fill(); } c.strokeStyle = id === 'angora' ? '#d8ccc0' : '#b8885a'; c.lineWidth = 0.7; for (let q = 0; q < 3; q++) { c.beginPath(); c.arc(-2 + q * 2.4, -4, 2, 0.3, 2.6); c.stroke(); } }
      else if (id === 'daunen') { c.rotate(-0.5); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, -4, 2.8, 6.5, 0, 0, TAU); c.fill(); c.strokeStyle = '#b8b0a8'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(0, 3); c.lineTo(0, -10); c.stroke(); for (let q = 0; q < 4; q++) { c.beginPath(); c.moveTo(0, -1 - q * 2.2); c.lineTo(-2.4, -3 - q * 2.2); c.moveTo(0, -1 - q * 2.2); c.lineTo(2.4, -3 - q * 2.2); c.stroke(); } }
      else if (id === 'honig') { c.fillStyle = '#f2a81e'; rr(c, -5, -9, 10, 10, 2); c.fill(); c.fillStyle = '#e2473b'; c.fillRect(-5.5, -11, 11, 2.6); c.fillStyle = '#fff'; c.fillRect(-5.5, -11, 11, 0.8); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(-3.6, -7, 1.4, 6); c.fillStyle = '#fff3c0'; rr(c, -3, -5, 6, 3.4, 1); c.fill(); }
      c.restore();
    }
    function foodHeap(food, x, y, w, lvl, t) {
      if (lvl <= 0.02) return; const [a, b] = FOOD_COL[food];
      for (let q = 0; q < 9; q++) { c.fillStyle = q % 2 ? a : b; const px = x + (hsh(q * 7) - 0.5) * w * 0.8, py = y - lvl * 3.5 * hsh(q * 3); if (food === 'heu') { c.strokeStyle = q % 2 ? a : b; c.lineWidth = 1; c.beginPath(); c.moveTo(px - 3, py); c.lineTo(px + 3, py - 2 * lvl); c.stroke(); } else { c.beginPath(); c.arc(px, py, food === 'koerner' ? 0.9 : 1.6, 0, TAU); c.fill(); } }
    }
    function trough(food, x, y, w, lvl, t, small) {
      const h = small ? 4 : 6;
      if (small) { c.fillStyle = '#9aa3ad'; c.beginPath(); c.ellipse(x, y - 2, w / 2, 3, 0, 0, TAU); c.fill(); c.fillStyle = '#6d7680'; c.beginPath(); c.ellipse(x, y - 3, w / 2 - 1.5, 1.8, 0, 0, TAU); c.fill(); }
      else { c.fillStyle = '#7a4a22'; c.beginPath(); c.moveTo(x - w / 2, y - h); c.lineTo(x + w / 2, y - h); c.lineTo(x + w / 2 - 2, y); c.lineTo(x - w / 2 + 2, y); c.fill(); c.fillStyle = '#4a2a12'; c.fillRect(x - w / 2 + 1.5, y - h, w - 3, 2); c.strokeStyle = 'rgba(255,220,170,0.25)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x - w / 2 + 2, y - h / 2); c.lineTo(x + w / 2 - 2, y - h / 2); c.stroke(); }
      foodHeap(food, x, y - h + 1, w, lvl, t);
    }
    function waterBowl(x, y, w, lvl, t, small) {
      const h = small ? 4 : 6;
      c.fillStyle = small ? '#9aa3ad' : '#8f8a82'; c.beginPath(); c.moveTo(x - w / 2, y - h); c.lineTo(x + w / 2, y - h); c.lineTo(x + w / 2 - 1.5, y); c.lineTo(x - w / 2 + 1.5, y); c.fill();
      c.fillStyle = '#5a5650'; c.beginPath(); c.ellipse(x, y - h, w / 2, 1.8, 0, 0, TAU); c.fill();
      if (lvl > 0.02) { c.fillStyle = '#5ab4ff'; c.beginPath(); c.ellipse(x, y - h, (w / 2 - 1) * (0.5 + 0.5 * lvl), 1.4, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(x - 2 + Math.sin(t * 2) * 2, y - h - 0.6, 2.5, 0.6); }
    }
    function bubble(x, y, t, i, fn) { const bob = Math.sin(t * 4 + i) * 1.8; c.fillStyle = 'rgba(255,255,255,0.93)'; rr(c, x - 12, y - 22 + bob, 24, 18, 7); c.fill(); c.beginPath(); c.moveTo(x - 3, y - 4 + bob); c.lineTo(x, y + 1 + bob); c.lineTo(x + 3, y - 4 + bob); c.fill(); fn(x, y - 13 + bob); }

    function drawSlot(pen, an, i, a, t, J, st, fs) {
      const b = slot(i), S = scaleOf(b), cx = b.x + b.w * 0.48, fy = b.y + b.h * 0.86;
      const n = st.farm.pens && st.farm.pens[pen] ? st.farm.pens[pen].list.length : 0;
      // Untergrund je Tierart
      const pad = { kuh: 'rgba(217,178,74,0.55)', schaf: 'rgba(120,170,80,0.5)', schwein: 'rgba(74,52,32,0.75)', huhn: 'rgba(217,178,74,0.6)', ziege: 'rgba(150,140,120,0.5)', kaninchen: 'rgba(120,170,80,0.5)', ente: 'rgba(90,150,210,0.55)', alpaka: 'rgba(200,180,120,0.5)', biene: 'rgba(180,140,230,0.45)' }[pen];
      if (!a) {
        if (i === n) {
          c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2; c.setLineDash([5, 4]); rr(c, b.x, b.y, b.w, b.h, 10); c.stroke(); c.setLineDash([]);
          c.globalAlpha = 0.35; DRAW[pen](cx, fy - 2, S * 0.8, { st: 'idle' }, t, i); c.globalAlpha = 1;
          c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 13px Fredoka, system-ui, sans-serif'; c.lineWidth = 3; c.strokeStyle = 'rgba(40,30,10,0.6)';
          const tx = '+ ' + (n ? 'Noch ' + (an.fem ? 'eine ' : 'ein ') + an.one : (an.fem ? 'Erste ' : 'Erstes ') + an.one);
          c.strokeText(tx, b.x + b.w / 2, b.y + 14); c.fillText(tx, b.x + b.w / 2, b.y + 14);
          c.font = '600 11px Fredoka, system-ui, sans-serif'; const pc = J.fmtNum(J.animalCost(st, pen)) + ' Gold'; c.strokeText(pc, b.x + b.w / 2, b.y + 29); c.fillStyle = '#ffd23f'; c.fillText(pc, b.x + b.w / 2, b.y + 29);
        } else { c.fillStyle = 'rgba(255,255,255,0.08)'; rr(c, b.x, b.y, b.w, b.h, 10); c.fill(); }
        return;
      }
      c.fillStyle = pad; c.beginPath(); c.ellipse(cx, fy, b.w * 0.44, b.h * 0.13, 0, 0, TAU); c.fill();
      if (pen === 'kuh' || pen === 'huhn') { c.strokeStyle = 'rgba(160,120,40,0.55)'; c.lineWidth = 1; for (let q = 0; q < 10; q++) { const px = cx + (hsh(i * 13 + q) - 0.5) * b.w * 0.8, py = fy + (hsh(i * 7 + q) - 0.5) * b.h * 0.18; c.beginPath(); c.moveTo(px - 3, py); c.lineTo(px + 3, py - 1); c.stroke(); } }
      const T = J.animalTime(st, an, a.sp), k = a.st === 'grow' ? Math.min(1, a.t / T) : a.st === 'ready' ? 1 : 0;
      const view = Object.assign({}, a, { k });
      const foodL = a.st === 'thirsty' ? 1 : a.st === 'grow' ? 1 - k : 0, waterL = a.st === 'grow' ? 1 - k * 0.8 : 0;
      const small = pen === 'huhn' || pen === 'kaninchen' || pen === 'ente', tw = Math.min(30, b.w * 0.3) * (small ? 0.6 : 1);
      // Tröge hinter dem Tier (oben im Slot) für Kuh/Schaf/Schwein, beim Huhn davor
      const trX = cx + b.w * 0.3, trY = fy - (small ? -2 : 2);
      waterBowl(cx - b.w * 0.36, fy - 6, tw * 0.62, waterL, t, small); // Tränke hinten links
      if (pen === 'schwein' && (a.st === 'grow' || a.st === 'ready')) { c.fillStyle = 'rgba(90,60,30,0.8)'; c.beginPath(); c.ellipse(cx + 16 * S, fy + 3, 7 * S, 2.2 * S, 0, 0, TAU); c.fill(); }
      DRAW[pen](cx - (small ? 4 : 6) * S, fy, S * (small ? 1.25 : 1), view, t, i);
      trough(an.food, trX, trY, tw, foodL, t, small);
      // Huhn: Nest mit Eiern, Schwein: Trüffel, wenn bereit
      if (a.st === 'ready') {
        if (pen === 'huhn') { const nx = cx - b.w * 0.2, ny = fy + 4; c.fillStyle = '#c9a040'; c.beginPath(); c.ellipse(nx, ny - 2, 9, 3.5, 0, 0, TAU); c.fill(); prodIcon('ei', nx - 3, ny - 1, 0.9); prodIcon('ei', nx + 2.5, ny - 1.5, 0.9); }
        if (pen === 'schwein') prodIcon('trueffel', cx + 16 * S, fy + 4, 0.9 * S);
      }
      // Status oben im Slot
      const bx = cx + (small ? 0 : 4 * S), by = b.y + 24;
      if (a.st === 'hungry') bubble(bx, by, t, i, (x, y) => { const [ca, cb] = FOOD_COL[an.food]; if (an.food === 'heu') { c.strokeStyle = ca; c.lineWidth = 1.6; for (let q = -3; q <= 3; q++) { c.beginPath(); c.moveTo(x + q * 1.4, y + 5); c.lineTo(x + q * 2, y - 5); c.stroke(); } c.strokeStyle = '#c0392b'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x + 5, y); c.stroke(); } else if (an.food === 'abfall') { c.fillStyle = '#e2473b'; c.beginPath(); c.arc(x - 3, y, 3.5, 0, TAU); c.fill(); c.fillStyle = '#7aa040'; c.beginPath(); c.ellipse(x + 3.5, y + 1, 3, 2, 0.5, 0, TAU); c.fill(); c.fillStyle = '#c97a3a'; c.fillRect(x - 1, y - 6, 1.2, 3); } else if (an.food === 'moehren') { c.fillStyle = '#ff8a2a'; c.beginPath(); c.moveTo(x - 2.5, y - 3); c.lineTo(x + 2.5, y - 3); c.lineTo(x, y + 6); c.fill(); c.strokeStyle = '#4f9a3a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y - 3); c.lineTo(x - 2, y - 7); c.moveTo(x, y - 3); c.lineTo(x + 2, y - 7); c.stroke(); } else if (an.food === 'zucker') { c.fillStyle = '#ffd23f'; for (let p = 0; p < 5; p++) { const q = p / 5 * TAU; c.beginPath(); c.arc(x + Math.cos(q) * 3, y + Math.sin(q) * 3, 2.2, 0, TAU); c.fill(); } c.fillStyle = '#e2a020'; c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill(); } else { c.fillStyle = ca; for (let q = 0; q < 9; q++) { c.beginPath(); c.ellipse(x + (q % 3 - 1) * 3, y + (Math.floor(q / 3) - 1) * 3, 1.2, 1.6, q, 0, TAU); c.fill(); } } });
      else if (a.st === 'thirsty') bubble(bx, by, t, i, (x, y) => { c.fillStyle = '#4bb8ff'; c.beginPath(); c.moveTo(x, y - 7); c.quadraticCurveTo(x + 6, y + 1, x, y + 5); c.quadraticCurveTo(x - 6, y + 1, x, y - 7); c.fill(); c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(x - 1.6, y, 1.2, 0, TAU); c.fill(); });
      else if (a.st === 'grow') {
        const bw2 = Math.min(64, b.w - 16), x0 = b.x + (b.w - bw2) / 2, y0 = b.y + 5;
        c.fillStyle = 'rgba(0,0,0,0.45)'; rr(c, x0, y0, bw2, 6, 3); c.fill(); c.fillStyle = a.fk ? ['#5ee07a', '#8ee05e', '#ffd23f', '#ff9a3d', '#ff5ab4'][a.fk] : '#5ee07a'; rr(c, x0, y0, Math.max(3, bw2 * k), 6, 3); c.fill();
        c.fillStyle = '#fff'; c.font = '600 10px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.5)'; const rem = Math.ceil(T - a.t), tx = rem >= 60 ? Math.floor(rem / 60) + ' min ' + String(rem % 60).padStart(2, '0') : rem + ' s'; c.strokeText(tx, b.x + b.w / 2, y0 + 8); c.fillText(tx, b.x + b.w / 2, y0 + 8);
      } else if (a.st === 'ready') {
        const pr = 0.6 + 0.4 * Math.sin(t * 5 + i); c.strokeStyle = `rgba(255,230,120,${pr})`; c.lineWidth = 2; rr(c, b.x, b.y, b.w, b.h, 10); c.stroke();
        prodIcon(an.prod, b.x + b.w - 14, b.y + 20 + Math.sin(t * 3 + i) * 2, 1.3);
        c.fillStyle = '#fff'; c.font = '700 12px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top'; c.lineWidth = 3; c.strokeStyle = 'rgba(60,40,10,0.75)'; c.strokeText(an.verb + '!', b.x + b.w / 2 - 6, b.y + 4); c.fillText(an.verb + '!', b.x + b.w / 2 - 6, b.y + 4);
      }
    }

    // ---------- Werkzeug-Animation beim Antippen ----------
    function drawTool(tl, pen, t) {
      const b = slot(tl.i), S = scaleOf(b), p = Math.min(1, tl.t / 0.9), cx = b.x + b.w * 0.48, fy = b.y + b.h * 0.86, trX = cx + b.w * 0.3;
      c.save(); c.globalAlpha = p > 0.85 ? (1 - p) / 0.15 : 1;
      if (tl.a === 'feed') { // Mistgabel / Schaufel kippt Futter in den Trog
        const tilt = -0.9 + 1.4 * Math.min(1, p * 1.6); c.translate(trX - 6, fy - 22 * S); c.rotate(tilt); c.strokeStyle = '#8a5a2b'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-22, 0); c.lineTo(2, 0); c.stroke();
        if (tl.food === 'heu') { c.strokeStyle = '#8a929c'; c.lineWidth = 1.2; for (let q = -1; q <= 1; q++) { c.beginPath(); c.moveTo(2, q * 2.5); c.lineTo(10, q * 2.5); c.stroke(); } if (p < 0.55) { c.fillStyle = '#e2c25a'; c.beginPath(); c.ellipse(7, -3, 6, 3.5, 0, 0, TAU); c.fill(); } }
        else { c.fillStyle = tl.food === 'abfall' ? '#7d8690' : '#c9a040'; rr(c, 2, -5, 10, 8, 2); c.fill(); }
      } else if (tl.a === 'drink') { // Eimer kippt Wasser
        const tilt = 1.1 * Math.min(1, p * 2); c.translate(cx - b.w * 0.36 - 10, fy - 24 * S); c.rotate(tilt); c.fillStyle = '#9aa3ad'; c.beginPath(); c.moveTo(-6, -6); c.lineTo(6, -6); c.lineTo(4.5, 6); c.lineTo(-4.5, 6); c.fill(); c.strokeStyle = '#6d7680'; c.lineWidth = 1; c.beginPath(); c.arc(0, -6, 6.5, Math.PI, 0); c.stroke();
        if (tilt > 0.6) { c.rotate(-tilt); c.fillStyle = '#7fc8ff'; for (let q = 0; q < 8; q++) { const s2 = (t * 3 + q / 8) % 1; c.beginPath(); c.arc(6 + s2 * 3, s2 * s2 * 18, 1.3, 0, TAU); c.fill(); } }
      } else if (tl.a === 'collect') {
        if (pen === 'kuh' || pen === 'ziege') { c.translate(cx - 6 * S, fy - 2); prodIcon('milch', 0, 0, 1.1); c.fillStyle = '#fff'; for (let q = 0; q < 3; q++) { const s2 = (t * 4 + q / 3) % 1; c.fillRect(-6 * S + (q - 1) * 3, -14 * S + s2 * 8, 1, 3); } }
        else if (pen === 'kaninchen') { c.translate(cx, fy - 18 * S + Math.sin(p * 30) * 2); c.translate(Math.sin(p * 18) * 6, 0); c.fillStyle = '#a0703c'; rr(c, -7, -3, 14, 5, 2); c.fill(); c.fillStyle = '#e8d8b8'; for (let q = 0; q < 7; q++) c.fillRect(-6 + q * 2, 2, 1, 3); }
        else if (pen === 'biene') { c.translate(cx + 14 * S, fy - 30 * S); c.fillStyle = '#8a929c'; rr(c, -4, -2, 8, 10, 2); c.fill(); c.fillStyle = '#5a3a22'; c.fillRect(-1, 8, 2, 6); for (let q = 0; q < 4; q++) { const s2 = (t * 1.2 + q / 4) % 1; c.fillStyle = `rgba(230,230,230,${0.6 * (1 - s2)})`; c.beginPath(); c.arc(s2 * 10, -4 - s2 * 14, 2 + s2 * 5, 0, TAU); c.fill(); } }
        else if (pen === 'schaf' || pen === 'alpaka') { c.translate(cx, fy - 26 * S); const op = Math.abs(Math.sin(p * Math.PI * 4)) * 0.5; c.strokeStyle = '#8a929c'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(12, -op * 6); c.moveTo(0, 0); c.lineTo(12, op * 6); c.stroke(); c.fillStyle = '#c0392b'; c.beginPath(); c.arc(-2, -2, 2.4, 0, TAU); c.arc(-2, 2, 2.4, 0, TAU); c.fill(); }
        else if (pen === 'schwein') { c.translate(cx + 24 * S, fy - 6); c.rotate(-0.6 + p); c.strokeStyle = '#8a5a2b'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -18); c.lineTo(0, 0); c.stroke(); c.fillStyle = '#8a929c'; c.beginPath(); c.moveTo(-3.5, 0); c.lineTo(3.5, 0); c.lineTo(0, 6); c.fill(); }
        else { c.translate(cx - b.w * 0.3, fy - 8); c.fillStyle = '#a0703c'; c.beginPath(); c.arc(0, 0, 8, 0, Math.PI); c.fill(); c.strokeStyle = '#8a5a2b'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, 8, Math.PI, 0); c.stroke(); }
      }
      c.restore();
    }

    // ---------- Bots ----------
    function drawBot(id, b, t) {
      const x = b.x * W, y = b.y * H + Math.sin(t * 3 + b.ph) * 2, col = BOT_COL[id];
      c.save(); c.translate(x, y);
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(0, 15, 8, 2, 0, 0, TAU); c.fill();
      c.strokeStyle = '#555'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -10); c.lineTo(0, -13); c.stroke();
      c.strokeStyle = '#333'; c.lineWidth = 2; const pw = 8 * Math.abs(Math.cos(t * 25)); c.beginPath(); c.moveTo(-pw, -13); c.lineTo(pw, -13); c.stroke();
      const g = c.createLinearGradient(0, -10, 0, 5); g.addColorStop(0, '#fff'); g.addColorStop(0.15, col); g.addColorStop(1, col); c.fillStyle = g; rr(c, -9, -10, 18, 14, 5); c.fill();
      c.fillStyle = '#1b2430'; rr(c, -6, -7, 12, 5, 2); c.fill(); c.fillStyle = '#7ff6ff'; c.fillRect(-4, -6, 2, 2.4); c.fillRect(2, -6, 2, 2.4);
      c.strokeStyle = '#555'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-9, 0); c.lineTo(-12, 5); c.moveTo(9, 0); c.lineTo(12, 5); c.stroke();
      if (id === 'traenk') { c.fillStyle = '#9aa3ad'; rr(c, 10, 4, 6, 6, 1.5); c.fill(); if (b.work > 0) { c.fillStyle = '#4bb8ff'; for (let q = 0; q < 3; q++) { c.beginPath(); c.arc(13, 11 + ((t * 40 + q * 4) % 10), 1.2, 0, TAU); c.fill(); } } }
      if (id === 'fuetter') { c.fillStyle = '#e2c25a'; c.beginPath(); c.ellipse(-13, 6, 4, 2.6, 0, 0, TAU); c.fill(); }
      if (id === 'hirte') { c.strokeStyle = '#8a5a2b'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(12, 6); c.lineTo(12, -6); c.arc(14, -6, 2, Math.PI, 0); c.stroke(); }
      if (id === 'futter') { c.fillStyle = '#b8935a'; rr(c, -4, 5, 8, 7, 2); c.fill(); }
      c.restore();
    }

    // ---------- Auslöser von außen ----------
    function fx(i, a, pen, an) {
      const b = slot(i), cx = b.x + b.w * 0.5, cy = b.y + b.h * 0.55;
      if (a === 'feed') { const [ca, cb] = FOOD_COL[an.food]; for (let q = 0; q < 12; q++) parts.push({ x: cx + b.w * 0.28, y: cy - 6, vx: (Math.random() - 0.5) * 50, vy: -20 - Math.random() * 40, g: 300, r: 1.5, life: 0.6, col: q % 2 ? ca : cb }); }
      if (a === 'drink') for (let q = 0; q < 12; q++) parts.push({ x: cx - b.w * 0.36, y: cy, vx: (Math.random() - 0.5) * 50, vy: -30 - Math.random() * 40, g: 300, r: 1.6, life: 0.6, col: '#4bb8ff' });
      if (a === 'pet') { for (let q = 0; q < 4; q++) parts.push({ x: cx + (Math.random() - 0.5) * 20, y: cy - 10, vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 20, g: 0, r: 0, heart: true, life: 0.9, col: '#ff5a8a' }); texts.push({ x: cx, y: b.y + 10, text: '+Tempo', life: 0.9, col: '#b6ff9a' }); }
      if (a === 'collect') { const col = PROD_COL[an.prod]; for (let q = 0; q < 14; q++) parts.push({ x: cx, y: cy, vx: (Math.random() - 0.5) * 140, vy: -80 - Math.random() * 80, g: 300, r: 2, life: 0.8, col }); texts.push({ x: cx, y: cy - 12, text: '+1 ' + an.pName, life: 1.2, col: '#fff3b0' }); }
      tools.push({ i, a, t: 0, food: an.food });
    }
    function act(i, a, pen, an) { fx(i, a, pen, an); }
    function botAct(id, i, a, pen, an) { const b = bots[id]; if (!b) return; const s = slot(i); b.tx = (s.x + s.w / 2) / W; b.ty = (s.y + s.h * 0.25) / H; b.work = 0.6; fx(i, a, pen, an); }
    function botBuy(id, n) { const b = bots[id]; if (!b) return; b.work = 0.8; b.tx = 0.86; b.ty = 0.12; texts.push({ x: W * 0.86, y: H * 0.1, text: '+' + n + ' Futter', life: 1.4, col: '#c9a0ff' }); }
    function money(text) { texts.push({ x: W * 0.5, y: H * 0.2, text, life: 1.6, col: '#ffd23f' }); for (let q = 0; q < 10; q++) parts.push({ x: W * 0.5, y: H * 0.26, vx: (Math.random() - 0.5) * 80, vy: -60 - Math.random() * 60, g: 260, r: 2.4, life: 0.9, col: '#ffd23f' }); }

    function draw(st, t, dt, J, pen) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const an = J.animalOf(pen), f = st.farm, list = (f.pens && f.pens[pen] && f.pens[pen].list) || [];
      SCENE[pen](t);
      const fs = J.feedState(st);
      for (let i = 0; i < NP; i++) drawSlot(pen, an, i, list[i], t, J, st, fs);
      tools.forEach(tl => { tl.t += dt; drawTool(tl, pen, t); }); tools = tools.filter(tl => tl.t < 0.9);
      J.ABOTS.forEach((bd, k) => {
        if (!J.aBotLv(st, pen, bd.id)) { delete bots[bd.id]; return; }
        const home = [0.4 + k * 0.1, 0.17];
        const b = bots[bd.id] || (bots[bd.id] = { x: home[0], y: home[1], tx: home[0], ty: home[1], ph: k * 2, work: 0 });
        if (b.work > 0) b.work -= dt; else { b.tx = home[0]; b.ty = home[1]; }
        b.x += (b.tx - b.x) * Math.min(1, dt * 4); b.y += (b.ty - b.y) * Math.min(1, dt * 4);
        drawBot(bd.id, b, t);
      });
      parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; p.life -= dt; c.globalAlpha = Math.max(0, Math.min(1, p.life * 2)); c.fillStyle = p.col;
        if (p.heart) { c.save(); c.translate(p.x, p.y); c.beginPath(); c.moveTo(0, 2); c.bezierCurveTo(-5, -2, -2, -6, 0, -3); c.bezierCurveTo(2, -6, 5, -2, 0, 2); c.fill(); c.restore(); } else { c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); } });
      parts = parts.filter(p => p.life > 0);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      texts.forEach(tx => { tx.y -= 24 * dt; tx.life -= dt; c.globalAlpha = Math.max(0, Math.min(1, tx.life * 2)); c.font = '700 14px Fredoka, system-ui, sans-serif'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,0.5)'; c.strokeText(tx.text, tx.x, tx.y); c.fillStyle = tx.col; c.fillText(tx.text, tx.x, tx.y); });
      texts = texts.filter(tx => tx.life > 0); c.globalAlpha = 1;
    }
    return { resize, draw, slotAt, act, botAct, botBuy, money };
  }
  root.makeAnimalRenderer = makeAnimalRenderer;
})(window);
