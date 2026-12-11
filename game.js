// Epochenschuss – Steuerung: Zustand, Bedienung, Schuss-Ablauf, Ereignisse, Challenges, Speichern, Spielschleife
(function () {
  'use strict';
  const J = window.JS;
  const $ = q => document.querySelector(q);
  const SAVE = 'jushoot-v2', SCORES = 'jushoot-scores';
  const VERSION = '0.9.20'; // gleich halten mit VERSION in sw.js, wird im Menü angezeigt
  const G = 9.81e-3; // km/s²

  // ---------- Speichern ----------
  function store(key, val) { try { if (val === undefined) return JSON.parse(localStorage.getItem(key) || 'null'); localStorage.setItem(key, JSON.stringify(val)); } catch (e) { return null; } return null; }
  function load() { const s = store(SAVE); return s && s.v >= 2 ? J.migrate(s) : null; }
  function save() { if (lesson) return; s.t = Date.now(); store(SAVE, s); updateScore(); } // im Lehrgang wird nichts gespeichert
  let lesson = null;

  let s = null;
  s = load() || fresh();
  function fresh(name) { const n = J.newState(); n.name = name || (s && s.name) || ''; n.st = { perfect: 0, parts: 0, ups: 0 }; return n; }
  s.st = s.st || { perfect: 0, parts: 0, ups: 0 };
  let sound = store('jushoot-sound') !== false;
  // Entwickler-Version überall außer auf der öffentlichen Seite (github.io): lokal, Claude-Vorschau, Einzeldatei
  const DEV = !/\.github\.io$/i.test(location.hostname);
  // Entwickler-Schalter, bleiben auf dem Gerät gespeichert (öffentlich immer aus)
  const dev = Object.assign({ hitbox: false, fullPreview: false, autoPerfect: false, slowmo: false, info: false, noEvents: false }, DEV ? store('jushoot-dev') || {} : {});
  const away = J.offline(s, Date.now());

  // ---------- Ton (WebAudio, ohne Dateien) ----------
  let ac = null;
  function sfx(type) {
    if (!sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.connect(g); g.connect(ac.destination);
      const set = {
        fire: ['sawtooth', 160, 50, 0.25, 0.25], star: ['sine', 880, 1320, 0.12, 0.15], hit: ['square', 120, 60, 0.18, 0.2],
        buy: ['triangle', 520, 780, 0.15, 0.15], land: ['sine', 220, 110, 0.15, 0.2], perfect: ['triangle', 660, 990, 0.2, 0.2],
        up: ['triangle', 330, 990, 0.5, 0.2], boost: ['sine', 300, 700, 0.15, 0.15], click: ['sine', 600, 600, 0.04, 0.08],
        bad: ['sawtooth', 200, 90, 0.25, 0.15], tap: ['triangle', 420, 380, 0.05, 0.1],
      }[type];
      o.type = set[0]; o.frequency.setValueAtTime(set[1], t); o.frequency.exponentialRampToValueAtTime(set[2], t + set[3]);
      g.gain.setValueAtTime(set[4], t); g.gain.exponentialRampToValueAtTime(0.001, t + set[3]);
      o.start(t); o.stop(t + set[3] + 0.02);
    } catch (e) { /* kein Ton */ }
  }

  // ---------- Szene ----------
  const canvas = $('#stage');
  const R = makeRenderer(canvas, J);
  // Seit Runde 8 nur 2 Stufen je Linie: Kanonen-Optik zeigt Stufe 1 als 2 und Stufe 2 als 3 (golden)
  const VCUR = cur => { const o = {}; for (const k in cur) o[k] = [0, 2, 3][Math.min(2, cur[k] || 0)]; return o; };
  const VIS = a => J.AGES[Math.max(0, Math.min(J.AGES.length - 1, a))].vis; // Aussehen: eines der 9 gezeichneten Grund-Zeitalter
  const GUN = a => J.AGES[Math.max(0, Math.min(J.AGES.length - 1, a))].gun; // Kanone und Schütze: 0–8 wie VIS, 9–12 eigene der neuen Zeitalter
  const view = {
    W: 0, H: 0, x0: 60, groundY: 200, scale: 1000, age: s.age, angle: s.angle, phase: 'idle', time: 0, dt: 0, cur: s.cur,
    playerX: 0, pose: 'idle', recoil: 0, flash: 0, ball: null, trail: [], stars: [], flyers: [], events: [], obstacles: [], parts: [], texts: [],
    record: s.runRec, lastLand: null, bar: null, preview: [], event: null, chal: null,
    debris: [], ghosts: [], trailA: 1, shake: 0, intro: null, ageFx: null,
  };
  let phase = 'idle', phaseT = 0, shot = null, targetScale = null, zoom = 1, chal = null;
  const hitMap = {}, obsYs = {}; // Treffer-Wackeln und geglättete Standhöhen (Fall-Animation) je Hindernis-Teil

  function layout() {
    const sz = R.resize();
    view.W = sz.W; view.H = sz.H;
    view.groundY = Math.round(sz.H - Math.max(34, sz.H * 0.13));
    view.x0b = Math.round(Math.max(64, Math.min(110, sz.W * 0.12)));
    view.x0 = view.x0b + shrineLay((view.shrineK || []).length).space;
    view.playerX = shootX(); // der Schütze bleibt an der Kanone stehen
  }
  const shootX = () => view.x0 - 30;
  // Schreine stehen ein paar Meter hinter dem Schützen (Runde 9, Nico): die Kanone rückt dafür nach rechts.
  // Bis 4 Arten eine Reihe, sonst zwei versetzte Reihen (hintere etwas höher und kleiner).
  const SHR_STEP = 50;
  function shrineLay(n) {
    if (!n) return { n: 0, space: 0 };
    const A = Math.max(120, Math.min(view.W * 0.3, 300)), cols = n <= 4 ? n : Math.ceil(n / 2), sc = Math.min(0.85, A / (cols * SHR_STEP));
    return { n, cols, sc, step: SHR_STEP * sc, space: Math.round(cols * SHR_STEP * sc + 34) };
  }
  // Schütze während des Zeitsprungs: läuft zur Rakete, klettert die Leiter hoch, verschwindet darin
  function jumpPlayer() {
    view.playerY = 0; view.hidePlayer = false; view.playerX = shootX();
    const r = view.rocket; if (!r) return;
    const t = r.t, tx = r.rx - 16;
    if (t > JT.door) view.playerX = shootX() + (tx - shootX()) * Math.min(1, (t - JT.door) / (JT.walk - JT.door));
    if (t > JT.walk) { view.playerX = tx + 4; view.playerY = Math.min(1, (t - JT.walk) / (JT.climb - JT.walk)) * 52; }
    view.hidePlayer = t > JT.climb;
    view.walking = t > JT.door && t < JT.climb;
  }
  const rad = d => d * Math.PI / 180;

  function syncObstacles() {
    const blk = J.nextBlocking(s);
    let firstOutline = true;
    view.obstacles = J.OBS.map(o => {
      const state = J.obsState(s, o.id);
      if (!obsYs[o.id]) obsYs[o.id] = o.parts.map((p, i) => J.partLevel(o, s.oh[o.id], i));
      const r = { o, state, hp: s.oh[o.id], hit: hitMap[o.id] = hitMap[o.id] || [], ys: obsYs[o.id], blocking: !!blk && blk.id === o.id, firstOutline: false };
      if (state === 'outline' && firstOutline) { r.firstOutline = true; firstOutline = false; }
      return r;
    });
  }

  function fitScale(xMax, yMax) {
    return Math.min((view.W - view.x0 - 36) / Math.max(1e-5, xMax), (view.groundY - 70) / Math.max(1e-5, yMax));
  }
  const vel = (power, q) => Math.sqrt(J.stats(s).range * G) * power / 100 * (q || 1);

  // Automatische Ansicht vor dem Schuss: Flugweite, Sterne, Ereignis und das blockierende Hindernis
  function autoScale() {
    if (chal) {
      const c = chal.c; let xm = 0, ym = 0;
      if (c.type === 'ground') { xm = c.at * (1 + (c.move || 0)) * 1.2; ym = c.at * 0.3; }
      else if (c.type === 'tower') { xm = chal.tower.end * 1.25; ym = Math.max(chal.tower.top * 1.5, xm * 0.25); }
      else if (c.type === 'free') { const st = J.stats(s); xm = st.range * 1.05; ym = st.range * 0.3; }
      else if (c.type === 'bounce') { xm = c.at * (1 + c.move) * 1.25; c.targets.forEach(t => { xm = Math.max(xm, t[0] * 1.15); }); ym = c.ceil * 1.12; }
      else c.targets.forEach(t => { xm = Math.max(xm, t[0] * (1 + (c.move || 0)) * 1.15); ym = Math.max(ym, Math.max(t[1], t[3] || 0) * 1.35); });
      return fitScale(xm, ym);
    }
    const st = J.stats(s), v = vel(s.power), a = rad(s.angle);
    const d = v * v * Math.sin(2 * a) / G, apex = v * v * Math.sin(a) ** 2 / (2 * G);
    let xMax = Math.max(d * 1.1, st.range * 0.5), yMax = Math.max(apex * 1.2, st.range * 0.12);
    const blk = J.nextBlocking(s);
    if (blk && blk.at < st.range * 2.2) { xMax = Math.max(xMax, blk.end * 1.12); yMax = Math.max(yMax, blk.top * 1.4); }
    view.stars.forEach(t => { xMax = Math.max(xMax, t.x * 1.08); yMax = Math.max(yMax, t.y * 1.15); });
    view.boxes.forEach(t => { if (!t.got) { xMax = Math.max(xMax, t.x * 1.08); yMax = Math.max(yMax, t.y * 1.3); } });
    for (const e of view.events) {
    if (e && e.type === 'bird' && !e.got) { xMax = Math.max(xMax, e.cx * 1.15); yMax = Math.max(yMax, e.cy * 1.35); }
    if (e && e.type === 'bonusAir') { xMax = Math.max(xMax, e.x * 1.1); yMax = Math.max(yMax, e.y * 1.3); }
    if (e && (e.type === 'bonusGround' || e.type === 'mole' || e.type === 'plant')) xMax = Math.max(xMax, e.at * 1.1);
    if (e && e.type === 'plant') yMax = Math.max(yMax, e.h * 1.6);
    if (e.type === 'portal') { xMax = Math.max(xMax, e.bx * 1.1); yMax = Math.max(yMax, e.by * 1.4); }
    if (e.type === 'tornado') { xMax = Math.max(xMax, e.at * 1.15); yMax = Math.max(yMax, e.h * 1.15); }
    if (e.type === 'trampolin') xMax = Math.max(xMax, e.at * 1.12);
    if (e.type === 'regenbogen') { xMax = Math.max(xMax, (e.cx + e.R) * 1.08); yMax = Math.max(yMax, e.R * 1.2); }
    if (e.type === 'ufo') { xMax = Math.max(xMax, e.dx * 1.1); yMax = Math.max(yMax, e.y * 1.3); }
    if (e.type === 'comet' && !e.got) { xMax = Math.max(xMax, e.x0 * 0.9); yMax = Math.max(yMax, e.y0 * 1.1); }
    }
    return fitScale(xMax, yMax);
  }
  function zoomLimits() { const a = autoScale(); return [0.6, Math.max(1, a / fitScale(J.P.goal * 1.1, J.P.goal * 0.3))]; }
  function setZoom(z) { const [lo, hi] = zoomLimits(); zoom = Math.max(lo, Math.min(hi, z)); }

  // Flugbahn-Vorschau ab der Mündung (ohne Wind), Länge = Anteil der Flugzeit
  function computePreview() {
    view.preview = [];
    if (phase === 'flight' || phase === 'land' || evOf('fog')) return;
    const st = J.stats(s), v0 = vel(s.power), a = rad(s.angle), m = R.muzzle(GUN(s.age), s.angle, VCUR(s.cur)), sc = view.scale;
    const x0 = m.x / sc, y0 = -m.y / sc, vx = v0 * Math.cos(a), vy = v0 * Math.sin(a);
    const T = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, y0))) / G, tEnd = T * (dev.fullPreview ? 1 : chal ? st.chalPreview : st.preview); // nur das Anfangsstück, in Challenges kürzer
    const nP = dev.fullPreview ? 40 : 18;
    for (let i = 1; i <= nP; i++) { const t = tEnd * i / nP, y = y0 + vy * t - G * t * t / 2; if (y < 0) break; view.preview.push([x0 + vx * t, y]); }
  }

  function reachNow() { const v = vel(s.power), a = rad(s.angle); return v * v * Math.sin(2 * a) / G; }

  function spawnStars() {
    view.stars = [];
    spawnBox();
    if (chal) return;
    const st = J.stats(s), lim = st.range * 1.05;
    const n = st.stars * (evOf('stars') ? 2 : 1);
    for (let i = 0; i < n; i++) {
      const x = lim * (0.2 + 0.75 * Math.random());
      view.stars.push({ x, y: st.range * (0.03 + 0.3 * Math.random()) * Math.min(1, x / (st.range * 0.5)), got: false });
    }
  }

  // ---------- Luftboxen (Runde 9, Nico): schweben am Fallschirm, treffen = Zufallsgegenstand ----------
  view.boxes = [];
  function spawnBox() {
    if (chal) { view.boxes = []; return; }
    view.boxes = view.boxes.filter(b => !b.got && --b.left > 0);
    if (view.boxes.length || s.shots < 2 || Math.random() > 0.22) return;
    const st = J.stats(s), lim = st.range, blk = J.nextBlocking(s), cap = blk ? blk.at * 0.95 : lim;
    const x = Math.min(cap, lim * (0.3 + 0.55 * Math.random())), y = lim * (0.07 + 0.2 * Math.random()) * Math.min(1, x / (lim * 0.5));
    view.boxes.push({ x, y, r: lim * 0.03, left: 6, ph: Math.random() * 6, got: false });
  }
  function boxReward(bx) {
    const [sx, sy] = toScreen(bx.x, bx.y), R0 = Math.random(); let txt;
    if (R0 < 0.35) { const g = Math.round(12 * J.shotGold(s, Math.max(shot.predD, 0.05))); shot.bonus += g; txt = '💰 ' + J.fmtNum(g) + ' Gold'; }
    else if (R0 < 0.6) { const l = J.AMMO.filter(a => a.price), a = l[Math.floor(Math.random() * l.length)]; s.ammo[a.id] = (s.ammo[a.id] || 0) + 3; txt = a.icon + ' 3× ' + a.name; renderAmmoBar(); }
    else if (R0 < 0.8) { const o = J.rollShrine(), d = J.SHRINE.find(x => x.k === o.k); s.shrines.push(o); txt = '⛩️ ' + d.name + ' (' + J.shrineText(o) + ')'; computePreview(); }
    else { const need = {}; J.upgList(s).forEach(u => { if (!u.bought && u.cost) for (const k in u.cost.mats) need[k] = Math.max(need[k] || 0, u.cost.mats[k]); });
      const ks = Object.keys(need); if (!ks.length) { const g = Math.round(12 * J.shotGold(s, Math.max(shot.predD, 0.05))); shot.bonus += g; txt = '💰 ' + J.fmtNum(g) + ' Gold'; }
      else { txt = ks.map(k => { const n = Math.max(1, Math.ceil(need[k] * 0.5)); s.mats[k] = (s.mats[k] || 0) + n; return '+' + J.fmtNum(n) + ' ' + J.MATS.find(m => m.id === k).name; }).join(', '); } }
    floatText(sx, sy - 24, '📦 ' + txt, '#ffe9a8', 16); burst(sx, sy, '#c98a3e', 16); burst(sx, sy, '#ffd23f', 14); sfx('perfect');
    toast('📦 Luftbox geknackt: <b>' + esc(txt) + '</b>');
  }

  // ---------- Ereignisse (halten mehrere Schüsse an) ----------
  const EVENTS = [
    { type: 'wind',        w: 3, good: null,  icon: '💨', name: 'Wind' },
    { type: 'storm',       w: 2, good: false, icon: '⛈️', name: 'Gewitter',     desc: 'Wolken bremsen die Kugel' },
    { type: 'rain',        w: 2, good: false, icon: '🌧️', name: 'Regen',        desc: 'Kugel wird langsamer' },
    { type: 'heavy',       w: 1, good: false, icon: '⬇️', name: 'Fallwind',     desc: 'Kugel sinkt schneller' },
    { type: 'fog',         w: 2, good: false, icon: '🌫️', name: 'Nebel',        desc: 'keine Flugbahn-Vorschau' },
    { type: 'bonusGround', w: 2, good: true,  icon: '💰', name: 'Schatzkiste',  desc: 'dort landen = Bonus-Gold' },
    { type: 'bonusAir',    w: 2, good: true,  icon: '🎈', name: 'Goldballon',   desc: 'treffen = Bonus-Gold' },
    { type: 'stars',       w: 2, good: true,  icon: '✨', name: 'Sternenregen', desc: 'doppelt so viele Sterne' },
    { type: 'mole',        w: 2, good: true,  icon: '🐾', name: 'Maulwurf',     desc: 'stößt gelandete Kugeln wieder hoch' },
    { type: 'plant',       w: 2, good: false, icon: '🌿', name: 'Schnapppflanze', desc: 'fängt tief fliegende Kugeln' },
    { type: 'bird',        w: 3, good: true,  icon: '🐦', name: 'Schubvogel',   desc: 'kreist am Himmel: treffen = Mega-Schub' },
    // Runde 6 (Nico: Ereignisse sollen sich deutlicher unterscheiden)
    { type: 'portal',      w: 2, good: true,  icon: '🌀', name: 'Zeitportal',   desc: 'hineinfliegen = Sprung nach vorn' },
    { type: 'tornado',     w: 2, good: null,  icon: '🌪️', name: 'Wirbelsturm',  desc: 'schleudert die Kugel steil nach oben' },
    { type: 'lowgrav',     w: 2, good: true,  icon: '🌙', name: 'Mondschwerkraft', desc: 'Kugel ist leichter und fliegt weiter' },
    { type: 'goldrush',    w: 2, good: true,  icon: '🪙', name: 'Goldrausch',   desc: 'doppeltes Gold für jeden Schuss' },
    { type: 'giant',       w: 2, good: true,  icon: '🪨', name: 'Riesenkugel',  desc: 'riesige Kugel: ×2,5 Schaden an Hindernissen' },
    { type: 'night',       w: 2, good: null,  icon: '🌑', name: 'Sternennacht', desc: 'stockdunkel, aber Sterne bringen ×3 Gold' },
    { type: 'comet',       w: 2, good: true,  icon: '☄️', name: 'Sternschnuppe', desc: 'zieht über den Himmel: treffen = viel Gold' },
    // Runde 7 (Nico): mehr Ereignisse
    { type: 'trampolin',   w: 2, good: true,  icon: '🤸', name: 'Trampolin',    desc: 'darauf landen = großer Sprung nach vorn' },
    { type: 'regenbogen',  w: 2, good: true,  icon: '🌈', name: 'Regenbogen',   desc: 'durch den Bogen fliegen = doppeltes Gold' },
    { type: 'ufo',         w: 2, good: true,  icon: '🛸', name: 'UFO',          desc: 'Traktorstrahl trägt die Kugel ein Stück mit' },
    // Runde 9 (Nico): Ereignisse, die deine Kugel verändern (die normale Kugel wird z. B. zur Hüpfkugel)
    { type: 'morph',       w: 5, good: true,  icon: '🔮', name: 'Kugelzauber',  desc: 'deine normale Kugel verwandelt sich' },
  ];
  const MORPHS = ['huepf', 'spreng', 'bohrer', 'gold', 'feder', 'blitz', 'rakete', 'magnet', 'klee'];
  let eventCool = 0;
  // Mehrere Ereignisse gleichzeitig (Nico): bis zu 2, nie zweimal dieselbe Art
  const EV_MAX = 2;
  const evOf = type => view.events.find(e => e.type === type);
  // Sternschnuppe zieht in Schleifen über den Himmel
  const cometPos = e => { const k = (view.time % e.per); return { x: e.x0 + e.vx * k, y: e.y0 + e.vy * k }; };
  function spawnEvent(force) {
    if (chal) return;
    let ev = EVENTS.find(e => e.type === force);
    if (ev) { view.events = view.events.filter(e => e.type !== ev.type); if (view.events.length >= EV_MAX) view.events.shift(); }
    if (!ev) {
      // ohne Ereignis 35 %, mit einem laufenden 20 % Chance auf ein zusätzliches
      if (dev.noEvents || chal || s.shots < 3 || eventCool > 0 || view.events.length >= EV_MAX || Math.random() > (view.events.length ? 0.2 : 0.35)) { eventCool = Math.max(0, eventCool - 1); return; }
      const luck = 1 + 0.5 * J.W(s, 'glueck'), wt = e => evOf(e.type) ? 0 : e.w * (e.good ? luck : 1); // Glückskind: gute Ereignisse häufiger
      const tot = EVENTS.reduce((a, e) => a + wt(e), 0);
      let r = Math.random() * tot; ev = null;
      for (const e of EVENTS) { if (!wt(e)) continue; r -= wt(e); if (r <= 0) { ev = e; break; } }
      if (!ev) return;
    }
    const st = J.stats(s), lim = st.range;
    const shots = 3 + Math.floor(Math.random() * 3);
    // Runde 9 (Nico): Boden-Ereignisse wie der Maulwurf liegen nah an deinem Rekord (etwas davor oder knapp dahinter),
    // aber nie hinter dem nächsten Sperr-Hindernis
    const nearRec = (lo, hi) => { const rec = s.runRec || 0, blk = J.nextBlocking(s), cap = Math.min(lim * 1.05, blk ? blk.at * 0.95 : lim * 1.05);
      if (rec < lim * 0.25) return lim * (lo + (hi - lo) * Math.random());
      return Math.max(lim * 0.2, Math.min(cap, rec * (0.84 + 0.22 * Math.random()))); };
    const e = { type: ev.type, icon: ev.icon, name: ev.name, desc: ev.desc, good: ev.good, left: shots, total: shots };
    if (ev.type === 'wind') {
      const k = (0.06 + Math.random() * 0.14) * (Math.random() < 0.5 ? -1 : 1);
      e.wind = k * G; e.good = k > 0; e.name = (k > 0 ? 'Rückenwind' : 'Gegenwind') + (Math.abs(k) > 0.14 ? ' (stark)' : '');
      e.desc = k > 0 ? 'Kugel fliegt weiter →' : 'Kugel wird abgebremst ←';
    } else if (ev.type === 'storm') {
      e.clouds = Array.from({ length: 1 + Math.floor(Math.random() * 2) }, () => { const x = lim * (0.3 + 0.5 * Math.random()); return { x, y: lim * (0.12 + 0.18 * Math.random()), r: lim * 0.07, hit: false }; });
    } else if (ev.type === 'bonusGround') {
      e.at = nearRec(0.35, 0.95); e.w = e.at * 0.035;
    } else if (ev.type === 'mole') {
      e.at = nearRec(0.4, 0.85); e.w = lim * 0.045; e.pop = 0;
    } else if (ev.type === 'plant') {
      e.at = nearRec(0.5, 0.88); e.h = lim * 0.07; e.r = lim * 0.035; e.snap = 0;
    } else if (ev.type === 'bonusAir') {
      e.x = lim * (0.3 + 0.6 * Math.random()); e.y = st.range * (0.06 + 0.22 * Math.random()); e.r = e.x * 0.035;
    } else if (ev.type === 'bird') { // Vogel als seltenes Ereignis (Nico): kreist schon vor dem Schuss sichtbar an fester Stelle
      e.cx = lim * (0.22 + 0.4 * Math.random()); e.cy = lim * (0.07 + 0.16 * Math.random()); e.rad = lim * 0.018;
      e.fly = { x: e.cx, y: e.cy, vx: 1, type: s.age, ph: Math.random() * 6, hit: false, big: true, hover: true };
    } else if (ev.type === 'portal') { // Ausgang nie hinter dem nächsten Sperr-Hindernis, damit man Hindernisse nicht überspringt
      const blk = J.nextBlocking(s), cap = blk ? blk.at * 0.92 : lim * 1.4;
      e.ax = Math.min(lim * (0.22 + 0.25 * Math.random()), cap * 0.5); e.ay = lim * (0.06 + 0.12 * Math.random()); e.r = lim * 0.035;
      e.bx = Math.max(e.ax + lim * 0.06, Math.min(e.ax + lim * 0.32, cap)); e.by = e.ay * 1.15;
    } else if (ev.type === 'tornado') {
      e.at = lim * (0.3 + 0.4 * Math.random()); e.w = lim * 0.035; e.h = lim * 0.38;
    } else if (ev.type === 'trampolin') {
      e.at = nearRec(0.35, 0.75); e.w = lim * 0.04; e.boing = 0;
    } else if (ev.type === 'regenbogen') {
      e.cx = lim * (0.3 + 0.35 * Math.random()); e.R = lim * (0.12 + 0.06 * Math.random()); e.band = e.R * 0.2;
    } else if (ev.type === 'ufo') { // Abwurfpunkt nie hinter dem nächsten Sperr-Hindernis
      const blk = J.nextBlocking(s), cap = blk ? blk.at * 0.92 : lim * 1.5;
      e.x = Math.min(lim * (0.25 + 0.3 * Math.random()), cap * 0.5); e.y = lim * (0.16 + 0.1 * Math.random()); e.w = lim * 0.035; e.curX = e.x;
      e.dx = Math.max(e.x + lim * 0.05, Math.min(e.x + lim * 0.35, cap));
    } else if (ev.type === 'morph') {
      const id = MORPHS[Math.floor(Math.random() * MORPHS.length)], a = J.AMMO.find(x => x.id === id);
      e.ammo = id; e.icon = a.icon; e.name = 'Kugelzauber: ' + a.name; e.desc = 'normale Kugel wird zur ' + a.name;
    } else if (ev.type === 'comet') {
      e.x0 = lim * 1.05; e.y0 = lim * 0.36; e.vx = -lim * 0.13; e.vy = -lim * 0.04; e.per = 6; e.r = lim * 0.03;
    }
    e.label = e.icon + ' ' + e.name;
    view.events.push(e); view.intro = { e, t: 0 };
  }
  // Nach jedem Schuss: Ereignis zählt herunter, eingesammelte Boni enden sofort
  function advanceEvent() {
    let ended = false;
    view.events = view.events.filter(e => {
      e.left--;
      if (e.left <= 0 || e.got) { ended = true; toast(e.icon + ' ' + e.name + ' ist vorbei'); return false; }
      if (e.clouds) e.clouds.forEach(cl => { cl.hit = false; });
      e.ate = 0; if (e.type === 'ufo') e.curX = e.x; return true;
    });
    if (ended) { eventCool = 1; return; }
    spawnEvent();
  }

  // ---------- Schuss-Bot (Runde 9): wartet je nach Stufe, lädt dann und löst im grünen Bereich aus ----------
  let gbotT = 0;
  const gbotActive = () => J.gbotLv(s) > 0 && s.gbot.on !== false && !chal && !$('#modal:not([hidden])');
  function gbotStep(dt) {
    view.gbot = J.gbotLv(s) > 0 && s.gbot.on !== false && !chal ? { lv: J.gbotLv(s), wait: J.gbotWait(s), t: gbotT, aim: phase === 'aim' && !!view.botAim } : null;
    if (!gbotActive()) { gbotT = 0; view.botAim = false; return; }
    if (phase === 'idle') { gbotT += dt; if (gbotT >= J.gbotWait(s)) { gbotT = 0; view.lastLand = null; view.trail = []; startAim(); view.botAim = true; } }
    else if (phase === 'aim' && view.botAim && view.bar && Math.abs(view.bar.pos - 0.5) * 2 < view.bar.zone * 0.85) { view.botAim = false; view.botPress = 1; release(); }
    else if (phase !== 'aim') gbotT = 0;
  }
  function updateBotBtn() {
    const b = $('#botBtn'), lv = J.gbotLv(s); b.hidden = !lv; if (!lv) return;
    const on = s.gbot.on !== false; b.classList.toggle('on', on); b.textContent = on ? '🤖 Bot an' : '🤖 aus';
    b.title = on ? 'Schuss-Bot schießt automatisch. Tippen zum Ausschalten.' : 'Schuss-Bot ist aus. Tippen zum Einschalten.';
  }
  $('#botBtn').addEventListener('click', () => { if (!s.gbot) return; s.gbot.on = s.gbot.on === false; gbotT = 0; view.botAim = false; sfx('click'); toast(s.gbot.on ? '🤖 Schuss-Bot schießt jetzt für dich' : '🤖 Schuss-Bot pausiert: du schießt selbst'); updateBotBtn(); save(); });
  const fmtSec = x => (x < 10 ? String(Math.round(x * 10) / 10).replace('.', ',') : Math.round(x)) + ' s';

  // ---------- Kauf-Animationen (Runde 9): Sternchen um die gekaufte Karte, Effekt an der Kanone ----------
  function sparkleAt(r, n, glyphs) {
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('span'); el.className = 'spark'; el.textContent = glyphs[i % glyphs.length];
      const an = i / n * Math.PI * 2 + Math.random() * 0.4, rx = r.width / 2 + 14 + Math.random() * 18, ry = r.height / 2 + 12 + Math.random() * 14;
      el.style.left = cx + 'px'; el.style.top = cy + 'px'; el.style.setProperty('--dx', Math.cos(an) * rx + 'px'); el.style.setProperty('--dy', Math.sin(an) * ry + 'px');
      el.style.animationDelay = (i % 4) * 0.05 + 's'; el.style.fontSize = (12 + Math.random() * 10) + 'px';
      document.body.appendChild(el); setTimeout(() => el.remove(), 1300);
    }
  }
  function flyIcon(from, html, to) {
    const el = document.createElement('span'); el.className = 'flyicon'; el.innerHTML = html;
    el.style.left = (from.left + from.width / 2) + 'px'; el.style.top = (from.top + from.height / 2) + 'px'; document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = `translate(${to.x - from.left - from.width / 2}px, ${to.y - from.top - from.height / 2}px) scale(0.6)`; el.style.opacity = '0.2'; }));
    setTimeout(() => el.remove(), 750);
  }
  function buyFx(bt, kind, a) {
    const card = bt.closest('.card') || bt, r = card.getBoundingClientRect();
    if (r.width) sparkleAt(r, kind === 'ammo' ? 10 : 16, kind === 'ammo' ? ['✦', '✧', '•'] : ['★', '✦', '✧', '★']);
    const cv = $('#stage').getBoundingClientRect(), vis = onCanvas() && cv.width > 0;
    if (kind === 'ammo') { view.ammoFx = { t: 0, id: a.id }; if (vis && r.width) { const br = bt.getBoundingClientRect(); flyIcon(br, a.icon, { x: cv.left + view.x0, y: cv.top + view.groundY - 40 }); } }
    else view.upFx = { t: 0 };
  }

  // Zündung (Runde 9, Nico: viel detaillierter): Mündungsfeuer, Rauchwolken, Funken bzw. Splitter/Plasma je Kanone, Staub am Boden
  function fireFx(m, a) {
    const g = GUN(s.age), mx = view.x0 + m.x, my = view.groundY + m.y, dx = Math.cos(a), dy = -Math.sin(a), P = view.parts, R0 = Math.random;
    const powder = [5, 6, 7, 11].includes(g), plasma = g === 8, rocket = g === 12, mech = !powder && !plasma && !rocket;
    view.muzzleFx = { t: 0, x: mx, y: my, a, kind: powder ? 'powder' : plasma ? 'plasma' : rocket ? 'rocket' : 'mech' };
    const smoke = powder ? 'rgba(225,222,215,0.62)' : rocket ? 'rgba(235,235,235,0.6)' : plasma ? 'rgba(150,235,255,0.35)' : 'rgba(200,180,150,0.4)';
    const nSm = powder || rocket ? 12 : 5;
    for (let k = 0; k < nSm; k++) { const sp = 30 + R0() * 110, sx = dx * sp + (R0() - 0.5) * 50, sy = dy * sp + (R0() - 0.5) * 40 - 10; P.push({ x: mx + dx * 6, y: my + dy * 6, vx: sx, vy: sy, r: 4 + R0() * 7, life: 0.9 + R0() * 0.8, col: smoke, dust: true }); }
    if (rocket) for (let k = 0; k < 10; k++) P.push({ x: view.x0 - 6, y: view.groundY - 30, vx: -dx * (60 + R0() * 120) + (R0() - 0.5) * 40, vy: -dy * (60 + R0() * 80) - 20 * R0(), r: 6 + R0() * 8, life: 1 + R0() * 0.6, col: 'rgba(235,235,235,0.55)', dust: true });
    const nSp = powder ? 16 : plasma ? 18 : rocket ? 12 : 8;
    for (let k = 0; k < nSp; k++) { const an = a + (R0() - 0.5) * 0.9, sp = 160 + R0() * 220; P.push({ x: mx, y: my, vx: Math.cos(an) * sp, vy: -Math.sin(an) * sp, r: mech ? 1.6 + R0() * 1.4 : 1.2 + R0() * 1.2, life: 0.3 + R0() * 0.35, col: plasma ? (k % 2 ? '#4be3ff' : '#ff7ad9') : mech ? (k % 2 ? '#8a6a3a' : '#c9a46a') : (k % 3 ? '#ffb347' : '#fff3b0'), spark: !mech }); }
    for (let k = 0; k < 7; k++) { const sd = k % 2 ? 1 : -1; P.push({ x: view.x0 + sd * (8 + R0() * 14), y: view.groundY - 2, vx: sd * (40 + R0() * 70), vy: -10 - R0() * 30, r: 3 + R0() * 4, life: 0.7 + R0() * 0.4, col: 'rgba(160,140,110,0.45)', dust: true }); }
    view.shake = Math.max(view.shake, powder || rocket ? 0.14 : 0.06);
  }

  // ---------- Schuss-Ablauf ----------
  function onFire() {
    if (phase === 'idle') { view.lastLand = null; view.trail = []; sfx('click'); startAim(); }
    else if (phase === 'aim') release();
  }

  function startAim() {
    phase = 'aim'; phaseT = 0; view.pose = 'aim';
    // Startpunkt und Richtung zufällig, aber nie direkt im grünen Bereich
    const zone = J.stats(s).zone; let t0, p0;
    do { t0 = Math.random() * 2; p0 = t0 < 1 ? t0 : 2 - t0; } while (Math.abs(p0 - 0.5) * 2 < zone + 0.15);
    view.bar = { pos: p0, zone, t: t0 };
    updateFire();
  }

  function release() {
    const st = J.stats(s), qq = J.quality(dev.autoPerfect ? 0.5 : view.bar.pos, st.zone);
    view.bar = null;
    sfx(qq.crit ? 'perfect' : 'fire');
    if (qq.crit) s.st.perfect++;
    let ammo = J.takeAmmo(s);
    const mo = !chal && ammo === 'kugel' && evOf('morph');
    if (mo) { ammo = mo.ammo; const ma = J.AMMO.find(x => x.id === ammo); floatText(view.x0 + 70, view.groundY - 60, '🔮 ' + ma.icon + ' ' + ma.name + '!', '#d9a8ff', 16); }
    if (ammo === 'klee' && !qq.crit) { qq.crit = true; qq.grade = '🍀 Glückstreffer! Kritisch'; }
    const a = rad(s.angle), v0 = vel(s.power, qq.q) * (ammo === 'pfeil' || ammo === 'riesen' ? Math.sqrt(0.85) : ammo === 'feder' ? Math.sqrt(1.4) : 1);
    const Rq = v0 * v0 / G;
    const tRef = 2 * v0 * Math.SQRT1_2 / G, tTarget = 1.7 + 0.45 * Math.log10(1 + Rq * 10);
    const m = R.muzzle(GUN(s.age), s.angle, VCUR(s.cur)), sc = view.scale, wnd = evOf('wind');
    shot = { inChal: !!chal, ammo, pierced: [], bounces: 0, q: qq.q, crit: qq.crit, v0, ts: tRef / tTarget, starGold: 0, birdGold: 0, bonus: 0, blocked: null,
      predD: Rq * Math.sin(2 * a), predApex: Rq * Math.sin(a) ** 2 / 2,
      g: G * (evOf('heavy') ? 1.3 : 1) * (evOf('lowgrav') ? 0.72 : 1), wind: wnd ? wnd.wind : 0, drag: evOf('rain') ? 0.5 / tRef : 0 };
    view.ball = { x: m.x / sc, y: -m.y / sc, vx: v0 * Math.cos(a), vy: v0 * Math.sin(a), ammo };
    if (ammo !== 'kugel') renderAmmoBar();
    view.trail = [[view.ball.x, view.ball.y]]; view.trailA = 1; view.preview = [];
    view.recoil = 1; view.flash = 1; view.pose = 'fire'; view.act = 1;
    fireFx(m, a);
    if (qq.q >= 1) { // Treffer im grünen Bereich: kurzer Effekt an der Mündung
      const mx = view.x0 + m.x, my = view.groundY + m.y;
      view.goodFx = { t: 0, crit: qq.crit, x: mx, y: my };
      for (let k = 0; k < (qq.crit ? 26 : 16); k++) { const an = Math.random() * Math.PI * 2, sp = 120 + Math.random() * 160; view.parts.push({ x: mx, y: my, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, r: 1.6 + Math.random() * 1.8, life: 0.5 + Math.random() * 0.3, col: qq.crit ? (k % 3 ? '#ffd23f' : '#fff') : (k % 3 ? '#5ee07a' : '#eaffd0'), spark: true }); }
      view.shake = Math.max(view.shake, qq.crit ? 0.25 : 0.12);
    }
    floatText(view.x0 + 10, view.groundY - 90, qq.grade, qq.crit ? '#ffd23f' : qq.q >= 1 ? '#5ee07a' : qq.q > 0.9 ? '#ffd23f' : '#ff8a7a', 18);
    view.flyers = birdFlyers(); // Vogel nur noch als Ereignis „Schubvogel“
    phase = 'flight'; phaseT = 0; updateFire();
  }

  const toScreen = (x, y) => [view.x0 + x * view.scale, view.groundY - y * view.scale];
  const dist2px = (ax, ay, bx, by) => { const [x1, y1] = toScreen(ax, ay), [x2, y2] = toScreen(bx, by); return Math.hypot(x1 - x2, y1 - y2); };

  function block(b, at, msg) {
    shot.blocked = at; b.x = at - 1e-6; b.vx = -Math.abs(b.vx) * 0.06; b.vy = Math.min(b.vy, 0) * 0.3;
    if (msg) floatText(Math.min(view.W - 80, toScreen(at, 0)[0]), view.groundY - 120, msg, '#ffb3aa', 14);
    sfx('bad');
  }

  // Schaden des aktuellen Schusses (Kritisch, Pfeil ×3)
  const sprengSplash = () => J.P.sprengSplash + 0.15 * J.W(s, 'zuender'), sprengRad = () => 3.5 * (1 + 0.15 * J.W(s, 'zuender'));
  function shotDmg() { const st = J.stats(s); return st.dmg * (shot.crit ? st.crit : 1) * (shot.ammo === 'pfeil' ? 3 + 0.5 * J.W(s, 'spitze') : shot.ammo === 'riesen' ? 2 : shot.ammo === 'feder' ? 0.5 : 1) * (evOf('giant') ? 2.5 : 1); }
  // Bohrkugel: durchschlägt bis zu 3 Teile, ohne abzuprallen
  function pierce(key) { if (shot.ammo !== 'bohrer' || shot.pierced.length >= 3 + J.W(s, 'bohrkopf')) return false; shot.pierced.push(key); return true; }
  // Die Kugel fliegt frei über Hindernisse – nur wer ein Teil trifft, macht Schaden
  function checkObstacles(b) {
    const br = 5 / view.scale;
    for (const ob of view.obstacles) {
      const o = ob.o;
      if (ob.state === 'done' || ob.state === 'outline') continue;
      if (b.x < o.at - o.u * 1.5 || b.x > o.end + o.u) continue;
      const hp = s.oh[o.id];
      for (let i = 0; i < o.parts.length; i++) {
        if (hp[i] <= 0 || shot.pierced.includes(o.id + ':' + i)) continue;
        const p = o.parts[i], q = J.partPos(o, i, view.time, ob.ys);
        if (b.x + br < q.x || b.x - br > q.x + p.w || b.y + br < q.y || b.y - br > q.y + p.h) continue;
        if (ob.state === 'locked') { block(b, q.x, '🔒 Erst ab ' + J.AGES[o.age].name); return; }
        const dmg = shotDmg();
        const [sx, sy] = toScreen(b.x, b.y);
        if (shot.ammo === 'spreng') { // Sprengkugel (Nico): Aufprall macht Schaden, dann sekundäre Explosion mit Flächenschaden am Hindernis
          damagePart(ob, i, q, dmg, sx, sy);
          blast(b.x, b.y, sx, sy);
          o.parts.forEach((pp, j) => {
            if (j === i || hp[j] <= 0) return;
            const qj = J.partPos(o, j, view.time, ob.ys), cx = qj.x + pp.w / 2, cy = qj.y + pp.h / 2;
            if (Math.hypot(cx - b.x, cy - b.y) > o.u * sprengRad()) return;
            const [jx, jy] = toScreen(cx, cy); damagePart(ob, j, qj, dmg * sprengSplash(), jx, jy);
          });
          shot.boomed = true; syncObstacles();
          if (hp[i] > 0) block(b, q.x, null); else { b.vx *= 0.5; b.vy *= 0.5; }
          return;
        }
        damagePart(ob, i, q, dmg, sx, sy);
        if (shot.ammo === 'blitz' && !shot.zapped) { // Kettenblitz auf bis zu 3 weitere Teile
          shot.zapped = true; let px = q.x + p.w / 2, py = q.y + p.h / 2, n = 0;
          const cand = o.parts.map((pp, j) => { const qj = J.partPos(o, j, view.time, ob.ys); return { j, pp, qj, d: Math.hypot(qj.x + pp.w / 2 - px, qj.y + pp.h / 2 - py) }; }).filter(x => x.j !== i && hp[x.j] > 0).sort((a2, b2) => a2.d - b2.d).slice(0, 3);
          cand.forEach(x => { const cx = x.qj.x + x.pp.w / 2, cy = x.qj.y + x.pp.h / 2, [ax, ay] = toScreen(px, py), [bx2, by2] = toScreen(cx, cy); zap(ax, ay, bx2, by2); damagePart(ob, x.j, x.qj, dmg * 0.6, bx2, by2); px = cx; py = cy; n++; });
          if (n) { floatText(sx, sy - 50, '⚡ Kettenblitz ×' + n, '#d9c8ff', 15); view.shake = Math.max(view.shake, 0.2); }
          syncObstacles();
        }
        if (hp[i] <= 0) {
          if (!pierce(o.id + ':' + i)) { b.vx *= 0.7; b.vy *= 0.7; }
          syncObstacles();
        } else if (pierce(o.id + ':' + i)) { b.vx *= 0.9; floatText(sx, sy - 44, 'Durchbohrt!', '#c9d4ff', 14); }
        else block(b, q.x, null);
        return;
      }
    }
  }

  // Schaden an einem Hindernis-Teil inkl. Zerstörung und Gold
  function damagePart(ob, i, q, dmg, sx, sy) {
    const o = ob.o, hp = s.oh[o.id]; if (hp[i] <= 0) return;
    hp[i] = Math.max(0, hp[i] - dmg); ob.hit[i] = 1;
    burst(sx, sy, '#ffb347', 12); sfx('hit');
    floatText(sx, sy - 24, (shot.crit ? 'Kritisch −' : '−') + J.fmtNum(Math.ceil(dmg)), '#ff8a7a', 15);
    if (hp[i] > 0) return;
    destroyFx(o, i, q);
    const g = J.P.partGold * J.shotGold(s, o.at); shot.bonus += g; s.st.parts++;
    floatText(sx, sy - 44, 'Teil zerstört! +' + J.fmtNum(g) + ' Gold', '#ffd23f', 15);
    if (J.obsDone(s, o.id)) {
      const g2 = J.P.obsGold * J.shotGold(s, o.at); shot.bonus += g2;
      floatText(sx, sy - 66, o.name + ' zerstört! +' + J.fmtNum(g2) + ' Gold', '#ffd23f', 17);
      burst(sx, view.groundY - 10, '#8a7a6a', 24); view.shake = 0.5; sfx('up');
    }
  }
  // Explosion der Sprengkugel (Funken, Rauch, Ring)
  function blast(wx, wy, sx, sy) {
    for (let k = 0; k < 40; k++) { const an = Math.random() * Math.PI * 2, sp = 140 + Math.random() * 280; view.parts.push({ x: sx, y: sy, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, r: 2 + Math.random() * 3, life: 0.6 + Math.random() * 0.5, col: k % 3 ? '#ffb347' : '#fff3b0', spark: true }); }
    for (let k = 0; k < 12; k++) view.parts.push({ x: sx + (Math.random() - 0.5) * 34, y: sy + (Math.random() - 0.5) * 34, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 50, r: 9 + Math.random() * 10, life: 1.3, col: 'rgba(70,60,55,0.55)', dust: true });
    view.rings = view.rings || []; view.rings.push({ x: sx, y: sy, t: 0, col: '255,180,80' });
    floatText(sx, sy - 70, 'BUMM! Explosion!', '#ffb347', 19); view.shake = Math.max(view.shake, 0.6); setTimeout(() => sfx('hit'), 90);
  }
  // Zerstör-Animation: Teil sackt ein, Trümmer fliegen und bleiben ~10 s auf der Bahn liegen; Ballons platzen
  // Trümmer leben in Weltkoordinaten (km), damit sie beim Zoomen an ihrer Stelle bleiben.
  function destroyFx(o, i, q) {
    const p = o.parts[i], sc = view.scale, [x, y] = toScreen(q.x, q.y + p.h), w = Math.max(3, p.w * sc), h = Math.max(3, p.h * sc);
    const col = R.partColor(o.vis, p.kind), G0 = 700 / sc;
    const piece = (px, py, vx, vy, pw, ph, c2, extra) => view.debris.push(Object.assign({ x: q.x + px / sc, y: q.y + p.h - py / sc, vx: vx / sc, vy: -vy / sc, g: G0, w: pw, h: ph, sc0: sc, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, col: c2, life: 9 + Math.random() * 2, ph: Math.random() * 6 }, extra || {}));
    if (p.kind === 'balloon') { // Peng! Hülle zerreißt in Fetzen, die langsam herabflattern; der Korb fällt
      const cx = w / 2, cy = h * 0.42;
      for (let k = 0; k < 20; k++) { const an = k / 20 * Math.PI * 2; view.parts.push({ x: x + cx, y: y + cy, vx: Math.cos(an) * 260, vy: Math.sin(an) * 260, r: 2, life: 0.35, col: '#fff', spark: true }); }
      view.rings = view.rings || []; view.rings.push({ x: x + cx, y: y + cy, t: 0, col: '255,255,255' });
      floatText(x + cx, y - 10, 'PENG!', '#ffffff', 20);
      for (let k = 0; k < 9; k++) { const an = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 120; piece(cx + Math.cos(an) * w * 0.3, cy + Math.sin(an) * h * 0.3, Math.cos(an) * sp, Math.sin(an) * sp - 60, Math.max(3, w * (0.18 + Math.random() * 0.15)), Math.max(2, h * 0.12), col, { g: G0 * 0.12, flutter: true, shred: true }); }
      piece(w * 0.5, h * 0.9, 0, 0, Math.max(3, w * 0.26), Math.max(2.5, h * 0.15), '#5a3d1f', { vr: 0, rot: 0 });
      return;
    }
    view.ghosts.push({ x, y, w, h, col, kind: p.kind, t: 0 });
    const flag = p.kind === 'flag' || p.kind === 'banner';
    if (flag) { piece(w / 2, h / 2, 40, 120, Math.max(4, w * 0.8), Math.max(3, h * 0.6), col, { g: G0 * 0.3, flutter: true }); piece(0, h, -20, 60, 2, Math.max(6, h * 1.2), '#3b2b1a'); }
    else { // große Brocken + kleine Steinchen
      const nb = Math.min(8, 3 + Math.round(w * h / 400));
      for (let k = 0; k < nb; k++) { const bw = Math.max(3, w * (0.22 + Math.random() * 0.18)), bh = Math.max(3, h * (0.12 + Math.random() * 0.12)); piece(Math.random() * w, Math.random() * h, (Math.random() - 0.35) * 200, 60 + Math.random() * 200, bw, bh, col, { big: true }); }
      for (let k = 0; k < 10; k++) { const sz = 1.5 + Math.random() * 3; piece(Math.random() * w, Math.random() * h, (Math.random() - 0.3) * 300, 80 + Math.random() * 280, sz, sz * 0.8, k % 3 ? col : '#8a7a6a'); }
    }
    for (let k = 0; k < 8; k++) view.parts.push({ x: x + Math.random() * w, y: y + h, vx: (Math.random() - 0.5) * 60, vy: -20 - Math.random() * 40, r: 6 + Math.random() * 8, life: 1.1, col: 'rgba(200,190,170,0.5)', dust: true });
    if (view.debris.length > 320) view.debris.splice(0, view.debris.length - 320);
  }

  // Blitz-Zickzack aus Funken
  function zap(ax, ay, bx, by) {
    sfx('hit'); let x = ax, y = ay; const n = 10;
    for (let k = 1; k <= n; k++) { const tx = ax + (bx - ax) * k / n + (k < n ? (Math.random() - 0.5) * 14 : 0), ty = ay + (by - ay) * k / n + (k < n ? (Math.random() - 0.5) * 14 : 0);
      for (let q = 0; q < 4; q++) view.parts.push({ x: x + (tx - x) * q / 4, y: y + (ty - y) * q / 4, vx: 0, vy: 0, r: 2.2, life: 0.35, col: q % 2 ? '#ffffff' : '#b58cff', spark: true }); x = tx; y = ty; }
    burst(bx, by, '#d9c8ff', 10);
  }
  function flightStep(dt) {
    const b = view.ball;
    const steps = 12, h = dt * shot.ts / steps;
    const carry = shot.ufo && !shot.ufo.done && evOf('ufo');
    if (carry) { // UFO trägt die Kugel: hochziehen, mitfliegen, abwerfen
      const u = shot.ufo, e = carry; u.t += dt;
      if (u.t < 0.5) { const k = u.t / 0.5; b.x = u.sx + (e.x - u.sx) * k; b.y = u.sy + (e.y * 0.9 - u.sy) * k; b.vx = 0; b.vy = 0; }
      else { const k = Math.min(1, (u.t - 0.5) / 0.9), sm = k * k * (3 - 2 * k); e.curX = e.x + (e.dx - e.x) * sm; b.x = e.curX; b.y = e.y * 0.9;
        if (k >= 1) { u.done = true; b.vx = shot.v0 * 0.35; b.vy = 0; const [sx, sy] = toScreen(b.x, b.y); floatText(sx, sy - 24, 'Abgeworfen!', '#b6ff9a', 15); } }
    }
    for (let k = 0; k < (carry ? 0 : steps) && phase === 'flight'; k++) {
      const vy0 = b.vy;
      b.vy -= shot.g * h; b.vx += shot.wind * h;
      if (shot.ammo === 'rakete' && !shot.boosted && vy0 > 0 && b.vy <= 0) { shot.boosted = b.boosted = true; b.vx *= 1.6; b.vy = shot.v0 * 0.14; const [rx, ry] = toScreen(b.x, b.y); burst(rx, ry, '#ff8a3d', 24); floatText(rx, ry - 26, '🚀 Raketenschub!', '#ffb347', 16); sfx('boost'); view.shake = Math.max(view.shake, 0.15); }
      if (shot.drag) { const f = Math.exp(-shot.drag * h); b.vx *= f; b.vy *= f; }
      b.x += b.vx * h; b.y += b.vy * h;
      if (!chal && shot.blocked == null) checkObstacles(b);
      if (chal && chal.tower && shot.blocked == null) checkChalTower(b);
      // Sterne (Magnetkugel zieht sie an)
      if (shot.ammo === 'magnet') { const R = 130 * (1 + 0.3 * J.W(s, 'magnetfeld')); view.stars.forEach(t => { if (t.got) return; const d = dist2px(t.x, t.y, b.x, b.y); if (d < R) { const k = Math.min(1, 0.05 + 0.25 * (1 - d / R)); t.x += (b.x - t.x) * k; t.y += (b.y - t.y) * k; t.pull = 1; } }); }
      view.boxes.forEach(bx => { if (bx.got || dist2px(bx.x, bx.y, b.x, b.y) > Math.max(16, bx.r * view.scale)) return; bx.got = true; view.boxFx = { x: bx.x, y: bx.y, t: 0 }; boxReward(bx); });
      view.stars.forEach(t => {
        if (t.got || dist2px(t.x, t.y, b.x, b.y) > 20) return;
        t.got = true; const g = Math.max(1, Math.round(J.shotGold(s, Math.max(shot.predD, 0.05)) * 0.25 * (evOf('night') ? 3 : 1) * (1 + J.shrineSum(s).star)));
        shot.starGold += g; const [sx, sy] = toScreen(t.x, t.y); floatText(sx, sy - 14, '+' + J.fmtNum(g) + ' ⭐', '#ffd23f'); burst(sx, sy, '#ffe680', 10); sfx('star');
      });
      // Flieger: Schub + etwas Gold
      view.flyers.forEach(f => {
        if (f.hit || dist2px(f.x, f.y, b.x, b.y) > 32) return;
        // Kräftiger Schub: die Kugel wird nach vorn und oben geschleudert
        const bk = J.stats(s).bird;
        f.hit = true; f.boost = 1; const be = evOf('bird'); if (be && be.fly === f) be.got = true; b.vx = Math.max(b.vx, 0) * (1 + 0.25 * bk) + shot.v0 * 0.08 * bk; b.vy = Math.max(0, b.vy) * 0.5 + shot.v0 * 0.42 * bk;
        const g = Math.max(1, Math.round(J.shotGold(s, Math.max(shot.predD, 0.05)) * 0.3));
        shot.birdGold += g; shot.birdHit = true; const [fx, fy] = toScreen(f.x, f.y); floatText(fx, fy - 20, 'MEGA-SCHUB! +' + J.fmtNum(g), '#7ff6ff', 19); burst(fx, fy, '#ffffff', 22); burst(fx, fy, '#7ff6ff', 16);
        view.rings = view.rings || []; view.rings.push({ x: fx, y: fy, t: 0, col: '127,246,255' }); view.shake = Math.max(view.shake, 0.3); sfx('boost'); setTimeout(() => sfx('perfect'), 90);
      });
      // Ereignisse
      for (const e of view.events) {
      if (e && e.type === 'storm') e.clouds.forEach(cl => {
        if (cl.hit || Math.hypot(b.x - cl.x, b.y - cl.y) > Math.max(cl.r, 18 / view.scale)) return;
        cl.hit = true; b.vx *= 0.55; b.vy = Math.min(b.vy, 0) * 0.5 - shot.v0 * 0.05;
        const [sx, sy] = toScreen(cl.x, cl.y); floatText(sx, sy - 20, 'Gewitter! Kugel gebremst', '#ffb3aa', 14); sfx('bad');
      });
      if (e && e.type === 'bonusAir' && !e.got && Math.hypot(b.x - e.x, b.y - e.y) < Math.max(e.r, 10 / view.scale)) {
        e.got = true; const g = 8 * J.shotGold(s, Math.max(shot.predD, 0.05)); shot.bonus += g;
        const [sx, sy] = toScreen(e.x, e.y); floatText(sx, sy - 20, 'Goldballon! +' + J.fmtNum(g) + ' Gold', '#ffd23f', 16); burst(sx, sy, '#ffd23f', 18); sfx('perfect');
      }
      if (e && e.type === 'plant' && !shot.caught && b.vy < 0 && Math.abs(b.x - e.at) < Math.max(e.r, 14 / view.scale) && b.y < e.h + Math.max(e.r, 10 / view.scale)) {
        shot.caught = true; e.snap = 1; e.ate = 1;
        const [sx, sy] = toScreen(e.at, e.h); floatText(sx, sy - 30, 'Schnapp! Gefressen', '#ff8a7a', 16); burst(sx, sy, '#5ea83a', 14); sfx('bad');
        b.x = e.at; b.y = 0; b.vx = 0; b.vy = -1e-6; land(); return;
      }
      if (e.type === 'portal' && !shot.ported && Math.hypot(b.x - e.ax, b.y - e.ay) < Math.max(e.r, 14 / view.scale)) {
        shot.ported = true; e.flash = 1; const [sx, sy] = toScreen(e.ax, e.ay); burst(sx, sy, '#b58cff', 16);
        b.x = e.bx; b.y = e.by; b.vx = Math.max(b.vx, shot.v0 * 0.45); view.trail.push([b.x, b.y]);
        const [tx, ty] = toScreen(e.bx, e.by); burst(tx, ty, '#7ff6ff', 18); floatText(tx, ty - 26, 'Zeitsprung! Weiter vorn', '#d6b8ff', 16); sfx('boost');
      }
      if (e.type === 'tornado' && !shot.twisted && Math.abs(b.x - e.at) < Math.max(e.w, 12 / view.scale) && b.y < e.h) {
        shot.twisted = true; e.spin = 1; b.vy = Math.max(b.vy, 0) + shot.v0 * 0.5; b.vx *= 0.72;
        const [sx, sy] = toScreen(b.x, b.y); floatText(sx, sy - 26, 'Wirbelsturm! Hoch hinaus', '#c8e6ff', 16); sfx('boost');
      }
      if (e.type === 'trampolin' && !shot.tramp && b.y <= 0 && b.vy < 0 && Math.abs(b.x - e.at) <= Math.max(e.w, 10 / view.scale)) {
        shot.tramp = true; e.boing = 1; b.y = 1e-6; b.vy = Math.abs(b.vy) * 0.9 + shot.v0 * 0.12; b.vx = Math.max(b.vx * 1.15, shot.v0 * 0.35);
        const [sx, sy] = toScreen(e.at, 0); floatText(sx, sy - 40, 'Trampolin! Boing!', '#7ff6ff', 16); burst(sx, sy - 6, '#4bb8ff', 14); sfx('boost');
      }
      if (e.type === 'regenbogen' && !shot.rainbow && b.y > 0 && Math.abs(Math.hypot(b.x - e.cx, b.y) - e.R) < Math.max(e.band * 0.5, 8 / view.scale)) {
        shot.rainbow = true; const [sx, sy] = toScreen(b.x, b.y); floatText(sx, sy - 24, '🌈 Regenbogen! Gold ×2', '#fff3a0', 16); ['#ff5a5a', '#ffd23f', '#5ee07a', '#4bb8ff', '#b58cff'].forEach(cl => burst(sx, sy, cl, 5)); sfx('perfect');
      }
      if (e.type === 'ufo' && !shot.ufo && b.y > 0 && b.y < e.y && Math.abs(b.x - e.x) < Math.max(e.w, 12 / view.scale)) {
        shot.ufo = { t: 0, sx: b.x, sy: b.y }; const [sx, sy] = toScreen(b.x, b.y); floatText(sx, sy - 24, '🛸 Vom UFO geschnappt!', '#b6ff9a', 16); sfx('boost');
      }
      if (e.type === 'comet' && !e.got) { const p = cometPos(e); if (Math.hypot(b.x - p.x, b.y - p.y) < Math.max(e.r, 14 / view.scale)) {
        e.got = true; const g = 6 * J.shotGold(s, Math.max(shot.predD, 0.05)); shot.bonus += g; const [sx, sy] = toScreen(p.x, p.y);
        floatText(sx, sy - 22, 'Sternschnuppe! +' + J.fmtNum(g) + ' Gold', '#fff3a0', 17); burst(sx, sy, '#fff3a0', 22); burst(sx, sy, '#7ff6ff', 12); sfx('perfect'); } }
      if (e && e.type === 'mole' && !shot.moled && b.y <= 0 && b.vy < 0 && Math.abs(b.x - e.at) <= Math.max(e.w, 10 / view.scale)) {
        shot.moled = true; e.pop = 1; b.y = 1e-6; b.vy = shot.v0 * 0.38; b.vx = Math.max(b.vx * 0.8, shot.v0 * 0.3);
        const [sx, sy] = toScreen(e.at, 0); floatText(sx, sy - 40, 'Maulwurf! Hoch damit!', '#7ff6ff', 16); burst(sx, sy - 4, '#8a5a2b', 16); sfx('boost');
      }
      }
      if (chal && chal.pad) { // Sprungbrett und Decke
        const g = chal.pad, c2 = chal.c;
        const top = 22 / view.scale;
        if (!shot.padUsed && b.y <= top && b.vy < 0 && Math.abs(b.x - g.x) <= Math.max(g.w, 14 / view.scale)) {
          shot.padUsed = true; g.boing = 1; b.y = top; b.vy = Math.sqrt(2 * shot.g * c2.ceil * 1.25); b.vx *= 0.08;
          const [sx, sy] = toScreen(b.x, 0); floatText(sx, sy - 40, 'Katapult! Nach oben!', '#7ff6ff', 16); burst(sx, sy - 6, '#ffd23f', 16); sfx('boost'); view.shake = Math.max(view.shake, 0.2);
        }
        if (b.y >= c2.ceil - 4 / view.scale && b.vy > 0) { b.y = c2.ceil - 4 / view.scale; b.vy = -Math.abs(b.vy) * 0.35; const [sx, sy] = toScreen(b.x, b.y); burst(sx, sy, '#c9b8a0', 10); sfx('hit'); }
      }
      if (chal && chal.targets) chal.targets.forEach(t => {
        if (chal.pad && !shot.padUsed) return; // Deckenziele zählen nur nach dem Katapult
        if (t.hit || Math.hypot(b.x - t.x, b.y - t.y) > Math.max(t.r, 8 / view.scale) + 5 / view.scale) return;
        t.hit = true; const [sx, sy] = toScreen(t.x, t.y); burst(sx, sy, '#ffffff', 14); floatText(sx, sy - 18, 'Treffer!', '#5ee07a', 16); sfx('star');
      });
      if (!s.won && b.x >= J.P.goal) shot.reachedGoal = true;
      if (b.y <= 0 && b.vy < 0 && !shot.caught) groundAmmo(b);
      if (b.y <= 0 && b.vy < 0) { b.y = 0; land(); }
    }
    // Abgas/Rauch/Funken je Zeitalter
    const [bx, by] = toScreen(b.x, b.y), A = s.age;
    if (shot && shot.ammo === 'rakete' && shot.boosted && by < view.groundY - 4) for (let k = 0; k < 3; k++) view.parts.push({ x: bx - 8 + (Math.random() - 0.5) * 3, y: by + (Math.random() - 0.5) * 3, vx: -60 - Math.random() * 60, vy: (Math.random() - 0.5) * 40, r: k ? 2.4 : 4, life: k ? 0.35 : 0.8, col: k ? (k === 1 ? '#ffd23f' : '#ff6a2a') : 'rgba(200,200,200,0.5)', dust: !k, spark: !!k });
    if (shot && shot.ammo === 'blitz' && Math.random() < 0.5) view.parts.push({ x: bx + (Math.random() - 0.5) * 16, y: by + (Math.random() - 0.5) * 16, vx: 0, vy: 0, r: 1.6, life: 0.2, col: '#e8dcff', spark: true });
    if (A >= 4 && by < view.groundY - 4 && Math.random() < 0.9) {
      const sp = A === 4 ? ['#ff8a3d', 0, 0.35, 2.2, false] : A === 5 ? ['rgba(90,90,90,0.5)', 0, 0.7, 4, true] : A === 6 ? ['rgba(235,235,235,0.6)', 0, 0.7, 4, true] : A === 7 ? [Math.random() < 0.5 ? '#ffb347' : 'rgba(120,120,120,0.5)', 0, 0.5, 3, true] : [Math.random() < 0.5 ? '#ff7ad9' : '#7ff6ff', 0, 0.45, 2.2, false];
      view.parts.push({ x: bx + (Math.random() - 0.5) * 3, y: by + (Math.random() - 0.5) * 3, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, r: sp[3], life: sp[2], col: sp[0], dust: sp[4], spark: !sp[4] });
    }
    const lt = view.trail[view.trail.length - 1];
    if (Math.abs(b.x - lt[0]) * view.scale > 3 || Math.abs(b.y - lt[1]) * view.scale > 3) view.trail.push([b.x, b.y]);
    view.flyers.forEach(f => { if (!f.hit && !f.hover) f.x += f.vx * dt; });
    // Kamera folgt: zoomt heraus, falls die Kugel weiter fliegt als erwartet
    const xm = Math.max(shot.blocked || shot.predD, b.x * 1.1);
    targetScale = Math.min(autoScale() / Math.max(1, zoom), fitScale(xm * 1.05, Math.max(shot.predApex * 1.15, b.y * 1.15)));
  }

  // Sprengkugel explodiert am Boden und fliegt weiter, Hüpfkugel springt 3-mal
  function groundAmmo(b) {
    const [sx] = toScreen(b.x, 0), sy = view.groundY - 4;
    if (shot.ammo === 'spreng' && !shot.boomed) {
      // Explodiert immer am Boden; nur ohne Abpraller am Hindernis schleudert sie sich weiter nach vorn
      shot.boomed = true; const fly = shot.blocked == null;
      if (fly) { b.y = 1e-6; b.vy = shot.v0 * 0.55; b.vx = Math.max(Math.abs(b.vx), shot.v0 * 0.55); }
      for (let k = 0; k < 36; k++) { const an = Math.random() * Math.PI, sp = 120 + Math.random() * 260; view.parts.push({ x: sx, y: sy, vx: Math.cos(an) * sp, vy: -Math.sin(an) * sp, r: 2 + Math.random() * 3, life: 0.6 + Math.random() * 0.5, col: k % 3 ? '#ffb347' : '#fff3b0', spark: true }); }
      for (let k = 0; k < 10; k++) view.parts.push({ x: sx + (Math.random() - 0.5) * 30, y: sy - Math.random() * 20, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 50, r: 8 + Math.random() * 10, life: 1.3, col: 'rgba(70,60,55,0.55)', dust: true });
      view.rings = view.rings || []; view.rings.push({ x: sx, y: sy, t: 0, col: '255,180,80' });
      floatText(sx, sy - 60, fly ? 'BUMM! Weiter geht’s!' : 'BUMM!', '#ffb347', 19); view.shake = Math.max(view.shake, 0.55); sfx('hit'); setTimeout(() => sfx('boost'), 80);
    } else if (shot.ammo === 'huepf' && shot.bounces < 3 + J.W(s, 'huepfer') && shot.blocked == null) {
      shot.bounces++; b.y = 1e-6; b.vy = Math.abs(b.vy) * 0.62; b.vx *= 0.88;
      burst(sx, sy, '#ff8a5a', 8); floatText(sx, sy - 40, 'Hüpf ' + shot.bounces + '/' + (3 + J.W(s, 'huepfer')), '#ffb3aa', 14); sfx('tap');
    }
  }

  function land() {
    const b = view.ball;
    const d = shot.blocked != null ? shot.blocked : Math.max(0, b.x);
    phase = 'land'; phaseT = 0;
    view.lastLand = { x: d, text: J.fmtKm(d) };
    const [lx] = toScreen(d, 0);
    burst(lx, view.groundY - 4, '#c9a46a', 12); sfx('land');
    if (chal) return landChallenge(d);
    const e = evOf('bonusGround');
    if (e && !e.got && Math.abs(d - e.at) <= e.w) {
      e.got = true; const g = 10 * J.shotGold(s, d); shot.bonus += g; floatText(lx, view.groundY - 90, 'Schatz! +' + J.fmtNum(g) + ' Gold', '#ffd23f', 17); sfx('perfect');
    }
    const total = (J.shotGold(s, d) + shot.starGold + shot.birdGold + shot.bonus) * (shot.ammo === 'gold' ? 3 + J.W(s, 'goldguss') : 1) * (evOf('goldrush') ? 2 : 1) * (shot.rainbow ? 2 : 1);
    s.gold += total; s.shots++;
    const wasOpen = J.jumpUnlocked(s), couldJump = J.jumpPreview(s).can;
    const newRec = d > s.runRec;
    if (newRec) s.runRec = d;
    s.record = Math.max(s.record, d);
    view.record = s.runRec;
    if (!couldJump && J.jumpPreview(s).can) setTimeout(() => startRift(!wasOpen), 1400); // große Animation: Zeitsprung ist jetzt möglich
    floatText(Math.min(view.W - 70, Math.max(70, lx)), view.groundY - 60, '+' + J.fmtNum(total) + ' Gold' + (newRec ? '  Neuer Rekord!' : ''), '#ffd23f', 18);
    // Runde 10 (Nico): kurz vor dem Ziel eine Animation „gleich geschafft, nur noch wenige Kilometer“
    if (!s.won && d < J.P.goal) { const left = J.P.goal - s.runRec; s.near = s.near || []; const th = [200, 100, 50, 20, 5].find(k => left <= k && !s.near.includes(k));
      if (th) { [200, 100, 50, 20, 5].forEach(k => { if (left <= k && !s.near.includes(k)) s.near.push(k); }); setTimeout(() => { view.nearFx = { t: 0, left, rec: s.runRec }; sfx('up'); }, 700); } }
    if (d >= J.P.goal && !s.won) { s.won = true; s.st.winShots = s.shots; setTimeout(startWinShow, 900); }
    save(); renderAll();
  }

  // Der Schubvogel des Ereignisses (falls aktiv und noch nicht getroffen)
  function birdFlyers() { const e = evOf('bird'); return !chal && e && e.fly && !e.got ? [e.fly] : []; }
  function finishShot() {
    const wasChal = shot && shot.inChal;
    phase = 'idle'; view.ball = null; view.flyers = []; shot = null;
    if (!chal && !wasChal) advanceEvent(); // Challenge-Schüsse zählen nicht für Ereignisse
    spawnStars(); updateFire(); computePreview();
  }

  // ---------- Trainingszentrum: ein Ziel nach dem anderen, jedes gibt zufällig +1 % Schaden, Reichweite oder Gold (dauerhaft) ----------
  const TR_NAMES = ['Strohpuppe', 'Holzscheibe', 'Kistenstapel', 'Hohe Scheibe', 'Puppenpaar'];
  function trainTarget() {
    const st = J.stats(s), n = s.meta.train.n, R = st.range, at = R * (0.4 + 0.4 * Math.random()), u = at * 0.065;
    const reach = x => (R * R - x * x) / (2 * R) * 0.55; // sicher erreichbare Höhe
    const hp0 = st.dmg / st.trDmg * 2.5 * Math.pow(1.07, n), typ = n < 2 ? n : Math.floor(Math.random() * TR_NAMES.length);
    let parts;
    if (typ === 0) parts = [['dummy', 0, 0, 1, 2.4, -1, 1]];
    else if (typ === 1) parts = [['wall', 0, 0, 0.5, 1.8, -1, 0.3], ['target', -0.35, 1.8, 1.2, 1.2, 0, 0.7]];
    else if (typ === 2) parts = [['block', 0, 0, 1.3, 1.1, -1, 0.35], ['block', 0.15, 1.1, 1, 1, 0, 0.35], ['block', 0.3, 2.1, 0.8, 0.8, 1, 0.3]];
    else if (typ === 3) { const y = Math.min(reach(at) / u - 1.4, 4 + Math.random() * 3); parts = [['target', 0, Math.max(1, y), 1.2, 1.2, -1, 1, true]]; }
    else parts = [['dummy', 0, 0, 1, 2.4, -1, 0.5], ['dummy', 1.8, 0, 1, 2.4, -1, 0.5]];
    const ps = parts.map(([kind, dx, y, w, h, on, f, post]) => ({ kind, x: at + dx * u, y: y * u, w: w * u, h: h * u, on, mv: null, hp: Math.max(1, hp0 * f), post: !!post }));
    const o = { id: 'chal', age: s.age, vis: VIS(s.age), at, u, parts: ps, name: TR_NAMES[typ], end: Math.max(...ps.map(p => p.x + p.w)), top: Math.max(...ps.map(p => p.y + p.h)) };
    chal.tower = o; chal.hp = ps.map(p => p.hp); chal.hit = []; chal.ys = ps.map((p, i) => J.partLevel(o, chal.hp, i)); chal.c.name = o.name;
  }
  function startTraining() {
    if (chal && !chal.train) endChallenge();
    if (chal) return;
    chal = { c: { id: 'train', type: 'tower', name: '', tries: Infinity }, used: 0, train: true, targets: null, ground: null };
    trainTarget();
    pausedEvent = view.events; view.intro = null;
    view.chal = chal; view.events = []; view.stars = []; view.lastLand = null; view.trail = []; zoom = 1;
    computePreview(); renderAll();
    if (!s.meta.train.n) toast('🏋️ <b>Trainingszentrum</b>: Jedes zerstörte Ziel gibt dir dauerhaft +1 % Schaden, Reichweite oder Gold.');
  }
  function trainDone() {
    const k = J.trainReward(s), name = { dmg: 'Schaden', range: 'Reichweite', gold: 'Gold' }[k], ic2 = { dmg: '🔥', range: '🌬️', gold: '💰' }[k];
    const tb = J.trainBonus(s), f = (1 + 0.25 * J.W(s, 'trainer'));
    chal.reward = { t: 0, text: ic2 + ' +' + (Math.round(f * 10) / 10).toString().replace('.', ',') + ' % ' + name, sub: 'Training gesamt: Schaden +' + pctN(tb.dmg) + ' · Reichweite +' + pctN(tb.range) + ' · Gold +' + pctN(tb.gold) };
    sfx('up'); setTimeout(() => sfx('perfect'), 150); view.shake = 0.4; save(); renderHud();
    setTimeout(() => { if (chal && chal.train && phase !== 'flight') { trainTarget(); chal.reward = null; computePreview(); } else if (chal && chal.train) chal.next = true; }, 1600);
  }
  const pctN = v => (Math.round(v * 1000) / 10).toString().replace('.', ',') + ' %';

  // ---------- Challenges ----------
  let pausedEvent = null;
  function startChallenge(id) {
    if (chal && chal.train) setStageView('cannon');
    const c0 = J.CHALLENGES.find(x => x.id === id);
    if (!c0 || phase !== 'idle' || s.age < c0.minAge || s.ch[c0.id]) return;
    const c = J.chalFor(s, c0);
    chal = { c, used: 0, pad: c.type === 'bounce' ? { at: c.at, w: c.w, x: c.at, move: c.move, sp: c.sp, ph: Math.random() * 6, boing: 0 } : null, targets: c.type === 'fly' || c.type === 'bounce' ? c.targets.map(t => ({ x: t[0], y: t[1], bx: t[0], by: t[1], kind: t[2] || null, hi: t[3], r: c.r, hit: false, ph: Math.random() * 6 })) : null,
      ground: c.type === 'ground' ? { at: c.at, w: c.w, x: c.at, move: c.move || 0, sp: c.sp || 1, ph: Math.random() * 6 } : null };
    if (c.type === 'tower') { // Turm aus Teilen: jedes Teil hält etwas mehr aus als ein normaler Treffer
      const u = c.u, hp = c.hpF * J.stats(s).dmg;
      const parts = c.parts.map(([dx, y, w, h, on, kind, mv], i) => ({ kind: kind || 'block', x: c.at + dx * u, y: y * u, w: w * u, h: h * u, on: on == null ? -1 : on, mv: mv ? { ax: mv[0] * u, ay: mv[1] * u, f: mv[2], ph: i } : null, hp }));
      const o = { id: 'chal', age: s.age, vis: VIS(s.age), at: c.at, u, parts, name: c.name, end: Math.max(...parts.map(p => p.x + p.w)), top: Math.max(...parts.map(p => p.y + p.h + (p.mv ? p.mv.ay : 0))) };
      chal.tower = o; chal.hp = parts.map(p => p.hp); chal.hit = []; chal.ys = parts.map((p, i) => J.partLevel(o, chal.hp, i));
    }
    pausedEvent = view.events; view.intro = null; // laufendes Ereignis pausiert während der Challenge
    view.chal = chal; view.events = []; view.stars = []; view.lastLand = null; view.trail = []; zoom = 1;
    $('#chalExit').hidden = false;
    computePreview(); renderAll();
    toast('Challenge gestartet: <b>' + c.name + '</b>');
  }
  // Treffer an einem Challenge-Turm (wie bei Hindernissen: zerstörte Teile lassen die Kugel weiterfliegen)
  function checkChalTower(b) {
    const o = chal.tower, br = 5 / view.scale;
    if (b.x < o.at - o.u * 1.5 || b.x > o.end + o.u * 2) return;
    for (let i = 0; i < o.parts.length; i++) {
      if (chal.hp[i] <= 0 || shot.pierced.includes('c:' + i)) continue;
      const p = o.parts[i], q = J.partPos(o, i, view.time, chal.ys);
      if (b.x + br < q.x || b.x - br > q.x + p.w || b.y + br < q.y || b.y - br > q.y + p.h) continue;
      const dmg = shotDmg();
      const [sx, sy] = toScreen(b.x, b.y);
      if (shot.ammo === 'spreng' && !shot.boomed) { // Explosion: Flächenschaden an den Nachbarteilen
        shot.boomed = true; blast(b.x, b.y, sx, sy);
        o.parts.forEach((pp, j) => { if (j === i || chal.hp[j] <= 0) return; const qj = J.partPos(o, j, view.time, chal.ys); if (Math.hypot(qj.x + pp.w / 2 - b.x, qj.y + pp.h / 2 - b.y) > o.u * sprengRad()) return; chal.hp[j] = Math.max(0, chal.hp[j] - dmg * sprengSplash()); chal.hit[j] = 1; if (chal.hp[j] <= 0) destroyFx(o, j, qj); });
      }
      chal.hp[i] = Math.max(0, chal.hp[i] - dmg); chal.hit[i] = 1;
      burst(sx, sy, '#ffb347', 12); sfx('hit');
      if (chal.hp[i] <= 0) { destroyFx(o, i, q); floatText(sx, sy - 30, (chal.train ? 'Ziel zerstört!' : 'Teil zerstört! ' + chal.hp.filter(h => h > 0).length + ' übrig'), '#ffd23f', 15); if (!pierce('c:' + i)) { b.vx *= 0.7; b.vy *= 0.7; } if (chal.train && chal.hp.every(h => h <= 0)) trainDone(); }
      else { floatText(sx, sy - 24, '−' + J.fmtNum(Math.ceil(dmg)), '#ff8a7a', 15); if (!pierce('c:' + i)) block(b, q.x, null); }
      return;
    }
  }
  // ---------- Duell (Runde 10): zwei Spieler am selben Gerät, abwechselnd ----------
  const DUELS = [
    { id: 'zerstoer', icon: '💥', name: 'Wer zerstört zuerst?', desc: 'Jeder hat den gleichen Turm. Ihr schießt abwechselnd. Wer seinen Turm zuerst ganz zerstört, gewinnt.' },
    { id: 'wenig', icon: '🎯', name: 'Wenigste Schüsse', desc: 'Erst schießt Spieler 1 seinen Turm kaputt, dann Spieler 2. Wer weniger Schüsse braucht, gewinnt.' },
    { id: 'weit', icon: '🚀', name: 'Weitester Schuss', desc: 'Jeder hat 3 Schüsse, abwechselnd. Der weiteste Schuss gewinnt.' },
  ];
  const DUEL_MAX = 15;
  function duelSetup(mode) {
    modal(`<h2>⚔️ Duell: ${esc(DUELS.find(d => d.id === mode).name)}</h2><p class="muted">${esc(DUELS.find(d => d.id === mode).desc)} Ihr spielt am selben Gerät und gebt es nach jedem Schuss weiter.</p>
      <div class="duel-names"><label>🔴 <input id="duelN1" maxlength="12" value="${esc((s.meta.duelN || [])[0] || 'Spieler 1')}"></label><label>🔵 <input id="duelN2" maxlength="12" value="${esc((s.meta.duelN || [])[1] || 'Spieler 2')}"></label></div>
      <div class="row"><button class="btn" data-duelgo="${mode}">Los geht's</button><button class="btn sec" data-close>Abbrechen</button></div>`);
  }
  function duelTower() { // gleicher Turm für beide, passend zur aktuellen Kanone
    const st = J.stats(s), R = st.range, at = R * 0.55, u = at * 0.06, hp = st.dmg * 1.6;
    const parts = [['block', 0, 0, 1.4, 1.2, -1], ['block', 0.2, 1.2, 1, 1.1, 0], ['block', 0.3, 2.3, 0.8, 0.9, 1], ['wall', 2.2, 0, 0.6, 2.2, -1], ['target', 2.0, 2.2, 1, 1, 3]];
    const ps = parts.map(([kind, dx, y, w, h, on]) => ({ kind, x: at + dx * u, y: y * u, w: w * u, h: h * u, on, mv: null, hp }));
    return { id: 'chal', age: s.age, vis: VIS(s.age), at, u, parts: ps, name: 'Duell-Turm', end: Math.max(...ps.map(p => p.x + p.w)), top: Math.max(...ps.map(p => p.y + p.h)) };
  }
  function startDuel(mode, names) {
    if (phase !== 'idle') return; if (chal) endChallenge(); if (stageView !== 'cannon') setStageView('cannon');
    const D = { mode, names, turn: 0, shots: [0, 0], best: [0, 0], fin: [null, null], over: false, flash: 2.2 };
    chal = { c: { id: 'duel', type: mode === 'weit' ? 'free' : 'tower', name: 'Duell', tries: Infinity, targets: [] }, used: 0, duel: D, targets: null, ground: null };
    if (mode !== 'weit') { const o = duelTower(); chal.tower = o; D.st = [0, 1].map(() => ({ hp: o.parts.map(p => p.hp), ys: o.parts.map(() => 0), hit: [] })); duelLoad(0); }
    D.line = p => mode === 'weit' ? 'Schuss ' + Math.min(3, D.shots[p]) + '/3 · Bester ' + (D.best[p] ? J.fmtKm(D.best[p]) : '–') : (D.fin[p] != null ? '✓ ' + D.fin[p] + ' Schüsse' : D.shots[p] + ' Schüsse · Teile ' + (D.st ? D.st[p].hp.filter(h => h <= 0).length : 0) + '/' + (chal.tower ? chal.tower.parts.length : 0));
    pausedEvent = view.events; view.intro = null; view.chal = chal; view.events = []; view.stars = []; view.boxes = []; view.lastLand = null; view.trail = []; zoom = 1;
    $('#chalExit').hidden = false; computePreview(); renderAll(); sfx('up');
  }
  function duelLoad(p) { const D = chal.duel, o = chal.tower; if (!o) return; chal.hp = D.st[p].hp; chal.ys = D.st[p].ys; chal.hit = D.st[p].hit; o.parts.forEach((pp, i) => { chal.ys[i] = J.partLevel(o, chal.hp, i); }); }
  function duelLand(d) {
    const D = chal.duel, p = D.turn; D.shots[p]++;
    let next = 1 - p, end = false;
    if (D.mode === 'weit') {
      const [sx] = toScreen(d, 0); if (d > D.best[p]) { D.best[p] = d; floatText(sx, view.groundY - 70, 'Neue Bestweite: ' + J.fmtKm(d), '#ffd23f', 16); } else floatText(sx, view.groundY - 70, J.fmtKm(d), '#fff', 15);
      end = D.shots[0] >= 3 && D.shots[1] >= 3;
    } else {
      if (D.fin[p] == null && chal.hp.every(h => h <= 0)) { D.fin[p] = D.shots[p]; floatText(view.W / 2, view.groundY * 0.5, D.names[p] + ': Turm zerstört!', '#ffd23f', 18); sfx('perfect'); }
      if (D.mode === 'zerstoer') { if (p === 1) end = D.fin[0] != null || D.fin[1] != null || D.shots[1] >= DUEL_MAX; }
      else { // wenig: erst Spieler 1 komplett, dann Spieler 2
        if (p === 0) next = D.fin[0] != null || D.shots[0] >= DUEL_MAX ? 1 : 0;
        else { const lim = D.fin[0] != null ? D.fin[0] : DUEL_MAX; end = D.fin[1] != null || D.shots[1] >= lim; next = 1; }
      }
    }
    if (end) { D.over = true; setTimeout(duelEnd, 1100); return; }
    if (next !== p) setTimeout(() => { if (!chal || chal.duel !== D) return; D.turn = next; duelLoad(next); D.flash = 2.2; sfx('click'); computePreview(); }, 900);
  }
  function duelEnd() {
    const D = chal && chal.duel; if (!D) return;
    let w = -1, why = '';
    if (D.mode === 'weit') { w = D.best[0] > D.best[1] ? 0 : D.best[1] > D.best[0] ? 1 : -1; why = D.names[0] + ': ' + J.fmtKm(D.best[0]) + ' · ' + D.names[1] + ': ' + J.fmtKm(D.best[1]); }
    else {
      const f = D.fin, left = q => D.st[q].hp.filter(h => h > 0).length;
      if (f[0] != null && f[1] != null) w = f[0] < f[1] ? 0 : f[1] < f[0] ? 1 : -1; else if (f[0] != null) w = 0; else if (f[1] != null) w = 1; else w = left(0) < left(1) ? 0 : left(1) < left(0) ? 1 : -1;
      why = [0, 1].map(q => D.names[q] + ': ' + (f[q] != null ? f[q] + ' Schüsse' : left(q) + ' Teile übrig')).join(' · ');
    }
    const mode = D.mode, names = D.names; endChallenge(); sfx(w >= 0 ? 'perfect' : 'up');
    modal(`<h2>${w >= 0 ? '🏆 ' + esc(names[w]) + ' gewinnt!' : '🤝 Unentschieden!'}</h2><p>${esc(why)}</p><div class="row"><button class="btn" data-duelre="${mode}">Revanche</button><button class="btn sec" data-close>Schließen</button></div>`);
    view.duelRe = names;
  }
  function endChallenge() {
    chal = null; view.chal = null; $('#chalExit').hidden = true; view.lastLand = null; view.trail = [];
    view.events = pausedEvent || []; pausedEvent = null; view.intro = null; // kein neues Ereignis direkt nach der Challenge
    spawnStars(); computePreview(); renderAll();
  }
  function landChallenge(d) {
    chal.used++;
    if (chal.duel) return duelLand(d);
    if (chal.tutc) return tutChalLand(d);
    if (chal.train) { if (chal.next) { chal.next = false; setTimeout(() => { if (chal && chal.train) { trainTarget(); chal.reward = null; } }, 600); } return; }
    const c = chal.c;
    const gx = chal.ground ? chal.ground.x : 0;
    const ok = c.type === 'ground' ? Math.abs(d - gx) <= c.w : c.type === 'tower' ? chal.hp.every(h => h <= 0) : chal.targets.every(t => t.hit);
    if (c.type === 'bounce' && !shot.padUsed) floatText(toScreen(d, 0)[0], view.groundY - 70, 'Sprungbrett verfehlt', '#ffb3aa', 16);
    if (c.type === 'ground') floatText(toScreen(d, 0)[0], view.groundY - 70, ok ? 'Volltreffer!' : (d < gx ? 'Zu kurz' : 'Zu weit') + ' (' + J.fmtKm(Math.abs(d - gx)) + ')', ok ? '#5ee07a' : '#ffb3aa', 16);
    if (ok) {
      s.ch[c.id] = true; save(); sfx('up');
      setTimeout(() => { modal(`<h2>🏆 ${esc(c.name)} geschafft!</h2><p>Dauerhafter Bonus: <b>${J.bonusText(c.bonus)}</b></p><button class="btn" data-close style="width:100%">Weiter</button>`); endChallenge(); }, 900);
    } else if (chal.used >= c.tries) {
      setTimeout(() => { modal(`<h2>${esc(c.name)}: nicht geschafft</h2><p class="muted">Keine Versuche mehr. Du kannst es jederzeit erneut versuchen.</p><div class="row"><button class="btn" data-chal="${c.id}">Nochmal</button><button class="btn sec" data-close>Schließen</button></div>`); endChallenge(); }, 900);
    }
  }

  // ---------- Effekte ----------
  function floatText(x, y, text, col, size) { view.texts.push({ x, y, text, col, size, life: 1.6 }); }
  function burst(x, y, col, n) { for (let i = 0; i < n; i++) view.parts.push({ x, y, vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 220, r: 2 + Math.random() * 2.5, life: 0.8 + Math.random() * 0.4, col }); }

  // ---------- Spielschleife ----------
  let last = performance.now(), uiT = 0, saveT = 0, fps = 60;
  function frame(now) {
    requestAnimationFrame(frame); // zuerst: ein Fehler in einer Ansicht darf das Spiel nicht einfrieren
    const rdt = Math.min(0.05, (now - last) / 1000); last = now;
    const dt = dev.slowmo ? rdt * 0.3 : rdt;
    fps = fps * 0.95 + (1 / Math.max(1e-3, rdt)) * 0.05;
    view.time += dt; view.dt = dt; phaseT += dt;
    const got = J.tickRes(s, dt);
    updateFarmBadge(dt);
    if (s.farm) { const acts = J.tickFarm(s, dt); if (acts.length && stageView === 'farm' && farmR) acts.forEach(a => { const pen = farmSub(); if (a.gold) { (pen === 'feld' ? farmR : animR).money('+' + J.fmtNum(a.gold) + ' Gold'); if (pen === 'feld') farmR.botAct(a.bot, -1, null); } else if (a.seeds && pen === 'feld') farmR.botAct(a.bot, -1, { text: '+' + a.seeds + ' Saatgut', col: '#e8d0ff' }); else if (a.pen) { if (a.pen === pen) { if (a.i >= 0) animR.botAct(a.bot, a.i, a.act, a.pen, J.animalOf(a.pen)); else animR.botBuy(a.bot, a.feed, a.pen); } } else if (a.i >= 0 && pen === 'feld') farmR.botAct(a.bot, a.i, a.act, a.crop, a.crop ? J.cropOf(a.crop).name : ''); }); }
    if (stageView === 'res') for (const id in got) { const i = J.MATS.findIndex(m => m.id === id); if (tiles[i]) tiles[i].pop(i, got[id], true); }
    jumpPlayer(); view.act = Math.max(0, (view.act || 0) - dt * 1.6); if (view.pose === 'fire' && view.act <= 0) view.pose = 'idle';
    if (phase === 'aim' && view.bar) { view.bar.t += dt * J.stats(s).barSpeed; const f = view.bar.t % 2; view.bar.pos = f < 1 ? f : 2 - f; }
    gbotStep(dt); view.botPress = Math.max(0, (view.botPress || 0) - dt * 2.5);
    if (chal && chal.targets) chal.targets.forEach(t => { if (t.kind === 'lift') { t.y = t.by + (t.hi - t.by) * (0.5 + 0.5 * Math.sin(view.time * 1.25 + t.ph)); return; } if (t.kind) return; if (!t.hit) { t.x = t.bx * (1 + (chal.pad ? chal.c.tmove || 0 : chal.c.move || 0) * Math.sin(view.time * 0.9 + t.ph)); if (chal.c.moveY) t.y = t.by * (1 + chal.c.moveY * Math.sin(view.time * 1.6 + t.ph * 2)); } });
    if (chal && chal.ground && chal.ground.move && !(phase === 'land' && shot && shot.inChal)) { const g = chal.ground; g.x = g.at * (1 + g.move * Math.sin(view.time * g.sp + g.ph)); }
    if (chal && chal.pad) { const g = chal.pad; g.x = g.at * (1 + g.move * Math.sin(view.time * g.sp + g.ph)); g.boing = Math.max(0, g.boing - dt * 1.6); }
    if (chal && chal.tower) { const o = chal.tower; o.parts.forEach((p, i) => { const tg = J.partLevel(o, chal.hp, i); chal.ys[i] = chal.ys[i] < tg ? tg : Math.max(tg, chal.ys[i] - o.u * 14 * dt); }); chal.hit.forEach((v, i, a) => { a[i] = Math.max(0, (v || 0) - dt * 2); }); }
    if (phase === 'flight') flightStep(dt);
    if (phase === 'ageup' && view.ageFx) ageFxStep(dt);
    if (phase === 'win' && view.winFx) winFxStep(dt);
    lessonTick(dt);
    if (phase === 'jump') jumpStep();
    if (phase === 'land' && phaseT > 1.3) finishShot();
    const tgt = phase === 'flight' || phase === 'land' ? (targetScale || view.scale) : autoScale() / zoom;
    const ps = view.scale;
    view.scale += (tgt - view.scale) * Math.min(1, dt * (phase === 'flight' ? 3 : 5));
    if (phase !== 'flight' && phase !== 'land' && Math.abs(ps - view.scale) / view.scale > 0.002) computePreview();
    view.recoil = Math.max(0, view.recoil - dt * 3); view.flash = Math.max(0, view.flash - dt * 4);
    for (const id in hitMap) hitMap[id].forEach((v, i, a) => { a[i] = Math.max(0, (v || 0) - dt * 2); });
    view.parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.dust ? -30 : p.spark ? 120 : 500) * dt; if (p.spark) { p.vx *= 1 - dt * 1.5; p.vy *= 1 - dt * 1.5; } if (p.dust) p.r += dt * 14; p.life -= dt; });
    view.debris.forEach(d => {
      d.life -= dt; if (d.rest) return;
      d.vy -= d.g * dt;
      if (d.flutter) { d.vy = Math.max(d.vy, -d.g * 2.2); d.vx *= 1 - dt * 1.2; d.x += Math.sin(view.time * 3 + d.ph) * 18 / d.sc0 * dt; d.rot = Math.sin(view.time * 4 + d.ph) * 0.9; }
      d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt;
      if (d.y <= 0) { d.y = 0; d.vy *= -0.28; d.vx *= 0.45; d.vr *= 0.4; if (Math.abs(d.vy) < d.g * 0.06 || d.flutter) { d.rest = true; d.rot = d.big ? Math.round(d.rot / (Math.PI / 2)) * (Math.PI / 2) + (Math.random() - 0.5) * 0.3 : d.rot; } }
    });
    view.debris = view.debris.filter(d => d.life > 0);
    view.ghosts.forEach(g => { g.t += dt; }); view.ghosts = view.ghosts.filter(g => g.t < 0.6);
    if (view.rings) { view.rings.forEach(r => { r.t += dt; }); view.rings = view.rings.filter(r => r.t < 0.4); }
    view.shake = Math.max(0, view.shake - dt);
    { const e = evOf('bird'); if (e && e.fly && !e.fly.hit) { const f = e.fly, w = view.time * 0.9 + f.ph; f.x = e.cx + Math.cos(w) * e.rad; f.y = e.cy + Math.sin(w) * e.rad * 0.6; f.vx = -Math.sin(w); } }
    if (phase !== 'flight' && phase !== 'land') view.flyers = birdFlyers();
    view.events.forEach(e => { if (e.pop) e.pop = Math.max(0, e.pop - dt * 1.2); if (e.snap) e.snap = Math.max(0, e.snap - dt * 0.8); if (e.flash) e.flash = Math.max(0, e.flash - dt * 1.5); if (e.spin) e.spin = Math.max(0, e.spin - dt); });
    if (view.muzzleFx) { view.muzzleFx.t += dt; if (view.muzzleFx.t > 0.5) view.muzzleFx = null; }
    if (view.nearFx) { view.nearFx.t += rdt; if (view.nearFx.t > 4.2) view.nearFx = null; }
    if (view.boxFx) { view.boxFx.t += dt; if (view.boxFx.t > 1.2) view.boxFx = null; }
    if (view.upFx) { view.upFx.t += rdt; if (view.upFx.t > 1.5) view.upFx = null; }
    if (view.ammoFx) { view.ammoFx.t += rdt; if (view.ammoFx.t > 1.3) view.ammoFx = null; }
    if (view.goodFx) { view.goodFx.t += rdt; if (view.goodFx.t > 0.8) view.goodFx = null; }
    if (view.intro) { view.intro.t += dt; if (view.intro.t > 2.4) view.intro = null; }
    if (chal && chal.reward) chal.reward.t += rdt;
    if (view.riftFx) { view.riftFx.t += rdt; if (view.riftFx.t > 5) view.riftFx = null; }
    view.canJump = phase !== 'jump' && !chal && J.jumpPreview(s).can;
    if (phase !== 'flight' && view.trail.length) { view.trailA -= dt * 0.7; if (view.trailA <= 0) view.trail = []; } // alte Flugspur blendet aus
    // Fall-Animation: Teile auf zerstörten Unterlagen rutschen nach unten
    J.OBS.forEach(o => { const ys = obsYs[o.id]; if (!ys) return; o.parts.forEach((p, i) => { const tgt = J.partLevel(o, s.oh[o.id], i); ys[i] = ys[i] < tgt ? tgt : Math.max(tgt, ys[i] - o.u * 14 * dt); }); });
    view.parts = view.parts.filter(p => p.life > 0);
    view.texts.forEach(t => { t.y -= 26 * dt; t.life -= dt; });
    view.texts = view.texts.filter(t => t.life > 0);
    const realAge = view.ageFx && view.ageFx.t < 1.1 ? view.ageFx.from : s.age; view.age = VIS(realAge); view.gun = GUN(realAge); view.realAge = realAge; view.angle = s.angle; view.phase = phase; view.cur = VCUR(s.cur); view.dev = dev; view.skins = {}; [view.ageFx && view.ageFx.to, view.ageFx && view.ageFx.from, realAge].forEach(a => { if (a != null) view.skins[GUN(a)] = s.meta.skins[a] || 0; }); view.shrineK = [...new Set((s.shrines || []).map(x => x.k))]; { const L = shrineLay(view.chal && !view.chal.train ? 0 : view.shrineK.length), tx = view.x0b + L.space; view.shrineLay = L; if (Math.abs(view.x0 - tx) > 0.3) { view.x0 = Math.abs(view.x0 - tx) < 1 ? tx : view.x0 + (tx - view.x0) * Math.min(1, dt * 5); if (!view.rocket) view.playerX = shootX(); } } view.trainN = s.meta.train.n; if (chal && chal.duel && chal.duel.flash > 0) chal.duel.flash -= dt; view.craft = s.meta.craft || {}; if (view.craftFx && (view.craftFx.t += dt) > 3) view.craftFx = null; view.tints = {}; [view.ageFx && view.ageFx.to, view.ageFx && view.ageFx.from, realAge].forEach(a => { if (a != null) { const t = J.colorOf(s, a); if (t) view.tints[GUN(a)] = t; } }); if (chal && chal.duel) view.tints[GUN(realAge)] = J.OUTFIT_COLS[chal.duel.turn ? 1 : 0]; view.ballSkin = J.skinMeta(s).balls.sel; R.setPileSkin && R.setPileSkin(s.ammoSel === 'kugel' || !s.ammoSel ? view.ballSkin : null);
    if (dev.info) { const st = J.stats(s); view.info = [`${Math.round(fps)} fps · Zoom ×${zoom.toFixed(2)} · ${Math.round(view.scale)} px/km`, `Reichweite ${J.fmtKm(st.range)} · bei ${s.angle}°/${s.power} %: ${J.fmtKm(reachNow())}`, `Schaden ${J.fmtNum(st.dmg)} · Zone ${Math.round(st.zone * 100)} % · Vorschau ${Math.round(st.preview * 100)} %`, `Schüsse ${s.shots} · Ereignis ${view.events.map(e => e.type).join('+') || '–'}`]; } else view.info = null;
    if (onCanvas()) R.draw(view);
    if (stageView === 'res') drawResStage(dt);
    if (stageView === 'farm' && farmR) { J.farmOf(s); if (farmSub() === 'feld') farmR.draw(s, view.time, dt, J); else animR.draw(s, view.time, dt, J, farmSub()); }
    uiT += dt; saveT += dt;
    if (uiT > 0.25) { uiT = 0; tickUI(); }
    if (saveT > 5) { saveT = 0; save(); }
  }

  // ---------- Oberfläche ----------
  const esc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let tab = 'cannon';
  const ic = i => `<img class="ic" src="${ICONS.iconURL(i)}" alt="">`;
  const COIN = () => ic('coin');
  const icOf = m => ic(J.MATS.indexOf(m));

  function updateFire() {
    const b = $('#fire');
    b.classList.toggle('aim', phase === 'aim');
    b.disabled = !(phase === 'idle' || phase === 'aim');
    b.textContent = phase === 'idle' ? 'Laden' : phase === 'aim' ? 'Auslösen!' : phase === 'ageup' || phase === 'win' ? '🎉' : phase === 'jump' ? '💠' : 'Fliegt …';
  }

  function costHtml(cost) {
    let h = `<span class="cost ${s.gold < cost.gold ? 'miss' : ''}">${COIN()} ${J.fmtNum(cost.gold)}</span>`;
    for (const k in cost.mats) {
      const mt = J.MATS.find(m => m.id === k);
      h += `<span class="cost ${(s.mats[k] || 0) < cost.mats[k] ? 'miss' : ''}">${icOf(mt)} ${J.fmtNum(s.mats[k] || 0)}/${J.fmtNum(cost.mats[k])}</span>`;
    }
    return h;
  }

  function renderHud() {
    $('#gold').textContent = J.fmtNum(s.gold);
    $('#rec').textContent = s.runRec > 0 ? J.fmtKm(s.runRec) : '–';
    const open = J.jumpUnlocked(s);
    $('#spPill').hidden = !open && !s.meta.earned; $('#sp').textContent = J.fmtNum(s.meta.sp);
    $('#jumpTab').hidden = !open;
    $('#jBadge').textContent = open && J.wsList(s).some(x => !x.maxed && x.cost <= s.meta.sp) ? '!' : '';
    $('#ageName').textContent = J.AGES[s.age].name;
    $('#goalFill').style.width = Math.min(100, Math.log10(1 + s.record * 100) / Math.log10(1 + J.P.goal * 100) * 100) + '%';
    $('#goalTxt').textContent = (s.won ? '🏆 ' : '') + J.fmtKm(s.record) + ' / ' + J.fmtKm(J.P.goal);
    const shown = J.MATS.filter((m, i) => s.age >= m.age || s.mats[m.id] > 0);
    const mh = shown.map(m => `<button class="pill" data-mat="${J.MATS.indexOf(m)}" title="${esc(m.name)} – zur Abbaustelle">${icOf(m)} ${J.fmtNum(s.mats[m.id])}</button>`).join('');
    if (mh !== renderHud.mh) { renderHud.mh = mh; $('#mats').innerHTML = mh; }
    const canUp = J.canAgeUp(s);
    $('#cBadge').textContent = canUp ? '!' : '';
    // Aktive Dauer-Boni klein im Spielfeld (Challenges und Zeitwerkstatt)
    const st = J.stats(s), pct = v => '+' + Math.round((v - 1) * 100) + ' %', rows = [];
    const chP = [st.chDmg > 1 && 'Schaden ' + pct(st.chDmg), st.chGold > 1 && 'Gold ' + pct(st.chGold), st.chRange > 1 && 'Reichweite ' + pct(st.chRange)].filter(Boolean);
    const wsP = [st.wsRange > 1 && 'Reichweite ' + pct(st.wsRange), st.wsDmg > 1 && 'Schaden ' + pct(st.wsDmg), st.wsGold > 1 && 'Gold ' + pct(st.wsGold)].filter(Boolean);
    if (chP.length) rows.push(`<span title="Boni aus geschafften Challenges">🏆 ${chP.join(' · ')}</span>`);
    if (wsP.length) rows.push(`<span title="Boni aus der Zeitwerkstatt">💠 ${wsP.join(' · ')}</span>`);
    const shP = [st.shDmg > 1 && 'Schaden ' + pct(st.shDmg), st.shRange > 1 && 'Reichweite ' + pct(st.shRange), st.shGold > 1 && 'Gold ' + pct(st.shGold)].filter(Boolean);
    if (shP.length) rows.push(`<span title="Boni aus Schreinen (dieser Lauf)">⛩️ ${shP.join(' · ')}</span>`);
    const trP = [st.trDmg > 1 && 'Schaden ' + pct(st.trDmg), st.trRange > 1 && 'Reichweite ' + pct(st.trRange), st.trGold > 1 && 'Gold ' + pct(st.trGold)].filter(Boolean);
    if (trP.length) rows.push(`<span title="Boni aus dem Trainingszentrum">🏋️ ${trP.join(' · ')}</span>`);
    const bh = rows.join(''); if (bh !== renderHud.bh) { renderHud.bh = bh; $('#boni').innerHTML = bh; view.boniN = rows.length; }
  }

  function renderCannon() {
    const st = J.stats(s), A = J.AGES[s.age], list = J.upgList(s), last = s.age === J.AGES.length - 1;
    const done = list.filter(u => u.bought).length;
    const obs = J.OBS.filter(o => o.age === s.age), obsDone = obs.filter(o => J.obsDone(s, o.id)).length;
    let h = `<div class="card"><h3>${esc(A.cannon)} <span class="muted">· Level ${s.age + 1} (${esc(A.name)})</span></h3>
      <div class="stats">
        <span>Reichweite (45°, 100 %)</span><b>${J.fmtKm(st.range)}</b>
        <span>Schaden</span><b>${J.fmtNum(st.dmg)}</b>
        <span>Grüne Zone</span><b>${Math.round(st.zone * 100)} %</b>
        <span>Gold-Bonus</span><b>×${st.goldMult.toFixed(2).replace('.', ',')}</b>
      </div>${bonusLine(st)}</div>
      <div class="card"><b>Dein Schütze</b> <span class="muted">· ${esc(A.name)}</span>${skinPicker()}</div>`;
    if (!last) {
      h += `<div class="card ${J.canAgeUp(s) ? 'ready-card' : ''}"><b>Aufstieg zur ${esc(J.AGES[s.age + 1].name)}</b>
        <div class="muted">${J.canAgeUp(s) ? (J.upgradesDone(s) ? 'Alles erledigt!' : 'Alle Hindernisse sind zerstört. Du kannst aufsteigen, offene Upgrades dieses Zeitalters bekommst du dabei geschenkt.') : 'Zerstöre alle Hindernisse dieses Zeitalters. Upgrades helfen dabei, sind aber freiwillig.'}</div>
        <div class="req"><span>Upgrades ${done}/${list.length} (freiwillig)</span><div class="prog"><i style="width:${done / list.length * 100}%"></i></div></div>
        <div class="req"><span>Hindernisse ${obsDone}/${obs.length}</span><div class="prog"><i style="width:${obsDone / obs.length * 100}%"></i></div></div>
        ${J.canAgeUp(s) ? `<button class="btn ready" data-ageup style="width:100%;margin-top:8px">Aufsteigen: ${esc(J.AGES[s.age + 1].cannon)}</button>` : ''}</div>`;
    }
    [...list.filter(u => !u.bought), ...list.filter(u => u.bought)].forEach(u => { // offene zuerst
      const can = J.canAfford(s, u.cost);
      h += `<div class="card upg ${u.bought ? 'done' : ''}"><div class="info"><div class="name">${esc(u.name)}</div>
        <div class="muted">${esc(u.line.name)}: ${esc(u.line.eff)}</div>
        ${u.bought ? '' : `<div class="costs">${costHtml(u.cost)}</div>`}</div>
        ${u.bought ? '<span>✅</span>' : u.locked ? '<span class="muted">erst Stufe ' + ['I', 'II', 'III'][u.step - 1] + '</span>' : `<button class="btn" data-buy="${u.key}" ${can ? '' : 'disabled'}>Kaufen</button>`}
      </div>`;
    });
    if (window.ESMini && ESMini.REG.c_rohr) { // Werkbank (Runde 10)
      h += '<h4 class="sub">🔨 Werkbank</h4><div class="muted small" style="margin:-2px 2px 8px">Bau Anbauteile selbst in einem kleinen Spiel und schraub sie an deine Kanone. Jede Stufe gibt einen kleinen Bonus für immer, auch nach dem Zeitsprung. Geht es schief, bekommst du die Hälfte vom Gold zurück.</div>';
      J.CRAFTS.forEach(d => { const lv = J.craftLv(s, d.id), max = lv >= J.CRAFT_MAX, c = J.craftCost(s, d.id);
        h += `<div class="card upg"><div class="ammo-ic">${d.icon}</div><div class="info"><div class="name">${esc(d.name)} <span class="muted">· ${'★'.repeat(lv)}${'☆'.repeat(J.CRAFT_MAX - lv)}</span></div><div class="muted">${lv ? '+' + Math.round(d.per * lv * 100) + ' % ' + esc(d.txt) + ' angebaut. ' : ''}${max ? 'Voll ausgebaut.' : 'Nächste Stufe: +' + Math.round(d.per * 100) + ' % ' + esc(d.txt) + '.'}</div></div>
          ${max ? '<span class="cost ok">✓ max.</span>' : `<button class="btn" data-craft="${d.id}" ${s.gold >= c && phase === 'idle' ? '' : 'disabled'}>Bauen ${COIN()} ${J.fmtNum(c)}</button>`}</div>`; });
    }
    h += '<h4 class="sub">Zeitalter</h4>';
    J.AGES.forEach((a, i) => {
      const cls = i < s.age ? 'past' : i === s.age ? 'cur' : 'future', known = i <= s.age + 1;
      h += `<div class="card tl ${cls}"><span class="dot">${i < s.age ? '✓' : i + 1}</span><div><b>${esc(a.name)}</b> · ${esc(known ? a.cannon : '???')}
        <div class="muted">${i <= s.age ? a.obstacles.map(esc).join(', ') : i === s.age + 1 ? esc(a.obstacles[0]) + ', ???' : '???'}</div></div></div>`;
    });
    $('#tab-cannon').innerHTML = h; paintSkins($('#tab-cannon'));
  }

  // ---------- Skins: Mann, Frau, Kind je Zeitalter ----------
  const SKIN_NAMES = ['Mann', 'Frau', 'Kind'];
  function skinPicker() {
    const cur = s.meta.skins[s.age] || 0;
    return `<div class="skins">${SKIN_NAMES.map((n, i) => `<button class="skin ${i === cur ? 'on' : ''}" data-skin="${i}"><canvas data-skinprev="${i}"></canvas><span>${n}</span></button>`).join('')}</div>`;
  }
  function paintSkins(root) { (root || document).querySelectorAll('canvas[data-skinprev]').forEach(cv => R.previewPlayer(cv, GUN(s.age), +cv.dataset.skinprev, J.colorOf(s, s.age))); }
  function pickSkin(i) {
    s.meta.skins[s.age] = i; save(); sfx('click');
    document.querySelectorAll('.skin').forEach(b => b.classList.toggle('on', +b.dataset.skin === i));
  }

  // Challenge-Boni und Zeitwerkstatt getrennt ausweisen
  const fx = v => '×' + v.toFixed(2).replace('.', ',');
  function bonusLine(st) {
    const ch = [], ws = [];
    if (st.chDmg > 1) ch.push(fx(st.chDmg) + ' Schaden'); if (st.chGold > 1) ch.push(fx(st.chGold) + ' Gold'); if (st.chRange > 1) ch.push(fx(st.chRange) + ' Reichweite');
    if (st.wsRange > 1) ws.push(fx(st.wsRange) + ' Reichweite'); if (st.wsDmg > 1) ws.push(fx(st.wsDmg) + ' Schaden'); if (st.wsGold > 1) ws.push(fx(st.wsGold) + ' Gold');
    const sh = [], tr = [];
    if (st.shDmg > 1) sh.push(fx(st.shDmg) + ' Schaden'); if (st.shRange > 1) sh.push(fx(st.shRange) + ' Reichweite'); if (st.shGold > 1) sh.push(fx(st.shGold) + ' Gold');
    if (st.trDmg > 1) tr.push(fx(st.trDmg) + ' Schaden'); if (st.trRange > 1) tr.push(fx(st.trRange) + ' Reichweite'); if (st.trGold > 1) tr.push(fx(st.trGold) + ' Gold');
    const rows = [ch.length && '🏆 Challenges: ' + ch.join(', '), ws.length && '💠 Zeitwerkstatt: ' + ws.join(', '), sh.length && '⛩️ Schreine: ' + sh.join(', '), tr.length && '🏋️ Training: ' + tr.join(', ')].filter(Boolean);
    return rows.length ? `<div class="bonus-line">${rows.join('<br>')}</div>` : '';
  }

  // ---------- Zeitsprung & Zeitwerkstatt ----------
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  function renderJump() {
    const pv = J.jumpPreview(s), m = s.meta;
    let h = `<div class="card sp-card"><div class="muted">Zeitsplitter</div><div class="sp-big">💠 ${J.fmtNum(m.sp)}</div>
      <div class="muted small">${m.jumps ? `Zeitsprünge: ${m.jumps} · insgesamt verdient: ${J.fmtNum(m.earned)}` : 'Noch kein Zeitsprung. Splitter gibt es nur durch einen Zeitsprung.'}</div></div>`;
    h += `<div class="card"><b>Zeitsprung jetzt: +${J.fmtNum(pv.n)} 💠</b>
      <div class="muted">Rekord in diesem Lauf: ${J.fmtKm(pv.km)}${pv.win ? ` · inkl. ${pv.win} Bonus für die ersten 1.000 km` : ''}. Nächster Splitter bei ${J.fmtKm(pv.nextKm)}.</div>
      <div class="keep"><div><b>Verlierst du</b><ul><li>Gold &amp; Ressourcen</li><li>Zeitalter &amp; Kanonen-Upgrades</li><li>Arbeiter &amp; Werkzeug</li><li>Munition &amp; Schreine</li><li>Hindernisse heilen</li></ul></div>
      <div><b>Behältst du</b><ul><li>Zeitsplitter &amp; Zeitwerkstatt</li><li>Challenge-Boni</li><li>Trainings-Boni</li><li>Bestwerte &amp; Statistik</li></ul></div></div>
      <button class="btn jump" data-jumphold ${pv.can && phase === 'idle' && !chal ? '' : 'disabled'}><i></i><span>⏳ Gedrückt halten: Zeitsprung</span></button>
      <div class="muted small" style="margin-top:6px">Dein Schütze steigt in eine Rakete und fliegt zurück an den Anfang der Zeit. Du startest wieder in der Steinzeit. Je weiter du kommst, desto mehr Splitter, aber mit abnehmendem Zuwachs.</div></div>`;
    h += '<h4 class="sub">Zeitwerkstatt (dauerhaft)</h4>';
    let br = '';
    J.wsList(s).forEach(x => {
      if (x.w.br !== br) { br = x.w.br; h += `<div class="muted small" style="margin:10px 2px 4px;font-weight:600">${esc(br)}</div>`; }
      const dots = Array.from({ length: x.w.max }, (_, i) => `<i class="${i < x.lv ? 'on' : ''}"></i>`).join('');
      h += `<div class="card upg ws ${x.maxed ? 'done' : ''}"><div class="info"><div class="name">${x.w.icon} ${esc(x.w.name)}<span class="lv" title="Stufe ${x.lv}/${x.w.max}">${dots}</span></div>
        <div class="muted">${x.lv ? 'Jetzt: ' + esc(x.now) : ''}${x.lv && x.next ? ' · ' : ''}${x.next ? 'Nächste Stufe: ' + esc(x.next) : ' (voll ausgebaut)'}</div></div>
        ${x.maxed ? '<span>✅</span>' : `<button class="btn spb" data-ws="${x.w.id}" ${x.cost <= m.sp ? '' : 'disabled'}>💠 ${J.fmtNum(x.cost)}</button>`}</div>`;
    });
    $('#tab-jump').innerHTML = h;
  }
  // Zeitriss: große Animation, sobald im Lauf ein Zeitsprung möglich wird
  function startRift(first) {
    if (phase === 'jump' || phase === 'win') return;
    if (onCanvas()) { view.riftFx = { t: 0, n: J.jumpPreview(s).n, first }; view.shake = 0.5; }
    [0, 0.25, 0.5, 1.2, 1.6].forEach((d, k) => setTimeout(() => sfx(k < 3 ? 'bad' : k === 3 ? 'up' : 'perfect'), d * 1000));
    setTimeout(() => toast('💠 Die Zeit bekommt Risse … ' + (first ? 'Neuer Bereich: <b>Zeitsprung</b>' : '<b>Zeitsprung</b> ist wieder möglich')), onCanvas() ? 4200 : 0);
    renderHud();
  }
  // Zeitsprung als Show: Rakete landet, der Schütze steigt ein, Countdown, Start, sie verschwindet als Punkt am Himmel
  const JT = { land: 1.2, door: 1.5, walk: 2.6, climb: 3.2, count: 4.3, fly: 6.9, flash: 7.4, done: 8.2 };
  function doJump() {
    if (phase !== 'idle' || chal || !J.jumpPreview(s).can) return;
    if (stageView !== 'cannon') setStageView('cannon');
    phase = 'jump'; phaseT = 0; view.bar = null; view.riftFx = null; updateFire(); zoom = 1;
    view.rocket = { t: 0, rx: Math.min(view.W - 40, view.x0 + 70), said: {} };
    sfx('boost');
  }
  function jumpStep() {
    const r0 = view.rocket; if (!r0) return;
    const t = r0.t = phaseT, gy = view.groundY, say = (k, f) => { if (!r0.said[k]) { r0.said[k] = 1; f(); } };
    if (t < JT.land) { if (Math.random() < 0.8) { const y = gy - 90 * (1 - Math.min(1, t / JT.land)) ** 2 * 3; view.parts.push({ x: r0.rx + (Math.random() - 0.5) * 8, y: y + 8, vx: (Math.random() - 0.5) * 40, vy: 80 + Math.random() * 60, r: 3 + Math.random() * 3, life: 0.5, col: Math.random() < 0.5 ? '#ffb347' : 'rgba(200,200,200,0.6)', dust: Math.random() < 0.5 }); } }
    else say('landed', () => { view.shake = 0.4; burst(r0.rx, gy - 4, '#c9a46a', 18); sfx('hit'); });
    if (t > JT.door) say('door', () => sfx('click'));
    if (t > JT.climb) say('in', () => { sfx('click'); floatText(r0.rx, gy - 150, 'Einsteigen!', '#7ff6ff', 16); });
    [3, 2, 1].forEach((n, k) => { if (t > JT.climb + 0.15 + k * 0.33) say('c' + n, () => { sfx('tap'); }); }); // großer Countdown zeichnet render.js
    if (t > JT.count) {
      say('go', () => { sfx('up'); view.shake = 0.8; for (let k = 0; k < 16; k++) view.parts.push({ x: r0.rx + (Math.random() - 0.5) * 50, y: gy - 6, vx: (Math.random() - 0.5) * 160, vy: -10 - Math.random() * 40, r: 8 + Math.random() * 10, life: 1.6, col: 'rgba(225,225,225,0.6)', dust: true }); });
      const p = R.rocketPos(view, r0);
      if (p.s > 0.08 && Math.random() < 0.95) view.parts.push({ x: p.x + (Math.random() - 0.5) * 6 * p.s, y: p.y + 30 * p.s, vx: (Math.random() - 0.5) * 30, vy: 20, r: (3 + Math.random() * 4) * Math.max(0.3, p.s), life: 0.9, col: Math.random() < 0.35 ? '#ffb347' : 'rgba(230,230,230,0.55)', dust: true });
    }
    if (t > JT.fly) say('dot', () => sfx('star'));
    if (t > JT.flash) say('flash', () => { const fxEl = $('#jumpFx'); fxEl.hidden = true; void fxEl.offsetWidth; fxEl.hidden = false; sfx('up'); });
    if (t < JT.done) return;
    view.rocket = null;
    const r = J.rebirth(s); if (!r) { phase = 'idle'; updateFire(); return; }
    s = r.s;
    for (const k in obsYs) delete obsYs[k]; for (const k in hitMap) delete hitMap[k];
    view.record = 0; view.lastLand = null; view.trail = []; view.events = []; view.stars = []; zoom = 1;
    phase = 'idle'; resAge = -1;
    setAngle(s.angle || 45); setPower(s.power || 100); syncObstacles(); spawnStars(); computePreview(); updateFire(); save();
    setTimeout(() => { $('#jumpFx').hidden = true; }, 1200);
    document.querySelector('[data-tab=jump]').click();
    modal(`<h2>💠 Zeitsprung geglückt!</h2><p>Du startest in der <b>${esc(J.AGES[s.age].name)}</b> und hast <b>${J.fmtNum(r.got)} Zeitsplitter</b> mitgebracht (Rekord ${J.fmtKm(r.km)}).</p>
      <p class="muted">Gib sie in der Zeitwerkstatt aus. Die Upgrades dort bleiben für immer.</p><button class="btn" data-close style="width:100%">Zur Zeitwerkstatt</button>`);
  }
  // Gedrückt halten (1 s), damit niemand aus Versehen springt
  let holdT = null;
  function holdStart(b) { b.classList.add('hold'); clearTimeout(holdT); holdT = setTimeout(() => { b.classList.remove('hold'); doJump(); }, 1000); }
  function holdEnd() { clearTimeout(holdT); document.querySelectorAll('.btn.jump.hold').forEach(b => b.classList.remove('hold')); }
  $('#tab-jump').addEventListener('pointerdown', e => { const b = e.target.closest('[data-jumphold]'); if (b && !b.disabled) { e.preventDefault(); holdStart(b); } });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => $('#tab-jump').addEventListener(ev, holdEnd));
  $('#tab-jump').addEventListener('keydown', e => { const b = e.target.closest('[data-jumphold]'); if (b && !b.disabled && (e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); e.stopPropagation(); holdStart(b); } });
  $('#tab-jump').addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') holdEnd(); });

  // ---------- Ressourcen-Ansicht im Spielfenster: alle Ressourcen als kleine Kacheln auf einer Seite ----------
  let stageView = 'cannon', resAge = -1;
  const ICONS = makeResRenderer(document.createElement('canvas'), J); // nur für Symbol-Bilder
  const tiles = [];
  function buildResGrid() {
    resAge = s.age;
    $('#resGrid').innerHTML = J.MATS.map((m, i) => { const av = s.age >= m.age; return `<div class="rtile ${av ? '' : 'off'}" data-i="${i}">
      <canvas class="rtc" data-i="${i}" aria-label="${esc(m.place)} – antippen zum Abbauen"></canvas>
      <div class="rt-head"><span>${ic(i)} ${esc(m.name)}</span><b data-cnt="${i}">${J.fmtNum(s.mats[m.id])}</b></div>
      ${av ? `<div class="rt-sub muted small" data-sub="${i}"></div><div class="rt-btns"><button class="btn small" data-ract="worker" data-i="${i}"></button><button class="btn small sec" data-ract="tool" data-i="${i}"></button></div><button class="btn small trade" data-trade="${i}" hidden>⇄ Tauschen</button>` : `<div class="muted small">ab ${esc(J.AGES[m.age].name)}</div>`}</div>`; }).join('');
    tiles.length = 0;
    document.querySelectorAll('#resGrid .rtc').forEach(cv => { const rr = makeResRenderer(cv, J, { compact: true }); rr.resize(); tiles.push(rr); });
    updateResGrid(true);
  }
  function updateResGrid(force) {
    if (resAge !== s.age) return buildResGrid();
    J.MATS.forEach((m, i) => {
      const el = document.querySelector(`[data-cnt="${i}"]`); if (el) el.textContent = J.fmtNum(s.mats[m.id]);
      if (s.age < m.age) return;
      const inf = J.resInfo(s, i), r = s.res[i];
      const sub = document.querySelector(`[data-sub="${i}"]`); if (sub) sub.textContent = r.wk ? '👷 ' + r.wk + ' · ' + J.fmtNum(inf.perMin) + '/min' : 'nur Klicken';
      const w = document.querySelector(`[data-ract="worker"][data-i="${i}"]`), t = document.querySelector(`[data-ract="tool"][data-i="${i}"]`);
      const wh = `👷 ${COIN()} ${J.fmtNum(inf.workCost)}`, th = `🔨 ${COIN()} ${J.fmtNum(inf.toolCost)}`;
      if (w) { if (force || w.dataset.c !== wh) { w.innerHTML = wh; w.dataset.c = wh; } w.disabled = s.gold < inf.workCost; w.title = 'Arbeiter einstellen (' + r.wk + ')'; }
      const tr = document.querySelector(`[data-trade="${i}"]`); if (tr) { tr.hidden = !J.canTrade(s, i); tr.disabled = !J.neededMats(s).some(id => s.mats[m.id] >= J.tradeRate(i, J.MATS.findIndex(x => x.id === id))); }
      if (t) { if (force || t.dataset.c !== th) { t.innerHTML = th; t.dataset.c = th; } t.disabled = s.gold < inf.toolCost; t.title = 'Werkzeug Stufe ' + (r.tool + 1); }
    });
  }
  // Tausch-Dialog: alles von einer alten Ressource in eine der aktuell gebrauchten
  function showTrade(i) {
    const m = J.MATS[i], have = s.mats[m.id];
    const opts = J.neededMats(s).map(id => { const j = J.MATS.findIndex(x => x.id === id), rate = J.tradeRate(i, j), n = Math.floor(have / rate);
      return `<button class="btn" data-dotrade="${i}:${j}" ${n ? '' : 'disabled'} style="width:100%;margin-top:6px">${ic(i)} ${J.fmtNum(Math.ceil(n * rate))} → ${ic(j)} ${J.fmtNum(n)} ${esc(J.MATS[j].name)}</button>
        <div class="muted small">Kurs: ${String(rate.toFixed(1)).replace('.', ',')} ${esc(m.name)} = 1 ${esc(J.MATS[j].name)}</div>`; }).join('');
    modal(`<h2>⇄ ${esc(m.name)} tauschen</h2><p class="muted">${esc(m.name)} brauchst du in der ${esc(J.AGES[s.age].name)} nicht mehr. Tausche deinen Vorrat (${J.fmtNum(have)}) gegen eine Ressource, die du jetzt brauchst. Der Händler behält die Hälfte als Gebühr.</p>${opts}<button class="btn sec" data-close style="width:100%;margin-top:10px">Abbrechen</button>`);
  }
  // ---------- Farm-Welt: säen, gießen, ernten, verkaufen; Beete, Sorten und Bots kaufen ----------
  let farmR = null, animR = null, farmSig = '';
  const CROP_IC = { weizen: '🌾', kartoffel: '🥔', mais: '🌽', tomate: '🍅', kuerbis: '🎃', erdbeere: '🍓', blume: '🌻', traube: '🍇', gold: '✨', stern: '🌟', milch: '🥛', wolle: '🧶', trueffel: '🍄', ei: '🥚', kaese: '🧀', angora: '🧶', daunen: '🪶', alpaka: '🧣', honig: '🍯' };
  const PEN_IC = { feld: '🌾', kuh: '🐄', schaf: '🐑', schwein: '🐖', huhn: '🐔', ziege: '🐐', kaninchen: '🐇', ente: '🦆', alpaka: '🦙', biene: '🐝' }, FOOD_IC = { heu: '🌾', abfall: '🍎', koerner: '🌽', moehren: '🥕', zucker: '🌼' };
  const aFirst = an => (an.fem ? 'Erste ' : 'Erstes ') + an.one, aMore = an => 'Noch ' + (an.fem ? 'eine ' : 'ein ') + an.one;
  const farmSub = () => (s.farm && s.farm.sub) || 'feld';
  function setFarmSub(v) { J.farmOf(s); if (v !== 'feld' && !J.animalOpen(s, v)) { const an = J.animalOf(v); toast('🔒 ' + PEN_IC[v] + ' <b>' + esc(an.name) + '</b> gibt es ab der ' + esc(J.AGES[an.minAge].name) + '.'); sfx('bad'); return; } s.farm.sub = v; farmSig = ''; (v === 'feld' ? farmR : animR).resize(); $('#farmCv').setAttribute('aria-label', v === 'feld' ? 'Farm – Beete antippen' : J.animalOf(v).name + ' – Tiere antippen'); renderFarmTabs(); renderFarm(); sfx('click');
    if (v !== 'feld' && !J.penOf(s, v).list.length && !(s.farm.tipA || {})[v]) { (s.farm.tipA = s.farm.tipA || {})[v] = 1; const an = J.animalOf(v); toast(PEN_IC[v] + ' <b>' + an.name + '</b>: Tippe das Feld mit „+“ an, um ' + (an.fem ? 'deine erste ' : 'dein erstes ') + an.one + ' zu kaufen. Dann füttern (' + J.FOOD_NAME[an.food] + '), tränken, warten und dann „' + an.verb + '“.'); } }
  function renderFarmTabs() {
    const el = $('#farmTabs'); if (!el) return; const cur = farmSub();
    const n = id => id === 'feld' ? J.farmTodo(s).filter(x => !x.k.startsWith('a-')).length : J.penTodo(s, id).length;
    const h = ['feld', ...J.ANIMALS.map(a => a.id)].map(id => `<button class="${id === cur ? 'on' : ''}" data-fsub="${id}" ${id !== 'feld' && !J.animalOpen(s, id) ? 'style="opacity:.5"' : ''}>${id !== 'feld' && !J.animalOpen(s, id) ? '🔒' : PEN_IC[id]} ${id === 'feld' ? 'Felder' : esc(J.animalOf(id).name)}${n(id) ? `<span class="tab-badge">${n(id)}</span>` : ''}</button>`).join('');
    if (h !== el.dataset.h) { el.innerHTML = h; el.dataset.h = h; const on = el.querySelector('.on'); if (on) el.scrollLeft = Math.max(0, on.offsetLeft - el.clientWidth / 2 + on.offsetWidth / 2); }
  }
  function openFarm() {
    J.farmOf(s);
    if (!farmR) {
      $('#farmView').innerHTML = `<div class="farm-tabs" id="farmTabs"></div><canvas id="farmCv" class="farm-cv" aria-label="Farm – Beete antippen"></canvas><div class="farm-ui" id="farmUi"></div>`;
      farmR = makeFarmRenderer($('#farmCv')); animR = makeAnimalRenderer($('#farmCv'));
      $('#farmTabs').addEventListener('click', e => { const b = e.target.closest('[data-fsub]'); if (b) setFarmSub(b.dataset.fsub); });
      $('#farmCv').addEventListener('pointerdown', farmTap);
      $('#farmUi').addEventListener('click', farmClick);
    }
    farmR.resize(); animR.resize(); farmSig = ''; renderFarmTabs(); renderFarm();
    if (!s.farm.sold && !s.farm.tip) { s.farm.tip = 1; toast('🌾 Willkommen auf der Farm! Tippe ein Beet an: <b>säen</b>, dann <b>gießen</b>, später <b>ernten</b>. Wachsende Beete antippen lässt sie schneller wachsen. Die Ernte verkaufst du unten für Gold.'); }
  }
  function farmTap(e) {
    if (farmSub() !== 'feld') return penTap(e);
    const r = e.currentTarget.getBoundingClientRect(), i = farmR.slotAt(e.clientX - r.left, e.clientY - r.top), f = s.farm;
    if (i < 0) return;
    if (i >= f.plots.length) { if (i === f.plots.length) { if (s.age < J.plotAge(i)) { toast('🔒 Dieses Beet gibt es erst ab der ' + esc(J.AGES[J.plotAge(i)].name)); return; } if (J.buyPlot(s)) { sfx('buy'); toast('Neues Beet angelegt (' + f.plots.length + '/' + J.FARM_MAX + ')'); save(); renderFarm(); } else toast('Ein neues Beet kostet ' + COIN() + ' ' + J.fmtNum(J.plotCost(s))); } return; }
    const res = J.farmAct(s, i);
    if (!res) return;
    if (res.err === 'seed') { toast('Kein Saatgut für ' + CROP_IC[f.sel] + ' ' + esc(J.cropOf(f.sel).name) + '. Kauf unten neues.'); sfx('bad'); return; }
    if (res.act === 'wait') { const p = f.plots[i], cr = J.cropOf(p.crop); toast(CROP_IC[p.crop] + ' ' + esc(cr.name) + ' wächst noch ' + Math.ceil(cr.time - p.t) + ' s'); return; }
    farmR.act(i, res.act, res.crop, res.crop ? J.cropOf(res.crop).name : ''); sfx(res.act === 'harvest' ? 'star' : 'tap'); if (res.act !== 'tend') renderFarm();
  }
  function penTap(e) {
    const pen = farmSub(), an = J.animalOf(pen), r = e.currentTarget.getBoundingClientRect(), i = animR.slotAt(e.clientX - r.left, e.clientY - r.top), L = J.penOf(s, pen).list;
    if (i < 0) return;
    if (i >= L.length) { if (i === L.length) { if (J.buyAnimal(s, pen)) { sfx('up'); toast(PEN_IC[pen] + ' Neues Tier: ' + esc(an.one) + ' (' + L.length + '/' + J.PEN_MAX + ')'); save(); farmSig = ''; renderFarm(); renderHud(); } else toast(PEN_IC[pen] + ' ' + esc(an.one) + ' kostet ' + COIN() + ' ' + J.fmtNum(J.animalCost(s, pen))); } return; }
    const res = J.animalAct(s, pen, i); if (!res) return;
    if (res.err === 'feed') { toast('Kein ' + esc(J.feedName(res.food, res.k)) + ' mehr. Kauf unten neues Futter.'); sfx('bad'); return; }
    animR.act(i, res.act, pen, an); sfx(res.act === 'collect' ? 'star' : 'tap'); if (res.act !== 'pet') { farmSig = ''; renderFarm(); }
  }
  function renderPen(pen) {
    const f = s.farm, an = J.animalOf(pen), L = J.penOf(s, pen).list, fs = J.feedState(s), food = an.food, val = J.grainValue(s);
    const todo = J.penTodo(s, pen);
    let h = todo.length ? `<div class="farm-todo"><b>Zu tun</b>${todo.map(x => `<div>${x.icon} ${esc(x.txt)}</div>`).join('')}</div>` : '';
    h += `<div class="muted small" style="margin:0 2px 6px">${PEN_IC[pen]} ${esc(an.name)} ${L.length}/${J.PEN_MAX} · fressen ${esc(J.FOOD_NAME[food])} · ${esc(an.verb)} bringt ${CROP_IC[an.prod]} ${esc(an.pName)} (${COIN()} ${J.fmtNum(Math.max(1, J.goodSell(s, an.prod)))}). Tippe ein Tier an: füttern, tränken, streicheln (schneller), dann „${esc(an.verb)}“.</div>`;
    const open = J.FEED_TIER.map((x, k) => k).filter(k => fs.open[J.feedId(food, k)]);
    h += `<div class="farm-row">${open.map(k => `<button class="ammo-chip ${fs.sel[food] === k ? 'on' : ''}" data-ffood="${food}" data-k="${k}" title="Füttern mit ${esc(J.feedName(food, k))}">${FOOD_IC[food]}${'★'.repeat(k)} ${esc(J.feedName(food, k))} <span>${fs.stock[J.feedId(food, k)] || 0}</span></button>`).join('')}<span class="muted small">Futter wählen</span></div>`;
    const inv = Object.keys(f.grain).filter(k => f.grain[k] > 0).map(k => CROP_IC[k] + ' ' + f.grain[k]).join(' · ');
    h += `<div class="card farm-store"><div class="info"><b>Lager</b> <span class="muted">${inv || 'noch leer'}</span></div><button class="btn ready-sell" data-fsell ${val >= 1 ? '' : 'disabled'}>Verkaufen ${COIN()} ${J.fmtNum(val)}</button></div>`;
    const k = fs.sel[food], fc = J.feedCost(s, food, k), T = J.animalTime(s, an, J.FEED_TIER[k].sp);
    h += `<div class="card upg"><div class="ammo-ic">${FOOD_IC[food]}</div><div class="info"><div class="name">Futter: ${esc(J.feedName(food, k))}</div><div class="muted">${esc(an.one)} braucht damit ${fmtDur(T)} bis zum ${esc(an.verb)}</div></div>
      <div class="col-btns"><button class="btn" data-fbuyfeed="${food}" data-k="${k}" data-n="1" ${s.gold >= fc ? '' : 'disabled'}>${J.FEED_PACK}× ${COIN()} ${J.fmtNum(fc)}</button><button class="btn sec" data-fbuyfeed="${food}" data-k="${k}" data-n="4" ${s.gold >= fc * 4 ? '' : 'disabled'}>${J.FEED_PACK * 4}× ${COIN()} ${J.fmtNum(fc * 4)}</button></div></div>`;
    if (L.length < J.PEN_MAX) { const ac = J.animalCost(s, pen); h += `<div class="card upg"><div class="ammo-ic">${PEN_IC[pen]}</div><div class="info"><div class="name">${esc(L.length ? aMore(an) : aFirst(an))} <span class="muted">· ${L.length}/${J.PEN_MAX}</span></div><div class="muted">Jedes weitere Tier wird teurer.</div></div><button class="btn" data-fanimal="${pen}" ${s.gold >= ac ? '' : 'disabled'}>${COIN()} ${J.fmtNum(ac)}</button></div>`; }
    h += `<h4 class="sub">Besseres Futter (${esc(J.FOOD_NAME[food])})</h4>`;
    J.FEED_TIER.forEach((ft, q) => {
      if (fs.open[J.feedId(food, q)]) return; const uc = J.feedUnlockCost(s, food, q);
      h += `<div class="card upg"><div class="ammo-ic">${FOOD_IC[food]}</div><div class="info"><div class="name">${esc(J.feedName(food, q))} <span class="muted">${'★'.repeat(q)}</span></div><div class="muted">${esc(an.one)}: ${fmtDur(J.animalTime(s, an, ft.sp))} statt ${fmtDur(J.animalTime(s, an, 1))} · Portion ${COIN()} ${J.fmtNum(J.feedCost(s, food, q) / J.FEED_PACK)}</div></div><button class="btn" data-funlock="${food}" data-k="${q}" ${s.gold >= uc ? '' : 'disabled'}>${COIN()} ${J.fmtNum(uc)}</button></div>`;
    });
    h += `<h4 class="sub">Bots für ${esc(an.name)} (arbeiten nur in diesem Stall)</h4>`;
    J.ABOTS.forEach(bd => {
      const lv = J.aBotLv(s, pen, bd.id), bc = J.aBotCost(s, pen, bd.id);
      h += `<div class="card upg"><div class="ammo-ic">🤖</div><div class="info"><div class="name">${esc(bd.name)} ${PEN_IC[pen]} <span class="muted">· ${lv ? 'Stufe ' + lv : 'nicht gekauft'}</span></div><div class="muted">${esc(bd.desc.replace('{verb}', an.verb))}${lv ? ', alle ' + (3 / lv).toFixed(1).replace('.', ',') + ' s' : ''}</div></div>
        ${lv >= 5 ? '<span>✅</span>' : `<button class="btn" data-fabot="${bd.id}" data-pen="${pen}" ${s.gold >= bc ? '' : 'disabled'}>${lv ? 'Schneller' : 'Kaufen'} ${COIN()} ${J.fmtNum(bc)}</button>`}</div>`;
    });
    h += `<div class="muted small" style="margin:8px 2px">Tiere gehören wie die Felder zu diesem Lauf. Sie produzieren auch, wenn das Spiel zu ist, Bots arbeiten nur bei geöffnetem Spiel.</div>`;
    $('#farmUi').innerHTML = h;
  }
  const fmtDur = sec => sec >= 60 ? Math.floor(sec / 60) + ' min' + (Math.round(sec % 60) ? ' ' + Math.round(sec % 60) + ' s' : '') : Math.round(sec) + ' s';
  function farmClick(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const f = s.farm, d = b.dataset;
    if (d.fsel) { f.sel = d.fsel; sfx('click'); }
    else if (d.ffood) { J.feedState(s).sel[d.ffood] = +d.k; sfx('click'); }
    else if (d.fbuyfeed) { if (J.buyFeed(s, d.fbuyfeed, +d.k, +d.n || 1)) sfx('buy'); }
    else if (d.funlock) { if (J.unlockFeed(s, d.funlock, +d.k)) { sfx('up'); toast(FOOD_IC[d.funlock] + ' Neues Futter: <b>' + esc(J.feedName(d.funlock, +d.k)) + '</b>. Die Tiere sind damit schneller fertig.'); } }
    else if (d.fanimal) { if (J.buyAnimal(s, d.fanimal)) { sfx('up'); toast(PEN_IC[d.fanimal] + ' Neues Tier: ' + esc(J.animalOf(d.fanimal).one)); } }
    else if (d.fabot) { if (J.buyABot(s, d.pen, d.fabot)) { sfx('up'); const bd = J.ABOTS.find(x => x.id === d.fabot); toast('🤖 ' + esc(bd.name) + ' ' + PEN_IC[d.pen] + ' Stufe ' + J.aBotLv(s, d.pen, d.fabot)); } }
    else if (d.fsell != null) { const g = J.farmSell(s); if (g) { sfx('perfect'); (farmSub() === 'feld' ? farmR : animR).money('+' + J.fmtNum(g) + ' Gold'); toast('Ernte verkauft: ' + COIN() + ' +' + J.fmtNum(g)); } }
    else if (d.fseed) { if (J.buySeeds(s, d.fseed, +d.n || 1)) sfx('buy'); }
    else if (d.fplot != null) { if (J.buyPlot(s)) sfx('buy'); }
    else if (d.fcrop) { if (J.buyCrop(s, d.fcrop)) { sfx('up'); toast('Neue Sorte: ' + CROP_IC[d.fcrop] + ' <b>' + esc(J.cropOf(d.fcrop).name) + '</b>'); } }
    else if (d.ffert != null) { if (J.buyFert(s)) { sfx('up'); toast('🧪 Dünger Stufe ' + f.fert + ': Pflanzen wachsen ' + Math.round((J.growSpeed(s) - 1) * 100) + ' % schneller'); } }
    else if (d.fbot) { if (J.buyBot(s, d.fbot)) { sfx('up'); const bd = J.BOTS.find(x => x.id === d.fbot); toast('🤖 ' + esc(bd.name) + ' Stufe ' + f.bots[d.fbot]); } }
    save(); farmSig = ''; renderFarm(); renderHud();
  }
  // Roter Hinweis am Farm-Tab, wenn dort etwas zu tun ist (Nico)
  let farmBadgeT = 0, farmBadgeTxt = null;
  function updateFarmBadge(dt) {
    farmBadgeT -= dt; if (farmBadgeT > 0) return; farmBadgeT = 0.5;
    const todo = J.farmTodo(s), el = $('#farmBadge'); if (!el) return;
    const txt = todo.length ? String(todo.length) : '';
    if (txt === farmBadgeTxt) return; farmBadgeTxt = txt;
    el.hidden = !todo.length; el.textContent = txt; el.title = todo.map(x => x.txt).join(', ');
    if (stageView === 'farm') { renderFarmTabs(); renderFarm(); }
  }
  function renderFarm() {
    const f = s.farm; if (!f || !farmR) return;
    const val = J.grainValue(s), sig = JSON.stringify([farmSub(), J.farmTodo(s).map(x => x.txt).join(), f.sel, f.seeds, f.grain, f.crops, f.bots, f.plots.length, f.fert, f.fs, f.pens && Object.values(f.pens).map(p => [p.list.length, p.bots]), Math.floor(s.gold)]);
    if (sig === farmSig) return; farmSig = sig;
    if (farmSub() !== 'feld') return renderPen(farmSub());
    const mine = J.CROPS.filter(c => f.crops[c.id]);
    const todo = J.farmTodo(s);
    let h = todo.length ? `<div class="farm-todo"><b>Zu tun</b>${todo.map(x => `<div>${x.icon} ${esc(x.txt)}</div>`).join('')}</div>` : '';
    h += `<div class="farm-row">${mine.map(c => `<button class="ammo-chip ${f.sel === c.id ? 'on' : ''}" data-fsel="${c.id}" title="Säen: ${esc(c.name)}">${CROP_IC[c.id]} <span>${f.seeds[c.id] || 0}</span></button>`).join('')}<span class="muted small">Saatgut zum Säen wählen</span></div>`;
    const inv = Object.keys(f.grain).filter(k => f.grain[k] > 0).map(k => CROP_IC[k] + ' ' + f.grain[k]).join(' · ');
    h += `<div class="card farm-store"><div class="info"><b>Lager</b> <span class="muted">${inv || 'noch leer'}</span></div><button class="btn ready-sell" data-fsell ${val >= 1 ? '' : 'disabled'}>Verkaufen ${COIN()} ${J.fmtNum(val)}</button></div>`;
    const cr = J.cropOf(f.sel), sc = J.seedCost(s, f.sel);
    h += `<div class="card upg"><div class="ammo-ic">${CROP_IC[f.sel]}</div><div class="info"><div class="name">Saatgut: ${esc(cr.name)}</div><div class="muted">wächst ${Math.round(cr.time / J.growSpeed(s))} s · bringt je Beet ${COIN()} ${J.fmtNum(Math.max(1, J.sellPrice(s, f.sel)))}</div></div>
      <div class="col-btns"><button class="btn" data-fseed="${f.sel}" data-n="1" ${s.gold >= sc ? '' : 'disabled'}>${J.SEED_PACK}× ${COIN()} ${J.fmtNum(sc)}</button><button class="btn sec" data-fseed="${f.sel}" data-n="4" ${s.gold >= sc * 4 ? '' : 'disabled'}>${J.SEED_PACK * 4}× ${COIN()} ${J.fmtNum(sc * 4)}</button></div></div>`;
    if (f.plots.length < J.FARM_MAX) { const pc = J.plotCost(s), la = J.plotAge(f.plots.length), lock = s.age < la; h += `<div class="card upg"><div class="ammo-ic">🟫</div><div class="info"><div class="name">Neues Beet <span class="muted">· ${f.plots.length}/${J.FARM_MAX}</span></div><div class="muted">${lock ? '🔒 erst ab der ' + esc(J.AGES[la].name) : 'Mehr Beete, mehr Ernte. Jedes weitere Beet wird deutlich teurer.'}</div></div><button class="btn" data-fplot ${!lock && s.gold >= pc ? '' : 'disabled'}>${COIN()} ${J.fmtNum(pc)}</button></div>`; }
    { const fl = f.fert || 0, fc = J.fertCost(s);
      h += `<div class="card upg"><div class="ammo-ic">🧪</div><div class="info"><div class="name">Dünger <span class="muted">· ${fl ? 'Stufe ' + fl + '/' + J.FERT_MAX : 'nicht gekauft'}</span></div><div class="muted">Saat wächst schneller: ${fl ? '+' + Math.round(fl * 30) + ' %' : 'normal'}${fl < J.FERT_MAX ? ', nächste Stufe +' + Math.round((fl + 1) * 30) + ' %' : ''}</div></div>
        ${fl >= J.FERT_MAX ? '<span>✅</span>' : `<button class="btn" data-ffert ${s.gold >= fc ? '' : 'disabled'}>${COIN()} ${J.fmtNum(fc)}</button>`}</div>`; }
    h += '<h4 class="sub">Sorten</h4>';
    J.CROPS.forEach(c => {
      if (f.crops[c.id]) return; const cc = J.cropCost(s, c.id);
      h += `<div class="card upg"><div class="ammo-ic">${CROP_IC[c.id]}</div><div class="info"><div class="name">${esc(c.name)}</div><div class="muted">wächst ${Math.round(c.time / J.growSpeed(s))} s · bringt je Beet ${COIN()} ${J.fmtNum(Math.max(1, J.sellPrice(s, c.id)))}</div></div><button class="btn" data-fcrop="${c.id}" ${s.gold >= cc ? '' : 'disabled'}>${COIN()} ${J.fmtNum(cc)}</button></div>`;
    });
    h += '<h4 class="sub">Bots</h4>';
    J.BOTS.forEach(bd => {
      const lv = f.bots[bd.id] || 0, bc = J.botCost(s, bd.id);
      h += `<div class="card upg"><div class="ammo-ic">🤖</div><div class="info"><div class="name">${esc(bd.name)} <span class="muted">· ${lv ? 'Stufe ' + lv : 'nicht gekauft'}</span></div><div class="muted">${esc(bd.desc)}${lv ? ', alle ' + (3 / lv).toFixed(1).replace('.', ',') + ' s' : ''}</div></div>
        ${lv >= 5 ? '<span>✅</span>' : `<button class="btn" data-fbot="${bd.id}" ${s.gold >= bc ? '' : 'disabled'}>${lv ? 'Schneller' : 'Kaufen'} ${COIN()} ${J.fmtNum(bc)}</button>`}</div>`;
    });
    h += `<div class="muted small" style="margin:8px 2px">Die Farm gehört zu diesem Lauf und beginnt nach einem Zeitsprung von vorn. Pflanzen wachsen auch, wenn das Spiel zu ist, Bots arbeiten nur bei geöffnetem Spiel.</div>`;
    $('#farmUi').innerHTML = h;
  }
  const onCanvas = () => stageView === 'cannon' || stageView === 'train';
  function setStageView(v) {
    if (v === 'train' && stageView !== 'train' && phase !== 'idle') { toast('Erst den Schuss abwarten'); return; }
    if (stageView === 'train' && v !== 'train') { if (phase === 'aim') { phase = 'idle'; view.bar = null; updateFire(); } if (chal && chal.train) endChallenge(); }
    stageView = v;
    document.querySelectorAll('.viewsw button').forEach(b => b.classList.toggle('on', b.dataset.view === v));
    $('#cannonView').hidden = !onCanvas(); $('#resView').hidden = v !== 'res'; $('#farmView').hidden = v !== 'farm';
    if (onCanvas()) layout();
    if (v === 'train') startTraining();
    if (v === 'res') { if (resAge !== s.age || !tiles.length) buildResGrid(); tiles.forEach(t => t.resize()); updateResGrid(true); }
    if (v === 'farm') openFarm();
  }
  function drawResStage(dt) {
    tiles.forEach((rr, i) => { const r = s.res[i]; rr.draw({ i, t: view.time, dt, wk: r.wk, tool: r.tool, p: r.p, count: s.mats[J.MATS[i].id], avail: s.age >= J.MATS[i].age, lockName: J.AGES[J.MATS[i].age].name, cycle: J.P.cycle }); });
  }
  $('#resGrid').addEventListener('pointerdown', e => {
    const cv = e.target.closest('.rtc'); if (!cv) return;
    const i = +cv.dataset.i; if (s.age < J.MATS[i].age) return;
    const n = J.tap(s, i); tiles[i].tap(i, n); sfx(n ? 'star' : 'tap'); updateResGrid();
  });
  $('#resGrid').addEventListener('click', e => {
    const tb = e.target.closest('button[data-trade]'); if (tb && !tb.disabled) return showTrade(+tb.dataset.trade);
    const b = e.target.closest('button[data-ract]'); if (!b || b.disabled) return;
    if (J.resAction(s, +b.dataset.i, b.dataset.ract)) { sfx('buy'); save(); updateResGrid(); }
  });
  document.querySelectorAll('.viewsw button').forEach(b => b.addEventListener('click', () => setStageView(b.dataset.view)));
  $('#mats').addEventListener('click', e => { const p = e.target.closest('[data-mat]'); if (!p) return; setStageView('res'); const t = document.querySelector(`.rtile[data-i="${p.dataset.mat}"]`); if (t) t.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });

  function renderChal() {
    let h = '';
    if (window.ESMini) { // Minispiele (Runde 9)
      h += '<h4 class="sub" style="margin-top:2px">🎮 Minispiele</h4><div class="muted small" style="margin:-2px 2px 8px">Kurze Spiele zwischendurch. Geschafft gibt es Gold und dauerhaft +1 % Schaden, Reichweite oder Gold (zufällig). Danach kurz Pause.</div>';
      h += '<div class="mg-grid">' + ESMini.GAMES.map(g => { const cd = mgCool(g.id);
        return `<button class="mg-tile" data-mg="${g.id}" ${cd ? 'disabled' : ''} title="${esc(g.desc)}"><span class="mg-ic">${g.icon}</span><b>${esc(g.name)}</b><small>${cd ? '⏳ ' + Math.ceil(cd / 60) + ' min' : 'Spielen'}</small></button>`; }).join('') + '</div>';
      h += '<h4 class="sub">⚔️ Duell zu zweit</h4><div class="muted small" style="margin:-2px 2px 8px">Spielt abwechselnd am selben Gerät gegeneinander.</div><div class="mg-grid">' + DUELS.map(d => `<button class="mg-tile" data-duel="${d.id}" ${phase === 'idle' ? '' : 'disabled'} title="${esc(d.desc)}"><span class="mg-ic">${d.icon}</span><b>${esc(d.name)}</b><small>Starten</small></button>`).join('') + '</div>';
      h += '<h4 class="sub">🏆 Challenges</h4>';
    }
    h += '<div class="muted" style="margin-bottom:8px">Challenges kannst du jederzeit spielen. Jede bringt einen dauerhaften Bonus und ist danach abgeschlossen.</div>';
    J.CHALLENGES.forEach(c => {
      const done = !!s.ch[c.id], open = s.age >= c.minAge;
      h += `<div class="card upg ${done ? 'done-soft' : ''}"><div class="info"><div class="name">${done ? '✅ ' : ''}${esc(c.name)}</div>
        <div class="muted">${esc(c.desc)}</div><div class="costs"><span class="cost">Bonus: ${J.bonusText(c.bonus)}</span>${open ? '' : `<span class="cost miss">ab ${esc(J.AGES[c.minAge].name)}</span>`}</div></div>
        ${done ? '<span class="cost ok">Geschafft ✓</span>' : `<button class="btn" data-chal="${c.id}" ${open && phase === 'idle' && (!chal || chal.train) ? '' : 'disabled'}>Starten</button>`}</div>`;
    });
    $('#tab-chal').innerHTML = h;
  }

  // ---------- Bestenliste (auf diesem Gerät) ----------
  function scoreEntry() { return { name: s.name || 'Ich', jumps: s.meta.jumps, dist: s.record, ups: s.st.ups, win: s.st.winShots || null, perfect: s.st.perfect, ch: Object.keys(s.ch).length, parts: s.st.parts, age: s.age }; }
  function updateScore() {
    if (!s.name) return;
    const all = store(SCORES) || {};
    all[s.name] = scoreEntry(); store(SCORES, all);
  }
  const CATS = [
    { key: 'dist', name: 'Weiteste Distanz', fmt: v => J.fmtKm(v), desc: true },
    { key: 'ups', name: 'Meiste Upgrades', fmt: v => J.fmtNum(v), desc: true },
    { key: 'win', name: 'Wenigste Schüsse bis 1.000 km', fmt: v => J.fmtNum(v) + ' Schüsse', desc: false },
    { key: 'perfect', name: 'Meiste perfekte Schüsse', fmt: v => J.fmtNum(v), desc: true },
    { key: 'parts', name: 'Meiste zerstörte Hindernis-Teile', fmt: v => J.fmtNum(v), desc: true },
    { key: 'jumps', name: 'Meiste Zeitsprünge', fmt: v => J.fmtNum(v), desc: true },
    { key: 'ch', name: 'Meiste Challenges', fmt: v => v + '/' + J.CHALLENGES.length, desc: true },
  ];
  function renderScores() {
    let h = `<div class="card"><label class="muted" for="pname">Dein Name in der Bestenliste</label>
      <div class="row" style="margin-top:4px"><input id="pname" class="inp" maxlength="20" value="${esc(s.name || '')}" placeholder="Name eingeben"><button class="btn" data-pname>Speichern</button></div>
      <div class="muted small" style="margin-top:6px">Die Bestenliste liegt vorerst nur auf diesem Gerät. Jeder Spielstand mit eigenem Namen bekommt einen Eintrag (Menü → Neuer Spieler).</div></div>`;
    const all = Object.values(store(SCORES) || {});
    if (s.name) { const me = all.find(e => e.name === s.name); if (me) Object.assign(me, scoreEntry()); else all.push(scoreEntry()); }
    if (!all.length) h += '<div class="card muted">Gib einen Namen ein, dann erscheinen deine Werte hier.</div>';
    CATS.forEach(c => {
      const rows = all.filter(e => e[c.key] != null && e[c.key] > 0).sort((a, b) => c.desc ? b[c.key] - a[c.key] : a[c.key] - b[c.key]).slice(0, 10);
      h += `<div class="card"><b>${c.name}</b>`;
      h += rows.length ? '<ol class="board">' + rows.map(e => `<li class="${e.name === s.name ? 'me' : ''}"><span>${esc(e.name)}</span><b>${c.fmt(e[c.key])}</b></li>`).join('') + '</ol>' : '<div class="muted small">Noch kein Eintrag.</div>';
      h += '</div>';
    });
    $('#tab-scores').innerHTML = h;
  }

  function renderAll() {
    renderHud(); updateBotBtn();
    if (tab === 'cannon') renderCannon(); else if (tab === 'chal') renderChal(); else if (tab === 'jump') renderJump(); else if (tab === 'shop') renderShop(); else renderScores();
    renderAmmoBar();
  }

  // ---------- Shop: Munition und Schreine ----------
  const pctTxt = v => '+' + (Math.round(v * 1000) / 10).toString().replace('.', ',') + ' %';
  function renderShop() {
    let h = '<h4 class="sub" style="margin-top:2px">Munition</h4><div class="muted small" style="margin:-2px 2px 8px">Lade sie unten im Spielfeld in die Kanone. Munition gilt für diesen Lauf.</div>';
    J.AMMO.filter(a => a.price).forEach(a => {
      const c = J.ammoCost(s, a.id), n = s.ammo[a.id] || 0;
      h += `<div class="card upg"><div class="ammo-ic">${a.icon}</div><div class="info"><div class="name">${esc(a.name)} <span class="muted">· Vorrat ${n}</span></div><div class="muted">${esc(J.ammoDesc(s, a.id))}</div></div>
        <button class="btn" data-ammo="${a.id}" ${s.gold >= c ? '' : 'disabled'}>${J.AMMO_PACK}× ${COIN()} ${J.fmtNum(c)}</button></div>`;
    });
    { // Schuss-Bot (Runde 9)
      const lv = J.gbotLv(s), max = lv >= J.GBOT_MAX, c = J.gbotCost(s);
      h += `<h4 class="sub">Schuss-Bot</h4><div class="card upg"><div class="ammo-ic">🤖</div><div class="info"><div class="name">Schuss-Bot${lv ? ' <span class="muted">· Stufe ' + lv + '/' + J.GBOT_MAX + '</span>' : ''}</div><div class="muted">${lv ? 'Lädt und löst die Kanone selbst im grünen Bereich aus, alle ' + fmtSec(J.gbotWait(s)) + '. Ein- und ausschalten mit 🤖 oben im Spielfeld.' : 'Lädt und löst die Kanone selbst aus. Anfangs langsam (alle ' + fmtSec(J.gbotWait(s, 1)) + '), mit jeder Stufe schneller.'}${lv && !max ? ' Nächste Stufe: alle ' + fmtSec(J.gbotWait(s, lv + 1)) + '.' : ''}</div></div>
        ${max ? '<span class="muted small">max.</span>' : `<button class="btn" data-gbot ${s.gold >= c ? '' : 'disabled'}>${lv ? 'Upgrade' : 'Kaufen'} ${COIN()} ${J.fmtNum(c)}</button>`}</div>`;
    }
    { // Skins (Runde 10): nur Aussehen, mit Gold
      const ag = J.AGES[s.age], e = (J.skinMeta(s).colors[s.age]) || { own: {}, sel: '' };
      h += `<h4 class="sub">Skins</h4><div class="muted small" style="margin:-2px 2px 8px">Nur Aussehen, kein Bonus. Bleiben auch nach dem Zeitsprung. Gekaufte Skins kostenlos wechseln.</div>`;
      h += `<div class="card skinbox"><div class="name">👕 Kleidung · ${esc(ag.name)}</div><div class="skin-grid">` + J.OUTFIT_COLS.map(o => { const own = e.own[o.id], on = e.sel === o.id, c = J.colorCost(s, o.id);
        return `<button class="skin-it ${on ? 'on' : ''}" data-color="${o.id}" ${own || s.gold >= c ? '' : 'disabled'}><canvas data-colcv="${o.id}" width="52" height="64"></canvas><span>${esc(o.name)}</span><small>${on ? '✓ an' : own ? 'anziehen' : COIN() + ' ' + J.fmtNum(c)}</small></button>`; }).join('') + `</div></div>`;
      const b = J.skinMeta(s).balls;
      h += `<div class="card skinbox"><div class="name">⚫ Kugel-Skins <span class="muted">· für die normale Kugel</span></div><div class="skin-grid">` + J.BALL_SKINS.map(o => { const own = b.own[o.id], on = b.sel === o.id, c = J.ballCost(s, o.id);
        return `<button class="skin-it ${on ? 'on' : ''}" data-bskin="${o.id}" ${own || s.gold >= c ? '' : 'disabled'}><canvas data-ballcv="${o.id}" width="52" height="52"></canvas><span>${esc(o.name)}</span><small>${on ? '✓ an' : own ? 'wählen' : COIN() + ' ' + J.fmtNum(c)}</small></button>`; }).join('') + `</div></div>`;
    }
    const sum = J.shrineSum(s), own = s.shrines.length;
    h += `<h4 class="sub">Schreine</h4><div class="card shrine-sum"><b>⛩️ ${own} ${own === 1 ? 'Schrein' : 'Schreine'} aufgestellt</b><div class="muted">${own ? J.SHRINE.filter(d => sum[d.k] > 0).map(d => d.icon + ' ' + pctTxt(sum[d.k]) + ' ' + d.txt.replace('% ', '')).join(' · ') : 'Schreine verbessern deine Kanone dauerhaft für diesen Lauf. Jeder weitere wird teurer.'}</div></div>`;
    J.shrineOffers(s).forEach((o, i) => {
      const d = J.SHRINE.find(x => x.k === o.k), c = J.shrineCost(s, o);
      h += `<div class="card upg shrine"><canvas class="shrine-cv" data-shrinecv="${o.k}" width="88" height="88"></canvas><div class="info"><div class="name">${esc(d.name)}</div><div class="shrine-eff">${d.icon} ${esc(J.shrineText(o))}</div></div>
        <button class="btn" data-shrine="${i}" ${s.gold >= c ? '' : 'disabled'}>${COIN()} ${J.fmtNum(c)}</button></div>`;
    });
    h += `<button class="btn sec" data-reroll style="width:100%" ${s.gold >= J.rerollCost(s) ? '' : 'disabled'}>🎲 Neue Schreine anbieten · ${COIN()} ${J.fmtNum(J.rerollCost(s))}</button>`;
    $('#tab-shop').innerHTML = h;
    document.querySelectorAll('canvas[data-shrinecv]').forEach(cv => R.drawShrine(cv, cv.dataset.shrinecv, VIS(s.age)));
    document.querySelectorAll('canvas[data-colcv]').forEach(cv => R.previewPlayer(cv, GUN(s.age), s.meta.skins[s.age] || 0, J.OUTFIT_COLS.find(o => o.id === cv.dataset.colcv)));
    document.querySelectorAll('canvas[data-ballcv]').forEach(cv => R.previewBall(cv, cv.dataset.ballcv));
  }
  // Munitionsauswahl im Spielfeld (nur sichtbar, wenn Spezialmunition im Vorrat ist)
  function renderAmmoBar() {
    const el = $('#ammoBar'), have = J.AMMO.filter(a => !a.price || (s.ammo[a.id] || 0) > 0);
    const h = have.length > 1 ? have.map(a => `<button class="ammo-chip ${s.ammoSel === a.id ? 'on' : ''}" data-sel="${a.id}" title="${esc(a.name)}: ${esc(J.ammoDesc(s, a.id))}">${a.icon} <span>${a.price ? s.ammo[a.id] : '∞'}</span></button>`).join('') : '';
    if (h !== renderAmmoBar.h) { renderAmmoBar.h = h; el.innerHTML = h; el.hidden = !h; if (onCanvas()) layout(); }
  }
  $('#ammoBar').addEventListener('click', e => {
    const b = e.target.closest('[data-sel]'); if (!b) return;
    s.ammoSel = b.dataset.sel; sfx('click'); renderAmmoBar();
    const a = J.AMMO.find(x => x.id === s.ammoSel); if (a.price) toast(a.icon + ' <b>' + esc(a.name) + '</b> geladen: ' + esc(J.ammoDesc(s, a.id)));
  });

  // Leichte Aktualisierung ohne Neuaufbau
  let sig = '';
  function tickUI() {
    renderHud();
    if (stageView === 'res') updateResGrid();
    if (stageView === 'farm') renderFarm();
    let nsig = tab + '|' + phase + (chal ? 'c' : '');
    if (tab === 'cannon') nsig += J.CRAFTS.map(d => s.gold >= J.craftCost(s, d.id) ? 1 : 0).join('') + J.upgList(s).map(u => J.canAfford(s, u.cost) ? 1 : 0).join('') + J.canAgeUp(s) + Object.values(s.mats).join(',');
    if (tab === 'shop') nsig += J.AMMO.map(a => s.gold >= J.ammoCost(s, a.id) ? 1 : 0).join('') + J.shrineOffers(s).map(o => s.gold >= J.shrineCost(s, o) ? 1 : 0).join('') + s.shrines.length + '|' + (s.gold >= J.gbotCost(s) ? 1 : 0) + J.gbotLv(s) + '|' + J.OUTFIT_COLS.map(o => s.gold >= J.colorCost(s, o.id) ? 1 : 0).join('') + J.BALL_SKINS.map(o => s.gold >= J.ballCost(s, o.id) ? 1 : 0).join('');
    if (tab === 'chal' && window.ESMini) nsig += ESMini.GAMES.map(g => Math.ceil(mgCool(g.id) / 60)).join(',');
    if (tab === 'jump') nsig += s.meta.sp + '|' + J.jumpPreview(s).n + '|' + Math.round(s.runRec * 100);
    if (nsig !== sig && !(tab === 'jump' && document.querySelector('.btn.jump.hold'))) {
      sig = nsig;
      if (tab === 'cannon') renderCannon();
      else if (tab === 'chal') renderChal();
      else if (tab === 'jump') renderJump();
      else if (tab === 'shop') renderShop();
    }
  }

  function toast(t) { const el = $('#toast'); el.innerHTML = t; el.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('show'), 3200); }
  function modal(html) { $('#modalCard').innerHTML = html; $('#modal').hidden = false; }
  function closeModal() { $('#modal').hidden = true; }
  // ---------- Anleitung (Runde 9): Seiten blättern; beim ersten Start die Grundlagen, beim ersten Besuch eines Bereichs dessen Seite ----------
  const tutSeen = () => store('jushoot-tut') || {};
  function tutMark(id) { const o = tutSeen(); o[id] = 1; store('jushoot-tut', o); }
  function showTut(i, only) {
    if (!window.ESTut) return; const P = ESTut.pages, n = only ? 1 : P.length; i = Math.max(0, Math.min(P.length - 1, i)); const p = P[i]; tutMark(p.id);
    const dots = only ? '' : `<div class="tut-dots">${P.map((q, k) => `<button class="${k === i ? 'on' : ''}" data-tut="${k}" aria-label="${esc(q.title)}">${q.icon}</button>`).join('')}</div>`;
    modal(`<div class="tut"><div class="tut-ic">${p.icon}</div><h2>${esc(p.title)}</h2>${only ? '' : `<div class="muted small">Seite ${i + 1} von ${n}</div>`}<div class="tut-body">${p.body}</div>${dots}
      <div class="row tut-nav">${only ? `<button class="btn sec" data-tut="${i}" data-full>📖 Ganze Anleitung</button><button class="btn" data-close>Verstanden</button>`
        : `${i > 0 ? `<button class="btn sec" data-tut="${i - 1}">← Zurück</button>` : `<button class="btn sec" data-close>Überspringen</button>`}${i < n - 1 ? `<button class="btn" data-tut="${i + 1}">Weiter →</button>` : '<button class="btn" data-close>Los geht’s!</button>'}`}</div></div>`);
  }
  // Erster Besuch eines Bereichs: kurz die passende Seite zeigen (nicht mitten im Schuss oder in einer Show)
  function tutFirst(id) { if (!window.ESTut || tutSeen()[id] || !$('#modal').hidden || !(phase === 'idle' || phase === 'flight' || phase === 'land')) return; showTut(ESTut.find(id), true); }
  // ---------- Minispiele (Runde 9): Erfolg = Gold + dauerhaft +1 % (wie Training), dann 5 Minuten Pause je Spiel ----------
  const MG_COOL = 300;
  const mgCool = id => { const t = ((s.meta.mg || {})[id] || 0) + MG_COOL * 1000 - Date.now(); return t > 0 ? t / 1000 : 0; };
  function startMini(id) {
    const g = ESMini.GAMES.find(x => x.id === id); if (!g || mgCool(id)) return;
    modal(`<h2>${g.icon} ${esc(g.name)}</h2><div class="muted small" style="margin-bottom:8px">${esc(g.desc)}</div><div id="mgHost"></div><button class="btn sec" data-close style="width:100%;margin-top:8px">Abbrechen</button>`);
    const host = $('#mgHost');
    ESMini.play(id, host, (win, txt) => {
      if ($('#modal').hidden || !host.isConnected) return;
      s.meta.mg = s.meta.mg || {}; s.meta.mg[id] = Date.now();
      let h;
      if (win) { const k = J.trainReward(s), name = { dmg: 'Schaden', range: 'Reichweite', gold: 'Gold' }[k], gold = Math.round(J.goldUnit(s) * 8); s.gold += gold; sfx('perfect'); computePreview();
        h = `<h2>🎉 Geschafft!</h2><p>${esc(txt)}</p><p><b>+${J.fmtNum(gold)} Gold</b> und dauerhaft <b>+1 % ${name}</b>.</p>`; }
      else { const gold = Math.round(J.goldUnit(s) * 1.5); s.gold += gold; sfx('bad');
        h = `<h2>Knapp daneben</h2><p>${esc(txt)}</p><p>Trostpreis: <b>+${J.fmtNum(gold)} Gold</b>. In ${MG_COOL / 60} Minuten kannst du es nochmal versuchen.</p>`; }
      save(); sig = ''; renderAll();
      modal(h + '<button class="btn" data-close style="width:100%">Weiter</button>');
    });
  }

  // ---------- Lehrgang (Runde 10, Nico): spielbare Etappen in einem Übungs-Spielstand ----------
  const LS = () => (window.ESLesson ? ESLesson.STAGES : []);
  const lessonDone = () => +(store('jushoot-lesson') || 0);
  function goTab(t) { const b = document.querySelector('.tabs [data-tab="' + t + '"]'); if (b && tab !== t) b.click(); }
  function swapState(ns) { s = ns; for (const k in obsYs) delete obsYs[k]; for (const k in hitMap) delete hitMap[k]; resAge = -1; farmSig = ''; view.record = s.runRec || 0; view.lastLand = null; view.trail = []; zoom = 1; setAngle(s.angle || 45); setPower(s.power || 100); syncObstacles(); }
  function openLessonMenu() {
    const done = lessonDone();
    modal(`<div class="tut"><div class="tut-ic">🎓</div><h2>Lehrgang</h2><p class="muted small">Du spielst jede Etappe selbst, in einem Übungsspiel. Dein richtiger Spielstand bleibt unverändert.</p>
      <div class="lesson-list">${LS().map((st, k) => k <= done ? `<button class="btn ${k < done ? 'sec' : ''}" data-lstart="${k}">${k < done ? '✓' : '▶'} ${st.icon} Etappe ${k + 1}: ${esc(st.name)}</button>` : `<div class="lesson-lock">🔒 Etappe ${k + 1}: ???</div>`).join('')}</div>
      <div class="row" style="margin-top:8px"><button class="btn sec" data-menu="tut">📖 Text-Anleitung</button><button class="btn sec" data-close>Schließen</button></div></div>`);
  }
  function startLesson(k) {
    const st = LS()[k]; if (!st || lesson || (phase !== 'idle' && phase !== 'aim')) return;
    if (phase === 'aim') { phase = 'idle'; view.bar = null; }
    if (st.pages) return showLessonPage(0);
    if (chal) endChallenge();
    lesson = { k, i: -1, tc: {}, hlT: 0, bak: { s, view: stageView, tab, events: view.events, stars: view.stars, boxes: view.boxes } };
    view.events = []; view.stars = []; view.boxes = []; view.intro = null;
    swapState(fresh('Übung'));
    const T = lesson.T = { J, s: () => s, phase: () => phase, view: () => stageView, tab: () => tab, goTab, goView: v => { if (stageView !== v) setStageView(v); }, tutChal: k2 => tutChal(k2), tutDone: k2 => !!(lesson && lesson.tc[k2]) };
    st.setup && st.setup(T);
    if (stageView !== 'cannon') setStageView('cannon'); goTab('cannon');
    computePreview(); updateFire(); sig = ''; renderAll();
    modal(`<div class="tut"><div class="tut-ic">${st.icon}</div><h2>Etappe ${k + 1}: ${esc(st.name)}</h2><div class="muted small">ca. ${st.min} Minuten · ${st.steps.length} Schritte</div>
      ${st.video ? '<canvas class="lesson-video" id="lessonVid" width="340" height="200"></canvas>' : ''}<p>${st.intro}</p>
      <div class="row"><button class="btn sec" data-lquit>Abbrechen</button><button class="btn" data-lgo>Los geht’s!</button></div></div>`);
    if (st.video) ESLesson.playVideo($('#lessonVid'), st.video);
  }
  function lessonStep() {
    const st = LS()[lesson.k]; lesson.i++;
    if (lesson.i >= st.steps.length) return lessonComplete();
    const sp = st.steps[lesson.i]; sp.enter && sp.enter(lesson.T); sig = ''; renderAll(); renderCoach(); lesson.hlT = 0; lesson.scrolled = false;
  }
  function renderCoach() {
    const el = $('#coach'); if (!lesson || lesson.i < 0) { el.hidden = true; document.querySelectorAll('.tut-hl').forEach(x => x.classList.remove('tut-hl')); return; }
    const st = LS()[lesson.k], sp = st.steps[lesson.i];
    el.innerHTML = `<div class="coach-top"><span>🎓 Etappe ${lesson.k + 1} · Schritt ${lesson.i + 1}/${st.steps.length}</span><button class="coach-x" data-lquit aria-label="Lehrgang beenden">✕</button></div>
      <div class="coach-bar"><i style="width:${Math.round(lesson.i / st.steps.length * 100)}%"></i></div><div class="coach-txt">${sp.text}</div>${sp.manual ? '<button class="btn small" data-lnext>Weiter →</button>' : ''}`;
    el.hidden = false;
  }
  function lessonTick(dt) {
    if (!lesson || lesson.i < 0 || !$('#modal').hidden) return;
    const sp = LS()[lesson.k].steps[lesson.i]; if (!sp) return;
    sp.tick && sp.tick(lesson.T, dt);
    if ((lesson.hlT -= dt) <= 0) { lesson.hlT = 0.4; document.querySelectorAll('.tut-hl').forEach(x => x.classList.remove('tut-hl')); if (sp.hl) { const e = [...document.querySelectorAll(sp.hl)].find(x => x.offsetParent); if (e) { e.classList.add('tut-hl'); if (!lesson.scrolled) { lesson.scrolled = true; const r = e.getBoundingClientRect(); if (r.top < 120 || r.bottom > innerHeight - 10) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); } } } }
    if (!sp.manual && phase !== 'flight' && sp.check(lesson.T)) { sfx('perfect'); const c = $('#coach'); c.classList.remove('coach-ok'); void c.offsetWidth; c.classList.add('coach-ok'); lessonStep(); }
  }
  function lessonRestore() {
    const b = lesson.bak; lesson = null;
    if (chal) { chal = null; view.chal = null; $('#chalExit').hidden = true; }
    phase = 'idle'; view.ball = null; view.bar = null; view.flyers = []; shot = null;
    swapState(b.s); view.events = b.events || []; view.stars = b.stars || []; view.boxes = b.boxes || [];
    renderCoach(); setStageView(b.view); goTab(b.tab); computePreview(); updateFire(); sig = ''; renderAll();
  }
  function lessonComplete() {
    const k = lesson.k; lessonRestore(); lessonFinish(k);
  }
  function lessonFinish(k) {
    if (lessonDone() < k + 1) store('jushoot-lesson', k + 1);
    const nx = LS()[k + 1]; sfx('up');
    modal(`<div class="tut"><div class="tut-ic">🎉</div><h2>Etappe ${k + 1} geschafft!</h2>${nx ? `<p>Neu freigeschaltet: <b>${nx.icon} Etappe ${k + 2}: ${esc(nx.name)}</b></p>` : '<p><b>Lehrgang abgeschlossen!</b> Du kennst jetzt alles. Viel Spaß beim Weg zu 1.000 km!</p>'}
      <p class="muted small">Alle Etappen kannst du jederzeit unter ⚙️ → 🎓 Lehrgang wiederholen.</p>
      <div class="row">${nx ? `<button class="btn sec" data-close>Später</button><button class="btn" data-lstart="${k + 1}">Weiter zu Etappe ${k + 2}</button>` : '<button class="btn" data-close>Los geht’s!</button>'}</div></div>`);
  }
  // Übungs-Challenges der Etappe „Challenges“
  function tutChal(kind) {
    if (chal) { chal = null; view.chal = null; }
    if (stageView !== 'cannon') setStageView('cannon');
    const R = J.stats(s).range, names = { ground: 'Probe 1: Zielfeld', fly: 'Probe 2: Ballon', tower: 'Probe 3: Turm' };
    chal = { c: { id: 'tut-' + kind, type: kind, name: names[kind], tries: Infinity, move: 0 }, used: 0, tutc: kind, targets: null, ground: null };
    if (kind === 'ground') { chal.c.at = R * 0.62; chal.c.w = R * 0.07; chal.ground = { at: chal.c.at, w: chal.c.w, x: chal.c.at, move: 0, sp: 1, ph: 0 }; }
    if (kind === 'fly') { const x = R * 0.45, y = R * 0.17, r = R * 0.035; chal.c.targets = [[x, y]]; chal.c.r = r; chal.targets = [{ x, y, bx: x, by: y, kind: null, hi: null, r, hit: false, ph: 0 }]; }
    if (kind === 'tower') { const at = R * 0.5, u = at * 0.07, hp = J.stats(s).dmg * 0.9; const ps = [['block', 0, 0, 1.4, 1.4, -1], ['block', 0.2, 1.4, 1, 1, 0]].map(([kd, dx, y, w, h, on]) => ({ kind: kd, x: at + dx * u, y: y * u, w: w * u, h: h * u, on, mv: null, hp }));
      const o = { id: 'chal', age: s.age, vis: VIS(s.age), at, u, parts: ps, name: names.tower, end: Math.max(...ps.map(p => p.x + p.w)), top: Math.max(...ps.map(p => p.y + p.h)) };
      chal.tower = o; chal.hp = ps.map(p => p.hp); chal.hit = []; chal.ys = ps.map((p, i) => J.partLevel(o, chal.hp, i)); }
    view.chal = chal; view.lastLand = null; view.trail = []; zoom = 1; computePreview();
  }
  function tutChalLand(d) {
    const c = chal.c, k = chal.tutc, gx = chal.ground ? chal.ground.x : 0;
    const ok = k === 'ground' ? Math.abs(d - gx) <= c.w : k === 'tower' ? chal.hp.every(h => h <= 0) : chal.targets.every(t => t.hit);
    if (k === 'ground') floatText(toScreen(d, 0)[0], view.groundY - 70, ok ? 'Volltreffer!' : (d < gx ? 'Zu kurz' : 'Zu weit'), ok ? '#5ee07a' : '#ffb3aa', 16);
    if (ok) { sfx('up'); floatText(view.W / 2, view.groundY * 0.45, '✓ Probe geschafft!', '#5ee07a', 20); const L = lesson; setTimeout(() => { if (lesson !== L) return; if (L) L.tc[k] = true; chal = null; view.chal = null; computePreview(); }, 900); }
  }
  // Etappe „Überblick“: Seiten mit kleinen Bildern
  function showLessonPage(i) {
    const P = ESLesson.PAGES, p = P[i], k = LS().findIndex(x => x.pages);
    modal(`<div class="tut"><canvas class="lesson-pic" data-lpic="${p.pic}" width="300" height="130"></canvas><h2>${esc(p.title)}</h2><div class="muted small">Seite ${i + 1} von ${P.length}</div><div class="tut-body"><p>${p.body}</p></div>
      <div class="tut-dots">${P.map((q, j) => `<button class="${j === i ? 'on' : ''}" data-lpage="${j}" aria-label="${esc(q.title)}">${j + 1}</button>`).join('')}</div>
      <div class="row tut-nav">${i > 0 ? `<button class="btn sec" data-lpage="${i - 1}">← Zurück</button>` : '<button class="btn sec" data-close>Schließen</button>'}${i < P.length - 1 ? `<button class="btn" data-lpage="${i + 1}">Weiter →</button>` : `<button class="btn" data-lfin="${k}">Fertig!</button>`}</div></div>`);
    drawLessonPic($('.lesson-pic'), p.pic);
  }
  function drawLessonPic(cv, pic) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, sub = (fn, x, y, w, h) => { const t = document.createElement('canvas'); t.width = w * 2; t.height = h * 2; fn(t); c.drawImage(t, x, y, w, h); };
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a2a4a'); g.addColorStop(1, '#5a3a2a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const big = (t, x, y, sz, col) => { c.font = `800 ${sz}px Fredoka, system-ui, sans-serif`; c.fillStyle = col || '#ffd23f'; c.fillText(t, x, y); };
    if (pic === 'goal') { big('1.000 km', W / 2, H / 2 - 8, 40); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.setLineDash([4, 6]); c.lineWidth = 3; c.beginPath(); c.moveTo(20, H - 20); c.quadraticCurveTo(W / 2, -30, W - 20, H - 20); c.stroke(); c.setLineDash([]); big('🏁', W - 24, H - 34, 26); big('💥', 26, H - 30, 22); }
    else if (pic === 'ages') [0, 3, 7, 12].forEach((a, q) => { sub(t => R.previewPlayer(t, J.AGES[a].gun, 0), 12 + q * 72, 6, 62, 72); c.font = '700 11px Fredoka, sans-serif'; c.fillStyle = '#fff'; c.fillText(J.AGES[a].name, 43 + q * 72, 98); c.fillText(q < 3 ? '→' : '', 79 + q * 72, 40); });
    else if (pic === 'cannon') { big('⬆️', 50, 50, 34); ['🔩 Rohr', '⚙️ Form', '🧶 Lunte', '🔭 Visier'].forEach((t, q) => { c.font = '700 14px Fredoka, sans-serif'; c.fillStyle = '#fff'; c.fillText(t, 110 + (q % 2) * 110, 40 + Math.floor(q / 2) * 44); }); c.font = '600 12px Fredoka, sans-serif'; c.fillStyle = '#ffd23f'; c.fillText('Schusskraft · Wucht · Zielhilfe · Glück', W / 2, H - 16); }
    else if (pic === 'res') { const n = 4; for (let q = 0; q < n; q++) { c.fillStyle = 'rgba(255,255,255,0.1)'; c.fillRect(14 + q * 70, 18, 62, 80); { const im = new Image(), xx = 25 + q * 70; im.onload = () => c.drawImage(im, xx, 30, 40, 40); im.src = ICONS.iconURL(q); } c.font = '700 11px Fredoka, sans-serif'; c.fillStyle = '#fff'; c.fillText(J.MATS[q].name, 45 + q * 70, 86); } big('👷 ⛏️', W / 2, H - 14, 16, '#fff'); }
    else if (pic === 'shop') { ['std', 'melone', 'planet', 'disko'].forEach((id, q) => sub(t => R.previewBall(t, id), 12 + q * 50, 20, 44, 44)); sub(t => R.drawShrine(t, J.SHRINE[0].k, 0), 220, 14, 70, 70); big('🏹 💣 🤖', W / 2, H - 22, 20, '#fff'); }
    else if (pic === 'farm') big('🌱 💧 🌾 🐔 🐄', W / 2, H / 2, 30, '#fff');
    else if (pic === 'chal') big('🏆 🏋️ 🎮 ⚔️', W / 2, H / 2, 32, '#fff');
    else if (pic === 'jump') { big('💠', W / 2, H / 2 - 6, 50); c.font = '700 13px Fredoka, sans-serif'; c.fillStyle = '#fff'; c.fillText('Zeitsplitter → Zeitwerkstatt', W / 2, H - 16); }
    else big('🌪️ 🐦 🎁 ⭐', W / 2, H / 2, 32, '#fff');
  }

  // ---------- Werkbank (Runde 10): Gold bezahlen, Minispiel, bei Erfolg Teil eine Stufe höher (bei Misserfolg halbes Gold zurück) ----------
  function startCraft(id) {
    const d = J.CRAFTS.find(x => x.id === id), cost = J.craftCost(s, id); if (!d || !J.payCraft(s, id)) return;
    save(); sfx('click');
    modal(`<h2>🔨 ${esc(d.name)}</h2><div class="muted small" style="margin-bottom:8px">${esc(d.game)}</div><div id="mgHost"></div><button class="btn sec" data-close style="width:100%;margin-top:8px">Abbrechen (Hälfte zurück)</button>`);
    let fin = false;
    const refund = () => { if (fin) return; fin = true; s.gold += Math.round(cost / 2); save(); sig = ''; renderAll(); };
    const obs = new MutationObserver(() => { if ($('#modal').hidden) { obs.disconnect(); refund(); } }); obs.observe($('#modal'), { attributes: true, attributeFilter: ['hidden'] });
    const host = $('#mgHost');
    ESMini.play('c_' + id, host, win => {
      if ($('#modal').hidden || fin || !host.isConnected) return; obs.disconnect(); fin = true;
      let h;
      if (win) { J.craftDone(s, id); const lv = J.craftLv(s, id); sfx('perfect'); computePreview(); view.craftFx = { id, t: 0 };
        h = `<h2>🔧 Angebaut!</h2><p><b>${esc(d.name)}</b> ist jetzt Stufe ${lv}.</p><p>Dauerhaft <b>+${Math.round(d.per * lv * 100)} % ${esc(d.txt)}</b>. Schau dir deine Kanone an!</p>`; }
      else { s.gold += Math.round(cost / 2); sfx('bad'); h = `<h2>Nicht ganz geschafft</h2><p>Das Teil ist leider nichts geworden. Du bekommst <b>${COIN()} ${J.fmtNum(Math.round(cost / 2))}</b> zurück.</p>`; }
      save(); sig = ''; renderAll();
      modal(h + '<button class="btn" data-close style="width:100%">Weiter</button>');
    });
  }

  // Aufstieg als kleine Show: Kanone verwandelt sich, Lichtstrahlen, Feuerwerk, großer Titel – danach die Info
  function doAgeUp() {
    if (phase !== 'idle' || !J.ageUp(s)) return;
    const a = J.AGES[s.age];
    if (s.freeUpg) { const n = s.freeUpg; setTimeout(() => toast('🎁 ' + n + ' offene Upgrades geschenkt'), 2600); } s.freeUpg = 0;
    if (chal) endChallenge();
    if (stageView !== 'cannon') setStageView('cannon');
    phase = 'ageup'; phaseT = 0; updateFire(); zoom = 1;
    view.ageFx = { t: 0, from: s.age - 1, to: s.age, name: a.name, cannon: a.cannon, rockets: [], next: 0 };
    view.events = []; view.stars = []; view.preview = []; view.trail = []; view.lastLand = null;
    save(); sig = ''; renderAll();
    [0, 0.15, 0.3, 0.5].forEach((d, k) => setTimeout(() => sfx(k === 3 ? 'up' : 'perfect'), d * 1000));
  }
  function ageFxStep(dt) {
    const f = view.ageFx; f.t += dt;
    if (f.t > 1.1 && !f.boom) { f.boom = true; view.shake = 0.6; sfx('up'); burst(view.x0, view.groundY - 30, '#ffffff', 30); burst(view.x0, view.groundY - 30, '#ffd23f', 30); }
    f.next -= dt;
    if (f.t > 1.0 && f.t < 4.2 && f.next <= 0) { // Raketen starten
      f.next = 0.18 + Math.random() * 0.2;
      f.rockets.push({ x: view.W * (0.15 + Math.random() * 0.75), y: view.groundY, vy: -(view.groundY * (1.3 + Math.random() * 0.5)), ty: view.groundY * (0.15 + Math.random() * 0.35), col: ['#ff5ab4', '#ffd23f', '#5ee07a', '#4be3ff', '#ff8a3d', '#b58cff'][Math.floor(Math.random() * 6)] });
      sfx('boost');
    }
    f.rockets.forEach(r => { r.y += r.vy * dt; if (Math.random() < 0.6) view.parts.push({ x: r.x, y: r.y, vx: 0, vy: 20, r: 1.5, life: 0.3, col: '#ffe9a0', dust: true });
      if (r.y <= r.ty && !r.done) { r.done = true; sfx('star');
        for (let k = 0; k < 42; k++) { const ang = k / 42 * Math.PI * 2, sp = 90 + Math.random() * 110; view.parts.push({ x: r.x, y: r.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 40, r: 2 + Math.random() * 1.5, life: 1 + Math.random() * 0.6, col: k % 5 ? r.col : '#fff', spark: true }); } } });
    f.rockets = f.rockets.filter(r => !r.done);
    if (f.t > 5) {
      view.ageFx = null; phase = 'idle'; updateFire();
      syncObstacles(); spawnEvent(); spawnStars(); computePreview(); sig = ''; renderAll();
      modal(`<h2>🎉 ${esc(f.name)}!</h2><p>Deine Kanone ist jetzt ein <b>${esc(f.cannon)}</b>. Wähle, wer in diesem Zeitalter schießt:</p>${skinPicker()}
        <p class="muted">Neue Ressource: ${icOf(J.MATS[s.age + 1])} ${esc(J.MATS[s.age + 1].name)} (${esc(J.MATS[s.age + 1].place)}). Die Zielhilfe beginnt wieder bei Stufe 0. Unterwegs triffst du jetzt auf: ${esc(J.AGES[s.age].flyer)}.</p>
        <button class="btn" data-close style="width:100%">Weiter</button>`); paintSkins($('#modalCard'));
    }
  }

  // Große Siegesshow bei 1.000 km: Riesenfeuerwerk, Flugzeug schreibt in den Himmel, Schütze mit Krone auf dem Podest, jubelnde Menge, Konfettikanonen
  function startWinShow() {
    if (phase !== 'idle' && phase !== 'land') return showWin();
    if (stageView !== 'cannon') setStageView('cannon');
    phase = 'win'; phaseT = 0; view.bar = null; updateFire(); closeModal();
    view.winFx = { t: 0, rockets: [], next: 0, conf: [], stats: { shots: s.st.winShots || s.shots, perfect: s.st.perfect || 0, jumps: s.meta.jumps || 0, ages: J.AGES.length }, parade: J.AGES.map((a, i) => ({ gun: a.gun, name: a.name, skin: s.meta.skins[i] || 0, tint: J.colorOf(s, i) })) };
    [0, 0.2, 0.4, 0.7].forEach((d, k) => setTimeout(() => sfx(k === 3 ? 'up' : 'perfect'), d * 1000));
  }
  function winFxStep(dt) {
    const f = view.winFx; f.t += dt; f.next -= dt;
    const cols = ['#ff5ab4', '#ffd23f', '#5ee07a', '#4be3ff', '#ff8a3d', '#b58cff', '#ffffff'];
    if (f.t < 22.5 && f.next <= 0) {
      f.next = 0.07 + Math.random() * 0.14;
      f.rockets.push({ x: view.W * (0.08 + Math.random() * 0.84), y: view.groundY, vy: -(view.groundY * (1.4 + Math.random() * 0.6)), ty: view.groundY * (0.08 + Math.random() * 0.4), col: cols[Math.floor(Math.random() * 6)], big: Math.random() < 0.3, shape: f.t > 4 ? ['ring', 'heart', 'star', 'double', 'palm', 'burst'][Math.floor(Math.random() * 6)] : 'burst' });
      if (Math.random() < 0.4) sfx('boost');
    }
    f.rockets.forEach(r => { r.y += r.vy * dt; if (Math.random() < 0.7) view.parts.push({ x: r.x, y: r.y, vx: 0, vy: 20, r: 1.5, life: 0.3, col: '#ffe9a0', dust: true });
      if (r.y <= r.ty && !r.done) { r.done = true; if (Math.random() < 0.5) sfx('star');
        const n = r.big ? 90 : 60, base = (r.big ? 140 : 100), col2 = cols[(cols.indexOf(r.col) + 2) % 7];
        for (let k = 0; k < n; k++) { const ang = k / n * Math.PI * 2; let vx, vy, life = 1.1 + Math.random() * 0.7, col = k % 4 ? r.col : '#fff';
          if (r.shape === 'heart') { const hx = 16 * Math.pow(Math.sin(ang), 3), hy = -(13 * Math.cos(ang) - 5 * Math.cos(2 * ang) - 2 * Math.cos(3 * ang) - Math.cos(4 * ang)); vx = hx * base / 14; vy = hy * base / 14; col = k % 3 ? '#ff5ab4' : '#fff'; }
          else if (r.shape === 'star') { const rr = (k % 2 ? 0.45 : 1) * base * 1.3, a2 = Math.floor(k / 2) / (n / 2) * Math.PI * 2 + (k % 2) * Math.PI / (n / 2); vx = Math.cos(a2) * rr; vy = Math.sin(a2) * rr; col = '#ffd23f'; }
          else if (r.shape === 'ring') { vx = Math.cos(ang) * base * 1.3; vy = Math.sin(ang) * base * 1.3; life = 1.4; }
          else if (r.shape === 'double') { const inner = k % 2; vx = Math.cos(ang) * base * (inner ? 0.6 : 1.4); vy = Math.sin(ang) * base * (inner ? 0.6 : 1.4); col = inner ? col2 : r.col; }
          else if (r.shape === 'palm') { const arm = k % 8, a2 = arm / 8 * Math.PI * 2, sp = base * (0.4 + (k / n) * 1.2); vx = Math.cos(a2) * sp; vy = Math.sin(a2) * sp - 30; col = k % 2 ? '#ffb347' : '#fff3b0'; life = 1.6; }
          else { const sp = base + Math.random() * 110; vx = Math.cos(ang) * sp; vy = Math.sin(ang) * sp - 40; }
          view.parts.push({ x: r.x, y: r.y, vx, vy, r: 2 + Math.random() * 1.6, life, col, spark: true }); } } });
    f.rockets = f.rockets.filter(r => !r.done);
    if (f.conf.length < 140 && f.t > 0.5) for (let k = 0; k < 3; k++) f.conf.push({ x: Math.random() * view.W, y: -10, vx: (Math.random() - 0.5) * 40, vy: 50 + Math.random() * 70, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, col: cols[Math.floor(Math.random() * 7)], w: 4 + Math.random() * 4 });
    f.conf.forEach(p => { p.x += (p.vx + Math.sin(f.t * 3 + p.rot) * 30) * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.y > view.H + 10) { p.y = -10; p.x = Math.random() * view.W; } });
    if (f.t > 4.2 && !f.boom) { f.boom = true; sfx('up'); view.shake = 0.5; }
    // Siegerehrung: Podest mit Schütze, jubelnde Menge, Konfettikanonen schießen auf ihn
    const W = view.W, gy = view.groundY, S = Math.max(1.3, Math.min(2.2, Math.min(W * 1.1, gy) / 200)), podH = 42 * S;
    const G = f.geo = { S, cx: W / 2, base: gy, podW: 66 * S, podH, top: gy - podH, cannons: f.geo ? f.geo.cannons : null };
    const head = { x: G.cx, y: G.top - 50 * S }, off = Math.min(W * 0.36, 150 * S);
    if (!G.cannons) G.cannons = [-1, 1].map(sd => ({ sd, kick: 0 }));
    G.cannons.forEach(cn => { cn.x = G.cx + cn.sd * off; cn.y = gy - 14 * S; cn.ang = Math.atan2(head.y - cn.y, head.x - cn.x); cn.kick = Math.max(0, (cn.kick || 0) - dt * 3); });
    f.blast = f.blast || [];
    if (f.t > 4.9 && f.t < 11.5 && (f.nextCan = (f.nextCan || 0) - dt) <= 0) {
      f.nextCan = 0.55; const cn = G.cannons[(f.canI = (f.canI || 0) + 1) % 2]; cn.kick = 1; sfx('boost');
      const mx = cn.x + Math.cos(cn.ang) * 24 * S, my = cn.y + Math.sin(cn.ang) * 24 * S, dist = Math.hypot(head.x - mx, head.y - my), g = 260 * S;
      for (let q = 0; q < 34; q++) { const sp = (dist / 0.75) * (0.75 + Math.random() * 0.5), a = cn.ang + (Math.random() - 0.5) * 0.45 + 0.18 * cn.sd;
        const ax = Math.cos(a) * sp, ay = Math.sin(a) * sp; f.blast.push({ x: mx, y: my, vx: ax, vy: ay, g, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 16, col: cols[Math.floor(Math.random() * 7)], w: (3 + Math.random() * 3) * S * 0.7, life: 2.2 }); }
    }
    f.blast.forEach(p => { p.vx *= Math.pow(0.35, dt); p.vy = p.vy * Math.pow(0.35, dt) + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life -= dt; });
    f.blast = f.blast.filter(p => p.life > 0 && p.y < view.H + 20);
    if (f.t > 12.4 && !f.parSfx) { f.parSfx = true; sfx('up'); }
    if (f.t > 18.2 && !f.troSfx) { f.troSfx = true; sfx('perfect'); setTimeout(() => sfx('up'), 300); view.shake = 0.4; }
    if (f.t > 24) endWinShow();
  }
  function endWinShow() { if (phase !== 'win') return; view.winFx = null; phase = 'idle'; view.ball = null; view.flyers = []; shot = null; spawnStars(); updateFire(); computePreview(); showWin(); }
  function showWin() {
    modal(`<h2>🏆 Durchgespielt!</h2><p>Du hast <b>${J.fmtKm(J.P.goal)}</b> weit geschossen, nach ${J.fmtNum(s.shots)} Schüssen.</p>
      <p class="muted">Du kannst weiterspielen und deine Werte in der Bestenliste verbessern. Ein Zeitsprung bringt jetzt ${s.meta.winBonus ? '' : J.P.spWin + ' Bonus-Splitter extra, insgesamt '}${J.fmtNum(J.jumpPreview(s).n)} 💠.</p><button class="btn" data-close style="width:100%">Weiter</button>`);
  }

  function showMenu() {
    modal(`<h2>Menü</h2>
      <div class="row"><button class="btn sec" data-menu="sound">Ton: ${sound ? 'an' : 'aus'}</button></div>
      ${DEV ? `<h3 style="margin:14px 0 4px">Testmodus (nur in der Entwickler-Version)</h3>
      <div class="muted">Zum schnellen Durchprobieren aller Zeitalter.</div>
      <div class="row"><button class="btn sec" data-menu="rich">+ Gold &amp; Teile</button><button class="btn sec" data-menu="break">Nächstes Hindernis zerstören</button><button class="btn sec" data-menu="skip">Zeitalter abschließen</button></div>
      <h3 style="margin:14px 0 4px">Entwickler</h3>
      <div class="dev-grid">
        <label>Zeitalter springen <select id="devAge">${J.AGES.map((a, i) => `<option value="${i}" ${i === s.age ? 'selected' : ''}>${i + 1}. ${a.name}</option>`).join('')}</select></label>
        <label>Ereignis auslösen <select id="devEvent"><option value="">– wählen –</option>${EVENTS.map(e => `<option value="${e.type}">${e.icon} ${e.name}</option>`).join('')}</select></label>
        <label>Hintergrund-Szene <select id="devBg"><option value="">– wählen –</option>${(R.bgList(VIS(s.age)) || []).map(k => `<option value="${k}">${k}</option>`).join('')}</select></label>
      </div>
      <div class="row">
        <button class="btn sec" data-menu="gold10">Gold ×10</button><button class="btn sec" data-menu="mats">+100 alle Teile</button><button class="btn sec" data-menu="hour">+1 Stunde Arbeiter</button>
        <button class="btn sec" data-menu="chAll">Alle Challenges geschafft</button><button class="btn sec" data-menu="chReset">Challenges zurücksetzen</button><button class="btn sec" data-menu="obsReset">Hindernisse des Zeitalters heilen</button>
        <button class="btn sec" data-menu="winshow">Siegesshow ansehen</button><button class="btn sec" data-menu="sp50">+50 Zeitsplitter</button><button class="btn sec" data-menu="wsReset">Zeitwerkstatt zurücksetzen</button>
      </div>
      <div class="dev-toggles">
        ${[['hitbox', 'Trefferzonen anzeigen'], ['fullPreview', 'Ganze Flugbahn zeigen'], ['autoPerfect', 'Immer perfekt auslösen'], ['slowmo', 'Zeitlupe'], ['noEvents', 'Keine Ereignisse'], ['info', 'Debug-Infos']].map(([k, t]) => `<label><input type="checkbox" data-dev="${k}" ${dev[k] ? 'checked' : ''}> ${t}</label>`).join('')}
      </div>` : ''}
      <h3 style="margin:14px 0 4px">Hilfe</h3>
      <div class="row"><button class="btn sec" data-menu="lesson">🎓 Lehrgang</button><button class="btn sec" data-menu="tut">📖 Anleitung</button></div>${lesson ? '<div class="row"><button class="btn" data-lquit>Lehrgang beenden</button></div>' : ''}
      <h3 style="margin:14px 0 4px">Spielstand</h3>
      <div class="row"><button class="btn sec" data-menu="newplayer">Neuer Spieler</button><button class="btn sec" data-menu="reset" style="background:#8f2f25">Neu beginnen</button></div>
      <p class="muted" style="margin-top:14px">Epochenschuss · Version ${VERSION}${DEV ? ' · Entwickler-Version' : ''} · Spielstand liegt nur auf diesem Gerät.</p>
      <button class="btn" data-close style="width:100%;margin-top:6px">Schließen</button>`);
  }

  // ---------- Eingaben ----------
  $('#fire').addEventListener('click', onFire);
  const angleEl = $('#angle'), powerEl = $('#power');
  function setAngle(a) { s.angle = Math.max(10, Math.min(80, Math.round(a))); angleEl.value = s.angle; $('#angTxt').textContent = s.angle + '°'; computePreview(); }
  function setPower(p) { s.power = Math.max(20, Math.min(100, Math.round(p))); powerEl.value = s.power; $('#powTxt').textContent = s.power + ' %'; computePreview(); }
  angleEl.addEventListener('input', () => setAngle(+angleEl.value));
  powerEl.addEventListener('input', () => setPower(+powerEl.value));

  // Zielen per Ziehen, Auslösen per Tippen, Zoomen per Rad / zwei Fingern / Knöpfen
  const pointers = new Map();
  let dragging = false, pinch0 = 0, zoom0 = 1;
  canvas.addEventListener('pointerdown', e => {
    pointers.set(e.pointerId, e);
    if (phase === 'aim') { release(); return; }
    if (phase === 'win' && view.winFx && view.winFx.t > 2.5) { endWinShow(); return; }
    if (phase === 'jump' && phaseT > 0.5 && phaseT < JT.flash) { phaseT = JT.flash - 0.01; return; } // Antippen überspringt die Show
    if (view.riftFx && view.riftFx.t > 1) view.riftFx.t = Math.max(view.riftFx.t, 4.4);
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); zoom0 = zoom; dragging = false; return; }
    if (phase === 'idle') { dragging = true; canvas.setPointerCapture(e.pointerId); aimAt(e); }
  });
  canvas.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, e);
    if (pointers.size === 2 && pinch0) { const [a, b] = [...pointers.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); setZoom(zoom0 * pinch0 / Math.max(10, d)); return; }
    if (dragging) aimAt(e);
  });
  const up = e => { pointers.delete(e.pointerId); if (pointers.size < 2) pinch0 = 0; dragging = false; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (phase !== 'flight') setZoom(zoom * Math.exp(e.deltaY * 0.0015)); }, { passive: false });
  $('#zOut').addEventListener('click', () => setZoom(zoom * 1.8));
  $('#zIn').addEventListener('click', () => setZoom(zoom / 1.8));
  $('#zReset').addEventListener('click', () => setZoom(1));
  function aimAt(e) {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left - view.x0, y = view.groundY - 20 - (e.clientY - r.top);
    if (x < 5) return;
    setAngle(Math.atan2(y, x) * 180 / Math.PI);
  }
  $('#chalExit').addEventListener('click', () => { if (phase === 'idle' || phase === 'aim') { phase = 'idle'; view.bar = null; updateFire(); endChallenge(); } });

  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' && e.target.type === 'text') return;
    if (!$('#modal').hidden) { if (e.key === 'Escape' || e.key === 'Enter') closeModal(); return; }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onFire(); }
    if (e.key === 'ArrowUp') { setAngle(s.angle + 1); e.preventDefault(); }
    if (e.key === 'ArrowDown') { setAngle(s.angle - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { setPower(s.power + 1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { setPower(s.power - 1); e.preventDefault(); }
  });

  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
    tab = b.dataset.tab;
    document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x.id === 'tab-' + tab));
    sig = ''; renderAll();
  }));

  document.querySelector('.panel').addEventListener('click', e => {
    const bt = e.target.closest('button'); if (!bt || bt.disabled) return;
    if (bt.dataset.skin) { pickSkin(+bt.dataset.skin); return; }
    if (bt.dataset.buy) {
      const u = J.buy(s, bt.dataset.buy);
      if (u) { buyFx(bt, 'up'); s.st.ups++; sfx('buy'); toast('Gekauft: <b>' + esc(u.name) + '</b>'); computePreview(); save(); sig = ''; renderAll(); }
    } else if (bt.hasAttribute('data-ageup')) doAgeUp();
    else if (bt.dataset.chal) startChallenge(bt.dataset.chal);
    else if (bt.dataset.mg) startMini(bt.dataset.mg);
    else if (bt.dataset.craft) startCraft(bt.dataset.craft);
    else if (bt.dataset.duel) duelSetup(bt.dataset.duel);
    else if (bt.dataset.ammo) { if (J.buyAmmo(s, bt.dataset.ammo)) { const a = J.AMMO.find(x => x.id === bt.dataset.ammo); buyFx(bt, 'ammo', a); s.ammoSel = a.id; sfx('buy'); toast(a.icon + ' ' + J.AMMO_PACK + '× ' + esc(a.name) + ' gekauft und geladen'); save(); sig = ''; renderAll(); } }
    else if (bt.dataset.shrine) { const o = J.buyShrine(s, +bt.dataset.shrine); if (o) { buyFx(bt, 'star'); sfx('up'); toast('⛩️ Schrein aufgestellt: <b>' + esc(J.shrineText(o)) + '</b>'); computePreview(); save(); sig = ''; renderAll(); } }
    else if (bt.dataset.color) { const r = J.buyColor(s, bt.dataset.color); if (r) { if (r === 'buy') { buyFx(bt, 'star'); sfx('buy'); toast('👕 Neuer Look gekauft und angezogen'); } else sfx('click'); save(); sig = ''; renderAll(); } }
    else if (bt.dataset.bskin) { const r = J.buyBall(s, bt.dataset.bskin); if (r) { if (r === 'buy') { buyFx(bt, 'star'); sfx('buy'); toast('⚫ Kugel-Skin gekauft und ausgewählt'); } else sfx('click'); save(); sig = ''; renderAll(); } }
    else if (bt.hasAttribute('data-gbot')) { if (J.buyGBot(s)) { buyFx(bt, 'up'); sfx('up'); toast('🤖 Schuss-Bot ' + (s.gbot.lv > 1 ? 'Stufe ' + s.gbot.lv + ': schießt jetzt alle ' + fmtSec(J.gbotWait(s)) : 'gekauft! Ein-/Ausschalten mit 🤖 im Spielfeld')); save(); sig = ''; renderAll(); updateBotBtn(); } }
    else if (bt.hasAttribute('data-reroll')) { if (J.rerollShrines(s)) { sfx('click'); save(); sig = ''; renderAll(); } }
    else if (bt.dataset.ws) {
      if (J.wsBuy(s, bt.dataset.ws)) { const w = J.WORKSHOP.find(x => x.id === bt.dataset.ws); sfx('buy'); toast('💠 ' + esc(w.name) + ' ' + ROMAN[s.meta.upg[w.id]] ); computePreview(); spawnStars(); save(); sig = ''; renderAll(); updateResGrid(true); }
    }
    else if (bt.hasAttribute('data-pname')) {
      const n = $('#pname').value.trim().slice(0, 20);
      if (n) { s.name = n; save(); toast('Name gespeichert'); renderScores(); }
    }
  });

  $('#btnMenu').addEventListener('click', showMenu);
  $('#modal').addEventListener('change', e => {
    const t = e.target;
    if (!DEV) return;
    if (t.dataset.dev) { dev[t.dataset.dev] = t.checked; store('jushoot-dev', dev); computePreview(); return; }
    if (t.id === 'devBg' && t.value) { R.bgEvent(t.value); closeModal(); toast('Hintergrund: ' + t.value); }
    if (t.id === 'devEvent' && t.value) { if (chal) endChallenge(); spawnEvent(t.value); spawnStars(); computePreview(); closeModal(); toast('Ereignis: ' + t.value); }
    if (t.id === 'devAge') jumpToAge(+t.value);
  });
  // Entwickler: direkt in ein Zeitalter springen (rückwärts = neuer Spielstand mit gleichem Namen)
  function jumpToAge(target) {
    if (phase !== 'idle') return;
    if (chal) endChallenge();
    if (target < s.age) { const keep = { name: s.name, ch: s.ch, meta: s.meta, record: s.record }; s = fresh(keep.name); Object.assign(s, { ch: keep.ch, meta: keep.meta, record: keep.record }); }
    while (s.age < target) {
      J.upgList(s).forEach(u => { if (!u.bought) { s.gold += u.cost.gold; for (const id in u.cost.mats) s.mats[id] += u.cost.mats[id]; } });
      for (let g = 0; g < 20; g++) { const u = J.upgList(s).find(x => !x.bought && !x.locked); if (!u) break; J.buy(s, u.key); }
      J.OBS.filter(o => o.age === s.age).forEach(o => { s.oh[o.id] = s.oh[o.id].map(() => 0); });
      J.ageUp(s);
    }
    view.record = s.record; view.lastLand = null; view.trail = [];
    syncObstacles(); spawnEvent(); spawnStars(); computePreview(); save(); closeModal(); sig = ''; renderAll();
    toast('Zeitalter: ' + J.AGES[s.age].name);
  }
  $('#coach').addEventListener('click', e => { if (e.target.closest('[data-lquit]')) { if (lesson) lessonRestore(); } else if (e.target.closest('[data-lnext]')) lessonStep(); });
  $('#modal').addEventListener('click', e => {
    if (e.target.id === 'modal' || e.target.closest('[data-close]')) { closeModal(); return; }
    const sk = e.target.closest('[data-skin]'); if (sk) { pickSkin(+sk.dataset.skin); return; }
    const ch = e.target.closest('[data-chal]'); if (ch) { closeModal(); startChallenge(ch.dataset.chal); return; }
    const tdo = e.target.closest('[data-dotrade]'); if (tdo && !tdo.disabled) { const [i, j] = tdo.dataset.dotrade.split(':').map(Number); const n = J.trade(s, i, j); closeModal(); if (n) { sfx('buy'); toast('Getauscht: ' + ic(j) + ' +' + J.fmtNum(n) + ' ' + esc(J.MATS[j].name)); save(); sig = ''; renderAll(); updateResGrid(true); } return; }
    const ls = e.target.closest('[data-lstart]'); if (ls) { closeModal(); startLesson(+ls.dataset.lstart); return; }
    if (e.target.closest('[data-lgo]')) { closeModal(); lessonStep(); return; }
    if (e.target.closest('[data-lquit]')) { closeModal(); if (lesson) lessonRestore(); return; }
    if (e.target.closest('[data-lskip]')) { store('jushoot-lesson-skip', 1); closeModal(); toast('Den Lehrgang findest du jederzeit unter ⚙️ → 🎓 Lehrgang.'); return; }
    const lp = e.target.closest('[data-lpage]'); if (lp) { showLessonPage(+lp.dataset.lpage); return; }
    const lf = e.target.closest('[data-lfin]'); if (lf) { lessonFinish(+lf.dataset.lfin); return; }
    const dg = e.target.closest('[data-duelgo]'); if (dg) { const n = [$('#duelN1').value.trim() || 'Spieler 1', $('#duelN2').value.trim() || 'Spieler 2']; s.meta.duelN = n; closeModal(); startDuel(dg.dataset.duelgo, n); return; }
    const dr = e.target.closest('[data-duelre]'); if (dr) { closeModal(); startDuel(dr.dataset.duelre, view.duelRe || ['Spieler 1', 'Spieler 2']); return; }
    const tu = e.target.closest('[data-tut]'); if (tu) { showTut(+tu.dataset.tut, false); return; }
    const m = e.target.closest('[data-menu]'); if (!m) return;
    const k = m.dataset.menu;
    if (k === 'tut') { showTut(0); return; }
    if (k === 'lesson') { if (!lesson) openLessonMenu(); return; }
    if (lesson) return; // im Übungsspiel keine Test- oder Reset-Funktionen
    if (!DEV && !['sound', 'newplayer', 'reset', 'tut'].includes(k)) return;
    const cost = J.upgCost(s.age, 3, J.P.steps - 1);
    if (k === 'gold10') { s.gold = Math.max(s.gold * 10, cost.gold * 5); toast('Gold: ' + J.fmtNum(s.gold)); }
    if (k === 'mats') { J.MATS.forEach(mt => { s.mats[mt.id] += Math.max(100, cost.mats[mt.id] || 0); }); toast('Teile aufgefüllt'); }
    if (k === 'hour') { const got = J.tickRes(s, 3600); offlineToast({ got }); }
    if (k === 'chAll') { J.CHALLENGES.forEach(c => { s.ch[c.id] = true; }); toast('Alle Challenge-Boni aktiv'); }
    if (k === 'chReset') { s.ch = {}; toast('Challenges zurückgesetzt'); }
    if (k === 'obsReset') { J.OBS.filter(o => o.age === s.age).forEach(o => { s.oh[o.id] = o.parts.map(p => p.hp); }); syncObstacles(); toast('Hindernisse wiederhergestellt'); }
    if (k === 'sp50') { s.meta.sp += 50; s.meta.earned += 50; toast('+50 Zeitsplitter'); }
    if (k === 'wsReset') { s.meta = J.newMeta(); toast('Zeitwerkstatt und Zeitsplitter zurückgesetzt'); }
    if (['gold10', 'mats', 'hour', 'chAll', 'chReset', 'obsReset', 'sp50', 'wsReset'].includes(k)) { save(); sig = ''; renderAll(); return; }
    if (k === 'winshow') { closeModal(); if (phase === 'idle') { if (chal) endChallenge(); startWinShow(); } return; }
    if (k === 'sound') { sound = !sound; store('jushoot-sound', sound); showMenu(); return; }
    if (k === 'rich') {
      const cost = J.upgCost(s.age, 3, J.P.steps - 1);
      s.gold += cost.gold * 10; for (const id in cost.mats) s.mats[id] += cost.mats[id] * 10;
      toast('Testmodus: Gold und Teile aufgefüllt');
    }
    if (k === 'break') { const o = J.nextBlocking(s); if (o && J.obsState(s, o.id) === 'active') { s.oh[o.id] = s.oh[o.id].map(() => 0); toast(esc(o.name) + ' entfernt'); } else toast('Kein zerstörbares Hindernis'); syncObstacles(); }
    if (k === 'skip') {
      J.upgList(s).forEach(u => { if (!u.bought) { s.gold += u.cost.gold; for (const id in u.cost.mats) s.mats[id] += u.cost.mats[id]; } });
      for (let g = 0; g < 20; g++) { const u = J.upgList(s).find(x => !x.bought && !x.locked); if (!u) break; J.buy(s, u.key); s.st.ups++; }
      J.OBS.filter(o => o.age === s.age).forEach(o => { s.oh[o.id] = s.oh[o.id].map(() => 0); });
      closeModal(); syncObstacles();
      if (J.canAgeUp(s)) doAgeUp(); else { save(); sig = ''; renderAll(); toast('Letztes Zeitalter: alles erledigt'); }
      return;
    }
    if (k === 'reset' || k === 'newplayer') {
      if (m.dataset.sure) {
        s = fresh(k === 'newplayer' ? '' : s.name); setAngle(45); setPower(100); view.record = 0; resAge = -1; view.lastLand = null; view.trail = [];
        if (chal) endChallenge();
        syncObstacles(); spawnEvent(); spawnStars(); save(); closeModal(); sig = '';
        if (k === 'newplayer') { tab = 'scores'; document.querySelector('[data-tab=scores]').click(); } else renderAll();
        return;
      }
      m.dataset.sure = '1'; m.textContent = 'Wirklich? Nochmal tippen'; return;
    }
    closeModal(); save(); sig = ''; renderAll();
  });

  window.addEventListener('resize', () => { if (onCanvas()) layout(); else if (stageView === 'res') tiles.forEach(t => t.resize()); else if (stageView === 'farm' && farmR) { farmR.resize(); animR.resize(); } });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
    else { const r = J.offline(s, Date.now()); if (r && r.dt > 30) offlineToast(r); }
  });
  window.addEventListener('pagehide', save);
  function offlineToast(r) {
    const parts = Object.keys(r.got).filter(k => r.got[k] > 0).map(k => { const m = J.MATS.find(x => x.id === k); return icOf(m) + ' +' + J.fmtNum(r.got[k]); });
    if (parts.length) toast('Deine Arbeiter waren fleißig: ' + parts.join(' · '));
  }

  // ---------- Start ----------
  $('#coinIc').innerHTML = COIN();
  layout(); setAngle(s.angle || 45); setPower(s.power || 100); syncObstacles(); spawnEvent(); spawnStars();
  view.scale = autoScale(); computePreview(); updateFire(); renderAll();
  if (away && away.dt > 30) offlineToast(away);
  const tutNow = s.shots === 0 && window.ESLesson && !lessonDone() && !store('jushoot-lesson-skip');
  if (tutNow) modal(`<div class="tut"><div class="tut-ic">🎓</div><h2>Willkommen bei Epochenschuss!</h2><p>Der <b>Lehrgang</b> zeigt dir in kurzen Etappen alles, was du wissen musst. Du spielst dabei selbst mit (zusammen ca. 10 Minuten). Jede Etappe schaltet die nächste frei.</p>
    <p class="muted small">Du kannst ihn auch später starten: ⚙️ → 🎓 Lehrgang.</p><div class="row"><button class="btn sec" data-lskip>Überspringen</button><button class="btn" data-lstart="0">Etappe 1 starten</button></div></div>`);
  if (s.shots === 0 && !tutNow) toast('Tippe <b>Laden</b>, dann im <b style="color:#5ee07a">grünen Bereich</b> auslösen. Triff jedes Teil der Hindernisse.');
  // Nur in der Entwickler-Version: Zugriff für automatische Tests in der Konsole
  if (DEV) window.ES = { R, spawnEvent, get s() { return s; }, view, J, startChallenge, setStageView, onFire, release, startRift, trainDone: () => trainDone(), setAngle, setPower, jumpToAge, doJump, startWinShow, renderAll, get phase() { return phase; } };
  requestAnimationFrame(frame);
})();
