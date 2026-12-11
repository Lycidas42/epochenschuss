// Epochenschuss – spielbarer Lehrgang (Runde 10, Nico): Etappen, in denen man die Aktionen selbst ausführt.
// Jede Etappe läuft in einem Übungs-Spielstand (nichts davon wird gespeichert). Spätere Etappen bleiben verborgen,
// bis die vorige geschafft ist. game.js steuert den Ablauf (startLesson) und reicht den Kontext T an die Schritte.
// Schritt: { text, hl: CSS-Selektor zum Hervorheben, check(T) → fertig?, enter(T) beim Start, tick(T, dt) jedes Bild, manual: 'Weiter'-Knopf }
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const sumLv = s => s.lv.kraft + s.lv.wucht + s.lv.ziel + s.lv.gluck;
  const ammoSum = s => Object.values(s.ammo).reduce((a, b) => a + (b || 0), 0);

  const STAGES = [
    { id: 'kanone', icon: '🎯', name: 'Kanone, Upgrades und Hindernisse', min: 2, video: 'kanone',
      intro: 'Schau dir kurz an, wie ein Schuss abläuft. Danach probierst du es selbst.',
      setup: T => { const s = T.s(); s.gold = 0; const o = T.J.OBS[0]; let n = 0; while (T.J.stats(s).range < o.at * 1.3 && n++ < 40) s.lv.kraft++; },
      steps: [
        { text: 'Tippe auf <b>Laden</b>. Unten läuft dann ein Zeiger hin und her.', hl: '#fire', check: T => T.phase() === 'aim' || T.s().shots > 0 },
        { text: 'Tippe nochmal auf den Knopf, wenn der Zeiger im <b style="color:#5ee07a">grünen Bereich</b> ist. Dann fliegt die Kugel am weitesten.', hl: '#fire', check: T => T.s().shots > 0 },
        { text: 'Super! Jeder Schuss bringt <b>Gold</b>, je weiter, desto mehr. Stell jetzt den <b>Winkel</b> auf etwa <b>30°</b>.', hl: '#angle', check: T => Math.abs(T.s().angle - 30) <= 3 },
        { text: 'Mit Gold und Rohstoffen kaufst du <b>Upgrades</b>. Kauf eins unten im Tab <b>Kanone</b>.', hl: '[data-buy]:not([disabled])',
          enter: T => { const s = T.s(), J = T.J; T.base = sumLv(s); const c = J.upgList(s).find(u => !u.bought && !u.locked).cost; s.gold += c.gold; for (const k in c.mats) s.mats[k] = (s.mats[k] || 0) + c.mats[k]; T.goTab('cannon'); },
          check: T => sumLv(T.s()) > T.base },
        { text: 'Siehst du das <b>Hindernis</b> rechts? Triff es! Jedes Teil hat Lebenspunkte. 💡 Mit weniger <b>Stärke</b> oder flacherem Winkel landet die Kugel kürzer.', hl: '#stage',
          enter: T => { T.base = T.s().oh[0].reduce((a, b) => a + b, 0); T.goView('cannon'); }, check: T => T.s().oh[0].reduce((a, b) => a + b, 0) < T.base },
        { text: 'Treffer! Sind <b>alle Hindernisse</b> eines Zeitalters zerstört, steigst du ins nächste Zeitalter auf. Dort gibt es eine neue Kanone und neue Rohstoffe.', manual: true },
      ] },
    { id: 'res', icon: '⛏️', name: 'Rohstoffe, Arbeiter und Werkzeug', min: 2,
      intro: 'Für Upgrades brauchst du Rohstoffe. Die baust du selbst ab oder lässt Arbeiter für dich sammeln.',
      setup: T => { const s = T.s(); s.gold = T.J.goldUnit(s) * 60; },
      steps: [
        { text: 'Wechsle oben zu <b>⛏️ Rohstoffe</b>.', hl: '[data-view=res]', check: T => T.view() === 'res' },
        { text: 'Tippe mehrmals auf die <b>Holz</b>-Kachel, bis der Balken voll ist und du Holz bekommst.', hl: '.rtile[data-i="0"] canvas', check: T => T.s().mats[T.J.MATS[0].id] > 0 },
        { text: 'Kauf einen <b>Arbeiter</b>. Er sammelt ab jetzt ganz von allein, auch wenn du nicht spielst.', hl: '[data-ract=worker][data-i="0"]', enter: T => { T.base = T.s().res[0].wk; }, check: T => T.s().res[0].wk > T.base },
        { text: 'Verbessere das <b>Werkzeug</b>: Dann gibt jede Füllung mehr Holz.', hl: '[data-ract=tool][data-i="0"]', enter: T => { T.base = T.s().res[0].tool; }, check: T => T.s().res[0].tool > T.base },
        { text: 'Jedes Zeitalter braucht <b>zwei</b> Rohstoffe. Alte Rohstoffe kannst du später mit <b>⇄ Tauschen</b> in die aktuellen umwandeln.', manual: true },
        { text: 'Geh zurück zur <b>🎯 Kanone</b>.', hl: '[data-view=cannon]', check: T => T.view() === 'cannon' },
      ] },
    { id: 'shop', icon: '🛒', name: 'Shop: Munition, Schreine und Skins', min: 2,
      intro: 'Im Shop gibst du Gold für besondere Kugeln, Schreine mit Boni und neue Looks aus.',
      setup: T => { const s = T.s(); s.gold = T.J.goldUnit(s) * 400; },
      steps: [
        { text: 'Öffne unten den Tab <b>Shop</b>.', hl: '[data-tab=shop]', check: T => T.tab() === 'shop' },
        { text: 'Kauf ein Paket <b>Munition</b>, zum Beispiel Pfeile (×3 Schaden an Hindernissen).', hl: '[data-ammo]', enter: T => { T.base = ammoSum(T.s()); }, check: T => ammoSum(T.s()) > T.base },
        { text: 'Sie ist schon geladen. <b>Schieß</b> damit! Welche Kugel geladen ist, wählst du in der Leiste im Spielfeld.', hl: '#fire', enter: T => { T.base = ammoSum(T.s()); }, check: T => ammoSum(T.s()) < T.base && T.phase() !== 'flight' },
        { text: 'Kauf einen <b>Schrein</b>. Er gibt deiner Kanone einen Bonus und steht dann hinter dir.', hl: '[data-shrine]', enter: T => { T.goTab('shop'); }, check: T => T.s().shrines.length > 0 },
        { text: 'Unter <b>Skins</b> kaufst du neue Looks. Such dir einen <b>Kugel-Skin</b> aus. Er sieht nur anders aus, ist aber gleich stark.', hl: '[data-bskin]:not([data-bskin=std])', check: T => T.J.skinMeta(T.s()).balls.sel !== 'std' },
      ] },
    { id: 'farm', icon: '🌾', name: 'Farm: Felder und Tiere', min: 2,
      intro: 'Auf der Farm baust du Getreide an und hältst Tiere. Das bringt nebenbei viel Gold.',
      setup: T => { const s = T.s(), f = T.J.farmOf(s); f.seeds[f.sel] = (f.seeds[f.sel] || 0) + 6; s.gold = T.J.goldUnit(s) * 40; },
      steps: [
        { text: 'Wechsle oben zur <b>🌾 Farm</b>.', hl: '[data-view=farm]', check: T => T.view() === 'farm' },
        { text: 'Tippe auf ein leeres <b>Beet</b>, um zu säen.', hl: '#farmCv', check: T => T.J.farmOf(T.s()).plots.some(p => p.st !== 'empty') },
        { text: 'Tippe das Beet nochmal an, um es zu <b>gießen</b>. Erst dann wächst es.', hl: '#farmCv', check: T => T.J.farmOf(T.s()).plots.some(p => p.st === 'grow' || p.st === 'ripe') },
        { text: 'Es wächst! Im Übungsmodus geht es schneller. Ist es reif, tippe es an und <b>ernte</b>.', hl: '#farmCv',
          tick: (T, dt) => { const J = T.J; J.farmOf(T.s()).plots.forEach(p => { if (p.st === 'grow') { p.t += J.cropOf(p.crop).time * dt / 3; if (p.t >= J.cropOf(p.crop).time) p.st = 'ripe'; } }); },
          check: T => Object.values(T.J.farmOf(T.s()).grain).some(n => n > 0) },
        { text: 'Verkauf die Ernte im <b>Lager</b> für Gold.', hl: '[data-fsell]', check: T => T.J.farmOf(T.s()).sold > 0 },
        { text: 'Oben gibt es die <b>Ställe</b>. Tiere füttern, tränken, warten, dann Eier, Milch oder Wolle ernten. <b>Farm-Bots</b> erledigen das später für dich.', hl: '#farmTabs', manual: true },
        { text: 'Geh zurück zur <b>🎯 Kanone</b>.', hl: '[data-view=cannon]', check: T => T.view() === 'cannon' },
      ] },
    { id: 'chal', icon: '🏆', name: 'Challenges: 3 Proben', min: 3,
      intro: 'Challenges sind kleine Aufgaben mit festen Zielen. Echte Challenges geben dauerhafte Boni. Hier schaffst du 3 Übungs-Challenges.',
      setup: T => { const s = T.s(); s.lv.kraft += 4; s.lv.wucht += 4; },
      steps: [
        { text: 'Öffne unten den Tab <b>Challenges</b>. Dort findest du auch <b>Minispiele</b> und das <b>Duell</b> zu zweit.', hl: '[data-tab=chal]', check: T => T.tab() === 'chal' },
        { text: '<b>Probe 1 – Zielfeld:</b> Lande die Kugel genau im markierten Feld. 💡 Stärke und Winkel anpassen.', hl: '#stage', enter: T => T.tutChal('ground'), check: T => T.tutDone('ground') },
        { text: '<b>Probe 2 – Ballon:</b> Triff den Ballon in der Luft.', hl: '#stage', enter: T => T.tutChal('fly'), check: T => T.tutDone('fly') },
        { text: '<b>Probe 3 – Turm:</b> Schieß beide Teile des Turms kaputt.', hl: '#stage', enter: T => T.tutChal('tower'), check: T => T.tutDone('tower') },
      ] },
    { id: 'ende', icon: '📜', name: 'Das ganze Spiel auf einen Blick', min: 1, pages: true, steps: [] },
  ];

  // Überblick am Ende: Seiten mit kleinen Bildern (pic: wird in game.js gemalt)
  const PAGES = [
    { pic: 'goal', title: 'Dein Ziel', body: 'Schieß <b>1.000 km</b> weit. Jeder Schuss bringt Gold, ein neuer Rekord zeigt dir, wie weit du schon bist. Kurz vor dem Ziel feuert dich das Spiel an.' },
    { pic: 'ages', title: '13 Zeitalter', body: 'Von der Steinschleuder bis zur Raumfahrt. Zerstöre alle <b>Hindernisse</b> eines Zeitalters, dann steigst du auf: neue Kanone, neuer Schütze, neue Rohstoffe.' },
    { pic: 'cannon', title: 'Upgrades und Werkbank', body: '<b>Schusskraft</b>, <b>Wucht</b>, <b>Zielhilfe</b> und <b>Glück</b> machen deine Kanone stärker. In der <b>Werkbank</b> baust du in kleinen Spielen eigene Anbauteile.' },
    { pic: 'res', title: 'Rohstoffe', body: 'Antippen zum Abbauen, <b>Arbeiter</b> sammeln automatisch, besseres <b>Werkzeug</b> bringt mehr. Auch offline geht es weiter.' },
    { pic: 'shop', title: 'Shop', body: '<b>Munition</b> (Pfeil, Sprengkugel, Bohrer …), <b>Schreine</b> mit Boni, der <b>Schuss-Bot</b>, der für dich feuert, und <b>Skins</b> für Schütze und Kugel.' },
    { pic: 'farm', title: 'Farm', body: 'Säen, gießen, ernten, verkaufen. In den Ställen warten Tiere aufs Futter. Bots übernehmen die Arbeit.' },
    { pic: 'chal', title: 'Challenges und mehr', body: '<b>Challenges</b> geben dauerhafte Boni. Im <b>Training</b> und in den <b>Minispielen</b> sammelst du +1 %-Boni. Im <b>Duell</b> spielst du gegen Freunde.' },
    { pic: 'jump', title: 'Zeitsprung', body: 'Ab einem gewissen Rekord kannst du einen <b>Zeitsprung</b> machen: Du fängst von vorn an, bekommst aber <b>Zeitsplitter</b> für die <b>Zeitwerkstatt</b> mit Boni, die für immer bleiben.' },
    { pic: 'events', title: 'Ereignisse und Boxen', body: 'Wind, Vögel, Portale, Goldrausch … <b>Ereignisse</b> verändern ein paar Schüsse lang alles. <b>Boxen</b> in der Luft enthalten Überraschungen. Viel Spaß!' },
  ];

  // Kurzes „Video“: gezeichnete Szene, die einen Schuss vormacht (Schleife ~8 s)
  function playVideo(cv, kind) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height; let t = 0, last = performance.now(), alive = true;
    const caps = ['1. Tippe „Laden“', '2. Im Grünen auslösen', '3. Die Kugel fliegt – Gold!', '4. Hindernis treffen', '5. Upgrade kaufen = weiter schießen'];
    function frame(now) {
      if (!alive || !cv.isConnected) return; requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t = (t + dt) % 10;
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f6b26b'); g.addColorStop(1, '#ffe0b0'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = '#a0704a'; c.beginPath(); c.moveTo(0, H * 0.7); c.quadraticCurveTo(W * 0.3, H * 0.5, W * 0.6, H * 0.68); c.lineTo(W, H * 0.6); c.lineTo(W, H); c.lineTo(0, H); c.fill();
      const gy = H * 0.82; c.fillStyle = '#7a5a3a'; c.fillRect(0, gy, W, H - gy);
      const phase = t < 2 ? 0 : t < 3.4 ? 1 : t < 5 ? 2 : t < 7.5 ? 3 : 4;
      // Hindernis (3 Teile), bricht bei Treffer
      const hits = t > 6.3 && t < 7.5 ? 1 : t >= 7.5 ? 1 : 0, ox = W * 0.72;
      [[0, 0], [0, 1], [0, 2]].forEach(([dx, k]) => { if (hits && k === 2 && t > 6.3) { c.save(); c.translate(ox + 15 + (t - 6.3) * 40, gy - 75 + (t - 6.3) * (t - 6.3) * 60); c.rotate((t - 6.3) * 3); c.fillStyle = '#8a929c'; c.fillRect(-14, -12, 28, 24); c.restore(); return; }
        c.fillStyle = k === 1 ? '#9aa3ad' : '#8a929c'; c.fillRect(ox + dx, gy - 25 - k * 25, 30, 24); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.strokeRect(ox + dx, gy - 25 - k * 25, 30, 24); });
      // Kanone + Schütze
      const cx = W * 0.16; c.fillStyle = '#5a3a1f'; c.beginPath(); c.arc(cx, gy - 8, 10, 0, TAU); c.fill(); c.save(); c.translate(cx, gy - 12); c.rotate(-0.6); c.fillStyle = '#3b3f46'; c.fillRect(-4, -7, 38, 14); c.restore();
      c.fillStyle = '#f0c79a'; c.beginPath(); c.arc(cx - 26, gy - 46, 8, 0, TAU); c.fill(); c.fillStyle = '#8a5a32'; c.fillRect(cx - 32, gy - 38, 12, 22); c.fillStyle = '#5a3a1f'; c.fillRect(cx - 31, gy - 16, 4, 16); c.fillRect(cx - 25, gy - 16, 4, 16);
      c.strokeStyle = '#8a5a32'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - 20, gy - 34); c.lineTo(cx - 8 + (phase === 1 && t > 3.1 ? 6 : 0), gy - 26); c.stroke();
      // Finger tippt Knopf
      const bx = W * 0.5, by = H * 0.12; c.fillStyle = phase <= 1 ? '#ff8a3d' : '#7a6a5a'; c.beginPath(); c.roundRect ? c.roundRect(bx - 40, by, 80, 26, 10) : c.rect(bx - 40, by, 80, 26); c.fill(); c.fillStyle = '#fff'; c.font = '700 13px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(phase === 0 ? 'Laden' : 'Feuer!', bx, by + 13);
      if (phase <= 1) { const tap = (phase === 0 ? t % 2 > 1.3 : t > 3.0) ? 1 : 0; c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(bx + 18, by + 30 - tap * 8, 9, 0, TAU); c.fill(); if (tap) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(bx + 18, by + 18, 16, 0, TAU); c.stroke(); } }
      // Zeitleiste
      if (phase === 1) { const bw = W * 0.5, x0 = W * 0.25, yb = by + 34; c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(x0, yb, bw, 8); c.fillStyle = '#5ee07a'; c.fillRect(x0 + bw * 0.42, yb, bw * 0.16, 8); c.fillStyle = '#fff'; c.fillRect(x0 + bw * (0.5 + 0.48 * Math.sin((t - 2) * 5)) - 2, yb - 3, 4, 14); }
      // Kugel fliegt
      if (phase >= 2 && t < 6.4) { const k = Math.min(1, (t - 3.4) / 2.9), x = cx + 30 + (ox - cx - 20) * k, y = gy - 30 - Math.sin(k * Math.PI) * H * 0.4 * (1 - k * 0.3) + k * -40;
        c.fillStyle = 'rgba(255,255,255,0.5)'; for (let q = 1; q < 8; q++) { const kk = Math.max(0, k - q * 0.04), xx = cx + 30 + (ox - cx - 20) * kk, yy = gy - 30 - Math.sin(kk * Math.PI) * H * 0.4 * (1 - kk * 0.3) + kk * -40; c.beginPath(); c.arc(xx, yy, 2, 0, TAU); c.fill(); }
        c.fillStyle = '#333'; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); }
      if (phase >= 2 && t > 3.6 && t < 5.4) { c.fillStyle = '#ffd23f'; c.font = '800 16px Fredoka, sans-serif'; c.fillText('+12 Gold', W * 0.42, H * 0.45 - (t - 3.6) * 10); }
      if (t > 6.3 && t < 7.2) { c.fillStyle = 'rgba(255,200,80,0.8)'; c.beginPath(); c.arc(ox + 15, gy - 62, 22 * (1 - (t - 6.3)), 0, TAU); c.fill(); c.fillStyle = '#fff'; c.font = '800 16px Fredoka, sans-serif'; c.fillText('BUMM!', ox + 15, gy - 95); }
      if (phase === 4) { c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(W * 0.1, H * 0.3, W * 0.8, 34); c.fillStyle = '#3a2a14'; c.font = '700 13px Fredoka, sans-serif'; c.fillText('Upgrade: Schusskraft II ✓', W / 2, H * 0.3 + 17); for (let q = 0; q < 6; q++) { const a = q + t * 3; c.fillStyle = '#ffd23f'; c.fillRect(W / 2 + Math.cos(a) * 80, H * 0.3 + 17 + Math.sin(a) * 26, 4, 4); } }
      // Untertitel
      c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(0, H - 28, W, 28); c.fillStyle = '#fff'; c.font = '700 14px Fredoka, sans-serif'; c.fillText(caps[phase], W / 2, H - 14);
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, H - 3, W * t / 10, 3);
    }
    requestAnimationFrame(frame);
    return () => { alive = false; };
  }

  root.ESLesson = { STAGES, PAGES, playVideo };
})(window);
