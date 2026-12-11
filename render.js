// Epochenschuss – Grafik (Canvas 2D). Alle Platzhalter-Grafiken werden hier per Code gezeichnet.
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;

  // Farbwelt je Zeitalter
  const THEME = [
    { sky: ['#e0663f', '#fcd29a'], hill: ['#7a4a32', '#9c6440'], ground: '#7b7368', ball: '#8c8c8c', sun: '#fff1c1' },
    { sky: ['#5fb0e0', '#f2ead0'], hill: ['#7f9a4a', '#a3b85f'], ground: '#9a6a3e', ball: '#c98a3e', sun: '#fff7d6' },
    { sky: ['#4f6a86', '#c9d3d9'], hill: ['#344c3c', '#4f6b50'], ground: '#4a3a2a', ball: '#5d5f66', sun: '#f4f4ee' },
    { sky: ['#2a8ad6', '#f7efd6'], hill: ['#9a9a5e', '#c3bc82'], ground: '#d9d0bd', ball: '#b8b2a6', sun: '#fff8dc' },
    { sky: ['#46669a', '#d9dee6'], hill: ['#3e5e3e', '#5d7f52'], ground: '#5c574e', ball: '#3f4148', sun: '#fbf6e2' },
    { sky: ['#4a8cc9', '#ffd59a'], hill: ['#8a9a5a', '#c2a96a'], ground: '#8a4630', ball: '#2f2f33', sun: '#fff2cc' },
    { sky: ['#6e6a66', '#c9b591'], hill: ['#4a4540', '#615a52'], ground: '#3a3634', ball: '#26272b', sun: '#f0e2c0' },
    { sky: ['#1f6fd1', '#a9dbff'], hill: ['#3f6b52', '#5b8f6f'], ground: '#3a3d42', ball: '#3c4a3a', sun: '#ffffff' },
    { sky: ['#07051c', '#2b1a66'], hill: ['#22155a', '#35238a'], ground: '#171433', ball: '#7ff6ff', sun: '#ff7ad9' },
  ];

  function niceStep(raw) {
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / p;
    return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
  }

  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }

  function makeRenderer(canvas, J) {
    let c = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    const clouds = Array.from({ length: 6 }, (_, i) => ({ x: Math.random(), y: 0.08 + Math.random() * 0.35, s: 0.6 + Math.random() * 0.8, v: 0.004 + Math.random() * 0.006 }));

    function resize() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      return { W, H };
    }

    // ---------- Hintergrund: jedes Zeitalter mit eigener Landschaft, Kulisse und Bahn ----------
    const hsh = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    let bgCache = null; // statischer Teil (Himmel, Kulisse, Hügel, Bahn) als Bild – spart Zeichenarbeit
    function drawSky(v, th) {
      const key = v.age + '|' + v.realAge + '|' + W + '|' + H + '|' + v.groundY + '|' + dpr;
      if (!bgCache || bgCache.key !== key) {
        const cv = bgCache && bgCache.cv || document.createElement('canvas');
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        const keep = c; c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
        paintStatic(v, th);
        c = keep; bgCache = { key, cv };
      }
      c.drawImage(bgCache.cv, 0, 0, W, H);
      drawSkyLive(v, th);
    }
    function hills(gy, col, hgt, f, off, jag) {
      const g = c.createLinearGradient(0, gy - gy * hgt * 0.35, 0, gy); g.addColorStop(0, shade(col, 0.14)); g.addColorStop(1, shade(col, -0.18));
      c.fillStyle = g; c.beginPath(); c.moveTo(0, gy);
      for (let x = 0; x <= W + 8; x += 8) { const n = Math.sin(x * f + off) * Math.sin(x * f * 0.37 + off); c.lineTo(x, gy - (gy * hgt * 0.35) * (0.6 + 0.4 * n) - (jag ? (hsh(Math.floor(x / 8) + off) - 0.5) * jag : 0)); }
      c.lineTo(W, gy); c.closePath(); c.fill();
    }
    const hillY = (x, gy, hgt, f, off) => gy - (gy * hgt * 0.35) * (0.6 + 0.4 * Math.sin(x * f + off) * Math.sin(x * f * 0.37 + off));
    function paintStatic(v, th) {
      const gy = v.groundY, a = v.age;
      const g = c.createLinearGradient(0, 0, 0, gy);
      g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (a === 8) { // Weltraum: Nebel, Sterne, Ringplanet
        [[0.25, 0.3, '#ff3fb4'], [0.7, 0.2, '#3fd7ff']].forEach(([x, y, col]) => { const rg = c.createRadialGradient(W * x, gy * y, 4, W * x, gy * y, W * 0.35); rg.addColorStop(0, col + '55'); rg.addColorStop(1, col + '00'); c.fillStyle = rg; c.fillRect(0, 0, W, gy); });
        for (let i = 0; i < 140; i++) { c.fillStyle = i % 7 ? '#fff' : '#9ff'; c.globalAlpha = 0.25 + hsh(i) * 0.75; const r = hsh(i + 3) < 0.9 ? 1 : 2; c.fillRect(hsh(i + 1) * W, hsh(i + 2) * gy * 0.85, r, r); }
        c.globalAlpha = 1;
        const px = W * 0.78, py = gy * 0.24, pr = Math.min(W, H) * 0.09;
        const pg = c.createLinearGradient(px - pr, py - pr, px + pr, py + pr); pg.addColorStop(0, '#ffb36b'); pg.addColorStop(1, '#a8326e');
        c.fillStyle = pg; c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(255,220,180,0.75)'; c.lineWidth = 3; c.beginPath(); c.ellipse(px, py, pr * 1.8, pr * 0.42, -0.35, 0, TAU); c.stroke();
        c.fillStyle = '#c9d4ff'; c.beginPath(); c.arc(W * 0.12, gy * 0.18, pr * 0.3, 0, TAU); c.fill();
      } else if (a !== 6) { // Sonne mit Schein
        const sx = W * 0.82, sy = H * 0.16, sr = Math.min(W, H) * 0.06;
        const sg = c.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 3); sg.addColorStop(0, th.sun + 'aa'); sg.addColorStop(1, th.sun + '00');
        c.fillStyle = sg; c.fillRect(sx - sr * 3, sy - sr * 3, sr * 6, sr * 6);
        c.fillStyle = th.sun; c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
      }
      // Sonnenstrahlen und Dunst am Horizont
      if (a !== 6 && a !== 8) { const sx = W * 0.82, sy = H * 0.16; c.save(); c.translate(sx, sy); for (let k = 0; k < 10; k++) { c.rotate(TAU / 10); c.fillStyle = 'rgba(255,250,220,0.07)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, -W * 0.06); c.lineTo(W, W * 0.06); c.closePath(); c.fill(); } c.restore(); }
      // Ganz ferne Bergkette im Dunst (Tiefe)
      if (a !== 8) { const fc = shade(th.sky[1], -0.22); c.fillStyle = fc; c.globalAlpha = 0.55; c.beginPath(); c.moveTo(0, gy); for (let x = 0; x <= W + 12; x += 12) c.lineTo(x, gy - gy * (0.28 + 0.08 * Math.sin(x * 0.011 + a) + 0.05 * Math.sin(x * 0.037 + a * 2) + 0.03 * hsh(Math.floor(x / 12) + a * 50))); c.lineTo(W, gy); c.fill(); c.globalAlpha = 1; }
      // Ferne Kulisse – auf eigener Ebene gezeichnet und danach in Himmelsfarbe getönt, damit sie mit dem Hintergrund verschmilzt
      const far = th.far || th.hill[0];
      hazed(th, gy, a === 8 ? 0.18 : 0.42, () => {
      switch (a) {
        case 0: { // Vulkan
          const vx = W * 0.62, vh = gy * 0.55;
          c.fillStyle = '#5a3a2e'; c.beginPath(); c.moveTo(vx - gy * 0.7, gy); c.lineTo(vx - 22, gy - vh); c.lineTo(vx + 22, gy - vh); c.lineTo(vx + gy * 0.7, gy); c.fill();
          c.fillStyle = '#ff6a2a'; c.beginPath(); c.moveTo(vx - 22, gy - vh); c.lineTo(vx + 22, gy - vh); c.lineTo(vx + 8, gy - vh + 26); c.lineTo(vx - 4, gy - vh + 40); c.lineTo(vx - 12, gy - vh + 18); c.fill();
          break;
        }
        case 1: case 2: { // Berge mit Schnee
          for (let k = 0; k < 4; k++) {
            const mx = W * (0.15 + k * 0.27), mh = gy * (0.38 + 0.1 * hsh(k + a)), mw = gy * 0.5;
            c.fillStyle = a === 1 ? '#8fa9c2' : '#5c6c7e'; c.beginPath(); c.moveTo(mx - mw, gy); c.lineTo(mx, gy - mh); c.lineTo(mx + mw, gy); c.fill();
            c.fillStyle = '#f4f7fa'; c.beginPath(); c.moveTo(mx - mw * 0.22, gy - mh * 0.78); c.lineTo(mx, gy - mh); c.lineTo(mx + mw * 0.22, gy - mh * 0.78); c.lineTo(mx + 4, gy - mh * 0.72); c.fill();
          }
          break;
        }
        case 3: { // Tempel auf dem Hügel
          const tx = W * 0.6, ty = hillY(tx, gy, 0.55, 0.0045, 30) - 2, tw = Math.max(70, W * 0.12);
          c.fillStyle = '#efe6d2'; c.fillRect(tx - tw / 2, ty - 6, tw, 6); c.fillRect(tx - tw / 2 + 4, ty - 40, tw - 8, 4);
          for (let k = 0; k < 6; k++) c.fillRect(tx - tw / 2 + 6 + k * (tw - 16) / 5, ty - 36, 4, 30);
          c.beginPath(); c.moveTo(tx - tw / 2, ty - 40); c.lineTo(tx, ty - 58); c.lineTo(tx + tw / 2, ty - 40); c.fill();
          break;
        }
        case 4: { // Burg
          const bx = W * 0.58, by = hillY(bx, gy, 0.55, 0.0045, 30), bw = Math.max(90, W * 0.16);
          c.fillStyle = '#6e7480'; c.fillRect(bx - bw / 2, by - 34, bw, 34);
          [[-0.5, 60, 18], [0.5, 60, 18], [0, 82, 22]].forEach(([f, h, w]) => { const x = bx + f * bw - w / 2; c.fillRect(x, by - h, w, h); for (let q = 0; q < 3; q++) c.fillRect(x + q * w / 2.5, by - h - 6, w / 5, 6); c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(x + w / 2, by - h - 6); c.lineTo(x + w / 2, by - h - 22); c.lineTo(x + w / 2 + 12, by - h - 17); c.lineTo(x + w / 2, by - h - 13); c.fill(); c.fillStyle = '#6e7480'; });
          for (let q = 0; q < 8; q++) c.fillRect(bx - bw / 2 + q * bw / 7.5, by - 40, bw / 16, 6);
          c.fillStyle = '#2b2d33'; c.beginPath(); c.arc(bx, by - 8, 8, Math.PI, 0); c.fillRect(bx - 8, by - 8, 16, 8); c.fill();
          break;
        }
        case 5: { // Stadt mit Kuppeln und Windmühle
          const base = gy - gy * 0.16;
          for (let k = 0; k < 9; k++) { const x = W * (0.3 + k * 0.07), h = 18 + hsh(k) * 30; c.fillStyle = k % 2 ? '#c98f5a' : '#b37a4a'; c.fillRect(x, base - h, W * 0.06, h + gy * 0.16); c.fillStyle = '#8a4a2a'; c.beginPath(); c.moveTo(x - 2, base - h); c.lineTo(x + W * 0.03, base - h - 10); c.lineTo(x + W * 0.06 + 2, base - h); c.fill(); }
          const dx = W * 0.55; c.fillStyle = '#c8673d'; c.beginPath(); c.arc(dx, base - 48, 22, Math.PI, 0); c.fill(); c.fillStyle = '#e8d2b0'; c.fillRect(dx - 24, base - 48, 48, 48); c.fillRect(dx - 2, base - 80, 4, 12);
          break;
        }
        case 6: { // Fabriken mit Schloten
          for (let k = 0; k < 7; k++) { const x = W * (0.25 + k * 0.1), h = 30 + hsh(k + 9) * 40; c.fillStyle = k % 2 ? '#3d3833' : '#4a4540'; c.fillRect(x, gy - h - 20, W * 0.08, h + 20); c.beginPath(); for (let q = 0; q < 3; q++) { c.moveTo(x + q * W * 0.027, gy - h - 20); c.lineTo(x + (q + 1) * W * 0.027, gy - h - 32); c.lineTo(x + (q + 1) * W * 0.027, gy - h - 20); } c.fill();
            if (k % 2 === 0) { c.fillStyle = '#5a3a30'; c.fillRect(x + W * 0.05, gy - h - 90, 9, 70); c.fillStyle = '#8a3a2a'; c.fillRect(x + W * 0.05, gy - h - 84, 9, 4); }
            c.fillStyle = 'rgba(255,190,90,0.5)'; for (let q = 0; q < 3; q++) c.fillRect(x + 4 + q * 10, gy - h + 4, 5, 7); }
          break;
        }
        case 7: { // Hochhäuser
          for (let k = 0; k < 12; k++) { const x = W * (0.2 + k * 0.066), w = W * 0.055, h = 40 + hsh(k + 20) * (gy * 0.35); c.fillStyle = ['#4f6378', '#5d7187', '#3f5266'][k % 3]; c.fillRect(x, gy - h, w, h);
            c.fillStyle = 'rgba(255,240,180,0.55)'; for (let yy = gy - h + 6; yy < gy - 12; yy += 9) for (let xx = x + 3; xx < x + w - 4; xx += 7) if (hsh(xx * 3 + yy) > 0.45) c.fillRect(xx, yy, 3, 4); }
          const tx = W * 0.47; c.strokeStyle = '#7a8a99'; c.lineWidth = 3; c.beginPath(); c.moveTo(tx, gy); c.lineTo(tx, gy - gy * 0.62); c.stroke(); c.fillStyle = '#7a8a99'; c.beginPath(); c.arc(tx, gy - gy * 0.5, 7, 0, TAU); c.fill();
          break;
        }
        case 8: { // Neonstadt mit schwebenden Plattformen
          for (let k = 0; k < 11; k++) { const x = W * (0.22 + k * 0.07), w = W * 0.04, h = 50 + hsh(k + 40) * (gy * 0.4); c.fillStyle = '#1b1450'; c.beginPath(); c.moveTo(x, gy); c.lineTo(x + w * 0.2, gy - h); c.lineTo(x + w * 0.8, gy - h); c.lineTo(x + w, gy); c.fill();
            c.fillStyle = k % 2 ? '#4be3ff' : '#ff5ad9'; c.globalAlpha = 0.7; c.fillRect(x + w * 0.45, gy - h + 4, 2, h - 8); c.fillRect(x + w * 0.2, gy - h - 2, w * 0.6, 2); c.globalAlpha = 1; }
          [[0.35, 0.3], [0.62, 0.42]].forEach(([fx, fy]) => { const x = W * fx, y = gy * fy; c.fillStyle = '#2d2380'; c.beginPath(); c.ellipse(x, y, 34, 7, 0, 0, TAU); c.fill(); c.fillStyle = '#4be3ff'; c.fillRect(x - 24, y + 5, 48, 2); });
          break;
        }
      }
      farDetail(a, gy, th);
      });
      // Dunstschleier vor der Kulisse
      if (a !== 8) { const hz = c.createLinearGradient(0, gy * 0.55, 0, gy); hz.addColorStop(0, 'rgba(255,255,255,0)'); hz.addColorStop(1, a === 6 ? 'rgba(200,180,150,0.35)' : 'rgba(255,255,255,0.28)'); c.fillStyle = hz; c.fillRect(0, gy * 0.55, W, gy * 0.45); }
      // Hügel (zwei Ebenen) + Pflanzen/Häuser davor, kleine Deko auch auf dem hinteren Hügel
      hills(gy, th.hill[0], 0.55, 0.0045, 30, a === 0 ? 8 : 0);
      hazed(th, gy, a === 8 ? 0.08 : 0.2, () => midScene(a, gy, v));
      if (v.realAge != null && J.AGES[v.realAge] && J.AGES[v.realAge].neu) hazed(th, gy, 0.15, () => ageSignature(v.realAge, gy, v));
      for (let k = 0; k < 9; k++) { const x = (hsh(k * 3 + a * 17) * 0.95 + 0.02) * W; if (x < v.x0 + 40) continue; decor(a, x, hillY(x, gy, 0.55, 0.0045, 30) + 3, 0.38 + hsh(k + 2) * 0.15, k + 20, true); }
      hills(gy, th.hill[1], 0.3, 0.008, 20, 0);
      // Gras- bzw. Lichtpunkte auf dem vorderen Hügel
      for (let i = 0; i < W / 5; i++) { const x = hsh(i + a * 3) * W, y0 = hillY(x, gy, 0.3, 0.008, 20), y = y0 + 3 + hsh(i + 9) * (gy - y0 - 4); c.fillStyle = a === 8 ? 'rgba(127,246,255,0.25)' : hsh(i + 1) > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)'; c.fillRect(x, y, 2, a === 8 ? 1 : 3); }
      for (let k = 0; k < 12; k++) {
        const x = (hsh(k + a * 11) * 0.9 + 0.05) * W; if (x < v.x0 + 50) continue; const y = hillY(x, gy, 0.3, 0.008, 20) + 4 + hsh(k + 30) * 10, s = 0.7 + hsh(k + 5) * 0.6;
        decor(a, x, y, s, k);
      }
      // Bahn
      paintGround(v, th);
    }
    // Zeichnet fn auf eine eigene Ebene und tönt sie zum Horizont hin in Himmelsfarbe (Luftperspektive)
    function hazed(th, gy, amt, fn) {
      const keep = c, lay = document.createElement('canvas'); lay.width = Math.round(W * dpr); lay.height = Math.round(H * dpr);
      c = lay.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      try { fn(); } finally {
        c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, gy * 0.2, 0, gy);
        const n = parseInt(th.sky[1].slice(1), 16), rgb = `${n >> 16},${(n >> 8) & 255},${n & 255}`;
        g.addColorStop(0, `rgba(${rgb},${amt * 0.6})`); g.addColorStop(1, `rgba(${rgb},${amt})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
        c.globalCompositeOperation = 'source-over'; c = keep; c.drawImage(lay, 0, 0, W, H);
      }
    }
    // Zusätzliche Details der fernen Kulisse (Fenster, Dächer, Fahnen …)
    function farDetail(a, gy, th) {
      if (a === 3) { // Stadt um den Tempel: Häuser mit roten Ziegeldächern, Statue, Zypressen
        for (let k = 0; k < 10; k++) { const x = W * (0.3 + k * 0.065) + hsh(k + 70) * 10; if (Math.abs(x - W * 0.6) < W * 0.08) continue; const y = hillY(x, gy, 0.55, 0.0045, 30) + 4, w = 16 + hsh(k + 71) * 12, h = 10 + hsh(k + 72) * 10;
          c.fillStyle = '#efe3c8'; c.fillRect(x, y - h, w, h); c.fillStyle = '#b5523a'; c.beginPath(); c.moveTo(x - 2, y - h); c.lineTo(x + w / 2, y - h - 7); c.lineTo(x + w + 2, y - h); c.fill(); c.fillStyle = 'rgba(60,40,30,0.5)'; c.fillRect(x + 3, y - h + 3, 3, 4); c.fillRect(x + w - 6, y - h + 3, 3, 4); }
        const tx = W * 0.6, ty = hillY(tx, gy, 0.55, 0.0045, 30) - 2, tw = Math.max(70, W * 0.12); c.fillStyle = '#d8cdb5'; for (let q = 0; q < 3; q++) c.fillRect(tx - tw / 2 - 6 + q * 3, ty - 6 + q * 2 + 6, tw + 12 - q * 6, 2); c.fillStyle = '#c9a046'; c.fillRect(tx - 3, ty - 56, 6, 5);
      }
      if (a === 4) { // Burg: Fenster, Wappenbanner, Tor, Dächer
        const bx = W * 0.58, by = hillY(bx, gy, 0.55, 0.0045, 30), bw = Math.max(90, W * 0.16);
        c.fillStyle = '#2b2d33'; [[-0.5, 60], [0.5, 60], [0, 82]].forEach(([f, h]) => { const x = bx + f * bw; c.fillRect(x - 2, by - h + 14, 4, 7); c.fillRect(x - 2, by - h + 32, 4, 7); });
        [[-0.5, 60, 18], [0.5, 60, 18]].forEach(([f, h, w]) => { const x = bx + f * bw; c.fillStyle = '#8a3a30'; c.beginPath(); c.moveTo(x - w / 2 - 2, by - h - 6); c.lineTo(x, by - h - 26); c.lineTo(x + w / 2 + 2, by - h - 6); c.fill(); });
        c.fillStyle = '#a8322a'; [-0.25, 0.25].forEach(f => { c.fillRect(bx + f * bw - 4, by - 30, 8, 14); c.fillStyle = '#ffd23f'; c.fillRect(bx + f * bw - 1, by - 27, 2, 6); c.fillStyle = '#a8322a'; });
        c.strokeStyle = 'rgba(40,40,50,0.35)'; c.lineWidth = 0.7; for (let yy = by - 30; yy < by; yy += 5) { c.beginPath(); c.moveTo(bx - bw / 2, yy); c.lineTo(bx + bw / 2, yy); c.stroke(); }
        for (let k = 0; k < 6; k++) { const x = W * (0.2 + k * 0.12); if (Math.abs(x - bx) < bw * 0.7) continue; const y = hillY(x, gy, 0.55, 0.0045, 30) + 4; c.fillStyle = '#d8c8a8'; c.fillRect(x, y - 10, 14, 10); c.fillStyle = '#6b4a2a'; c.fillRect(x + 2, y - 7, 1.5, 7); c.fillRect(x + 7, y - 10, 1.5, 10); c.fillStyle = '#8a5a3a'; c.beginPath(); c.moveTo(x - 2, y - 10); c.lineTo(x + 7, y - 18); c.lineTo(x + 16, y - 10); c.fill(); }
      }
      if (a === 7) { // Hochhäuser: Dachaufbauten, Antennen, Glasreflexe
        for (let k = 0; k < 12; k++) { const x = W * (0.2 + k * 0.066), w = W * 0.055, h = 40 + hsh(k + 20) * (gy * 0.35); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x, gy - h, w * 0.3, h); c.fillStyle = '#3a4a5a'; c.fillRect(x + w * 0.2, gy - h - 6, w * 0.3, 6); if (k % 3 === 0) { c.strokeStyle = '#3a4a5a'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + w * 0.7, gy - h); c.lineTo(x + w * 0.7, gy - h - 18); c.stroke(); } }
      }
      if (a === 6) { // Fabrikhallen: Sheddächer, Wassertürme
        for (let k = 0; k < 3; k++) { const x = W * (0.3 + k * 0.22), y = gy - 70 - k * 8; c.strokeStyle = '#3b3633'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 6, y + 50); c.lineTo(x - 4, y + 12); c.moveTo(x + 6, y + 50); c.lineTo(x + 4, y + 12); c.stroke(); c.fillStyle = '#4a4540'; rr(c, x - 9, y, 18, 14, 3); c.fill(); }
      }
    }
    // Runde 8: eigene Kennzeichen der neuen Zeitalter auf der mittleren Ebene (Aussehen sonst wie das Nachbar-Zeitalter)
    function ageSignature(ra, gy, v) {
      const hy = x => hillY(x, gy, 0.55, 0.0045, 30), minX = v.x0 + 70;
      const at = f => { const x = Math.max(minX, W * f); return [x, hy(x)]; };
      if (ra === 1) { // Jungsteinzeit: Langhäuser mit Strohdach, Getreidefeld, Steinkreis
        [[0.42, 1], [0.58, 0.8]].forEach(([f, s]) => { const [x, y] = at(f), w = 46 * s, h = 14 * s; c.fillStyle = '#8a6a44'; c.fillRect(x - w / 2, y - h, w, h); c.fillStyle = '#d9b24a'; c.beginPath(); c.moveTo(x - w / 2 - 5, y - h + 2); c.lineTo(x, y - h - 18 * s); c.lineTo(x + w / 2 + 5, y - h + 2); c.fill(); c.strokeStyle = 'rgba(140,100,30,0.6)'; c.lineWidth = 1; for (let q = 0; q < 8; q++) { c.beginPath(); c.moveTo(x - w / 2 + q * w / 7, y - h + 2); c.lineTo(x - w / 2 + q * w / 7 + (x - (x - w / 2 + q * w / 7)) * 0.3, y - h - 4 * s); c.stroke(); } c.fillStyle = '#3a2416'; c.fillRect(x - 4 * s, y - 9 * s, 8 * s, 9 * s); });
        { const [x, y] = at(0.72); c.fillStyle = '#d8c060'; c.fillRect(x - 30, y - 4, 60, 4); c.strokeStyle = '#b8962e'; c.lineWidth = 1; for (let q = 0; q < 20; q++) { c.beginPath(); c.moveTo(x - 30 + q * 3, y - 2); c.lineTo(x - 30 + q * 3, y - 8); c.stroke(); } }
        { const [x, y] = at(0.86); c.fillStyle = '#8f8a80'; for (let q = 0; q < 6; q++) { const sx = x - 22 + q * 9; c.fillRect(sx, y - 14, 5, 14); } c.fillRect(x - 22, y - 17, 23, 4); c.fillRect(x + 5, y - 17, 23, 4); }
      } else if (ra === 5) { // Wikingerzeit: Fjord mit Drachenboot und Langhaus mit Drachenkopf am Giebel
        const [x0, y0] = at(0.5); c.fillStyle = 'rgba(70,120,170,0.85)'; c.beginPath(); c.ellipse(x0 + 20, y0 + 2, W * 0.2, 6, 0, 0, TAU); c.fill();
        const bx = x0 + 10, by = y0; c.fillStyle = '#6b4423'; c.beginPath(); c.moveTo(bx - 26, by - 6); c.quadraticCurveTo(bx, by + 4, bx + 26, by - 6); c.lineTo(bx + 22, by - 2); c.lineTo(bx - 22, by - 2); c.fill();
        c.strokeStyle = '#6b4423'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx + 24, by - 5); c.quadraticCurveTo(bx + 31, by - 14, bx + 27, by - 18); c.stroke(); c.beginPath(); c.moveTo(bx - 24, by - 5); c.quadraticCurveTo(bx - 30, by - 12, bx - 26, by - 15); c.stroke();
        c.fillStyle = '#5a3a1a'; c.fillRect(bx - 1, by - 32, 2, 28); for (let q = 0; q < 4; q++) { c.fillStyle = q % 2 ? '#f4efe0' : '#c0392b'; c.fillRect(bx - 12 + q * 6, by - 30, 6, 18); }
        c.fillStyle = '#e2b64a'; for (let q = 0; q < 6; q++) { c.beginPath(); c.arc(bx - 16 + q * 6.4, by - 4, 2, 0, TAU); c.fill(); }
        const [hx, hy2] = at(0.78); c.fillStyle = '#7a5230'; c.beginPath(); c.moveTo(hx - 30, hy2); c.quadraticCurveTo(hx, hy2 - 22, hx + 30, hy2); c.fill(); c.fillStyle = '#4f6a3a'; c.beginPath(); c.moveTo(hx - 32, hy2 - 4); c.quadraticCurveTo(hx, hy2 - 30, hx + 32, hy2 - 4); c.lineTo(hx + 28, hy2 - 8); c.quadraticCurveTo(hx, hy2 - 24, hx - 28, hy2 - 8); c.fill();
        c.strokeStyle = '#5a3a1a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(hx - 30, hy2 - 6); c.quadraticCurveTo(hx - 36, hy2 - 14, hx - 32, hy2 - 18); c.moveTo(hx + 30, hy2 - 6); c.quadraticCurveTo(hx + 36, hy2 - 14, hx + 32, hy2 - 18); c.stroke();
      } else if (ra === 8) { // Seefahrerzeit: Meer mit Galeone, Leuchtturm
        const [x0, y0] = at(0.4); c.fillStyle = 'rgba(60,120,180,0.85)'; c.fillRect(x0 - 20, y0 - 2, W, 6);
        const gx = x0 + W * 0.12, gyy = y0 - 1; c.fillStyle = '#5a3a1a'; c.beginPath(); c.moveTo(gx - 30, gyy - 8); c.lineTo(gx + 26, gyy - 8); c.lineTo(gx + 20, gyy); c.lineTo(gx - 24, gyy); c.fill(); c.fillRect(gx - 30, gyy - 14, 12, 6);
        c.fillStyle = '#e2b64a'; c.fillRect(gx - 24, gyy - 6, 44, 1.4);
        [[-12, 30], [4, 36], [18, 24]].forEach(([mx, mh]) => { c.fillStyle = '#4a2e14'; c.fillRect(gx + mx - 0.8, gyy - 8 - mh, 1.6, mh); c.fillStyle = '#f4efe0'; for (let q = 0; q < 3; q++) { const sw = 12 - q * 2; c.beginPath(); c.moveTo(gx + mx - sw / 2, gyy - 10 - mh + q * 10 + 2); c.quadraticCurveTo(gx + mx + 3, gyy - 6 - mh + q * 10 + 2, gx + mx - sw / 2, gyy - 2 - mh + q * 10); c.lineTo(gx + mx + sw / 2, gyy - 2 - mh + q * 10); c.quadraticCurveTo(gx + mx + sw / 2 + 3, gyy - 6 - mh + q * 10 + 2, gx + mx + sw / 2, gyy - 10 - mh + q * 10 + 2); c.fill(); } });
        c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(gx + 4, gyy - 46); c.lineTo(gx + 14, gyy - 44); c.lineTo(gx + 4, gyy - 42); c.fill();
        const [lx, ly] = at(0.86); c.fillStyle = '#f4efe0'; c.beginPath(); c.moveTo(lx - 8, ly); c.lineTo(lx - 5, ly - 44); c.lineTo(lx + 5, ly - 44); c.lineTo(lx + 8, ly); c.fill(); c.fillStyle = '#c0392b'; [10, 26].forEach(h => c.fillRect(lx - 7 + h * 0.07, ly - h - 6, 14 - h * 0.14, 6)); c.fillStyle = '#3a3a3a'; c.fillRect(lx - 6, ly - 52, 12, 8); c.fillStyle = '#ffe27a'; c.fillRect(lx - 4, ly - 50, 8, 5); c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(lx - 7, ly - 52); c.lineTo(lx, ly - 58); c.lineTo(lx + 7, ly - 52); c.fill();
      } else if (ra === 11) { // Raumfahrtzeit: Rakete am Startturm, Radarschüsseln
        const [rx, ry] = at(0.66); c.strokeStyle = '#7d848c'; c.lineWidth = 1.2; for (let q = 0; q < 8; q++) { c.beginPath(); c.moveTo(rx - 22, ry - q * 9); c.lineTo(rx - 12, ry - q * 9 - 9); c.moveTo(rx - 12, ry - q * 9); c.lineTo(rx - 22, ry - q * 9 - 9); c.stroke(); } c.strokeRect(rx - 22, ry - 72, 10, 72); c.beginPath(); c.moveTo(rx - 12, ry - 50); c.lineTo(rx - 4, ry - 50); c.stroke();
        c.fillStyle = '#f4f6f8'; rr(c, rx - 5, ry - 66, 10, 60, 3); c.fill(); c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(rx - 5, ry - 66); c.lineTo(rx, ry - 80); c.lineTo(rx + 5, ry - 66); c.fill(); c.fillStyle = '#3a3f4a'; c.fillRect(rx - 5, ry - 40, 10, 3);
        c.fillStyle = '#c0392b'; [[-1, 1]].forEach(() => { c.beginPath(); c.moveTo(rx - 5, ry - 14); c.lineTo(rx - 10, ry - 4); c.lineTo(rx - 5, ry - 6); c.fill(); c.beginPath(); c.moveTo(rx + 5, ry - 14); c.lineTo(rx + 10, ry - 4); c.lineTo(rx + 5, ry - 6); c.fill(); });
        c.fillStyle = '#8a929c'; c.fillRect(rx - 30, ry - 3, 60, 3);
        [[0.84, 1], [0.92, 0.7]].forEach(([f, s]) => { const [dx, dy] = at(f); c.strokeStyle = '#9aa3ad'; c.lineWidth = 2; c.beginPath(); c.moveTo(dx, dy); c.lineTo(dx, dy - 14 * s); c.stroke(); c.fillStyle = '#e8ecf0'; c.beginPath(); c.ellipse(dx, dy - 18 * s, 11 * s, 6 * s, -0.5, 0, Math.PI); c.fill(); c.strokeStyle = '#7d848c'; c.lineWidth = 1; c.beginPath(); c.moveTo(dx, dy - 18 * s); c.lineTo(dx + 6 * s, dy - 26 * s); c.stroke(); });
      }
    }
    // Mittlere Ebene je Zeitalter: lebendige Szenen zwischen fernen und nahen Hügeln
    function midScene(a, gy, v) {
      const hy = x => hillY(x, gy, 0.55, 0.0045, 30), minX = v.x0 + 60;
      const xs = n => Array.from({ length: n }, (_, k) => (0.15 + (k + hsh(k * 13 + a * 7) * 0.6) / n * 0.82) * W).filter(x => x > minX);
      switch (a) {
        case 0: { // Mammutherde, Höhle, Lagerfeuer, Flugsaurier
          xs(3).forEach((x, k) => { const y = hy(x) + 6, s = 0.8 + hsh(k) * 0.4; c.save(); c.translate(x, y); c.scale(k % 2 ? -s : s, s);
            c.fillStyle = '#5a3a28'; c.beginPath(); c.ellipse(0, -14, 15, 10, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(13, -18, 7, 0, TAU); c.fill(); [-10, -4, 5, 10].forEach(lx => c.fillRect(lx - 2, -8, 4, 8));
            c.strokeStyle = '#5a3a28'; c.lineWidth = 3; c.beginPath(); c.moveTo(18, -16); c.quadraticCurveTo(22, -4, 17, -2); c.stroke(); c.strokeStyle = '#efe6d0'; c.lineWidth = 2; c.beginPath(); c.moveTo(16, -13); c.quadraticCurveTo(25, -8, 22, -16); c.stroke(); c.fillStyle = '#7a5038'; c.beginPath(); c.ellipse(-2, -20, 10, 4, 0, Math.PI, 0); c.fill(); c.restore(); });
          const cx = W * 0.85, cy = hy(cx) + 8; c.fillStyle = '#3a2418'; c.beginPath(); c.ellipse(cx, cy, 16, 13, 0, Math.PI, 0); c.fill(); c.fillStyle = '#ff9a3a'; c.beginPath(); c.moveTo(cx + 22, cy); c.lineTo(cx + 26, cy - 9); c.lineTo(cx + 30, cy); c.fill(); c.fillStyle = 'rgba(120,110,100,0.35)'; for (let q = 0; q < 4; q++) { c.beginPath(); c.arc(cx + 26 + q * 4, cy - 14 - q * 9, 4 + q * 2, 0, TAU); c.fill(); }
          [[0.4, 0.22], [0.47, 0.28]].forEach(([fx, fy], k) => { const x = W * fx, y = gy * fy; c.strokeStyle = '#4a2a1e'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - 14, y - 3); c.lineTo(x - 5, y); c.lineTo(x, y + 3); c.lineTo(x + 5, y); c.lineTo(x + 14, y - 3 - k * 2); c.stroke(); c.beginPath(); c.moveTo(x, y + 3); c.lineTo(x + 6, y + 1); c.stroke(); });
          break;
        }
        case 1: { // Pfahldorf am See, Steinkreis, Felder
          const lx = W * 0.62, ly = hy(lx) + 10; c.fillStyle = 'rgba(120,180,220,0.85)'; c.beginPath(); c.ellipse(lx, ly, W * 0.12, 6, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.5)'; for (let q = 0; q < 6; q++) c.fillRect(lx - W * 0.09 + q * W * 0.035, ly - 1 + (q % 2) * 2, 10, 1);
          for (let q = 0; q < 4; q++) { const x = lx - W * 0.07 + q * W * 0.045, y = ly - 4; c.strokeStyle = '#5a3a1f'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 6, y + 6); c.lineTo(x - 6, y - 2); c.moveTo(x + 6, y + 6); c.lineTo(x + 6, y - 2); c.stroke(); c.fillStyle = '#a07a4a'; c.fillRect(x - 8, y - 10, 16, 8); c.fillStyle = '#d9b26a'; c.beginPath(); c.moveTo(x - 10, y - 9); c.lineTo(x, y - 20); c.lineTo(x + 10, y - 9); c.fill(); }
          const sx = W * 0.32; if (sx > minX) { const sy = hy(sx) + 6; c.fillStyle = '#8a8a86'; for (let q = 0; q < 6; q++) c.fillRect(sx - 30 + q * 11, sy - 14, 6, 14); c.fillRect(sx - 31, sy - 17, 28, 4); c.fillRect(sx + 4, sy - 17, 28, 4); }
          for (let q = 0; q < 3; q++) { const x = W * (0.8 + q * 0.06), y = hy(x) + 6; c.fillStyle = q % 2 ? '#d9c15a' : '#a9b85a'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 30, y - 4); c.lineTo(x + 34, y + 4); c.lineTo(x + 4, y + 8); c.fill(); }
          break;
        }
        case 2: { // Keltische Hügelburg mit Rundhäusern und Palisade
          const fx = W * 0.72, fy = hy(fx) + 4; c.fillStyle = '#6b4423'; for (let q = -12; q <= 12; q++) { const x = fx + q * 5, h = 14 + (q % 2) * 2; c.fillRect(x, fy - h, 3.5, h); c.beginPath(); c.moveTo(x, fy - h); c.lineTo(x + 1.75, fy - h - 3); c.lineTo(x + 3.5, fy - h); c.fill(); }
          [[-30, 1], [-8, 1.3], [16, 1], [36, 0.8]].forEach(([dx, s]) => { const x = fx + dx, y = fy - 8; c.fillStyle = '#9a7a52'; c.fillRect(x - 8 * s, y - 8 * s, 16 * s, 8 * s); c.fillStyle = '#c9a046'; c.beginPath(); c.moveTo(x - 11 * s, y - 7 * s); c.lineTo(x, y - 22 * s); c.lineTo(x + 11 * s, y - 7 * s); c.fill(); c.fillStyle = 'rgba(150,150,150,0.4)'; c.beginPath(); c.arc(x + 2, y - 26 * s, 3, 0, TAU); c.fill(); });
          xs(4).forEach(x => { if (Math.abs(x - fx) < 90) return; const y = hy(x) + 6; c.fillStyle = '#7a7a76'; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x - 2, y - 16); c.lineTo(x + 3, y - 18); c.lineTo(x + 4, y); c.fill(); });
          break;
        }
        case 3: { // Aquädukt mit Bögen über die Hügel
          const x1 = Math.max(minX, W * 0.12), x2 = W * 0.5, y0 = Math.min(hy(x1), hy(x2)) - 26; if (x2 - x1 < 60) break;
          c.save(); c.beginPath(); c.moveTo(x1, y0 - 8); for (let x = x1; x <= x2; x += 6) c.lineTo(x, Math.max(y0, hy(x) + 6)); c.lineTo(x2, y0 - 8); c.closePath(); c.clip();
          c.fillStyle = '#ddd0b2'; c.fillRect(x1, y0 - 8, x2 - x1, gy);
          for (let x = x1; x < x2; x += 26) { c.fillStyle = 'rgba(150,170,120,0.9)'; c.beginPath(); c.moveTo(x + 5, gy); c.lineTo(x + 5, y0 + 12); c.arc(x + 13, y0 + 12, 8, Math.PI, 0); c.lineTo(x + 21, gy); c.fill(); c.fillStyle = 'rgba(150,170,120,0.9)'; c.beginPath(); c.arc(x + 13, y0 - 1, 3, Math.PI, 0); c.fillRect(x + 10, y0 - 1, 6, 3); c.fill(); }
          c.restore(); c.strokeStyle = 'rgba(120,100,70,0.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x1, y0 - 8); c.lineTo(x2, y0 - 8); c.moveTo(x1, y0 + 2); c.lineTo(x2, y0 + 2); c.stroke();
          break;
        }
        case 4: { // Dorf mit Kirchturm, Windmühle und Ackerstreifen
          for (let q = 0; q < 5; q++) { const x = W * (0.25 + q * 0.13), y = hy(x) + 6; c.fillStyle = ['#a9b85a', '#d9c15a', '#8aa04a'][q % 3]; c.beginPath(); c.moveTo(x, y); c.lineTo(x + W * 0.1, y - 6); c.lineTo(x + W * 0.11, y + 2); c.lineTo(x + 6, y + 8); c.fill(); c.strokeStyle = 'rgba(80,60,30,0.3)'; c.lineWidth = 1; for (let r = 1; r < 4; r++) { c.beginPath(); c.moveTo(x + r * 2, y + r * 2); c.lineTo(x + W * 0.1 + r, y - 6 + r * 2); c.stroke(); } }
          const kx = W * 0.82, ky = hy(kx) + 6; c.fillStyle = '#e8dcc0'; c.fillRect(kx - 18, ky - 16, 26, 16); c.fillRect(kx + 8, ky - 34, 10, 34); c.fillStyle = '#7a3a2a'; c.beginPath(); c.moveTo(kx - 20, ky - 16); c.lineTo(kx - 5, ky - 26); c.lineTo(kx + 10, ky - 16); c.fill(); c.beginPath(); c.moveTo(kx + 6, ky - 34); c.lineTo(kx + 13, ky - 52); c.lineTo(kx + 20, ky - 34); c.fill(); c.fillStyle = '#ffd23f'; c.fillRect(kx + 12, ky - 58, 2, 6);
          const mx = W * 0.4; if (mx > minX) { const my = hy(mx) + 6; c.fillStyle = '#d8c8a8'; c.beginPath(); c.moveTo(mx - 7, my); c.lineTo(mx - 4, my - 24); c.lineTo(mx + 4, my - 24); c.lineTo(mx + 7, my); c.fill(); c.fillStyle = '#8a4a2a'; c.beginPath(); c.moveTo(mx - 6, my - 24); c.lineTo(mx, my - 31); c.lineTo(mx + 6, my - 24); c.fill(); c.strokeStyle = '#6b4423'; c.lineWidth = 2; c.beginPath(); for (let q = 0; q < 4; q++) { const an = q * Math.PI / 2 + 0.4; c.moveTo(mx, my - 26); c.lineTo(mx + Math.cos(an) * 18, my - 26 + Math.sin(an) * 18); } c.stroke(); }
          break;
        }
        case 5: { // Hafen mit Segelschiff, Stadtmauer, Kathedrale
          const sx = W * 0.3; if (sx > minX) { const sy = hy(sx) + 10; c.fillStyle = 'rgba(90,150,200,0.8)'; c.fillRect(sx - 50, sy - 2, 100, 8); c.fillStyle = '#6b4423'; c.beginPath(); c.moveTo(sx - 20, sy - 2); c.lineTo(sx + 20, sy - 2); c.lineTo(sx + 14, sy + 4); c.lineTo(sx - 14, sy + 4); c.fill(); c.strokeStyle = '#4a3020'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(sx - 5, sy - 2); c.lineTo(sx - 5, sy - 32); c.moveTo(sx + 8, sy - 2); c.lineTo(sx + 8, sy - 24); c.stroke(); c.fillStyle = '#f4efe0'; c.fillRect(sx - 14, sy - 30, 17, 11); c.fillRect(sx - 12, sy - 17, 13, 9); c.fillRect(sx + 2, sy - 22, 12, 13); c.fillStyle = '#c0392b'; c.fillRect(sx - 5, sy - 36, 7, 4); }
          const cx = W * 0.86, cy = hy(cx) + 6; c.fillStyle = '#e8d2b0'; c.fillRect(cx - 16, cy - 26, 32, 26); c.fillStyle = '#5d8a7a'; c.beginPath(); c.arc(cx, cy - 26, 14, Math.PI, 0); c.fill(); c.fillStyle = '#e8d2b0'; c.fillRect(cx - 3, cy - 46, 6, 8); c.fillStyle = '#ffd23f'; c.fillRect(cx - 1, cy - 52, 2, 6); c.fillStyle = 'rgba(80,50,30,0.5)'; for (let q = 0; q < 3; q++) { c.beginPath(); c.arc(cx - 9 + q * 9, cy - 10, 3, Math.PI, 0); c.fillRect(cx - 12 + q * 9, cy - 10, 6, 8); c.fill(); }
          break;
        }
        case 6: { // Eisenbahnviadukt mit Zug, Gasometer, Kräne
          const y0 = gy - gy * 0.16, x1 = Math.max(minX, W * 0.25); c.fillStyle = '#6a4a3a'; c.fillRect(x1, y0 - 6, W - x1, 5);
          for (let x = x1; x < W; x += 30) { c.fillRect(x, y0 - 2, 6, gy - y0 + 2); c.strokeStyle = '#6a4a3a'; c.lineWidth = 3; c.beginPath(); c.arc(x + 18, y0 + 10, 12, Math.PI, 0); c.stroke(); }
          const tx = W * 0.55; c.fillStyle = '#2a2a2a'; c.fillRect(tx, y0 - 16, 26, 10); c.fillRect(tx + 18, y0 - 22, 8, 6); c.fillRect(tx + 4, y0 - 22, 4, 6); for (let q = 1; q < 4; q++) { c.fillStyle = q % 2 ? '#7a3a2a' : '#3a5a4a'; c.fillRect(tx - q * 24, y0 - 15, 21, 9); }
          c.fillStyle = 'rgba(200,200,200,0.5)'; for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(tx + 6 - q * 12, y0 - 26 - q * 3, 5 + q * 2, 0, TAU); c.fill(); }
          const gx = W * 0.85, gy2 = hy(gx) + 6; c.fillStyle = '#5a5550'; c.fillRect(gx - 18, gy2 - 30, 36, 30); c.strokeStyle = '#3b3633'; c.lineWidth = 1; for (let q = 0; q < 5; q++) { c.beginPath(); c.moveTo(gx - 18 + q * 9, gy2 - 30); c.lineTo(gx - 18 + q * 9, gy2); c.stroke(); } c.beginPath(); c.ellipse(gx, gy2 - 30, 18, 4, 0, 0, TAU); c.fillStyle = '#6a6560'; c.fill();
          break;
        }
        case 7: { // Autobahnbrücke mit Autos, Windräder, Flugzeug
          const y0 = gy - gy * 0.13, x1 = Math.max(minX, W * 0.3); c.fillStyle = '#9aa4ad'; c.fillRect(x1, y0 - 5, W - x1, 5); for (let x = x1 + 20; x < W; x += 60) c.fillRect(x, y0, 6, gy - y0);
          for (let q = 0; q < 6; q++) { const x = x1 + 20 + hsh(q + 90) * (W - x1 - 40); c.fillStyle = ['#c0392b', '#2a7ad6', '#f2f2f2', '#ffd23f'][q % 4]; rr(c, x, y0 - 10, 12, 5, 2); c.fill(); }
          for (let q = 0; q < 3; q++) { const x = W * (0.7 + q * 0.1), y = hy(x) + 6; c.strokeStyle = '#eef2f5'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 44); c.stroke(); c.lineWidth = 1.5; for (let r = 0; r < 3; r++) { const an = r * TAU / 3 + q; c.beginPath(); c.moveTo(x, y - 44); c.lineTo(x + Math.cos(an) * 18, y - 44 + Math.sin(an) * 18); c.stroke(); } }
          const px = W * 0.35, py = gy * 0.2; c.fillStyle = '#eef2f5'; rr(c, px, py, 34, 5, 2.5); c.fill(); c.beginPath(); c.moveTo(px + 12, py + 2); c.lineTo(px + 18, py + 12); c.lineTo(px + 22, py + 2); c.fill(); c.beginPath(); c.moveTo(px, py + 2); c.lineTo(px - 2, py - 6); c.lineTo(px + 5, py); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px - 4, py + 2); c.lineTo(px - 80, py + 6); c.stroke();
          break;
        }
        case 8: { // Schwebende Inseln, Magnetbahn, Kuppeln
          [[0.45, 0.5], [0.8, 0.38]].forEach(([fx, fy], k) => { const x = W * fx, y = gy * fy; c.fillStyle = '#2d2380'; c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x + 30, y); c.lineTo(x + 8, y + 26); c.lineTo(x - 6, y + 22); c.fill(); c.fillStyle = '#4be3ff'; c.globalAlpha = 0.5; c.beginPath(); c.arc(x, y, 16, Math.PI, 0); c.fill(); c.globalAlpha = 1; c.fillStyle = k ? '#ff5ad9' : '#7ff6ff'; c.fillRect(x - 2, y + 26, 4, 4); });
          const y0 = gy - gy * 0.18, x1 = Math.max(minX, W * 0.25); c.strokeStyle = '#4be3ff'; c.globalAlpha = 0.6; c.lineWidth = 2; c.beginPath(); c.moveTo(x1, y0); c.lineTo(W, y0 - 10); c.stroke(); c.globalAlpha = 1; const mx = W * 0.6; c.fillStyle = '#e8e8ff'; rr(c, mx, y0 - 10 - (mx - x1) / (W - x1) * 10, 60, 8, 4); c.fill(); c.fillStyle = '#ff5ad9'; c.fillRect(mx + 4, y0 - 7 - (mx - x1) / (W - x1) * 10, 52, 1.5);
          break;
        }
      }
    }
    function decor(a, x, y, s, k, far) {
      c.save(); c.translate(x, y); c.scale(s, s); if (far) c.globalAlpha = 0.6;
      if (!far && a !== 8) { c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(0, 0, 10, 2.5, 0, 0, TAU); c.fill(); }
      switch (a) {
        case 0: // Farn / Palme
          c.strokeStyle = '#5a3a1f'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(4, -14, 2, -28); c.stroke();
          c.strokeStyle = '#4f7a2a'; c.lineWidth = 3; for (let q = 0; q < 5; q++) { const an = -Math.PI / 2 + (q - 2) * 0.55; c.beginPath(); c.moveTo(2, -28); c.quadraticCurveTo(2 + Math.cos(an) * 10, -28 + Math.sin(an) * 10 - 4, 2 + Math.cos(an) * 18, -28 + Math.sin(an) * 18 + 6); c.stroke(); }
          break;
        case 1: // Rundhütte
          c.fillStyle = '#b08a5a'; c.fillRect(-9, -12, 18, 12); c.fillStyle = '#d9b26a'; c.beginPath(); c.moveTo(-13, -11); c.lineTo(0, -26); c.lineTo(13, -11); c.fill(); c.fillStyle = '#5a3a1f'; c.fillRect(-3, -8, 6, 8); break;
        case 2: case 4: { // Tanne mit Licht- und Schattenseite
          const dk = a === 2 ? '#1f3526' : '#26492c', lt = a === 2 ? '#3a5e44' : '#43784a';
          c.fillStyle = '#4a3020'; c.fillRect(-2, -6, 4, 6);
          for (let q = 0; q < 3; q++) { c.fillStyle = dk; c.beginPath(); c.moveTo(-11 + q * 2, -6 - q * 9); c.lineTo(0, -22 - q * 9); c.lineTo(11 - q * 2, -6 - q * 9); c.fill(); c.fillStyle = lt; c.beginPath(); c.moveTo(-11 + q * 2, -6 - q * 9); c.lineTo(0, -22 - q * 9); c.lineTo(-1, -6 - q * 9); c.fill(); }
          if (a === 2) { c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.moveTo(-3, -40); c.lineTo(0, -46); c.lineTo(3, -40); c.fill(); }
          break;
        }
        case 3: // Zypresse mit Lichtkante
          c.fillStyle = '#4a3020'; c.fillRect(-1, -3, 2, 3);
          c.fillStyle = '#34502a'; c.beginPath(); c.ellipse(0, -18, 5, 18, 0, 0, TAU); c.fill(); c.fillStyle = '#4f7040'; c.beginPath(); c.ellipse(-1.8, -19, 2.4, 15, 0, 0, TAU); c.fill(); break;
        case 5: // Laubbaum mit Krone aus mehreren Kugeln
          c.fillStyle = '#5a3a1f'; c.fillRect(-1.5, -8, 3, 8);
          [[-5, -14, 6, '#5d7a30'], [5, -15, 6, '#5d7a30'], [0, -19, 7, '#6b8a3a'], [-2, -15, 6, '#7a9a45']].forEach(([dx, dy, r, cl]) => { c.fillStyle = cl; c.beginPath(); c.arc(dx, dy, r, 0, TAU); c.fill(); });
          c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.arc(-3, -21, 3, 0, TAU); c.fill(); break;
        case 6: // Strommast aus Holz
          c.strokeStyle = '#3b2b1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -32); c.moveTo(-8, -28); c.lineTo(8, -28); c.stroke(); break;
        case 7: // Laterne
          c.strokeStyle = '#2a2e33'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -30); c.lineTo(7, -30); c.stroke(); c.fillStyle = '#fff2b0'; c.fillRect(5, -30, 5, 3); break;
        case 8: // Leuchtkristall
          c.fillStyle = k % 2 ? '#4be3ff' : '#ff5ad9'; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(0, 0); c.lineTo(-5, -10); c.lineTo(0, -24); c.lineTo(5, -10); c.closePath(); c.fill(); c.globalAlpha = 1; break;
      }
      c.restore();
    }
    // Die Bahn, auf der die Hindernisse stehen – Material passend zum Zeitalter
    function paintGround(v, th) {
      const gy = v.groundY, a = v.age, h = H - gy;
      c.fillStyle = th.ground; c.fillRect(0, gy, W, h);
      c.save(); c.beginPath(); c.rect(0, gy, W, h); c.clip();
      const line = (col, w) => { c.strokeStyle = col; c.lineWidth = w; };
      switch (a) {
        case 0: { // Steinplatten
          let x = -10;
          for (let row = 0; row < 3; row++) { x = -hsh(row) * 30; const y0 = gy + row * h / 3, rh = h / 3; while (x < W) { const w = 22 + hsh(x + row * 7) * 26; c.fillStyle = ['#8b8175', '#7a7065', '#968b7e'][Math.floor(hsh(x * 1.3 + row) * 3)]; rr(c, x + 1.5, y0 + 1.5, w - 3, rh - 3, 4); c.fill(); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x + 4, y0 + 3, w - 10, 2); x += w; } }
          break;
        }
        case 1: { // gestampfter Lehm mit Kieseln und Grasbüscheln
          for (let i = 0; i < W / 6; i++) { c.fillStyle = hsh(i) > 0.5 ? '#b07a48' : '#80562f'; c.beginPath(); c.ellipse(hsh(i + 1) * W, gy + 6 + hsh(i + 2) * (h - 8), 2 + hsh(i + 3) * 3, 1.5 + hsh(i + 4) * 2, 0, 0, TAU); c.fill(); }
          c.fillStyle = '#93b351'; c.fillRect(0, gy, W, 4); for (let x = 0; x < W; x += 9) { c.beginPath(); c.moveTo(x, gy + 3); c.lineTo(x + 2, gy - 3 - hsh(x) * 4); c.lineTo(x + 4, gy + 3); c.fill(); }
          break;
        }
        case 2: { // Bohlenweg aus Holzstämmen
          for (let x = -4; x < W; x += 12) { c.fillStyle = hsh(x) > 0.5 ? '#6b4a2a' : '#5a3d22'; rr(c, x, gy + 1, 11, h * 0.55, 4); c.fill(); c.fillStyle = 'rgba(255,220,170,0.18)'; c.fillRect(x + 2, gy + 3, 2, h * 0.5 - 4); }
          c.fillStyle = '#3a2c1e'; c.fillRect(0, gy + h * 0.55, W, h);
          for (let i = 0; i < W / 10; i++) { c.fillStyle = '#6a6c70'; c.beginPath(); c.arc(hsh(i) * W, gy + h * 0.6 + hsh(i + 9) * h * 0.4, 1.5 + hsh(i + 5) * 2, 0, TAU); c.fill(); }
          break;
        }
        case 3: { // Marmorplatten (Römerstraße)
          const sw = 34;
          for (let row = 0; row < 2; row++) for (let x = row ? -sw / 2 : 0; x < W; x += sw) { const y0 = gy + row * h / 2; c.fillStyle = hsh(x + row) > 0.5 ? '#e6dfcf' : '#d6cdb9'; c.fillRect(x + 1, y0 + 1, sw - 2, h / 2 - 2); line('rgba(150,140,120,0.35)', 1); c.beginPath(); c.moveTo(x + 4, y0 + 4 + hsh(x) * 6); c.quadraticCurveTo(x + sw / 2, y0 + hsh(x + 1) * 10, x + sw - 6, y0 + 8 + hsh(x + 2) * 8); c.stroke(); }
          c.fillStyle = '#b8ae98'; c.fillRect(0, gy, W, 3);
          break;
        }
        case 4: { // Kopfsteinpflaster
          for (let row = 0; row < 4; row++) for (let x = (row % 2) * 7; x < W; x += 14) { const y0 = gy + 2 + row * (h / 4); c.fillStyle = ['#7d776c', '#6a655b', '#8a8478'][Math.floor(hsh(x + row * 3) * 3)]; c.beginPath(); c.ellipse(x + 7, y0 + h / 8, 6, h / 9, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.15)'; c.beginPath(); c.ellipse(x + 5, y0 + h / 10, 3, 1.5, 0, 0, TAU); c.fill(); }
          break;
        }
        case 5: { // Ziegel im Fischgrätmuster
          for (let row = 0; row < 5; row++) for (let x = -20; x < W; x += 16) { const y0 = gy + row * 9; c.save(); c.translate(x + (row % 2) * 8, y0); c.rotate(row % 2 ? 0.5 : -0.5); c.fillStyle = hsh(x + row) > 0.5 ? '#b5603f' : '#9c4f33'; c.fillRect(0, 0, 14, 6); c.restore(); }
          c.fillStyle = '#d9b07a'; c.fillRect(0, gy, W, 3);
          break;
        }
        case 6: { // Eisenplatten mit Nieten und Schienen
          for (let x = 0; x < W; x += 40) { c.fillStyle = hsh(x) > 0.5 ? '#46413d' : '#3d3834'; c.fillRect(x + 1, gy + 1, 38, h - 2); c.fillStyle = '#6a625a'; [[4, 4], [34, 4], [4, h - 6], [34, h - 6]].forEach(([dx, dy]) => { c.beginPath(); c.arc(x + dx, gy + dy, 1.6, 0, TAU); c.fill(); }); }
          c.fillStyle = '#5a4030'; for (let x = 0; x < W; x += 10) c.fillRect(x, gy + 4, 6, 10);
          c.fillStyle = '#a8a29a'; c.fillRect(0, gy + 5, W, 2.5); c.fillRect(0, gy + 11, W, 2.5);
          break;
        }
        case 7: { // Asphalt mit Fahrbahnmarkierung und Bordstein
          c.fillStyle = '#b9bcc2'; c.fillRect(0, gy, W, 5); c.fillStyle = '#8a8e95'; for (let x = 0; x < W; x += 20) c.fillRect(x, gy, 1, 5);
          for (let i = 0; i < W / 3; i++) { c.fillStyle = hsh(i) > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)'; c.fillRect(hsh(i + 1) * W, gy + 5 + hsh(i + 2) * (h - 5), 2, 1); }
          c.fillStyle = '#f2c14e'; for (let x = 0; x < W; x += 34) c.fillRect(x, gy + 5 + (h - 5) * 0.55, 18, 2.5);
          break;
        }
        default: { // Plasma-Metall: dunkle Platten, leuchtende Fugen
          for (let x = 0; x < W; x += 30) { const pg = c.createLinearGradient(x, gy, x + 30, gy + h); pg.addColorStop(0, '#2a2560'); pg.addColorStop(1, '#141030'); c.fillStyle = pg; c.fillRect(x + 1, gy + 1, 28, h - 2); }
          c.fillStyle = 'rgba(200,220,255,0.25)'; c.fillRect(0, gy + 1, W, 1);
        }
      }
      // Tiefe: Bahn wird nach unten dunkler, oben eine helle Kante
      const dg = c.createLinearGradient(0, gy, 0, H); dg.addColorStop(0, 'rgba(0,0,0,0)'); dg.addColorStop(1, 'rgba(0,0,0,0.35)'); c.fillStyle = dg; c.fillRect(0, gy, W, h);
      c.restore();
      // Grasbüschel, Blumen und Steinchen am Rand der Bahn (frühe Zeitalter)
      if (a <= 5) for (let x = 4; x < W; x += 9 + hsh(x) * 10) {
        const r = hsh(x * 1.7 + a); if (x < v.x0 + 20 && x > v.x0 - 50) continue;
        if (r < 0.55) { c.fillStyle = a === 0 ? '#6a5a2a' : a === 3 ? '#8a8a4a' : '#5f8a3a'; for (let q = -1; q <= 1; q++) { c.beginPath(); c.moveTo(x + q * 2.2 - 1, gy + 1); c.lineTo(x + q * 3, gy - 4 - hsh(x + q) * 5); c.lineTo(x + q * 2.2 + 1, gy + 1); c.fill(); } }
        else if (r < 0.68 && a >= 1) { c.fillStyle = '#3f6b2a'; c.fillRect(x, gy - 4, 1, 4); c.fillStyle = ['#ffd23f', '#ff8ab4', '#ffffff', '#b58cff'][Math.floor(hsh(x + 3) * 4)]; c.beginPath(); c.arc(x + 0.5, gy - 5, 1.8, 0, TAU); c.fill(); }
        else if (r < 0.8) { c.fillStyle = '#8a8478'; c.beginPath(); c.ellipse(x, gy, 2.5, 1.6, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(x - 1, gy - 1, 1.5, 0.8); }
      }
    }
    // ---------- Hintergrund-Ereignisse: ab und zu passiert etwas in der Ferne ----------
    const BG_EPS = { 0: ['vulkan', 'jagd'], 1: ['wagen'], 2: ['signal'], 3: ['legion'], 4: ['schlacht', 'burgbrand'], 5: ['feuerwerk'], 6: ['zug'], 7: ['flugshow'], 8: ['flotte', 'meteore'] };
    const BG_DUR = { vulkan: 14, jagd: 16, wagen: 11, signal: 13, legion: 18, schlacht: 16, burgbrand: 14, feuerwerk: 12, zug: 13, flugshow: 9, flotte: 14, meteore: 9 };
    let lastT = 0, bgEp = null, bgNext = 8 + Math.random() * 10, bgAge = -1;
    function bgEvent(kind, t) { bgEp = { kind, t0: t, dur: BG_DUR[kind] || 12, seed: Math.random() * 100 }; }
    const ridgeY = (x, gy) => hillY(x, gy, 0.55, 0.0045, 30);
    // kleine Figur in der Ferne: Beine im Schritt, Körper, Kopf, optional Waffe
    function tiny(x, y, s, body, ph, o) {
      o = o || {};
      const sw = Math.sin(ph) * 2.2 * s, dir = o.dir || 1;
      c.strokeStyle = '#2a2420'; c.lineWidth = 1.1 * s; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y - 4 * s); c.lineTo(x - sw, y); c.moveTo(x, y - 4 * s); c.lineTo(x + sw, y); c.stroke();
      c.fillStyle = body; c.fillRect(x - 1.6 * s, y - 8.5 * s, 3.2 * s, 4.8 * s);
      c.fillStyle = o.skin || '#e0b48a'; c.beginPath(); c.arc(x, y - 10 * s, 1.6 * s, 0, TAU); c.fill();
      if (o.helm) { c.fillStyle = o.helm; c.beginPath(); c.arc(x, y - 10.4 * s, 1.75 * s, Math.PI, TAU); c.fill(); }
      if (o.plume) { c.fillStyle = o.plume; c.fillRect(x - 0.5 * s, y - 13.2 * s, 1 * s, 1.8 * s); }
      if (o.spear) { c.strokeStyle = '#6a4a2a'; c.lineWidth = 0.8 * s; c.beginPath(); c.moveTo(x + 2 * s * dir, y - 2 * s); c.lineTo(x + (2.6 + (o.tilt || 0)) * s * dir, y - 16 * s); c.stroke(); c.fillStyle = '#c9ccd2'; c.beginPath(); c.moveTo(x + (2.6 + (o.tilt || 0)) * s * dir - s, y - 15.5 * s); c.lineTo(x + (2.6 + (o.tilt || 0)) * s * dir, y - 18 * s); c.lineTo(x + (2.6 + (o.tilt || 0)) * s * dir + s, y - 15.5 * s); c.fill(); }
      if (o.shield) { c.fillStyle = o.shield; c.fillRect(x + (dir > 0 ? 1 : -4) * s, y - 8 * s, 3 * s, 5 * s); c.fillStyle = 'rgba(255,220,120,0.8)'; c.fillRect(x + (dir > 0 ? 2.2 : -2.8) * s, y - 6 * s, 0.7 * s, 0.7 * s); }
      if (o.sword) { const a = o.sword; c.strokeStyle = '#dfe3ea'; c.lineWidth = 0.9 * s; c.beginPath(); c.moveTo(x + 1.5 * s * dir, y - 7 * s); c.lineTo(x + (1.5 + Math.cos(a) * 6) * s * dir, y - (7 + Math.sin(a) * 6) * s); c.stroke(); }
      if (o.torch) { c.strokeStyle = '#5a3a1a'; c.lineWidth = 0.8 * s; c.beginPath(); c.moveTo(x + 2 * s, y - 6 * s); c.lineTo(x + 3 * s, y - 12 * s); c.stroke(); flick(x + 3 * s, y - 13 * s, 2.2 * s, ph); }
    }
    function flick(x, y, r, ph) {
      const f = 0.8 + 0.25 * Math.sin(ph * 3.1) + 0.15 * Math.sin(ph * 7.3);
      const g = c.createRadialGradient(x, y, 0, x, y, r * 3); g.addColorStop(0, 'rgba(255,190,80,0.55)'); g.addColorStop(1, 'rgba(255,120,30,0)');
      c.fillStyle = g; c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
      c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(x - r, y + r * 0.6); c.quadraticCurveTo(x - r * 0.4, y - r * 1.4 * f, x, y - r * 2.2 * f); c.quadraticCurveTo(x + r * 0.5, y - r * 1.2 * f, x + r, y + r * 0.6); c.fill();
      c.fillStyle = '#ffe27a'; c.beginPath(); c.moveTo(x - r * 0.45, y + r * 0.5); c.quadraticCurveTo(x, y - r * 1.1 * f, x + r * 0.45, y + r * 0.5); c.fill();
    }
    function puff(x, y, r, col, al) { c.fillStyle = col.replace('A', al.toFixed(3)); c.beginPath(); c.arc(x, y, r, 0, TAU); c.arc(x + r * 0.8, y + r * 0.2, r * 0.7, 0, TAU); c.arc(x - r * 0.7, y + r * 0.25, r * 0.65, 0, TAU); c.fill(); }
    function fireBurst(x, y, r, hue, f) { // Feuerwerksstern
      const n = 14, al = Math.max(0, 1 - f);
      for (let k = 0; k < n; k++) { const a = k / n * TAU, rr = r * Math.sqrt(f), px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr + f * f * r * 0.35;
        c.strokeStyle = `hsla(${hue},95%,65%,${al * 0.6})`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + Math.cos(a) * rr * 0.7, y + Math.sin(a) * rr * 0.7 + f * f * r * 0.25); c.lineTo(px, py); c.stroke();
        c.fillStyle = `hsla(${hue},100%,${80 + 20 * Math.sin(k + f * 40)}%,${al})`; c.fillRect(px - 1.2, py - 1.2, 2.4, 2.4); }
    }
    const BG_REAL = { 1: ['jagd', 'signal'], 5: ['signal'], 8: ['feuerwerk'], 11: ['flugshow', 'meteore'] };
    function drawBgEp(v) {
      const gy = v.groundY, t = v.time, a = v.age; lastT = t;
      if (bgAge !== a) { bgAge = a; bgEp = null; bgNext = t + 6 + Math.random() * 8; }
      if (!bgEp && t > bgNext) { const l = BG_REAL[v.realAge] || BG_EPS[a] || []; if (l.length) bgEvent(l[Math.floor(Math.random() * l.length)], t); }
      if (!bgEp) return;
      const e = bgEp, et = t - e.t0, p = et / e.dur;
      if (p >= 1 || et < 0) { bgEp = null; bgNext = t + 18 + Math.random() * 22; return; }
      const fade = Math.min(1, p * 7, (1 - p) * 7), s = Math.max(1, Math.min(1.5, gy / 300));
      c.save(); c.globalAlpha = 0.88 * fade; c.lineCap = 'round';
      switch (e.kind) {
        case 'vulkan': { // Ausbruch: Glut, Lavafontäne, Lavaströme, brennende Bäume
          const vx = W * 0.62, vy = gy - gy * 0.55, pul = 0.6 + 0.4 * Math.sin(t * 9);
          const g = c.createRadialGradient(vx, vy, 4, vx, vy, gy * 0.6); g.addColorStop(0, `rgba(255,110,30,${0.45 * pul})`); g.addColorStop(1, 'rgba(255,60,20,0)');
          c.fillStyle = g; c.fillRect(vx - gy * 0.6, vy - gy * 0.6, gy * 1.2, gy * 1.2);
          for (let k = 0; k < 4; k++) { const len = Math.min(1, p * 2.2 - k * 0.12); if (len <= 0) continue; const sx = vx + (k - 1.5) * 9, dir = k < 2 ? -1 : 1;
            c.strokeStyle = '#ff5a1a'; c.lineWidth = 4 - k * 0.5; c.beginPath(); c.moveTo(sx, vy + 2);
            for (let q = 1; q <= 10; q++) { const f = q / 10 * len; c.lineTo(sx + dir * f * gy * (0.25 + k * 0.08) + Math.sin(q * 1.7 + k) * 4, vy + f * gy * 0.5); } c.stroke();
            c.strokeStyle = 'rgba(255,230,120,0.8)'; c.lineWidth = 1.2; c.stroke(); }
          for (let k = 0; k < 18; k++) { const ph = ((t * 0.7 + hsh(k + e.seed)) % 1), ang = -Math.PI / 2 + (hsh(k * 3 + e.seed) - 0.5) * 1.6, sp = gy * (0.35 + hsh(k + 7) * 0.4);
            const bx = vx + Math.cos(ang) * sp * ph, by = vy + Math.sin(ang) * sp * ph + ph * ph * gy * 0.55;
            c.fillStyle = ph < 0.6 ? '#ffd23f' : '#ff5a1a'; c.beginPath(); c.arc(bx, by, 2.2 * (1 - ph * 0.5), 0, TAU); c.fill(); }
          for (let k = 0; k < 7; k++) { const f = ((t * 0.18 + k / 7) % 1); puff(vx + f * 70 * Math.sin(k), vy - 20 - f * gy * 0.5, 14 + f * 40, 'rgba(50,40,40,A)', 0.55 * (1 - f)); }
          for (let k = 0; k < 4; k++) { if (p < 0.25 + k * 0.1) continue; const x = W * (0.42 + k * 0.13) + 20; flick(x, ridgeY(x, gy) - 6, 4 * s, t * 4 + k); }
          break;
        }
        case 'jagd': { // Jäger treiben ein Mammut über den Hügel
          const x0 = -60 + p * (W + 160);
          { const x = x0 + 50 * s, y = ridgeY(x, gy), b = Math.sin(t * 6) * 1.2;
            c.fillStyle = '#6b4a32'; c.beginPath(); c.ellipse(x, y - 13 * s + b, 13 * s, 9 * s, 0, 0, TAU); c.fill();
            c.beginPath(); c.arc(x + 11 * s, y - 16 * s + b, 6 * s, 0, TAU); c.fill();
            c.fillStyle = '#4f3524'; for (let q = 0; q < 4; q++) c.fillRect(x - 9 * s + q * 5.5 * s, y - 6 * s, 3 * s, 6 * s + Math.sin(t * 6 + q * 1.6) * 1.2);
            c.strokeStyle = '#f3e6c8'; c.lineWidth = 1.6 * s; c.beginPath(); c.moveTo(x + 14 * s, y - 12 * s + b); c.quadraticCurveTo(x + 22 * s, y - 6 * s, x + 21 * s, y - 15 * s); c.stroke();
            c.strokeStyle = '#4f3524'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(x + 16 * s, y - 14 * s + b); c.quadraticCurveTo(x + 18 * s, y - 4 * s, x + 15 * s, y - 2 * s); c.stroke(); }
          for (let k = 0; k < 4; k++) { const x = x0 - k * 13 * s, y = ridgeY(x, gy); tiny(x, y, s, '#8a5a32', t * 9 + k, { spear: true, tilt: 2 + Math.sin(t * 3 + k) }); }
          break;
        }
        case 'wagen': { // Streitwagenrennen
          for (let k = 0; k < 2; k++) { const x = -70 + ((p * 1.15 - k * 0.12) * (W + 140)), y = ridgeY(x, gy), col = k ? '#b8862e' : '#7e3a2a';
            for (let q = 0; q < 6; q++) puff(x - 18 * s - q * 9, y - 3 - q, 3 + q * 1.5, 'rgba(190,170,130,A)', 0.4 - q * 0.06);
            c.fillStyle = '#5a3a22'; c.beginPath(); c.ellipse(x + 10 * s, y - 8 * s, 7 * s, 3.5 * s, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + 17 * s, y - 11 * s, 2.2 * s, 3.2 * s, 0.5, 0, TAU); c.fill();
            c.strokeStyle = '#3a2614'; c.lineWidth = 1.2 * s; for (let q = 0; q < 4; q++) { const sw = Math.sin(t * 14 + q * 1.6) * 2.5 * s; c.beginPath(); c.moveTo(x + (5 + q * 3) * s, y - 6 * s); c.lineTo(x + (5 + q * 3) * s + sw, y); c.stroke(); }
            c.strokeStyle = '#3a2614'; c.beginPath(); c.moveTo(x + 4 * s, y - 7 * s); c.lineTo(x - 2 * s, y - 5 * s); c.stroke();
            c.fillStyle = col; c.fillRect(x - 8 * s, y - 9 * s, 7 * s, 5 * s);
            c.strokeStyle = '#2a1a0a'; c.lineWidth = 1 * s; c.beginPath(); c.arc(x - 4.5 * s, y - 3 * s, 3 * s, 0, TAU); c.stroke(); const sp = t * 12; c.beginPath(); c.moveTo(x - 4.5 * s + Math.cos(sp) * 3 * s, y - 3 * s + Math.sin(sp) * 3 * s); c.lineTo(x - 4.5 * s - Math.cos(sp) * 3 * s, y - 3 * s - Math.sin(sp) * 3 * s); c.stroke();
            tiny(x - 4.5 * s, y - 7 * s, s * 0.9, col, 0, { helm: '#c9a24a' }); }
          break;
        }
        case 'signal': { // Signalfeuer werden nacheinander auf den Kuppen entzündet
          for (let k = 0; k < 5; k++) { const x = W * (0.2 + k * 0.17), y = ridgeY(x, gy), on = p * 6 - k;
            c.fillStyle = '#4a3420'; c.beginPath(); c.moveTo(x - 6 * s, y); c.lineTo(x, y - 8 * s); c.lineTo(x + 6 * s, y); c.fill();
            if (on > 0) { flick(x, y - 8 * s, Math.min(1, on) * 5 * s, t * 4 + k); for (let q = 0; q < 4; q++) { const f = ((t * 0.3 + q / 4 + k * 0.2) % 1); puff(x + f * 20, y - 20 * s - f * 50, 3 + f * 9, 'rgba(70,65,60,A)', 0.4 * (1 - f) * Math.min(1, on)); } }
            if (on > 0 && on < 1.5) tiny(x - 10 * s, y, s, '#4c6a3a', 0, { torch: true, helm: '#8a8f96' }); }
          break;
        }
        case 'legion': { // Römische Legion marschiert mit Adlerstandarte
          const x0 = -80 + p * (W + 200), step = t * 7;
          for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) { const x = x0 - k * 9 * s - r * 3 * s, y = ridgeY(x, gy) + r * 1.5; if (x < -10 || x > W + 10) continue;
            tiny(x, y, s * 0.95, '#a8282a', step + k * 0.2, { helm: '#c9a24a', plume: r === 0 && k === 0 ? '#e33' : null, shield: '#b8262a', spear: true }); }
          { const x = x0 + 12 * s, y = ridgeY(x, gy); c.strokeStyle = '#6a4a2a'; c.lineWidth = 1.2 * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 24 * s); c.stroke();
            c.fillStyle = '#d8b24a'; c.beginPath(); c.moveTo(x - 4 * s, y - 25 * s); c.lineTo(x, y - 28 * s); c.lineTo(x + 4 * s, y - 25 * s); c.lineTo(x, y - 23 * s); c.fill();
            c.fillStyle = '#a8282a'; c.fillRect(x - 3 * s, y - 21 * s, 6 * s, 5 * s); c.fillStyle = '#d8b24a'; c.fillRect(x - 3 * s, y - 16.5 * s, 6 * s, 0.8 * s);
            tiny(x - 2 * s, y, s, '#a8282a', step, { helm: '#c9a24a', skin: '#e0b48a' }); }
          break;
        }
        case 'schlacht': { // Ritterschlacht: zwei Heere prallen aufeinander, Katapultsteine fliegen
          const mid = W * 0.55, meet = Math.min(1, p * 3), clash = p > 0.33;
          for (let side = -1; side <= 1; side += 2) { const col = side < 0 ? '#2f5fa8' : '#a8302f', fl = side < 0 ? '#ffd23f' : '#f4f4f4';
            for (let k = 0; k < 7; k++) { const base = mid + side * (W * 0.5 - meet * (W * 0.5 - 14 * s)) + side * k * 10 * s, jit = clash ? Math.sin(t * 5 + k * 2) * 3 : 0, x = base + jit, y = ridgeY(x, gy);
              if (x < -10 || x > W + 10) continue;
              tiny(x, y, s, col, clash ? t * 3 + k : t * 10 + k, { dir: -side, helm: '#9aa0a8', shield: col, sword: clash && k < 3 ? -0.6 + Math.sin(t * 11 + k * 1.3) * 1.2 : 0.9 }); }
            const fx = mid + side * (W * 0.5 - meet * (W * 0.5 - 14 * s)) + side * 30 * s, fy = ridgeY(fx, gy); c.strokeStyle = '#5a4030'; c.lineWidth = 1.1 * s; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - 26 * s); c.stroke();
            c.fillStyle = col; c.beginPath(); c.moveTo(fx, fy - 26 * s); for (let q = 0; q <= 6; q++) c.lineTo(fx - side * q * 2 * s, fy - 26 * s + Math.sin(t * 6 + q) * 1.2 * s); for (let q = 6; q >= 0; q--) c.lineTo(fx - side * q * 2 * s, fy - 18 * s + Math.sin(t * 6 + q) * 1.2 * s); c.fill();
            c.fillStyle = fl; c.fillRect(fx - side * 7 * s - 1.5 * s, fy - 23.5 * s, 3 * s, 3 * s);
            if (clash) for (let q = 0; q < 3; q++) { const ph = ((t * 0.45 + q / 3 + (side > 0 ? 0.5 : 0)) % 1), sx = mid + side * W * 0.42, ex = mid - side * W * 0.08 + q * 12, x = sx + (ex - sx) * ph, y = ridgeY(sx, gy) - 10 - Math.sin(ph * Math.PI) * gy * 0.25;
              c.fillStyle = '#6a625a'; c.beginPath(); c.arc(x, y, 2.6 * s, 0, TAU); c.fill(); if (ph > 0.9) puff(ex, ridgeY(ex, gy) - 4, 5 + (ph - 0.9) * 60, 'rgba(160,150,130,A)', 0.5); } }
          if (clash) { for (let q = 0; q < 5; q++) puff(mid + Math.sin(t + q * 2) * 24 * s, ridgeY(mid, gy) - 4 - q * 3, 6 + q * 2, 'rgba(170,155,130,A)', 0.22);
            for (let q = 0; q < 4; q++) if (Math.sin(t * 13 + q * 2.1) > 0.85) { const x = mid + (q - 1.5) * 9 * s, y = ridgeY(mid, gy) - 10 * s; c.fillStyle = '#fff6b0'; c.fillRect(x - 2, y - 0.5, 4, 1); c.fillRect(x - 0.5, y - 2, 1, 4); } }
          break;
        }
        case 'burgbrand': { // Ferne Burg mit Feuer auf dem Turm, Löschkette mit Eimern
          const x = W * 0.72, y = ridgeY(x, gy), tw = 34 * s;
          c.fillStyle = '#7e7466'; c.fillRect(x - tw, y - 18 * s, tw * 2, 18 * s); c.fillRect(x - tw - 6 * s, y - 30 * s, 12 * s, 30 * s); c.fillRect(x + tw - 6 * s, y - 34 * s, 12 * s, 34 * s);
          for (let q = 0; q < 6; q++) c.fillRect(x - tw + q * tw / 3, y - 21 * s, tw / 6, 3 * s);
          c.fillStyle = '#3a3028'; c.beginPath(); c.arc(x, y - 3 * s, 5 * s, Math.PI, TAU); c.fill(); c.fillRect(x - 5 * s, y - 3 * s, 10 * s, 3 * s);
          const hot = Math.min(1, p * 3) * (p > 0.75 ? Math.max(0.2, (1 - p) * 4) : 1);
          flick(x + tw, y - 36 * s, 7 * s * hot, t * 4); flick(x + tw - 4 * s, y - 34 * s, 5 * s * hot, t * 4 + 2);
          for (let q = 0; q < 6; q++) { const f = ((t * 0.22 + q / 6) % 1); puff(x + tw + f * 40, y - 46 * s - f * 70, 4 + f * 14, 'rgba(45,40,38,A)', 0.55 * (1 - f) * hot); }
          for (let k = 0; k < 5; k++) { const px = x - tw - 20 * s - k * 9 * s; tiny(px, ridgeY(px, gy), s * 0.9, '#6a5a3a', t * 2 + k, { dir: 1 });
            const ph = (t * 1.5 + k * 0.2) % 1; c.fillStyle = '#7a5a2a'; c.fillRect(px + (ph * 9 - 1) * s, ridgeY(px, gy) - 8 * s, 2.4 * s, 2.4 * s); }
          if (p > 0.55) for (let q = 0; q < 8; q++) { const f = ((t * 1.2 + q / 8) % 1); c.fillStyle = 'rgba(140,190,255,0.7)'; c.fillRect(x + tw - 12 * s + f * 10 * s, y - 20 * s - Math.sin(f * Math.PI) * 18 * s, 1.5, 1.5); }
          break;
        }
        case 'feuerwerk': { // Hoffest: Feuerwerk über dem Schloss
          for (let k = 0; k < 7; k++) { const st = k * 1.4 + hsh(k + e.seed) * 0.6, lt = et - st; if (lt < 0 || lt > 3.2) continue;
            const bx = W * (0.2 + hsh(k * 5 + e.seed) * 0.65), by = gy * (0.16 + hsh(k * 7 + e.seed) * 0.22), hue = Math.floor(hsh(k * 11 + e.seed) * 360);
            if (lt < 1) { const y0 = ridgeY(bx, gy), y = y0 + (by - y0) * (1 - (1 - lt) * (1 - lt)); c.fillStyle = '#fff2c0'; c.fillRect(bx - 1, y - 1, 2, 3); c.strokeStyle = 'rgba(255,200,120,0.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(bx, y + 2); c.lineTo(bx + Math.sin(lt * 20), y + 14); c.stroke(); }
            else fireBurst(bx, by, gy * 0.12, hue, (lt - 1) / 2.2); }
          break;
        }
        case 'zug': { // Dampfzug fährt über die Hügelkette
          const x0 = -60 + p * (W + 320);
          for (let k = 0; k < 6; k++) { const x = x0 - k * 26 * s, y = ridgeY(x, gy); if (x < -40 || x > W + 40) continue;
            if (k === 0) { c.fillStyle = '#22252a'; c.fillRect(x - 12 * s, y - 13 * s, 22 * s, 9 * s); c.fillRect(x - 12 * s, y - 20 * s, 9 * s, 8 * s); c.fillRect(x + 4 * s, y - 19 * s, 4 * s, 7 * s); c.fillStyle = '#c33'; c.fillRect(x + 9 * s, y - 7 * s, 3 * s, 3 * s); c.fillStyle = '#ffd86a'; c.fillRect(x - 10 * s, y - 18 * s, 4 * s, 3 * s);
              for (let q = 0; q < 8; q++) { const f = ((t * 0.9 + q / 8) % 1); puff(x + 6 * s - f * 70, y - 22 * s - f * 30, 3 + f * 12, 'rgba(235,235,235,A)', 0.6 * (1 - f)); } }
            else { c.fillStyle = k % 2 ? '#6a2a24' : '#2a4a6a'; c.fillRect(x - 11 * s, y - 15 * s, 22 * s, 11 * s); c.fillStyle = '#ffe9a8'; for (let q = 0; q < 3; q++) c.fillRect(x - 8 * s + q * 6 * s, y - 13 * s, 4 * s, 3.5 * s); c.fillStyle = '#3a3a3a'; c.fillRect(x - 12 * s, y - 16 * s, 24 * s, 1.5 * s); }
            c.fillStyle = '#111'; for (let q = -1; q <= 1; q += 2) { c.beginPath(); c.arc(x + q * 6 * s, y - 3 * s, 2.6 * s, 0, TAU); c.fill(); } }
          break;
        }
        case 'flugshow': { // Kunstflugstaffel mit farbigen Rauchstreifen
          const cols = ['#e33b3b', '#f4f4f4', '#2f6ad8', '#ffd23f'];
          for (let k = 0; k < 4; k++) { const off = Math.abs(k - 1.5) * 16, ph = p * 1.3 - off / W, x = -40 + ph * (W + 80) - off, y = gy * 0.3 + Math.sin(ph * 5) * gy * 0.06 + (k - 1.5) * 9;
            c.strokeStyle = cols[k]; c.globalAlpha = 0.45 * fade; c.lineWidth = 4; c.beginPath(); for (let q = 0; q <= 20; q++) { const pp = ph - q * 0.012; c.lineTo(-40 + pp * (W + 80) - off, gy * 0.3 + Math.sin(pp * 5) * gy * 0.06 + (k - 1.5) * 9 + q * 0.4); } c.stroke();
            c.globalAlpha = 0.95 * fade; c.fillStyle = '#5a6470'; c.beginPath(); c.moveTo(x + 9, y); c.lineTo(x - 7, y - 2); c.lineTo(x - 7, y + 2); c.fill(); c.beginPath(); c.moveTo(x, y); c.lineTo(x - 5, y - 6); c.lineTo(x - 3, y); c.lineTo(x - 5, y + 5); c.fill(); c.fillRect(x - 8, y - 4, 2, 4); }
          break;
        }
        case 'flotte': { // Raumschiff-Konvoi mit Andockstrahl
          for (let k = 0; k < 4; k++) { const x = W + 60 - p * (W + 240) + k * 46, y = gy * (0.22 + k * 0.07) + Math.sin(t * 1.5 + k) * 4, sz = k === 0 ? 1.8 : 1;
            c.fillStyle = 'rgba(90,240,255,0.5)'; c.beginPath(); c.ellipse(x + 16 * sz, y, 10 * sz, 2 * sz, 0, 0, TAU); c.fill();
            c.fillStyle = '#b8c2d6'; c.beginPath(); c.moveTo(x - 14 * sz, y); c.lineTo(x + 8 * sz, y - 5 * sz); c.lineTo(x + 12 * sz, y); c.lineTo(x + 8 * sz, y + 5 * sz); c.fill();
            c.fillStyle = '#7ff6ff'; c.fillRect(x - 4 * sz, y - 1.2 * sz, 6 * sz, 1.2 * sz);
            for (let q = 0; q < 3; q++) { c.fillStyle = Math.sin(t * 6 + q + k) > 0 ? '#ff6ab4' : '#552244'; c.fillRect(x + q * 4 * sz - 2 * sz, y + 3 * sz, 1.5, 1.5); }
            if (k === 0 && p > 0.3 && p < 0.7) { const by = ridgeY(x, gy); const g = c.createLinearGradient(0, y, 0, by); g.addColorStop(0, 'rgba(127,246,255,0.45)'); g.addColorStop(1, 'rgba(127,246,255,0.05)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 3, y + 4); c.lineTo(x + 3, y + 4); c.lineTo(x + 18, by); c.lineTo(x - 18, by); c.fill(); } }
          break;
        }
        case 'meteore': { // Meteorschauer
          for (let k = 0; k < 10; k++) { const st = hsh(k + e.seed) * e.dur * 0.8, lt = (et - st) / 1.1; if (lt < 0 || lt > 1) continue;
            const sx = W * (0.3 + hsh(k * 3 + e.seed) * 0.8), sy = gy * 0.05, x = sx - lt * W * 0.35, y = sy + lt * gy * 0.45;
            const g = c.createLinearGradient(x, y, x + 60, y - 77); g.addColorStop(0, 'rgba(255,240,200,0.95)'); g.addColorStop(1, 'rgba(255,140,80,0)');
            c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 60, y - 77); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); }
          break;
        }
      }
      c.restore();
    }
    // Bewegte Teile: Wolken, Rauch, Funkeln, Blinklichter
    function drawSkyLive(v, th) {
      const gy = v.groundY, a = v.age, t = v.time;
      c.fillStyle = a === 8 ? 'rgba(160,140,255,0.16)' : a === 6 ? 'rgba(90,85,80,0.4)' : a === 2 ? 'rgba(220,228,236,0.85)' : 'rgba(255,255,255,0.7)';
      const cloudCol = c.fillStyle;
      clouds.forEach(cl => {
        cl.x += cl.v * v.dt; if (cl.x > 1.2) cl.x = -0.2;
        const x = cl.x * W, y = cl.y * gy, s = cl.s * Math.min(40, W * 0.06) * (a === 2 ? 1.3 : 1);
        if (a !== 8 && a !== 6) { c.fillStyle = 'rgba(120,130,150,0.18)'; c.beginPath(); c.ellipse(x, y + s * 0.65, s * 2, s * 0.45, 0, 0, TAU); c.fill(); }
        c.fillStyle = cloudCol; c.beginPath(); c.arc(x, y, s, 0, TAU); c.arc(x + s, y + s * 0.2, s * 0.8, 0, TAU); c.arc(x - s, y + s * 0.25, s * 0.7, 0, TAU); c.arc(x + s * 0.35, y - s * 0.45, s * 0.65, 0, TAU); c.fill();
        if (a !== 8 && a !== 6) { c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.arc(x - s * 0.2, y - s * 0.3, s * 0.45, 0, TAU); c.fill(); }
      });
      if (a <= 5) { // ferner Vogelschwarm
        c.strokeStyle = 'rgba(40,40,50,0.55)'; c.lineWidth = 1.2;
        for (let i = 0; i < 6; i++) { const x = ((t * 14 + i * 13 + Math.sin(i) * 20) % (W + 200)) - 100, y = gy * 0.22 + Math.sin(i * 2.3) * 14 + Math.sin(t + i) * 3, f = Math.sin(t * 8 + i) * 2.5; c.beginPath(); c.moveTo(x - 4, y - f); c.lineTo(x, y); c.lineTo(x + 4, y - f); c.stroke(); }
      }
      if (a === 0) { // Vulkanrauch
        const vx = W * 0.62, vy = gy - gy * 0.55;
        for (let k = 0; k < 6; k++) { const f = ((t * 0.12 + k / 6) % 1); c.fillStyle = `rgba(70,60,60,${0.45 * (1 - f)})`; c.beginPath(); c.arc(vx + f * 40 + Math.sin(f * 6 + k) * 6, vy - f * gy * 0.4, 10 + f * 26, 0, TAU); c.fill(); }
      }
      if (a === 6) { // Schlotrauch
        for (let k = 0; k < 7; k += 2) { const x = W * (0.25 + k * 0.1) + W * 0.05 + 4, h = 30 + hsh(k + 9) * 40, y = gy - h - 90; for (let q = 0; q < 4; q++) { const f = ((t * 0.15 + q / 4 + k * 0.1) % 1); c.fillStyle = `rgba(60,55,50,${0.5 * (1 - f)})`; c.beginPath(); c.arc(x + f * 50, y - f * 50, 6 + f * 18, 0, TAU); c.fill(); } }
      }
      if (a === 7) { const tx = W * 0.47; c.fillStyle = Math.sin(t * 4) > 0 ? '#ff3b30' : '#5a1a1a'; c.beginPath(); c.arc(tx, gy - gy * 0.62, 3, 0, TAU); c.fill(); }
      if (a === 8) { // Funkeln am Himmel
        for (let i = 0; i < 12; i++) { const tw = Math.sin(t * 3 + i * 1.7); if (tw < 0.6) continue; c.fillStyle = `rgba(255,255,255,${(tw - 0.6) * 2.2})`; const x = hsh(i + 70) * W, y = hsh(i + 71) * gy * 0.7; c.fillRect(x - 3, y - 0.5, 6, 1); c.fillRect(x - 0.5, y - 3, 1, 6); }
      }
      drawBgEp(v);
    }

    function drawGround(v, th) {
      const gy = v.groundY;
      if (v.age === 8) { // leuchtende Fugen pulsieren, Funken laufen über die Bahn
        const p = 0.5 + 0.5 * Math.sin(v.time * 3);
        c.fillStyle = `rgba(75,227,255,${0.55 + 0.35 * p})`; c.fillRect(0, gy, W, 2);
        for (let x = 0; x < W; x += 30) { c.fillStyle = `rgba(75,227,255,${0.25 + 0.3 * Math.sin(v.time * 2 + x * 0.05)})`; c.fillRect(x, gy + 2, 1.5, H - gy); }
        for (let i = 0; i < 8; i++) { const x = ((v.time * 90 * (1 + i % 3) + i * 173) % (W + 40)) - 20; c.fillStyle = i % 2 ? '#ff7ad9' : '#bff8ff'; c.globalAlpha = 0.8; c.fillRect(x, gy + 4 + (i * 7) % Math.max(6, H - gy - 8), 6, 1.5); }
        c.globalAlpha = 1;
      }
      // Lineal mit Kilometern
      const step = niceStep(80 / v.scale);
      c.font = '600 11px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top';
      for (let k = 0; ; k++) {
        const d = k * step, x = v.x0 + d * v.scale;
        if (x > W + 40) break;
        c.fillStyle = 'rgba(255,255,255,0.9)';
        c.fillRect(x - 1, gy + 5, 2, 9);
        if (k > 0) { const t = J.fmtKm(d); c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.55)'; c.strokeText(t, x, gy + 16); c.fillText(t, x, gy + 16); }
        for (let j = 1; j < 5; j++) { const xs = x + j * step / 5 * v.scale; c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(xs, gy + 5, 1, 5); }
      }
    }

    function flag(x, gy, col, label, h) {
      c.strokeStyle = '#3b2b1a'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x, gy); c.lineTo(x, gy - h); c.stroke();
      c.fillStyle = col; c.beginPath(); c.moveTo(x, gy - h); c.lineTo(x + 16, gy - h + 6); c.lineTo(x, gy - h + 12); c.fill();
      if (label) {
        c.font = '700 12px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom';
        const w = c.measureText(label).width + 10;
        c.fillStyle = 'rgba(20,16,10,0.65)'; rr(c, x - w / 2, gy - h - 22, w, 18, 6); c.fill();
        c.fillStyle = '#fff'; c.fillText(label, x, gy - h - 7);
      }
    }

    // ---------- Hindernisse ----------
    // Farben je Zeitalter: Mauer, Turm, Flagge
    const PART_COL = [
      ['#3f6b2a', '#7a5a34', '#d94a3a'], ['#8a5a2b', '#a0703c', '#c98a3e'], ['#8d8a80', '#6d6a62', '#2f6fb2'],
      ['#c9b48a', '#b39a6a', '#a3262a'], ['#7b7d84', '#6a6c73', '#c0392b'], ['#a0583a', '#7a3f28', '#f2c14e'],
      ['#2d2f33', '#4a4540', '#d9473b'], ['#9b9a94', '#7d7c76', '#4a5530'], ['#3b3190', '#2a2366', '#4be3ff'],
    ];
    function label(x, y, text, bg) {
      c.font = '600 11px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(text).width + 12;
      c.fillStyle = bg; rr(c, x - w / 2, y - 10, w, 20, 8); c.fill();
      c.fillStyle = '#fff'; c.fillText(text, x, y);
    }
    function partColor(age, kind) {
      const col = PART_COL[age] || PART_COL[0];
      return { wall: col[0], block: col[0], tower: col[1], cart: col[1], shield: '#9aa0a8', flag: col[2], banner: col[2], balloon: col[2] }[kind] || col[0];
    }
    // ---------- Detaillierte Hindernis-Teile: Material je Zeitalter, Licht und Schatten, Risse bei Schaden ----------
    const FINE = new Set(['wall', 'tower', 'block', 'flag', 'banner', 'balloon', 'shield', 'cart']);
    // Material: 0 grober Fels, 1 Holzpalisade, 2 Mauerwerk, 3 Marmor, 4 Burgstein, 5 Ziegel, 6 Stahl, 7 Beton, 8 Energie
    const MAT = ['rock', 'wood', 'stone', 'marble', 'castle', 'brick', 'steel', 'concrete', 'energy'];
    const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const m = v => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)))); return `rgb(${m(r)},${m(g)},${m(b)})`; };
    function bodyGrad(px, py, pw, ph, col) { const g = c.createLinearGradient(px, py, px + pw, py + ph); g.addColorStop(0, shade(col, 0.18)); g.addColorStop(0.55, col); g.addColorStop(1, shade(col, -0.28)); return g; }
    function texture(mat, px, py, pw, ph, col, seed, t) {
      const ln = (x1, y1, x2, y2) => { c.moveTo(x1, y1); c.lineTo(x2, y2); };
      if (mat === 'stone' || mat === 'castle' || mat === 'brick') { // Mauerwerk im Verband
        const chh = Math.max(mat === 'brick' ? 3.5 : 5, ph / (mat === 'brick' ? 14 : 8)), bw = chh * (mat === 'brick' ? 2.2 : 1.8);
        let row = 0, n = 0;
        for (let y = py + ph - chh; y > py - chh && n < 220; y -= chh, row++) {
          for (let x = px - (row % 2) * bw / 2; x < px + pw && n < 220; x += bw, n++) {
            const h0 = hsh(seed + row * 31 + Math.floor((x - px) / bw) * 7);
            c.fillStyle = h0 > 0.66 ? 'rgba(255,255,255,0.10)' : h0 < 0.3 ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0)'; c.fillRect(x + 0.8, y + 0.8, bw - 1.6, chh - 1.6);
            c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x + 1, y + 1, bw - 2, 1);
          }
        }
        c.strokeStyle = mat === 'brick' ? 'rgba(240,220,190,0.45)' : 'rgba(30,25,20,0.4)'; c.lineWidth = 1; c.beginPath(); row = 0;
        for (let y = py + ph - chh; y > py - chh; y -= chh, row++) { ln(px, y, px + pw, y); for (let x = px - (row % 2) * bw / 2; x < px + pw; x += bw) if (x > px) ln(x, y, x, y + chh); }
        c.stroke();
        if (mat === 'castle' && pw > 14) { c.fillStyle = 'rgba(70,120,50,0.45)'; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(px + hsh(seed + k) * pw, py + ph - hsh(seed + k + 9) * ph * 0.4, 2 + hsh(seed + k + 3) * 4, 1.5 + hsh(seed + k + 5) * 2, 0, 0, TAU); c.fill(); } }
      } else if (mat === 'rock') { // grobe Feldsteine
        for (let k = 0; k < Math.min(30, Math.ceil(pw * ph / 60)); k++) { const x = px + hsh(seed + k) * pw, y = py + hsh(seed + k + 50) * ph, r = Math.max(2, Math.min(pw, ph) * (0.12 + hsh(seed + k + 9) * 0.14)); c.fillStyle = hsh(seed + k + 3) > 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.16)'; c.beginPath(); c.ellipse(x, y, r * 1.2, r * 0.8, hsh(seed + k + 7) * 3, 0, TAU); c.fill(); }
        c.strokeStyle = 'rgba(40,60,20,0.35)'; c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 4; k++) { const x = px + hsh(seed + k + 20) * pw; ln(x, py + ph, x + (hsh(seed + k) - 0.5) * 6, py + ph - 3 - hsh(seed + k + 2) * 6); } c.stroke();
      } else if (mat === 'wood') { // Bohlen mit Maserung und Nägeln
        const bw = Math.max(4, Math.min(10, pw / 4)); c.lineWidth = 1;
        for (let x = px, k = 0; x < px + pw; x += bw, k++) {
          c.fillStyle = k % 2 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.06)'; c.fillRect(x, py, bw, ph);
          c.strokeStyle = 'rgba(40,20,5,0.5)'; c.beginPath(); ln(x, py, x, py + ph); c.stroke();
          c.strokeStyle = 'rgba(60,35,15,0.25)'; c.beginPath(); for (let q = 0; q < 2; q++) { const xx = x + bw * (0.3 + q * 0.4); c.moveTo(xx, py + 2); c.bezierCurveTo(xx + 1.5, py + ph * 0.3, xx - 1.5, py + ph * 0.6, xx + 0.5, py + ph - 2); } c.stroke();
          if (ph > 14) { c.fillStyle = '#3b3633'; [0.2, 0.75].forEach(f => { c.beginPath(); c.arc(x + bw / 2, py + ph * f, Math.max(0.8, bw * 0.1), 0, TAU); c.fill(); }); }
        }
        c.fillStyle = 'rgba(40,20,5,0.35)'; if (ph > 12) { c.fillRect(px, py + ph * 0.18, pw, Math.max(1.5, ph * 0.05)); c.fillRect(px, py + ph * 0.72, pw, Math.max(1.5, ph * 0.05)); }
      } else if (mat === 'marble') { // glatte Blöcke mit Adern
        const bh = Math.max(6, ph / 4); c.strokeStyle = 'rgba(120,100,70,0.35)'; c.lineWidth = 1; c.beginPath(); for (let y = py + bh; y < py + ph; y += bh) ln(px, y, px + pw, y); c.stroke();
        c.strokeStyle = 'rgba(150,140,130,0.4)'; c.lineWidth = 0.8; c.beginPath(); for (let k = 0; k < 3; k++) { const y0 = py + hsh(seed + k) * ph; c.moveTo(px, y0); c.bezierCurveTo(px + pw * 0.3, y0 + 6, px + pw * 0.6, y0 - 8, px + pw, y0 + 3); } c.stroke();
      } else if (mat === 'steel') { // Platten mit Nieten
        const pl = Math.max(10, Math.min(pw, ph) / 2); c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1.2; c.beginPath(); for (let y = py + pl; y < py + ph; y += pl) ln(px, y, px + pw, y); for (let x = px + pl * 1.3; x < px + pw; x += pl * 1.3) ln(x, py, x, py + ph); c.stroke();
        c.fillStyle = 'rgba(200,200,200,0.55)'; for (let y = py + 3; y < py + ph; y += pl) for (let x = px + 3; x < px + pw - 1; x += Math.max(5, pl * 0.32)) { c.beginPath(); c.arc(x, y, 0.9, 0, TAU); c.fill(); }
        c.fillStyle = 'rgba(160,80,40,0.25)'; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(px + hsh(seed + k) * pw, py + hsh(seed + k + 4) * ph, 3, 6, 0, 0, TAU); c.fill(); }
      } else if (mat === 'concrete') { // Betonplatten mit Flecken und Ankerlöchern
        const pl = Math.max(12, ph / 3); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; c.beginPath(); for (let y = py + pl; y < py + ph; y += pl) ln(px, y, px + pw, y); c.stroke();
        for (let k = 0; k < Math.min(24, pw * ph / 50); k++) { c.fillStyle = hsh(seed + k) > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.1)'; c.fillRect(px + hsh(seed + k + 1) * pw, py + hsh(seed + k + 2) * ph, 1.5, 1.5); }
        c.fillStyle = 'rgba(30,30,30,0.5)'; for (let y = py + pl / 2; y < py + ph; y += pl) [0.25, 0.75].forEach(f => { c.beginPath(); c.arc(px + pw * f, y, 1.2, 0, TAU); c.fill(); });
        c.fillStyle = 'rgba(80,70,60,0.2)'; c.fillRect(px, py + ph * 0.1, pw, 2);
      } else if (mat === 'energy') { // dunkle Paneele, leuchtende Fugen
        const pl = Math.max(10, Math.min(pw, ph) / 2), a = 0.55 + 0.35 * Math.sin(t * 3 + seed);
        c.strokeStyle = `rgba(75,227,255,${a})`; c.lineWidth = 1.4; c.beginPath(); for (let y = py + pl; y < py + ph; y += pl) ln(px, y, px + pw, y); ln(px + pw / 2, py, px + pw / 2, py + ph); c.stroke();
        c.fillStyle = `rgba(255,90,217,${a * 0.8})`; c.fillRect(px + 2, py + 2, Math.max(2, pw * 0.15), 2);
      }
    }
    function cracks(px, py, pw, ph, dmg, seed) {
      if (dmg < 0.2) return;
      const n = dmg > 0.66 ? 4 : dmg > 0.4 ? 2 : 1; c.strokeStyle = 'rgba(20,10,5,0.7)'; c.lineWidth = 1.3; c.beginPath();
      for (let k = 0; k < n; k++) { let x = px + pw * (0.2 + hsh(seed + k * 3) * 0.6), y = py + ph * (0.05 + hsh(seed + k * 5) * 0.3); c.moveTo(x, y); for (let q = 0; q < 4; q++) { x += (hsh(seed + k + q * 11) - 0.5) * Math.min(pw * 0.35, 9); y += Math.min(ph * 0.08, 6) * (0.6 + hsh(seed + q + k)); c.lineTo(Math.max(px, Math.min(px + pw, x)), Math.min(py + ph, y)); } }
      c.stroke();
      if (dmg > 0.5) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.moveTo(px + pw, py); c.lineTo(px + pw - pw * 0.25, py); c.lineTo(px + pw, py + ph * 0.2); c.fill(); }
    }
    // ---------- Zeitalter-typische Hindernisse (Nico): Menhir, Holzturm, Säule, Schlot, Funkturm, Laserturm, Drachen, Zeppelin, Drohne … ----------
    // Gibt true zurück, wenn das Teil vollständig gezeichnet wurde.
    function drawThemed(p, px, py, pw, ph, col, gy, age, dmg, seed, t) {
      const k = p.kind, cx = px + pw / 2;
      const shadow = () => { if (py + ph > gy - 3) { c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(cx + 3, gy + 1, pw * 0.62, Math.max(2, pw * 0.08), 0, 0, TAU); c.fill(); } };
      if (k === 'tower') {
        if (age === 0) { // Menhir mit Ritzzeichnungen
          shadow(); c.save(); c.beginPath(); c.moveTo(px + pw * 0.1, py + ph); c.quadraticCurveTo(px - pw * 0.05, py + ph * 0.3, px + pw * 0.35, py); c.quadraticCurveTo(px + pw * 0.8, py - ph * 0.04, px + pw * 0.95, py + ph * 0.35); c.lineTo(px + pw * 0.92, py + ph); c.closePath();
          c.fillStyle = bodyGrad(px, py, pw, ph, '#8a8478'); c.fill(); c.clip(); texture('rock', px, py, pw, ph, col, seed, t);
          c.strokeStyle = 'rgba(40,30,20,0.55)'; c.lineWidth = Math.max(1, pw * 0.05); c.beginPath(); const sx = cx, sy = py + ph * 0.35, r = pw * 0.18; for (let a = 0; a < 9; a += 0.4) { const rr2 = r * a / 9; a ? c.lineTo(sx + Math.cos(a) * rr2, sy + Math.sin(a) * rr2) : c.moveTo(sx, sy); } c.stroke();
          c.beginPath(); c.moveTo(px + pw * 0.3, py + ph * 0.62); c.lineTo(px + pw * 0.7, py + ph * 0.62); c.moveTo(px + pw * 0.35, py + ph * 0.7); c.lineTo(px + pw * 0.65, py + ph * 0.7); c.stroke();
          cracks(px, py, pw, ph, dmg, seed); c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(px + pw * 0.75, py, pw * 0.3, ph); c.restore(); return true;
        }
        if (age === 1) { // Holz-Wachturm auf Stelzen mit Strohdach
          shadow(); const lw = Math.max(1.5, pw * 0.1), plat = py + ph * 0.32;
          c.strokeStyle = '#6b4423'; c.lineWidth = lw; c.beginPath(); c.moveTo(px + lw, gy); c.lineTo(px + pw * 0.2, plat); c.moveTo(px + pw - lw, gy); c.lineTo(px + pw * 0.8, plat); c.moveTo(px + pw * 0.12, py + ph * 0.75); c.lineTo(px + pw * 0.88, py + ph * 0.55); c.moveTo(px + pw * 0.88, py + ph * 0.75); c.lineTo(px + pw * 0.12, py + ph * 0.55); c.stroke();
          c.fillStyle = bodyGrad(px, plat - ph * 0.14, pw, ph * 0.14, '#8a5a2b'); c.fillRect(px, plat - ph * 0.14, pw, ph * 0.14); c.save(); c.beginPath(); c.rect(px, plat - ph * 0.14, pw, ph * 0.14); c.clip(); texture('wood', px, plat - ph * 0.14, pw, ph * 0.14, col, seed, t); cracks(px, plat - ph * 0.14, pw, ph * 0.14, dmg, seed); c.restore();
          c.fillStyle = '#c9a046'; c.beginPath(); c.moveTo(px - pw * 0.15, plat - ph * 0.14); c.lineTo(cx, py); c.lineTo(px + pw * 1.15, plat - ph * 0.14); c.fill(); c.strokeStyle = 'rgba(120,80,20,0.6)'; c.lineWidth = 1; for (let q = 0; q < 5; q++) { c.beginPath(); c.moveTo(cx, py + 2); c.lineTo(px - pw * 0.1 + q * pw * 0.3, plat - ph * 0.15); c.stroke(); }
          return true;
        }
        if (age === 3) { // Marmorsäule mit Kapitell und Kanneluren
          shadow(); c.save(); c.fillStyle = bodyGrad(px, py, pw, ph, '#e8e0cc'); c.fillRect(px + pw * 0.1, py + ph * 0.08, pw * 0.8, ph * 0.86); c.fillRect(px - pw * 0.08, py, pw * 1.16, ph * 0.08); c.fillRect(px - pw * 0.05, py + ph * 0.94, pw * 1.1, ph * 0.06);
          c.strokeStyle = 'rgba(120,100,70,0.45)'; c.lineWidth = 1; for (let q = 1; q < 5; q++) { const x = px + pw * 0.1 + q * pw * 0.16; c.beginPath(); c.moveTo(x, py + ph * 0.1); c.lineTo(x, py + ph * 0.92); c.stroke(); }
          c.fillStyle = '#d8cfb8'; [-1, 1].forEach(d => { c.beginPath(); c.arc(cx + d * pw * 0.45, py + ph * 0.06, pw * 0.12, 0, TAU); c.fill(); });
          c.beginPath(); c.rect(px - pw * 0.1, py, pw * 1.2, ph); c.clip(); cracks(px, py, pw, ph, dmg, seed); c.restore(); return true;
        }
        if (age === 6) { // Fabrikschlot mit Rauch
          shadow(); c.save(); c.beginPath(); c.moveTo(px + pw * 0.05, py + ph); c.lineTo(px + pw * 0.2, py + ph * 0.05); c.lineTo(px + pw * 0.8, py + ph * 0.05); c.lineTo(px + pw * 0.95, py + ph); c.closePath(); c.fillStyle = bodyGrad(px, py, pw, ph, '#8a3a2a'); c.fill(); c.clip(); texture('brick', px, py, pw, ph, col, seed, t);
          c.fillStyle = 'rgba(30,30,30,0.6)'; [0.25, 0.55].forEach(f => c.fillRect(px, py + ph * f, pw, Math.max(1.5, ph * 0.03))); cracks(px, py, pw, ph, dmg, seed); c.restore();
          c.fillStyle = '#3b3633'; c.fillRect(px + pw * 0.15, py, pw * 0.7, ph * 0.06);
          for (let q = 0; q < 4; q++) { const f = (t * 0.35 + q / 4) % 1; c.fillStyle = `rgba(90,90,90,${0.45 * (1 - f)})`; c.beginPath(); c.arc(cx + f * pw * 1.6, py - f * ph * 0.5, pw * (0.25 + f * 0.6), 0, TAU); c.fill(); }
          return true;
        }
        if (age === 7) { // Funkturm aus Gitterstreben mit Blinklicht
          shadow(); c.strokeStyle = '#c0392b'; c.lineWidth = Math.max(1.2, pw * 0.07); c.beginPath(); c.moveTo(px, py + ph); c.lineTo(cx - pw * 0.08, py); c.moveTo(px + pw, py + ph); c.lineTo(cx + pw * 0.08, py); c.stroke();
          c.strokeStyle = '#e8e8e8'; c.lineWidth = Math.max(0.8, pw * 0.04); c.beginPath(); for (let q = 0; q < 8; q++) { const y1 = py + ph * q / 8, y2 = py + ph * (q + 1) / 8, w1 = pw * (0.08 + 0.42 * q / 8), w2 = pw * (0.08 + 0.42 * (q + 1) / 8); c.moveTo(cx - w1, y1); c.lineTo(cx + w2, y2); c.moveTo(cx + w1, y1); c.lineTo(cx - w2, y2); c.moveTo(cx - w2, y2); c.lineTo(cx + w2, y2); } c.stroke();
          c.fillStyle = '#9aa0a8'; [0.3, 0.55].forEach(f => { c.fillRect(cx - pw * 0.3, py + ph * f, pw * 0.15, ph * 0.06); c.fillRect(cx + pw * 0.15, py + ph * f + 3, pw * 0.15, ph * 0.06); });
          c.fillStyle = Math.sin(t * 4) > 0 ? '#ff3b30' : '#5a1a14'; c.beginPath(); c.arc(cx, py - 2, Math.max(2, pw * 0.1), 0, TAU); c.fill();
          if (dmg > 0.3) { c.strokeStyle = 'rgba(20,10,5,0.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx - pw * 0.3, py + ph * 0.5); c.lineTo(cx + pw * 0.1, py + ph * 0.6); c.stroke(); }
          return true;
        }
        if (age === 8) { // Laserturm: dunkler Schaft, leuchtende Kugel, pulsierender Strahl
          shadow(); c.save(); c.beginPath(); c.moveTo(px + pw * 0.15, py + ph); c.lineTo(px + pw * 0.3, py + ph * 0.25); c.lineTo(px + pw * 0.7, py + ph * 0.25); c.lineTo(px + pw * 0.85, py + ph); c.closePath(); c.fillStyle = bodyGrad(px, py, pw, ph, '#2a2366'); c.fill(); c.clip(); texture('energy', px, py, pw, ph, col, seed, t); cracks(px, py, pw, ph, dmg, seed); c.restore();
          const pr = 0.6 + 0.4 * Math.sin(t * 5 + seed), g = c.createRadialGradient(cx, py + ph * 0.14, 1, cx, py + ph * 0.14, pw * 0.7); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.35, `rgba(255,90,217,${0.8 * pr})`); g.addColorStop(1, 'rgba(255,90,217,0)'); c.fillStyle = g; c.beginPath(); c.arc(cx, py + ph * 0.14, pw * 0.7, 0, TAU); c.fill();
          c.strokeStyle = `rgba(255,140,230,${0.35 * pr})`; c.lineWidth = Math.max(1, pw * 0.06); c.beginPath(); c.moveTo(cx, py + ph * 0.14); c.lineTo(cx - pw * 3, py - ph * 0.6); c.stroke();
          return true;
        }
        return false;
      }
      if (k === 'wall' && age === 0) { // Dornenhecke aus Gestrüpp und Ästen
        shadow(); c.save(); c.beginPath(); for (let q = 0; q < 6; q++) { const bx = px + pw * (0.1 + q * 0.16), by = py + ph * (0.35 + (q % 2) * 0.15), r = Math.max(pw, ph) * 0.24; c.moveTo(bx + r, by); c.arc(bx, by, r, 0, TAU); } c.rect(px, py + ph * 0.4, pw, ph * 0.6);
        c.fillStyle = bodyGrad(px, py, pw, ph, '#4a6a2a'); c.fill(); c.clip();
        c.strokeStyle = '#5a3a1f'; c.lineWidth = Math.max(1, pw * 0.04); c.beginPath(); for (let q = 0; q < 8; q++) { const x0 = px + hsh(seed + q) * pw, y0 = py + ph; c.moveTo(x0, y0); c.lineTo(x0 + (hsh(seed + q + 3) - 0.5) * pw * 0.6, py + hsh(seed + q + 7) * ph * 0.6); } c.stroke();
        c.fillStyle = '#e8e0c0'; for (let q = 0; q < 14; q++) { const x = px + hsh(seed + q * 5) * pw, y = py + hsh(seed + q * 7) * ph; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2.5, y - 1); c.lineTo(x + 0.5, y + 1.5); c.fill(); }
        c.fillStyle = '#c0392b'; for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(px + hsh(seed + q * 11) * pw, py + ph * 0.3 + hsh(seed + q * 13) * ph * 0.5, Math.max(1, pw * 0.03), 0, TAU); c.fill(); }
        cracks(px, py, pw, ph, dmg, seed); c.restore(); return true;
      }
      if ((k === 'flag' || k === 'banner') && age === 0) { // Totem: Schädel mit Federn auf einem Pfahl
        const lw = Math.max(1.5, pw * 0.14); c.strokeStyle = '#6b4423'; c.lineWidth = lw; c.beginPath(); c.moveTo(cx, gy); c.lineTo(cx, py); c.stroke();
        c.fillStyle = '#efe6d0'; c.beginPath(); c.ellipse(cx, py + ph * 0.35, pw * 0.38, ph * 0.3, 0, 0, TAU); c.fill(); c.fillRect(cx - pw * 0.22, py + ph * 0.5, pw * 0.44, ph * 0.2);
        c.fillStyle = '#2a1a10'; [-1, 1].forEach(d => { c.beginPath(); c.arc(cx + d * pw * 0.15, py + ph * 0.35, pw * 0.09, 0, TAU); c.fill(); }); c.fillRect(cx - pw * 0.15, py + ph * 0.6, pw * 0.3, Math.max(1, ph * 0.04));
        const sw = Math.sin(t * 3 + seed) * 0.15; ['#c0392b', '#ffd23f', '#3a7a33'].forEach((fc, q) => { c.save(); c.translate(cx + (q - 1) * pw * 0.2, py + ph * 0.08); c.rotate((q - 1) * 0.5 + sw); c.fillStyle = fc; c.beginPath(); c.ellipse(0, -ph * 0.22, pw * 0.08, ph * 0.22, 0, 0, TAU); c.fill(); c.restore(); });
        c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip(); cracks(px, py, pw, ph, dmg, seed); c.restore(); return true;
      }
      if (k === 'balloon' && age !== 5) {
        const cy = py + ph * 0.45;
        if (age <= 4) { // Drachen (Papier) an der Schnur mit Schwanz
          c.strokeStyle = 'rgba(60,40,20,0.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx, py + ph * 0.9); c.quadraticCurveTo(px - pw, (py + gy) / 2, cx - pw * 0.6, gy); c.stroke();
          const sw = Math.sin(t * 2 + seed) * 0.12; c.save(); c.translate(cx, cy); c.rotate(sw); c.beginPath(); c.moveTo(0, -ph * 0.45); c.lineTo(pw * 0.5, -ph * 0.05); c.lineTo(0, ph * 0.45); c.lineTo(-pw * 0.5, -ph * 0.05); c.closePath();
          const kg = c.createLinearGradient(-pw / 2, 0, pw / 2, 0); kg.addColorStop(0, shade(col, -0.2)); kg.addColorStop(0.5, shade(col, 0.25)); kg.addColorStop(1, shade(col, -0.2)); c.fillStyle = kg; c.fill(); c.strokeStyle = '#5a3a1f'; c.lineWidth = 1; c.stroke(); c.beginPath(); c.moveTo(0, -ph * 0.45); c.lineTo(0, ph * 0.45); c.moveTo(-pw * 0.5, -ph * 0.05); c.lineTo(pw * 0.5, -ph * 0.05); c.stroke();
          c.clip(); cracks(-pw / 2, -ph / 2, pw, ph, dmg, seed); c.restore();
          c.strokeStyle = '#5a3a1f'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx, py + ph * 0.9); for (let q = 1; q <= 4; q++) c.lineTo(cx + Math.sin(t * 4 + q) * pw * 0.2, py + ph * (0.9 + q * 0.18)); c.stroke();
          ['#e2473b', '#ffd23f', '#4bb8ff'].forEach((bc, q) => { c.fillStyle = bc; c.beginPath(); c.arc(cx + Math.sin(t * 4 + q + 1) * pw * 0.2, py + ph * (1.0 + q * 0.18), Math.max(1.2, pw * 0.07), 0, TAU); c.fill(); });
          return true;
        }
        if (age === 6) { // Zeppelin mit Gondel und Propeller
          c.strokeStyle = 'rgba(60,40,20,0.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx, py + ph); c.lineTo(cx, gy); c.stroke();
          const zg = c.createLinearGradient(0, py, 0, py + ph * 0.7); zg.addColorStop(0, '#d9dee5'); zg.addColorStop(1, '#7d848c'); c.fillStyle = zg; c.beginPath(); c.ellipse(cx, py + ph * 0.35, pw * 0.75, ph * 0.33, 0, 0, TAU); c.fill();
          c.save(); c.clip(); c.strokeStyle = 'rgba(60,60,60,0.35)'; c.lineWidth = 1; for (let q = -3; q <= 3; q++) { c.beginPath(); c.moveTo(cx + q * pw * 0.2, py); c.lineTo(cx + q * pw * 0.2, py + ph); c.stroke(); } cracks(px - pw * 0.3, py, pw * 1.6, ph * 0.7, dmg, seed); c.restore();
          c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(cx - pw * 0.75, py + ph * 0.35); c.lineTo(cx - pw * 0.95, py + ph * 0.12); c.lineTo(cx - pw * 0.6, py + ph * 0.3); c.fill();
          c.fillStyle = '#4a4f57'; rr(c, cx - pw * 0.2, py + ph * 0.7, pw * 0.4, ph * 0.14, 2); c.fill(); c.fillStyle = '#ffe9a8'; for (let q = 0; q < 3; q++) c.fillRect(cx - pw * 0.15 + q * pw * 0.11, py + ph * 0.73, pw * 0.06, ph * 0.05);
          c.strokeStyle = '#333'; c.lineWidth = 1.5; const pr = Math.abs(Math.cos(t * 20)) * ph * 0.15; c.beginPath(); c.moveTo(cx + pw * 0.78, py + ph * 0.35 - pr); c.lineTo(cx + pw * 0.78, py + ph * 0.35 + pr); c.stroke();
          return true;
        }
        // Drohne (Moderne/Zukunft): Quadcopter mit drehenden Rotoren
        const dw = pw * 0.9; c.fillStyle = age === 8 ? '#2a2366' : '#3b4048'; rr(c, cx - dw * 0.25, cy - ph * 0.1, dw * 0.5, ph * 0.25, 3); c.fill();
        c.strokeStyle = age === 8 ? '#4be3ff' : '#5d636b'; c.lineWidth = Math.max(1.5, pw * 0.06); c.beginPath(); c.moveTo(cx - dw * 0.5, cy - ph * 0.15); c.lineTo(cx + dw * 0.5, cy - ph * 0.15); c.stroke();
        [-1, 1].forEach(d => { const rx = cx + d * dw * 0.5, rw = dw * 0.3 * Math.abs(Math.cos(t * 30 + d)); c.strokeStyle = 'rgba(30,30,30,0.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(rx - rw, cy - ph * 0.22); c.lineTo(rx + rw, cy - ph * 0.22); c.stroke(); c.fillStyle = 'rgba(200,200,200,0.25)'; c.beginPath(); c.ellipse(rx, cy - ph * 0.22, dw * 0.3, ph * 0.05, 0, 0, TAU); c.fill(); });
        c.fillStyle = Math.sin(t * 6) > 0 ? '#ff3b30' : '#5ee07a'; c.beginPath(); c.arc(cx, cy + ph * 0.18, Math.max(1.5, pw * 0.06), 0, TAU); c.fill();
        c.fillStyle = '#111'; c.beginPath(); c.arc(cx, cy + ph * 0.05, Math.max(1.5, pw * 0.08), 0, TAU); c.fill(); c.fillStyle = '#4be3ff'; c.beginPath(); c.arc(cx, cy + ph * 0.05, Math.max(0.8, pw * 0.04), 0, TAU); c.fill();
        if (dmg > 0.4) { c.fillStyle = `rgba(80,80,80,${0.4})`; c.beginPath(); c.arc(cx + pw * 0.2, cy - ph * 0.3 - (t * 20 % 10), pw * 0.15, 0, TAU); c.fill(); }
        return true;
      }
      if (k === 'shield' && age !== 4) {
        c.save(); c.setLineDash([2, 3]); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx, gy); c.lineTo(cx, py - ph); c.stroke(); c.restore();
        c.save();
        if (age === 0) { c.beginPath(); c.ellipse(cx, py + ph / 2, pw * 0.55, ph * 0.5, 0, 0, TAU); c.fillStyle = bodyGrad(px, py, pw, ph, '#8a5a3a'); c.fill(); c.clip(); c.fillStyle = 'rgba(60,35,15,0.4)'; for (let q = 0; q < 6; q++) { c.beginPath(); c.ellipse(px + hsh(seed + q) * pw, py + hsh(seed + q + 3) * ph, pw * 0.12, ph * 0.06, 0, 0, TAU); c.fill(); } c.strokeStyle = '#efe6d0'; c.lineWidth = Math.max(1.5, pw * 0.1); c.beginPath(); c.arc(cx + pw * 0.6, py + ph * 0.5, pw * 0.5, 2.4, 3.8); c.stroke(); }
        else if (age <= 2) { c.beginPath(); c.arc(cx, py + ph / 2, Math.min(pw, ph) * 0.55, 0, TAU); c.fillStyle = bodyGrad(px, py, pw, ph, age === 1 ? '#c48a3a' : '#6b4423'); c.fill(); c.clip(); c.strokeStyle = age === 1 ? '#8a5a2b' : '#9aa0a8'; c.lineWidth = Math.max(1, pw * 0.08); for (let q = 1; q < 3; q++) { c.beginPath(); c.arc(cx, py + ph / 2, Math.min(pw, ph) * 0.18 * q, 0, TAU); c.stroke(); } c.fillStyle = '#d9dee5'; c.beginPath(); c.arc(cx, py + ph / 2, Math.min(pw, ph) * 0.12, 0, TAU); c.fill(); }
        else if (age === 3) { rr(c, px, py, pw, ph, pw * 0.2); c.fillStyle = bodyGrad(px, py, pw, ph, '#a8322a'); c.fill(); c.clip(); c.strokeStyle = '#ffd23f'; c.lineWidth = Math.max(1, pw * 0.06); c.strokeRect(px + pw * 0.12, py + ph * 0.08, pw * 0.76, ph * 0.84); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(cx, py + ph / 2, pw * 0.16, 0, TAU); c.fill(); }
        else if (age === 5) { rr(c, px, py, pw, ph, 3); c.fillStyle = bodyGrad(px, py, pw, ph, '#8a6a3a'); c.fill(); c.clip(); c.strokeStyle = 'rgba(60,35,15,0.6)'; c.lineWidth = 1; for (let y = py + 3; y < py + ph; y += 4) { c.beginPath(); c.moveTo(px, y); c.lineTo(px + pw, y + 1); c.stroke(); } c.fillStyle = 'rgba(140,120,90,0.6)'; for (let q = 0; q < 6; q++) { c.beginPath(); c.arc(px + hsh(seed + q) * pw, py + ph * 0.2, pw * 0.12, Math.PI, 0); c.fill(); } }
        else if (age <= 7) { rr(c, px, py, pw, ph, age === 7 ? pw * 0.3 : 2); const sg = c.createLinearGradient(px, 0, px + pw, 0); sg.addColorStop(0, age === 7 ? 'rgba(200,220,240,0.85)' : '#9aa0a8'); sg.addColorStop(1, age === 7 ? 'rgba(90,110,140,0.85)' : '#4a4f57'); c.fillStyle = sg; c.fill(); c.clip(); texture('steel', px, py, pw, ph, col, seed, t); if (age === 7) { c.fillStyle = '#1b1d22'; c.fillRect(px + pw * 0.2, py + ph * 0.15, pw * 0.6, ph * 0.12); c.fillStyle = '#fff'; c.font = `700 ${Math.max(5, pw * 0.22)}px Fredoka, sans-serif`; c.textAlign = 'center'; c.fillText('STOP', cx, py + ph * 0.6); } }
        else { const pr = 0.5 + 0.3 * Math.sin(t * 4 + seed); c.beginPath(); for (let q = 0; q < 6; q++) { const a = q / 6 * TAU + Math.PI / 6, r = Math.min(pw, ph) * 0.6; q ? c.lineTo(cx + Math.cos(a) * r, py + ph / 2 + Math.sin(a) * r) : c.moveTo(cx + Math.cos(a) * r, py + ph / 2 + Math.sin(a) * r); } c.closePath(); c.fillStyle = `rgba(75,227,255,${0.25 + 0.2 * pr})`; c.fill(); c.strokeStyle = `rgba(191,248,255,${0.6 + 0.3 * pr})`; c.lineWidth = Math.max(1, pw * 0.07); c.stroke(); c.clip(); c.strokeStyle = 'rgba(191,248,255,0.4)'; c.lineWidth = 0.8; for (let q = -3; q <= 3; q++) { c.beginPath(); c.moveTo(px, py + ph / 2 + q * ph * 0.15); c.lineTo(px + pw, py + ph / 2 + q * ph * 0.15 + 3); c.stroke(); } }
        cracks(px, py, pw, ph, dmg, seed); c.restore(); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1; return true;
      }
      if (k === 'cart') {
        const ww = Math.max(2, ph * 0.22), wy = py + ph * 0.8;
        c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(cx, gy + 1, pw * 0.55, 2, 0, 0, TAU); c.fill();
        const wheel = (wx, r, col2, spokes) => { c.fillStyle = col2; c.beginPath(); c.arc(wx, wy, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(200,180,150,0.8)'; c.lineWidth = 1; c.beginPath(); for (let q = 0; q < spokes; q++) { const a = q * Math.PI / spokes + t * 2; c.moveTo(wx - Math.cos(a) * r, wy - Math.sin(a) * r); c.lineTo(wx + Math.cos(a) * r, wy + Math.sin(a) * r); } c.stroke(); };
        if (age === 0) { // rollender Felsbrocken auf Holzschlitten
          c.fillStyle = '#6b4423'; c.fillRect(px, py + ph * 0.85, pw, ph * 0.1); c.save(); c.translate(cx, py + ph * 0.45); c.rotate(Math.sin(t) * 0.1); c.beginPath(); c.ellipse(0, 0, pw * 0.45, ph * 0.42, 0, 0, TAU); c.fillStyle = bodyGrad(-pw / 2, -ph / 2, pw, ph, '#8a8478'); c.fill(); c.clip(); texture('rock', -pw / 2, -ph / 2, pw, ph, col, seed, t); cracks(-pw / 2, -ph / 2, pw, ph, dmg, seed); c.restore(); return true;
        }
        if (age === 4) { // Rammbock mit Dach
          wheel(px + pw * 0.2, ww, '#3b2414', 4); wheel(px + pw * 0.8, ww, '#3b2414', 4);
          c.fillStyle = bodyGrad(px, py, pw, ph * 0.3, '#6b4423'); c.beginPath(); c.moveTo(px, py + ph * 0.35); c.lineTo(cx, py); c.lineTo(px + pw, py + ph * 0.35); c.fill(); c.strokeStyle = 'rgba(30,15,5,0.5)'; c.lineWidth = 1; for (let q = 1; q < 5; q++) { c.beginPath(); c.moveTo(px + pw * q / 5, py + ph * 0.35); c.lineTo(cx, py); c.stroke(); }
          const sw = Math.sin(t * 2) * pw * 0.08; c.fillStyle = '#8a5a2b'; rr(c, px - pw * 0.15 + sw, py + ph * 0.45, pw * 1.05, ph * 0.18, ph * 0.09); c.fill(); c.fillStyle = '#5d636b'; c.beginPath(); c.arc(px + pw * 0.9 + sw, py + ph * 0.54, ph * 0.12, 0, TAU); c.fill();
          c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip(); cracks(px, py, pw, ph * 0.6, dmg, seed); c.restore(); return true;
        }
        if (age === 5) { // Kanonenlafette
          wheel(px + pw * 0.3, ph * 0.32, '#5a3a1f', 6); c.fillStyle = '#6b4423'; c.beginPath(); c.moveTo(px + pw * 0.1, wy); c.lineTo(px + pw * 0.95, wy + ph * 0.15); c.lineTo(px + pw * 0.95, wy + ph * 0.05); c.lineTo(px + pw * 0.2, py + ph * 0.45); c.fill();
          c.save(); c.translate(px + pw * 0.3, py + ph * 0.4); c.rotate(-0.35); const bg = c.createLinearGradient(0, -ph * 0.15, 0, ph * 0.15); bg.addColorStop(0, '#d9a93a'); bg.addColorStop(1, '#8a6a20'); c.fillStyle = bg; rr(c, -pw * 0.25, -ph * 0.13, pw * 0.85, ph * 0.26, ph * 0.1); c.fill(); c.restore();
          c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip(); cracks(px, py, pw, ph, dmg, seed); c.restore(); return true;
        }
        if (age === 6) { // Dampflok
          c.fillStyle = bodyGrad(px, py + ph * 0.25, pw * 0.7, ph * 0.45, '#2f3034'); rr(c, px, py + ph * 0.3, pw * 0.7, ph * 0.42, ph * 0.2); c.fill(); c.fillStyle = '#c0392b'; c.fillRect(px, py + ph * 0.6, pw, ph * 0.08);
          c.fillStyle = '#3b3633'; c.fillRect(px + pw * 0.65, py + ph * 0.05, pw * 0.35, ph * 0.65); c.fillStyle = '#ffe9a8'; c.fillRect(px + pw * 0.72, py + ph * 0.15, pw * 0.2, ph * 0.18);
          c.fillStyle = '#26272b'; c.fillRect(px + pw * 0.12, py + ph * 0.05, pw * 0.12, ph * 0.27); for (let q = 0; q < 3; q++) { const f = (t * 0.6 + q / 3) % 1; c.fillStyle = `rgba(200,200,200,${0.5 * (1 - f)})`; c.beginPath(); c.arc(px + pw * 0.18 - f * pw * 0.5, py - f * ph * 0.6, ph * (0.12 + f * 0.2), 0, TAU); c.fill(); }
          [0.15, 0.4, 0.8].forEach(f => wheel(px + pw * f, ww * 1.1, '#1b1a19', 4)); c.strokeStyle = '#9aa0a8'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px + pw * 0.15 + Math.cos(t * 2) * ww * 0.6, wy + Math.sin(t * 2) * ww * 0.6); c.lineTo(px + pw * 0.4 + Math.cos(t * 2) * ww * 0.6, wy + Math.sin(t * 2) * ww * 0.6); c.stroke();
          c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip(); cracks(px, py, pw, ph, dmg, seed); c.restore(); return true;
        }
        if (age >= 7) { // Panzer bzw. Schwebepanzer
          if (age === 7) { c.fillStyle = '#2a2d22'; rr(c, px, py + ph * 0.62, pw, ph * 0.3, ph * 0.15); c.fill(); c.fillStyle = '#4a4f3a'; for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(px + pw * (0.12 + q * 0.19), py + ph * 0.77, ph * 0.09, 0, TAU); c.fill(); } }
          else { const g = c.createRadialGradient(cx, gy, 1, cx, gy, pw * 0.6); g.addColorStop(0, 'rgba(127,246,255,0.6)'); g.addColorStop(1, 'rgba(127,246,255,0)'); c.fillStyle = g; c.fillRect(px - pw * 0.2, py + ph * 0.6, pw * 1.4, ph * 0.5); }
          const hy2 = age === 8 ? Math.sin(t * 2) * ph * 0.04 : 0;
          c.fillStyle = bodyGrad(px, py + ph * 0.35, pw, ph * 0.3, age === 8 ? '#2a2366' : '#5a6340'); rr(c, px + pw * 0.05, py + ph * 0.38 + hy2, pw * 0.9, ph * 0.28, 3); c.fill();
          c.beginPath(); c.ellipse(cx - pw * 0.05, py + ph * 0.32 + hy2, pw * 0.25, ph * 0.14, 0, Math.PI, 0); c.fill(); c.fillStyle = age === 8 ? '#4be3ff' : '#3b4030'; c.fillRect(cx, py + ph * 0.24 + hy2, pw * 0.55, ph * 0.06);
          if (age === 8) { c.strokeStyle = `rgba(255,90,217,${0.6 + 0.3 * Math.sin(t * 5)})`; c.lineWidth = 1.5; c.strokeRect(px + pw * 0.08, py + ph * 0.42 + hy2, pw * 0.84, ph * 0.2); }
          c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip(); cracks(px, py + ph * 0.2, pw, ph * 0.5, dmg, seed); c.restore(); return true;
        }
        if (age >= 1 && age <= 3) { // Streitwagen (Bronze/Eisen/Antike)
          wheel(px + pw * 0.35, ph * 0.32, '#5a3a1f', 6);
          c.fillStyle = bodyGrad(px, py + ph * 0.25, pw * 0.6, ph * 0.4, age === 3 ? '#a8322a' : '#8a5a2b'); c.beginPath(); c.moveTo(px + pw * 0.05, py + ph * 0.7); c.lineTo(px + pw * 0.1, py + ph * 0.25); c.quadraticCurveTo(px + pw * 0.4, py + ph * 0.15, px + pw * 0.62, py + ph * 0.3); c.lineTo(px + pw * 0.62, py + ph * 0.7); c.closePath(); c.fill();
          if (age >= 2) { c.strokeStyle = '#d9a93a'; c.lineWidth = 1.2; c.stroke(); }
          c.strokeStyle = '#6b4423'; c.lineWidth = Math.max(1.5, ph * 0.06); c.beginPath(); c.moveTo(px + pw * 0.6, py + ph * 0.6); c.lineTo(px + pw, py + ph * 0.45); c.stroke();
          c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip(); cracks(px, py, pw, ph, dmg, seed); c.restore(); return true;
        }
        return false;
      }
      return false;
    }
    function drawPartFine(p, px, py, pw, ph, col, gy, age, dmg) {
      const k = p.kind, mat = MAT[age], seed = Math.floor(p.x * 7919 + p.y * 104729) % 9973, t = performance.now() / 1000;
      if (drawThemed(p, px, py, pw, ph, col, gy, age, dmg, seed, t)) return;
      if (k === 'wall' || k === 'tower' || k === 'block') {
        // Schatten am Boden
        if (py + ph > gy - 3) { c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(px + pw / 2 + 3, gy + 1, pw * 0.62, Math.max(2, pw * 0.08), 0, 0, TAU); c.fill(); }
        c.save();
        // Umriss mit Zinnen (Turm) bzw. Spitzen (Holzpalisade)
        c.beginPath(); c.rect(px, py, pw, ph);
        const crenel = k === 'tower' && mat !== 'wood', spikes = mat === 'wood' && k !== 'block';
        if (crenel) { const bw = pw / 5; for (let q = 0; q < 3; q++) c.rect(px + q * 2 * bw, py - bw, bw, bw); }
        if (spikes) { const n = Math.max(2, Math.round(pw / 8)), sw = pw / n; for (let q = 0; q < n; q++) { c.moveTo(px + q * sw, py); c.lineTo(px + q * sw + sw / 2, py - sw * 0.9); c.lineTo(px + (q + 1) * sw, py); } }
        const isCrate = k === 'block' && (mat === 'wood' || mat === 'rock' || mat === 'stone' || mat === 'marble' || mat === 'castle');
        c.fillStyle = bodyGrad(px, py, pw, ph, isCrate ? '#9a6a38' : col); c.fill();
        c.clip();
        if (isCrate) { // Holzkiste mit Bändern und Kreuz
          texture('wood', px, py, pw, ph, col, seed, t);
          c.strokeStyle = '#5a3a1f'; c.lineWidth = Math.max(1.5, pw * 0.09); c.strokeRect(px + c.lineWidth / 2, py + c.lineWidth / 2, pw - c.lineWidth, ph - c.lineWidth); c.beginPath(); c.moveTo(px, py); c.lineTo(px + pw, py + ph); c.moveTo(px + pw, py); c.lineTo(px, py + ph); c.stroke();
        } else texture(mat, px, py - (crenel ? pw / 5 : 0), pw, ph + (crenel ? pw / 5 : 0), col, seed, t);
        if (k === 'tower' && pw > 8) { // Fenster: Bogen, später beleuchtet
          const ww = Math.max(2, pw * 0.22), wh = Math.max(3, ph * 0.12), lit = age >= 5;
          [0.22, 0.52].forEach((f, q) => { if (ph * f + wh > ph - 4) return; const wx = px + pw / 2 - ww / 2, wy = py + ph * f;
            c.fillStyle = lit ? (Math.sin(t * 0.7 + q + seed) > -0.6 ? '#ffd98a' : '#4a3a2a') : '#1f1812'; c.beginPath(); c.moveTo(wx, wy + wh); c.lineTo(wx, wy + ww / 2); c.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0); c.lineTo(wx + ww, wy + wh); c.closePath(); c.fill();
            c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1; c.stroke(); });
          if (age <= 4 && ph > 30) { const dw = pw * 0.36, dh = Math.min(ph * 0.22, dw * 1.5); c.fillStyle = '#3b2414'; c.beginPath(); c.moveTo(px + pw / 2 - dw / 2, py + ph); c.lineTo(px + pw / 2 - dw / 2, py + ph - dh + dw / 2); c.arc(px + pw / 2, py + ph - dh + dw / 2, dw / 2, Math.PI, 0); c.lineTo(px + pw / 2 + dw / 2, py + ph); c.fill(); }
        }
        cracks(px, py, pw, ph, dmg, seed);
        // Licht oben links, Kante rechts
        c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(px, py, pw, Math.max(1.5, ph * 0.04)); c.fillRect(px, py, Math.max(1.5, pw * 0.06), ph);
        c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(px + pw - Math.max(1.5, pw * 0.1), py, Math.max(1.5, pw * 0.1), ph);
        c.restore();
        c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1; c.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
        // Turmdächer je Zeitalter: Strohkegel (Eisenzeit), rotes Spitzdach (Mittelalter), Kuppel (Renaissance)
        if (k === 'tower' && (age === 2 || age === 4 || age === 5)) {
          const top = py - (crenel ? pw / 5 : 0);
          if (age === 5) { const dg = c.createRadialGradient(px + pw * 0.35, top - pw * 0.2, 1, px + pw / 2, top, pw * 0.6); dg.addColorStop(0, '#7fd0b0'); dg.addColorStop(1, '#2f7a5a'); c.fillStyle = dg; c.beginPath(); c.arc(px + pw / 2, top, pw * 0.52, Math.PI, 0); c.fill(); c.fillStyle = '#ffd23f'; c.fillRect(px + pw / 2 - 1, top - pw * 0.75, 2, pw * 0.25); }
          else { const rc = age === 4 ? '#a8322a' : '#c9a046', rh = pw * (age === 4 ? 1.1 : 0.8); const rg = c.createLinearGradient(px, 0, px + pw, 0); rg.addColorStop(0, shade(rc, 0.15)); rg.addColorStop(1, shade(rc, -0.3)); c.fillStyle = rg; c.beginPath(); c.moveTo(px - pw * 0.12, top); c.lineTo(px + pw / 2, top - rh); c.lineTo(px + pw * 1.12, top); c.closePath(); c.fill();
            c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; for (let q = 1; q < 4; q++) { c.beginPath(); c.moveTo(px - pw * 0.12 + q * pw * 0.31, top); c.lineTo(px + pw / 2, top - rh); c.stroke(); }
            if (age === 4) { c.strokeStyle = '#3b2b1a'; c.beginPath(); c.moveTo(px + pw / 2, top - rh); c.lineTo(px + pw / 2, top - rh - pw * 0.4); c.stroke(); c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(px + pw / 2, top - rh - pw * 0.4); c.lineTo(px + pw / 2 + pw * 0.35, top - rh - pw * 0.3); c.lineTo(px + pw / 2, top - rh - pw * 0.2); c.fill(); } }
        }
        // Römische Mauer mit Bögen, Bunker mit Sehschlitz
        if (k === 'wall' && age === 3 && pw > 10) { c.fillStyle = 'rgba(40,30,20,0.55)'; const n = Math.max(1, Math.round(pw / 14)), aw = pw / n; for (let q = 0; q < n; q++) { const ax = px + q * aw + aw * 0.2, w2 = aw * 0.6, h2 = Math.min(ph * 0.45, w2 * 1.4); c.beginPath(); c.moveTo(ax, py + ph); c.lineTo(ax, py + ph - h2 + w2 / 2); c.arc(ax + w2 / 2, py + ph - h2 + w2 / 2, w2 / 2, Math.PI, 0); c.lineTo(ax + w2, py + ph); c.fill(); } }
        if (k === 'wall' && age === 7) { c.fillStyle = '#1b1a19'; c.fillRect(px + pw * 0.15, py + ph * 0.3, pw * 0.7, Math.max(2, ph * 0.08)); c.fillStyle = 'rgba(110,120,80,0.7)'; for (let q = 0; q < Math.round(pw / 8); q++) { c.beginPath(); c.ellipse(px + 4 + q * 8, py + 2, 4.5, 3, 0, 0, TAU); c.fill(); } }
      } else if (k === 'flag' || k === 'banner') {
        const poleX = k === 'flag' ? px : px + pw / 2, lw = Math.max(1.2, Math.min(3, pw * 0.12));
        c.strokeStyle = age >= 6 ? '#8d939b' : '#5a3a1f'; c.lineWidth = lw; c.beginPath(); c.moveTo(poleX, gy); c.lineTo(poleX, py - 3); c.stroke();
        c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(poleX, py - 4, lw * 1.2, 0, TAU); c.fill();
        c.save(); c.beginPath();
        if (k === 'flag') { const wv = Math.sin(t * 5.5 + px) * ph * 0.1; c.moveTo(px, py); c.bezierCurveTo(px + pw * 0.35, py - wv, px + pw * 0.65, py + wv, px + pw, py + ph * 0.08); c.lineTo(px + pw, py + ph * 0.92); c.bezierCurveTo(px + pw * 0.65, py + ph + wv, px + pw * 0.35, py + ph - wv, px, py + ph); c.closePath(); }
        else { c.moveTo(px, py); c.lineTo(px + pw, py); c.lineTo(px + pw, py + ph); c.lineTo(px + pw / 2, py + ph * 0.75); c.lineTo(px, py + ph); c.closePath(); }
        const fg = c.createLinearGradient(px, py, px + pw, py); fg.addColorStop(0, shade(col, -0.15)); fg.addColorStop(0.5, shade(col, 0.15)); fg.addColorStop(1, shade(col, -0.2));
        c.fillStyle = fg; c.fill(); c.clip();
        c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(px, py + ph * 0.38, pw, Math.max(1, ph * 0.12)); // Streifen
        if (pw > 8) { c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.arc(px + pw * 0.5, py + ph * 0.45, Math.min(pw, ph) * 0.16, 0, TAU); c.fill(); c.fillStyle = shade(col, -0.3); c.beginPath(); c.arc(px + pw * 0.5, py + ph * 0.45, Math.min(pw, ph) * 0.08, 0, TAU); c.fill(); }
        cracks(px, py, pw, ph, dmg, seed);
        c.restore();
        c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1; c.stroke();
      } else if (k === 'balloon') {
        const cx = px + pw / 2, cy = py + ph * 0.42, rx = pw / 2, ry = ph * 0.42;
        c.strokeStyle = 'rgba(60,40,20,0.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx, py + ph); c.quadraticCurveTo(px + pw * 0.2, (py + ph + gy) / 2, cx, gy); c.stroke();
        const bg = c.createRadialGradient(cx - rx * 0.35, cy - ry * 0.4, 1, cx, cy, Math.max(rx, ry) * 1.1); bg.addColorStop(0, shade(col, 0.45)); bg.addColorStop(0.6, col); bg.addColorStop(1, shade(col, -0.35));
        c.fillStyle = bg; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.fill();
        c.save(); c.clip(); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = Math.max(1, pw * 0.05); [-0.5, 0, 0.5].forEach(f => { c.beginPath(); c.ellipse(cx, cy, Math.abs(rx * f) + 0.5, ry, 0, 0, TAU); c.stroke(); }); cracks(px, py, pw, ph * 0.84, dmg, seed); c.restore();
        c.strokeStyle = 'rgba(60,40,20,0.8)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(cx - rx * 0.7, cy + ry * 0.7); c.lineTo(cx - pw * 0.1, py + ph * 0.86); c.moveTo(cx + rx * 0.7, cy + ry * 0.7); c.lineTo(cx + pw * 0.1, py + ph * 0.86); c.stroke();
        c.fillStyle = '#7a5230'; rr(c, cx - pw * 0.13, py + ph * 0.85, pw * 0.26, ph * 0.14, 2); c.fill(); c.strokeStyle = 'rgba(40,20,5,0.6)'; c.beginPath(); c.moveTo(cx - pw * 0.13, py + ph * 0.92); c.lineTo(cx + pw * 0.13, py + ph * 0.92); c.stroke();
      } else if (k === 'shield') {
        c.save(); c.setLineDash([2, 3]); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px + pw / 2, gy); c.lineTo(px + pw / 2, py - ph); c.stroke(); c.restore();
        const sg = c.createLinearGradient(px, 0, px + pw, 0); sg.addColorStop(0, '#d9dee5'); sg.addColorStop(0.4, '#9aa0a8'); sg.addColorStop(1, '#5d636b');
        c.fillStyle = sg; c.beginPath(); c.moveTo(px, py); c.lineTo(px + pw, py); c.lineTo(px + pw, py + ph * 0.75); c.quadraticCurveTo(px + pw / 2, py + ph * 1.05, px, py + ph * 0.75); c.closePath(); c.fill();
        c.strokeStyle = '#3d4248'; c.lineWidth = 1; c.stroke();
        c.fillStyle = '#c0392b'; c.fillRect(px + pw * 0.4, py + ph * 0.1, pw * 0.2, ph * 0.6); c.fillRect(px + pw * 0.15, py + ph * 0.28, pw * 0.7, ph * 0.1);
        c.fillStyle = '#555'; [0.08, 0.66].forEach(f => { c.beginPath(); c.arc(px + pw / 2, py + ph * f, Math.max(1, pw * 0.08), 0, TAU); c.fill(); });
        cracks(px, py, pw, ph, dmg, seed);
      } else if (k === 'cart') {
        const bh = ph * 0.7, ww = Math.max(2, ph * 0.22);
        c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(px + pw / 2, gy + 1, pw * 0.55, 2, 0, 0, TAU); c.fill();
        c.fillStyle = bodyGrad(px, py, pw, bh, age >= 6 ? '#4a4f57' : '#8a5a2b'); rr(c, px, py, pw, bh, 2); c.fill();
        c.save(); c.beginPath(); c.rect(px, py, pw, bh); c.clip(); texture(age >= 6 ? 'steel' : 'wood', px, py, pw, bh, col, seed, t); cracks(px, py, pw, bh, dmg, seed); c.restore();
        c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(px, py + bh * 0.45, pw, Math.max(1, bh * 0.1));
        [0.25, 0.75].forEach(f => { const wx = px + pw * f, wy = py + ph * 0.8; c.fillStyle = '#2a2420'; c.beginPath(); c.arc(wx, wy, ww, 0, TAU); c.fill(); c.strokeStyle = '#8a7a6a'; c.lineWidth = 1; c.beginPath(); for (let q = 0; q < 4; q++) { const a = q * Math.PI / 4 + t * 2; c.moveTo(wx - Math.cos(a) * ww, wy - Math.sin(a) * ww); c.lineTo(wx + Math.cos(a) * ww, wy + Math.sin(a) * ww); } c.stroke(); });
      }
    }
    // Ein Teil zeichnen (px,py = links oben in Pixeln)
    function drawPart(p, px, py, pw, ph, col, out, gy, age, dmg) {
      const k = p.kind;
      if (!out && age != null && FINE.has(k)) return drawPartFine(p, px, py, pw, ph, col, gy, age, dmg || 0);
      if (k === 'flag' || k === 'banner') {
        const poleX = k === 'flag' ? px : px + pw / 2;
        c.save(); c.setLineDash([]); c.strokeStyle = out ? 'rgba(255,255,255,0.5)' : '#3b2b1a'; c.lineWidth = Math.max(1, Math.min(3, pw * 0.12));
        c.beginPath(); c.moveTo(poleX, gy); c.lineTo(poleX, py - 2); c.stroke(); c.restore();
        c.beginPath();
        if (k === 'flag') { const wv = Math.sin(performance.now() / 180 + px) * ph * 0.08; c.moveTo(px, py); c.quadraticCurveTo(px + pw * 0.5, py + wv, px + pw, py + ph * 0.5); c.quadraticCurveTo(px + pw * 0.5, py + ph - wv, px, py + ph); c.closePath(); }
        else { c.moveTo(px, py); c.lineTo(px + pw, py); c.lineTo(px + pw, py + ph); c.lineTo(px + pw / 2, py + ph * 0.75); c.lineTo(px, py + ph); c.closePath(); }
        if (out) c.stroke(); else { c.fillStyle = col; c.fill(); }
      } else if (k === 'balloon') {
        c.save(); c.setLineDash([]); c.strokeStyle = out ? 'rgba(255,255,255,0.4)' : 'rgba(60,40,20,0.7)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(px + pw / 2, py + ph); c.quadraticCurveTo(px + pw * 0.2, (py + ph + gy) / 2, px + pw / 2, gy); c.stroke(); c.restore();
        c.beginPath(); c.ellipse(px + pw / 2, py + ph * 0.42, pw / 2, ph * 0.42, 0, 0, TAU);
        if (out) c.stroke(); else { c.fillStyle = col; c.fill(); c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.arc(px + pw * 0.33, py + ph * 0.25, Math.max(1, pw * 0.12), 0, TAU); c.fill(); c.fillStyle = '#5a3d1f'; c.fillRect(px + pw * 0.38, py + ph * 0.84, pw * 0.24, ph * 0.14); }
      } else if (k === 'shield') {
        c.save(); c.setLineDash([2, 3]); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px + pw / 2, gy); c.lineTo(px + pw / 2, py - ph); c.stroke(); c.restore();
        c.beginPath(); c.rect(px, py, pw, ph);
        if (out) c.stroke(); else { c.fillStyle = col; c.fill(); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(px + pw * 0.15, py + 2, Math.max(1, pw * 0.15), ph - 4); c.fillStyle = '#555'; [0.2, 0.8].forEach(f => { c.beginPath(); c.arc(px + pw / 2, py + ph * f, Math.max(1, pw * 0.1), 0, TAU); c.fill(); }); }
      } else if (k === 'dummy') { // Strohpuppe am Pfahl
        const cx = px + pw / 2;
        c.strokeStyle = out ? 'rgba(255,255,255,0.5)' : '#5a3a1f'; c.lineWidth = Math.max(1.5, pw * 0.12); c.beginPath(); c.moveTo(cx, py + ph); c.lineTo(cx, py + ph * 0.2); c.moveTo(px - pw * 0.1, py + ph * 0.38); c.lineTo(px + pw * 1.1, py + ph * 0.38); c.stroke();
        if (out) return;
        c.fillStyle = '#d9b45a'; rr(c, px + pw * 0.12, py + ph * 0.3, pw * 0.76, ph * 0.45, pw * 0.2); c.fill();
        c.strokeStyle = 'rgba(120,80,20,0.6)'; c.lineWidth = 1; for (let q = 1; q < 4; q++) { c.beginPath(); c.moveTo(px + pw * 0.15, py + ph * (0.3 + q * 0.11)); c.lineTo(px + pw * 0.85, py + ph * (0.32 + q * 0.11)); c.stroke(); }
        c.fillStyle = '#e8cf7a'; c.beginPath(); c.arc(cx, py + ph * 0.17, pw * 0.3, 0, TAU); c.fill();
        c.fillStyle = '#c0392b'; c.beginPath(); c.arc(cx, py + ph * 0.5, pw * 0.16, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, py + ph * 0.5, pw * 0.08, 0, TAU); c.fill();
        c.fillStyle = '#3b2b1a'; c.fillRect(cx - pw * 0.14, py + ph * 0.14, Math.max(1, pw * 0.07), Math.max(1, pw * 0.07)); c.fillRect(cx + pw * 0.07, py + ph * 0.14, Math.max(1, pw * 0.07), Math.max(1, pw * 0.07));
      } else if (k === 'target') { // runde Zielscheibe, bei hohen Scheiben auf einem Pfahl
        const cx = px + pw / 2, cy = py + ph / 2, r = Math.min(pw, ph) / 2;
        if (p.post) { c.fillStyle = out ? 'rgba(255,255,255,0.3)' : '#6b4a2a'; c.fillRect(cx - Math.max(1.5, pw * 0.08), cy, Math.max(3, pw * 0.16), gy - cy); }
        c.beginPath(); c.arc(cx, cy, r, 0, TAU);
        if (out) { c.stroke(); return; }
        ['#e2473b', '#fff', '#e2473b', '#fff', '#ffd23f'].forEach((col, q) => { c.fillStyle = col; c.beginPath(); c.arc(cx, cy, r * (1 - q * 0.19), 0, TAU); c.fill(); });
        c.strokeStyle = '#5a3a1f'; c.lineWidth = Math.max(1, r * 0.1); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
      } else if (k === 'cart') {
        c.beginPath(); c.rect(px, py, pw, ph * 0.75);
        if (out) c.stroke(); else { c.fillStyle = col; c.fill(); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(px, py + ph * 0.3, pw, Math.max(1, ph * 0.08)); c.fillStyle = '#222'; [0.25, 0.75].forEach(f => { c.beginPath(); c.arc(px + pw * f, py + ph * 0.8, Math.max(1.5, ph * 0.2), 0, TAU); c.fill(); }); }
      } else {
        c.beginPath(); c.rect(px, py, pw, ph);
        if (k === 'tower') { const bw = pw / 5; for (let q = 0; q < 3; q++) c.rect(px + q * 2 * bw, py - bw, bw, bw); }
        if (out) c.stroke(); else {
          c.fillStyle = col; c.fill();
          c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 1;
          if (k === 'block' && pw > 6) { c.strokeRect(px + 1, py + 1, pw - 2, ph - 2); c.beginPath(); c.moveTo(px + 1, py + 1); c.lineTo(px + pw - 1, py + ph - 1); c.moveTo(px + pw - 1, py + 1); c.lineTo(px + 1, py + ph - 1); c.stroke(); }
          else if (ph > 10) { for (let yy = py + ph / 4; yy < py + ph - 1; yy += ph / 4) { c.beginPath(); c.moveTo(px, yy); c.lineTo(px + pw, yy); c.stroke(); } }
          if (k === 'tower' && pw > 8) { c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(px + pw * 0.4, py + ph * 0.2, pw * 0.2, ph * 0.12); }
        }
      }
    }
    function drawObstacle(v, ob) {
      const o = ob.o, st = ob.state, gy = v.groundY, sc = v.scale;
      const X = x => v.x0 + x * sc, Y = y => gy - y * sc;
      const x0 = X(o.at), x1 = X(o.end);
      if (x0 > W + 40) { // außerhalb: Hinweis auf das nächste Hindernis
        if (ob.blocking && st !== 'outline' && v.phase !== 'aim' && v.phase !== 'flight' && !v.chal) {
          const t = '→ ' + (st === 'locked' ? '🔒 ' : '') + o.name + ' bei ' + J.fmtKm(o.at);
          c.font = '600 11px Fredoka, system-ui, sans-serif';
          const w = c.measureText(t).width + 12;
          label(W - w / 2 - 8, 56 + (v.boniN || 0) * 19, t, st === 'locked' ? 'rgba(60,60,70,0.8)' : 'rgba(120,20,20,0.75)');
        }
        return;
      }
      if (st === 'done') {
        if (x0 < v.x0 + 20) return;
        c.fillStyle = 'rgba(70,60,50,0.7)';
        for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x0 + (x1 - x0) * i / 4, gy - 2, 3 + (i % 2), 0, TAU); c.fill(); }
        return;
      }
      const out = st === 'outline';
      c.save();
      if (out) { c.setLineDash([4, 3]); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.5; }
      if (st === 'locked') c.globalAlpha = 0.75;
      const bars = [];
      // Fahnen/Ballons zuerst (Masten hinter den Mauern), dann Bauteile
      const order = o.parts.map((p, i) => i).sort((a, b) => (['flag', 'banner', 'balloon'].includes(o.parts[a].kind) ? 0 : 1) - (['flag', 'banner', 'balloon'].includes(o.parts[b].kind) ? 0 : 1));
      order.forEach(i => {
        const p = o.parts[i], hp = ob.hp[i];
        if (st === 'active' && hp <= 0) return;
        const q = J.partPos(o, i, v.time, ob.ys);
        const pw = Math.max(2, p.w * sc), ph = Math.max(2, p.h * sc);
        const hit = ob.hit[i] || 0; const px = X(q.x) + (hit > 0 ? Math.sin(hit * 50) * 3 * hit : 0), py = Y(q.y + p.h);
        drawPart(p, px, py, pw, ph, partColor(o.vis, p.kind), out, gy, o.vis, st === 'active' ? 1 - hp / p.hp : 0);
        if (hit > 0.5 && !out) { c.fillStyle = `rgba(255,255,255,${(hit - 0.5) * 1.2})`; c.fillRect(px, py, pw, ph); }
        if (st === 'active') bars.push([px + pw / 2, py, pw, hp / p.hp]);
      });
      c.restore();
      // Lebensbalken je Teil (immer sichtbar)
      bars.forEach(([cx, top, pw, f]) => {
        const bw = Math.max(10, Math.min(46, pw + 4)), y = top - 8;
        c.fillStyle = 'rgba(0,0,0,0.65)'; rr(c, cx - bw / 2 - 1, y - 1, bw + 2, 6, 3); c.fill();
        c.fillStyle = f > 0.5 ? '#5ee07a' : f > 0.25 ? '#ffc53d' : '#ff5a4f'; rr(c, cx - bw / 2, y, Math.max(1, bw * f), 4, 2); c.fill();
      });
      if (v.dev && v.dev.hitbox) { c.strokeStyle = '#00e5ff'; c.lineWidth = 1; c.setLineDash([]); o.parts.forEach((p, i) => { const q = J.partPos(o, i, v.time, ob.ys); c.strokeRect(X(q.x), Y(q.y + p.h), p.w * sc, p.h * sc); }); }
      const ty = Math.max(30, Y(o.top) - 24), tx = (x0 + x1) / 2;
      if (out) { if (ob.firstOutline) label(tx, ty, '?', 'rgba(40,40,50,0.6)'); return; }
      const alive = ob.hp.filter(h => h > 0).length;
      if (ob.blocking) label(tx, ty, st === 'active' ? o.name + ' · ' + alive + '/' + o.parts.length + ' Teile' : '🔒 ' + o.name + ' · ab ' + J.AGES[o.age].name, st === 'active' ? 'rgba(120,20,20,0.8)' : 'rgba(50,50,60,0.8)');
      else if (st === 'locked') label(tx, ty, '🔒', 'rgba(50,50,60,0.7)');
      else if (st === 'active') label(tx, ty, alive + '/' + o.parts.length, 'rgba(120,20,20,0.6)');
    }
    // Zerstörte Teile: sacken ein und blassen aus; Trümmer drehen sich
    function drawWreckage(v) {
      v.ghosts.forEach(g => {
        const f = g.t / 0.6, sink = g.h * f;
        c.save(); c.globalAlpha = 1 - f; c.beginPath(); c.rect(g.x - 4, g.y - 20, g.w + 8, g.h + 20); c.clip();
        c.translate(g.x + g.w / 2, g.y + sink + g.h); c.rotate((f * 0.3) * (g.w > g.h ? 1 : -1)); c.scale(1 + f * 0.15, 1 - f * 0.4);
        c.fillStyle = g.col; c.fillRect(-g.w / 2, -g.h, g.w, g.h); c.restore();
      });
      v.debris.forEach(d => {
        const f = Math.max(0.25, Math.min(2, v.scale / d.sc0)), w = Math.max(1.5, d.w * f), h = Math.max(1.5, d.h * f);
        const x = v.x0 + d.x * v.scale; if (x < -20 || x > W + 20) return;
        const y = v.groundY - d.y * v.scale - (d.rest ? Math.min(w, h) / 2 : 0);
        c.save(); c.globalAlpha = Math.min(1, d.life / 1.5); c.translate(x, y); c.rotate(d.rot);
        c.fillStyle = d.col;
        if (d.shred) { c.beginPath(); c.moveTo(-w / 2, -h / 2); c.lineTo(w / 2, -h / 3); c.lineTo(w / 3, h / 2); c.lineTo(-w / 2, h / 3); c.closePath(); c.fill(); }
        else { c.fillRect(-w / 2, -h / 2, w, h); if (w > 4) { c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(-w / 2, -h / 2, w, Math.max(1, h * 0.25)); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1; c.strokeRect(-w / 2, -h / 2, w, h); } }
        c.restore();
      });
      (v.rings || []).forEach(r => { const a = 1 - r.t / 0.4; c.strokeStyle = `rgba(${r.col},${a})`; c.lineWidth = 3 * a + 1; c.beginPath(); c.arc(r.x, r.y, 6 + r.t * 140, 0, TAU); c.stroke(); });
      c.globalAlpha = 1;
    }

    // ---------- Spieler: 3 Skins je Zeitalter (Mann, Frau, Kind), Zug-/Drückbewegung beim Zünden ----------
    // Kleidung je Zeitalter: Oberteil, Besatz, Beine, Schuhe, Gürtel, Haare
    const OUTFIT = [
      { top: '#8a5a32', trim: '#5a3a1f', leg: '#f0c79a', shoe: null, belt: '#4a2e14', hair: '#3b2414', spots: true },
      { top: '#d8c79f', trim: '#c98a3e', leg: '#6b5537', shoe: '#5a3a1f', belt: '#b8792f', hair: '#2b1a10' },
      { top: '#3f6b4a', trim: '#2f4f8a', leg: '#4a4b50', shoe: '#3b2b1a', belt: '#7a5230', hair: '#a8562a', plaid: true },
      { top: '#f4f1e8', trim: '#a3262a', leg: '#f0c79a', shoe: '#7a5230', belt: '#c9a46a', hair: '#3b2414' },
      { top: '#a7adb7', trim: '#c0392b', leg: '#5a5c63', shoe: '#2b2b2e', belt: '#5a3a1f', hair: '#6b4423', mail: true },
      { top: '#9c2a3a', trim: '#f2c14e', leg: '#2b2240', shoe: '#1b1a19', belt: '#f2c14e', hair: '#5a3a1f' },
      { top: '#33302e', trim: '#8f8a80', leg: '#1f1d1c', shoe: '#111', belt: '#c98a3e', hair: '#2b2b2b' },
      { top: '#5c6b3c', trim: '#3e4a28', leg: '#4a5530', shoe: '#222', belt: '#2f3320', hair: '#4a3020', camo: true },
      { top: '#e9eef7', trim: '#4be3ff', leg: '#c4ccd9', shoe: '#8a94a8', belt: '#3b3190', hair: '#2a2a40' },
      // Runde 9 (Nico): eigene Schützen für die vier neuen Zeitalter
      { top: '#d9c8a2', trim: '#a8452a', leg: '#7a5a3a', shoe: '#6b4a2a', belt: '#5a3a1f', hair: '#4a2c18', neo: true },      // 9 Jungsteinzeit: Leinenkittel mit Zickzack, Zahnkette
      { top: '#8a3324', trim: '#e0b84a', leg: '#5c6878', shoe: '#4a3220', belt: '#3b2a1a', hair: '#c8913a', viking: true },  // 10 Wikinger: Umhang, Rundschild
      { top: '#f4f1ea', trim: '#c0392b', leg: '#2a3a5c', shoe: '#1b1a19', belt: '#5a3a1f', hair: '#3b2414', stripes: true }, // 11 Seefahrer: Ringelhemd, Halstuch
      { top: '#e8762c', trim: '#f4f4f4', leg: '#d9662a', shoe: '#ececec', belt: '#3a3f4a', hair: '#3b2a20', suit: true },    // 12 Raumfahrt: Overall mit Abzeichen
    ];
    const BV = g => g < 9 ? g : [0, 2, 5, 7][g - 9]; // Grund-Optik (Landschaft, Munition, Gestell) zu einem Kanonen-Index
    const ACTION = ['sling', 'rope', 'rope', 'rope', 'rope', 'torch', 'lever', 'rope', 'push', 'rope', 'rope', 'torch', 'push'];
    // Arm als zwei Glieder zur Zielhand (einfache Inverse Kinematik)
    function arm(sx, sy, hx, hy, col, w, bend) {
      const L = 8.5, dx = hx - sx, dy = hy - sy, d = Math.min(2 * L - 0.01, Math.hypot(dx, dy)), an = Math.atan2(dy, dx), k = Math.acos(d / (2 * L)) * (bend || 1);
      const ex = sx + Math.cos(an + k) * L, ey = sy + Math.sin(an + k) * L, tx = sx + Math.cos(an) * d, ty = sy + Math.sin(an) * d;
      c.lineCap = 'round'; c.lineJoin = 'round';
      const path = () => { c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.lineTo(tx, ty); c.stroke(); };
      c.strokeStyle = 'rgba(30,20,15,0.45)'; c.lineWidth = w + 1.4; path(); // Kontur
      c.strokeStyle = col; c.lineWidth = w; path();
      c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = w * 0.3; c.beginPath(); c.moveTo(sx - 0.8, sy - 0.8); c.lineTo(ex - 0.8, ey - 0.8); c.stroke(); // Lichtkante
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; c.beginPath(); c.arc(ex, ey, w * 0.45, an, an + 1.2); c.stroke(); // Ellbogenfalte
      return [tx, ty];
    }
    // Hand mit Daumen und Fingerknöcheln statt nur einem Punkt
    function hand(x, y, col, glove) {
      c.fillStyle = 'rgba(30,20,15,0.4)'; c.beginPath(); c.arc(x, y, 3.3, 0, TAU); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(x, y, 2.7, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(x - 2.2, y - 1.2, 1.2, 1.7, -0.6, 0, TAU); c.fill(); // Daumen
      c.strokeStyle = glove ? 'rgba(40,50,70,0.5)' : 'rgba(150,90,60,0.55)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x + 0.6, y - 2); c.lineTo(x + 2.2, y - 0.4); c.moveTo(x + 0.2, y - 0.6); c.lineTo(x + 1.8, y + 1); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.3)'; c.beginPath(); c.arc(x - 0.8, y - 1, 0.9, 0, TAU); c.fill();
    }
    function drawPlayer(v, x, gy, age, t, pose, skin, act) {
      skin = skin || 0; act = act || 0;
      const tint = (v.tints || {})[age], O = tint ? Object.assign({}, OUTFIT[age], { top: tint.top, trim: tint.trim, leg: OUTFIT[age].leg === '#f0c79a' ? OUTFIT[age].leg : tint.leg, belt: tint.leg }) : OUTFIT[age], kid = skin === 2, fem = skin === 1, skinCol = age === 8 ? '#f0c79a' : ['#f0c79a', '#e8b98a', '#f3cfa5'][skin];
      const cheer = pose === 'cheer', type = cheer ? 'cheer' : ACTION[age];
      // Bewegung: k = Zugstärke 0..1 (schnell ziehen, langsam zurück), aim = bereit machen
      const u = 1 - act, k = pose === 'fire' ? (u < 0.25 ? Math.sin(u / 0.25 * Math.PI / 2) : Math.max(0, 1 - (u - 0.25) / 0.75)) : 0;
      const aim = pose === 'aim' ? 1 : 0, breathe = Math.sin(t * (aim ? 5 : 2.2)) * 0.6;
      // Runde 9 (Nico): detailliertere Zündbewegung. Beim Zielen in die Knie gehen und Hand zittert leicht,
      // beim Schuss zusammenzucken (Augen zu), kleiner Hüpfer nach hinten durch den Rückstoß, freie Hand schützt das Gesicht
      const blast = pose === 'fire' && u > 0.06 ? Math.max(0, 1 - Math.abs(u - 0.26) / 0.22) : 0, hop = pose === 'fire' ? Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.08) / 0.4))) : 0;
      const cr = aim * 2.2 + (pose === 'fire' ? 2.2 * Math.max(0, 1 - u / 0.5) : 0), trem = aim * Math.sin(t * 31) * 0.5;
      const push = type === 'push' || type === 'torch' || type === 'lever';
      const lean = push ? 0.05 * aim + 0.22 * k : -0.04 * aim - 0.2 * k + 0.06 * aim;
      const PS = v.big === false ? 1 : 1.18; // Schütze etwas größer (Nico)
      c.save(); c.translate(x, gy); c.scale(PS, PS); if (kid) c.scale(0.8, 0.8); c.translate(-3 * hop, -2.2 * hop);
      // Werkzeug, das zur Zündung gehört (hinter der Figur)
      if (type === 'push') { // Konsole mit Knopf
        const sp = age === 12; // Raumfahrt: Startpult in Weiß/Grau statt Neon
        c.fillStyle = sp ? '#4a515c' : '#2a2366'; rr(c, 13, -26, 12, 26, 3); c.fill(); c.fillStyle = sp ? '#d9dde3' : '#3b3190'; rr(c, 10, -30, 18, 6, 2); c.fill();
        c.fillStyle = k > 0.2 ? '#ff7ad9' : '#e2473b'; c.beginPath(); c.ellipse(19, -31 + k * 2, 4, 2.4, 0, 0, TAU); c.fill();
        c.fillStyle = '#4be3ff'; c.fillRect(15, -20, 8, 2); c.fillStyle = Math.sin(t * 6) > 0 ? '#5ee07a' : '#2a6a3a'; c.fillRect(15, -15, 3, 3);
      }
      if (type === 'lever') { c.fillStyle = '#3b3633'; rr(c, 10, -8, 14, 8, 2); c.fill(); }
      // Beine
      const legCol = O.leg, sw = Math.sin(t * 2) * 0.3;
      c.lineCap = 'round';
      const step = (push ? 3 * k : -3 * k) + (pose === 'walk' ? Math.sin(t * 12) * 4 : 0), step2 = pose === 'walk' ? -step * 2 : step * 0.5;
      const kb = cr * 1.3; // Knie beugen sich nach vorn
      const legs = () => { c.beginPath(); c.moveTo(-3, -16 + cr); c.lineTo(-3 - step / 2 + kb, -9 + cr * 0.4); c.lineTo(-5 - step, -2); c.moveTo(3, -16 + cr); c.lineTo(4 + (step2 + sw) / 2 + kb, -9 + cr * 0.4); c.lineTo(5 + step2 + sw, -2); c.stroke(); };
      c.strokeStyle = 'rgba(30,20,15,0.45)'; c.lineWidth = 6.4; legs(); c.strokeStyle = legCol; c.lineWidth = 5; legs();
      c.strokeStyle = 'rgba(255,255,255,0.2)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-4.4, -15); c.lineTo(-6.2 - step, -3); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(4.4, -15); c.lineTo(6.4 + step2 + sw, -3); c.stroke();
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.arc(-4 - step / 2, -9, 1.1, 0, TAU); c.arc(4 + (step2 + sw) / 2, -9, 1.1, 0, TAU); c.fill(); // Knie
      if (O.shoe) { [[-9.5 - step, 7.5], [1.6 + step2, 8.5]].forEach(([sx0, sw0]) => { c.fillStyle = 'rgba(30,20,15,0.5)'; rr(c, sx0 - 0.6, -4.2, sw0 + 1.2, 5, 2.4); c.fill(); c.fillStyle = O.shoe; rr(c, sx0, -3.8, sw0, 4, 2); c.fill(); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(sx0 + 0.5, -1, sw0 - 1, 1.2); c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(sx0 + 1.5, -3.2, sw0 * 0.45, 0.9); }); }
      else { c.fillStyle = 'rgba(120,70,40,0.35)'; [[-7 - step, -1.5], [6 + step2 + sw, -1.5]].forEach(([fx, fy]) => { c.beginPath(); c.ellipse(fx, fy, 3.4, 1.6, 0, 0, TAU); c.fill(); }); }
      // Oberkörper (lehnt sich beim Ziehen zurück bzw. beim Drücken nach vorn)
      c.save(); c.translate(0, -16 + cr); c.rotate(lean - 0.08 * blast); c.translate(0, 16 + breathe * 0.3);
      // Haare hinten (Frau: lang)
      if (fem && age !== 8) { c.fillStyle = O.hair; rr(c, -9, -50, 9, 22, 4); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 0.7; for (let q = 0; q < 3; q++) { c.beginPath(); c.moveTo(-7 + q * 2.2, -48); c.quadraticCurveTo(-8 + q * 2.2, -38, -6.5 + q * 2.2, -30); c.stroke(); } c.strokeStyle = 'rgba(30,20,15,0.4)'; c.lineWidth = 1; rr(c, -9, -50, 9, 22, 4); c.stroke(); }
      if (O.viking) { // Rundschild auf dem Rücken
        c.save(); c.translate(-10, -27); c.fillStyle = 'rgba(30,20,15,0.5)'; c.beginPath(); c.arc(0, 0, 10.6, 0, TAU); c.fill();
        for (let q = 0; q < 4; q++) { c.fillStyle = q % 2 ? '#f0e6cc' : '#b8382a'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 10, q * Math.PI / 2, (q + 1) * Math.PI / 2); c.fill(); }
        c.strokeStyle = '#6b4a2a'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.stroke(); c.fillStyle = '#9aa0a8'; c.beginPath(); c.arc(0, 0, 3, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.arc(-0.8, -0.8, 1, 0, TAU); c.fill(); c.restore();
      }
      // Körper / Kleid
      const dress = fem && age !== 7 && age !== 8 && age !== 12;
      const torso = () => { if (dress) { c.beginPath(); c.moveTo(-8, -37); c.quadraticCurveTo(0, -38.5, 8, -37); c.lineTo(11, -12); c.quadraticCurveTo(0, -10.5, -11, -12); c.closePath(); } else rr(c, -9, -37, 18, 22, 6); };
      c.fillStyle = O.top; torso(); c.fill(); c.strokeStyle = 'rgba(30,20,15,0.45)'; c.lineWidth = 1.4; c.stroke();
      c.save(); torso(); c.clip();
      const tg = c.createLinearGradient(-11, -37, 11, -12); tg.addColorStop(0, 'rgba(255,255,255,0.28)'); tg.addColorStop(0.45, 'rgba(255,255,255,0)'); tg.addColorStop(1, 'rgba(0,0,0,0.3)'); c.fillStyle = tg; c.fillRect(-12, -40, 24, 30);
      c.strokeStyle = 'rgba(0,0,0,0.14)'; c.lineWidth = 0.8; [[-4, -26, -2, -16], [5, -28, 4, -15]].forEach(([a, b, c2, d]) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + 1.5, (b + d) / 2, c2, d); c.stroke(); }); // Stofffalten
      c.restore();
      // Details
      if (O.spots) { c.fillStyle = '#5a3a1f'; [[-4, -30], [3, -24], [-2, -19], [5, -32]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 1.7, 0, TAU); c.fill(); }); c.strokeStyle = '#e8dcc0'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, -38, 5, 0.3, Math.PI - 0.3); c.stroke(); }
      if (O.plaid) { c.strokeStyle = 'rgba(47,79,138,0.7)'; c.lineWidth = 1.5; for (let q = -6; q <= 6; q += 4) { c.beginPath(); c.moveTo(q, -36); c.lineTo(q, -15); c.stroke(); } for (let q = -33; q < -15; q += 5) { c.beginPath(); c.moveTo(-8, q); c.lineTo(8, q); c.stroke(); } c.fillStyle = '#7a5230'; c.beginPath(); c.moveTo(-9, -37); c.lineTo(-2, -37); c.lineTo(-10, -18); c.fill(); }
      if (age === 3) { c.strokeStyle = O.trim; c.lineWidth = 3; c.beginPath(); c.moveTo(-8, -35); c.lineTo(8, -18); c.stroke(); }
      if (O.mail) { c.fillStyle = 'rgba(0,0,0,0.18)'; for (let yy = -35; yy < -15; yy += 3) for (let xx = -7 + (yy % 2); xx < 8; xx += 3) c.fillRect(xx, yy, 1.2, 1.2); c.fillStyle = '#f4f1e8'; rr(c, -5, -34, 10, 18, 2); c.fill(); c.fillStyle = O.trim; c.fillRect(-1.5, -33, 3, 16); c.fillRect(-4.5, -28, 9, 3); }
      if (age === 5) { c.fillStyle = O.trim; [-6, 6].forEach(xx => { c.beginPath(); c.arc(xx, -35, 3.5, 0, TAU); c.fill(); }); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, -37, 6, 2, 0, 0, TAU); c.fill(); }
      if (age === 6) { c.fillStyle = '#5a4a40'; c.fillRect(-1, -36, 2, 20); c.fillStyle = O.trim; [-30, -25, -20].forEach(yy => { c.beginPath(); c.arc(3, yy, 1, 0, TAU); c.fill(); }); if (fem) { c.fillStyle = '#e8e0d0'; rr(c, -5, -28, 10, 15, 2); c.fill(); } }
      if (O.camo) { c.fillStyle = '#3e4a28'; [[-5, -31, 4], [3, -24, 3.5], [-2, -20, 3]].forEach(([a, b, r]) => { c.beginPath(); c.ellipse(a, b, r, r * 0.6, 0.5, 0, TAU); c.fill(); }); c.fillStyle = '#2f3320'; c.fillRect(-7, -32, 4, 5); c.fillRect(3, -32, 4, 5); }
      if (O.neo) { // Zickzack-Borte, Zahnkette
        c.strokeStyle = O.trim; c.lineWidth = 1.4; c.beginPath(); for (let q = 0; q <= 8; q++) c.lineTo(-8 + q * 2, -27 + (q % 2) * 2.4); c.stroke(); c.beginPath(); for (let q = 0; q <= 8; q++) c.lineTo(-8 + q * 2, -23 + (q % 2) * 2.4); c.stroke();
        c.strokeStyle = '#6b4a2a'; c.lineWidth = 0.7; c.beginPath(); c.arc(0, -38, 5.5, 0.35, Math.PI - 0.35); c.stroke(); c.fillStyle = '#f4ecd6'; [-3.5, 0, 3.5].forEach((xx, q) => { c.beginPath(); c.moveTo(xx - 1, -33.6 + Math.abs(xx) * -0.3); c.lineTo(xx, -30.5 + (q === 1 ? 0.8 : 0)); c.lineTo(xx + 1, -33.6 + Math.abs(xx) * -0.3); c.fill(); });
      }
      if (O.viking) { // Umhang über der Schulter, Fibel, geflochtene Borte am Saum
        c.fillStyle = '#2f4f7a'; c.beginPath(); c.moveTo(-9, -37); c.lineTo(-1, -37); c.lineTo(-11, -14); c.lineTo(-12, -30); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 0.8; c.stroke();
        c.fillStyle = '#e0b84a'; c.beginPath(); c.arc(-2, -35, 2.2, 0, TAU); c.fill(); c.fillStyle = '#9a6a1a'; c.beginPath(); c.arc(-2, -35, 0.9, 0, TAU); c.fill();
        c.strokeStyle = O.trim; c.lineWidth = 1.2; c.beginPath(); for (let q = 0; q <= 9; q++) c.lineTo(-8 + q * 1.8, -16.5 + (q % 2) * 1.2); c.stroke();
      }
      if (O.stripes) { // Ringelhemd, rotes Halstuch
        c.save(); torso(); c.clip(); c.fillStyle = '#2a3a6c'; for (let yy = -35; yy < -14; yy += 4) c.fillRect(-12, yy, 24, 1.8); c.restore();
        c.fillStyle = O.trim; c.beginPath(); c.moveTo(-5, -37); c.lineTo(5, -37); c.lineTo(1, -30); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0, -33); c.lineTo(-2, -27); c.lineTo(1.5, -28); c.closePath(); c.fill();
      }
      if (O.suit) { // Overall: Reißverschluss, Abzeichen, Namensschild, Reflexstreifen
        c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0.5, -36); c.lineTo(0.5, -16); c.stroke();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(-4.5, -29, 3.3, 0, TAU); c.fill(); c.fillStyle = '#2a4a9a'; c.beginPath(); c.arc(-4.5, -29, 2.5, 0, TAU); c.fill(); star(-4.5, -29, 1.4, 0, '#fff');
        c.fillStyle = '#f4f4f4'; c.fillRect(2.5, -31, 5, 2); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(-9, -22, 18, 1.4);
      }
      if (age === 8) { c.fillStyle = O.trim; c.fillRect(-4, -31, 8, 3); c.fillStyle = 'rgba(75,227,255,0.5)'; c.fillRect(-8, -22, 16, 1.5); c.fillStyle = '#3b3190'; rr(c, -12, -36, 5, 16, 2); c.fill(); }
      if (O.belt) { c.fillStyle = O.belt; c.fillRect(-9, -19, 18, 2.6); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-9, -16.9, 18, 0.6); c.fillStyle = '#e8c15a'; rr(c, 1.5, -19.6, 4, 3.8, 0.8); c.fill(); c.fillStyle = O.belt; c.fillRect(2.6, -18.6, 1.8, 1.8); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(1.9, -19.3, 1, 0.8); }
      // Ausschnitt mit Besatz und Schulternaht
      c.strokeStyle = O.trim; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-4, -37); c.quadraticCurveTo(0, -33, 4, -37); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-8, -33); c.quadraticCurveTo(-6, -35.5, -5, -37); c.moveTo(8, -33); c.quadraticCurveTo(6, -35.5, 5, -37); c.stroke();
      // Hals mit Schatten und Kragen
      const hy = -45, hr = kid ? 9 : 8;
      c.fillStyle = skinCol; rr(c, -2.6, hy + 4, 5.2, 6, 1.5); c.fill(); c.fillStyle = 'rgba(120,60,30,0.25)'; c.fillRect(-2.6, hy + 6.5, 5.2, 2);
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(0, -37, 5.5, 1.6, 0, 0, Math.PI); c.fill();
      // Kopf: Kontur, Schattierung, Ohr, Nase, Augen mit Glanzpunkt, Brauen, Wangen
      c.fillStyle = 'rgba(30,20,15,0.45)'; c.beginPath(); c.arc(0, hy, hr + 0.8, 0, TAU); c.fill();
      const fg = c.createRadialGradient(-2.5, hy - 3, 1, 0, hy, hr * 1.2); fg.addColorStop(0, skinCol); fg.addColorStop(0.75, skinCol); fg.addColorStop(1, 'rgba(170,100,60,0.9)');
      c.fillStyle = skinCol; c.beginPath(); c.arc(0, hy, hr, 0, TAU); c.fill(); c.fillStyle = fg; c.beginPath(); c.arc(0, hy, hr, 0, TAU); c.fill();
      c.fillStyle = skinCol; c.beginPath(); c.moveTo(hr - 1, hy - 1.5); c.quadraticCurveTo(hr + 2.6, hy + 0.5, hr - 0.6, hy + 2); c.fill(); // Nase
      c.strokeStyle = 'rgba(150,80,50,0.5)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(hr + 0.8, hy + 0.9); c.quadraticCurveTo(hr - 0.4, hy + 1.6, hr - 1, hy + 1.2); c.stroke();
      c.fillStyle = skinCol; c.beginPath(); c.ellipse(-2.4, hy + 1, 2, 2.6, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(160,90,60,0.55)'; c.beginPath(); c.ellipse(-2.2, hy + 1.1, 1, 1.5, 0, 0, TAU); c.fill(); // Ohr
      c.fillStyle = 'rgba(255,110,110,0.22)'; c.beginPath(); c.arc(3.6, hy + 2.2, 2, 0, TAU); c.fill();
      const blink = (t * 0.27 + age * 0.13) % 1 < 0.03 || blast > 0.45;
      if (blink && blast > 0.45) { c.strokeStyle = '#2a1a10'; c.lineWidth = 1; c.beginPath(); c.moveTo(2, hy - 2.2); c.lineTo(4, hy - 0.8); c.lineTo(5.6, hy - 2.2); c.stroke(); } // zusammengekniffen
      else if (blink) { c.strokeStyle = '#2a1a10'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(2, hy - 1); c.lineTo(5, hy - 1); c.stroke(); }
      else { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(3.6, hy - 1.1, 1.8, 2.1, 0, 0, TAU); c.fill(); c.fillStyle = age === 8 ? '#2f8fb8' : '#5a3a1f'; c.beginPath(); c.arc(4.2 + 0.4 * k, hy - 0.9, 1.25, 0, TAU); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(4.4 + 0.4 * k, hy - 0.9, 0.65, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(3.8, hy - 1.7, 0.45, 0, TAU); c.fill(); }
      c.strokeStyle = 'rgba(60,30,10,0.85)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(1.5, hy - 3.8); c.quadraticCurveTo(3.4, hy - 4.8 + k * 0.6, 5.4, hy - 4.2 + k * 0.8); c.stroke();
      c.strokeStyle = '#8a3a2a'; c.beginPath(); if (k > 0.3) c.arc(4, hy + 3.2, 1.6, 0, TAU); else c.arc(3.5, hy + 2.2, 2, 0.2, Math.PI - 0.6); c.stroke();
      if (fem) { c.fillStyle = 'rgba(255,120,120,0.35)'; c.beginPath(); c.arc(4, hy + 1.5, 1.8, 0, TAU); c.fill(); c.strokeStyle = '#222'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(4, hy - 2); c.lineTo(5.6, hy - 2.8); c.stroke(); }
      if (!fem && !kid && age === 10) { c.fillStyle = O.hair; c.beginPath(); c.moveTo(-3, hy + 1); c.quadraticCurveTo(1, hy + 15, 7.5, hy + 3); c.lineTo(6, hy + 1); c.quadraticCurveTo(2, hy + 5, -2, hy + 1); c.fill(); c.strokeStyle = '#e0b84a'; c.lineWidth = 1; c.beginPath(); c.moveTo(2, hy + 9); c.lineTo(4, hy + 8.4); c.stroke(); } // Flechtbart
      if (!fem && !kid && age === 11) { c.strokeStyle = O.hair; c.lineWidth = 1.4; c.beginPath(); c.moveTo(2.4, hy + 2.6); c.quadraticCurveTo(4.5, hy + 1.6, 7, hy + 3); c.stroke(); } // Schnurrbart
      if (!fem && !kid && [0, 2, 4, 9].includes(age)) { c.fillStyle = O.hair; c.beginPath(); c.moveTo(-3, hy + 2); c.quadraticCurveTo(2, hy + 11, 7, hy + 3); c.lineTo(6, hy + 1); c.quadraticCurveTo(2, hy + 5, -2, hy + 1); c.fill(); }
      // Haare vorne / Kopfbedeckung mit feiner Kontur
      c.save(); c.shadowColor = 'rgba(20,10,5,0.6)'; c.shadowBlur = 1.8; hat(age, hy, O, fem, kid); c.restore();
      c.save(); c.beginPath(); c.arc(0, hy, hr + 3, Math.PI * 1.1, Math.PI * 1.6); c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 1.2; c.stroke(); c.restore(); // Glanz auf Haar/Helm
      if (cheer) { // Siegerkrone
        c.save(); c.translate(0, hy - 10); c.rotate(-0.1); c.fillStyle = '#ffd23f'; c.strokeStyle = '#b8860b'; c.lineWidth = 0.8;
        c.beginPath(); c.moveTo(-8, 0); c.lineTo(-8, -9); c.lineTo(-4, -4); c.lineTo(0, -11); c.lineTo(4, -4); c.lineTo(8, -9); c.lineTo(8, 0); c.closePath(); c.fill(); c.stroke();
        [['#e2473b', -4], ['#4be3ff', 0], ['#5ee07a', 4]].forEach(([cl, xx]) => { c.fillStyle = cl; c.beginPath(); c.arc(xx, -2, 1.3, 0, TAU); c.fill(); });
        const sp = (t * 1.2) % 2.4; if (sp < 1) { c.fillStyle = `rgba(255,255,255,${1 - sp})`; c.beginPath(); c.arc(0, -11, 1 + sp * 2, 0, TAU); c.fill(); }
        c.restore();
      }
      c.restore();
      // Arme: hinterer Arm hält mit, vorderer zieht/drückt
      const sx = 3 + Math.sin(lean) * 16, sy = -31 + (1 - Math.cos(lean)) * 16 + cr;
      let hx = 12, hy2 = -22, tool = null;
      if (cheer) { hx = 14 + Math.sin(t * 8) * 3; hy2 = -62 + Math.cos(t * 8) * 2; }
      else if (type === 'sling') { hx = 18 + 2 * aim - 6 * k; hy2 = -36 - 3 * aim - 4 * k; }
      else if (type === 'rope') { hx = 14 + 2 * aim - 12 * k; hy2 = -24 + 2 * k; tool = 'rope'; }
      else if (type === 'torch') { hx = 10 + 4 * aim + 8 * k; hy2 = -28 + 2 * k; tool = 'torch'; }
      else if (type === 'lever') { const la = -0.3 + 0.9 * k; hx = 17 + Math.sin(la) * 26; hy2 = -6 - Math.cos(la) * 26; tool = 'lever'; }
      else { hx = 18 + 1 * aim; hy2 = -36 + 5 * k - 3 * aim * (1 - k); }
      if (!cheer) { hx += trem; hy2 += trem * 0.6 + cr; }
      if (tool === 'lever') { const la = -0.3 + 0.9 * k; c.strokeStyle = '#8f8a80'; c.lineWidth = 3; c.beginPath(); c.moveTo(17, -6); c.lineTo(17 + Math.sin(la) * 28, -6 - Math.cos(la) * 28); c.stroke(); c.fillStyle = '#c0392b'; c.beginPath(); c.arc(17 + Math.sin(la) * 28, -6 - Math.cos(la) * 28, 3, 0, TAU); c.fill(); }
      if (tool === 'rope') { // Zugleine zur Kanone
        c.strokeStyle = '#d9c9a0'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(hx, hy2); const tx = 24, ty = -12; c.quadraticCurveTo((hx + tx) / 2, Math.max(hy2, ty) + 6 * (1 - k) * (1 - aim), tx, ty); c.stroke();
      }
      const sleeve = age === 8 ? O.top : age === 0 || age === 3 ? skinCol : O.top;
      const glove = age === 8 || age === 12, handCol = age === 8 ? '#c4ccd9' : age === 12 ? '#ececec' : skinCol;
      if (cheer) { const [bx, by] = arm(sx - 6, sy, -12 - Math.sin(t * 8 + 1) * 3, -62 + Math.cos(t * 8 + 1) * 2, sleeve, 4, 1); hand(bx, by, handCol, glove); }
      else { const fl = (type === 'torch' || type === 'push' || type === 'lever') ? Math.min(1, blast * 1.6) : 0, bhx = (hx - 4) * (1 - fl) + 7 * fl, bhy = (hy2 + 2) * (1 - fl) + (-50 + cr) * fl; const [bx, by] = arm(sx - 3, sy, bhx, bhy, sleeve, 4, -1); hand(bx, by, handCol, glove); }
      const [ax, ay] = arm(sx, sy, hx, hy2, sleeve, 4, -1);
      hand(ax, ay, handCol, glove);
      if (tool === 'torch') { // Luntenstock mit glühender Spitze
        c.strokeStyle = '#6b4423'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(ax - 4, ay + 4); c.lineTo(ax + 12, ay - 6); c.stroke();
        const fl = 0.7 + 0.3 * Math.sin(t * 25); c.fillStyle = `rgba(255,160,40,${fl})`; c.beginPath(); c.arc(ax + 13, ay - 7, 3 + k * 2, 0, TAU); c.fill(); c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(ax + 13, ay - 7, 1.4, 0, TAU); c.fill();
      }
      c.restore();
    }
    function hat(age, hy, O, fem, kid) {
      const y = hy - 2;
      switch (age) {
        case 0:
          c.fillStyle = O.hair; c.beginPath(); c.arc(-1, y, 8.6, Math.PI * 0.95, Math.PI * 2.05); c.fill(); for (let q = 0; q < 4; q++) { c.beginPath(); c.moveTo(-8 + q * 4, y - 5); c.lineTo(-6 + q * 4, y - 11 - (q % 2) * 2); c.lineTo(-4 + q * 4, y - 5); c.fill(); }
          if (fem) { c.fillStyle = '#efe6d0'; c.fillRect(-7, y - 6, 6, 2); } else if (!kid) c.fillRect(-9, y, 4, 9);
          break;
        case 1:
          if (fem) { c.fillStyle = O.hair; c.beginPath(); c.arc(0, y, 8.6, Math.PI, 0); c.fill(); c.fillStyle = O.trim; c.fillRect(-8.5, y - 1, 17, 2.2); }
          else { c.fillStyle = O.trim; c.beginPath(); c.moveTo(-9, y + 1); c.lineTo(0, y - (kid ? 11 : 15)); c.lineTo(9, y + 1); c.fill(); c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(-9, y - 1, 18, 2); }
          break;
        case 2:
          if (fem) { c.fillStyle = O.hair; c.beginPath(); c.arc(0, y, 8.8, Math.PI, 0); c.fill(); c.strokeStyle = O.hair; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, y + 2); c.quadraticCurveTo(-10, y + 12, -6, y + 18); c.stroke(); c.fillStyle = '#c9a46a'; c.beginPath(); c.arc(0, y + 12, 3, 0, Math.PI); c.fill(); }
          else { c.fillStyle = '#6d7078'; c.beginPath(); c.arc(0, y - 1, 9, Math.PI, 0); c.fill(); c.fillRect(1, y - 1, 2, 7); c.fillStyle = '#a0a4ac'; c.fillRect(-1, y - 11, 2, 4); }
          break;
        case 3:
          c.fillStyle = O.hair; c.beginPath(); c.arc(0, y, 8.4, Math.PI * 1.05, Math.PI * 1.95); c.fill();
          if (fem) { c.beginPath(); c.arc(-6, y - 5, 4, 0, TAU); c.fill(); c.fillStyle = O.trim; c.fillRect(-9, y - 6, 4, 1.5); }
          else { c.strokeStyle = '#4f8a3a'; c.lineWidth = 3; c.beginPath(); c.arc(0, y + 1, 8.5, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); c.fillStyle = '#6aa84f'; [-6, -2, 2, 6].forEach(xx => { c.beginPath(); c.ellipse(xx, y - 6 + Math.abs(xx) * 0.3, 2, 1, xx * 0.1, 0, TAU); c.fill(); }); }
          break;
        case 4:
          if (fem) { c.fillStyle = '#f4f1e8'; c.beginPath(); c.arc(0, y, 9.5, Math.PI, 0); c.fill(); c.fillRect(-10, y, 5, 14); c.fillStyle = '#2f6fb2'; c.fillRect(-9.5, y - 2, 19, 2); }
          else if (kid) { c.fillStyle = '#c0392b'; c.beginPath(); c.ellipse(0, y - 4, 9, 4, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-5, y - 7, 1.8, 0, TAU); c.fill(); }
          else { c.fillStyle = '#a7adb7'; rr(c, -9, y - 9, 18, 14, 4); c.fill(); c.fillStyle = '#222'; c.fillRect(0, y - 2, 9, 2); c.fillStyle = O.trim; c.beginPath(); c.ellipse(-2, y - 13, 3, 6, -0.4, 0, TAU); c.fill(); }
          break;
        case 5:
          c.fillStyle = '#2b2240'; c.beginPath(); c.ellipse(0, y - 5, kid ? 9 : 11, 4, 0, 0, TAU); c.fill(); c.fillRect(-6, y - 10, 12, 5);
          c.strokeStyle = fem ? '#ff9ac9' : '#f2f2f2'; c.lineWidth = 2; c.beginPath(); c.moveTo(-4, y - 8); c.quadraticCurveTo(-14, y - 18, -16, y - 10); c.stroke();
          if (fem) { c.fillStyle = O.hair; c.beginPath(); c.arc(-7, y + 3, 4, 0, TAU); c.fill(); }
          break;
        case 6:
          if (fem) { c.fillStyle = '#7a5a4a'; c.beginPath(); c.arc(0, y - 1, 9.5, Math.PI * 0.85, Math.PI * 2.1); c.fill(); c.strokeStyle = '#c98a3e'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(6, y + 1); c.lineTo(4, y + 8); c.stroke(); }
          else if (kid) { c.fillStyle = '#5a5048'; c.beginPath(); c.arc(0, y - 2, 9, Math.PI, 0); c.fill(); c.fillRect(0, y - 3, 12, 2.5); }
          else { c.fillStyle = '#1b1a19'; c.fillRect(-7, y - 19, 14, 14); c.fillRect(-11, y - 6, 22, 3); c.fillStyle = '#8a3a2a'; c.fillRect(-7, y - 9, 14, 2); }
          c.fillStyle = '#c98a3e'; c.beginPath(); c.arc(3, y + 1, 3, 0, TAU); c.fill(); c.fillStyle = '#9fe0ff'; c.beginPath(); c.arc(3, y + 1, 1.8, 0, TAU); c.fill();
          break;
        case 7:
          if (fem) { c.fillStyle = O.hair; c.beginPath(); c.moveTo(-7, y + 1); c.quadraticCurveTo(-15, y + 4, -12, y + 12); c.lineTo(-8, y + 4); c.fill(); }
          c.fillStyle = kid ? '#3e4a28' : '#4a5530'; c.beginPath(); c.arc(0, y - 1, kid ? 9 : 10, Math.PI, 0); c.fill(); c.fillRect(kid ? 0 : -11, y - 2, kid ? 12 : 22, 3);
          if (!kid) { c.strokeStyle = '#2f3320'; c.lineWidth = 1; c.beginPath(); c.moveTo(-8, y - 4); c.lineTo(8, y - 6); c.stroke(); }
          break;
        case 8:
          c.strokeStyle = '#c4ccd9'; c.lineWidth = 3; c.beginPath(); c.arc(0, y + 2, 11, 0, TAU); c.stroke();
          c.fillStyle = 'rgba(75,227,255,0.35)'; c.beginPath(); c.arc(2, y + 2, 7.5, -1.3, 1.3); c.fill();
          if (fem) { c.fillStyle = O.hair; c.beginPath(); c.arc(-3, y - 4, 4, 0, TAU); c.fill(); }
          c.fillStyle = '#ff5ad9'; c.beginPath(); c.arc(-1, y - 9, 1.5, 0, TAU); c.fill(); c.strokeStyle = '#c4ccd9'; c.lineWidth = 1; c.beginPath(); c.moveTo(-1, y - 9); c.lineTo(-3, y - 15); c.stroke();
          break;
        case 9: // Jungsteinzeit: Lederstirnband mit Feder, Frau mit Dutt und Knochennadel
          c.fillStyle = O.hair; c.beginPath(); c.arc(0, y, 8.7, Math.PI * 0.98, Math.PI * 2.02); c.fill();
          if (fem) { c.beginPath(); c.arc(-7, y - 5, 4.2, 0, TAU); c.fill(); c.strokeStyle = '#f4ecd6'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-12, y - 8); c.lineTo(-3, y - 3); c.stroke(); }
          else if (kid) { for (let q = 0; q < 4; q++) { c.beginPath(); c.moveTo(-7 + q * 4, y - 6); c.lineTo(-6 + q * 4, y - 10 - (q % 2)); c.lineTo(-3 + q * 4, y - 6); c.fill(); } }
          else { c.fillRect(-9, y, 3.5, 8); }
          c.fillStyle = '#8a5a32'; c.fillRect(-8.6, y - 3, 17.2, 2.4); c.fillStyle = O.trim; c.fillRect(-2, y - 3, 2, 2.4);
          if (!fem) { c.save(); c.translate(-6, y - 3); c.rotate(-0.5); c.fillStyle = '#f4f1e8'; c.beginPath(); c.ellipse(0, -6, 1.8, 6, 0, 0, TAU); c.fill(); c.fillStyle = '#3b2b1a'; c.fillRect(-1.8, -11, 3.6, 2); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -12); c.stroke(); c.restore(); }
          break;
        case 10: // Wikinger: Nasalhelm, Frau mit blonden Zöpfen und Stirnband, Kind mit Wollmütze
          if (fem) { c.fillStyle = O.hair; c.beginPath(); c.arc(0, y, 8.8, Math.PI, 0); c.fill(); c.strokeStyle = O.hair; c.lineWidth = 3.2; c.beginPath(); c.moveTo(-6, y + 1); c.quadraticCurveTo(-9, y + 10, -7, y + 19); c.stroke(); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 0.6; for (let q = 0; q < 5; q++) { c.beginPath(); c.moveTo(-9, y + 4 + q * 3); c.lineTo(-6, y + 6 + q * 3); c.stroke(); } c.fillStyle = '#2f4f7a'; c.fillRect(-8.6, y - 3, 17.2, 2.2); c.fillStyle = O.trim; [-5, 0, 5].forEach(xx => c.fillRect(xx - 0.6, y - 2.8, 1.2, 1.8)); }
          else if (kid) { c.fillStyle = '#b8382a'; c.beginPath(); c.arc(0, y - 1, 9, Math.PI, 0); c.fill(); c.fillStyle = '#f0e6cc'; c.fillRect(-9, y - 2, 18, 2.5); c.beginPath(); c.arc(0, y - 10, 2.2, 0, TAU); c.fill(); }
          else { c.fillStyle = '#7d838c'; c.beginPath(); c.moveTo(-9.4, y + 1); c.quadraticCurveTo(-9, y - 12, 0, y - 14); c.quadraticCurveTo(9, y - 12, 9.4, y + 1); c.closePath(); c.fill(); c.fillStyle = '#5d636c'; c.fillRect(-9.4, y - 1, 18.8, 2.6); c.fillRect(-0.8, y - 13, 1.6, 12); c.fillRect(5, y - 1, 2.2, 7); c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(-3.5, y - 8, 1.6, 4, 0.4, 0, TAU); c.fill(); }
          break;
        case 11: // Seefahrer: Dreispitz mit Goldborte, Frau mit rotem Kopftuch, Kind mit Matrosenmütze
          if (fem) { c.fillStyle = O.hair; c.beginPath(); c.arc(-6, y + 4, 4, 0, TAU); c.fill(); c.fillStyle = O.trim; c.beginPath(); c.arc(0, y - 1, 9, Math.PI, 0); c.fill(); c.beginPath(); c.moveTo(-8, y - 1); c.lineTo(-14, y + 3); c.lineTo(-12, y - 3); c.fill(); c.fillStyle = 'rgba(255,255,255,0.6)'; [-4, 0, 4].forEach(xx => { c.beginPath(); c.arc(xx, y - 4, 0.9, 0, TAU); c.fill(); }); }
          else if (kid) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, y - 4, 9.5, 3.6, 0, 0, TAU); c.fill(); c.fillStyle = '#2a3a6c'; c.fillRect(-8, y - 3, 16, 2.4); c.fillStyle = '#c0392b'; c.beginPath(); c.arc(0, y - 7.6, 1.6, 0, TAU); c.fill(); }
          else { c.fillStyle = '#1e1a18'; c.beginPath(); c.moveTo(-13, y - 2); c.quadraticCurveTo(0, y - 18, 13, y - 2); c.quadraticCurveTo(0, y - 6, -13, y - 2); c.fill(); c.strokeStyle = '#e0b84a'; c.lineWidth = 1; c.beginPath(); c.moveTo(-12.4, y - 2.4); c.quadraticCurveTo(0, y - 16.6, 12.4, y - 2.4); c.stroke(); c.fillStyle = '#e0b84a'; c.beginPath(); c.arc(4, y - 9, 1.4, 0, TAU); c.fill(); c.fillStyle = O.hair; c.fillRect(-9, y + 1, 3, 5); }
          break;
        case 12: // Raumfahrt: weißer Helm mit Goldvisier, Frau mit Headset, Kind mit Schirmmütze
          if (fem) { c.fillStyle = O.hair; c.beginPath(); c.arc(0, y, 8.8, Math.PI, 0); c.fill(); c.beginPath(); c.arc(-7, y + 3, 4.2, 0, TAU); c.fill(); c.strokeStyle = '#3a3f4a'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, y + 1, 9.2, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); c.fillStyle = '#3a3f4a'; c.beginPath(); c.arc(-1, y + 2, 2.6, 0, TAU); c.fill(); c.strokeStyle = '#3a3f4a'; c.lineWidth = 1; c.beginPath(); c.moveTo(-1, y + 3); c.quadraticCurveTo(2, y + 9, 6, y + 7.5); c.stroke(); c.fillStyle = '#e8762c'; c.beginPath(); c.arc(6, y + 7.5, 1.2, 0, TAU); c.fill(); }
          else if (kid) { c.fillStyle = '#e8762c'; c.beginPath(); c.arc(0, y - 1, 9, Math.PI, 0); c.fill(); c.fillRect(0, y - 2.4, 12, 2.6); c.fillStyle = '#fff'; c.beginPath(); c.arc(-1, y - 5, 2.2, 0, TAU); c.fill(); star(-1, y - 5, 1.3, 0, '#2a4a9a'); }
          else { c.fillStyle = '#f2f4f7'; c.beginPath(); c.arc(0, y + 1, 11, Math.PI * 0.92, Math.PI * 2.08); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 0.8; c.stroke(); const vg = c.createLinearGradient(0, y - 6, 10, y + 6); vg.addColorStop(0, '#ffe7a0'); vg.addColorStop(1, '#c98a1e'); c.fillStyle = vg; c.beginPath(); c.ellipse(4.5, y + 0.5, 6, 5, 0, -1.6, 1.6); c.fill(); c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(5.5, y - 2.4, 1.6, 0.8, -0.3, 0, TAU); c.fill(); c.fillStyle = '#e8762c'; c.fillRect(-10, y - 1, 3, 4); }
          break;
      }
    }
    // Vorschau für die Skin-Auswahl (eigenes Canvas)
    function previewPlayer(cv, age, skin, tint) {
      const keep = c, d = 2; cv.width = 84 * d; cv.height = 96 * d;
      c = cv.getContext('2d'); c.setTransform(d * 1.45, 0, 0, d * 1.45, 0, 0);
      const g = c.createLinearGradient(0, 0, 0, 66); g.addColorStop(0, THEME[BV(age)].sky[0]); g.addColorStop(1, THEME[BV(age)].sky[1]); c.fillStyle = g; c.fillRect(0, 0, 58, 66);
      c.fillStyle = THEME[BV(age)].ground; c.fillRect(0, 58, 58, 8);
      drawPlayer({ time: 0, big: false, tints: tint ? { [age]: tint } : null }, 26, 58, age, 0.3, 'idle', skin, 0);
      c = keep;
    }

    // ---------- Kanone je Zeitalter: jedes Upgrade verändert sie sichtbar ----------
    // Schusskraft → längeres, dickeres Rohr aus edlerem Material · Wucht → andere Munition (Stapel neben der Kanone)
    // alle 4 Upgrades → neues Gestell (Holzpodest, Dreibein, goldene Drehscheibe)
    const MUZ = [[0, -38, 0], [0, -16, 34], [0, -22, 40], [0, -18, 38], [0, -46, 42], [0, -16, 42], [0, -18, 46], [0, -16, 56], [0, -18, 58], [0, -20, 44], [0, -24, 48], [0, -18, 50], [0, -22, 60]];
    const LIFT = [0, 5, 9, 12];
    const curOf = cur => cur || { kraft: 0, wucht: 0, ziel: 0, gluck: 0 };
    const standTier = cur => { cur = curOf(cur); return Math.min(3, Math.floor((cur.kraft + cur.wucht + cur.ziel + cur.gluck) / 4)); };
    const lenF = cur => 1 + 0.14 * curOf(cur).kraft;
    // Rohr-Material je Schusskraft-Stufe: [Rohr, Bänder]
    const BAR_MAT = [null, ['#7d8590', '#c9a46a'], ['#5d6a78', '#e0b04a'], ['#d9a93a', '#fff1a8']];
    function drawStand(age, tier, t) {
      if (!tier) return;
      const early = age <= 4, wood = early ? '#7a5230' : '#4a4f57', wood2 = early ? '#5a3a1f' : '#2f3338', h = LIFT[tier];
      if (tier >= 2) { // Dreibein / Stützen
        c.strokeStyle = wood2; c.lineWidth = 4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-20, 0); c.lineTo(-8, -h); c.moveTo(20, 0); c.lineTo(8, -h); c.moveTo(0, 0); c.lineTo(0, -h); c.stroke();
        c.fillStyle = wood2; [-20, 20].forEach(x => { rr(c, x - 4, -3, 8, 3, 1); c.fill(); });
      }
      c.fillStyle = tier === 3 ? '#c99a2e' : wood; rr(c, -24, -h - 4, 48, tier >= 2 ? 6 : h + 4, 3); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(-22, -h - 3, 44, 1.5);
      if (tier === 1) { c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; for (let x = -16; x < 24; x += 12) { c.beginPath(); c.moveTo(x, -h - 3); c.lineTo(x, 0); c.stroke(); } }
      if (tier === 3) { // goldene Drehscheibe mit Edelsteinen
        c.fillStyle = '#ffe07a'; c.fillRect(-24, -h - 4, 48, 1.5);
        ['#e2473b', '#4be3ff', '#5ee07a'].forEach((col, k) => { c.fillStyle = col; c.beginPath(); c.arc(-14 + k * 14, -h - 1, 2, 0, TAU); c.fill(); });
        c.fillStyle = `rgba(255,240,170,${0.35 + 0.3 * Math.sin(t * 4)})`; c.beginPath(); c.arc(-14 + (Math.floor(t * 1.5) % 3) * 14, -h - 1, 3.2, 0, TAU); c.fill();
      }
    }
    // Munitionsstapel neben der Kanone: zeigt die aktuelle Munition (ändert sich mit Wucht)
    function drawAmmoPile(age, wucht, t) {
      const n = [2, 3, 3, 4][wucht];
      for (let k = 0; k < n; k++) { const row = k >= (n > 3 ? 3 : n) ? 1 : 0, col = row ? k - 3 : k; if (pileSkin && pileSkin !== 'std') drawBallSkin(pileSkin, 33 + col * 8 + row * 4, -4 - row * 7, 0.6, 0, t * 0, 4); else drawBall(age, wucht, 33 + col * 8 + row * 4, -4 - row * 7, 0.6, 0, t, 0.75); }
    }
    function drawCannon(v, x, gy, age, ang, recoil, cur) {
      cur = curOf(cur);
      const a = -ang * Math.PI / 180, kf = lenF(cur), wf = 1 + 0.1 * cur.kraft, tier = standTier(cur), mat = BAR_MAT[cur.kraft];
      c.save(); c.translate(x, gy);
      drawAmmoPile(BV(age), cur.wucht, v.time);
      if (recoil > 0) { const kk = recoil * recoil; c.translate(-kk * 3.5, 0); c.rotate(-kk * 0.05 * (age === 0 ? 0.3 : 1)); } // ganze Kanone ruckt zurück und kippt leicht
      drawStand(BV(age), tier, v.time);
      c.translate(0, -LIFT[tier]);
      const barrel = (len, wid, col, pivotY, tip) => {
        len *= kf; wid *= wf;
        c.save(); c.translate(0, pivotY); c.rotate(a); c.translate(-recoil * 6, 0);
        c.fillStyle = mat && BV(age) >= 5 && age !== 9 ? mat[0] : col; rr(c, -8, -wid / 2, len, wid, wid / 2.5); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(-4, -wid / 2 + 1.5, len - 10, Math.max(1, wid * 0.15));
        if (tip) { c.fillStyle = cur.kraft >= 3 ? '#ffd23f' : tip; c.fillRect(len - 12, -wid / 2 - 1, 5, wid + 2); }
        if (mat) for (let k = 0; k < cur.kraft; k++) { c.fillStyle = mat[1]; c.fillRect(len * (0.18 + k * 0.2), -wid / 2 - 1.5, 3, wid + 3); }
        if (cur.kraft >= 3) { c.fillStyle = `rgba(255,230,120,${0.35 + 0.25 * Math.sin(v.time * 5)})`; c.beginPath(); c.arc(len - 8, 0, wid * 0.7, 0, TAU); c.fill(); }
        c.restore();
      };
      const wheel = (wx, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(wx, -r, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.5; for (let k = 0; k < 3; k++) { const an = k * Math.PI / 3; c.beginPath(); c.moveTo(wx - Math.cos(an) * r * 0.85, -r - Math.sin(an) * r * 0.85); c.lineTo(wx + Math.cos(an) * r * 0.85, -r + Math.sin(an) * r * 0.85); c.stroke(); } c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.arc(wx, -r, r * 0.3, 0, TAU); c.fill(); };
      switch (age) {
        case 0: { // Steinschleuder: Astgabel + Band (Gabel wächst, Band wird dicker und bunter)
          const fh = 4 * cur.kraft;
          c.strokeStyle = ['#6b4423', '#7a4a20', '#5a3a1f', '#8a5a2b'][cur.kraft]; c.lineWidth = 6 + cur.kraft; c.lineCap = 'round';
          c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -22 - fh * 0.5); c.moveTo(0, -22 - fh * 0.5); c.lineTo(-8, -38 - fh); c.moveTo(0, -22 - fh * 0.5); c.lineTo(9, -38 - fh); c.stroke();
          if (cur.kraft >= 2) { c.strokeStyle = '#c9a46a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-3, -16); c.lineTo(3, -12); c.moveTo(-3, -12); c.lineTo(3, -8); c.stroke(); }
          const pull = 10 + recoil * -8;
          const px = -Math.cos(-a) * pull, py = -38 - fh + Math.sin(-a) * pull;
          c.strokeStyle = ['#3b2b1a', '#8a3a2a', '#c94a3a', '#e0b04a'][cur.kraft]; c.lineWidth = 2 + cur.kraft * 0.7; c.beginPath(); c.moveTo(-8, -38 - fh); c.lineTo(px, py); c.lineTo(9, -38 - fh); c.stroke();
          c.fillStyle = '#5a3a1f'; c.beginPath(); c.arc(px, py, 3, 0, TAU); c.fill();
          break;
        }
        case 1: // Wurfarm auf Holzklotz
          c.fillStyle = '#7a5230'; rr(c, -16, -14, 32, 14, 3); c.fill(); c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(-16, -8, 32, 2);
          barrel(40, 7, '#c98a3e', -16, '#8a5a2b');
          break;
        case 2: // Balliste
          c.strokeStyle = '#5a3d1f'; c.lineWidth = 4; c.beginPath(); c.moveTo(-12, 0); c.lineTo(0, -20); c.lineTo(12, 0); c.stroke();
          barrel(46, 6, '#6b4423', -22, '#5d5f66');
          c.save(); c.translate(0, -22); c.rotate(a); c.strokeStyle = '#3b2b1a'; c.lineWidth = 3 + cur.kraft * 0.6; c.beginPath(); c.moveTo(22 * kf, -16 - cur.kraft * 2); c.quadraticCurveTo(30 * kf, 0, 22 * kf, 16 + cur.kraft * 2); c.stroke();
          c.strokeStyle = '#d9c9a0'; c.lineWidth = 1; c.beginPath(); c.moveTo(22 * kf, -16 - cur.kraft * 2); c.lineTo(-recoil * 6, 0); c.lineTo(22 * kf, 16 + cur.kraft * 2); c.stroke(); c.restore();
          break;
        case 3: // Onager
          c.fillStyle = '#8a5a2b'; c.fillRect(-22, -16, 44, 10); wheel(-14, 7, '#5a3d1f'); wheel(14, 7, '#5a3d1f');
          barrel(42, 6, '#a0703c', -18, null);
          c.save(); c.translate(0, -18); c.rotate(a); c.fillStyle = '#5a3d1f'; c.beginPath(); c.arc(36 * kf, -4, 6 + cur.kraft, 0, TAU); c.fill(); c.restore();
          break;
        case 4: // Tribok
          c.strokeStyle = '#6b4423'; c.lineWidth = 5; c.beginPath(); c.moveTo(-18, 0); c.lineTo(0, -46); c.lineTo(18, 0); c.moveTo(-12, -16); c.lineTo(12, -16); c.stroke();
          c.save(); c.translate(0, -46); c.rotate(a); c.translate(-recoil * 6, 0);
          c.fillStyle = '#8a5a2b'; c.fillRect(-20, -3, 62 * kf, 6); c.fillStyle = cur.kraft >= 2 ? '#3d3f45' : '#555'; c.fillRect(-26 - cur.kraft * 2, -2, 12 + cur.kraft * 4, 16 + cur.kraft * 3); c.restore();
          break;
        case 5: // Bronzekanone auf Lafette
          c.fillStyle = '#6b4423'; c.beginPath(); c.moveTo(-22, 0); c.lineTo(10, -14); c.lineTo(14, -6); c.lineTo(-18, 0); c.fill();
          barrel(48, 13, '#b8792f', -16, '#8f5a1f'); wheel(2, 11, '#4a2e14');
          break;
        case 6: // Dampfgeschütz
          c.fillStyle = '#3b3633'; rr(c, -24, -22, 22, 22, 4); c.fill(); c.fillRect(-20, -38, 6, 16); c.fillStyle = '#8f8a80'; c.fillRect(-24, -14, 22, 2);
          barrel(52, 14, '#26272b', -18, '#8f8a80'); wheel(-12, 9, '#1b1a19'); wheel(10, 9, '#1b1a19');
          c.fillStyle = 'rgba(220,220,220,0.5)'; c.beginPath(); c.arc(-17, -44 - Math.sin(v.time * 2) * 3, 5, 0, TAU); c.arc(-12, -52, 6, 0, TAU); c.fill();
          break;
        case 7: // Haubitze
          c.fillStyle = '#4a5530'; c.beginPath(); c.moveTo(-26, 0); c.lineTo(-4, -14); c.lineTo(24, 0); c.fill();
          barrel(62, 10, '#56633a', -16, '#3e4a28'); c.fillStyle = '#3e4a28'; c.fillRect(-4, -28, 6, 20); wheel(0, 10, '#222');
          break;
        // ---------- Runde 9 (Nico): eigene Kanonen der vier neuen Zeitalter ----------
        case 9: { // Speerschleuder: gebundenes Stangendreieck, gebogener Ast als Bogen, Speer mit Feuersteinspitze
          c.strokeStyle = '#6b4a2a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-16, 0); c.lineTo(2, -24); c.moveTo(16, 0); c.lineTo(-2, -24); c.stroke();
          c.strokeStyle = '#c9a46a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-3, -22); c.lineTo(3, -19); c.moveTo(-3, -19); c.lineTo(3, -22); c.stroke();
          c.fillStyle = '#8c8c86'; [[-17, 3.5], [17, 3]].forEach(([xx, r]) => { c.beginPath(); c.ellipse(xx, -2, r + 1, r, 0, 0, TAU); c.fill(); });
          barrel(42, 5, '#8a6a3a', -20, null);
          c.save(); c.translate(0, -20); c.rotate(a); c.translate(-recoil * 6, 0);
          const L = 42 * kf, bw = 15 + cur.kraft * 2;
          c.strokeStyle = '#5a3a1f'; c.lineWidth = 3 + cur.kraft * 0.5; c.beginPath(); c.moveTo(L * 0.45, -bw); c.quadraticCurveTo(L * 0.62, 0, L * 0.45, bw); c.stroke();
          c.strokeStyle = '#e8dcc0'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(L * 0.45, -bw); c.lineTo(-2 + recoil * 4, 0); c.lineTo(L * 0.45, bw); c.stroke();
          if (recoil < 0.3) { c.strokeStyle = '#a07a48'; c.lineWidth = 2; c.beginPath(); c.moveTo(-4, 0); c.lineTo(L + 4, 0); c.stroke();
            c.fillStyle = '#5d5f66'; c.beginPath(); c.moveTo(L + 3, -3); c.lineTo(L + 12, 0); c.lineTo(L + 3, 3); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(L + 4, -1.6); c.lineTo(L + 9, -0.2); c.lineTo(L + 4, 0); c.fill();
            c.fillStyle = cur.kraft >= 3 ? '#ffd23f' : '#c0392b'; [-1, 1].forEach(sg => { c.beginPath(); c.moveTo(-4, 0); c.lineTo(-10, sg * 4); c.lineTo(2, sg * 1); c.closePath(); c.fill(); }); }
          c.restore(); break;
        }
        case 10: { // Springald: Kufenschlitten, Holzkasten mit Eisenecken, zwei Torsionsarme, Drachenkopf
          c.fillStyle = '#4a2e14'; c.beginPath(); c.moveTo(-26, -3); c.lineTo(20, -3); c.quadraticCurveTo(28, -3, 28, -9); c.lineTo(25, -9); c.quadraticCurveTo(24, -6, 20, -6); c.lineTo(-26, -6); c.closePath(); c.fill();
          c.fillStyle = '#7a5230'; rr(c, -16, -28, 28, 22, 2); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; [-21, -14].forEach(yy => { c.beginPath(); c.moveTo(-16, yy); c.lineTo(12, yy); c.stroke(); });
          c.fillStyle = '#5d636c'; [[-16, -28], [8, -28], [-16, -10], [8, -10]].forEach(([xx, yy]) => c.fillRect(xx, yy, 4, 4));
          c.save(); c.translate(15, -24); c.fillStyle = '#6b4423'; c.fillRect(-2, 0, 4, 18); c.beginPath(); c.moveTo(-3, 2); c.quadraticCurveTo(-4, -10, 4, -12); c.lineTo(11, -9); c.lineTo(5, -6); c.lineTo(8, -3); c.lineTo(2, -3); c.lineTo(2, 2); c.closePath(); c.fill();
          c.fillStyle = '#e0b84a'; c.beginPath(); c.arc(3, -8, 1.2, 0, TAU); c.fill(); c.strokeStyle = '#3b2414'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-1, -9); c.lineTo(-5, -14); c.moveTo(1, -11); c.lineTo(-2, -16); c.stroke(); c.restore();
          barrel(48, 7, '#6b4423', -26, '#5d5f66');
          c.save(); c.translate(0, -26); c.rotate(a); const L = 48 * kf, aw = 18 + cur.kraft * 2, pull = -6 + recoil * 12;
          c.fillStyle = '#3b2a1a'; [-1, 1].forEach(sg => { rr(c, L * 0.35 - 3, sg * 5 - 3, 6, 6, 2); c.fill(); });
          c.strokeStyle = '#5a3a1f'; c.lineWidth = 3 + cur.kraft * 0.5; [-1, 1].forEach(sg => { c.beginPath(); c.moveTo(L * 0.35, sg * 5); c.quadraticCurveTo(L * 0.3, sg * aw, L * 0.12 + pull * 0.3, sg * aw); c.stroke(); });
          c.strokeStyle = '#d9c9a0'; c.lineWidth = 1; c.beginPath(); c.moveTo(L * 0.12 + pull * 0.3, -aw); c.lineTo(pull, 0); c.lineTo(L * 0.12 + pull * 0.3, aw); c.stroke(); c.restore();
          break;
        }
        case 11: { // Schiffskanone auf Rollenlafette: gestufte Wangen, Holzräder, Eisenrohr mit Ringen, Brooktau
          c.strokeStyle = '#c9b68a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-18, -8); c.quadraticCurveTo(-30, -2, -34, 0); c.stroke();
          c.fillStyle = '#7a4a24'; c.beginPath(); c.moveTo(-22, -4); c.lineTo(-22, -12); c.lineTo(-12, -12); c.lineTo(-12, -18); c.lineTo(-2, -18); c.lineTo(-2, -24); c.lineTo(10, -24); c.lineTo(14, -4); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1; c.stroke(); c.fillStyle = '#3b3f45'; [[-17, -9], [-7, -15], [4, -21]].forEach(([xx, yy]) => { c.beginPath(); c.arc(xx, yy, 1.3, 0, TAU); c.fill(); });
          [-15, 8].forEach(xx => { c.fillStyle = '#4a2e14'; c.beginPath(); c.arc(xx, -5, 5, 0, TAU); c.fill(); c.fillStyle = '#7a5230'; c.beginPath(); c.arc(xx, -5, 2, 0, TAU); c.fill(); });
          barrel(50, 12, '#2b2d31', -20, '#4a4d55');
          c.save(); c.translate(0, -20); c.rotate(a); c.translate(-recoil * 6, 0); const L = 50 * kf, w = 12 * wf;
          c.fillStyle = '#2b2d31'; c.beginPath(); c.arc(-9, 0, w * 0.32, 0, TAU); c.fill(); c.fillRect(-9, -1.5, 3, 3);
          c.fillStyle = '#3e4148'; [0.12, 0.42].forEach(f => c.fillRect(L * f, -w / 2 - 1.2, 3, w + 2.4)); c.fillRect(L - 11, -w / 2 - 1.8, 4, w + 3.6);
          c.fillStyle = '#c9b68a'; c.beginPath(); c.arc(L * 0.3, -w / 2 - 0.6, 1.4, 0, TAU); c.fill(); c.restore();
          break;
        }
        case 12: { // Raketenwerfer: Kettenfahrzeug, Drehturm, Startschiene mit Rakete, Radarschüssel
          c.fillStyle = '#2b2f36'; rr(c, -28, -12, 56, 12, 6); c.fill(); c.fillStyle = '#4a515c'; for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(-20 + q * 10, -6, 3.6, 0, TAU); c.fill(); }
          c.fillStyle = '#7a828e'; for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(-20 + q * 10, -6, 1.3, 0, TAU); c.fill(); }
          c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 1; for (let q = -26; q < 28; q += 4) { const o = (q + v.time * 0) % 4; c.beginPath(); c.moveTo(q + o, -12); c.lineTo(q + o, -11); c.stroke(); }
          c.fillStyle = '#d9dde3'; rr(c, -14, -24, 26, 12, 3); c.fill(); c.fillStyle = '#e8762c'; c.fillRect(-14, -18, 26, 2.4);
          c.strokeStyle = '#9aa3ad'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-10, -24); c.lineTo(-12, -34); c.stroke(); c.save(); c.translate(-12, -35); c.rotate(-0.5 + Math.sin(v.time * 0.8) * 0.3); c.fillStyle = '#e9edf2'; c.beginPath(); c.ellipse(0, 0, 6, 2.4, 0, 0, Math.PI); c.fill(); c.fillStyle = '#e2473b'; c.beginPath(); c.arc(0, -1, 1, 0, TAU); c.fill(); c.restore();
          barrel(58, 6, '#8a929c', -22, null);
          c.save(); c.translate(0, -22); c.rotate(a); const L = 58 * kf;
          c.fillStyle = '#5d646e'; [0.2, 0.7].forEach(f => c.fillRect(L * f, -5, 3, 10));
          if (recoil < 0.25) { c.translate(0, -6); c.fillStyle = '#f2f4f7'; rr(c, 4, -3.2, L * 0.78, 6.4, 3); c.fill(); c.fillStyle = '#e2473b'; c.beginPath(); c.moveTo(4 + L * 0.78, -3.2); c.quadraticCurveTo(L * 0.78 + 14, 0, 4 + L * 0.78, 3.2); c.closePath(); c.fill();
            c.fillStyle = cur.kraft >= 3 ? '#ffd23f' : '#2a4a9a'; c.fillRect(L * 0.35, -3.2, 4, 6.4); c.fillStyle = '#e2473b'; [-1, 1].forEach(sg => { c.beginPath(); c.moveTo(6, sg * 3); c.lineTo(1, sg * 7); c.lineTo(12, sg * 3); c.closePath(); c.fill(); });
            c.fillStyle = '#9fe0ff'; c.beginPath(); c.arc(L * 0.6, -0.4, 1.4, 0, TAU); c.fill(); }
          else { c.fillStyle = `rgba(255,170,60,${recoil})`; c.beginPath(); c.arc(-4, -6, 6 + recoil * 8, 0, TAU); c.fill(); c.fillStyle = `rgba(230,230,230,${recoil * 0.7})`; c.beginPath(); c.arc(-14, -4, 8 + recoil * 6, 0, TAU); c.fill(); }
          c.restore(); break;
        }
        default: { // Railgun
          c.fillStyle = '#2a2366'; rr(c, -20, -16, 40, 16, 4); c.fill(); c.fillStyle = '#4be3ff'; c.fillRect(-16, -10, 8, 3);
          barrel(64, 12, '#dfe6f5', -18, null);
          c.save(); c.translate(0, -18); c.rotate(a); c.fillStyle = cur.kraft >= 2 ? '#ff7ad9' : '#4be3ff'; c.globalAlpha = 0.6 + 0.4 * Math.sin(v.time * 6);
          c.fillRect(4, -7 * wf, 50 * kf, 2); c.fillRect(4, 5 * wf, 50 * kf, 2); c.restore(); c.globalAlpha = 1;
        }
      }
      c.restore();
    }

    // Mündung in Pixel relativ zum Kanonen-Fußpunkt (hängt von Rohrlänge und Gestell ab)
    function muzzle(age, ang, cur) {
      const a = ang * Math.PI / 180, P = MUZ[age], lift = LIFT[standTier(cur)];
      const fork = age === 0 ? 4 * curOf(cur).kraft : 0;
      return { x: P[0] + Math.cos(a) * P[2] * lenF(cur), y: P[1] - lift - fork - Math.sin(a) * P[2] * lenF(cur) };
    }

    let pileSkin = null;
    // Kugel-Skins (Runde 10): nur Aussehen der normalen Kugel
    function drawBallSkin(id, x, y, vx, vy, t, r) {
      c.save(); c.translate(x, y); const spin = t * 7;
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.arc(0, 0, r + 0.9, 0, TAU); c.fill();
      const ball = (col, hi) => { const g = c.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r); g.addColorStop(0, hi); g.addColorStop(1, col); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); };
      const clip = () => { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip(); };
      switch (id) {
        case 'melone': ball('#2f8a3a', '#6fd06a'); c.save(); clip(); c.rotate(spin); c.strokeStyle = '#1d5a24'; c.lineWidth = r * 0.22; for (let q = -2; q <= 2; q++) { c.beginPath(); c.moveTo(q * r * 0.45, -r); c.quadraticCurveTo(q * r * 0.45 + r * 0.25, 0, q * r * 0.45, r); c.stroke(); } c.restore(); break;
        case 'leder': ball('#e8e8e8', '#ffffff'); c.save(); clip(); c.rotate(spin); c.fillStyle = '#222'; const pent = (px, py, rr2) => { c.beginPath(); for (let q = 0; q < 5; q++) { const a = q / 5 * TAU - Math.PI / 2; c.lineTo(px + Math.cos(a) * rr2, py + Math.sin(a) * rr2); } c.fill(); }; pent(0, 0, r * 0.35); for (let q = 0; q < 5; q++) { const a = q / 5 * TAU + Math.PI / 2; pent(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, r * 0.3); } c.restore(); break;
        case 'korb': ball('#e2762c', '#ffb066'); c.save(); clip(); c.rotate(spin); c.strokeStyle = '#3a1a0a'; c.lineWidth = Math.max(0.8, r * 0.1); c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.stroke(); c.beginPath(); c.arc(-r * 1.1, 0, r * 0.8, -1, 1); c.stroke(); c.beginPath(); c.arc(r * 1.1, 0, r * 0.8, Math.PI - 1, Math.PI + 1); c.stroke(); c.restore(); break;
        case 'kuerbis': c.rotate(Math.sin(spin) * 0.3); c.fillStyle = '#e8792a'; for (let q = -1; q <= 1; q++) { c.beginPath(); c.ellipse(q * r * 0.4, 0, r * 0.6, r * 0.92, 0, 0, TAU); c.fill(); } c.strokeStyle = 'rgba(120,50,10,0.5)'; c.lineWidth = 0.8; for (let q = -1; q <= 1; q += 2) { c.beginPath(); c.ellipse(q * r * 0.4, 0, r * 0.5, r * 0.9, 0, 0, TAU); c.stroke(); } c.fillStyle = '#3a6a2a'; c.fillRect(-r * 0.1, -r * 1.25, r * 0.22, r * 0.4); c.fillStyle = '#3a1a0a'; c.beginPath(); c.moveTo(-r * 0.5, -r * 0.2); c.lineTo(-r * 0.2, -r * 0.4); c.lineTo(-r * 0.2, -r * 0.1); c.fill(); c.beginPath(); c.moveTo(r * 0.5, -r * 0.2); c.lineTo(r * 0.2, -r * 0.4); c.lineTo(r * 0.2, -r * 0.1); c.fill(); c.beginPath(); c.arc(0, r * 0.15, r * 0.45, 0.2, Math.PI - 0.2); c.fill(); break;
        case 'schnee': ball('#dfe8f2', '#ffffff'); c.fillStyle = 'rgba(160,190,220,0.6)'; for (let q = 0; q < 5; q++) { const a = q * 2.3 + spin * 0.3; c.beginPath(); c.arc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.15, 0, TAU); c.fill(); } break;
        case 'smiley': ball('#ffd23f', '#fff3a0'); c.rotate(Math.sin(spin * 0.5) * 0.4); c.fillStyle = '#3a2a10'; c.beginPath(); c.arc(-r * 0.32, -r * 0.2, r * 0.13, 0, TAU); c.arc(r * 0.32, -r * 0.2, r * 0.13, 0, TAU); c.fill(); c.strokeStyle = '#3a2a10'; c.lineWidth = Math.max(0.8, r * 0.12); c.beginPath(); c.arc(0, r * 0.05, r * 0.5, 0.3, Math.PI - 0.3); c.stroke(); break;
        case 'auge': ball('#f4f1ea', '#ffffff'); c.rotate(Math.atan2(-vy, vx || 1e-6)); c.fillStyle = '#2f8fb8'; c.beginPath(); c.arc(r * 0.35, 0, r * 0.45, 0, TAU); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(r * 0.45, 0, r * 0.22, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(r * 0.35, -r * 0.12, r * 0.08, 0, TAU); c.fill(); c.strokeStyle = 'rgba(200,40,40,0.5)'; c.lineWidth = 0.5; for (let q = 0; q < 4; q++) { c.beginPath(); c.moveTo(-r * 0.9, (q - 1.5) * r * 0.3); c.lineTo(-r * 0.3, (q - 1.5) * r * 0.15); c.stroke(); } break;
        case 'planet': c.strokeStyle = '#e8c88a'; c.lineWidth = Math.max(1, r * 0.18); c.beginPath(); c.ellipse(0, 0, r * 1.6, r * 0.45, -0.35, Math.PI, TAU); c.stroke(); ball('#5a7ad9', '#a8c4ff'); c.save(); clip(); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(-r, -r * 0.3, r * 2, r * 0.18); c.fillRect(-r, r * 0.2, r * 2, r * 0.12); c.restore(); c.strokeStyle = '#e8c88a'; c.beginPath(); c.ellipse(0, 0, r * 1.6, r * 0.45, -0.35, 0, Math.PI); c.stroke(); break;
        case 'lava': ball('#5a1a0a', '#a8321a'); c.save(); clip(); c.rotate(spin * 0.5); c.strokeStyle = `rgba(255,${150 + 60 * Math.sin(t * 8)},40,0.95)`; c.lineWidth = Math.max(0.8, r * 0.14); c.beginPath(); c.moveTo(-r, -r * 0.2); c.lineTo(-r * 0.2, r * 0.1); c.lineTo(r * 0.3, -r * 0.4); c.moveTo(-r * 0.2, r * 0.1); c.lineTo(0, r); c.moveTo(r * 0.3, -r * 0.4); c.lineTo(r, r * 0.1); c.stroke(); c.restore(); c.fillStyle = 'rgba(255,140,40,0.25)'; c.beginPath(); c.arc(0, 0, r * 1.5, 0, TAU); c.fill(); break;
        case 'disko': ball('#9aa3ad', '#ffffff'); c.save(); clip(); c.rotate(spin * 0.4); for (let yy = -r; yy < r; yy += r * 0.35) for (let xx = -r; xx < r; xx += r * 0.35) { c.fillStyle = ((xx + yy) / r * 3 + t * 6) % 2 > 1 ? 'rgba(255,255,255,0.8)' : 'rgba(80,90,110,0.5)'; c.fillRect(xx, yy, r * 0.3, r * 0.3); } c.restore(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-r * 0.4, -r * 0.4, r * 0.15 + Math.abs(Math.sin(t * 9)) * r * 0.15, 0, TAU); c.fill(); break;
        case 'regenbogen': { c.save(); clip(); c.rotate(spin); ['#e2473b', '#ff9d4d', '#ffd23f', '#5ee07a', '#3fa9f5', '#7a4ab8'].forEach((cl, q) => { c.fillStyle = cl; c.fillRect(-r, -r + q * r / 3, r * 2, r / 3 + 0.5); }); c.restore(); c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.arc(-r * 0.35, -r * 0.35, r * 0.3, 0, TAU); c.fill(); break; }
        default: ball('#555', '#999');
      }
      c.restore();
    }
    function previewBall(cv, id, t) { const keep = c; c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); if (id === 'std') drawBall(0, 0, cv.width / 2, cv.height / 2, 1, 0, 0.3, cv.height / 20); else drawBallSkin(id, cv.width / 2, cv.height / 2, 1, 0, t || 0.3, cv.height * 0.3); c = keep; }
    // ---------- Geschoss je Zeitalter (Wucht macht es größer und gefährlicher) ----------
    function drawBall(age, wucht, x, y, vx, vy, t, scale) {
      const r = 5.5 * (1 + 0.12 * wucht) * (scale || 1), ang = Math.atan2(-vy, vx || 1e-6);
      c.save(); c.translate(x, y);
      switch (age) {
        case 0: { // grober Stein, dreht sich
          c.rotate(t * 8); c.fillStyle = '#8c8c86'; c.beginPath(); for (let k = 0; k < 7; k++) { const an = k / 7 * TAU, rad = r * (0.8 + 0.3 * hsh(k + wucht)); c.lineTo(Math.cos(an) * rad, Math.sin(an) * rad); } c.closePath(); c.fill();
          c.fillStyle = '#b3b0a6'; c.beginPath(); c.arc(-r * 0.25, -r * 0.3, r * 0.35, 0, TAU); c.fill();
          if (wucht >= 2) { c.fillStyle = '#5a5a55'; for (let k = 0; k < 4; k++) { c.rotate(TAU / 4); c.beginPath(); c.moveTo(r * 0.7, -2); c.lineTo(r * 1.35, 0); c.lineTo(r * 0.7, 2); c.fill(); } }
          break;
        }
        case 1: { // Bronzekugel
          const g = c.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r); g.addColorStop(0, '#ffd59a'); g.addColorStop(1, wucht >= 2 ? '#8a4a1a' : '#b8732e');
          c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
          if (wucht >= 1) { c.strokeStyle = '#6b3a12'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, r * 0.65, 0, TAU); c.stroke(); }
          break;
        }
        case 2: { // Eisenbolzen (Balliste), zeigt in Flugrichtung
          c.rotate(ang); c.fillStyle = '#6b4423'; c.fillRect(-r * 2.2, -1.2, r * 3.2, 2.4);
          c.fillStyle = '#5d5f66'; c.beginPath(); c.moveTo(r * 1.0, -r * 0.55); c.lineTo(r * 2.0 + wucht, 0); c.lineTo(r * 1.0, r * 0.55); c.fill();
          c.fillStyle = '#c9c9c0'; c.beginPath(); c.moveTo(-r * 2.2, 0); c.lineTo(-r * 2.9, -r * 0.6); c.lineTo(-r * 1.8, 0); c.lineTo(-r * 2.9, r * 0.6); c.fill();
          break;
        }
        case 3: { // Granitbrocken mit Rissen
          c.rotate(t * 5); c.fillStyle = '#b8b2a6'; c.beginPath(); c.arc(0, 0, r * 1.1, 0, TAU); c.fill();
          c.fillStyle = '#9a9488'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(Math.cos(k * 1.7) * r * 0.5, Math.sin(k * 1.7) * r * 0.5, r * 0.18, 0, TAU); c.fill(); }
          c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-r * 0.6, -r * 0.2); c.lineTo(0, r * 0.1); c.lineTo(r * 0.5, -r * 0.4); c.stroke();
          break;
        }
        case 4: { // brennender Felsbrocken
          if (scale !== 0.75) { const fl = 0.7 + 0.3 * Math.sin(t * 30); c.save(); c.rotate(ang + Math.PI); c.fillStyle = `rgba(255,140,40,${0.8 * fl})`; c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * 3.5, 0, 0, r); c.fill(); c.fillStyle = 'rgba(255,230,120,0.9)'; c.beginPath(); c.moveTo(0, -r * 0.5); c.quadraticCurveTo(r * 2, 0, 0, r * 0.5); c.fill(); c.restore(); }
          c.fillStyle = '#4a4140'; c.beginPath(); c.arc(0, 0, r * 1.05, 0, TAU); c.fill(); c.fillStyle = '#ff8a3d'; c.beginPath(); c.arc(r * 0.2, r * 0.2, r * 0.3, 0, TAU); c.fill();
          break;
        }
        case 5: { // Gusseisen-Kanonenkugel
          const g = c.createRadialGradient(-r * 0.35, -r * 0.35, 1, 0, 0, r); g.addColorStop(0, '#8a8a90'); g.addColorStop(1, '#1f1f22');
          c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.05, 0, TAU); c.fill();
          if (wucht >= 2) { c.strokeStyle = '#3a2a1a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * 0.6, -r * 1.6, r * 0.2, -r * 2); c.stroke(); c.fillStyle = '#ffb347'; c.beginPath(); c.arc(r * 0.2, -r * 2, 1.6, 0, TAU); c.fill(); }
          break;
        }
        case 6: { // Stahlgranate
          c.rotate(ang); c.fillStyle = '#5a5e66'; rr(c, -r * 1.3, -r * 0.65, r * 2, r * 1.3, 2); c.fill();
          c.fillStyle = '#9aa0a8'; c.beginPath(); c.moveTo(r * 0.7, -r * 0.65); c.quadraticCurveTo(r * 1.9, 0, r * 0.7, r * 0.65); c.fill();
          c.fillStyle = '#c9a46a'; c.fillRect(-r * 1.1, -r * 0.68, 2, r * 1.36);
          break;
        }
        case 7: { // Rakete mit Flossen und Feuerstrahl
          c.rotate(ang);
          if (scale !== 0.75) { const fl = 0.75 + 0.25 * Math.sin(t * 40); c.fillStyle = `rgba(255,170,60,${fl})`; c.beginPath(); c.moveTo(-r * 1.4, -r * 0.4); c.lineTo(-r * (3 + fl), 0); c.lineTo(-r * 1.4, r * 0.4); c.fill(); }
          c.fillStyle = '#56633a'; rr(c, -r * 1.5, -r * 0.5, r * 2.6, r, 3); c.fill();
          c.fillStyle = '#c9cfc0'; c.beginPath(); c.moveTo(r * 1.1, -r * 0.5); c.quadraticCurveTo(r * 2.1, 0, r * 1.1, r * 0.5); c.fill();
          c.fillStyle = '#3e4a28'; c.beginPath(); c.moveTo(-r * 1.5, -r * 0.5); c.lineTo(-r * 1.9, -r * 1.1); c.lineTo(-r * 0.9, -r * 0.5); c.moveTo(-r * 1.5, r * 0.5); c.lineTo(-r * 1.9, r * 1.1); c.lineTo(-r * 0.9, r * 0.5); c.fill();
          break;
        }
        default: { // Plasma-Rakete
          c.rotate(ang);
          const gl = c.createRadialGradient(0, 0, 1, 0, 0, r * 3); gl.addColorStop(0, 'rgba(127,246,255,0.65)'); gl.addColorStop(1, 'rgba(255,122,217,0)');
          c.fillStyle = gl; c.beginPath(); c.arc(0, 0, r * 3, 0, TAU); c.fill();
          if (scale !== 0.75) { const fl = 0.7 + 0.3 * Math.sin(t * 50); c.fillStyle = `rgba(255,122,217,${0.8 * fl})`; c.beginPath(); c.moveTo(-r * 1.2, -r * 0.5); c.lineTo(-r * (3.6 + fl), 0); c.lineTo(-r * 1.2, r * 0.5); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-r * 1.2, -r * 0.25); c.lineTo(-r * 2.4, 0); c.lineTo(-r * 1.2, r * 0.25); c.fill(); }
          c.fillStyle = '#e6ecff'; rr(c, -r * 1.3, -r * 0.45, r * 2.2, r * 0.9, 3); c.fill();
          c.fillStyle = '#4be3ff'; c.beginPath(); c.moveTo(r * 0.9, -r * 0.45); c.quadraticCurveTo(r * 2, 0, r * 0.9, r * 0.45); c.fill();
          c.fillStyle = '#ff5ad9'; c.fillRect(-r * 0.6, -r * 0.45, 2, r * 0.9);
        }
      }
      c.restore();
    }

    // ---------- Spezialmunition ----------
    function drawAmmo(id, x, y, vx, vy, t, boosted) {
      const ang = Math.atan2(-vy, vx);
      c.save(); c.translate(x, y);
      if (id === 'feder') { // Federkugel: weiße Kugel mit zwei wehenden Federn
        c.rotate(ang); c.fillStyle = '#f4f1ea'; c.beginPath(); c.arc(0, 0, 6.5, 0, TAU); c.fill(); c.strokeStyle = '#c9c2b0'; c.lineWidth = 1; c.stroke();
        [-1, 1].forEach(d => { const fl = Math.sin(t * 14 + d) * 2; c.save(); c.translate(-4, d * 3); c.rotate(d * 0.35 + Math.PI); c.fillStyle = d > 0 ? '#7ff6ff' : '#ffffff'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(8, -5 + fl, 18, fl); c.quadraticCurveTo(8, 4 + fl, 0, 0); c.fill(); c.strokeStyle = 'rgba(60,80,100,0.5)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, 0); c.lineTo(18, fl); c.stroke(); c.restore(); });
      } else if (id === 'rakete') { // Rakete mit Flossen, Fenster und (nach Zündung) Flamme
        c.rotate(ang);
        if (boosted) { const fl = 10 + Math.random() * 8; const g = c.createLinearGradient(-10 - fl, 0, -10, 0); g.addColorStop(0, 'rgba(255,90,30,0)'); g.addColorStop(0.5, '#ff8a3d'); g.addColorStop(1, '#fff3b0'); c.fillStyle = g; c.beginPath(); c.moveTo(-10, -4); c.quadraticCurveTo(-10 - fl, 0, -10, 4); c.fill(); }
        c.fillStyle = '#e2473b'; [-1, 1].forEach(d => { c.beginPath(); c.moveTo(-6, d * 4); c.lineTo(-12, d * 9); c.lineTo(-11, d * 3); c.fill(); });
        const g = c.createLinearGradient(0, -5, 0, 5); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#a9b3c0'); c.fillStyle = g; c.beginPath(); c.moveTo(14, 0); c.quadraticCurveTo(8, -5.5, -10, -4.5); c.lineTo(-10, 4.5); c.quadraticCurveTo(8, 5.5, 14, 0); c.fill();
        c.fillStyle = '#e2473b'; c.beginPath(); c.moveTo(14, 0); c.quadraticCurveTo(11, -4, 7, -4.6); c.lineTo(7, 4.6); c.quadraticCurveTo(11, 4, 14, 0); c.fill();
        c.fillStyle = '#4bb8ff'; c.beginPath(); c.arc(1, 0, 2.2, 0, TAU); c.fill(); c.strokeStyle = '#5d6a78'; c.lineWidth = 0.8; c.stroke();
      } else if (id === 'blitz') { // Blitzkugel: leuchtende violette Kugel mit zuckenden Blitzen
        const pr = 0.5 + 0.5 * Math.sin(t * 20); const g = c.createRadialGradient(0, 0, 1, 0, 0, 16); g.addColorStop(0, 'rgba(230,215,255,0.9)'); g.addColorStop(1, 'rgba(181,140,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.fill();
        const g2 = c.createRadialGradient(-2, -2, 1, 0, 0, 7); g2.addColorStop(0, '#ffffff'); g2.addColorStop(0.5, '#b58cff'); g2.addColorStop(1, '#5a2aa0'); c.fillStyle = g2; c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.fill();
        c.strokeStyle = `rgba(255,255,255,${0.5 + 0.5 * pr})`; c.lineWidth = 1.3; for (let k = 0; k < 3; k++) { const a0 = t * 7 + k * 2.1; c.beginPath(); c.moveTo(Math.cos(a0) * 7, Math.sin(a0) * 7); c.lineTo(Math.cos(a0 + 0.3) * 11, Math.sin(a0 + 0.3) * 11); c.lineTo(Math.cos(a0 - 0.1) * 13, Math.sin(a0 - 0.1) * 13); c.lineTo(Math.cos(a0 + 0.25) * 17, Math.sin(a0 + 0.25) * 17); c.stroke(); }
      } else if (id === 'riesen') { // Felsbrocken: kantiger Stein mit Moos und Rissen, rollt
        c.rotate(t * 5); c.fillStyle = '#7d776c'; c.beginPath(); [[8, 0], [5, -6], [-1, -8], [-7, -5], [-8, 1], [-5, 7], [2, 8], [7, 5]].forEach(([px, py], k) => k ? c.lineTo(px, py) : c.moveTo(px, py)); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.moveTo(-1, -8); c.lineTo(-7, -5); c.lineTo(-3, -2); c.closePath(); c.fill();
        c.fillStyle = '#5ea83a'; c.beginPath(); c.ellipse(4, -4, 3, 1.8, 0.6, 0, TAU); c.fill(); c.strokeStyle = 'rgba(40,35,30,0.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-2, 2); c.lineTo(2, 4); c.lineTo(1, 7); c.stroke();
      } else if (id === 'klee') { // Glückskugel: grüne Kugel mit vierblättrigem Klee und Glitzer
        const g = c.createRadialGradient(-2, -2, 1, 0, 0, 8); g.addColorStop(0, '#d8ffd0'); g.addColorStop(0.6, '#4fbf4a'); g.addColorStop(1, '#2a7a2a'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 7.5, 0, TAU); c.fill();
        c.save(); c.rotate(t * 2); c.fillStyle = '#ffffff'; for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.beginPath(); c.arc(0, -2.6, 2, 0, TAU); c.fill(); } c.restore();
        const tw = Math.sin(t * 9); if (tw > 0.3) { c.fillStyle = `rgba(255,255,200,${tw})`; c.fillRect(6, -9, 1, 5); c.fillRect(4, -7, 5, 1); }
      } else if (id === 'pfeil') { // Pfeil mit Federn und Metallspitze, zeigt in Flugrichtung
        c.rotate(ang); c.strokeStyle = '#8a5a2b'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-16, 0); c.lineTo(10, 0); c.stroke();
        c.fillStyle = '#c4ccd9'; c.beginPath(); c.moveTo(16, 0); c.lineTo(8, -4.5); c.lineTo(8, 4.5); c.closePath(); c.fill(); c.strokeStyle = '#6d7078'; c.lineWidth = 1; c.stroke();
        c.fillStyle = '#e2473b'; [-1, 1].forEach(d => { c.beginPath(); c.moveTo(-16, 0); c.lineTo(-10, 0); c.lineTo(-14, d * 6); c.lineTo(-19, d * 6); c.closePath(); c.fill(); });
      } else if (id === 'spreng') { // Bombe mit brennender Lunte
        c.fillStyle = '#1b1a19'; c.beginPath(); c.arc(0, 0, 7.5, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(-2.5, -2.5, 2.2, 0, TAU); c.fill();
        c.fillStyle = '#4a4540'; c.fillRect(-2.5, -10, 5, 3.5);
        c.strokeStyle = '#c9a46a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -10); c.quadraticCurveTo(4, -14, 3, -17); c.stroke();
        const fl = 0.6 + 0.4 * Math.sin(t * 40); c.fillStyle = `rgba(255,180,60,${fl})`; c.beginPath(); c.arc(3, -17.5, 3.2, 0, TAU); c.fill(); c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(3, -17.5, 1.3, 0, TAU); c.fill();
      } else if (id === 'bohrer') { // Bohrkugel: Spitze mit Spiralrillen, dreht sich
        c.rotate(ang); const g = c.createLinearGradient(0, -7, 0, 7); g.addColorStop(0, '#e8eef5'); g.addColorStop(1, '#5d6a78'); c.fillStyle = g;
        c.beginPath(); c.moveTo(18, 0); c.lineTo(-6, -7); c.lineTo(-10, 0); c.lineTo(-6, 7); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(30,40,50,0.6)'; c.lineWidth = 1.2; for (let k = 0; k < 4; k++) { const o = ((t * 30 + k * 6) % 24) - 8; c.beginPath(); c.moveTo(o, -6 + Math.max(0, o) * 0.3); c.lineTo(o + 4, 6 - Math.max(0, o) * 0.3); c.stroke(); }
      } else if (id === 'huepf') { // Hüpfkugel: roter Gummiball mit Streifen
        c.rotate(t * 8); c.fillStyle = '#e2473b'; c.beginPath(); c.arc(0, 0, 7.5, 0, TAU); c.fill();
        c.strokeStyle = '#ffd23f'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 7.5, -0.6, 0.6); c.stroke(); c.beginPath(); c.arc(0, 0, 7.5, Math.PI - 0.6, Math.PI + 0.6); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.arc(-2.5, -2.5, 2, 0, TAU); c.fill();
      } else if (id === 'magnet') { // Magnetkugel: Hufeisen rot/blau mit Feldlinien
        const pr = 0.5 + 0.5 * Math.sin(t * 8);
        c.strokeStyle = `rgba(255,230,120,${0.25 + 0.3 * pr})`; c.lineWidth = 1.5; [16, 24].forEach(r => { c.beginPath(); c.arc(0, 0, r + pr * 3, 0, TAU); c.stroke(); });
        c.rotate(t * 3); c.lineCap = 'butt'; c.lineWidth = 6;
        c.strokeStyle = '#d63a30'; c.beginPath(); c.arc(0, 0, 6, Math.PI, Math.PI * 1.5); c.stroke(); c.beginPath(); c.moveTo(-6, 0); c.lineTo(-6, 6); c.stroke();
        c.strokeStyle = '#2f6fd6'; c.beginPath(); c.arc(0, 0, 6, Math.PI * 1.5, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(6, 0); c.lineTo(6, 6); c.stroke();
        c.fillStyle = '#e8eef5'; c.fillRect(-9, 6, 6, 3); c.fillRect(3, 6, 6, 3);
      } else if (id === 'gold') { // Goldkugel mit Funkeln
        const g = c.createRadialGradient(-2, -2, 1, 0, 0, 8); g.addColorStop(0, '#fff6c0'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#b8792f'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 7.5, 0, TAU); c.fill();
        const tw = Math.sin(t * 12); if (tw > 0) { c.fillStyle = `rgba(255,255,255,${tw})`; c.fillRect(-10, -0.6, 20, 1.2); c.fillRect(-0.6, -10, 1.2, 20); }
      }
      c.restore();
    }
    // ---------- Schreine (Runde 7, Nico: sehr detailliert): jede Art hat ihr eigenes Bauwerk ----------
    const SHR_COL = { dmg: '#ff6a2a', range: '#7ff6ff', gold: '#ffd23f', work: '#5ee07a', crit: '#b58cff', star: '#fff3a0', farm: '#e8b04a', zone: '#7fe0c0', ammo: '#ff9a4a' };
    const lg = (x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s2, k) => g.addColorStop(k / (stops.length - 1), s2)); return g; };
    function flame(x, y, h, col, t, ph) { const f = h * (0.85 + 0.15 * Math.sin(t * 13 + ph)); c.fillStyle = col; c.beginPath(); c.moveTo(x - h * 0.35, y); c.quadraticCurveTo(x - h * 0.45, y - f * 0.6, x + Math.sin(t * 9 + ph) * h * 0.1, y - f); c.quadraticCurveTo(x + h * 0.45, y - f * 0.6, x + h * 0.35, y); c.closePath(); c.fill(); c.fillStyle = '#fff3b0'; c.beginPath(); c.moveTo(x - h * 0.15, y); c.quadraticCurveTo(x, y - f * 0.65, x + h * 0.15, y); c.fill(); }
    function steps(w, a, b) { // Steinsockel mit Fugen und Moos
      [[w, 4, 0], [w - 6, 4, 4], [w - 12, 3, 8]].forEach(([sw, sh, sy], k) => { c.fillStyle = lg(0, -sy - sh, 0, -sy, [a, b]); rr(c, -sw / 2, -sy - sh, sw, sh, 1.2); c.fill(); c.fillStyle = 'rgba(0,0,0,0.2)'; for (let q = -sw / 2 + 6; q < sw / 2; q += 7) c.fillRect(q + k * 2, -sy - sh, 0.8, sh); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(-sw / 2 + 1, -sy - sh, sw - 2, 0.8); });
      c.fillStyle = 'rgba(94,168,58,0.8)'; c.beginPath(); c.ellipse(-w / 2 + 4, -1.5, 3, 1.5, 0, 0, TAU); c.ellipse(w / 2 - 6, -5, 2.5, 1.2, 0, 0, TAU); c.fill();
    }
    function roof(y, w, h, col, dark, curl) { // geschwungenes Dach mit hochgezogenen Ecken und Ziegelreihen
      c.fillStyle = dark; c.beginPath(); c.moveTo(-w / 2 - curl, y - curl * 0.8); c.quadraticCurveTo(-w / 2 + 3, y + 1, -w / 2 + 6, y); c.lineTo(w / 2 - 6, y); c.quadraticCurveTo(w / 2 - 3, y + 1, w / 2 + curl, y - curl * 0.8); c.quadraticCurveTo(w * 0.22, y - h * 0.35, 0, y - h); c.quadraticCurveTo(-w * 0.22, y - h * 0.35, -w / 2 - curl, y - curl * 0.8); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(-w / 2 + 2, y - 2); c.quadraticCurveTo(-w * 0.2, y - h * 0.4, 0, y - h + 1.5); c.quadraticCurveTo(w * 0.2, y - h * 0.4, w / 2 - 2, y - 2); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 0.7; for (let q = -3; q <= 3; q++) { c.beginPath(); c.moveTo(q * w / 8, y - 2); c.quadraticCurveTo(q * w / 14, y - h * 0.5, 0, y - h + 2); c.stroke(); }
    }
    const SHRINES = {
      dmg(t, pr) { // Feuertempel: Basaltsockel, Säulen mit Feuerschalen, Altar mit großer Flamme, rotes Dach mit Drachenhörnern
        steps(46, '#5a4a44', '#3a2e2a');
        [-15, 15].forEach((px, k) => { c.fillStyle = lg(px - 3, 0, px + 3, 0, ['#5a1a10', '#c0392b', '#5a1a10']); c.fillRect(px - 2.8, -46, 5.6, 35); c.fillStyle = '#d9a93a'; c.fillRect(px - 3.6, -14, 7.2, 2.4); c.fillRect(px - 3.6, -46, 7.2, 2.4);
          c.strokeStyle = 'rgba(255,200,120,0.35)'; c.lineWidth = 0.6; for (let q = 0; q < 4; q++) { c.beginPath(); c.moveTo(px - 2.8, -40 + q * 7); c.lineTo(px + 2.8, -37 + q * 7); c.stroke(); } });
        c.fillStyle = '#3a2e2a'; rr(c, -9, -24, 18, 13, 2); c.fill(); c.fillStyle = '#d9a93a'; c.fillRect(-9, -24, 18, 2); c.fillStyle = '#ff6a2a'; c.font = '700 8px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('火', 0, -17);
        c.fillStyle = '#2b2422'; c.beginPath(); c.moveTo(-8, -24); c.lineTo(8, -24); c.lineTo(5, -28); c.lineTo(-5, -28); c.fill();
        flame(0, -28, 14 + 3 * pr, '#ff6a2a', t, 0); flame(0, -28, 8, '#ffb347', t, 2);
        roof(-46, 44, 13, '#c0392b', '#3a1410', 5);
        c.fillStyle = '#d9a93a'; [-1, 1].forEach(d => { c.beginPath(); c.moveTo(d * 25, -50); c.quadraticCurveTo(d * 30, -56, d * 27, -60); c.quadraticCurveTo(d * 27, -55, d * 23, -51); c.fill(); });
        c.fillStyle = '#d9a93a'; c.beginPath(); c.arc(0, -60, 2.2, 0, TAU); c.fill();
        for (let q = 0; q < 6; q++) { const ph = (t * 0.7 + q / 6) % 1; c.globalAlpha = 1 - ph; c.fillStyle = q % 2 ? '#ffb347' : '#ff6a2a'; c.beginPath(); c.arc(Math.sin(ph * 8 + q) * 6, -36 - ph * 34, 1.2, 0, TAU); c.fill(); } c.globalAlpha = 1;
      },
      range(t, pr) { // Windpavillon: runder Sockel, schlanke weiße Säulen, blaue Kuppel mit Spitze, Wimpel und Windspiel
        c.fillStyle = lg(0, -10, 0, 0, ['#e8eef5', '#9aa8b8']); c.beginPath(); c.ellipse(0, -4, 24, 5, 0, 0, TAU); c.fill(); c.fillRect(-24, -6, 48, 3); c.fillStyle = '#c9d4e0'; c.beginPath(); c.ellipse(0, -7, 22, 4, 0, 0, TAU); c.fill();
        [-17, -6, 6, 17].forEach(px => { c.fillStyle = lg(px - 2, 0, px + 2, 0, ['#c9d4e0', '#ffffff', '#b0bccc']); c.fillRect(px - 1.8, -40, 3.6, 33); c.fillStyle = '#e8eef5'; c.fillRect(px - 2.6, -41, 5.2, 2); c.fillRect(px - 2.6, -9, 5.2, 2); });
        c.fillStyle = '#e8eef5'; c.fillRect(-21, -43, 42, 3);
        c.fillStyle = lg(0, -60, 0, -43, ['#bff8ff', '#2f8fb8']); c.beginPath(); c.moveTo(-21, -43); c.quadraticCurveTo(-20, -60, 0, -61); c.quadraticCurveTo(20, -60, 21, -43); c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 0.8; [-10, 0, 10].forEach(px => { c.beginPath(); c.moveTo(px * 2, -43); c.quadraticCurveTo(px, -58, 0, -61); c.stroke(); });
        c.strokeStyle = '#d9a93a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -61); c.lineTo(0, -72); c.stroke();
        const fl = Math.sin(t * 6); c.fillStyle = '#7ff6ff'; c.beginPath(); c.moveTo(0, -72); c.quadraticCurveTo(7, -71 + fl * 2, 13, -69 + fl * 2.5); c.lineTo(0, -67); c.fill();
        for (let q = 0; q < 4; q++) { const sw = Math.sin(t * 3 + q) * 0.35; c.save(); c.translate(-13 + q * 8.6, -40); c.rotate(sw); c.strokeStyle = 'rgba(60,70,80,0.6)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 6 + q % 2 * 3); c.stroke(); c.fillStyle = '#e8eef5'; c.fillRect(-0.8, 6 + q % 2 * 3, 1.6, 5); c.restore(); }
        c.strokeStyle = `rgba(127,246,255,${0.4 + 0.3 * pr})`; c.lineWidth = 1.2; for (let q = 0; q < 3; q++) { const ph = (t * 0.5 + q / 3) % 1, x0 = -30 + ph * 60; c.globalAlpha = Math.sin(ph * Math.PI); c.beginPath(); c.moveTo(x0, -24 - q * 6); c.quadraticCurveTo(x0 + 8, -30 - q * 6, x0 + 12, -24 - q * 6); c.arc(x0 + 9, -24 - q * 6, 3, 0, Math.PI * 1.5); c.stroke(); } c.globalAlpha = 1;
        c.fillStyle = '#7ff6ff'; c.beginPath(); c.arc(0, -25, 3 + pr, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -25, 1.3, 0, TAU); c.fill();
      },
      gold(t, pr) { // Goldpagode: drei Dächer übereinander, Goldmünzenberg, sich drehende Münze
        steps(44, '#c9b48a', '#8a7a5a');
        c.fillStyle = lg(-14, 0, 14, 0, ['#8a5a1a', '#e2b64a', '#8a5a1a']); c.fillRect(-12, -26, 24, 15); c.fillStyle = '#3a2416'; rr(c, -4, -22, 8, 11, 3); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(0, -17, 1.6 + pr * 0.6, 0, TAU); c.fill();
        roof(-26, 36, 7, '#ffd23f', '#8a5a1a', 4); c.fillStyle = lg(-9, 0, 9, 0, ['#8a5a1a', '#e2b64a', '#8a5a1a']); c.fillRect(-8, -40, 16, 8);
        roof(-40, 28, 7, '#ffd23f', '#8a5a1a', 3.5); c.fillStyle = lg(-6, 0, 6, 0, ['#8a5a1a', '#e2b64a', '#8a5a1a']); c.fillRect(-5, -52, 10, 6);
        roof(-52, 20, 7, '#ffd23f', '#8a5a1a', 3); c.strokeStyle = '#ffd23f'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -59); c.lineTo(0, -66); c.stroke(); [0, 1, 2].forEach(q => { c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(0, -61 - q * 2.2, 1.2, 0, TAU); c.fill(); });
        [[-19, 0], [-15, -1.5], [-17, -3], [17, 0], [21, -0.5], [19, -2.5], [-13, 0], [14, -1]].forEach(([px, py], q) => { c.fillStyle = q % 2 ? '#e2b64a' : '#ffd23f'; c.beginPath(); c.ellipse(px, py - 1, 3, 1.4, 0, 0, TAU); c.fill(); c.strokeStyle = '#8a5a1a'; c.lineWidth = 0.5; c.stroke(); });
        const sx = Math.abs(Math.cos(t * 3)); c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(0, -74 - 2 * Math.sin(t * 2), 4 * sx + 0.6, 4, 0, 0, TAU); c.fill(); c.fillStyle = '#b8792f'; c.beginPath(); c.ellipse(0, -74 - 2 * Math.sin(t * 2), 2 * sx + 0.3, 2, 0, 0, TAU); c.fill();
        const tw = Math.sin(t * 7); if (tw > 0.3) { c.fillStyle = `rgba(255,255,255,${tw})`; c.fillRect(-21, -5, 6, 0.8); c.fillRect(-18.4, -7.5, 0.8, 6); }
      },
      work(t, pr) { // Werkstatt-Schrein: Steinbogen mit drehendem Zahnrad, Amboss mit Hammer und Funken, grüne Banner
        steps(46, '#9a958a', '#6d6a62');
        c.fillStyle = lg(0, -56, 0, -11, ['#b4afa3', '#837e73']); c.beginPath(); c.moveTo(-20, -11); c.lineTo(-20, -40); c.arc(0, -40, 20, Math.PI, 0); c.lineTo(20, -11); c.lineTo(13, -11); c.lineTo(13, -40); c.arc(0, -40, 13, 0, Math.PI, true); c.lineTo(-13, -11); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(0,0,0,0.2)'; c.lineWidth = 0.7; for (let q = 0; q < 7; q++) { const a0 = Math.PI + q * Math.PI / 6; c.beginPath(); c.moveTo(Math.cos(a0) * 13, -40 + Math.sin(a0) * 13); c.lineTo(Math.cos(a0) * 20, -40 + Math.sin(a0) * 20); c.stroke(); }
        c.save(); c.translate(0, -36); c.rotate(t * 0.8); c.fillStyle = '#5ee07a'; c.beginPath(); for (let q = 0; q < 16; q++) { const r = q % 2 ? 7.5 : 10, a0 = q / 16 * TAU; c.lineTo(Math.cos(a0) * r, Math.sin(a0) * r); } c.closePath(); c.fill(); c.fillStyle = '#2a7a3a'; c.beginPath(); c.arc(0, 0, 3.6, 0, TAU); c.fill(); c.fillStyle = '#5ee07a'; c.beginPath(); c.arc(0, 0, 1.6, 0, TAU); c.fill(); c.restore();
        c.fillStyle = '#3a3a40'; c.beginPath(); c.moveTo(-8, -11); c.lineTo(-5, -17); c.lineTo(-10, -18); c.lineTo(-10, -21); c.lineTo(10, -21); c.quadraticCurveTo(14, -20, 13, -18); c.lineTo(5, -17); c.lineTo(8, -11); c.fill(); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(-10, -21, 20, 1);
        const hp = (t * 1.6) % 1, up = hp < 0.7 ? hp / 0.7 : 1 - (hp - 0.7) / 0.3; c.save(); c.translate(12, -30); c.rotate(-0.2 - up * 1.1); c.fillStyle = '#8a5a2b'; c.fillRect(-1, 0, 2, 12); c.fillStyle = '#5d6a78'; c.fillRect(-4, -2, 8, 4); c.restore();
        if (hp > 0.97 || hp < 0.08) for (let q = 0; q < 5; q++) { c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(4 + Math.cos(q) * 6, -22 - Math.abs(Math.sin(q * 2)) * 6, 0.9, 0, TAU); c.fill(); }
        [-23, 23].forEach((px, k) => { const fl = Math.sin(t * 3 + k * 2) * 1.5; c.strokeStyle = '#5a3a1f'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(px, -11); c.lineTo(px, -46); c.stroke(); c.fillStyle = '#3a9a4a'; c.beginPath(); c.moveTo(px, -45); c.lineTo(px + (k ? -1 : 1) * 7, -45 + fl); c.lineTo(px + (k ? -1 : 1) * 6, -32 + fl); c.lineTo(px + (k ? -1 : 1) * 3.5, -35 + fl); c.lineTo(px, -32); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(px + (k ? -1 : 1) * 3.5, -40 + fl * 0.5, 1.3, 0, TAU); c.fill(); });
      },
      crit(t, pr) { // Blitz-Obelisk: schwarzer Obelisk mit leuchtenden Runen, Kristalle, Blitzbogen zur Spitze
        steps(42, '#4a4458', '#2a2636');
        c.fillStyle = lg(-7, 0, 7, 0, ['#1a1626', '#3a3450', '#1a1626']); c.beginPath(); c.moveTo(-7, -11); c.lineTo(-5, -62); c.lineTo(0, -70); c.lineTo(5, -62); c.lineTo(7, -11); c.fill();
        c.fillStyle = `rgba(181,140,255,${0.5 + 0.5 * pr})`; ['ᚱ', 'ᛉ', 'ᛏ', 'ᛒ'].forEach((r2, q) => { c.font = '700 6px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(r2, 0, -20 - q * 10); });
        [[-14, -11, 5, -0.3], [-10, -11, 3.5, 0.2], [13, -11, 5.5, 0.25], [17, -11, 3, -0.2]].forEach(([px, py, h, ro]) => { c.save(); c.translate(px, py); c.rotate(ro); c.fillStyle = lg(-h / 2, 0, h / 2, 0, ['#5a2aa0', '#d9c8ff', '#7a4ac0']); c.beginPath(); c.moveTo(-h / 2.4, 0); c.lineTo(0, -h * 2.2); c.lineTo(h / 2.4, 0); c.fill(); c.restore(); });
        const g = c.createRadialGradient(0, -70, 1, 0, -70, 12); g.addColorStop(0, 'rgba(230,215,255,0.9)'); g.addColorStop(1, 'rgba(181,140,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, -70, 12, 0, TAU); c.fill();
        if ((t * 1.3) % 1 < 0.35) { c.strokeStyle = '#ffffff'; c.lineWidth = 1.4; [-1, 1].forEach(d => { c.beginPath(); c.moveTo(d * 14, -20); let y = -20; for (let q = 1; q <= 6; q++) { y -= 8; c.lineTo(d * (14 - q * 2.3) + Math.sin(t * 50 + q * 3 + d) * 3, y); } c.lineTo(0, -70); c.stroke(); }); }
      },
      star(t, pr) { // Sternwarte: runder Turm mit Kuppel, offener Spalt, Fernrohr, kreisende Sterne
        steps(42, '#b4afa3', '#837e73');
        c.fillStyle = lg(-14, 0, 14, 0, ['#8a8478', '#d8d2c4', '#8a8478']); c.fillRect(-14, -40, 28, 29); c.strokeStyle = 'rgba(0,0,0,0.15)'; c.lineWidth = 0.6; for (let q = 0; q < 5; q++) { c.beginPath(); c.moveTo(-14, -16 - q * 5); c.lineTo(14, -16 - q * 5); c.stroke(); }
        c.fillStyle = '#3a2416'; rr(c, -3.5, -21, 7, 10, 3); c.fill(); c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(-8, -32, 2.4, 0, TAU); c.arc(8, -32, 2.4, 0, TAU); c.fill();
        c.fillStyle = lg(0, -58, 0, -40, ['#e8eef5', '#7d8690']); c.beginPath(); c.arc(0, -40, 15, Math.PI, 0); c.fill(); c.fillStyle = '#1a2038'; c.beginPath(); c.moveTo(-2.5, -40); c.lineTo(-2.5, -54); c.quadraticCurveTo(0, -55.5, 2.5, -54); c.lineTo(2.5, -40); c.fill();
        c.save(); c.translate(0, -48); c.rotate(-0.6 + Math.sin(t * 0.4) * 0.2); c.fillStyle = '#d9a93a'; c.fillRect(-1.5, -2, 16, 4); c.fillStyle = '#8a5a1a'; c.fillRect(13, -2.6, 3, 5.2); c.restore();
        for (let q = 0; q < 5; q++) { const a0 = t * 0.8 + q / 5 * TAU, x = Math.cos(a0) * 22, y = -62 + Math.sin(a0) * 7, s2 = 1.2 + (Math.sin(a0) + 1) * 0.8; c.fillStyle = '#fff3a0'; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? s2 : s2 * 2.4, an = k / 10 * TAU - Math.PI / 2; c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); } c.closePath(); c.fill(); }
      },
      farm(t, pr) { // Erntetempel: Holzschrein mit Strohdach, Garben, Kürbisse, Opferschale mit Äpfeln, Sonnenblume
        steps(44, '#a0703c', '#6b4423');
        c.fillStyle = lg(-13, 0, 13, 0, ['#6b4423', '#a0703c', '#6b4423']); c.fillRect(-13, -36, 26, 25); c.strokeStyle = 'rgba(40,20,5,0.4)'; c.lineWidth = 0.7; for (let q = -9; q <= 9; q += 4.5) { c.beginPath(); c.moveTo(q, -36); c.lineTo(q, -11); c.stroke(); }
        c.fillStyle = '#2a1a10'; rr(c, -6, -30, 12, 15, 5); c.fill(); c.fillStyle = '#8a6a3a'; c.beginPath(); c.ellipse(0, -17, 6, 2, 0, 0, TAU); c.fill(); [[-2.5, -19, '#e2473b'], [1.5, -19.5, '#ffd23f'], [3.5, -18.5, '#e2473b'], [-0.5, -20.5, '#5ea83a']].forEach(([px, py, cl]) => { c.fillStyle = cl; c.beginPath(); c.arc(px, py, 1.6, 0, TAU); c.fill(); });
        c.fillStyle = '#d9b24a'; c.beginPath(); c.moveTo(-21, -35); c.lineTo(0, -56); c.lineTo(21, -35); c.lineTo(17, -33); c.lineTo(0, -51); c.lineTo(-17, -33); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-19, -35); c.lineTo(0, -54); c.lineTo(19, -35); c.fill();
        c.strokeStyle = 'rgba(140,100,30,0.65)'; c.lineWidth = 0.7; for (let q = -16; q <= 16; q += 3) { c.beginPath(); c.moveTo(q, -35); c.lineTo(q * 0.55, -43 - (16 - Math.abs(q)) * 0.4); c.stroke(); }
        [-22, 22].forEach(px => { c.strokeStyle = '#c9a040'; c.lineWidth = 1; for (let q = -3; q <= 3; q++) { c.beginPath(); c.moveTo(px + q * 0.6, -11); c.lineTo(px + q * 1.6, -26 - Math.abs(q)); c.stroke(); } c.fillStyle = '#e2b64a'; for (let q = -3; q <= 3; q++) { c.beginPath(); c.ellipse(px + q * 1.6, -27 - Math.abs(q), 1, 2, q * 0.2, 0, TAU); c.fill(); } c.fillStyle = '#c0392b'; c.fillRect(px - 2.5, -18, 5, 1.6); });
        [[-12, 0], [13, 0]].forEach(([px, py]) => { c.fillStyle = '#e8792a'; c.beginPath(); c.ellipse(px, py - 3, 4, 3, 0, 0, TAU); c.fill(); c.strokeStyle = '#b8531a'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(px, py - 3, 1.6, 3, 0, 0, TAU); c.stroke(); c.fillStyle = '#4f6a2a'; c.fillRect(px - 0.5, py - 7, 1, 2); });
        c.fillStyle = '#ffd23f'; for (let q = 0; q < 10; q++) { const a0 = q / 10 * TAU + t * 0.3; c.beginPath(); c.ellipse(Math.cos(a0) * 3.2, -60 + Math.sin(a0) * 3.2, 1.8, 0.9, a0, 0, TAU); c.fill(); } c.fillStyle = '#6b4423'; c.beginPath(); c.arc(0, -60, 2, 0, TAU); c.fill();
      },
      zone(t, pr) { // Garten der Ruhe: geharkter Sand, Steinlaterne mit Licht, Bambus, Bonsai
        c.fillStyle = '#e8e0c8'; c.beginPath(); c.ellipse(0, -2.5, 26, 5, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(150,140,110,0.6)'; c.lineWidth = 0.6; for (let q = 1; q < 4; q++) { c.beginPath(); c.ellipse(-12, -2.5, q * 2.6, q * 0.8, 0, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(-26 + q, -2.5 + q * 1.1); c.lineTo(26 - q, -2.5 + q * 1.1); c.stroke(); }
        c.fillStyle = '#8f8a82'; c.beginPath(); c.ellipse(-12, -3, 3.5, 2.2, 0, 0, TAU); c.fill();
        const stone = (x, y, w, h) => { c.fillStyle = lg(0, y, 0, y + h, ['#c4beb2', '#7d796f']); rr(c, x, y, w, h, 1.5); c.fill(); };
        stone(-7, -8, 14, 4); stone(-2.5, -26, 5, 18); stone(-9, -30, 18, 4); stone(-7, -40, 14, 10);
        c.fillStyle = `rgba(255,220,140,${0.6 + 0.4 * pr})`; c.fillRect(-4, -38, 8, 6); c.fillStyle = '#5a5650'; c.fillRect(-0.5, -38, 1, 6);
        c.fillStyle = '#6d6a62'; c.beginPath(); c.moveTo(-12, -40); c.quadraticCurveTo(0, -44, 12, -40); c.lineTo(0, -50); c.closePath(); c.fill(); c.beginPath(); c.arc(0, -51, 2, 0, TAU); c.fill();
        const gl = c.createRadialGradient(0, -35, 1, 0, -35, 16); gl.addColorStop(0, 'rgba(255,220,140,0.45)'); gl.addColorStop(1, 'rgba(255,220,140,0)'); c.fillStyle = gl; c.beginPath(); c.arc(0, -35, 16, 0, TAU); c.fill();
        [[17, 46], [21, 38], [24, 30]].forEach(([px, h], q) => { const sw = Math.sin(t * 1.2 + q) * 1.5; c.strokeStyle = '#5ea83a'; c.lineWidth = 2; c.beginPath(); c.moveTo(px, -2); c.quadraticCurveTo(px, -h / 2, px + sw, -h); c.stroke(); c.strokeStyle = '#3a7a2a'; c.lineWidth = 0.8; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(px - 1, -k * h / 4); c.lineTo(px + 1, -k * h / 4); c.stroke(); } c.fillStyle = '#7fc85a'; c.beginPath(); c.ellipse(px + sw - 3, -h + 2, 3.5, 1, -0.5, 0, TAU); c.fill(); });
        c.strokeStyle = '#6b4423'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-20, -4); c.quadraticCurveTo(-22, -12, -17, -16); c.stroke(); c.fillStyle = '#3a8a5a'; c.beginPath(); c.arc(-17, -18, 4, 0, TAU); c.arc(-21, -15, 3, 0, TAU); c.arc(-13, -16, 3, 0, TAU); c.fill();
        c.strokeStyle = `rgba(127,224,192,${0.4 + 0.4 * pr})`; c.lineWidth = 1; c.beginPath(); c.arc(0, -35, 18 + pr * 3, 0, TAU); c.stroke();
      },
      ammo(t, pr) { // Schmiede-Schrein: Ziegelesse mit Glut, Schornstein mit Rauch, Kugelpyramide, Amboss
        steps(46, '#8a5a44', '#5a3a2a');
        c.fillStyle = '#9c4a32'; c.fillRect(-15, -38, 24, 27); c.strokeStyle = 'rgba(40,15,5,0.45)'; c.lineWidth = 0.6; for (let r = 0; r < 6; r++) { c.beginPath(); c.moveTo(-15, -15 - r * 4.4); c.lineTo(9, -15 - r * 4.4); c.stroke(); for (let q = 0; q < 4; q++) { const x = -15 + q * 6 + (r % 2) * 3; c.beginPath(); c.moveTo(x, -11 - r * 4.4); c.lineTo(x, -15 - r * 4.4); c.stroke(); } }
        c.fillStyle = '#1a0a05'; c.beginPath(); c.moveTo(-10, -11); c.lineTo(-10, -22); c.arc(-3, -22, 7, Math.PI, 0); c.lineTo(4, -11); c.fill();
        const g = c.createRadialGradient(-3, -14, 1, -3, -14, 9); g.addColorStop(0, `rgba(255,240,170,${0.8 + 0.2 * pr})`); g.addColorStop(0.5, 'rgba(255,120,40,0.9)'); g.addColorStop(1, 'rgba(160,30,10,0.3)'); c.fillStyle = g; c.beginPath(); c.ellipse(-3, -14, 6, 4.5, 0, 0, TAU); c.fill();
        c.fillStyle = '#6a3424'; c.fillRect(-12, -58, 8, 20); c.fillStyle = '#3a2416'; c.fillRect(-13, -60, 10, 3);
        for (let q = 0; q < 4; q++) { const ph = (t * 0.4 + q / 4) % 1; c.fillStyle = `rgba(120,115,110,${0.5 * (1 - ph)})`; c.beginPath(); c.arc(-8 + ph * 10 + Math.sin(ph * 6) * 2, -62 - ph * 18, 2.5 + ph * 5, 0, TAU); c.fill(); }
        c.fillStyle = '#3a3a40'; c.beginPath(); c.moveTo(11, -11); c.lineTo(13, -15); c.lineTo(10, -16); c.lineTo(10, -18); c.lineTo(22, -18); c.quadraticCurveTo(25, -17, 24, -16); c.lineTo(19, -15); c.lineTo(21, -11); c.fill();
        [[16, 0], [20, 0], [24, 0], [18, -3.6], [22, -3.6], [20, -7.2]].forEach(([px, py]) => { c.fillStyle = '#2b2b2b'; c.beginPath(); c.arc(px - 2, py - 1.8, 1.9, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(px - 2.6, py - 2.4, 0.6, 0, TAU); c.fill(); });
        c.fillStyle = '#ff9a4a'; for (let q = 0; q < 3; q++) { const ph = (t * 1.5 + q / 3) % 1; c.globalAlpha = 1 - ph; c.beginPath(); c.arc(-3 + Math.sin(q * 3 + ph * 5) * 4, -16 - ph * 14, 0.9, 0, TAU); c.fill(); } c.globalAlpha = 1;
      },
    };
    function drawShrineScene(x, gy, k, t, i, sc) {
      const col = SHR_COL[k] || '#fff', pr = 0.6 + 0.4 * Math.sin(t * 2.4 + i * 1.7), S = sc || 1.05;
      c.save(); c.translate(x, gy); c.scale(S, S);
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(0, 0, 26, 4, 0, 0, TAU); c.fill();
      const gl = c.createRadialGradient(0, -36, 2, 0, -36, 40); gl.addColorStop(0, col + '55'); gl.addColorStop(1, col + '00'); c.fillStyle = gl; c.fillRect(-42, -80, 84, 80);
      (SHRINES[k] || SHRINES.dmg)(t, pr);
      c.restore();
    }
    // Schuss-Bot (Runde 10, Nico): steht statt des Schützen hinter der Kanone. Zielt mit rot leuchtendem Visier,
    // drückt beim Auslösen mit dem Greifarm den Abzug, wird vom Rückstoß gerüttelt; die Brustanzeige zeigt die Wartezeit.
    const GB_COL = ['#3fa9f5', '#3fa9f5', '#3fa9f5', '#5ee07a', '#5ee07a', '#b58cff', '#b58cff', '#ff9d4d', '#ffd23f', '#ffd23f'];
    function drawGunBot(v, gy) {
      const g = v.gbot, x = v.playerX, t = v.time, act = v.act || 0, fire = v.pose === 'fire', aim = g.aim || v.pose === 'aim' ? 1 : 0;
      const u = 1 - act, k = fire ? (u < 0.2 ? Math.sin(u / 0.2 * Math.PI / 2) : Math.max(0, 1 - (u - 0.2) / 0.8)) : 0, hop = fire ? Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.05) / 0.35))) : 0;
      const col = GB_COL[Math.min(9, g.lv)], dark = '#3a414c', metal = '#c8ced6', PS = 1.18;
      c.save(); c.translate(x - 3 * hop, gy - 1.5 * hop); c.scale(PS, PS);
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(0, 0, 13, 3, 0, 0, TAU); c.fill();
      // Ketten-Fahrwerk
      c.fillStyle = dark; rr(c, -11, -7, 22, 7, 3.5); c.fill(); c.fillStyle = '#6d7680'; for (let q = 0; q < 4; q++) { c.beginPath(); c.arc(-7.5 + q * 5, -3.5, 2, 0, TAU); c.fill(); }
      c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 0.8; for (let q = 0; q < 8; q++) { const o = ((q * 3 + t * (fire ? 12 : 0)) % 24) - 11; c.beginPath(); c.moveTo(o, -7); c.lineTo(o, -6); c.stroke(); }
      // Teleskop-Hals und Rumpf
      c.fillStyle = '#8a929c'; c.fillRect(-2.5, -12, 5, 5);
      const bob = Math.sin(t * 2.4) * 0.5 - aim * 1.2;
      c.save(); c.translate(0, bob); c.rotate(-0.06 * hop + 0.04 * aim);
      const bg = c.createLinearGradient(-10, 0, 10, 0); bg.addColorStop(0, '#9aa3ad'); bg.addColorStop(0.45, '#eef1f4'); bg.addColorStop(1, '#8a929c');
      c.fillStyle = 'rgba(30,30,40,0.5)'; rr(c, -10.8, -35.8, 21.6, 25.6, 5); c.fill(); c.fillStyle = bg; rr(c, -10, -35, 20, 24, 5); c.fill();
      c.fillStyle = col; c.fillRect(-10, -31, 20, 2.2); c.fillRect(-10, -15, 20, 1.6);
      // Brustanzeige: Wartebalken bzw. „FEUER“
      c.fillStyle = '#1b2230'; rr(c, -6.5, -27, 13, 8, 2); c.fill();
      const p = g.aim || fire ? 1 : Math.min(1, g.t / g.wait); c.fillStyle = fire ? '#ffd23f' : g.aim ? '#ff4a4a' : col; c.fillRect(-5.5, -22.5, 11 * p, 2.5);
      c.fillStyle = g.aim && Math.sin(t * 16) > 0 ? '#ff4a4a' : 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(-3.5, -25, 0.9, 0, TAU); c.arc(-0.5, -25, 0.9, 0, TAU); c.fill();
      c.fillStyle = 'rgba(60,70,80,0.5)'; [[-8, -33], [8, -33], [-8, -13], [8, -13]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 0.7, 0, TAU); c.fill(); });
      // Kopf mit Visier, Antenne und „Augen“, die beim Zielen zur Kanone schauen
      c.save(); c.translate(0, -36); c.rotate(aim * -0.08 + k * 0.1);
      c.fillStyle = metal; rr(c, -8, -15, 16, 13, 5); c.fill(); c.strokeStyle = 'rgba(30,30,40,0.45)'; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#1b2230'; rr(c, -5, -12, 12, 6, 3); c.fill();
      const eyeC = g.aim ? '#ff4a4a' : fire ? '#ffd23f' : '#7ff6ff', look = aim ? 2 : Math.sin(t * 0.9) * 1.6, blink = !aim && (t * 0.3) % 1 < 0.04;
      c.fillStyle = eyeC; c.shadowColor = eyeC; c.shadowBlur = 6; if (blink) { c.fillRect(-2.5 + look, -9.2, 3, 0.8); c.fillRect(2.5 + look, -9.2, 3, 0.8); } else { c.beginPath(); c.arc(-1 + look, -9, 1.5, 0, TAU); c.arc(4 + look, -9, 1.5, 0, TAU); c.fill(); } c.shadowBlur = 0;
      if (g.aim) { c.strokeStyle = 'rgba(255,74,74,0.35)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(6, -9); c.lineTo(40, -2); c.stroke(); } // Ziel-Laser
      c.strokeStyle = '#6d7680'; c.lineWidth = 1; c.beginPath(); c.moveTo(-3, -15); c.lineTo(-5, -21); c.stroke(); c.fillStyle = Math.sin(t * 5) > 0 ? col : '#2a3440'; c.beginPath(); c.arc(-5, -21.5, 1.6, 0, TAU); c.fill();
      c.fillStyle = '#8a929c'; c.beginPath(); c.arc(-8, -8.5, 2.2, 0, TAU); c.fill();
      c.restore();
      // hinterer Arm hält eine Ölkanne, vorderer Greifarm geht zum Abzug, drückt beim Feuern zu
      const arm = (sx, sy, hx, hy, w) => { c.strokeStyle = 'rgba(30,30,40,0.5)'; c.lineWidth = w + 1.4; c.beginPath(); c.moveTo(sx, sy); c.lineTo((sx + hx) / 2, (sy + hy) / 2 + 3); c.lineTo(hx, hy); c.stroke(); c.strokeStyle = '#9aa3ad'; c.lineWidth = w; c.stroke(); c.fillStyle = dark; c.beginPath(); c.arc((sx + hx) / 2, (sy + hy) / 2 + 3, w * 0.55, 0, TAU); c.fill(); };
      c.lineCap = 'round';
      arm(-8, -30, -12, -18 + Math.sin(t * 2) * 0.6, 3); c.fillStyle = '#c0392b'; rr(c, -15, -19, 6, 6, 1.5); c.fill(); c.fillStyle = '#8a929c'; c.fillRect(-12.5, -22, 1.4, 3);
      const hx = 14 + 4 * aim + 6 * k, hy = -26 + 2 * aim + 5 * k;
      arm(8, -30, hx, hy, 3.2);
      c.save(); c.translate(hx, hy); c.rotate(0.3 + k * 0.4); const cl = 1 - 0.7 * Math.max(k, aim * 0.4); c.strokeStyle = '#4a515c'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(4, -2.5 * cl - 0.6); c.moveTo(0, 0); c.lineTo(4, 2.5 * cl + 0.6); c.stroke(); c.restore();
      c.restore();
      if (fire && k > 0.4) { c.fillStyle = `rgba(230,230,230,${0.6 * k})`; c.beginPath(); c.arc(-6, -46 - (1 - k) * 10, 3 + (1 - k) * 4, 0, TAU); c.arc(-11, -50 - (1 - k) * 14, 2.4 + (1 - k) * 3, 0, TAU); c.fill(); } // Dampf beim Drücken
      c.restore();
      // Hinweis über dem Bot
      c.font = '700 10px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const lab = g.aim ? 'Zielt …' : fire ? 'Feuer!' : 'Bot Stufe ' + g.lv; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.55)'; c.strokeText(lab, x, gy - 76); c.fillStyle = g.aim ? '#ff8a7a' : '#bff8ff'; c.fillText(lab, x, gy - 76);
    }
    // Schrein-Vorschau für den Shop: dasselbe detaillierte Bauwerk, größer
    function drawShrine(cv, k, age, t) {
      const keep = c; c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
      drawShrineScene(cv.width / 2, cv.height - 4, k, t || 1.3, 0, cv.height / 84);
      c = keep;
    }

    // ---------- Flieger ----------
    function drawFlyer(v, f) {
      const x = v.x0 + f.x * v.scale, y = v.groundY - f.y * v.scale;
      if (x < -40 || x > W + 40 || y < -40) return;
      c.save(); c.translate(x, y);
      if (f.big) { // der eine, starke Vogel: leuchtender Schein, damit man ihn gut sieht
        if (!f.hit) { const pr = 0.75 + 0.25 * Math.sin(v.time * 5 + f.ph), g = c.createRadialGradient(0, 0, 4, 0, 0, 34); g.addColorStop(0, `rgba(127,246,255,${0.45 * pr})`); g.addColorStop(1, 'rgba(127,246,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 34, 0, TAU); c.fill();
          c.strokeStyle = `rgba(255,255,255,${0.5 * pr})`; c.lineWidth = 1.5; c.setLineDash([3, 4]); c.beginPath(); c.arc(0, 0, 24 + 3 * pr, 0, TAU); c.stroke(); c.setLineDash([]); }
        c.scale(1.7, 1.7);
      }
      if (f.vx < 0) c.scale(-1, 1);
      if (f.hit) c.globalAlpha = 0.4;
      const flap = Math.sin(v.time * 10 + f.ph) * 6;
      const type = f.type;
      if (type <= 4) { // Vögel / Flugsaurier
        const col = ['#7a4a2a', '#e8e8e8', '#222', '#6b4a2a', '#8a6a4a'][type];
        const sz = type === 0 ? 1.5 : 1;
        c.strokeStyle = col; c.lineWidth = 3 * sz; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-12 * sz, -flap * sz); c.quadraticCurveTo(-5 * sz, -2, 0, 0); c.quadraticCurveTo(5 * sz, -2, 12 * sz, -flap * sz); c.stroke();
        c.fillStyle = col; c.beginPath(); c.ellipse(0, 1, 5 * sz, 3 * sz, 0, 0, TAU); c.fill();
        if (type === 1) { c.strokeStyle = '#e8e8e8'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(4, 0); c.lineTo(12, -4); c.stroke(); }
      } else if (type === 5) { // Heißluftballon
        c.fillStyle = '#d9473b'; c.beginPath(); c.arc(0, -10, 13, 0, TAU); c.fill(); c.fillStyle = '#f2c14e'; c.fillRect(-2, -23, 4, 26);
        c.strokeStyle = '#5a3d1f'; c.lineWidth = 1; c.beginPath(); c.moveTo(-8, 0); c.lineTo(-4, 10); c.moveTo(8, 0); c.lineTo(4, 10); c.stroke();
        c.fillStyle = '#8a5a2b'; c.fillRect(-5, 9, 10, 6);
      } else if (type === 6) { // Zeppelin
        c.fillStyle = '#bfb8a8'; c.beginPath(); c.ellipse(0, 0, 26, 9, 0, 0, TAU); c.fill(); c.fillStyle = '#6b655c'; c.fillRect(-6, 8, 12, 4);
        c.beginPath(); c.moveTo(-24, 0); c.lineTo(-32, -8); c.lineTo(-32, 8); c.fill();
      } else if (type === 7) { // Düsenjet
        c.fillStyle = '#9aa4ad'; c.beginPath(); c.moveTo(18, 0); c.lineTo(-14, -4); c.lineTo(-14, 4); c.fill();
        c.beginPath(); c.moveTo(2, 0); c.lineTo(-8, -12); c.lineTo(-10, 0); c.fill(); c.beginPath(); c.moveTo(-12, 0); c.lineTo(-18, -8); c.lineTo(-16, 0); c.fill();
      } else { // Drohne
        c.fillStyle = '#3b3190'; rr(c, -8, -3, 16, 6, 2); c.fill(); c.strokeStyle = '#7ff6ff'; c.lineWidth = 2;
        [-10, 10].forEach(dx => { c.beginPath(); c.moveTo(dx - 6 * Math.cos(v.time * 30), -6); c.lineTo(dx + 6 * Math.cos(v.time * 30), -6); c.stroke(); });
      }
      c.restore();
    }

    function star(x, y, r, rot, col) {
      c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.beginPath();
      for (let i = 0; i < 10; i++) { const rad = i % 2 ? r * 0.45 : r, a = i * Math.PI / 5 - Math.PI / 2; c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
      c.closePath(); c.fill(); c.strokeStyle = 'rgba(120,70,0,0.6)'; c.lineWidth = 1; c.stroke(); c.restore();
    }

    // ---------- Timing-Leiste ----------
    function drawBar(v) {
      const b = v.bar; if (!b) return;
      const bw = Math.min(W - 40, 420), bh = 22, x = (W - bw) / 2, y = 16;
      c.fillStyle = 'rgba(0,0,0,0.45)'; rr(c, x - 6, y - 6, bw + 12, bh + 12, 12); c.fill();
      // Zonen: rot | gelb | grün | gelb | rot
      const z = b.zone / 2, yz = z + 0.15;
      const seg = [[0, 0.5 - yz, '#e2473b'], [0.5 - yz, 0.5 - z, '#f2c14e'], [0.5 - z, 0.5 + z, '#4ccf6a'], [0.5 + z, 0.5 + yz, '#f2c14e'], [0.5 + yz, 1, '#e2473b']];
      c.save(); rr(c, x, y, bw, bh, 8); c.clip();
      seg.forEach(([a, e, col]) => { c.fillStyle = col; c.fillRect(x + a * bw, y, (e - a) * bw + 0.5, bh); });
      c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(x + (0.5 - z * 0.3) * bw, y, z * 0.6 * bw, bh); // Perfekt-Mitte
      c.restore();
      const mx = x + b.pos * bw;
      c.fillStyle = '#fff'; c.strokeStyle = '#222'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(mx, y + bh + 2); c.lineTo(mx - 7, y + bh + 12); c.lineTo(mx + 7, y + bh + 12); c.closePath(); c.fill(); c.stroke();
      rr(c, mx - 2.5, y - 4, 5, bh + 8, 2); c.fill(); c.stroke();
      c.font = '700 13px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top';
      c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 3;
      const t = 'Jetzt tippen – im Grünen auslösen!';
      c.strokeText(t, W / 2, y + bh + 16); c.fillText(t, W / 2, y + bh + 16);
    }

    // ---------- Anbauteile: Kanone ändert sich mit jedem Upgrade im Zeitalter ----------
    function drawAddons(v, x, gy, age, ang, cur) {
      const a = ang * Math.PI / 180, B = MUZ[age], len = Math.max(26, B[2] * lenF(cur));
      const px = x, py = gy + B[1] - LIFT[standTier(cur)] - (age === 0 ? 4 * cur.kraft : 0), dx = Math.cos(a), dy = -Math.sin(a), nx = -dy, ny = dx; // n = senkrecht (nach oben)
      const at = f => [px + dx * len * f, py + dy * len * f];
      // Zielhilfe: Kimme, Zielfernrohr, Laserpunkt
      if (cur.ziel >= 1) { const [qx, qy] = at(0.85); c.strokeStyle = '#222'; c.lineWidth = 2; c.beginPath(); c.moveTo(qx, qy); c.lineTo(qx - nx * 9, qy - ny * 9); c.stroke(); }
      if (cur.ziel >= 2) { const [q1x, q1y] = at(0.35), [q2x, q2y] = at(0.65); c.strokeStyle = '#1d1d22'; c.lineWidth = 5; c.beginPath(); c.moveTo(q1x - nx * 9, q1y - ny * 9); c.lineTo(q2x - nx * 9, q2y - ny * 9); c.stroke(); c.fillStyle = '#7ff6ff'; c.beginPath(); c.arc(q2x - nx * 9, q2y - ny * 9, 2, 0, TAU); c.fill(); }
      if (cur.ziel >= 3) { const [qx, qy] = at(1); c.strokeStyle = 'rgba(255,40,40,0.7)'; c.lineWidth = 1.5; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(qx, qy); c.lineTo(qx + dx * 40, qy + dy * 40); c.stroke(); c.setLineDash([]); }
      // Glück: Wimpel, Sternanhänger, Kleeblatt
      if (cur.gluck >= 1) { c.strokeStyle = '#3b2b1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 16, gy); c.lineTo(x + 16, gy - 30); c.stroke(); c.fillStyle = '#ff5ab4'; c.beginPath(); c.moveTo(x + 16, gy - 30); c.lineTo(x + 28, gy - 26 + Math.sin(v.time * 5) * 1.5); c.lineTo(x + 16, gy - 22); c.fill(); }
      if (cur.gluck >= 2) { const [qx, qy] = at(0.5); c.strokeStyle = '#c9a46a'; c.lineWidth = 1; c.beginPath(); c.moveTo(qx, qy); c.lineTo(qx, qy + 9); c.stroke(); star(qx, qy + 12, 4, Math.sin(v.time * 3) * 0.4, '#ffd23f'); }
      if (cur.gluck >= 3) { c.fillStyle = '#3fae4a'; [[-3, 0], [3, 0], [0, -3], [0, 3]].forEach(([ox, oy]) => { c.beginPath(); c.arc(x + 22 + ox, gy - 6 + oy, 2.6, 0, TAU); c.fill(); }); }
      // Werkbank-Teile (Runde 10): selbst gebaute Anbauteile
      const K = v.craft || {}, hw = 7;
      const band = (f, col, w) => { const [qx, qy] = at(f); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(qx - nx * hw, qy - ny * hw); c.lineTo(qx + nx * hw, qy + ny * hw); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(qx - nx * hw - dx, qy - ny * hw - dy); c.lineTo(qx + nx * hw - dx, qy + ny * hw - dy); c.stroke(); c.lineCap = 'butt'; };
      for (let q = 0; q < (K.rohr || 0); q++) band([0.5, 0.68, 0.84][q], '#c98a2e', 3.2);
      if (K.form) { band(0.98, K.form >= 3 ? '#ffd23f' : '#d9a93a', 4.5); if (K.form >= 2) band(0.93, '#8a6a1a', 2); if (K.form >= 3) { const [qx, qy] = at(1); c.fillStyle = `rgba(255,220,120,${0.25 + 0.15 * Math.sin(v.time * 5)})`; c.beginPath(); c.arc(qx, qy, 8, 0, TAU); c.fill(); } }
      if (K.visier) { const [a1x, a1y] = at(0.12), [a2x, a2y] = at(0.12 + 0.16 * (1 + K.visier * 0.4)), o = 12 + K.visier; c.strokeStyle = '#5a3a1f'; c.lineWidth = 2; [[a1x, a1y], [a2x, a2y]].forEach(([qx, qy]) => { c.beginPath(); c.moveTo(qx - nx * 6, qy - ny * 6); c.lineTo(qx - nx * o, qy - ny * o); c.stroke(); });
        c.strokeStyle = '#b87333'; c.lineWidth = 4 + K.visier; c.beginPath(); c.moveTo(a1x - nx * o, a1y - ny * o); c.lineTo(a2x - nx * o, a2y - ny * o); c.stroke(); c.fillStyle = '#bff4ff'; c.beginPath(); c.arc(a2x - nx * o, a2y - ny * o, 2 + K.visier * 0.6, 0, TAU); c.fill(); if (Math.sin(v.time * 2) > 0.85) { c.fillStyle = '#fff'; c.beginPath(); c.arc(a2x - nx * o + 1, a2y - ny * o - 1, 1.2, 0, TAU); c.fill(); } }
      if (K.lunte) { const [qx, qy] = at(0.02); const n = 1 + K.lunte; c.strokeStyle = '#a0522d'; c.lineWidth = 1.4; c.beginPath(); for (let q = 0; q <= n * 6; q++) { const t2 = q / 6, rr2 = 3 + t2 * 0.3; c.lineTo(qx - dx * 6 + Math.cos(t2 * TAU) * rr2, qy - dy * 6 - 6 + Math.sin(t2 * TAU) * rr2 * 0.5 - t2 * 1.2); } c.stroke();
        c.strokeStyle = '#ffd23f'; c.lineWidth = 1; c.beginPath(); c.moveTo(qx - dx * 6 - 4, qy - dy * 6 - 6); c.lineTo(qx - dx * 6 - 4, qy - dy * 6 - 10 - n * 1.2); c.stroke(); if (K.lunte >= 2) { c.fillStyle = Math.sin(v.time * 20) > 0 ? '#ffd23f' : '#ff8a3a'; c.beginPath(); c.arc(qx - dx * 6 - 4, qy - dy * 6 - 11 - n * 1.2, 1.8, 0, TAU); c.fill(); } }
      if (v.craftFx) { const k = v.craftFx.t, [qx, qy] = at(0.5); for (let q = 0; q < 10; q++) { const an = q / 10 * TAU + k * 3, r = 12 + k * 20; c.globalAlpha = Math.max(0, 1 - k / 3); star(qx + Math.cos(an) * r, qy + Math.sin(an) * r * 0.7, 3.5, k * 4, q % 2 ? '#ffd23f' : '#fff'); } c.globalAlpha = 1; }
    }

    // ---------- Ereignisse ----------
    function drawEvent(v, e) {
      const X = x => v.x0 + x * v.scale, Y = y => v.groundY - y * v.scale;
      if (e.type === 'wind') {
        const dir = Math.sign(e.wind);
        c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5;
        for (let i = 0; i < 14; i++) {
          const x = ((i * 137 + v.time * 160 * dir) % (W + 80) + W + 80) % (W + 80) - 40, y = 40 + (i * 53) % (v.groundY - 80);
          c.beginPath(); c.moveTo(x, y); c.lineTo(x - 22 * dir, y); c.stroke();
        }
      } else if (e.type === 'storm') {
        e.clouds.forEach(cl => {
          const x = X(cl.x), y = Y(cl.y), r = Math.max(18, cl.r * v.scale);
          c.fillStyle = 'rgba(70,72,90,0.75)';
          c.beginPath(); c.arc(x, y, r, 0, TAU); c.arc(x + r * 0.8, y + r * 0.2, r * 0.75, 0, TAU); c.arc(x - r * 0.8, y + r * 0.25, r * 0.7, 0, TAU); c.fill();
          c.strokeStyle = '#ffe14d'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + r * 0.6); c.lineTo(x - 4, y + r * 1.1); c.lineTo(x + 3, y + r * 1.1); c.lineTo(x - 2, y + r * 1.6); c.stroke();
        });
      } else if (e.type === 'bonusGround' && !e.got) {
        const x = X(e.at), w = Math.max(14, e.w * 2 * v.scale), gy = v.groundY;
        c.fillStyle = 'rgba(255,210,63,0.35)'; c.fillRect(x - w / 2, gy - 3, w, 6);
        c.fillStyle = '#8a5a2b'; rr(c, x - 9, gy - 14, 18, 13, 3); c.fill(); c.fillStyle = '#ffd23f'; c.fillRect(x - 9, gy - 10, 18, 2.5); c.fillRect(x - 2, gy - 12, 4, 5);
        if (Math.sin(v.time * 6) > 0) star(x + 10, gy - 18, 3, 0, '#fff6b0');
      } else if (e.type === 'mole') { // Maulwurfshügel; beim Stoß springt der Maulwurf heraus
        const x = X(e.at), gy = v.groundY, w = Math.max(18, e.w * 2 * v.scale), pop = e.pop || 0, jump = Math.sin(pop * Math.PI) * 26;
        c.fillStyle = 'rgba(126,227,255,0.25)'; c.fillRect(x - w / 2, gy - 2, w, 4);
        c.fillStyle = '#6b4423'; c.beginPath(); c.ellipse(x, gy, Math.min(w / 2, 20), 9, 0, Math.PI, 0); c.fill();
        c.fillStyle = '#8a5a2b'; [[-6, -5], [5, -6], [0, -8]].forEach(([dx, dy]) => { c.beginPath(); c.arc(x + dx, gy + dy, 2, 0, TAU); c.fill(); });
        const peek = pop > 0 ? jump + 6 : 3 + Math.max(0, Math.sin(v.time * 1.7)) * 5, my = gy - 6 - peek;
        c.save(); c.beginPath(); c.rect(x - 30, my - 30, 60, gy - 6 - my + 30 + (pop > 0 ? 10 : 0)); c.clip();
        c.fillStyle = '#3b3436'; c.beginPath(); c.ellipse(x, my + 4, 8, 9, 0, 0, TAU); c.fill();
        c.fillStyle = '#ff9ab0'; c.beginPath(); c.arc(x + 7, my + 1, 2.4, 0, TAU); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 3, my - 2, 1.2, 0, TAU); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(x + 3.2, my - 2, 0.7, 0, TAU); c.fill();
        c.fillStyle = '#f2c4b0'; [-1, 1].forEach(sd => { c.beginPath(); c.ellipse(x + sd * 8, my + 6 - (pop > 0 ? 6 : 0), 3.5, 2, sd * (pop > 0 ? -0.8 : 0.3), 0, TAU); c.fill(); });
        if (pop > 0) { c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x, my - 12, 3, 0, TAU); c.fill(); }
        c.restore();
        if (pop > 0.5) { c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(x + k * 10, gy - 30 - jump); c.lineTo(x + k * 14, gy - 40 - jump); c.stroke(); } }
      } else if (e.type === 'plant') { // Schnapppflanze: Stiel und Fangmaul, schnappt beim Fang zu
        const x = X(e.at), gy = v.groundY, hp = Math.max(30, e.h * v.scale), r = Math.max(12, e.r * v.scale), sway = Math.sin(v.time * 1.5) * 4;
        const hx = x + sway, hy = gy - hp, snap = e.snap || 0, open = snap > 0 ? Math.max(0, 1 - snap * 3) * 0.6 : 0.55 + 0.15 * Math.sin(v.time * 3);
        c.strokeStyle = '#3f7a2a'; c.lineWidth = Math.max(3, r * 0.25); c.beginPath(); c.moveTo(x, gy); c.quadraticCurveTo(x - 10, gy - hp * 0.5, hx, hy + r * 0.4); c.stroke();
        c.fillStyle = '#4f9a3a'; [[-1, 0.35], [1, 0.6]].forEach(([sd, f]) => { c.beginPath(); c.ellipse(x + sd * 9 - 4 * f, gy - hp * f * 0.6, 10, 4, sd * 0.5, 0, TAU); c.fill(); });
        c.save(); c.translate(hx, hy);
        [-1, 1].forEach(sd => { c.save(); c.rotate(sd * open); c.fillStyle = '#4caf50'; c.beginPath(); c.ellipse(r * 0.6, 0, r * 0.75, r * 0.42, 0, sd < 0 ? Math.PI : 0, sd < 0 ? TAU : Math.PI); c.fill();
          c.fillStyle = '#e2473b'; c.beginPath(); c.ellipse(r * 0.6, 0, r * 0.6, r * 0.28, 0, sd < 0 ? Math.PI : 0, sd < 0 ? TAU : Math.PI); c.fill();
          c.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { const tx = r * (0.1 + k * 0.24); c.beginPath(); c.moveTo(tx - 2, 0); c.lineTo(tx, sd * r * 0.38); c.lineTo(tx + 2, 0); c.fill(); } c.restore(); });
        if (e.ate) { c.fillStyle = '#555'; c.beginPath(); c.arc(r * 0.6, 0, 3, 0, TAU); c.fill(); }
        c.restore();
      } else if (e.type === 'bonusAir' && !e.got) {
        const x = X(e.x), y = Y(e.y + Math.sin(v.time * 1.5) * e.r * 0.5), r = Math.max(9, e.r * v.scale);
        c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y + r); c.lineTo(x, y + r + 16); c.stroke();
        c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(x, y, r * 0.85, r, 0, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.35, r * 0.2, 0, TAU); c.fill();
        c.font = `700 ${Math.round(r)}px Fredoka, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#8a5a00'; c.fillText('$', x, y + 1);
      } else if (e.type === 'portal') { // zwei wirbelnde Portale, gestrichelte Verbindung
        const ring = (x, y, r, col, dir) => { const fl = e.flash || 0;
          const g = c.createRadialGradient(x, y, r * 0.1, x, y, r * 1.5); g.addColorStop(0, `rgba(${col},${0.5 + fl * 0.5})`); g.addColorStop(0.6, `rgba(${col},0.18)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.5, 0, TAU); c.fill();
          c.lineWidth = 2.5; for (let q = 0; q < 3; q++) { c.strokeStyle = `rgba(${col},${0.9 - q * 0.25})`; c.beginPath(); c.ellipse(x, y, r * (1 - q * 0.25), r * (1.3 - q * 0.3), 0, v.time * 3 * dir + q, v.time * 3 * dir + q + 4.4); c.stroke(); }
          c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r * 0.18, 0, TAU); c.fill(); };
        const r = Math.max(13, e.r * v.scale); ring(X(e.ax), Y(e.ay), r, '181,140,255', 1); ring(X(e.bx), Y(e.by), r * 0.85, '127,246,255', -1);
        c.save(); c.setLineDash([3, 6]); c.strokeStyle = 'rgba(214,184,255,0.45)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(e.ax) + r, Y(e.ay)); c.quadraticCurveTo((X(e.ax) + X(e.bx)) / 2, Math.min(Y(e.ay), Y(e.by)) - 30, X(e.bx) - r, Y(e.by)); c.stroke(); c.restore();
      } else if (e.type === 'trampolin') { // Trampolin mit Federn, Beinen und gespannter Matte
        const x = X(e.at), gy = v.groundY, w = Math.max(30, e.w * 2 * v.scale), bo = (e.boing || 0), dip = Math.sin(bo * 18) * bo * 6;
        c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x, gy, w * 0.55, 4, 0, 0, TAU); c.fill();
        c.strokeStyle = '#3a3a44'; c.lineWidth = 3; [-0.42, -0.15, 0.15, 0.42].forEach(f => { c.beginPath(); c.moveTo(x + f * w, gy - 12); c.lineTo(x + f * w * 1.1, gy); c.stroke(); });
        c.fillStyle = '#2f6fd6'; c.beginPath(); c.ellipse(x, gy - 13, w / 2, 5, 0, 0, TAU); c.fill();
        c.fillStyle = '#1b2430'; c.beginPath(); c.ellipse(x, gy - 13 + dip * 0.5, w / 2 - 5, 3.2 + Math.abs(dip) * 0.3, 0, 0, TAU); c.fill();
        c.strokeStyle = '#8a929c'; c.lineWidth = 1; for (let q = 0; q < 14; q++) { const a0 = q / 14 * TAU, px = x + Math.cos(a0) * (w / 2 - 2.5), py = gy - 13 + Math.sin(a0) * 4; c.beginPath(); c.moveTo(px, py); c.lineTo(x + Math.cos(a0) * (w / 2 - 5), gy - 13 + dip * 0.5 + Math.sin(a0) * 3); c.stroke(); }
        c.fillStyle = '#ffd23f'; c.font = '700 11px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillText('⇡', x, gy - 20 - Math.abs(Math.sin(v.time * 4)) * 4);
      } else if (e.type === 'regenbogen') { // Regenbogen-Bogen über dem Boden, sanft schimmernd
        const x = X(e.cx), gy = v.groundY, R = e.R * v.scale, bw = Math.max(10, e.band * v.scale);
        ['#ff5a5a', '#ff9a3d', '#ffd23f', '#5ee07a', '#4bb8ff', '#7a5aff', '#c07aff'].forEach((cl, q) => { c.strokeStyle = cl; c.globalAlpha = 0.55 + 0.15 * Math.sin(v.time * 2 + q); c.lineWidth = bw / 7 + 0.6; c.beginPath(); c.arc(x, gy, R + bw / 2 - (q + 0.5) * bw / 7, Math.PI, 0); c.stroke(); });
        c.globalAlpha = 1; [x - R, x + R].forEach(px => { c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.arc(px - 6, gy - 4, 7, 0, TAU); c.arc(px + 4, gy - 6, 9, 0, TAU); c.arc(px + 12, gy - 3, 6, 0, TAU); c.fill(); });
      } else if (e.type === 'ufo') { // UFO mit Kuppel, Lichtern und Traktorstrahl
        const x = X(e.curX != null ? e.curX : e.x), y = Y(e.y) + Math.sin(v.time * 2) * 3, gy = v.groundY, w = Math.max(18, e.w * v.scale);
        const g = c.createLinearGradient(x, y, x, gy); g.addColorStop(0, 'rgba(182,255,154,0.45)'); g.addColorStop(1, 'rgba(182,255,154,0.05)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 8, y + 6); c.lineTo(x + 8, y + 6); c.lineTo(x + w, gy); c.lineTo(x - w, gy); c.fill();
        c.strokeStyle = 'rgba(220,255,200,0.35)'; c.lineWidth = 1; for (let q = 0; q < 4; q++) { const f = ((v.time * 0.8 + q / 4) % 1), yy = y + 6 + (gy - y - 6) * (1 - f), ww = 8 + (w - 8) * (1 - f); c.beginPath(); c.ellipse(x, yy, ww, ww * 0.18, 0, 0, TAU); c.stroke(); }
        c.fillStyle = 'rgba(190,240,255,0.85)'; c.beginPath(); c.ellipse(x, y - 4, 9, 8, 0, Math.PI, 0); c.fill(); c.fillStyle = '#5ee07a'; c.beginPath(); c.arc(x, y - 6, 3, 0, TAU); c.fill(); c.fillStyle = '#111'; c.fillRect(x - 1.8, y - 7, 1.2, 1.2); c.fillRect(x + 0.6, y - 7, 1.2, 1.2);
        c.fillStyle = lg(0, y - 4, 0, y + 6, ['#e8eef5', '#7d8690']); c.beginPath(); c.ellipse(x, y + 1, 24, 6.5, 0, 0, TAU); c.fill(); c.fillStyle = '#5d6a78'; c.beginPath(); c.ellipse(x, y + 4, 12, 3, 0, 0, TAU); c.fill();
        for (let q = 0; q < 6; q++) { const a0 = v.time * 3 + q / 6 * TAU, px = x + Math.cos(a0) * 19, on = Math.sin(a0) > 0; if (!on) continue; c.fillStyle = ['#ff5a5a', '#ffd23f', '#5ee07a', '#4bb8ff', '#ff5ab4', '#7ff6ff'][q]; c.beginPath(); c.arc(px, y + 1 + Math.sin(a0) * 2, 1.8, 0, TAU); c.fill(); }
      } else if (e.type === 'tornado') { // Trichter aus rotierenden Bändern mit Trümmern
        const x = X(e.at), gy = v.groundY, h = Math.max(90, e.h * v.scale), w0 = Math.max(14, e.w * v.scale), sp = 1 + 2 * (e.spin || 0);
        for (let q = 0; q < 16; q++) { const f = q / 16, y = gy - f * h, w = w0 * (0.4 + f * 1.8), sx = x + Math.sin(v.time * 2 + f * 4) * w0 * 0.5;
          c.strokeStyle = `rgba(200,210,225,${0.55 - f * 0.25})`; c.lineWidth = 3; c.beginPath(); c.ellipse(sx, y, w, w * 0.22, 0, v.time * 6 * sp + q, v.time * 6 * sp + q + 3.6); c.stroke(); }
        c.fillStyle = 'rgba(110,90,70,0.8)'; for (let q = 0; q < 8; q++) { const f = ((v.time * 0.4 * sp + q / 8) % 1), a = v.time * 7 * sp + q * 2, rr2 = w0 * (0.5 + f * 1.8); c.fillRect(x + Math.cos(a) * rr2, gy - f * h + Math.sin(a) * rr2 * 0.2, 3, 3); }
        c.fillStyle = 'rgba(160,140,110,0.4)'; c.beginPath(); c.ellipse(x, gy - 2, w0 * 1.4, 5, 0, 0, TAU); c.fill();
      } else if (e.type === 'comet' && !e.got) { // Sternschnuppe mit Schweif
        const k = v.time % e.per, x = X(e.x0 + e.vx * k), y = Y(e.y0 + e.vy * k), r = Math.max(9, e.r * v.scale * 0.6), dx = -e.vx * v.scale, dy = e.vy * v.scale, L = Math.hypot(dx, dy) || 1;
        const tx = x + dx / L * r * 9, ty = y + dy / L * r * 9, g = c.createLinearGradient(x, y, tx, ty); g.addColorStop(0, 'rgba(255,243,160,0.9)'); g.addColorStop(0.4, 'rgba(127,246,255,0.4)'); g.addColorStop(1, 'rgba(127,246,255,0)');
        c.strokeStyle = g; c.lineCap = 'round'; c.lineWidth = r * 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke(); c.lineCap = 'butt';
        const gl = c.createRadialGradient(x, y, 1, x, y, r * 2.2); gl.addColorStop(0, 'rgba(255,255,255,1)'); gl.addColorStop(0.4, 'rgba(255,243,160,0.8)'); gl.addColorStop(1, 'rgba(255,243,160,0)'); c.fillStyle = gl; c.beginPath(); c.arc(x, y, r * 2.2, 0, TAU); c.fill();
        star(x, y, r * 0.9, v.time * 4, '#fffbe0');
      }
    }
    // Wetter über die ganze Szene (Regen, Nebel, Fallwind)
    function drawWeather(v, e) {
      if (e.type === 'morph') { // Kugelzauber: lila Funken kreisen um die Mündung, kleines Symbol der neuen Kugel
        const m = muzzle(v.gun, v.angle, v.cur), mx = v.x0 + m.x, my = v.groundY + m.y;
        c.save(); for (let i = 0; i < 7; i++) { const an = v.time * 3 + i / 7 * TAU, r = 13 + Math.sin(v.time * 5 + i) * 3; star(mx + Math.cos(an) * r, my + Math.sin(an) * r * 0.7, 2.4, v.time * 4 + i, i % 2 ? '#d9a8ff' : '#fff'); }
        c.font = '14px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.globalAlpha = 0.85 + 0.15 * Math.sin(v.time * 4); c.fillText(e.icon, mx, my - 24 - Math.sin(v.time * 3) * 2); c.restore();
        return;
      }
      if (e.type === 'rain') {
        c.strokeStyle = 'rgba(170,200,255,0.55)'; c.lineWidth = 1.2;
        for (let i = 0; i < 70; i++) { const x = ((i * 71.3 + v.time * 60) % (W + 40)) - 20, y = ((i * 37.7 + v.time * 420) % (v.groundY + 20)) - 20; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 4, y + 12); c.stroke(); }
        c.fillStyle = 'rgba(40,60,90,0.12)'; c.fillRect(0, 0, W, v.groundY);
      } else if (e.type === 'fog') {
        for (let i = 0; i < 6; i++) { const x = ((i * 0.23 + v.time * 0.01 * (1 + i % 3)) % 1.3 - 0.15) * W, y = v.groundY * (0.25 + 0.12 * (i % 5)); const g = c.createRadialGradient(x, y, 10, x, y, W * 0.35); g.addColorStop(0, 'rgba(235,235,240,0.55)'); g.addColorStop(1, 'rgba(235,235,240,0)'); c.fillStyle = g; c.fillRect(0, 0, W, v.groundY); }
      } else if (e.type === 'lowgrav') { // großer Mond, schwebende Lichtblasen, bläulicher Schimmer
        c.fillStyle = 'rgba(120,140,255,0.08)'; c.fillRect(0, 0, W, v.groundY);
        const mx = W * 0.18, my = v.groundY * 0.2, mr = Math.min(W, H) * 0.06; const mg = c.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 2.2); mg.addColorStop(0, 'rgba(230,235,255,0.35)'); mg.addColorStop(1, 'rgba(230,235,255,0)'); c.fillStyle = mg; c.beginPath(); c.arc(mx, my, mr * 2.2, 0, TAU); c.fill();
        c.fillStyle = '#eef0ff'; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill(); c.fillStyle = 'rgba(160,165,200,0.5)'; [[-0.3, -0.2, 0.22], [0.3, 0.25, 0.16], [0.1, -0.4, 0.1]].forEach(([a, b, r]) => { c.beginPath(); c.arc(mx + a * mr, my + b * mr, r * mr, 0, TAU); c.fill(); });
        for (let i = 0; i < 18; i++) { const x = (i * 83.7) % W + Math.sin(v.time + i) * 8, y = v.groundY - ((i * 41 + v.time * 22) % v.groundY); c.strokeStyle = 'rgba(200,215,255,0.5)'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 2 + i % 3, 0, TAU); c.stroke(); }
      } else if (e.type === 'goldrush') { // Münzregen und goldener Schimmer
        c.fillStyle = 'rgba(255,200,60,0.07)'; c.fillRect(0, 0, W, v.groundY);
        for (let i = 0; i < 22; i++) { const x = (i * 61.3) % W, y = ((i * 47 + v.time * 90) % (v.groundY + 20)) - 10, sq = Math.abs(Math.cos(v.time * 4 + i)); c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(x, y, 4.5 * sq + 0.8, 4.5, 0, 0, TAU); c.fill(); c.fillStyle = '#d99a00'; c.beginPath(); c.ellipse(x, y, 2.5 * sq + 0.3, 2.5, 0, 0, TAU); c.fill(); }
      } else if (e.type === 'night') { // Dunkelheit mit Lichtkegel um die Kugel (oder die Kanone), Sterne leuchten durch
        const lx = v.ball ? v.x0 + v.ball.x * v.scale : v.x0 + 20, ly = v.ball ? v.groundY - v.ball.y * v.scale : v.groundY - 30, R = Math.min(W, H) * 0.28;
        const g = c.createRadialGradient(lx, ly, R * 0.15, lx, ly, R); g.addColorStop(0, 'rgba(4,4,20,0)'); g.addColorStop(1, 'rgba(4,4,20,0.82)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * Math.abs(Math.sin(v.time * 2 + i))})`; c.fillRect(hsh(i + 50) * W, hsh(i + 80) * v.groundY * 0.7, 1.5, 1.5); }
        v.stars.forEach(s => { if (s.got) return; const x = v.x0 + s.x * v.scale, y = v.groundY - s.y * v.scale; const sg = c.createRadialGradient(x, y, 2, x, y, 26); sg.addColorStop(0, 'rgba(255,230,120,0.7)'); sg.addColorStop(1, 'rgba(255,230,120,0)'); c.fillStyle = sg; c.beginPath(); c.arc(x, y, 26, 0, TAU); c.fill(); star(x, y, 10, v.time * 1.5 + s.x, '#ffd23f'); });
      } else if (e.type === 'heavy') {
        c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 1.5;
        for (let i = 0; i < 16; i++) { const x = (i * 97) % W, y = ((i * 53 + v.time * 180) % (v.groundY + 40)) - 30; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 18); c.moveTo(x - 4, y + 13); c.lineTo(x, y + 18); c.lineTo(x + 4, y + 13); c.stroke(); }
      }
    }
    // Ereignis-Anzeige: Symbol, Name, Wirkung und verbleibende Schüsse – solange es aktiv ist
    function drawEventBadge(v, e, k) {
      if (v.ageFx || v.winFx) return;
      const y = (v.bar ? 72 : 8) + k * 54, col = e.good === true ? '#5ee07a' : e.good === false ? '#ff6b5b' : '#7fc8ff';
      c.textAlign = 'left'; c.textBaseline = 'middle';
      c.font = '700 14px Fredoka, system-ui, sans-serif'; const w1 = c.measureText(e.icon + ' ' + e.name).width;
      c.font = '500 11px Fredoka, system-ui, sans-serif'; const w2 = c.measureText(e.desc || '').width;
      const w = Math.min(W - 60, Math.max(w1, w2 + 0, 70 + e.total * 9) + 22), h = 48;
      const pop = view_intro(v) && v.intro.e === e ? 1 + 0.08 * Math.sin(v.time * 14) : 1;
      c.save(); c.translate(8, y); c.scale(pop, pop);
      c.fillStyle = 'rgba(16,12,24,0.82)'; rr(c, 0, 0, w, h, 10); c.fill();
      c.fillStyle = col; rr(c, 0, 0, 5, h, 3); c.fill();
      c.strokeStyle = col; c.globalAlpha = 0.5 + 0.3 * Math.sin(v.time * 4); c.lineWidth = 1.5; rr(c, 0.5, 0.5, w - 1, h - 1, 10); c.stroke(); c.globalAlpha = 1;
      c.font = '700 14px Fredoka, system-ui, sans-serif'; c.fillStyle = '#fff'; c.fillText(e.icon + ' ' + e.name, 13, 12);
      c.font = '500 11px Fredoka, system-ui, sans-serif'; c.fillStyle = '#e8dcc8'; c.fillText(e.desc || '', 13, 27);
      for (let k = 0; k < e.total; k++) { c.fillStyle = k < e.left ? col : 'rgba(255,255,255,0.2)'; rr(c, 13 + k * 9, 36, 7, 6, 2); c.fill(); }
      c.font = '500 10px Fredoka, system-ui, sans-serif'; c.fillStyle = '#cbb'; c.fillText('noch ' + e.left + (e.left === 1 ? ' Schuss' : ' Schüsse'), 18 + e.total * 9, 39);
      c.restore();
    }
    const view_intro = v => v.intro && v.intro.t < 2.4;
    // Großer Hinweis, wenn ein Ereignis beginnt
    function drawEventIntro(v) {
      const it = v.intro; if (!it || v.ageFx || v.chal) return;
      const e = it.e, t = it.t, a = t < 0.25 ? t / 0.25 : t > 1.9 ? Math.max(0, (2.4 - t) / 0.5) : 1;
      const sc = t < 0.25 ? 0.6 + 0.4 * (t / 0.25) + Math.sin(t / 0.25 * Math.PI) * 0.1 : 1;
      const col = e.good === true ? '#5ee07a' : e.good === false ? '#ff6b5b' : '#7fc8ff';
      c.save(); c.globalAlpha = a; c.translate(W / 2, v.groundY * 0.42); c.scale(sc, sc);
      c.font = '700 22px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = Math.min(W - 24, Math.max(c.measureText(e.icon + ' ' + e.name).width + 40, 200));
      c.fillStyle = 'rgba(16,12,24,0.85)'; rr(c, -w / 2, -34, w, 68, 16); c.fill(); c.strokeStyle = col; c.lineWidth = 2; rr(c, -w / 2, -34, w, 68, 16); c.stroke();
      c.font = '600 11px Fredoka, system-ui, sans-serif'; c.fillStyle = col; c.fillText('EREIGNIS · ' + e.total + ' SCHÜSSE', 0, -18);
      c.font = '700 22px Fredoka, system-ui, sans-serif'; c.fillStyle = '#fff'; c.fillText(e.icon + ' ' + e.name, 0, 2);
      c.font = '500 12px Fredoka, system-ui, sans-serif'; c.fillStyle = '#e8dcc8'; c.fillText(e.desc || '', 0, 22);
      c.restore();
    }
    // Kauf-Animationen (Runde 9, Nico): Upgrade = Sternchenkranz um die Kanone, Munition = Kugel fällt ins Rohr
    function drawBuyFx(v, gy) {
      const cx = v.x0, cy = gy - 26;
      if (v.upFx) {
        const t = v.upFx.t, k = Math.min(1, t / 1.5), a = t < 0.2 ? t / 0.2 : 1 - Math.max(0, (t - 1) / 0.5);
        c.save(); c.globalAlpha = Math.max(0, a);
        const gl = c.createRadialGradient(cx, cy, 4, cx, cy, 70); gl.addColorStop(0, 'rgba(255,240,170,0.55)'); gl.addColorStop(1, 'rgba(255,240,170,0)');
        c.fillStyle = gl; c.beginPath(); c.arc(cx, cy, 70, 0, TAU); c.fill();
        for (let i = 0; i < 10; i++) { const an = i / 10 * TAU + t * 2.2, r = 34 + k * 26 + Math.sin(t * 8 + i) * 4; star(cx + Math.cos(an) * r, cy + Math.sin(an) * r * 0.8, 4 + (i % 3) * 1.6 + Math.sin(t * 10 + i) * 1.2, t * 4 + i, i % 2 ? '#fff6c8' : '#ffd23f'); }
        for (let i = 0; i < 6; i++) { const an = i / 6 * TAU - t * 3.1, r = 18 + k * 50; star(cx + Math.cos(an) * r, cy + Math.sin(an) * r * 0.7 - k * 14, 2.6, -t * 5, '#ffffff'); }
        c.restore();
      }
      if (v.ammoFx) {
        const f = v.ammoFx, t = f.t, m = muzzle(v.gun, v.angle, v.cur), mx = cx + m.x, my = gy + m.y;
        if (t < 0.55) { const p = t / 0.55, x = mx + (1 - p) * 30, y = my - 130 * (1 - p * p) - 6; c.save(); c.translate(x, y); c.scale(1.4, 1.4); drawAmmo(f.id, 0, 0, 0, -1, v.time); c.restore(); }
        else { const p = Math.min(1, (t - 0.55) / 0.7); c.save(); c.globalAlpha = 1 - p;
          c.strokeStyle = '#ffe58a'; c.lineWidth = 3 * (1 - p) + 1; c.beginPath(); c.arc(mx, my, 8 + p * 30, 0, TAU); c.stroke();
          for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + 0.3, r = 10 + p * 34; star(mx + Math.cos(an) * r, my + Math.sin(an) * r, 3.4 * (1 - p) + 1, p * 6, i % 2 ? '#fff' : '#ffd23f'); }
          c.restore(); }
      }
    }
    function drawAirBox(v, b, gy) {
      const sw = Math.sin(v.time * 1.3 + b.ph), x = v.x0 + b.x * v.scale + sw * 3, y = gy - b.y * v.scale + Math.sin(v.time * 0.9 + b.ph) * 3, r = Math.max(10, Math.min(18, b.r * v.scale));
      if (x > W + 30 || y < -60) return;
      c.save(); c.translate(x, y); c.rotate(sw * 0.08);
      // Fallschirm
      const py = -r * 2.6, pw = r * 1.9;
      const pg = c.createLinearGradient(-pw, py, pw, py); pg.addColorStop(0, '#e2473b'); pg.addColorStop(0.5, '#ff9d4d'); pg.addColorStop(1, '#e2473b');
      c.fillStyle = pg; c.beginPath(); c.moveTo(-pw, py + 4); c.quadraticCurveTo(0, py - r * 1.6, pw, py + 4); for (let q = 4; q >= 0; q--) c.quadraticCurveTo(-pw + (q + 0.5) * pw / 2.5, py + 8, -pw + q * pw / 2.5, py + 4); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.moveTo(-pw * 0.2, py + 4); c.quadraticCurveTo(0, py - r * 1.45, pw * 0.2, py + 4); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(60,40,20,0.6)'; c.lineWidth = 0.8; c.beginPath(); [-pw, -pw * 0.4, pw * 0.4, pw].forEach(xx => { c.moveTo(xx, py + 5); c.lineTo(xx * 0.3, -r * 0.8); }); c.stroke();
      // Kiste mit Brettern, Eisenecken und Fragezeichen, Schein
      const gl = c.createRadialGradient(0, 0, 2, 0, 0, r * 2); gl.addColorStop(0, `rgba(255,230,120,${0.35 + 0.15 * Math.sin(v.time * 4)})`); gl.addColorStop(1, 'rgba(255,230,120,0)'); c.fillStyle = gl; c.beginPath(); c.arc(0, 0, r * 2, 0, TAU); c.fill();
      c.fillStyle = 'rgba(40,25,10,0.6)'; rr(c, -r - 1, -r * 0.8 - 1, 2 * r + 2, 1.6 * r + 2, 3); c.fill();
      c.fillStyle = '#b07a3e'; rr(c, -r, -r * 0.8, 2 * r, 1.6 * r, 2.5); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; for (let q = -1; q <= 1; q += 2) { c.beginPath(); c.moveTo(-r, q * r * 0.27); c.lineTo(r, q * r * 0.27); c.stroke(); }
      c.strokeStyle = '#8a5a2b'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-r + 2, -r * 0.8 + 2); c.lineTo(r - 2, r * 0.8 - 2); c.stroke();
      c.fillStyle = '#6d7078'; [[-r, -r * 0.8], [r - 4, -r * 0.8], [-r, r * 0.8 - 4], [r - 4, r * 0.8 - 4]].forEach(([xx, yy]) => c.fillRect(xx, yy, 4, 4));
      c.fillStyle = '#ffe07a'; c.strokeStyle = '#5a3a1f'; c.lineWidth = 2.5; c.font = `800 ${Math.round(r * 1.2)}px Fredoka, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('?', 0, 1); c.fillText('?', 0, 1);
      c.restore();
    }
    // Kurzer Effekt beim Auslösen im grünen Bereich: Ringe, Strahlen, aufblitzende Leiste
    function drawGoodFx(v) {
      const f = v.goodFx; if (!f) return;
      const t = f.t, col = f.crit ? '255,210,63' : '94,224,122';
      c.save(); c.translate(f.x, f.y);
      for (let i = 0; i < (f.crit ? 3 : 2); i++) { const rt = t - i * 0.1; if (rt <= 0) continue; const a = Math.max(0, 1 - rt / 0.55); c.strokeStyle = `rgba(${col},${a})`; c.lineWidth = 5 * a + 1; c.beginPath(); c.arc(0, 0, 8 + rt * 190, 0, TAU); c.stroke(); }
      const ra = Math.max(0, 1 - t / 0.45);
      if (ra > 0) { c.rotate(t * 2); for (let k = 0; k < 12; k++) { c.rotate(TAU / 12); c.fillStyle = `rgba(${col},${0.55 * ra})`; c.beginPath(); c.moveTo(10, -2); c.lineTo(30 + t * 160, 0); c.lineTo(10, 2); c.fill(); } }
      c.restore();
      if (t < 0.5) { // Leiste blitzt oben auf
        const bw = Math.min(W - 40, 420), x = (W - bw) / 2, a = 1 - t / 0.5, sc = 1 + 0.15 * Math.sin(Math.min(1, t / 0.2) * Math.PI);
        c.save(); c.globalAlpha = a; c.translate(W / 2, 27); c.scale(sc, sc);
        c.fillStyle = `rgba(${col},0.9)`; rr(c, -bw / 2, -11, bw, 22, 8); c.fill();
        c.font = '700 15px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#123'; c.fillText(f.crit ? '★ PERFEKT! ★' : 'IM GRÜNEN!', 0, 1);
        c.restore();
        c.fillStyle = `rgba(${col},${0.18 * a})`; c.fillRect(0, 0, W, H);
      }
    }
    // Zeitalter-Aufstieg: Lichtstrahlen, alte Kanone schrumpft im Glühen, neue springt heraus, großer Titel
    // Kurz vor dem Ziel (Runde 10): Banner „Gleich geschafft!“, Fortschrittsbalken füllt sich, Zielflagge weht, Funken
    function drawNearFx(v) {
      const f = v.nearFx; if (!f) return;
      const t = f.t, inA = Math.min(1, t / 0.4), out = t > 3.6 ? Math.max(0, 1 - (t - 3.6) / 0.6) : 1, a = inA * out, cx = W / 2, cy = Math.max(90, v.groundY * 0.38);
      const pop = t < 0.4 ? 0.5 + 0.5 * inA + Math.sin(inA * Math.PI) * 0.18 : 1 + Math.sin(t * 4) * 0.015, bw = Math.min(W - 30, 360), bh = 118;
      c.save(); c.globalAlpha = a; c.fillStyle = 'rgba(10,6,20,0.35)'; c.fillRect(0, 0, W, H);
      c.translate(cx, cy); c.scale(pop, pop);
      // Strahlen hinter dem Banner
      c.save(); c.rotate(t * 0.4); for (let i = 0; i < 14; i++) { c.rotate(TAU / 14); c.fillStyle = i % 2 ? 'rgba(255,210,63,0.16)' : 'rgba(255,255,255,0.08)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(bw * 0.9, -26); c.lineTo(bw * 0.9, 26); c.fill(); } c.restore();
      const g = c.createLinearGradient(0, -bh / 2, 0, bh / 2); g.addColorStop(0, '#3a2a6a'); g.addColorStop(1, '#1d1440'); c.fillStyle = g; rr(c, -bw / 2, -bh / 2, bw, bh, 18); c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.stroke();
      // Zielflagge (kariert, weht)
      c.save(); c.translate(-bw / 2 + 34, -18); c.fillStyle = '#ddd'; c.fillRect(-1.5, -10, 3, 52); for (let r0 = 0; r0 < 4; r0++) for (let q = 0; q < 5; q++) { const wv = Math.sin(t * 6 + q * 0.8) * 2.5; c.fillStyle = (r0 + q) % 2 ? '#111' : '#fff'; c.fillRect(1.5 + q * 5, -10 + r0 * 5 + wv, 5, 5); } c.restore();
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 13px Fredoka, system-ui, sans-serif'; c.fillStyle = '#bff8ff'; c.fillText('DAS ZIEL IST IN SICHT', 14, -38);
      c.font = `800 ${Math.min(30, bw / 11)}px Fredoka, system-ui, sans-serif`; c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,0.5)'; c.strokeText('Gleich geschafft!', 14, -12); c.fillStyle = '#ffd23f'; c.fillText('Gleich geschafft!', 14, -12);
      const left = Math.max(0, f.left); c.font = '600 15px Fredoka, system-ui, sans-serif'; c.fillStyle = '#fff'; c.fillText('Nur noch ' + J.fmtKm(left) + ' bis 1.000 km!', 14, 16);
      // Balken füllt sich bis zum Rekord
      const pw = bw - 80, px = -pw / 2 + 14, fill = Math.min(1, t / 1.2) * Math.min(1, f.rec / J.P.goal);
      c.fillStyle = 'rgba(255,255,255,0.15)'; rr(c, px, 34, pw, 10, 5); c.fill(); const pg = c.createLinearGradient(px, 0, px + pw, 0); pg.addColorStop(0, '#5ee07a'); pg.addColorStop(1, '#ffd23f'); c.fillStyle = pg; rr(c, px, 34, Math.max(10, pw * fill), 10, 5); c.fill();
      star(px + pw * fill, 39, 7, t * 3, '#fff6c8');
      c.restore();
      // Funken fliegen um das Banner
      c.save(); c.globalAlpha = a; for (let i = 0; i < 18; i++) { const an = i / 18 * TAU + t * 0.9, r = bw * 0.55 + Math.sin(t * 3 + i) * 14; star(cx + Math.cos(an) * r, cy + Math.sin(an) * r * 0.45, 3 + (i % 3), t * 4 + i, i % 2 ? '#ffd23f' : '#fff'); } c.restore();
    }
    function drawAgeFx(v) {
      const f = v.ageFx; if (!f) return;
      const t = f.t, cx = v.x0, cy = v.groundY - 30;
      c.fillStyle = `rgba(10,6,20,${Math.min(0.45, t * 0.6) * (t > 4.4 ? Math.max(0, (5 - t) / 0.6) : 1)})`; c.fillRect(0, 0, W, H);
      if (t > 0.3) { // Strahlen
        c.save(); c.translate(cx, cy); c.rotate(t * 0.4);
        const R = Math.max(W, H) * 1.2, a = Math.min(1, (t - 0.3) * 1.5) * (t > 4.4 ? Math.max(0, (5 - t) / 0.6) : 1);
        for (let k = 0; k < 14; k++) { c.rotate(TAU / 14); c.fillStyle = `rgba(255,220,120,${0.16 * a})`; c.beginPath(); c.moveTo(0, 0); c.lineTo(R, -R * 0.09); c.lineTo(R, R * 0.09); c.closePath(); c.fill(); }
        const g = c.createRadialGradient(0, 0, 4, 0, 0, 90); g.addColorStop(0, `rgba(255,250,210,${0.9 * a})`); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 90, 0, TAU); c.fill();
        c.restore();
      }
      // Kanone: vor dem Knall schrumpft die alte (Kanone wird im Hauptbild normal mit to-Alter gezeichnet; hier Overlay)
      if (t > 1.0 && t < 1.5) { c.fillStyle = `rgba(255,255,255,${1 - (t - 1.0) / 0.5})`; c.fillRect(0, 0, W, H); }
      if (t > 1.3) { // Titel
        const k = Math.min(1, (t - 1.3) / 0.35), pop = k < 1 ? 0.3 + 0.7 * k + Math.sin(k * Math.PI) * 0.25 : 1 + Math.sin(t * 3) * 0.02;
        const a = t > 4.4 ? Math.max(0, (5 - t) / 0.6) : 1;
        c.save(); c.globalAlpha = a; c.translate(W / 2, v.groundY * 0.36); c.scale(pop, pop); c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '700 14px Fredoka, system-ui, sans-serif'; c.fillStyle = '#ffd23f'; c.fillText('NEUES ZEITALTER', 0, -34);
        const fs = Math.min(46, W / 9); c.font = `700 ${fs}px Fredoka, system-ui, sans-serif`;
        c.lineWidth = 7; c.strokeStyle = 'rgba(60,20,0,0.75)'; c.strokeText(f.name, 0, 4); c.fillStyle = '#fff'; c.fillText(f.name, 0, 4);
        c.font = '600 15px Fredoka, system-ui, sans-serif'; c.lineWidth = 4; c.strokeText('Neue Waffe: ' + f.cannon, 0, 40); c.fillStyle = '#ffe9a0'; c.fillText('Neue Waffe: ' + f.cannon, 0, 40);
        c.restore();
      }
    }

    // ---------- Zeitsprung: Rakete ----------
    const JT = { land: 1.2, door: 1.5, walk: 2.6, climb: 3.2, count: 4.3, fly: 6.9 };
    // Position und Größe der Rakete auf dem Bildschirm (für Rauch in game.js)
    function rocketPos(v, r) {
      const gy = v.groundY, t = r.t;
      if (t < JT.land) { const f = 1 - t / JT.land; return { x: r.rx, y: gy - 90 * f * f * 3, s: 1, a: 0 }; }
      if (t < JT.count) return { x: r.rx, y: gy, s: 1, a: 0, shake: t > JT.climb ? (t - JT.climb) * 1.5 : 0 };
      const p = Math.min(1, (t - JT.count) / (JT.fly - JT.count)), e = p * p * (3 - 2 * p);
      const tx = W * 0.5, ty = Math.max(40, gy * 0.16);
      return { x: r.rx + (tx - r.rx) * Math.pow(p, 1.6), y: gy - (gy - ty) * e, s: Math.max(0.035, 1 - 0.965 * Math.pow(p, 0.9)), a: 0.5 * Math.pow(p, 1.4) };
    }
    // Runde 9 (Nico: Zeitsprung detaillierter): Startturm mit Versorgungsarm, Startrampe, Rauchwalze, großer Countdown, Zeitstrudel am Himmel
    function drawLaunchSite(v, r) {
      const t = r.t, gy = v.groundY, x = r.rx; if (t < JT.land * 0.6) return;
      const a = Math.min(1, (t - JT.land * 0.6) / 0.5); c.save(); c.globalAlpha = a;
      // Rampe mit Flammengraben
      c.fillStyle = '#5d646e'; rr(c, x - 30, gy - 6, 60, 6, 2); c.fill(); c.fillStyle = '#2b2f36'; c.fillRect(x - 12, gy - 6, 24, 3); c.fillStyle = '#e8c15a'; for (let k = 0; k < 6; k++) c.fillRect(x - 29 + k * 10, gy - 2, 5, 2);
      // Startturm (Gitter) rechts
      const tx = x + 26, th = 120; c.strokeStyle = '#c0392b'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(tx, gy - 6); c.lineTo(tx, gy - th); c.moveTo(tx + 12, gy - 6); c.lineTo(tx + 12, gy - th); c.stroke();
      c.lineWidth = 1; c.beginPath(); for (let y = gy - 6; y > gy - th; y -= 12) { c.moveTo(tx, y); c.lineTo(tx + 12, y - 12); c.moveTo(tx + 12, y); c.lineTo(tx, y - 12); c.moveTo(tx, y); c.lineTo(tx + 12, y); } c.stroke();
      c.fillStyle = '#8a929c'; c.fillRect(tx - 2, gy - th - 4, 16, 4); c.fillStyle = Math.sin(t * 6) > 0 ? '#ff4a4a' : '#7a2a2a'; c.beginPath(); c.arc(tx + 6, gy - th - 7, 2.2, 0, TAU); c.fill();
      // Versorgungsarm: schwenkt kurz vor dem Start weg
      const sw = Math.min(1, Math.max(0, (t - (JT.count - 0.5)) / 0.4)); c.save(); c.translate(tx, gy - 64); c.rotate(-sw * 1.2); c.fillStyle = '#9aa3ad'; c.fillRect(-16, -2, 16, 4); c.strokeStyle = '#6d7680'; c.lineWidth = 0.8; for (let k = -14; k < 0; k += 4) { c.beginPath(); c.moveTo(k, -2); c.lineTo(k + 2, 2); c.stroke(); } c.restore();
      // Dampf aus dem Turm während des Countdowns
      if (t > JT.climb && t < JT.count + 0.3) for (let k = 0; k < 3; k++) { const q = ((t * 1.3 + k / 3) % 1); c.fillStyle = `rgba(255,255,255,${0.5 * (1 - q)})`; c.beginPath(); c.arc(tx - 6 - q * 10, gy - 40 - q * 18 - k * 14, 3 + q * 6, 0, TAU); c.fill(); }
      c.restore();
      // Rauchwalze beim Abheben: breitet sich nach beiden Seiten aus
      if (t > JT.count - 0.1) { const k = Math.min(1, (t - JT.count + 0.1) / 1.6), fade = t > JT.fly ? Math.max(0, 1 - (t - JT.fly) / 1.2) : 1;
        for (let i = 0; i < 14; i++) { const sd = i % 2 ? 1 : -1, d = (0.2 + (i >> 1) / 7) * k * Math.min(W * 0.45, 260), rr0 = (10 + (i >> 1) * 3) * (0.5 + k * 0.7);
          c.fillStyle = `rgba(${235 - i * 3},${232 - i * 3},${228 - i * 3},${0.75 * fade})`; c.beginPath(); c.arc(x + sd * d, gy - rr0 * 0.6 - Math.sin(i + t) * 2, rr0, 0, TAU); c.fill(); }
        if (t < JT.count + 0.6) { const g = c.createRadialGradient(x, gy - 10, 2, x, gy - 10, 70); g.addColorStop(0, `rgba(255,220,120,${0.8 * (1 - (t - JT.count) / 0.6)})`); g.addColorStop(1, 'rgba(255,150,50,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, gy - 10, 70, 0, TAU); c.fill(); } }
    }
    function drawJumpSky(v, r) { // Himmel wird dunkler, Sterne, Zeitstrudel mit Uhrenring dort, wo die Rakete verschwindet
      const t = r.t; if (t < JT.climb) return;
      const k = Math.min(1, (t - JT.climb) / 2), gy = v.groundY;
      c.fillStyle = `rgba(14,10,40,${0.45 * k})`; c.fillRect(0, 0, W, gy);
      c.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { c.globalAlpha = k * (0.4 + 0.4 * Math.sin(t * 3 + i)); c.fillRect(hsh(i * 3) * W, hsh(i * 7) * gy * 0.7, 1.6, 1.6); } c.globalAlpha = 1;
      if (t > JT.count + 0.8) { const tx = W * 0.5, ty = Math.max(40, gy * 0.16), a = Math.min(1, (t - JT.count - 0.8) / 0.8), R = Math.min(W, H) * 0.13 * a * (t > JT.fly + 0.3 ? Math.max(0, 1 - (t - JT.fly - 0.3) / 0.8) : 1);
        if (R > 1) { swirl(tx, ty, R, t, a); c.save(); c.translate(tx, ty); c.strokeStyle = 'rgba(255,240,200,0.85)'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, R * 0.8, 0, TAU); c.stroke();
          c.font = `700 ${Math.max(7, R * 0.16)}px Fredoka, system-ui`; c.fillStyle = '#fff3d0'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let q = 0; q < 12; q++) { const an = q / 12 * TAU - Math.PI / 2 + t * 0.6; c.fillText(String(q || 12), Math.cos(an) * R * 0.95, Math.sin(an) * R * 0.95); } c.restore(); } }
      // Großer Countdown in der Mitte
      const c0 = JT.climb + 0.15; [3, 2, 1, 0].forEach((n, q) => { const st0 = c0 + q * 0.33 + (n === 0 ? JT.count - c0 - 0.99 : 0), d = t - st0; if (d < 0 || d > 0.45) return;
        const e = d / 0.45, sc = 1.6 - 0.6 * Math.min(1, e * 3); c.save(); c.globalAlpha = 1 - Math.max(0, e - 0.6) / 0.4; c.translate(W / 2, gy * 0.42); c.scale(sc, sc); c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = `800 ${Math.min(64, W / 7)}px Fredoka, system-ui, sans-serif`; c.lineWidth = 7; c.strokeStyle = 'rgba(20,10,50,0.85)'; const txt = n ? String(n) : 'START!'; c.strokeText(txt, 0, 0); c.fillStyle = n ? '#7ff6ff' : '#ffd23f'; c.fillText(txt, 0, 0);
        c.strokeStyle = `rgba(127,246,255,${1 - e})`; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 40 + e * 60, 0, TAU); c.stroke(); c.restore(); });
    }
    function drawRocket(v) {
      const r = v.rocket; if (!r) return;
      drawJumpSky(v, r); drawLaunchSite(v, r);
      const p = rocketPos(v, r), t = r.t, gy = v.groundY;
      if (t > JT.fly) { // nur noch ein funkelnder Punkt am Himmel
        const k = Math.min(1, (t - JT.fly) / 0.5), tw = 1 - k;
        c.fillStyle = `rgba(255,255,255,${tw})`; c.beginPath(); c.arc(p.x, p.y, 2.2, 0, TAU); c.fill();
        c.fillRect(p.x - 12 * tw, p.y - 0.7, 24 * tw, 1.4); c.fillRect(p.x - 0.7, p.y - 12 * tw, 1.4, 24 * tw);
        return;
      }
      c.save(); c.translate(p.x + (p.shake ? Math.sin(t * 80) * p.shake : 0), p.y); c.rotate(p.a); c.scale(p.s, p.s);
      const flying = t < JT.land || t > JT.count;
      if (flying) { // Flamme
        const fl = 0.8 + 0.2 * Math.sin(t * 50), L = (t < JT.land ? 26 : 40) * fl;
        const g = c.createLinearGradient(0, 0, 0, L); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.4, '#ffb347'); g.addColorStop(1, 'rgba(255,90,40,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(-8, -2); c.quadraticCurveTo(0, L * 1.3, 8, -2); c.fill();
      }
      if (t > JT.door && t < JT.climb + 0.2) { // Leiter
        c.strokeStyle = '#8d939b'; c.lineWidth = 2; c.beginPath(); c.moveTo(-18, 0); c.lineTo(-11, -56); c.moveTo(-12, 0); c.lineTo(-5, -56); for (let k = 1; k < 7; k++) { const yy = -k * 8; c.moveTo(-18 + k * 1, yy); c.lineTo(-12 + k * 1, yy); } c.stroke();
      }
      // Seitenbooster, Düsenglocke, Landebeine (klappen beim Flug ein)
      const leg = t < JT.land ? 0.3 : t > JT.count ? Math.max(0, 1 - (t - JT.count) / 0.4) : 1;
      c.strokeStyle = '#5d646e'; c.lineWidth = 2; [-1, 1].forEach(d => { c.beginPath(); c.moveTo(d * 8, -14); c.lineTo(d * (10 + 12 * leg), -2 + 2 * leg); c.stroke(); c.fillStyle = '#3a3f4a'; c.fillRect(d * (10 + 12 * leg) - 3, -1 + 2 * leg, 6, 2); });
      c.fillStyle = '#4a515c'; c.beginPath(); c.moveTo(-6, -4); c.lineTo(-8, 3); c.lineTo(8, 3); c.lineTo(6, -4); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(-6, -3, 2, 5);
      [-1, 1].forEach(d => { const bxx = d * 13; const bg2 = c.createLinearGradient(bxx - 3.5, 0, bxx + 3.5, 0); bg2.addColorStop(0, '#b8bec7'); bg2.addColorStop(0.5, '#f4f6f8'); bg2.addColorStop(1, '#8e959f'); c.fillStyle = bg2; c.beginPath(); c.moveTo(bxx - 3.5, -4); c.lineTo(bxx - 3.5, -34); c.quadraticCurveTo(bxx, -44, bxx + 3.5, -34); c.lineTo(bxx + 3.5, -4); c.fill(); c.fillStyle = '#d9473b'; c.fillRect(bxx - 3.5, -30, 7, 2); c.fillStyle = '#4a515c'; c.fillRect(bxx - 2.5, -4, 5, 3);
        if (flying) { const fl2 = 12 + Math.sin(t * 60 + d) * 3; const g3 = c.createLinearGradient(0, 0, 0, fl2); g3.addColorStop(0, '#fff3b0'); g3.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = g3; c.beginPath(); c.moveTo(bxx - 2.5, -1); c.quadraticCurveTo(bxx, fl2 * 1.3, bxx + 2.5, -1); c.fill(); } });
      // Flossen
      c.fillStyle = '#d9473b'; [-1, 1].forEach(d => { c.beginPath(); c.moveTo(d * 9, -22); c.lineTo(d * 20, -2); c.lineTo(d * 20, 4); c.lineTo(d * 9, -4); c.closePath(); c.fill(); });
      // Rumpf
      const bg = c.createLinearGradient(-11, 0, 11, 0); bg.addColorStop(0, '#c9ced6'); bg.addColorStop(0.45, '#ffffff'); bg.addColorStop(1, '#9aa1ab');
      c.fillStyle = bg; c.beginPath(); c.moveTo(-10, -2); c.lineTo(-10, -60); c.quadraticCurveTo(-10, -84, 0, -98); c.quadraticCurveTo(10, -84, 10, -60); c.lineTo(10, -2); c.closePath(); c.fill();
      c.fillStyle = '#d9473b'; c.beginPath(); c.moveTo(-7.5, -76); c.quadraticCurveTo(0, -80, 7.5, -76); c.quadraticCurveTo(6, -88, 0, -98); c.quadraticCurveTo(-6, -88, -7.5, -76); c.fill();
      c.fillStyle = '#5d6a78'; c.fillRect(-10, -8, 20, 4); c.fillStyle = '#d9473b'; c.fillRect(-10, -30, 20, 3);
      c.fillStyle = '#3b3190'; c.fillRect(-1, -28, 2, 20);
      c.strokeStyle = 'rgba(60,70,80,0.3)'; c.lineWidth = 0.7; [-40, -66].forEach(yy => { c.beginPath(); c.moveTo(-10, yy); c.lineTo(10, yy); c.stroke(); }); // Panelnähte
      c.fillStyle = 'rgba(60,70,80,0.45)'; for (let yy = -12; yy > -72; yy -= 6) { c.beginPath(); c.arc(-8.2, yy, 0.6, 0, TAU); c.arc(8.2, yy, 0.6, 0, TAU); c.fill(); } // Nieten
      c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(0, -22, 3.2, 0, TAU); c.fill(); c.fillStyle = '#3b3190'; c.font = '700 4.5px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ES', 0, -21.8); // Abzeichen
      c.strokeStyle = '#8d939b'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -98); c.lineTo(0, -106); c.stroke(); c.fillStyle = Math.sin(t * 8) > 0 ? '#7ff6ff' : '#2a6a8a'; c.beginPath(); c.arc(0, -106, 1.4, 0, TAU); c.fill(); // Antenne
      c.fillStyle = '#8d939b'; c.beginPath(); c.arc(0, -40 + 0, 0, 0, TAU); c.fill();
      // Fenster mit Schütze
      c.fillStyle = '#8d939b'; c.beginPath(); c.arc(0, -58, 7.5, 0, TAU); c.fill();
      c.fillStyle = '#9fe0ff'; c.beginPath(); c.arc(0, -58, 5.5, 0, TAU); c.fill();
      if (t > JT.climb) { c.fillStyle = '#f0c79a'; c.beginPath(); c.arc(0.5, -57, 3.4, 0, TAU); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(1.8, -57.6, 0.7, 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(-2, -60.5, 1.6, 0, TAU); c.fill();
      // Tür (offen beim Einsteigen)
      if (t > JT.door && t < JT.climb + 0.1) { c.fillStyle = '#2a2e33'; rr(c, -6, -48, 12, 16, 3); c.fill(); c.fillStyle = '#c9ced6'; rr(c, -15, -48, 9, 16, 2); c.fill(); }
      else { c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; rr(c, -6, -48, 12, 16, 3); c.stroke(); }
      c.restore();
      if (t > JT.climb && t < JT.count) { const k = (t - JT.climb) / (JT.count - JT.climb); c.fillStyle = `rgba(255,255,255,${0.25 * k})`; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(r.rx + (i - 1.5) * 14, gy - 4 - Math.sin(t * 8 + i) * 2, 6 + k * 6, 0, TAU); c.fill(); } }
    }
    // Zeitriss: Risse im Himmel, ein Strudel mit Uhr öffnet sich, Splitter fliegen – „Zeitsprung möglich!“
    const CRACKS = Array.from({ length: 9 }, (_, i) => { const pts = [[0, 0]]; let a = i / 9 * TAU + hsh(i) * 0.5, x = 0, y = 0; for (let k = 0; k < 7; k++) { a += (hsh(i * 13 + k) - 0.5) * 1.1; x += Math.cos(a) * 0.16; y += Math.sin(a) * 0.16; pts.push([x, y]); } return pts; });
    function riftCenter(v) { return [W * 0.6, Math.max(60, v.groundY * 0.3)]; }
    function swirl(cx, cy, R, t, a) {
      const g = c.createRadialGradient(cx, cy, 1, cx, cy, R); g.addColorStop(0, `rgba(255,255,255,${0.95 * a})`); g.addColorStop(0.35, `rgba(181,140,255,${0.85 * a})`); g.addColorStop(0.8, `rgba(60,30,140,${0.7 * a})`); g.addColorStop(1, 'rgba(20,10,60,0)');
      c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
      c.save(); c.translate(cx, cy); c.rotate(t * 2.2);
      for (let k = 0; k < 5; k++) { c.rotate(TAU / 5); c.strokeStyle = k % 2 ? `rgba(75,227,255,${0.8 * a})` : `rgba(255,122,217,${0.7 * a})`; c.lineWidth = Math.max(1, R * 0.06); c.beginPath(); for (let q = 0; q <= 20; q++) { const f = q / 20, rr2 = R * 0.95 * f, an = f * 3.2; q ? c.lineTo(Math.cos(an) * rr2, Math.sin(an) * rr2) : c.moveTo(0, 0); } c.stroke(); }
      c.restore();
    }
    function drawRift(v) {
      const f = v.riftFx; if (!f) return;
      const t = f.t, [cx, cy] = riftCenter(v), out = t > 4.2 ? Math.max(0, (5 - t) / 0.8) : 1, D = Math.min(W, H);
      c.fillStyle = `rgba(12,6,30,${Math.min(0.55, t * 0.9) * out})`; c.fillRect(0, 0, W, H);
      // Risse wachsen über den Himmel
      const grow = Math.min(1, t / 1.3);
      c.save(); c.shadowColor = '#7ff6ff'; c.shadowBlur = 12; c.lineCap = 'round'; c.lineJoin = 'round';
      CRACKS.forEach((pts, i) => { const n = Math.max(1, Math.floor(pts.length * grow)); c.strokeStyle = `rgba(${i % 2 ? '200,240,255' : '230,200,255'},${0.95 * out})`; c.lineWidth = 2.6 - i % 3 * 0.6; c.beginPath(); for (let k = 0; k < n; k++) { const x = cx + pts[k][0] * D * 1.5, y = cy + pts[k][1] * D * 1.5; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); });
      c.restore();
      // Strudel mit Uhr
      if (t > 0.9) {
        const R = D * 0.2 * Math.min(1, (t - 0.9) / 0.8) * (0.95 + 0.05 * Math.sin(t * 6));
        swirl(cx, cy, R, t, out);
        c.save(); c.translate(cx, cy); c.globalAlpha = out;
        c.strokeStyle = 'rgba(255,240,200,0.9)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, R * 0.62, 0, TAU); c.stroke();
        for (let k = 0; k < 12; k++) { const a = k / 12 * TAU - t * 0.8; c.fillStyle = '#fff3d0'; c.beginPath(); c.arc(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, k % 3 ? 1.5 : 3, 0, TAU); c.fill(); }
        c.lineCap = 'round'; c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(t * 9) * R * 0.45, Math.sin(t * 9) * R * 0.45); c.stroke();
        c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(-t * 2.5) * R * 0.3, Math.sin(-t * 2.5) * R * 0.3); c.stroke();
        c.restore();
      }
      // Splitter fliegen aus dem Riss
      if (t > 0.3) for (let i = 0; i < 26; i++) { const a = hsh(i + 7) * TAU, sp = 40 + hsh(i + 9) * 160, k = ((t - 0.3) * (0.6 + hsh(i) * 0.6)) % 2.2, x = cx + Math.cos(a) * sp * k, y = cy + Math.sin(a) * sp * k + 20 * k * k;
        c.save(); c.globalAlpha = Math.max(0, 1 - k / 2.2) * out; c.translate(x, y); c.rotate(t * 4 + i); c.fillStyle = i % 2 ? '#bff8ff' : '#e0c8ff'; c.beginPath(); c.moveTo(0, -5); c.lineTo(3, 2); c.lineTo(-3, 3); c.closePath(); c.fill(); c.restore(); }
      // Titel
      if (t > 1.5) {
        const k = Math.min(1, (t - 1.5) / 0.35), pop = k < 1 ? 0.4 + 0.6 * k + Math.sin(k * Math.PI) * 0.25 : 1 + Math.sin(t * 3) * 0.02;
        c.save(); c.globalAlpha = out; c.translate(W / 2, Math.min(H - 60, cy + D * 0.28)); c.scale(pop, pop); c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '700 13px Fredoka, system-ui, sans-serif'; c.fillStyle = '#bff8ff'; c.fillText('DIE ZEIT BEKOMMT RISSE', 0, -22);
        const fs = Math.min(36, W / 11); c.font = `700 ${fs}px Fredoka, system-ui, sans-serif`;
        c.lineWidth = 6; c.strokeStyle = 'rgba(40,10,80,0.85)'; c.strokeText('Zeitsprung möglich!', 0, 6); c.fillStyle = '#fff'; c.fillText('Zeitsprung möglich!', 0, 6);
        c.font = '600 14px Fredoka, system-ui, sans-serif'; c.lineWidth = 4; const sub = '💠 +' + J.fmtNum(f.n) + ' Zeitsplitter warten im Tab „Zeitsprung“';
        c.strokeText(sub, 0, 36); c.fillStyle = '#e0c8ff'; c.fillText(sub, 0, 36);
        c.restore();
      }
    }
    // Kleiner Strudel am Himmel, solange ein Zeitsprung möglich ist
    function drawPortal(v) {
      if (!v.canJump || v.riftFx || v.rocket) return;
      const [cx, cy] = riftCenter(v), R = 13 + Math.sin(v.time * 2) * 1.5;
      c.save(); c.globalAlpha = 0.75; swirl(cx, cy, R, v.time, 1); c.restore();
    }

    // ---------- Siegesshow (1.000 km) ----------
    // Jubelnde Menschenmenge: bunte Figuren, die hüpfen und winken (ausgespart wird die Lücke vor dem Podest)
    function crowd(G, s, footY, t, seed, gap) {
      const step = 17 * s, n = Math.ceil(W / step) + 1, skins = ['#f0c79a', '#e8b98a', '#c68a5a', '#8a5a3a', '#f3cfa5'], shirts = ['#e2473b', '#2f6fb2', '#5ee07a', '#ffd23f', '#b58cff', '#ff8a3d', '#4be3ff', '#ff5ab4'], hairs = ['#3b2414', '#1b1a19', '#c98a3e', '#7a3a1a', '#e8d070'];
      for (let i = 0; i < n; i++) {
        const x = i * step + (hsh(i + seed) - 0.5) * step * 0.5; if (gap && Math.abs(x - G.cx) < gap) continue;
        const ph = hsh(i * 3 + seed) * 6, jump = Math.max(0, Math.sin(t * 7 + ph)) * 5 * s, sz = s * (0.85 + hsh(i * 7 + seed) * 0.3), y = footY - jump;
        c.save(); c.translate(x, y); c.scale(sz, sz);
        const sh = shirts[Math.floor(hsh(i * 5 + seed) * shirts.length)], sk = skins[Math.floor(hsh(i * 11 + seed) * skins.length)];
        c.strokeStyle = '#2a2e3a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-3, -14); c.lineTo(-4, 0); c.moveTo(3, -14); c.lineTo(4, 0); c.stroke();
        c.fillStyle = sh; rr(c, -7, -32, 14, 20, 5); c.fill();
        const w1 = Math.sin(t * 9 + ph) * 0.5, up = hsh(i * 13 + seed) > 0.25; c.strokeStyle = sh; c.lineWidth = 3.5;
        c.beginPath(); c.moveTo(-6, -29); c.lineTo(-6 - Math.sin(0.5 + w1) * 9, -29 - (up ? Math.cos(0.5 + w1) * 12 : -8)); c.moveTo(6, -29); c.lineTo(6 + Math.sin(0.5 - w1) * 9, -29 - Math.cos(0.5 - w1) * 12); c.stroke();
        c.fillStyle = sk; c.beginPath(); c.arc(-6 - Math.sin(0.5 + w1) * 9, -29 - (up ? Math.cos(0.5 + w1) * 12 : -8), 2.3, 0, TAU); c.arc(6 + Math.sin(0.5 - w1) * 9, -29 - Math.cos(0.5 - w1) * 12, 2.3, 0, TAU); c.fill();
        c.beginPath(); c.arc(0, -38, 6.5, 0, TAU); c.fill(); c.fillStyle = hairs[Math.floor(hsh(i * 17 + seed) * hairs.length)]; c.beginPath(); c.arc(0, -40, 6.7, Math.PI * 1.05, Math.PI * 1.95); c.fill();
        c.fillStyle = '#3b2414'; c.beginPath(); c.arc(0, -36, 2.4, 0, Math.PI); c.fill();
        if (hsh(i * 19 + seed) > 0.8) { c.strokeStyle = '#6b4423'; c.lineWidth = 1; const fx = 6 + Math.sin(0.5 - w1) * 9, fy = -29 - Math.cos(0.5 - w1) * 12; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - 14); c.stroke(); c.fillStyle = shirts[(i + 3) % shirts.length]; c.beginPath(); c.moveTo(fx, fy - 14); c.lineTo(fx + 10 + Math.sin(t * 8 + i) * 2, fy - 11); c.lineTo(fx, fy - 8); c.fill(); }
        c.restore();
      }
    }
    function drawWinFx(v) {
      const f = v.winFx; if (!f) return;
      const t = f.t, fade = t > 23.3 ? Math.max(0, (24 - t) / 0.7) : 1;
      c.fillStyle = `rgba(8,4,24,${Math.min(0.55, t * 0.5) * fade})`; c.fillRect(0, 0, W, H);
      // Flugzeug schreibt mit Rauch in den Himmel
      const text = 'Du hast es geschafft!', fs = Math.max(20, Math.min(54, W / 11)), ty = Math.max(fs, v.groundY * 0.2);
      c.font = `700 ${fs}px Fredoka, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const tw = c.measureText(text).width, x0 = W / 2 - tw / 2, px = x0 - 60 + (tw + 160) * Math.min(1, Math.max(0, (t - 0.6) / 3.6));
      if (t > 0.6) {
        c.save(); c.globalAlpha = fade * (t > 12 ? Math.max(0, (12.8 - t) / 0.8) : 1); c.beginPath(); c.rect(0, 0, Math.min(W, px - 20), H); c.clip();
        c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = fs * 0.28; c.strokeText(text, W / 2, ty);
        c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = fs * 0.12; c.strokeText(text, W / 2, ty);
        c.fillStyle = '#fffdf5'; c.fillText(text, W / 2, ty); c.restore();
        if (t < 4.6) { // Flugzeug mit Rauchfahne
          const py = ty + Math.sin(t * 6) * 4 - fs * 0.1;
          c.save(); c.translate(px, py);
          c.fillStyle = '#e2473b'; rr(c, -26, -6, 46, 12, 6); c.fill(); c.fillStyle = '#fff'; c.fillRect(-20, -1.5, 34, 3);
          c.fillStyle = '#b8322a'; c.beginPath(); c.moveTo(-4, 0); c.lineTo(-14, -22); c.lineTo(-6, -22); c.lineTo(6, 0); c.fill(); c.beginPath(); c.moveTo(-4, 2); c.lineTo(-12, 18); c.lineTo(-6, 18); c.lineTo(4, 2); c.fill();
          c.beginPath(); c.moveTo(-24, -2); c.lineTo(-32, -14); c.lineTo(-26, -14); c.lineTo(-18, -2); c.fill();
          c.fillStyle = '#9fe0ff'; c.beginPath(); c.arc(10, -4, 4, Math.PI, 0); c.fill();
          c.strokeStyle = '#333'; c.lineWidth = 2; c.beginPath(); c.moveTo(22, -8 * Math.cos(t * 60)); c.lineTo(22, 8 * Math.cos(t * 60)); c.stroke();
          c.restore();
          for (let k = 0; k < 6; k++) { c.fillStyle = `rgba(255,255,255,${0.5 - k * 0.08})`; c.beginPath(); c.arc(px - 34 - k * 12, py + Math.sin(t * 8 + k) * 3, 5 + k * 1.5, 0, TAU); c.fill(); }
        }
      }
      // Siegerehrung: Podest steigt auf, der Schütze steht oben mit Krone, die Menge jubelt, Konfettikanonen schießen auf ihn
      if (t > 3.6 && t < 13 && f.geo) {
        const G = f.geo, S = G.S, k = Math.min(1, (t - 3.6) / 1.0), ease = 1 - Math.pow(1 - k, 3), dy = (1 - ease) * (H - G.base + 140 * S) + (t > 12 ? Math.pow(t - 12, 2) * (H - G.base + 140 * S) : 0);
        c.save(); c.globalAlpha = fade; c.translate(0, dy);
        // Scheinwerferkegel
        [-1, 1].forEach(sd => { const sx = G.cx + sd * W * 0.45, a = Math.sin(t * 1.3 + sd) * 0.12; c.save(); c.translate(sx, G.base); c.rotate(a); const lg = c.createLinearGradient(0, 0, -sd * (W * 0.45), -G.base * 0.7); lg.addColorStop(0, 'rgba(255,250,200,0.35)'); lg.addColorStop(1, 'rgba(255,250,200,0)'); c.fillStyle = lg; c.beginPath(); c.moveTo(0, 0); c.lineTo(-sd * W * 0.45 - 40 * S, -G.base); c.lineTo(-sd * W * 0.45 + 40 * S, -G.base); c.fill(); c.restore(); });
        // hintere Reihe der Menge
        crowd(G, S * 0.62, G.base, t, 0, G.podW * 0.62);
        // Podest 2 – 1 – 3
        const pw = G.podW / 3, cols = [['#c0c6cf', '#8d939b', '2'], ['#ffd23f', '#d9a20f', '1'], ['#d9905a', '#a8642e', '3']], hs = [G.podH * 0.65, G.podH, G.podH * 0.45];
        [0, 1, 2].forEach(q => { const x = G.cx - G.podW / 2 + q * pw, h = hs[q], y = G.base - h, gr = c.createLinearGradient(x, 0, x + pw, 0); gr.addColorStop(0, cols[q][0]); gr.addColorStop(1, cols[q][1]); c.fillStyle = gr; c.fillRect(x, y, pw, h);
          c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x, y, pw, 3 * S); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x + pw - 2 * S, y, 2 * S, h);
          c.fillStyle = 'rgba(255,255,255,0.9)'; c.font = `800 ${Math.round(Math.min(h * 0.6, 18 * S))}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(cols[q][2], x + pw / 2, y + h * 0.55); });
        c.fillStyle = '#a8322a'; c.fillRect(G.cx - G.podW / 2 - 6 * S, G.base - 3 * S, G.podW + 12 * S, 3 * S);
        // Schütze mit Krone auf Platz 1
        c.save(); c.translate(G.cx, G.top); c.scale(S, S); drawPlayer({ big: true }, 0, 0, v.gun, t, 'cheer', (v.skins || {})[v.gun], 0); c.restore();
        // Konfetti der Kanonen
        (f.blast || []).forEach(p => { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col; c.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); c.restore(); });
        // vordere Reihe der Menge
        crowd(G, S * 0.7, H + 8 * S, t, 7, 0);
        // Konfettikanonen links und rechts
        G.cannons.forEach(cn => { const rec = Math.max(0, cn.kick || 0) * 8 * S; c.save(); c.translate(cn.x, cn.y); c.fillStyle = '#5a3a1f'; c.beginPath(); c.arc(0, 4 * S, 7 * S, 0, TAU); c.fill(); c.fillStyle = '#8a5a2b'; c.beginPath(); c.arc(0, 4 * S, 3 * S, 0, TAU); c.fill();
          c.rotate(cn.ang); c.translate(-rec, 0); const bg = c.createLinearGradient(0, -5 * S, 0, 5 * S); bg.addColorStop(0, '#ff7ad9'); bg.addColorStop(1, '#b8329a'); c.fillStyle = bg; rr(c, -6 * S, -5 * S, 26 * S, 10 * S, 4 * S); c.fill();
          ['#ffd23f', '#4be3ff', '#5ee07a'].forEach((sc, q) => { c.fillStyle = sc; c.fillRect(q * 7 * S - 2 * S, -5 * S, 2.5 * S, 10 * S); }); c.fillStyle = '#2a1030'; c.beginPath(); c.ellipse(20 * S, 0, 2 * S, 5 * S, 0, 0, TAU); c.fill();
          if ((cn.kick || 0) > 0.6) { c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(24 * S, 0, 6 * S * cn.kick, 0, TAU); c.fill(); } c.restore(); });
        c.restore();
      }
      if (t > 12.4 && t < 19) drawWinParade(v, f, t - 12.4);
      if (t > 18) drawWinTrophy(v, f, t - 18, fade);
      // Konfetti
      f.conf.forEach(p => { c.save(); c.globalAlpha = fade; c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col; c.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); c.restore(); });
      if (t > 2.5 && t < 23.3) { c.font = '600 12px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillText('Tippen zum Überspringen', W / 2, H - 8); }
    }

    // Akt 3 der Siegesshow: Parade aller Schützen durch die Zeitalter, Heißluftballons mit Bannern
    function drawWinParade(v, f, t) {
      const gy = v.groundY, S = Math.max(1, Math.min(1.8, Math.min(W * 1.1, gy) / 230)), n = f.parade.length, gap = 66 * S, sp = (W + n * gap + 80) / 6.2;
      const al = Math.min(1, t * 2, (6.6 - t) * 2); if (al <= 0) return;
      c.save(); c.globalAlpha = Math.max(0, al);
      // Titel
      const fs = Math.max(16, Math.min(34, W / 16)); c.font = `800 ${fs}px Fredoka, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = fs * 0.22; c.strokeStyle = 'rgba(40,20,60,0.8)'; const pty = Math.max(70, gy * 0.2); c.strokeText('Parade durch alle Zeitalter', W / 2, pty); c.fillStyle = '#ffd23f'; c.fillText('Parade durch alle Zeitalter', W / 2, pty);
      // Ballons
      [0.22, 0.55, 0.85].forEach((bx, q) => { const x = W * bx + Math.sin(t * 0.8 + q) * 14, y = gy * (0.62 - q * 0.08) - t * 22 * S, r = (20 + q * 4) * S, col = ['#e2473b', '#3fa9f5', '#5ee07a'][q];
        c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r * 0.85, r, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.3)'; for (let k = -1; k <= 1; k += 2) { c.beginPath(); c.ellipse(x + k * r * 0.4, y, r * 0.15, r * 0.95, 0, 0, TAU); c.fill(); }
        c.strokeStyle = '#5a3a1f'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - r * 0.4, y + r * 0.85); c.lineTo(x - r * 0.2, y + r * 1.35); c.moveTo(x + r * 0.4, y + r * 0.85); c.lineTo(x + r * 0.2, y + r * 1.35); c.stroke(); c.fillStyle = '#8a5a2b'; c.fillRect(x - r * 0.22, y + r * 1.35, r * 0.44, r * 0.3);
        c.strokeStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.moveTo(x, y + r * 1.65); c.lineTo(x, y + r * 2.1); c.stroke(); c.fillStyle = '#fff'; const bw = r * 2.4; c.fillRect(x - bw / 2, y + r * 2.1, bw, r * 0.6); c.fillStyle = col; c.font = `800 ${Math.round(r * 0.45)}px Fredoka, sans-serif`; c.fillText(['1.000 km', 'Bravo!', 'Held!'][q], x, y + r * 2.42); });
      // Marschierende Schützen, jeder in seinem Zeitalter-Outfit, mit Fähnchen
      f.parade.forEach((p, i) => { const x = -60 + t * sp - i * gap; if (x < -60 || x > W + 60) return; const bob = Math.abs(Math.sin(t * 6 + i)) * 2 * S;
        c.save(); c.translate(x, gy - bob); c.scale(S * 0.8, S * 0.8); drawPlayer({ big: true, tints: p.tint ? { [p.gun]: p.tint } : null }, 0, 0, p.gun, t + i, 'walk', p.skin, 0); c.restore();
        const fx = x + 14 * S, fy = gy - 72 * S; c.strokeStyle = '#5a3a1f'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(fx, gy - 30 * S); c.lineTo(fx, fy); c.stroke();
        c.fillStyle = ['#e2473b', '#ffd23f', '#3fa9f5', '#5ee07a', '#ff5ab4'][i % 5]; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + 16 * S + Math.sin(t * 8 + i) * 2, fy + 5 * S); c.lineTo(fx, fy + 10 * S); c.fill();
        c.font = `700 ${Math.round(9 * S)}px Fredoka, sans-serif`; c.textAlign = 'center'; const ly = gy - (i % 2 ? 96 : 84) * S; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.strokeText(p.name, x, ly); c.fillStyle = '#fff'; c.fillText(p.name, x, ly); });
      c.restore();
    }
    // Akt 4: riesiger Pokal mit Strahlen, Medaille und Statistik
    function drawWinTrophy(v, f, t, fade) {
      const gy = v.groundY, k = Math.min(1, t / 1.1), ease = 1 - Math.pow(1 - k, 3), S = Math.max(1, Math.min(2.4, Math.min(W, gy) / 200)) * (0.3 + 0.7 * ease) * (1 + Math.max(0, 0.12 * Math.sin(Math.min(Math.PI, t * 3))));
      const cx = W / 2, cy = gy * 0.48;
      c.save(); c.globalAlpha = fade * Math.min(1, t * 2);
      // Strahlenkranz
      c.save(); c.translate(cx, cy); c.rotate(t * 0.35); for (let q = 0; q < 16; q++) { c.rotate(TAU / 16); c.fillStyle = q % 2 ? 'rgba(255,220,100,0.16)' : 'rgba(255,255,255,0.08)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-30 * S, -Math.max(W, H)); c.lineTo(30 * S, -Math.max(W, H)); c.fill(); } c.restore();
      const gl = c.createRadialGradient(cx, cy, 5, cx, cy, 90 * S); gl.addColorStop(0, 'rgba(255,230,140,0.55)'); gl.addColorStop(1, 'rgba(255,230,140,0)'); c.fillStyle = gl; c.beginPath(); c.arc(cx, cy, 90 * S, 0, TAU); c.fill();
      // Pokal
      c.save(); c.translate(cx, cy); c.scale(S, S);
      const gold = c.createLinearGradient(-40, 0, 40, 0); gold.addColorStop(0, '#a8740f'); gold.addColorStop(0.35, '#ffe27a'); gold.addColorStop(0.55, '#ffd23f'); gold.addColorStop(1, '#b8860b');
      c.fillStyle = '#5a3a1f'; rr(c, -34, 44, 68, 16, 3); c.fill(); c.fillStyle = '#3a2614'; rr(c, -26, 34, 52, 12, 3); c.fill(); c.fillStyle = '#ffd23f'; c.fillRect(-16, 48, 32, 8); c.fillStyle = '#5a3a1f'; c.font = '800 7px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('1.000 km', 0, 52);
      c.fillStyle = gold; c.fillRect(-6, 10, 12, 26); c.beginPath(); c.ellipse(0, 34, 16, 4, 0, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(-34, -40); c.lineTo(34, -40); c.quadraticCurveTo(34, 12, 0, 14); c.quadraticCurveTo(-34, 12, -34, -40); c.fill();
      c.strokeStyle = gold; c.lineWidth = 6; c.beginPath(); c.arc(-36, -20, 13, Math.PI * 0.5, Math.PI * 1.5); c.stroke(); c.beginPath(); c.arc(36, -20, 13, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
      c.fillStyle = '#fff6c8'; c.beginPath(); c.ellipse(0, -40, 34, 6, 0, 0, TAU); c.fill(); c.fillStyle = '#c9971a'; c.beginPath(); c.ellipse(0, -40, 29, 4, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(-18, -20, 4, 14, 0.15, 0, TAU); c.fill();
      star(0, -14, 11, t * 0.8, '#fff3b0'); // Stern auf dem Pokal
      // Glitzer
      for (let q = 0; q < 5; q++) { const a = t * 2 + q * 1.3, sx = Math.cos(a) * (40 + q * 4), sy = -20 + Math.sin(a * 1.3) * 30, sz = 2 + Math.abs(Math.sin(t * 5 + q)) * 3; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(sx, sy - sz * 2); c.lineTo(sx + sz * 0.5, sy); c.lineTo(sx, sy + sz * 2); c.lineTo(sx - sz * 0.5, sy); c.fill(); c.beginPath(); c.moveTo(sx - sz * 2, sy); c.lineTo(sx, sy + sz * 0.5); c.lineTo(sx + sz * 2, sy); c.lineTo(sx, sy - sz * 0.5); c.fill(); }
      c.restore();
      // Titel und Statistik
      const fs = Math.max(20, Math.min(48, W / 12)); c.font = `800 ${fs}px Fredoka, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const ty = Math.max(70, cy - 80 * S - fs * 0.2); c.lineWidth = fs * 0.24; c.strokeStyle = '#5a2a00'; c.strokeText('CHAMPION DER ZEIT', cx, ty); c.fillStyle = '#ffd23f'; c.fillText('CHAMPION DER ZEIT', cx, ty);
      if (t > 1.2) { const st = f.stats, lines = [J.fmtNum(st.shots) + ' Schüsse', st.ages + ' Zeitalter', st.perfect ? J.fmtNum(st.perfect) + '× perfekt' : null, st.jumps ? st.jumps + ' Zeitsprünge' : null].filter(Boolean);
        const fy = Math.min(gy - 30, cy + 75 * S), bw = Math.min(W - 20, 110 * lines.length), sfs = Math.max(12, Math.min(18, W / 26)); c.globalAlpha *= Math.min(1, (t - 1.2) * 2);
        c.fillStyle = 'rgba(20,10,40,0.7)'; rr(c, cx - bw / 2, fy - sfs, bw, sfs * 2, sfs * 0.6); c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = 1.5; c.stroke();
        c.font = `700 ${sfs}px Fredoka, system-ui, sans-serif`; c.fillStyle = '#fff'; lines.forEach((l, i) => c.fillText(l, cx - bw / 2 + bw * (i + 0.5) / lines.length, fy)); }
      c.restore();
    }

    // Untergrund der Höhen-Ziele: Pfosten am Boden, Podest auf Stützen, Aufzug mit Schiene und Seil
    function drawTargetStand(v, t, x, y, r, gy) {
      const wood = '#7a5230', dark = '#4a2e14', metal = v.age >= 6, Y = yy => v.groundY - yy * v.scale;
      if (t.kind === 'ground') {
        c.fillStyle = dark; c.fillRect(x - 2, y + r * 0.8, 4, gy - y - r * 0.8);
        c.fillStyle = wood; c.beginPath(); c.moveTo(x - r * 0.9, gy); c.lineTo(x, y + r * 0.6); c.lineTo(x + r * 0.9, gy); c.lineWidth = 3; c.strokeStyle = wood; c.stroke();
      } else if (t.kind === 'post') {
        const pw = Math.max(10, r * 2.4), top = y + r + 2;
        c.fillStyle = metal ? '#6a6e75' : '#8a6a44'; c.fillRect(x - pw * 0.18, top, pw * 0.36, gy - top);
        c.strokeStyle = metal ? '#4a4e55' : '#5a3d22'; c.lineWidth = 2; c.beginPath();
        for (let yy = top + 6; yy < gy - 4; yy += 10) { c.moveTo(x - pw * 0.18, yy); c.lineTo(x + pw * 0.18, yy + 8); c.moveTo(x + pw * 0.18, yy); c.lineTo(x - pw * 0.18, yy + 8); }
        c.stroke();
        c.fillStyle = metal ? '#8d939b' : '#a0703c'; rr(c, x - pw / 2, top - 2, pw, 6, 2); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x - pw / 2 + 2, top - 1, pw - 4, 1.5);
        c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x, gy, pw * 0.5, 3, 0, 0, TAU); c.fill();
      } else if (t.kind === 'lift') {
        const yTop = Y(t.hi) - r - 8, pw = Math.max(10, r * 2.4);
        c.fillStyle = metal ? '#4a4e55' : '#5a3d22'; c.fillRect(x - pw / 2 - 3, yTop, 3, gy - yTop); c.fillRect(x + pw / 2, yTop, 3, gy - yTop);
        c.fillStyle = metal ? '#6a6e75' : '#7a5230'; c.fillRect(x - pw / 2 - 5, yTop - 4, pw + 10, 5);
        c.strokeStyle = 'rgba(30,20,10,0.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, yTop); c.lineTo(x, y - r); c.stroke();
        c.fillStyle = '#3b2b1a'; c.beginPath(); c.arc(x, yTop - 1, 3, 0, TAU); c.fill();
        const top = y + r + 2; c.fillStyle = metal ? '#8d939b' : '#a0703c'; rr(c, x - pw / 2, top - 2, pw, 5, 2); c.fill();
        // Pfeile zeigen die Fahrtrichtung
        c.fillStyle = 'rgba(255,255,255,0.7)'; const ay = (yTop + gy) / 2; [-1, 1].forEach(d => { c.beginPath(); c.moveTo(x + pw / 2 + 9, ay + d * 10); c.lineTo(x + pw / 2 + 5, ay + d * 4); c.lineTo(x + pw / 2 + 13, ay + d * 4); c.fill(); });
      }
    }
    // ---------- Challenge-Ziele ----------
    function drawChallenge(v) {
      const ch = v.chal; if (!ch) return;
      const X = x => v.x0 + x * v.scale, Y = y => v.groundY - y * v.scale, gy = v.groundY;
      if (ch.tower) drawObstacle(v, { o: ch.tower, state: 'active', hp: ch.hp, hit: ch.hit, ys: ch.ys, blocking: false });
      if (ch.ground) {
        const x = X(ch.ground.x != null ? ch.ground.x : ch.ground.at), w = Math.max(8, ch.ground.w * 2 * v.scale), look = ch.c.look;
        if (look === 'cart') { // Karren mit Zielscheibe
          c.fillStyle = '#8a5a2b'; rr(c, x - w / 2 - 4, gy - 16, w + 8, 10, 2); c.fill(); c.fillStyle = '#5a3d1f'; [-1, 1].forEach(sd => { c.beginPath(); c.arc(x + sd * (w / 2 - 1), gy - 5, 5, 0, TAU); c.fill(); });
          c.strokeStyle = '#3b2b1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - w / 2 - 4, gy - 12); c.lineTo(x - w / 2 - 16, gy - 8); c.stroke();
        } else if (look === 'train') { // Panzerzug
          c.fillStyle = '#3d4436'; rr(c, x - w / 2 - 8, gy - 22, w + 16, 16, 3); c.fill(); c.fillStyle = '#2a2e26'; c.fillRect(x - w / 2 - 2, gy - 30, 12, 8); c.fillRect(x + 4, gy - 27, 20, 3);
          c.fillStyle = '#111'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x - w / 2 - 4 + k * (w + 8) / 3, gy - 5, 4.5, 0, TAU); c.fill(); }
          c.fillStyle = 'rgba(220,220,220,0.5)'; c.beginPath(); c.arc(x - w / 2 + 2, gy - 36 - Math.sin(v.time * 6) * 2, 5, 0, TAU); c.fill();
        }
        const ty = look ? gy - (look === 'train' ? 22 : 16) : gy;
        ['#e2473b', '#fff', '#e2473b'].forEach((col, i) => { c.fillStyle = col; c.fillRect(x - w / 2 + i * w / 6, ty - 4, w - i * w / 3, 8); });
        c.strokeStyle = '#3b2b1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, ty); c.lineTo(x, ty - 34); c.stroke();
        c.fillStyle = '#e2473b'; c.beginPath(); c.moveTo(x, ty - 34); c.lineTo(x + 14, ty - 29); c.lineTo(x, ty - 24); c.fill();
      }
      if (ch.c.ceil) { // Decke aus Fels mit Tropfsteinen, Ziele hängen an Seilen
        const cy = Y(ch.c.ceil);
        const g = c.createLinearGradient(0, cy - 40, 0, cy); g.addColorStop(0, '#4a4038'); g.addColorStop(1, '#7d6e5e'); c.fillStyle = g; c.fillRect(0, 0, W, cy);
        c.fillStyle = '#7d6e5e'; for (let q = 0; q < W / 18; q++) { const x = q * 18 + 6, h = 6 + ((q * 37) % 11); c.beginPath(); c.moveTo(x - 5, cy); c.lineTo(x, cy + h); c.lineTo(x + 5, cy); c.fill(); }
        c.fillStyle = 'rgba(255,255,255,0.12)'; for (let q = 0; q < 30; q++) c.fillRect((q * 97) % W, cy - 6 - (q * 31) % Math.max(8, cy - 8), 6, 2);
        c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, cy); c.lineTo(W, cy); c.stroke();
        (ch.targets || []).forEach(t => { c.strokeStyle = '#c9a46a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(t.x), cy); c.lineTo(X(t.x) + Math.sin(v.time * 1.5 + t.ph) * 2, Y(t.y)); c.stroke(); });
      }
      if (ch.pad) { // fahrendes Sprungbrett: Wagen mit Federbrett
        const x = X(ch.pad.x), w = Math.max(26, ch.pad.w * 2 * v.scale), bo = ch.pad.boing, lift = Math.sin(bo * 16) * bo * 8;
        c.fillStyle = '#8a5a2b'; rr(c, x - w / 2 - 4, gy - 14, w + 8, 8, 2); c.fill(); c.fillStyle = '#5a3d1f'; [-1, 1].forEach(sd => { c.beginPath(); c.arc(x + sd * (w / 2 - 2), gy - 5, 5, 0, TAU); c.fill(); c.fillStyle = '#c9a46a'; c.beginPath(); c.arc(x + sd * (w / 2 - 2), gy - 5, 1.5, 0, TAU); c.fill(); c.fillStyle = '#5a3d1f'; });
        c.strokeStyle = '#9aa3ad'; c.lineWidth = 2; for (let q = 0; q < 4; q++) { const px = x - w / 2 + 4 + q * (w - 8) / 3; c.beginPath(); for (let k = 0; k <= 6; k++) c.lineTo(px + (k % 2 ? 3 : -3), gy - 14 - k * (6 + lift) / 6); c.stroke(); }
        c.fillStyle = '#e2473b'; rr(c, x - w / 2, gy - 24 - lift, w, 5, 2); c.fill(); c.fillStyle = '#fff'; for (let q = 0; q < 4; q++) c.fillRect(x - w / 2 + 3 + q * w / 4, gy - 24 - lift, w / 8, 5);
        c.fillStyle = '#ffd23f'; c.font = '700 12px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillText('⇡', x, gy - 28 - lift - Math.abs(Math.sin(v.time * 4)) * 3);
      }
      (ch.targets || []).forEach(t => {
        const x = X(t.x), y = Y(t.y), r = Math.max(8, t.r * v.scale);
        if (t.kind) drawTargetStand(v, t, x, y, r, gy);
        if (ch.c.id === 'turm') { c.fillStyle = '#7b7d84'; c.fillRect(x - 6, y + r, 12, gy - y - r); }
        if (ch.c.look === 'kite') { // Drachen mit Schnur und Schwanz
          c.globalAlpha = t.hit ? 0.35 : 1;
          c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y + r); c.quadraticCurveTo(x - 30, (y + gy) / 2, x - 50, gy); c.stroke();
          c.strokeStyle = '#ffd23f'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + r * 1.3); for (let k = 1; k <= 4; k++) c.lineTo(x + Math.sin(v.time * 5 + k) * 5, y + r * 1.3 + k * 7); c.stroke();
          c.fillStyle = ['#e2473b', '#4be3ff', '#5ee07a'][Math.floor(t.ph) % 3]; c.beginPath(); c.moveTo(x, y - r * 1.3); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.3); c.lineTo(x - r, y); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.moveTo(x, y - r * 1.3); c.lineTo(x, y + r * 1.3); c.moveTo(x - r, y); c.lineTo(x + r, y); c.stroke(); c.globalAlpha = 1;
          if (t.hit) { c.font = '700 14px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#5ee07a'; c.fillText('✓', x, y); }
          return;
        }
        c.globalAlpha = t.hit ? 0.35 : 1;
        c.fillStyle = '#e2473b'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r * 0.62, 0, TAU); c.fill();
        c.fillStyle = '#e2473b'; c.beginPath(); c.arc(x, y, r * 0.28, 0, TAU); c.fill();
        c.globalAlpha = 1;
        if (t.hit) { c.font = '700 14px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#5ee07a'; c.fillText('✓', x, y); }
      });
      if (ch.train) { // Trainingszentrum: Schild, Zähler und Belohnung
        if (v.phase !== 'aim') label(W / 2 - 30, 58, '🏋️ ' + ch.c.name + ' · Ziel ' + ((v.trainN || 0) + 1), 'rgba(40,90,60,0.88)');
        const rw = ch.reward;
        if (rw && rw.t < 1.6) {
          const k = Math.min(1, rw.t / 0.3), pop = k < 1 ? 0.4 + 0.6 * k + Math.sin(k * Math.PI) * 0.3 : 1, a = rw.t > 1.2 ? (1.6 - rw.t) / 0.4 : 1;
          c.save(); c.globalAlpha = a; c.translate(W / 2, v.groundY * 0.42); c.scale(pop, pop); c.textAlign = 'center'; c.textBaseline = 'middle';
          c.font = `700 ${Math.min(34, W / 11)}px Fredoka, system-ui, sans-serif`; c.lineWidth = 6; c.strokeStyle = 'rgba(10,40,20,0.8)'; c.strokeText(rw.text, 0, 0); c.fillStyle = '#5ee07a'; c.fillText(rw.text, 0, 0);
          c.font = '600 12px Fredoka, system-ui, sans-serif'; c.lineWidth = 4; c.strokeText(rw.sub, 0, 28); c.fillStyle = '#eaffd0'; c.fillText(rw.sub, 0, 28);
          c.restore();
        }
        return;
      }
      if (ch.duel) { drawDuelHud(v, ch.duel); return; }
      if (ch.tutc) { if (v.phase !== 'aim') label(W / 2, 58, '🎓 ' + ch.c.name, 'rgba(40,110,70,0.9)'); return; }
      const t = ch.c.name + ' · Versuch ' + Math.min(ch.c.tries, ch.used + 1) + '/' + ch.c.tries + (ch.targets ? ' · Ziele ' + ch.targets.filter(x => x.hit).length + '/' + ch.targets.length : '') + (ch.tower ? ' · Teile ' + ch.hp.filter(h => h <= 0).length + '/' + ch.hp.length : '');
      if (v.phase !== 'aim') label(W / 2, 58, '🏆 ' + t, 'rgba(90,40,120,0.85)');
    }

    // Duell (Runde 10): Anzeigetafel mit beiden Spielern, wer dran ist, und großer Wechsel-Hinweis
    function drawDuelHud(v, D) {
      const cols = ['#e2473b', '#2f6fb2'], bw = Math.min(W - 150, 340), x0 = 8, y0 = 40, h = 38;
      c.save(); c.fillStyle = 'rgba(20,12,30,0.82)'; rr(c, x0, y0, bw, h, 12); c.fill();
      c.font = '700 11px Fredoka, system-ui, sans-serif'; c.textBaseline = 'middle';
      [0, 1].forEach(p => { const cx = x0 + (p ? bw * 0.75 : bw * 0.25), on = D.turn === p && !D.over;
        if (on) { c.fillStyle = cols[p]; rr(c, x0 + p * bw / 2 + 3, y0 + 3, bw / 2 - 6, h - 6, 9); c.fill(); }
        c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText((on ? '▶ ' : '') + D.names[p], cx, y0 + 13);
        c.font = '600 10px Fredoka, system-ui, sans-serif'; c.fillStyle = on ? '#fff' : 'rgba(255,255,255,0.7)'; c.fillText(D.line(p), cx, y0 + 27); c.font = '700 11px Fredoka, system-ui, sans-serif'; });
      c.fillStyle = '#ffd23f'; c.textAlign = 'center'; c.font = '800 12px Fredoka, system-ui, sans-serif'; c.fillText('⚔️', x0 + bw / 2, y0 + h / 2);
      if (D.flash > 0) { const a = Math.min(1, D.flash * 2), pop = 1 + Math.max(0, D.flash - 1.6) * 0.8;
        c.globalAlpha = a; c.translate(W / 2, v.groundY * 0.5); c.scale(pop, pop); c.textAlign = 'center';
        c.font = `800 ${Math.min(36, W / 10)}px Fredoka, system-ui, sans-serif`; c.lineWidth = 7; c.strokeStyle = 'rgba(0,0,0,0.6)'; const tx = D.names[D.turn] + ' ist dran!'; c.strokeText(tx, 0, 0); c.fillStyle = cols[D.turn]; c.fillText(tx, 0, 0);
        c.font = '600 13px Fredoka, system-ui, sans-serif'; c.lineWidth = 4; c.strokeText('Gerät weitergeben', 0, 30); c.fillStyle = '#fff'; c.fillText('Gerät weitergeben', 0, 30); }
      c.restore();
    }

    // ---------- Hauptzeichnung ----------
    function draw(v) {
      const th = THEME[v.age];
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (v.shake > 0) c.translate(Math.sin(v.time * 90) * 6 * v.shake, Math.cos(v.time * 70) * 4 * v.shake);
      drawSky(v, th);
      drawGround(v, th);
      const gy = v.groundY;
      // Ziel und Rekord
      const goalX = v.x0 + J.P.goal * v.scale;
      if (goalX < W - 10) flag(goalX, gy, '#ffd23f', 'Ziel ' + J.fmtKm(J.P.goal), 60);
      if (v.record > 0) { const rx = v.x0 + v.record * v.scale; if (rx < W - 10) flag(rx, gy, '#ff7a3d', 'Rekord', 64); }
      if (!v.chal) v.obstacles.forEach(o => drawObstacle(v, o));
      drawPortal(v);
      drawWreckage(v);
      (v.events || []).forEach(e => drawEvent(v, e));
      drawChallenge(v);
      // Luftboxen am Fallschirm (Runde 9)
      (v.boxes || []).forEach(b => { if (!b.got) drawAirBox(v, b, gy); });
      if (v.boxFx) { const f = v.boxFx, x = v.x0 + f.x * v.scale, y = gy - f.y * v.scale, k = f.t / 1.2; // Kiste platzt: Bretter fliegen, Lichtstrahl
        c.save(); c.globalAlpha = 1 - k; c.fillStyle = 'rgba(255,240,170,0.5)'; c.beginPath(); c.arc(x, y, 10 + k * 40, 0, TAU); c.fill();
        for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + 0.4, d = k * 60; c.save(); c.translate(x + Math.cos(an) * d, y + Math.sin(an) * d + k * k * 40); c.rotate(k * 8 + i); c.fillStyle = '#b07a3e'; c.fillRect(-6, -2, 12, 4); c.restore(); }
        c.restore(); }
      // Sterne
      v.stars.forEach(s => {
        if (s.got) return;
        const x = v.x0 + s.x * v.scale, y = gy - s.y * v.scale;
        if (x > W + 20 || y < -20) return;
        c.fillStyle = 'rgba(255,230,120,0.25)'; c.beginPath(); c.arc(x, y, 15, 0, TAU); c.fill();
        star(x, y, 10, v.time * 1.5 + s.x, '#ffd23f');
      });
      v.flyers.forEach(f => drawFlyer(v, f));
      // Zielhilfe vor dem Schuss
      const m = muzzle(v.gun, v.angle, v.ageFx ? null : v.cur);
      const cx = v.x0, ballOrigin = { x: cx + m.x, y: gy + m.y };
      if (v.phase === 'idle' || v.phase === 'walk' || v.phase === 'aim') {
        const a = v.angle * Math.PI / 180;
        if (v.preview && v.preview.length) { // Flugbahn-Vorschau (Länge hängt von der Zielhilfe ab)
          c.fillStyle = 'rgba(255,255,255,0.85)';
          v.preview.forEach((p, i) => { const x = v.x0 + p[0] * v.scale, y = gy - p[1] * v.scale; c.globalAlpha = 0.9 * (1 - i / v.preview.length) + 0.1; c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); });
          c.globalAlpha = 1;
        }
        c.font = '700 12px Fredoka, system-ui, sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText(Math.round(v.angle) + '°', ballOrigin.x + Math.cos(a) * 78, ballOrigin.y - Math.sin(a) * 78);
      }
      // Flugspur
      if (v.trail.length > 1) { // Flugspur des letzten Schusses, blendet nach der Landung aus
        c.strokeStyle = `rgba(255,255,255,${0.75 * Math.max(0, Math.min(1, v.trailA))})`; c.lineWidth = 2; c.setLineDash([3, 5]);
        c.beginPath();
        v.trail.forEach((p, i) => { const x = v.x0 + p[0] * v.scale, y = gy - p[1] * v.scale; i ? c.lineTo(x, y) : c.moveTo(x, y); });
        c.stroke(); c.setLineDash([]);
      }
      if (v.lastLand) flag(v.x0 + v.lastLand.x * v.scale, gy, '#4ccf6a', v.lastLand.text, 30);
      // Schreine direkt hinter der Kanone (je gekaufter Art einer)
      // Schreine ein paar Meter hinter dem Schützen, ganz sichtbar (Platz schafft game.js über v.shrineLay)
      if ((!v.chal || v.chal.train) && v.shrineLay && v.shrineLay.n) {
        const L = v.shrineLay, ks = (v.shrineK || []).slice(0, L.n), right = v.x0 - 30 - 34, x1 = right - (L.cols - 0.5) * L.step;
        const front = ks.slice(0, L.cols), back = ks.slice(L.cols);
        back.forEach((k, i) => drawShrineScene(x1 + (i + 0.5) * L.step, gy - 10 - 24 * L.sc, k, v.time, i + 5, L.sc * 0.85));
        front.forEach((k, i) => drawShrineScene(x1 + i * L.step, gy - 7, k, v.time, i, L.sc));
      }
      // Kanone und Spieler
      (v.events || []).forEach(e => drawWeather(v, e));
      if (v.ageFx) { // alte Kanone schrumpft und glüht, neue springt mit Überschwingen heraus
        const t = v.ageFx.t, old = t < 1.1, k = old ? Math.max(0.05, 1 - Math.max(0, t - 0.4) / 0.7) : Math.min(1, (t - 1.1) / 0.35);
        const sc = old ? k : (k < 1 ? k * 1.25 - Math.max(0, k - 0.8) * 1.25 : 1), age = J.AGES[old ? v.ageFx.from : v.ageFx.to].gun;
        c.save(); c.translate(cx, gy); c.scale(sc, sc); if (old) c.rotate(Math.sin(t * 30) * 0.05 * (t > 0.4 ? 1 : 0)); c.translate(-cx, -gy);
        if (old && t > 0.4) { c.shadowColor = '#fff3b0'; c.shadowBlur = 30; }
        drawCannon(v, cx, gy, age, v.angle, 0, old ? { kraft: 3, wucht: 3, ziel: 3, gluck: 3 } : null); c.restore();
        const pa = J.AGES[t < 1.1 ? v.ageFx.from : v.ageFx.to].gun; drawPlayer(v, v.playerX, gy, pa, v.time, 'idle', (v.skins || {})[pa], 0);
      } else {
        drawCannon(v, cx, gy, v.gun, v.angle, v.recoil, v.cur);
        drawAddons(v, cx, gy, v.gun, v.angle, v.cur);
        if (!v.hidePlayer) { if (v.gbot) drawGunBot(v, gy); else drawPlayer(v, v.playerX, gy - (v.playerY || 0), v.gun, v.time, v.walking ? 'walk' : v.pose, (v.skins || {})[v.gun], v.act); }
      }
      drawRocket(v);
      if (v.muzzleFx) { // Mündungsfeuer: Stern aus Flammenzungen (Pulver), Plasmaringe, Schubflamme oder Holz-Schnalzen
        const f = v.muzzleFx, k = 1 - f.t / 0.5; c.save(); c.translate(f.x, f.y); c.rotate(-f.a);
        if (f.kind === 'powder' || f.kind === 'rocket') {
          const L = (f.kind === 'rocket' ? 22 : 34) * (0.5 + k), gl = c.createRadialGradient(0, 0, 1, 0, 0, L); gl.addColorStop(0, `rgba(255,250,210,${k})`); gl.addColorStop(0.4, `rgba(255,170,50,${0.85 * k})`); gl.addColorStop(1, 'rgba(255,90,20,0)');
          c.fillStyle = gl; c.beginPath(); for (let q = 0; q < 14; q++) { const an = q / 14 * TAU, r = q % 2 ? L * 0.35 : L * (an < 0.6 || an > TAU - 0.6 ? 1.3 : 0.65); c.lineTo(Math.cos(an) * r * (an < 1 || an > TAU - 1 ? 1.4 : 1), Math.sin(an) * r * 0.7); } c.closePath(); c.fill();
        } else if (f.kind === 'plasma') { for (let q = 0; q < 3; q++) { const r = 6 + (1 - k) * 30 + q * 7; c.strokeStyle = `rgba(${q % 2 ? '255,122,217' : '75,227,255'},${k * 0.9})`; c.lineWidth = 2.4; c.beginPath(); c.ellipse(q * 8 * (1 - k), 0, r * 0.35, r, 0, 0, TAU); c.stroke(); } }
        else { c.strokeStyle = `rgba(255,255,255,${k * 0.8})`; c.lineWidth = 2; for (let q = -2; q <= 2; q++) { c.beginPath(); c.moveTo(6, q * 4); c.lineTo(16 + (1 - k) * 16, q * 7); c.stroke(); } }
        c.restore();
      }
      if (v.flash > 0) {
        c.fillStyle = `rgba(255,220,120,${v.flash})`; c.beginPath(); c.arc(ballOrigin.x, ballOrigin.y, 18 * v.flash + 6, 0, TAU); c.fill();
      }
      // Kugel
      if (v.ball) {
        const bx = v.x0 + v.ball.x * v.scale, by = gy - v.ball.y * v.scale;
        const giant = (v.events || []).some(e => e.type === 'giant') || v.ball.ammo === 'riesen', gs = (v.events || []).some(e => e.type === 'giant') ? 2.2 : giant ? 1.7 : 1; c.save(); if (giant) { const yy = Math.min(by, gy - 4 * gs); c.translate(bx, yy); c.scale(gs, gs); c.translate(-bx, -yy); }
        if (v.ball.ammo && v.ball.ammo !== 'kugel') drawAmmo(v.ball.ammo, bx, Math.min(by, gy - 4), v.ball.vx, v.ball.vy, v.time, v.ball.boosted);
        else if (v.ballSkin && v.ballSkin !== 'std') drawBallSkin(v.ballSkin, bx, Math.min(by, gy - 4), v.ball.vx, v.ball.vy, v.time, 5.5 * (1 + 0.12 * (v.cur ? v.cur.wucht : 0)));
        else drawBall(v.age, v.cur ? v.cur.wucht : 0, bx, Math.min(by, gy - 4), v.ball.vx, v.ball.vy, v.time, 1);
        c.restore();
        if (by < -8) { // Kugel oberhalb des Bildes: Pfeil
          c.fillStyle = '#fff'; c.beginPath(); c.moveTo(bx, 4); c.lineTo(bx - 6, 14); c.lineTo(bx + 6, 14); c.fill();
          c.font = '600 11px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(J.fmtKm(v.ball.y) + ' hoch', bx, 16);
        }
      }
      // Partikel
      v.parts.forEach(p => { c.globalAlpha = Math.max(0, p.life); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); });
      c.globalAlpha = 1;
      // Schwebende Texte
      c.textAlign = 'center'; c.textBaseline = 'middle';
      v.texts.forEach(t => {
        c.globalAlpha = Math.min(1, t.life * 2);
        c.font = `700 ${t.size || 15}px Fredoka, system-ui, sans-serif`;
        c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,0.55)'; c.strokeText(t.text, t.x, t.y);
        c.fillStyle = t.col || '#fff'; c.fillText(t.text, t.x, t.y);
      });
      c.globalAlpha = 1;
      // Laufende Distanz während des Flugs
      if (v.ball && v.phase === 'flight') {
        c.font = '700 20px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top';
        c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,0.5)'; const t = J.fmtKm(v.ball.x);
        c.strokeText(t, W / 2, 14); c.fillStyle = '#fff'; c.fillText(t, W / 2, 14);
      }
      drawGoodFx(v);
      drawBuyFx(v, gy);
      (v.events || []).forEach((e, k) => drawEventBadge(v, e, k));
      drawEventIntro(v);
      drawNearFx(v);
      drawAgeFx(v);
      drawWinFx(v);
      drawRift(v);
      // Feuerwerk-Funken über dem Overlay
      if (v.ageFx || v.winFx) v.parts.forEach(p => { if (!p.spark) return; c.globalAlpha = Math.max(0, Math.min(1, p.life)); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); });
      c.globalAlpha = 1;
      if (v.info) { const iy = v.groundY - v.info.length * 14 - 10; c.font = '500 11px ui-monospace, Menlo, monospace'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(6, iy, Math.min(W - 12, 330), v.info.length * 14 + 4); c.fillStyle = '#9fffb0'; v.info.forEach((t, i) => c.fillText(t, 10, iy + 2 + i * 14)); }
      drawBar(v);
    }

    return { previewBall, setPileSkin: k => { pileSkin = k; }, resize, draw, muzzle, partColor, previewPlayer, drawShrine, rocketPos, bgEvent: k => bgEvent(k, lastT), bgList: a => BG_EPS[a], get bgEp() { return bgEp; } };
  }

  root.makeRenderer = makeRenderer;
})(window);
