// Epochenschuss – Spielkern ohne DOM (läuft auch in Node, z. B. für tools/sim.js)
(function (root) {
  'use strict';

  // Balancing-Stellschrauben (überschreibbar per root.JS_P für Simulationen)
  const P = Object.assign({
    r0: 0.06,       // Startreichweite in km (45°, volle Stärke, grünes Timing)
    kraftF: 1.25,   // Reichweite je Schusskraft-Stufe
    ageR: 1.394,    // Reichweite je Zeitalter-Aufstieg (13 Zeitalter, Ziel 1.000 km wie vorher)
    d0: 10, wuchtF: 1.35, ageD: 1.48, crit: 1.5,  // Schaden
    hp0: 28, hpG: 2.85, hpK: 0.45,                // Leben der Hindernis-Teile
    g0: 5, gExp: 0.85, gluckF: 1.12, partGold: 2, obsGold: 6, // Gold
    sprengSplash: 0.6, // Sprengkugel: Flächenschaden der Explosion an Nachbarteilen (Anteil vom Treffer-Schaden)
    c0: 13, cAge: 2.866, cStep: 0.22,              // Upgrade-Kosten (Gold)
    n0: 6, nAge: 1.507, nStep: 0.2,                // Upgrade-Kosten (Teile): wächst schneller als früher, damit Arbeiter/Werkzeug nötig bleiben
    tap: 0.1, tapF: 0.788, cycle: 6,                // Ressourcen: Fortschritt je Klick (× tapF je Zeitalter: Klicken hilft vor allem am Anfang), Sekunden je Durchlauf pro Arbeiter
    toolC: 20, toolG: 1.9, workC: 40, workG: 1.6, rAge: 2.479, // Ressourcen-Upgrades (Gold)
    obsX: [1.0, 1.4],                      // Hindernis-Positionen relativ zur Reichweite zu Beginn des Zeitalters
    steps: 2,                                     // Stufen je Upgrade-Linie und Zeitalter (Runde 8: 2 statt 3)
    goal: 1000, offlineCap: 8 * 3600,
    spK: 10, spExp: 0.4, spMin: 1, spWin: 25, wsG: 1.5,
    wsAder: 0.4, wsHaende: 0.4, wsSchlag: 0.25, wsLauf: 0.12, wsKugel: 0.25, wsPlaene: 0.07, wsLinse: 0.1, wsVogel: 0.15, wsKrit: 0.2, wsSegen: 0.1, wsMeister: 0.1, wsTrainer: 0.25, wsDaumen: 0.25, animalGold: 5, // animalGold: Runde 9 (Nico): Tierprodukte bringen ×5 Gold // Zeitwerkstatt je Stufe // Zeitsprung: Splitter = spK × Rekord_km^spExp, ab spMin km; Kosten-Wachstum Zeitwerkstatt
  }, root.JS_P || {});

  const LINES = [
    { id: 'kraft', name: 'Schusskraft', eff: '+25 % Reichweite' },
    { id: 'wucht', name: 'Wucht',       eff: '+35 % Schaden an Hindernissen' },
    { id: 'ziel',  name: 'Zielhilfe',   eff: 'Größere grüne Zone, längere Flugbahn-Vorschau (gilt nur in diesem Zeitalter)' },
    { id: 'gluck', name: 'Glück',       eff: '+12 % Gold, mehr Sterne' },
  ];

  // Zeitalter = Level der Kanone. Pro Zeitalter 4 Linien × 3 Stufen = 12 Upgrades und 3 Hindernisse.
  // Runde 8 (Nico): mehr Zeitalter, dafür jedes einfacher: 13 statt 9, je 2 Hindernisse und 2 Stufen je Upgrade-Linie (8 statt 12 Upgrades).
  // vis = Aussehen (Hintergrund, Kanone, Schütze, Hindernis-Stil) eines der 9 gezeichneten Grund-Zeitalter, m = benötigte Ressourcen (MATS-Index).
  const AGES = [
    { name: 'Steinzeit',      vis: 0, m: [0, 1], cannon: 'Steinschleuder',  flyer: 'Flugsaurier',    obstacles: ['Dornenhecke', 'Mammutzaun'],
      items: ['Elastische Sehne', 'Scharfkantiger Stein', 'Ruhige Hand', 'Hasenpfote'] },
    { name: 'Jungsteinzeit',  vis: 0, gun: 9, m: [0, 1], cannon: 'Speerschleuder',  flyer: 'Wildgans',       obstacles: ['Steinkreis', 'Palisadendorf'],
      items: ['Sehnenbogen', 'Feuersteinspitze', 'Kerbholz', 'Glücksknochen'], neu: true },
    { name: 'Bronzezeit',     vis: 1, m: [1, 2], cannon: 'Wurfarm',         flyer: 'Kranich',        obstacles: ['Holzpalisade', 'Bronzetor'],
      items: ['Bronzefeder', 'Bronzekugel', 'Kerbe am Visier', 'Glücksamulett'] },
    { name: 'Eisenzeit',      vis: 2, m: [2, 3], cannon: 'Balliste',        flyer: 'Rabe',           obstacles: ['Steinwall', 'Keltenfestung'],
      items: ['Torsionsseile', 'Eisenbolzen', 'Zielstange', 'Rabenfeder'] },
    { name: 'Antike',         vis: 3, m: [3, 4], cannon: 'Onager',          flyer: 'Adler',          obstacles: ['Römisches Kastell', 'Aquädukt'],
      items: ['Gedrehte Taue', 'Granitkugel', 'Messlatte', 'Lorbeerkranz'] },
    { name: 'Wikingerzeit',   vis: 2, gun: 10, m: [3, 4], cannon: 'Springald',       flyer: 'Seeadler',       obstacles: ['Wachturm', 'Langhaus'],
      items: ['Walrossleder', 'Runenstein', 'Sonnenstein', 'Thors Hammer'], neu: true },
    { name: 'Mittelalter',    vis: 4, m: [4, 5], cannon: 'Tribok',          flyer: 'Falke',          obstacles: ['Burgmauer', 'Bergfried'],
      items: ['Gegengewicht', 'Eisenkugel', 'Peilstab', 'Wappensiegel'] },
    { name: 'Renaissance',    vis: 5, m: [5, 6], cannon: 'Bronzekanone',    flyer: 'Heißluftballon', obstacles: ['Bastion', 'Sternfestung'],
      items: ['Feinpulver', 'Gusseisenkugel', 'Quadrant', 'Kaufmannssiegel'] },
    { name: 'Seefahrerzeit',  vis: 5, gun: 11, m: [5, 6], cannon: 'Schiffskanone',   flyer: 'Albatros',       obstacles: ['Zitadelle', 'Hafenfestung'],
      items: ['Doppelladung', 'Kettenkugel', 'Sextant', 'Schatzkarte'], neu: true },
    { name: 'Industrie',      vis: 6, m: [6, 7], cannon: 'Dampfgeschütz',   flyer: 'Zeppelin',       obstacles: ['Panzerzug', 'Fabrikschlot'],
      items: ['Hochdruckkessel', 'Stahlgranate', 'Fernrohr', 'Aktienpaket'] },
    { name: 'Moderne',        vis: 7, m: [7, 8], cannon: 'Haubitze',        flyer: 'Düsenjet',       obstacles: ['Betonbunker', 'Funkturm'],
      items: ['Treibladung', 'Panzerkern', 'Laserzielgerät', 'Sternenradar'] },
    { name: 'Raumfahrtzeit',  vis: 7, gun: 12, m: [7, 8], cannon: 'Raketenwerfer',   flyer: 'Raumkapsel',     obstacles: ['Flakstellung', 'Startrampe'],
      items: ['Raketentreibstoff', 'Hitzeschild-Kern', 'Bahnrechner', 'Mondstein'], neu: true },
    { name: 'Zukunft',        vis: 8, m: [8, 9], cannon: 'Railgun',         flyer: 'Drohne',         obstacles: ['Energieschild', 'Orbitaltor'],
      items: ['Magnetspulen', 'Plasmakern', 'KI-Zielsystem', 'Quantenglück'] },
  ];
  AGES.forEach(A => { if (A.gun == null) A.gun = A.vis; }); // gun: Kanone und Schütze (Runde 9: die vier neuen Zeitalter haben eigene, 9–12)
  // Alte Zeitalter-Nummern (bis v0.9.5, 9 Zeitalter) → neue Nummern
  const OLD_AGE = [0, 2, 3, 4, 6, 7, 9, 10, 12];
  const ageRangeOld = a => P.r0 * Math.pow(3.125, a); // Reichweite zu Beginn eines alten Zeitalters (für Challenge-Positionen)

  // Ressourcen. Zeitalter a braucht MATS[a] und MATS[a+1].
  const MATS = [
    { id: 'holz',    name: 'Holz',         icon: '🪵', place: 'Wald' },
    { id: 'stein',   name: 'Stein',        icon: '🪨', place: 'Steinbruch' },
    { id: 'bronze',  name: 'Bronze',       icon: '🥉', place: 'Schmelzofen' },
    { id: 'eisen',   name: 'Eisen',        icon: '⛓️', place: 'Eisenmine' },
    { id: 'seil',    name: 'Seile',        icon: '🪢', place: 'Seilerei' },
    { id: 'stahl',   name: 'Stahl',        icon: '🗡️', place: 'Schmiede' },
    { id: 'pulver',  name: 'Schießpulver', icon: '💥', place: 'Pulvermühle' },
    { id: 'zahnrad', name: 'Zahnräder',    icon: '⚙️', place: 'Dampfwerk' },
    { id: 'chip',    name: 'Elektronik',   icon: '💾', place: 'Chipfabrik' },
    { id: 'plasma',  name: 'Plasma',       icon: '🔮', place: 'Fusionsreaktor' },
  ];
  MATS.forEach((m, i) => { m.age = AGES.findIndex(A => A.m.includes(i)); });

  // ---------- Hindernisse ----------
  // Ein Hindernis besteht aus Teilen (Mauer, Turm, Flaggen …). Maße in Einheiten u = 4 % der Entfernung.
  // kind: wall/tower/block (Bauteile), flag/banner (Fahnen am Mast), balloon (fliegt, an Leine), shield (bewegt sich hoch/runter), cart (fährt hin und her)
  // on: steht auf Teil Nr. on – wird das zerstört, fällt es herunter. mv: Bewegung [ax, ay, Frequenz] in u.
  const KIND_HP = { wall: 1.2, tower: 1.5, block: 0.9, flag: 0.6, banner: 0.7, balloon: 0.5, shield: 1.0, cart: 0.9 };
  const T = (kind, dx, y, w, h, extra) => Object.assign({ kind, dx, y, w, h }, extra || {});
  const TEMPLATES = [
    [T('wall', 0, 0, 1.4, 2.2), T('tower', 1.6, 0, 1.2, 4.4), T('flag', 1.75, 5.6, 1, 1)],
    [T('wall', 0, 0, 1.4, 2), T('block', 0.2, 2, 1, 1, { on: 0 }), T('tower', 1.8, 0, 1.2, 3.8), T('banner', 1.95, 4.9, 1, 1)],
    [T('wall', 0, 0, 1.2, 1.6), T('balloon', 0.8, 4.6, 0.9, 1.1, { mv: [0, 0.5, 1.3] }), T('wall', 1.6, 0, 1.2, 2.4), T('flag', 1.75, 3.3, 0.9, 0.9)],
    [T('tower', 0, 0, 1.2, 4.2), T('flag', 0.15, 5.4, 1, 1), T('shield', 1.45, 2, 0.45, 1.5, { mv: [0, 1.3, 0.8] }), T('wall', 2.1, 0, 1.4, 2.4), T('block', 2.3, 2.4, 1, 1, { on: 3 })],
    [T('wall', 0, 0, 1.6, 1.6), T('block', 0.1, 1.6, 1.4, 1.3, { on: 0 }), T('block', 0.3, 2.9, 1, 1, { on: 1 }), T('tower', 2.3, 0, 1.2, 3.4), T('balloon', 3.9, 5.2, 0.9, 1.1, { mv: [0, 0.6, 1.1] })],
    [T('wall', 0, 0, 1, 1.8), T('block', 0, 1.8, 1, 0.9, { on: 0 }), T('tower', 1.1, 0, 1.3, 4.8), T('banner', 1.25, 5.9, 1, 1), T('cart', 3.2, 0, 1.3, 1, { mv: [0.8, 0, 0.6] }), T('balloon', 2, 7.4, 0.9, 1.1, { mv: [0.7, 0.4, 0.9] })],
  ];
  const ageRange = a => P.r0 * Math.pow(Math.pow(P.kraftF, P.steps) * P.ageR, a);
  const OBS = [];
  AGES.forEach((A, a) => {
    // Positionen von hinten nach vorn: das letzte Hindernis endet vor der maximalen Reichweite, keine Überlappung
    const r = ageRange(a), RmA = r * Math.pow(P.kraftF, P.steps), tpls = AGES[a].obstacles.map((_, k) => TEMPLATES[a <= 3 ? a + k : 3 + ((a + k) % 3)]);
    const ats = []; let limit = 0.95 * RmA;
    for (let k = tpls.length - 1; k >= 0; k--) {
      const wU = Math.max(...tpls[k].map(t => t.dx + t.w + (t.mv ? t.mv[0] : 0)));
      ats[k] = Math.min(r * P.obsX[k], limit / (1 + 0.04 * wU));
      limit = ats[k] - 0.04 * r;
    }
    A.obstacles.forEach((name, k) => buildObs(A, a, k, name, tpls[k], ats[k], RmA));
  });
  function buildObs(A, a, k, name, tpl, at, RmA) {
    const u = at * 0.04;
    const parts = tpl.map((t, i) => ({ kind: t.kind, x: at + t.dx * u, y: t.y * u, w: t.w * u, h: t.h * u, on: t.on == null ? -1 : t.on,
      mv: t.mv ? { ax: t.mv[0] * u, ay: t.mv[1] * u, f: t.mv[2], ph: (a * 3 + k + i) * 1.7 } : null,
      hp: Math.round(P.hp0 * Math.pow(P.hpG, a) * (1 + P.hpK * k) * KIND_HP[t.kind]) }));
    // Erreichbarkeit sichern: jedes Teil muss mit voll ausgebauter Kanone des Zeitalters treffbar sein
    const Rm = RmA;
    parts.forEach(p => { if (p.on >= 0) return; const xc = p.x + p.w / 2 + (p.mv ? p.mv.ax : 0), lim = 0.8 * (Rm * Rm - xc * xc) / (2 * Rm), top = p.y + p.h + (p.mv ? p.mv.ay : 0);
      if (top > lim) p.y = Math.max(p.mv ? p.mv.ay : 0, p.y - (top - lim)); });
    const end = Math.max(...parts.map(p => p.x + p.w + (p.mv ? p.mv.ax : 0)));
    OBS.push({ id: OBS.length, age: a, vis: A.vis, k, name, at, end, u, parts, top: Math.max(...parts.map(p => p.y + p.h + (p.mv ? p.mv.ay : 0))) });
  }
  // Standhöhe eines Teils: steht es auf einem zerstörten Teil, rutscht es auf dessen Unterlage
  function partLevel(o, hp, i) {
    const p = o.parts[i];
    if (p.on < 0) return p.y;
    return partLevel(o, hp, p.on) + (hp[p.on] > 0 ? o.parts[p.on].h : 0);
  }
  // Aktuelle Position (links unten) eines Teils zur Zeit t; ys = geglättete Standhöhen (Fall-Animation)
  function partPos(o, i, t, ys) {
    const p = o.parts[i], y = ys && ys[i] != null ? ys[i] : p.y;
    if (!p.mv) return { x: p.x, y };
    const w = Math.sin(t * p.mv.f + p.mv.ph);
    return { x: p.x + p.mv.ax * w, y: y + p.mv.ay * w };
  }

  // ---------- Challenges ----------
  // type 'ground': Landung im Zielbereich [at-w, at+w]. type 'fly': alle Ziele treffen (Radius r).
  // type 'tower': alle Teile eines Turms zerstören (Teile [dx, y, w, h, auf Teil, Art, Bewegung] in Einheiten u). move: Ziel fährt hin und her (Anteil), moveY: Ziel schwebt auf und ab.
  // Positionen gelten für das Zeitalter minAge; in späteren Zeitaltern wird alles mitskaliert (chalFor).
  // Höhen-Challenge: Positionen relativ zur Start-Reichweite des Zeitalters (x, Höhe, Art, obere Höhe beim Aufzug)
  function hz(id, minAge, name, tg, r, tries, bonus, desc) {
    const R = ageRangeOld(minAge);
    return { id, minAge, name, type: 'fly', heights: true, targets: tg.map(t => [t[0] * R, Math.max(t[1] * R, r * R * 1.05), t[2], t[3] != null ? t[3] * R : null]), r: r * R, move: 0, tries, bonus, desc };
  }
  const CHALLENGES = [
    { id: 'scheibe', minAge: 0,  name: 'Zielscheibe',      type: 'ground', at: 0.035, w: 0.0018, tries: 3, bonus: { dmg: 0.10 }, desc: 'Lande auf der Zielscheibe – 3 Versuche.' },
    { id: 'voegel', minAge: 0,   name: 'Vogelschwarm',     type: 'fly', targets: [[0.02, 0.009], [0.03, 0.016], [0.042, 0.007]], r: 0.0017, move: 0.18, tries: 5, bonus: { gold: 0.10 }, desc: 'Triff 3 fliegende Vögel mit 5 Schüssen.' },
    { id: 'landung', minAge: 0,  name: 'Punktlandung',     type: 'ground', at: 0.05, w: 0.0012, tries: 3, bonus: { gold: 0.15 }, desc: 'Lande genau in der Markierung – 3 Versuche.' },
    { id: 'karren', minAge: 1,   name: 'Fahrendes Ziel',   type: 'ground', at: 0.22, w: 0.006, move: 0.3, sp: 0.8, look: 'cart', tries: 4, bonus: { gold: 0.10 }, desc: 'Ein Karren fährt hin und her – lande genau darauf. 4 Versuche.' },
    { id: 'fern', minAge: 1,     name: 'Fernziel',         type: 'ground', at: 0.3, w: 0.008, tries: 3, bonus: { dmg: 0.10 }, desc: 'Ein Ziel weit hinten – 3 Versuche.' },
    { id: 'turmsturm', minAge: 2, name: 'Turmsturm',       type: 'tower', at: 0.4, u: 0.016, hpF: 1.2, tries: 10, bonus: { dmg: 0.15 }, desc: 'Ein Turm aus 5 Teilen: zerstöre alle mit 10 Schüssen.',
      parts: [[0, 0, 2, 1.6, null, 'wall'], [0, 1.6, 2, 1.6, 0, 'block'], [0.2, 3.2, 1.6, 1.4, 1, 'block'], [0.4, 4.6, 1.2, 1.2, 2, 'tower'], [0.5, 6.2, 1, 0.9, 3, 'flag']] },
    { id: 'ballons', minAge: 2,  name: 'Ballonjagd',       type: 'fly', targets: [[1.0, 0.25], [1.3, 0.4], [1.6, 0.18], [1.9, 0.3]], r: 0.055, move: 0.16, tries: 6, bonus: { dmg: 0.10 }, desc: 'Triff 4 Ballons mit 6 Schüssen.' },
    { id: 'drachen', minAge: 3,  name: 'Drachenfest',      type: 'fly', look: 'kite', targets: [[1.5, 0.5], [2.1, 0.8], [2.7, 0.4]], r: 0.05, move: 0.05, moveY: 0.35, tries: 6, bonus: { gold: 0.10 }, desc: 'Drei Drachen tanzen im Wind – triff alle mit 6 Schüssen.' },
    { id: 'turm', minAge: 4,     name: 'Turmspitze',       type: 'fly', targets: [[5, 1.6]], r: 0.14, move: 0, tries: 3, bonus: { dmg: 0.15 }, desc: 'Triff die Fahne auf dem hohen Turm – 3 Versuche.' },
    { id: 'festung', minAge: 5,  name: 'Festungssturm',    type: 'tower', at: 22, u: 0.8, hpF: 1.2, tries: 14, bonus: { dmg: 0.15 }, desc: 'Zwei Türme, eine Mauer und ein wandernder Schild: zerstöre alle 8 Teile mit 14 Schüssen.',
      parts: [[0, 0, 1.4, 3, null, 'tower'], [0.1, 3, 1.2, 1.2, 0, 'block'], [0.25, 4.6, 1, 0.9, 1, 'flag'], [1.6, 0, 2.2, 1.6, null, 'wall'], [2, 1.6, 1.4, 1, 3, 'block'], [4, 0, 1.4, 3.6, null, 'tower'], [4.15, 5, 1, 0.9, 5, 'banner'], [2.4, 3.4, 0.4, 1.3, null, 'shield', [0, 1.2, 0.9]]] },
    { id: 'zeppelin', minAge: 6, name: 'Zeppelin-Staffel', type: 'fly', targets: [[30, 7], [38, 11], [45, 5], [52, 9], [60, 4]], r: 1.3, move: 0.08, tries: 8, bonus: { gold: 0.20 }, desc: 'Triff 5 Zeppeline mit 8 Schüssen.' },
    { id: 'panzerzug', minAge: 6, name: 'Panzerzug',       type: 'ground', at: 70, w: 1.6, move: 0.25, sp: 1.4, look: 'train', tries: 4, bonus: { gold: 0.15 }, desc: 'Ein Panzerzug rast hin und her – lande genau darauf. 4 Versuche.' },
    { id: 'bunker', minAge: 7,   name: 'Bunkerknacker',    type: 'ground', at: 200, w: 4.5, tries: 3, bonus: { gold: 0.20 }, desc: 'Lande genau auf dem Bunker – 3 Versuche.' },
    // Höhen-Challenges: Ziele auf dem Boden ('ground'), auf Podesten ('post') und auf Aufzügen ('lift', fährt von unten nach oben)
    hz('hoehen', 0, 'Höhenparcours', [[0.4, 0, 'ground'], [0.58, 0.2, 'post'], [0.72, 0.03, 'lift', 0.17]], 0.03, 6, { gold: 0.10 }, 'Drei Ziele: eins am Boden, eins auf einem Podest, eins fährt auf und ab. 6 Schüsse.'),
    hz('stufen', 2, 'Stufenziele', [[0.35, 0, 'ground'], [0.5, 0.15, 'post'], [0.65, 0.25, 'post'], [0.8, 0.02, 'lift', 0.12]], 0.028, 7, { dmg: 0.10 }, 'Vier Ziele auf verschiedenen Höhen, das letzte auf einem Aufzug. 7 Schüsse.'),
    hz('aufzug', 4, 'Aufzugturm', [[0.45, 0.05, 'lift', 0.35], [0.62, 0.3, 'post'], [0.78, 0.02, 'lift', 0.18], [0.9, 0, 'ground']], 0.025, 7, { dmg: 0.15 }, 'Zwei Aufzüge, ein hohes Podest und ein Bodenziel. 7 Schüsse.'),
    hz('daecher', 7, 'Dächerjagd', [[0.4, 0.1, 'post'], [0.55, 0.28, 'post'], [0.7, 0.2, 'post'], [0.85, 0.02, 'lift', 0.1]], 0.022, 7, { gold: 0.20 }, 'Ziele auf Dächern verschiedener Höhe, eins auf einem Lastenaufzug. 7 Schüsse.'),
    // Runde 7 (Nico): fahrendes Sprungbrett katapultiert die Kugel nach oben, dort hängt ein Ziel an der Decke
    { id: 'katapult', minAge: 1, name: 'Katapult zur Decke', type: 'bounce', at: 0.13, w: 0.009, move: 0.3, sp: 0.8, ceil: 0.12, targets: [[0.13, 0.108]], r: 0.012, tries: 5, bonus: { dmg: 0.15 }, desc: 'Lande auf dem fahrenden Sprungbrett: es katapultiert die Kugel nach oben. Triff dort das Ziel an der Decke. 5 Versuche.' },
    { id: 'deckensturm', minAge: 5, name: 'Deckensturm', type: 'bounce', at: 12, w: 0.7, move: 0.35, sp: 1.25, tmove: 0.05, ceil: 11, targets: [[10.2, 10.3], [13.8, 10.3]], r: 0.7, tries: 7, bonus: { gold: 0.20 }, desc: 'Ein schnelles Sprungbrett und zwei Ziele an der Decke: triff beide mit 7 Schüssen.' },
    { id: 'satellit', minAge: 8, name: 'Satellitenjagd',   type: 'fly', targets: [[500, 160], [620, 110], [700, 190], [780, 80]], r: 14, move: 0.06, tries: 6, bonus: { dmg: 0.25 }, desc: 'Triff 4 Satelliten mit 6 Schüssen.' },
  ];
  // Positionen sind für die alten 9 Zeitalter angegeben: Zeitalter umnummerieren, Maßstab merken
  CHALLENGES.forEach(c => { c.base = ageRangeOld(c.minAge); c.minAge = OLD_AGE[c.minAge]; });
  // Challenge passend zum aktuellen Zeitalter: alles wird auf die Reichweite des Zeitalters skaliert, damit sie spielbar bleibt
  function chalFor(s, c) {
    const k = ageRange(Math.max(s.age, c.minAge)) / c.base, m = x => x == null ? x : x * k;
    return Object.assign({}, c, { k, at: m(c.at), w: m(c.w), r: m(c.r), u: m(c.u), ceil: m(c.ceil), targets: c.targets && c.targets.map(t => [t[0] * k, t[1] * k, t[2], t[3] != null ? t[3] * k : null]) });
  }
  const BONUS_NAME = { dmg: 'Schaden', range: 'Reichweite', gold: 'Gold' };
  function bonusText(b) { return Object.keys(b).map(k => '+' + Math.round(b[k] * 100) + ' % ' + BONUS_NAME[k]).join(', '); }
  function chBonus(s, key) { return (1 + P.wsMeister * W(s, 'meister')) * CHALLENGES.reduce((sum, c) => sum + (s.ch[c.id] && c.bonus[key] ? c.bonus[key] : 0), 0); }

  // ---------- Zeitsprung & Zeitwerkstatt (permanent) ----------
  // Kosten je Stufe = base × wsG^Stufe. Bewusst andere Werte als die Challenges (die geben Schaden/Gold als feste Boni).
  const WORKSHOP = [
    { id: 'ader',    br: 'Wirtschaft', icon: '💰', name: 'Goldader',          max: 10, base: 2, eff: l => '+' + pc(P.wsAder * l) + ' % Gold' },
    { id: 'haende',  br: 'Wirtschaft', icon: '👷', name: 'Fleißige Hände',    max: 8,  base: 3, eff: l => 'Arbeiter +' + pc(P.wsHaende * l) + ' % schneller' },
    { id: 'schlag',  br: 'Wirtschaft', icon: '⛏️', name: 'Kräftige Schläge',  max: 6,  base: 2, eff: l => '+' + pc(P.wsSchlag * l) + ' % Abbau pro Klick' },
    { id: 'lauf',    br: 'Kanone',     icon: '🎯', name: 'Erbstück-Lauf',     max: 10, base: 3, eff: l => '+' + pc(P.wsLauf * l) + ' % Reichweite' },
    { id: 'kugel',   br: 'Kanone',     icon: '💥', name: 'Zeitgehärtete Kugeln', max: 10, base: 3, eff: l => '+' + pc(P.wsKugel * l) + ' % Schaden' },
    { id: 'krit',    br: 'Kanone',     icon: '🎯', name: 'Scharfes Auge',     max: 5,  base: 4, eff: l => 'Kritische Treffer +' + pc(P.wsKrit * l) + ' % Schaden' },
    { id: 'vogel',   br: 'Kanone',     icon: '🐦', name: 'Vogelflüsterer',    max: 5,  base: 3, eff: l => 'Vogel-Schub +' + pc(P.wsVogel * l) + ' %' },
    { id: 'hand',    br: 'Kanone',     icon: '🟩', name: 'Ruhige Hand',       max: 5,  base: 4, eff: l => 'Grüne Zone +' + 2 * l + ' Punkte in jedem Zeitalter' },
    { id: 'stern',   br: 'Kanone',     icon: '⭐', name: 'Sternenfänger',     max: 3,  base: 4, eff: l => '+' + l + ' Sterne pro Schuss' },
    { id: 'kapital', br: 'Erbe',       icon: '🪙', name: 'Startkapital',      max: 5,  base: 3, eff: l => 'Start mit ' + startGold(l) + ' Gold' },
    { id: 'stamm',   br: 'Erbe',       icon: '🧑‍🔧', name: 'Stammarbeiter',     max: 5,  base: 6, eff: l => '+' + l + ' Arbeiter in jeder freigeschalteten Ressource' },
    { id: 'kiste',   br: 'Erbe',       icon: '🔨', name: 'Werkzeugkiste',     max: 3,  base: 6, eff: l => 'Werkzeug startet auf Stufe ' + (1 + l) },
    { id: 'plaene',  br: 'Erbe',       icon: '📜', name: 'Alte Pläne',        max: 6,  base: 5, eff: l => 'Kanonen-Upgrades −' + pc(P.wsPlaene * l) + ' % Kosten' },
    { id: 'segen',   br: 'Erbe',       icon: '⛩️', name: 'Schreinsegen',      max: 5,  base: 5, eff: l => 'Schreine wirken +' + pc(P.wsSegen * l) + ' % stärker' },
    { id: 'linse',   br: 'Zeit',       icon: '🔮', name: 'Splitterlinse',     max: 10, base: 5, eff: l => '+' + pc(P.wsLinse * l) + ' % Zeitsplitter' },
    { id: 'naechte', br: 'Zeit',       icon: '🌙', name: 'Lange Nächte',      max: 4,  base: 4, eff: l => 'Offline-Limit ' + (8 + 4 * l) + ' h' },
    { id: 'glueck',  br: 'Zeit',       icon: '🍀', name: 'Glückskind',        max: 4,  base: 4, eff: l => 'Gute Ereignisse ' + (100 + 50 * l) + ' % so häufig' },
    { id: 'trainer', br: 'Zeit',       icon: '🏋️', name: 'Trainingseifer',    max: 4,  base: 5, eff: l => 'Trainings-Boni +' + pc(P.wsTrainer * l) + ' %' },
    { id: 'meister', br: 'Zeit',       icon: '🏆', name: 'Challenge-Meister', max: 5,  base: 4, eff: l => 'Challenge-Boni +' + pc(P.wsMeister * l) + ' %' },
    { id: 'zeitzone', br: 'Zeit',      icon: '⏳', name: 'Zeitreise-Start',   max: 5,  base: 25, costs: [25, 60, 140, 300, 600], eff: l => 'Nach dem Zeitsprung Start in der ' + AGES[ZEIT_START[l]].name + ' (Hindernisse davor zerstört, Upgrades davor geschenkt)' },
    { id: 'blick',   br: 'Zeit',       icon: '🔭', name: 'Weitblick',         max: 4,  base: 3, eff: l => 'Flugbahn-Vorschau +' + 5 * l + ' %' },
    // Munition (Nico): dauerhafte Verbesserungen der Munitionsarten
    { id: 'vorrat',  br: 'Munition',   icon: '📦', name: 'Munitionsvorrat',   max: 5,  base: 4, eff: l => 'Start mit ' + 2 * l + ' Stück jeder Munition, Munition −' + 10 * l + ' %' },
    { id: 'huepfer', br: 'Munition',   icon: '🏀', name: 'Gummikern',         max: 4,  base: 3, eff: l => 'Hüpfkugel springt ' + (3 + l) + '-mal' },
    { id: 'spitze',  br: 'Munition',   icon: '🏹', name: 'Stahlspitzen',      max: 4,  base: 3, eff: l => 'Pfeil ×' + String(3 + 0.5 * l).replace('.', ',') + ' Schaden an Hindernissen' },
    { id: 'zuender', br: 'Munition',   icon: '💣', name: 'Doppelzünder',      max: 4,  base: 4, eff: l => 'Sprengkugel: Explosion ' + (60 + 15 * l) + ' % Flächenschaden, größerer Radius' },
    { id: 'bohrkopf', br: 'Munition',  icon: '🔩', name: 'Diamantbohrer',     max: 3,  base: 4, eff: l => 'Bohrkugel durchbohrt ' + (3 + l) + ' Teile' },
    { id: 'magnetfeld', br: 'Munition', icon: '🧲', name: 'Starkmagnet',      max: 4,  base: 3, eff: l => 'Magnetkugel zieht Sterne aus ' + (100 + 30 * l) + ' % Entfernung an' },
    { id: 'goldguss', br: 'Munition',  icon: '💰', name: 'Goldguss',          max: 3,  base: 5, eff: l => 'Goldkugel ×' + (3 + l) + ' Gold' },
    // Farm (Nico): dauerhafte Farm-Upgrades, gelten für jede neue Farm nach dem Zeitsprung
    { id: 'daumen',  br: 'Farm',       icon: '🌾', name: 'Grüner Daumen',     max: 6,  base: 4, eff: l => 'Farm-Ernte +' + pc(P.wsDaumen * l) + ' %' },
    { id: 'ewig',    br: 'Farm',       icon: '🧪', name: 'Ewiger Dünger',     max: 5,  base: 3, eff: l => 'Saat wächst +' + 15 * l + ' % schneller' },
    { id: 'acker',   br: 'Farm',       icon: '🟫', name: 'Großer Acker',      max: 4,  base: 3, eff: l => 'Start mit ' + (3 + l) + ' Beeten' },
    { id: 'erbsaat', br: 'Farm',       icon: '🌻', name: 'Erbsaat',           max: 4,  base: 4, eff: l => 'Start mit ' + (l + 1) + ' Sorten: ' + CROPS.slice(0, l + 1).map(c => c.name).join(', ') },
    { id: 'beutel',  br: 'Farm',       icon: '👜', name: 'Saatbeutel',        max: 4,  base: 2, eff: l => 'Start mit ' + 10 * l + ' Saatgut je Sorte, Saatgut −' + 10 * l + ' %' },
    { id: 'stammbot', br: 'Farm',      icon: '🤖', name: 'Stamm-Bots',        max: 5,  base: 5, eff: l => 'Start mit ' + ['Gieß', 'Ernte', 'Säe', 'Saatgut', 'Händler'].slice(0, l).join('-, ') + '-Bot' },
  ];
  function pc(x) { return Math.round(x * 100); }
  function startGold(l) { return l ? Math.round(30 * Math.pow(3, l - 1)) : 0; }
  function newMeta() { return { sp: 0, earned: 0, jumps: 0, upg: {}, winBonus: false, bestRun: 0, skins: {}, train: { n: 0, dmg: 0, range: 0, gold: 0 } }; }
  const W = (s, id) => (s && s.meta && s.meta.upg[id]) || 0;
  function wsCost(s, w) { const l = W(s, w.id); return w.costs ? w.costs[Math.min(l, w.costs.length - 1)] : Math.round(w.base * Math.pow(P.wsG, l)); }
  function wsList(s) { return WORKSHOP.map(w => { const lv = W(s, w.id); return { w, lv, maxed: lv >= w.max, cost: lv >= w.max ? 0 : wsCost(s, w), now: lv ? w.eff(lv) : '–', next: lv < w.max ? w.eff(lv + 1) : null }; }); }
  function wsBuy(s, id) {
    const w = WORKSHOP.find(x => x.id === id); if (!w) return false;
    const lv = W(s, id), c = wsCost(s, w);
    if (lv >= w.max || s.meta.sp < c) return false;
    s.meta.sp -= c; s.meta.upg[id] = lv + 1;
    if (s.farm && ['acker', 'erbsaat', 'beutel', 'stammbot'].includes(id)) farmMeta(s, s.farm); // gilt sofort für die laufende Farm
    if (id === 'kiste') s.res.forEach(r => { r.tool = Math.max(r.tool, 1 + lv + 1); }); // gilt sofort
    if (id === 'kapital' && s.age === 0 && s.shots === 0) s.gold += startGold(lv + 1) - startGold(lv); // direkt nach dem Sprung gilt es sofort
    return true;
  }
  // Zeitsplitter, die ein Sprung jetzt bringen würde
  function splitterFor(s, km) {
    if (km < P.spMin) return 0;
    return Math.floor(P.spK * Math.pow(km, P.spExp) * (1 + P.wsLinse * W(s, 'linse')));
  }
  function jumpPreview(s) {
    const km = s.runRec || 0, n = splitterFor(s, km);
    const win = km >= P.goal && !s.meta.winBonus ? P.spWin : 0;
    // nächster Splitter: kleinste Distanz, ab der es einen mehr gibt
    const f = 1 + P.wsLinse * W(s, 'linse'), nextKm = km < P.spMin ? P.spMin : Math.pow((n + 1) / (P.spK * f), 1 / P.spExp);
    return { km, n: n + win, base: n, win, nextKm, can: km >= P.spMin };
  }
  const jumpUnlocked = s => s.meta.jumps > 0 || (s.runRec || 0) >= P.spMin;
  // Zeitsprung: neuer Lauf in der Steinzeit, Meta-Daten bleiben
  function rebirth(s) {
    const pv = jumpPreview(s);
    if (!pv.can) return null;
    const m = s.meta;
    m.sp += pv.n; m.earned += pv.n; m.jumps++; m.bestRun = Math.max(m.bestRun, pv.km);
    if (pv.win) m.winBonus = true;
    const n = newState(m);
    ['name', 'ch', 'st', 'record', 'won', 'angle', 'power'].forEach(k => { if (s[k] !== undefined) n[k] = s[k]; });
    startLater(n, ZEIT_START[W(n, 'zeitzone')]);
    return { s: n, got: pv.n, km: pv.km };
  }

  // Zeitreise-Start (Nico): Lauf beginnt in einem späteren Zeitalter. Hindernisse davor gelten als zerstört,
  // Upgrades davor als gekauft (über ageUp), dazu etwas Startgold passend zum Zeitalter.
  const ZEIT_START = [0, 2, 3, 4, 6, 7]; // Zeitreise-Start: Bronzezeit … Renaissance
  function startLater(s, age) {
    age = Math.min(age, AGES.length - 1);
    while (s.age < age) { OBS.filter(o => o.age === s.age).forEach(o => { s.oh[o.id] = s.oh[o.id].map(() => 0); }); if (!ageUp(s)) break; }
    s.freeUpg = 0;
    if (age > 0) s.gold += 10 * goldUnit(s);
  }
  // ---------- Munition (Gold, verbraucht sich, gilt für diesen Lauf) ----------
  // Preis je Stück in „Schüssen“: Gold, das ein normaler Schuss auf volle Reichweite zu Beginn des Zeitalters bringt
  const AMMO = [
    { id: 'kugel',  icon: '⚫', name: 'Kugel',        price: 0,   desc: 'Die normale Munition. Unbegrenzt.' },
    { id: 'pfeil',  icon: '🏹', name: 'Pfeil',        price: 1.2, desc: '×3 Schaden an Hindernissen, fliegt aber 15 % weniger weit.' },
    { id: 'spreng', icon: '💣', name: 'Sprengkugel',  price: 1.0, desc: 'Trifft sie ein Hindernis, macht sie Schaden und explodiert: Flächenschaden an den Teilen daneben. Am Boden explodiert sie und schleudert sich weit nach vorn.' },
    { id: 'bohrer', icon: '🔩', name: 'Bohrkugel',    price: 1.6, desc: 'Durchbohrt bis zu 3 Teile und macht an jedem vollen Schaden.' },
    { id: 'huepf',  icon: '🏀', name: 'Hüpfkugel',    price: 0.6, desc: 'Springt nach der Landung noch 3-mal weiter.' },
    { id: 'gold',   icon: '💰', name: 'Goldkugel',    price: 1.3, desc: 'Dreifaches Gold für diesen Schuss.' },
    { id: 'magnet', icon: '🧲', name: 'Magnetkugel',  price: 0.9, desc: 'Zieht goldene Sterne in der Nähe an.' },
    // Runde 7 (Nico): mehr Kugeln
    { id: 'feder',  icon: '🪶', name: 'Federkugel',   price: 0.8, desc: 'Ganz leicht: fliegt 40 % weiter, macht aber nur halben Schaden.' },
    { id: 'rakete', icon: '🚀', name: 'Raketenkugel', price: 1.5, desc: 'Zündet am höchsten Punkt einen Raketenschub und schießt noch einmal kräftig nach vorn.' },
    { id: 'blitz',  icon: '⚡', name: 'Blitzkugel',   price: 1.4, desc: 'Ein Kettenblitz springt vom getroffenen Teil auf bis zu 3 weitere Teile (60 % Schaden).' },
    { id: 'riesen', icon: '🪨', name: 'Felsbrocken',  price: 1.2, desc: 'Riesig und schwer: doppelter Schaden, fliegt aber 15 % weniger weit.' },
    { id: 'klee',   icon: '🍀', name: 'Glückskugel',  price: 1.1, desc: 'Jeder Schuss mit ihr ist ein kritischer Treffer.' },
  ];
  // Beschreibung mit den Werten der Zeitwerkstatt-Munitions-Upgrades
  function ammoDesc(s, id) {
    const W_ = k => W(s, k), f = x => String(x).replace('.', ',');
    return ({ pfeil: '×' + f(3 + 0.5 * W_('spitze')) + ' Schaden an Hindernissen, fliegt aber 15 % weniger weit.',
      spreng: 'Trifft sie ein Hindernis, macht sie Schaden und explodiert: ' + (60 + 15 * W_('zuender')) + ' % Flächenschaden an den Teilen daneben. Am Boden explodiert sie und schleudert sich weit nach vorn.',
      bohrer: 'Durchbohrt bis zu ' + (3 + W_('bohrkopf')) + ' Teile und macht an jedem vollen Schaden.',
      huepf: 'Springt nach der Landung noch ' + (3 + W_('huepfer')) + '-mal weiter.',
      gold: (3 + W_('goldguss')) + '-faches Gold für diesen Schuss.',
      magnet: 'Zieht goldene Sterne in der Nähe an' + (W_('magnetfeld') ? ' (Reichweite +' + 30 * W_('magnetfeld') + ' %)' : '') + '.' })[id] || AMMO.find(a => a.id === id).desc;
  }
  const AMMO_PACK = 5;
  const goldUnit = s => Math.max(1, Math.round(P.g0 * Math.pow(ageRange(s.age) * 10, P.gExp) * Math.pow(P.gluckF, s.lv.gluck)));
  const ammoCost = (s, id) => { const a = AMMO.find(x => x.id === id); return Math.max(5, Math.round(a.price * AMMO_PACK * goldUnit(s) * (1 - 0.1 * W(s, 'vorrat')) * (1 - Math.min(0.6, shrineSum(s).ammo)))); };
  function buyAmmo(s, id) {
    const a = AMMO.find(x => x.id === id); if (!a || !a.price) return false;
    const c = ammoCost(s, id); if (s.gold < c) return false;
    s.gold -= c; s.ammo[id] = (s.ammo[id] || 0) + AMMO_PACK; return true;
  }
  // Schuss-Bot (Runde 9, Nico): lädt und löst die Kanone selbst aus, sobald die Leiste im grünen Bereich ist.
  // Anfangs sehr langsam (12 s Pause zwischen den Schüssen), jede Stufe schneller. Gilt für diesen Lauf.
  const GBOT_WAIT = [12, 9, 7, 5.2, 3.8, 2.7, 1.8, 1.1, 0.6], GBOT_MAX = GBOT_WAIT.length;
  const gbotLv = s => (s.gbot && s.gbot.lv) || 0;
  const gbotWait = (s, lv) => GBOT_WAIT[Math.max(0, Math.min(GBOT_MAX, lv == null ? gbotLv(s) : lv) - 1)];
  const gbotCost = s => Math.round(goldUnit(s) * 30 * Math.pow(2.3, gbotLv(s)));
  function buyGBot(s) {
    const lv = gbotLv(s), c = gbotCost(s); if (lv >= GBOT_MAX || s.gold < c) return false;
    s.gold -= c; s.gbot = { lv: lv + 1, on: s.gbot ? s.gbot.on !== false : true }; return true;
  }
  // ---------- Skins (Runde 10, Nico): mit Gold kaufen, bleiben über Zeitsprünge erhalten (meta) ----------
  // Kleidungsfarben je Zeitalter (z. B. Raumanzüge in der Zukunft) und Kugel-Skins nur für die normale Kugel (gleich stark, anderes Aussehen)
  const OUTFIT_COLS = [
    { id: 'rot', name: 'Rot', top: '#c0392b', trim: '#f2c14e', leg: '#5a2a2a', p: 1 },
    { id: 'blau', name: 'Blau', top: '#2f6fb2', trim: '#e9eef7', leg: '#1f3a5c', p: 1 },
    { id: 'gruen', name: 'Grün', top: '#3f8a4a', trim: '#e0b84a', leg: '#2a4a30', p: 1 },
    { id: 'lila', name: 'Lila', top: '#7a4ab8', trim: '#ffd23f', leg: '#3a2a5c', p: 1.3 },
    { id: 'weiss', name: 'Weiß', top: '#f2f2f2', trim: '#4be3ff', leg: '#c4ccd9', p: 1.3 },
    { id: 'schwarz', name: 'Schwarz', top: '#2b2b30', trim: '#e2473b', leg: '#1b1b1f', p: 1.6 },
    { id: 'pink', name: 'Pink', top: '#ff6fae', trim: '#ffffff', leg: '#a03a6a', p: 1.6 },
    { id: 'gold', name: 'Gold', top: '#d9a93a', trim: '#fff1a8', leg: '#8a6a1a', p: 3 },
  ];
  const BALL_SKINS = [
    { id: 'std', name: 'Standard', p: 0 }, { id: 'melone', name: 'Wassermelone', p: 1 }, { id: 'leder', name: 'Lederball', p: 1 }, { id: 'korb', name: 'Korbball', p: 1 },
    { id: 'kuerbis', name: 'Kürbis', p: 1.2 }, { id: 'schnee', name: 'Schneeball', p: 1.2 }, { id: 'smiley', name: 'Smiley', p: 1.5 }, { id: 'auge', name: 'Augapfel', p: 1.5 },
    { id: 'planet', name: 'Planet', p: 2 }, { id: 'lava', name: 'Lavakugel', p: 2 }, { id: 'disko', name: 'Diskokugel', p: 2.5 }, { id: 'regenbogen', name: 'Regenbogen', p: 3 },
  ];
  const skinMeta = s => { const m = s.meta; m.colors = m.colors || {}; m.balls = m.balls || { own: { std: 1 }, sel: 'std' }; return m; };
  const colorCost = (s, id) => Math.round(goldUnit(s) * 25 * OUTFIT_COLS.find(x => x.id === id).p);
  const ballCost = (s, id) => Math.round(goldUnit(s) * 30 * BALL_SKINS.find(x => x.id === id).p);
  const colorOf = (s, age) => { const e = skinMeta(s).colors[age]; return e && e.sel ? OUTFIT_COLS.find(x => x.id === e.sel) || null : null; };
  function buyColor(s, id) { // kaufen oder (wenn schon gekauft) anziehen; nochmal = ausziehen
    const m = skinMeta(s), e = m.colors[s.age] = m.colors[s.age] || { own: {}, sel: '' };
    if (e.own[id]) { e.sel = e.sel === id ? '' : id; return 'sel'; }
    const c = colorCost(s, id); if (s.gold < c) return null; s.gold -= c; e.own[id] = 1; e.sel = id; return 'buy';
  }
  function buyBall(s, id) {
    const m = skinMeta(s), b = m.balls; if (b.own[id]) { b.sel = id; return 'sel'; }
    const c = ballCost(s, id); if (s.gold < c) return null; s.gold -= c; b.own[id] = 1; b.sel = id; return 'buy';
  }
  // ---------- Werkbank (Runde 10): Anbauteile selbst craften (Minispiel), dauerhaft, je 3 Stufen ----------
  const CRAFTS = [
    { id: 'rohr', icon: '🔩', name: 'Geschmiedetes Rohr', k: 'range', per: 0.03, txt: 'Reichweite', game: 'Rohr schmieden: Tippe, wenn der Hammer im goldenen Bereich ist. 6 gute Schläge, höchstens 10 Versuche.' },
    { id: 'form', icon: '⚙️', name: 'Gegossene Kugelform', k: 'dmg', per: 0.03, txt: 'Schaden', game: 'Kugeln gießen: Halte gedrückt zum Gießen und lass zwischen den Linien los. 3 von 4 Formen müssen passen.' },
    { id: 'lunte', icon: '🧶', name: 'Geflochtene Zündschnur', k: 'gold', per: 0.03, txt: 'Gold', game: 'Zündschnur flechten: Merk dir die Reihenfolge der Stränge und tippe sie nach. 3 Runden.' },
    { id: 'visier', icon: '🔭', name: 'Geschliffenes Visier', k: 'preview', per: 0.05, txt: 'längere Flugbahn-Vorschau', game: 'Linse schleifen: Kreise mit dem Finger im hellen Ring, bis die Linse glänzt. Nicht 3-mal verrutschen.' },
  ];
  const CRAFT_MAX = 3;
  const craftLv = (s, id) => ((s.meta && s.meta.craft) || {})[id] || 0;
  const craftCost = (s, id) => Math.round(goldUnit(s) * 12 * Math.pow(2.2, craftLv(s, id)));
  function craftBonus(s) { const b = { range: 0, dmg: 0, gold: 0, preview: 0 }; CRAFTS.forEach(d => { b[d.k] += d.per * craftLv(s, d.id); }); return b; }
  function payCraft(s, id) { const c = craftCost(s, id); if (craftLv(s, id) >= CRAFT_MAX || s.gold < c) return false; s.gold -= c; return true; }
  function craftDone(s, id) { s.meta.craft = s.meta.craft || {}; s.meta.craft[id] = Math.min(CRAFT_MAX, craftLv(s, id) + 1); }
  // Nimmt eine Munition aus dem Vorrat (Standardkugel, wenn nichts mehr da ist)
  function takeAmmo(s) {
    const id = s.ammoSel || 'kugel';
    if (id === 'kugel' || !(s.ammo[id] > 0)) { s.ammoSel = 'kugel'; return 'kugel'; }
    s.ammo[id]--; if (s.ammo[id] <= 0) s.ammoSel = 'kugel';
    return id;
  }

  // ---------- Schreine (Gold, dauerhafte Prozent-Boni für diesen Lauf) ----------
  const SHRINE = [
    { k: 'dmg',   icon: '🔥', name: 'Schrein der Kraft',    lo: 5, hi: 15, txt: '% Schaden' },
    { k: 'range', icon: '🌬️', name: 'Schrein des Windes',   lo: 3, hi: 10, txt: '% Reichweite' },
    { k: 'gold',  icon: '💰', name: 'Schrein des Reichtums', lo: 6, hi: 15, txt: '% Gold' },
    { k: 'work',  icon: '⚒️', name: 'Schrein des Fleißes',  lo: 8, hi: 20, txt: '% Arbeitstempo' },
    { k: 'crit',  icon: '⚡', name: 'Schrein des Blitzes',  lo: 10, hi: 25, txt: '% kritischer Schaden' },
    // Runde 7 (Nico): mehr Schreine
    { k: 'star',  icon: '⭐', name: 'Sternwarte',           lo: 20, hi: 50, txt: '% Sternengold' },
    { k: 'farm',  icon: '🌾', name: 'Erntetempel',          lo: 10, hi: 25, txt: '% Farm-Erlös' },
    { k: 'zone',  icon: '🎯', name: 'Garten der Ruhe',      lo: 2,  hi: 6,  txt: '% grüne Zone' },
    { k: 'ammo',  icon: '⚒️', name: 'Schmiede-Schrein',     lo: 10, hi: 25, txt: '% günstigere Munition' },
  ];
  function shrineSum(s) {
    const o = { dmg: 0, range: 0, gold: 0, work: 0, crit: 0, star: 0, farm: 0, zone: 0, ammo: 0 }, f = 1 + P.wsSegen * W(s, 'segen');
    (s.shrines || []).forEach(x => { o[x.k] += x.v / 100 * f; });
    return o;
  }
  function rollShrine() { const d = SHRINE[Math.floor(Math.random() * SHRINE.length)], v = d.lo + Math.floor(Math.random() * (d.hi - d.lo + 1)); return { k: d.k, v }; }
  function shrineOffers(s) { if (!s.shrineOffer || s.shrineOffer.length !== 3) s.shrineOffer = [rollShrine(), rollShrine(), rollShrine()]; return s.shrineOffer; }
  // Kosten wachsen mit jedem gekauften Schrein und mit der Stärke des Angebots
  const shrineCost = (s, o) => Math.round(goldUnit(s) * 6 * Math.pow(1.5, (s.shrines || []).length) * (o ? 0.6 + 0.8 * (o.v - SHRINE.find(d => d.k === o.k).lo) / (SHRINE.find(d => d.k === o.k).hi - SHRINE.find(d => d.k === o.k).lo + 1e-9) : 1));
  function buyShrine(s, i) {
    const offers = shrineOffers(s), o = offers[i]; if (!o) return null;
    const c = shrineCost(s, o); if (s.gold < c) return null;
    s.gold -= c; s.shrines.push(o); offers[i] = rollShrine(); return o;
  }
  const rerollCost = s => Math.round(goldUnit(s) * 1.5);
  function rerollShrines(s) { const c = rerollCost(s); if (s.gold < c) return false; s.gold -= c; s.shrineOffer = null; shrineOffers(s); return true; }
  const shrineText = o => { const d = SHRINE.find(x => x.k === o.k); return '+' + o.v + ' ' + d.txt; };

  // ---------- Trainingszentrum (dauerhaft): jedes zerstörte Trainingsziel gibt zufällig +1 % Schaden, Reichweite oder Gold ----------
  function trainBonus(s) { const t = (s.meta && s.meta.train) || { dmg: 0, range: 0, gold: 0 }, f = 1 + P.wsTrainer * W(s, 'trainer'); return { dmg: t.dmg / 100 * f, range: t.range / 100 * f, gold: t.gold / 100 * f }; }
  function trainReward(s) { const k = ['dmg', 'range', 'gold'][Math.floor(Math.random() * 3)]; s.meta.train[k] += 1; s.meta.train.n++; return k; }

  // ---------- Farm (zweite Welt): säen, gießen, ernten, Getreide verkaufen; später Beete, Sorten und Bots kaufen ----------
  // Preise in „Schüssen“ (goldUnit): so bleibt die Farm in jedem Zeitalter gleich lohnend. Gewinn je Beet und Sekunde steigt mit der Sorte.
  const CROPS = [
    { id: 'weizen',    name: 'Weizen',       time: 20,  seed: 0.1,  sell: 0.6,  unlock: 0 },
    { id: 'kartoffel', name: 'Kartoffel',    time: 30,  seed: 0.18, sell: 1.0,  unlock: 6 },
    { id: 'mais',      name: 'Mais',         time: 40,  seed: 0.3,  sell: 1.5,  unlock: 15 },
    { id: 'tomate',    name: 'Tomate',       time: 55,  seed: 0.5,  sell: 2.4,  unlock: 32 },
    { id: 'kuerbis',   name: 'Kürbis',       time: 75,  seed: 0.8,  sell: 3.6,  unlock: 60 },
    { id: 'erdbeere',  name: 'Erdbeere',     time: 95,  seed: 1.1,  sell: 4.8,  unlock: 110 },
    { id: 'blume',     name: 'Sonnenblume',  time: 120, seed: 1.5,  sell: 6.6,  unlock: 200 },
    { id: 'traube',    name: 'Weintraube',   time: 160, seed: 2.2,  sell: 9.6,  unlock: 350 },
    { id: 'gold',      name: 'Goldähre',     time: 200, seed: 3,    sell: 13,   unlock: 600 },
    { id: 'stern',     name: 'Sternfrucht',  time: 300, seed: 5,    sell: 22,   unlock: 1400 },
  ];
  const BOTS = [
    { id: 'saer',  name: 'Säe-Bot',     base: 25, desc: 'sät auf leeren Beeten (braucht Saatgut)' },
    { id: 'giess', name: 'Gieß-Bot',    base: 15, desc: 'gießt frisch gesäte Beete' },
    { id: 'ernte', name: 'Ernte-Bot',   base: 35, desc: 'erntet reife Beete' },
    { id: 'markt', name: 'Händler-Bot', base: 80, desc: 'verkauft die Ernte' },
    { id: 'saat',  name: 'Saatgut-Bot', base: 20, desc: 'kauft das ausgewählte Saatgut nach' },
  ];
  // 20 Beete (Nico): Preise steigen stark, spätere Beete erst ab einem Zeitalter, das letzte erst in der Zukunft
  // Runde 8 (Nico): 30 Beete. Das letzte gibt es erst im letzten Zeitalter.
  const FARM_MAX = 30, FARM_START = 3, SEED_PACK = 5;
  const plotAge = i => { const L = AGES.length - 1; return i < 6 ? 0 : Math.min(L, Math.ceil((i - 5) * L / (FARM_MAX - 6))); };
  function newFarm(s) { const f = { plots: Array.from({ length: FARM_START }, () => ({ st: 'empty', crop: null, t: 0 })), seeds: { weizen: 6 }, grain: {}, crops: { weizen: true }, sel: 'weizen', bots: {}, botT: {}, sold: 0 }; if (s) farmMeta(s, f, true); return f; }
  // Zeitwerkstatt-Farm-Upgrades auf eine Farm anwenden (nur aufstocken, nie wegnehmen)
  function farmMeta(s, f, fresh) {
    while (f.plots.length < Math.min(FARM_MAX, FARM_START + W(s, 'acker'))) f.plots.push({ st: 'empty', crop: null, t: 0 });
    CROPS.slice(0, W(s, 'erbsaat') + 1).forEach(c => { f.crops[c.id] = true; });
    if (fresh) CROPS.forEach(c => { if (f.crops[c.id]) f.seeds[c.id] = Math.max(f.seeds[c.id] || 0, 10 * W(s, 'beutel') + (c.id === 'weizen' ? 6 : 0)); });
    ['giess', 'ernte', 'saer', 'saat', 'markt'].slice(0, W(s, 'stammbot')).forEach(id => { f.bots[id] = Math.max(f.bots[id] || 0, 1); });
  }
  const farmOf = s => s.farm || (s.farm = newFarm(s));
  const cropOf = id => CROPS.find(c => c.id === id);
  const fUnit = s => goldUnit(s);
  const seedCost = (s, id) => Math.max(1, Math.round(cropOf(id).seed * SEED_PACK * fUnit(s) * (1 - 0.1 * W(s, 'beutel'))));
  const sellPrice = (s, id) => cropOf(id).sell * fUnit(s) * (1 + P.wsDaumen * W(s, 'daumen'));
  const plotCost = s => { const n = farmOf(s).plots.length; return Math.round(4 * fUnit(s) * Math.pow(1.75, Math.min(n, 20) - FARM_START) * Math.pow(1.35, Math.max(0, n - 20))); };
  const cropCost = (s, id) => Math.round(cropOf(id).unlock * fUnit(s));
  const botCost = (s, id) => { const b = BOTS.find(x => x.id === id), lv = farmOf(s).bots[id] || 0; return Math.round(b.base * fUnit(s) * Math.pow(2.2, lv)); };
  // Dünger: Pflanzen wachsen schneller (+30 % Tempo je Stufe, max. 5)
  const FERT_MAX = 5;
  const growSpeed = s => (1 + 0.3 * (farmOf(s).fert || 0)) * (1 + 0.15 * W(s, 'ewig'));
  const fertCost = s => Math.round(15 * fUnit(s) * Math.pow(2.6, farmOf(s).fert || 0));
  function buyFert(s) { const f = farmOf(s), c = fertCost(s); if ((f.fert || 0) >= FERT_MAX || s.gold < c) return false; s.gold -= c; f.fert = (f.fert || 0) + 1; return true; }
  const botEvery = lv => 3 / lv; // Sekunden je Handgriff eines Bots
  function farmAct(s, i) { // Handarbeit am Beet: macht den nächsten nötigen Schritt
    const f = farmOf(s), p = f.plots[i]; if (!p) return null;
    if (p.st === 'empty') { const id = f.sel; if (!(f.seeds[id] > 0)) return { err: 'seed' }; f.seeds[id]--; p.st = 'dry'; p.crop = id; p.t = 0; return { act: 'sow' }; }
    if (p.st === 'dry') { p.st = 'grow'; p.t = 0; return { act: 'water' }; }
    if (p.st === 'ripe') { const id = p.crop; f.grain[id] = (f.grain[id] || 0) + 1; p.st = 'empty'; p.crop = null; return { act: 'harvest', crop: id }; }
    // Wachsendes Beet antippen: pflegen beschleunigt das Wachstum um 6 % der Wachstumszeit
    if (p.st === 'grow') { p.t = Math.min(cropOf(p.crop).time, p.t + cropOf(p.crop).time * 0.06); if (p.t >= cropOf(p.crop).time) p.st = 'ripe'; return { act: 'tend' }; }
    return { act: 'wait' };
  }
  function grainValue(s) { const f = farmOf(s); return Object.keys(f.grain).reduce((a, k) => a + f.grain[k] * goodSell(s, k), 0); }
  function farmSell(s) { const f = farmOf(s), g = Math.round(grainValue(s)); if (g <= 0) return 0; s.gold += g; f.sold += g; f.grain = {}; return g; }
  function buySeeds(s, id, packs) { const f = farmOf(s), c = seedCost(s, id) * (packs || 1); if (!f.crops[id] || s.gold < c) return false; s.gold -= c; f.seeds[id] = (f.seeds[id] || 0) + SEED_PACK * (packs || 1); return true; }
  function buyPlot(s) { const f = farmOf(s), c = plotCost(s); if (f.plots.length >= FARM_MAX || s.age < plotAge(f.plots.length) || s.gold < c) return false; s.gold -= c; f.plots.push({ st: 'empty', crop: null, t: 0 }); return true; }
  function buyCrop(s, id) { const f = farmOf(s), c = cropCost(s, id); if (f.crops[id] || s.gold < c) return false; s.gold -= c; f.crops[id] = true; f.sel = id; return true; }
  function buyBot(s, id) { const f = farmOf(s), c = botCost(s, id); if ((f.bots[id] || 0) >= 5 || s.gold < c) return false; s.gold -= c; f.bots[id] = (f.bots[id] || 0) + 1; return true; }
  // Was auf der Farm gerade zu tun ist (für den Hinweis am Farm-Tab). Schritte, die ein Bot übernimmt, zählen nicht.
  function farmTodo(s) {
    const f = s.farm; if (!f) return [];
    const b = id => (f.bots[id] || 0) > 0, n = st => f.plots.filter(p => p.st === st).length, out = [];
    const ripe = n('ripe'), dry = n('dry'), empty = n('empty'), seeds = Object.values(f.seeds).reduce((a, x) => a + (x || 0), 0);
    if (!b('markt') && grainValue(s) >= 1) out.push({ k: 'sell', icon: '💰', txt: 'Ernte verkaufen' });
    if (!b('ernte') && ripe) out.push({ k: 'ripe', icon: '🌾', txt: ripe + (ripe > 1 ? ' Beete' : ' Beet') + ' ernten' });
    if (!b('giess') && dry) out.push({ k: 'dry', icon: '💧', txt: dry + (dry > 1 ? ' Beete' : ' Beet') + ' gießen' });
    if (empty && !b('saat') && !(f.seeds[f.sel] > 0)) out.push({ k: 'seed', icon: '🛒', txt: seeds ? 'Saatgut „' + cropOf(f.sel).name + '“ leer, nachkaufen oder andere Sorte wählen' : 'Saatgut leer, nachkaufen' });
    else if (empty && !b('saer') && f.seeds[f.sel] > 0) out.push({ k: 'sow', icon: '🌱', txt: empty + (empty > 1 ? ' Beete' : ' Beet') + ' frei, säen' });
    ANIMALS.forEach(an => out.push(...penTodo(s, an.id)));
    return out;
  }
  // Wachsen und Bots; gibt die Handgriffe der Bots zurück (für die Animation)
  function tickFarm(s, dt, noBots) {
    const f = farmOf(s), acts = [];
    const gs = growSpeed(s);
    f.plots.forEach(p => { if (p.st === 'grow') { p.t += dt * gs; if (p.t >= cropOf(p.crop).time) p.st = 'ripe'; } });
    tickAnimals(s, dt, noBots, acts);
    if (noBots) return acts;
    BOTS.forEach(b => {
      const lv = f.bots[b.id] || 0; if (!lv) return;
      f.botT[b.id] = (f.botT[b.id] || 0) + dt;
      let guard = 0;
      while (f.botT[b.id] >= botEvery(lv) && guard++ < 50) {
        f.botT[b.id] -= botEvery(lv);
        if (b.id === 'markt') {
          if (grainValue(s) >= 1) acts.push({ bot: b.id, i: -1, gold: farmSell(s) });
          continue;
        }
        if (b.id === 'saat') {
          const need = f.plots.filter(p => p.st === 'empty').length - (f.seeds[f.sel] || 0);
          if (need > 0) { const packs = Math.ceil(need / SEED_PACK); if (buySeeds(s, f.sel, packs)) acts.push({ bot: b.id, i: -1, seeds: packs * SEED_PACK }); }
          continue;
        }
        const want = b.id === 'saer' ? 'empty' : b.id === 'giess' ? 'dry' : 'ripe';
        const i = f.plots.findIndex(p => p.st === want);
        if (i < 0) { f.botT[b.id] = Math.min(f.botT[b.id], botEvery(lv)); break; }
        if (b.id === 'saer' && !(f.seeds[f.sel] > 0)) break;
        const r = farmAct(s, i); if (r && r.act) acts.push({ bot: b.id, i, act: r.act, crop: r.crop });
      }
    });
    return acts;
  }

  // ---------- Tierhof (Nico, v0.8.7): Kühe, Schafe, Schweine, Hühner ----------
  // Ablauf je Tier: hungrig → füttern → durstig → tränken → produziert (Timer) → ernten (melken, scheren, Trüffel, Eier)
  // Besseres Futter (teurer) verkürzt die Zeit. Tierhof-Bots sind teuer und arbeiten in allen Ställen.
  const ANIMALS = [
    { id: 'kuh',       name: 'Kühe',      one: 'Kuh',        fem: 1, food: 'heu',     prod: 'milch',    pName: 'Milch',       verb: 'Melken',           time: 300, sell: 7,   buy: 12,   minAge: 0 },
    { id: 'schaf',     name: 'Schafe',    one: 'Schaf',              food: 'heu',     prod: 'wolle',    pName: 'Wolle',       verb: 'Scheren',          time: 240, sell: 7,   buy: 30,   minAge: 0 },
    { id: 'schwein',   name: 'Schweine',  one: 'Schwein',            food: 'abfall',  prod: 'trueffel', pName: 'Trüffel',     verb: 'Trüffel suchen',   time: 360, sell: 13,  buy: 70,   minAge: 0 },
    { id: 'huhn',      name: 'Hühner',    one: 'Huhn',               food: 'koerner', prod: 'ei',       pName: 'Eier',        verb: 'Eier sammeln',     time: 150, sell: 6.5, buy: 140,  minAge: 0 },
    // Runde 8 (Nico): weitere Tiere, jedes mit eigenen Bots
    { id: 'ziege',     name: 'Ziegen',    one: 'Ziege',      fem: 1, food: 'heu',     prod: 'kaese',    pName: 'Ziegenkäse',  verb: 'Melken',           time: 270, sell: 10,  buy: 320,  minAge: 2 },
    { id: 'kaninchen', name: 'Kaninchen', one: 'Kaninchen',          food: 'moehren', prod: 'angora',   pName: 'Angorawolle', verb: 'Bürsten',          time: 210, sell: 11,  buy: 700,  minAge: 3 },
    { id: 'ente',      name: 'Enten',     one: 'Ente',       fem: 1, food: 'koerner', prod: 'daunen',   pName: 'Daunen',      verb: 'Federn sammeln',   time: 240, sell: 16,  buy: 1500, minAge: 4 },
    { id: 'alpaka',    name: 'Alpakas',   one: 'Alpaka',             food: 'heu',     prod: 'alpaka',   pName: 'Alpakawolle', verb: 'Scheren',          time: 420, sell: 38,  buy: 3500, minAge: 6 },
    { id: 'biene',     name: 'Bienen',    one: 'Bienenvolk',         food: 'zucker',  prod: 'honig',    pName: 'Honig',       verb: 'Honig schleudern', time: 480, sell: 55,  buy: 8000, minAge: 7 },
  ];
  const FOODS = ['heu', 'abfall', 'koerner', 'moehren', 'zucker'];
  const PEN_MAX = 6, FEED_PACK = 5;
  const FEED_TIER = [ // Tempo ×sp, Preis je Portion (in Schüssen), Freischalten
    { sp: 1, cost: 0.25, unlock: 0 }, { sp: 1.4, cost: 0.6, unlock: 25 }, { sp: 2, cost: 1.2, unlock: 90 }, { sp: 2.8, cost: 2.2, unlock: 300 }, { sp: 4, cost: 3.6, unlock: 900 },
  ];
  const FEED_NAMES = {
    heu: ['Heu', 'Kleeheu', 'Kräuterheu', 'Luzerne', 'Goldheu'],
    abfall: ['Küchenreste', 'Gemüseabfall', 'Obstreste', 'Kartoffelbrei', 'Festmahl-Reste'],
    koerner: ['Körner', 'Maisschrot', 'Weizenmix', 'Sonnenblumenkerne', 'Goldkörner'],
    moehren: ['Möhren', 'Rübenmix', 'Löwenzahn', 'Kräuterbund', 'Goldmöhren'],
    zucker: ['Zuckerwasser', 'Blütenpollen', 'Lavendelblüten', 'Akazienblüten', 'Gelée royale'],
  };
  const FOOD_NAME = { heu: 'Heu', abfall: 'Abfall', koerner: 'Körner', moehren: 'Möhren', zucker: 'Zuckerwasser' };
  const FOOD_F = { heu: 1, abfall: 1.5, koerner: 2, moehren: 2.5, zucker: 4 };
  const ABOTS = [
    { id: 'fuetter', name: 'Fütter-Bot',   base: 120, desc: 'füttert hungrige Tiere (braucht Futter)' },
    { id: 'traenk',  name: 'Tränk-Bot',    base: 90,  desc: 'tränkt durstige Tiere' },
    { id: 'hirte',   name: 'Hirten-Bot',   base: 220, desc: 'erntet: {verb}' },
    { id: 'futter',  name: 'Futter-Bot',   base: 160, desc: 'kauft das gewählte Futter nach' },
  ];
  // Seit Runde 8 hat jeder Stall eigene Bots (Nico: für jedes neue Tier neue Bots kaufen). Alte, stallübergreifende Bots
  // werden einmalig in die vier ersten Ställe übernommen.
  function penBots(s, id) {
    const f = farmOf(s), p = penOf(s, id);
    if (!f.aMig) { f.aMig = 1; ['kuh', 'schaf', 'schwein', 'huhn'].forEach(k => { const q = penOf(s, k); q.bots = q.bots || {}; ABOTS.forEach(b => { if (f.bots[b.id]) q.bots[b.id] = Math.max(q.bots[b.id] || 0, f.bots[b.id]); }); }); ABOTS.forEach(b => { delete f.bots[b.id]; delete f.botT[b.id]; }); }
    if (!p.bots) p.bots = {}; if (!p.botT) p.botT = {}; return p;
  }
  const aBotLv = (s, pen, id) => penBots(s, pen).bots[id] || 0;
  const animalOpen = (s, id) => s.age >= (animalOf(id).minAge || 0);
  const animalOf = id => ANIMALS.find(a => a.id === id);
  const feedId = (food, k) => food + k;
  const feedName = (food, k) => FEED_NAMES[food][k];
  function penOf(s, id) { const f = farmOf(s); if (!f.pens) f.pens = {}; return f.pens[id] || (f.pens[id] = { list: [] }); }
  function feedState(s) { const f = farmOf(s); if (!f.fs) f.fs = { stock: {}, open: {}, sel: {} }; FOODS.forEach(k => { if (!f.fs.open[k + '0']) f.fs.open[k + '0'] = true; if (f.fs.sel[k] == null) f.fs.sel[k] = 0; }); return f.fs; }
  const animalCost = (s, id) => Math.round(animalOf(id).buy * fUnit(s) * Math.pow(1.9, penOf(s, id).list.length));
  const feedCost = (s, food, k) => Math.max(1, Math.round(FEED_TIER[k].cost * FEED_PACK * fUnit(s)));
  const feedUnlockCost = (s, food, k) => Math.round(FEED_TIER[k].unlock * fUnit(s) * FOOD_F[food]);
  // Bots je Stall: teurer, je wertvoller das Tier
  const aBotCost = (s, pen, id) => { const b = ABOTS.find(x => x.id === id), lv = aBotLv(s, pen, id); return Math.round(b.base * fUnit(s) * Math.pow(animalOf(pen).buy / 12, 0.45) * Math.pow(2.4, lv)); };
  const animalTime = (s, an, sp) => an.time / (sp || 1) / (1 + 0.15 * W(s, 'ewig'));
  function buyAnimal(s, id) { const p = penOf(s, id), c = animalCost(s, id); if (!animalOpen(s, id) || p.list.length >= PEN_MAX || s.gold < c) return false; s.gold -= c; p.list.push({ st: 'hungry', t: 0, sp: 1, k: p.list.length }); return true; }
  function buyFeed(s, food, k, packs) { const fs = feedState(s), c = feedCost(s, food, k) * (packs || 1); if (!fs.open[feedId(food, k)] || s.gold < c) return false; s.gold -= c; const id = feedId(food, k); fs.stock[id] = (fs.stock[id] || 0) + FEED_PACK * (packs || 1); return true; }
  function unlockFeed(s, food, k) { const fs = feedState(s), id = feedId(food, k), c = feedUnlockCost(s, food, k); if (fs.open[id] || s.gold < c) return false; s.gold -= c; fs.open[id] = true; fs.sel[food] = k; return true; }
  function buyABot(s, pen, id) { const p = penBots(s, pen), c = aBotCost(s, pen, id); if ((p.bots[id] || 0) >= 5 || s.gold < c) return false; s.gold -= c; p.bots[id] = (p.bots[id] || 0) + 1; return true; }
  // Handgriff am Tier (Tippen): macht den nächsten nötigen Schritt
  function animalAct(s, id, i) {
    const an = animalOf(id), a = penOf(s, id).list[i]; if (!a) return null;
    const fs = feedState(s);
    if (a.st === 'hungry') { const k = fs.sel[an.food], fid = feedId(an.food, k); if (!(fs.stock[fid] > 0)) return { err: 'feed', food: an.food, k }; fs.stock[fid]--; a.st = 'thirsty'; a.sp = FEED_TIER[k].sp; a.fk = k; return { act: 'feed', k }; }
    if (a.st === 'thirsty') { a.st = 'grow'; a.t = 0; return { act: 'drink' }; }
    if (a.st === 'ready') { const f = farmOf(s); f.grain[an.prod] = (f.grain[an.prod] || 0) + 1; a.st = 'hungry'; a.t = 0; a.n = (a.n || 0) + 1; return { act: 'collect', prod: an.prod }; }
    // Streicheln: +4 % Fortschritt
    if (a.st === 'grow') { const T = animalTime(s, an, a.sp); a.t = Math.min(T, a.t + T * 0.04); if (a.t >= T) a.st = 'ready'; return { act: 'pet' }; }
    return { act: 'wait' };
  }
  function penTodo(s, id) {
    const f = s.farm; if (!f || !f.pens || !f.pens[id]) return [];
    const an = animalOf(id), L = f.pens[id].list, b = k => aBotLv(s, id, k) > 0, n = st => L.filter(a => a.st === st).length, out = [];
    const hu = n('hungry'), th = n('thirsty'), rd = n('ready'), fs = feedState(s), stock = fs.stock[feedId(an.food, fs.sel[an.food])] || 0;
    if (rd && !b('hirte')) out.push({ k: 'a-' + id + '-ready', icon: '✨', txt: rd + ' ' + (rd > 1 ? an.name : an.one) + ': ' + an.verb });
    if (th && !b('traenk')) out.push({ k: 'a-' + id + '-thirsty', icon: '💧', txt: th + ' ' + (th > 1 ? an.name : an.one) + ' tränken' });
    if (hu && !stock && !b('futter')) out.push({ k: 'a-' + id + '-feed', icon: '🛒', txt: feedName(an.food, fs.sel[an.food]) + ' leer, nachkaufen' });
    else if (hu && !b('fuetter')) out.push({ k: 'a-' + id + '-hungry', icon: '🍽️', txt: hu + ' ' + (hu > 1 ? an.name : an.one) + ' füttern' });
    return out;
  }
  function tickAnimals(s, dt, noBots, acts) {
    const f = s.farm; if (!f || !f.pens) return;
    ANIMALS.forEach(an => { const p = f.pens[an.id]; if (!p) return; p.list.forEach(a => { if (a.st === 'grow') { a.t += dt; if (a.t >= animalTime(s, an, a.sp)) a.st = 'ready'; } }); });
    if (noBots) return;
    const fs = feedState(s);
    ANIMALS.forEach(an => { const p = f.pens[an.id]; if (!p || !p.list.length) return; penBots(s, an.id);
      ABOTS.forEach(b => {
        const lv = p.bots[b.id] || 0; if (!lv) return;
        p.botT[b.id] = (p.botT[b.id] || 0) + dt;
        let guard = 0;
        while (p.botT[b.id] >= botEvery(lv) && guard++ < 50) {
          p.botT[b.id] -= botEvery(lv);
          if (b.id === 'futter') {
            const food = an.food, need = p.list.filter(a => a.st === 'hungry').length, k = fs.sel[food], have = fs.stock[feedId(food, k)] || 0;
            if (need > have) { const packs = Math.ceil((need - have) / FEED_PACK); if (buyFeed(s, food, k, packs)) { acts.push({ bot: b.id, pen: an.id, i: -1, feed: packs * FEED_PACK }); continue; } }
            p.botT[b.id] = Math.min(p.botT[b.id], botEvery(lv)); break;
          }
          const want = b.id === 'fuetter' ? 'hungry' : b.id === 'traenk' ? 'thirsty' : 'ready';
          const i = p.list.findIndex(a => a.st === want && !(want === 'hungry' && !(fs.stock[feedId(an.food, fs.sel[an.food])] > 0)));
          if (i < 0) { p.botT[b.id] = Math.min(p.botT[b.id], botEvery(lv)); break; }
          const r = animalAct(s, an.id, i); if (r && r.act) acts.push({ bot: b.id, pen: an.id, i, act: r.act, prod: r.prod });
        }
      });
    });
  }
  const PRODS = ANIMALS.map(a => a.prod);
  const goodSell = (s, id) => (PRODS.includes(id) ? ANIMALS.find(a => a.prod === id).sell * P.animalGold : cropOf(id).sell) * fUnit(s) * (1 + P.wsDaumen * W(s, 'daumen')) * (1 + shrineSum(s).farm);

  // ---------- Zustand ----------
  function newState(meta) {
    const s = {
      v: 3, gold: 0, age: 0, won: false, shots: 0, record: 0, runRec: 0, angle: 45, power: 100, meta: meta || newMeta(),
      lv: { kraft: 0, wucht: 0, ziel: 0, gluck: 0 },   // Stufen gesamt
      cur: { kraft: 0, wucht: 0, ziel: 0, gluck: 0 },  // Stufen im aktuellen Zeitalter
      mats: {}, res: [], oh: OBS.map(o => o.parts.map(p => p.hp)), ch: {}, t: Date.now(),
      ammo: {}, ammoSel: 'kugel', shrines: [], shrineOffer: null,   // Munition und Schreine (Gold, gelten für diesen Lauf)
    };
    MATS.forEach(m => { s.mats[m.id] = 0; s.res.push({ tool: 1 + W(s, 'kiste'), wk: 0, p: 0 }); });
    s.gold = startGold(W(s, 'kapital'));
    AMMO.forEach(a => { if (a.price) s.ammo[a.id] = W(s, 'vorrat') * 2; });
    return s;
  }
  // Ältere Spielstände ohne Zeitsprung-Daten ergänzen
  function migrate(s) {
    if (!s.meta) s.meta = newMeta();
    if (!s.meta.skins) s.meta.skins = {};
    if (s.runRec == null) s.runRec = s.record || 0;
    if (!s.ammo) { s.ammo = {}; s.ammoSel = 'kugel'; }
    if (s.farm && s.farm.bots.markt && !s.farm.bots.saat) s.farm.bots.saat = 1; // Händler-Bot kaufte früher auch Saatgut: das macht jetzt der Saatgut-Bot
    if (!s.shrines) s.shrines = [];
    if (!s.meta.train) s.meta.train = { n: 0, dmg: 0, range: 0, gold: 0 };
    if ((s.v || 2) < 3) { // Runde 8: 13 statt 9 Zeitalter – Zeitalter umrechnen, Hindernisse und Upgrade-Stufen neu aufbauen
      const old = Math.min(8, s.age || 0), a = OLD_AGE[old];
      const sk = {}; Object.keys(s.meta.skins || {}).forEach(k => { if (OLD_AGE[+k] != null) sk[OLD_AGE[+k]] = s.meta.skins[k]; }); s.meta.skins = sk;
      s.age = a; s.oh = OBS.map(o => o.parts.map(p => o.age < a ? 0 : p.hp));
      LINES.forEach(L => { s.cur[L.id] = Math.min(P.steps, s.cur[L.id] || 0); s.lv[L.id] = a * P.steps + s.cur[L.id]; });
      if (s.farm) { const f = s.farm; if (f.plots) f.plots.length = Math.min(f.plots.length, FARM_MAX); }
      s.v = 3;
    }
    return s;
  }

  function stats(s) {
    const lv = s.lv, sh = shrineSum(s), tr = trainBonus(s), cb = craftBonus(s);
    return {
      range: P.r0 * Math.pow(P.kraftF, lv.kraft) * Math.pow(P.ageR, s.age) * (1 + chBonus(s, 'range')) * (1 + P.wsLauf * W(s, 'lauf')) * (1 + sh.range) * (1 + tr.range) * (1 + cb.range),
      dmg: P.d0 * Math.pow(P.wuchtF, lv.wucht) * Math.pow(P.ageD, s.age) * (1 + chBonus(s, 'dmg')) * (1 + P.wsKugel * W(s, 'kugel')) * (1 + sh.dmg) * (1 + tr.dmg) * (1 + cb.dmg),
      crit: P.crit + P.wsKrit * W(s, 'krit') + sh.crit,
      // Zielhilfe zählt nur im aktuellen Zeitalter: grüne Zone und Vorschau starten jedes Zeitalter klein
      zone: 0.10 + 0.09 * s.cur.ziel + 0.02 * W(s, 'hand') + sh.zone, // Anteil der grünen Zone an der Leiste
      preview: Math.min(0.95, 0.35 + 0.15 * s.cur.ziel + 0.05 * W(s, 'blick') + cb.preview),                  // Anteil der Flugbahn, der vorher gezeigt wird
      chalPreview: 0.3,                                   // in Challenges fest und kürzer
      barSpeed: 0.9,
      goldMult: Math.pow(P.gluckF, lv.gluck) * (1 + chBonus(s, 'gold')) * (1 + P.wsAder * W(s, 'ader')) * (1 + sh.gold) * (1 + tr.gold) * (1 + cb.gold),
      shDmg: 1 + sh.dmg, shRange: 1 + sh.range, shGold: 1 + sh.gold, shCrit: sh.crit, trDmg: 1 + tr.dmg, trRange: 1 + tr.range, trGold: 1 + tr.gold,
      stars: 3 + Math.floor(lv.gluck / 4) + W(s, 'stern'),
      bird: 1 + P.wsVogel * W(s, 'vogel'),             // Stärke des Vogel-Schubs
      // getrennt ausgewiesen: Challenge-Boni und Zeitwerkstatt
      chRange: 1 + chBonus(s, 'range'), chDmg: 1 + chBonus(s, 'dmg'), chGold: 1 + chBonus(s, 'gold'),
      wsRange: 1 + P.wsLauf * W(s, 'lauf'), wsDmg: 1 + P.wsKugel * W(s, 'kugel'), wsGold: 1 + P.wsAder * W(s, 'ader'),
    };
  }

  // Position 0..1 auf der Leiste -> Geschwindigkeitsfaktor q (Reichweite ~ q²) und Kritisch
  function quality(pos, zone) {
    const c = Math.abs(pos - 0.5) * 2, z = zone;
    if (c <= z * 0.3) return { q: 1, crit: true, grade: 'Perfekt! Kritisch' };
    if (c <= z) return { q: 1, crit: false, grade: 'Sehr gut' };
    if (c <= z + 0.3) return { q: 1 - 0.05 * (c - z) / 0.3, crit: false, grade: 'Gut' };
    return { q: 0.95 - 0.2 * (c - z - 0.3) / Math.max(0.01, 0.7 - z), crit: false, grade: 'Schwach' };
  }

  function shotGold(s, d) {
    return Math.max(1, Math.round(P.g0 * Math.pow(Math.max(0, d) * 10, P.gExp) * stats(s).goldMult));
  }

  // Sichtbarkeit: 'done' zerstört · 'active' aktuelles Zeitalter · 'locked' erstes des nächsten (sichtbar, unverwundbar) · 'outline' nur Umriss
  function obsDone(s, id) { return s.oh[id].every(h => h <= 0); }
  function obsState(s, id) {
    const o = OBS[id];
    if (obsDone(s, id)) return 'done';
    if (o.age <= s.age) return 'active';
    if (o.age === s.age + 1 && o.k === 0) return 'locked';
    return 'outline';
  }
  function nextBlocking(s) { for (const o of OBS) if (!obsDone(s, o.id)) return o; return null; }
  function ageObstaclesDone(s) { return OBS.filter(o => o.age === s.age).every(o => obsDone(s, o.id)); }

  // ---------- Upgrades ----------
  function upgCost(a, li, step, s) {
    const idx = li + 4 * step, disc = 1 - P.wsPlaene * W(s, 'plaene');
    const gold = Math.round(P.c0 * Math.pow(P.cAge, a) * (1 + P.cStep * idx) * disc);
    const n = Math.max(1, Math.round(P.n0 * Math.pow(P.nAge, a) * (1 + P.nStep * idx) * disc));
    const mats = {};
    mats[MATS[AGES[a].m[0]].id] = Math.ceil(n * 0.6);
    mats[MATS[AGES[a].m[1]].id] = n;
    return { gold, mats };
  }

  function upgList(s) {
    const a = s.age, out = [];
    for (let step = 0; step < P.steps; step++) {
      LINES.forEach((L, li) => {
        const have = s.cur[L.id];
        out.push({ key: L.id + ':' + step, line: L, li, step, name: AGES[a].items[li] + ' ' + ['I', 'II', 'III', 'IV'][step],
          cost: upgCost(a, li, step, s), bought: have > step, locked: have < step });
      });
    }
    return out;
  }

  function canAfford(s, cost) {
    if (s.gold < cost.gold) return false;
    for (const k in cost.mats) if ((s.mats[k] || 0) < cost.mats[k]) return false;
    return true;
  }
  const upgradesDone = s => LINES.every(L => s.cur[L.id] >= P.steps);
  // Aufstieg: alle Hindernisse des Zeitalters zerstört reicht, Upgrades sind freiwillig (Nico, 2026-11-27)
  const canAgeUp = s => s.age < AGES.length - 1 && ageObstaclesDone(s);

  function buy(s, key) {
    const u = upgList(s).find(x => x.key === key);
    if (!u || u.bought || u.locked || !canAfford(s, u.cost)) return null;
    s.gold -= u.cost.gold;
    for (const k in u.cost.mats) s.mats[k] -= u.cost.mats[k];
    s.cur[u.line.id]++; s.lv[u.line.id]++;
    return u;
  }

  function ageUp(s) {
    if (!canAgeUp(s)) return false;
    // Offene Upgrades des alten Zeitalters gelten beim Aufstieg als erworben (Nico, 2026-11-27)
    let free = 0;
    LINES.forEach(L => { const miss = Math.max(0, P.steps - s.cur[L.id]); s.lv[L.id] += miss; free += miss; });
    s.age++;
    LINES.forEach(L => { s.cur[L.id] = 0; });
    s.freeUpg = free;
    return true;
  }

  // ---------- Ressourcen ----------
  function resInfo(s, i) {
    const mt = MATS[i], r = s.res[i], k = Math.pow(P.rAge, mt.age);
    return {
      mat: mt, st: r, available: s.age >= mt.age,
      yield: r.tool, workers: workers(s, i),
      perMin: workers(s, i) * workSpeed(s) * 60 / P.cycle * r.tool,
      toolCost: Math.round(P.toolC * k * Math.pow(P.toolG, r.tool - 1)),
      workCost: Math.round(P.workC * k * Math.pow(P.workG, r.wk)),
    };
  }
  const workers = (s, i) => s.res[i].wk + (s.age >= MATS[i].age ? W(s, 'stamm') : 0);
  const workSpeed = s => (1 + P.wsHaende * W(s, 'haende')) * (1 + shrineSum(s).work);
  function addProgress(s, i, amount) {
    const r = s.res[i];
    r.p += amount;
    if (r.p < 1) return 0;
    const n = Math.floor(r.p);
    r.p -= n;
    s.mats[MATS[i].id] += n * r.tool;
    return n * r.tool;
  }
  const tapPower = s => P.tap * Math.pow(P.tapF, s.age) * (1 + P.wsSchlag * W(s, 'schlag'));
  function tap(s, i) { return resInfo(s, i).available ? addProgress(s, i, tapPower(s)) : 0; }
  function resAction(s, i, act) {
    const inf = resInfo(s, i), r = s.res[i];
    if (!inf.available) return false;
    if (act === 'tool' && s.gold >= inf.toolCost) { s.gold -= inf.toolCost; r.tool++; return true; }
    if (act === 'worker' && s.gold >= inf.workCost) { s.gold -= inf.workCost; r.wk++; return true; }
    return false;
  }
  // Tausch: alte, nicht mehr benötigte Ressourcen gegen die aktuell gebrauchten (Kurs nach Zeitalter, 50 % Gebühr)
  const neededMats = s => AGES[s.age].m.map(i => MATS[i].id);
  const canTrade = (s, i) => s.age >= MATS[i].age && !neededMats(s).includes(MATS[i].id);
  function tradeRate(i, j) { return 2 * Math.pow(P.nAge, MATS[j].age - MATS[i].age); } // so viele von i für 1 von j
  function trade(s, i, j) {
    if (!canTrade(s, i) || !neededMats(s).includes(MATS[j].id)) return 0;
    const rate = tradeRate(i, j), have = s.mats[MATS[i].id], n = Math.floor(have / rate);
    if (n < 1) return 0;
    s.mats[MATS[i].id] -= Math.ceil(n * rate); s.mats[MATS[j].id] += n;
    return n;
  }
  function tickRes(s, dt) {
    const got = {};
    const sp = workSpeed(s);
    s.res.forEach((r, i) => { const wk = workers(s, i); if (wk > 0 && s.age >= MATS[i].age) { const n = addProgress(s, i, wk * sp * dt / P.cycle); if (n) got[MATS[i].id] = n; } });
    return got;
  }
  function offline(s, now) {
    const dt = Math.min(P.offlineCap + 4 * 3600 * W(s, 'naechte'), Math.max(0, (now - (s.t || now)) / 1000));
    s.t = now;
    if (s.farm && dt > 1) tickFarm(s, dt, true); // Pflanzen wachsen auch offline weiter, Bots arbeiten nur bei geöffnetem Spiel
    return dt > 5 ? { dt, got: tickRes(s, dt) } : null;
  }

  // ---------- Format ----------
  const nf = (n, dig) => n.toLocaleString('de-DE', { minimumFractionDigits: dig, maximumFractionDigits: dig });
  function fmtKm(d) {
    if (d < 0.1) return nf(d * 1000, 0) + ' m';
    if (d < 1) return nf(d, 2) + ' km';
    if (d < 10) return nf(d, 1) + ' km';
    return nf(Math.round(d), 0) + ' km';
  }
  function fmtNum(n) {
    n = Math.floor(n);
    if (n < 100000) return nf(n, 0);
    if (n < 1e6) return nf(n / 1e3, 0) + ' Tsd.';
    if (n < 1e9) return nf(n / 1e6, n < 1e7 ? 2 : 1) + ' Mio.';
    return nf(n / 1e9, 2) + ' Mrd.';
  }

  root.JS = { CRAFTS, CRAFT_MAX, craftLv, craftCost, craftBonus, payCraft, craftDone, OUTFIT_COLS, BALL_SKINS, skinMeta, colorCost, ballCost, colorOf, buyColor, buyBall, rollShrine, GBOT_MAX, gbotLv, gbotWait, gbotCost, buyGBot, FOODS, FOOD_F, penBots, aBotLv, animalOpen, ANIMALS, PEN_MAX, FEED_PACK, FEED_TIER, FOOD_NAME, ABOTS, animalOf, feedId, feedName, penOf, feedState, animalCost, feedCost, feedUnlockCost, aBotCost, animalTime, buyAnimal, buyFeed, unlockFeed, buyABot, animalAct, penTodo, goodSell, plotAge, ammoDesc, FERT_MAX, growSpeed, fertCost, buyFert, farmTodo, CROPS, BOTS, FARM_MAX, SEED_PACK, farmOf, cropOf, seedCost, sellPrice, plotCost, cropCost, botCost, farmAct, grainValue, farmSell, buySeeds, buyPlot, buyCrop, buyBot, tickFarm, W, AMMO, AMMO_PACK, ammoCost, buyAmmo, takeAmmo, goldUnit, SHRINE, shrineSum, shrineOffers, shrineCost, buyShrine, rerollCost, rerollShrines, shrineText, trainBonus, trainReward, WORKSHOP, wsList, wsBuy, wsCost, splitterFor, jumpPreview, jumpUnlocked, rebirth, migrate, newMeta, startGold, workers, P, LINES, AGES, MATS, OBS, CHALLENGES, newState, stats, quality, shotGold, obsState, obsDone, nextBlocking, ageObstaclesDone,
    upgCost, upgList, canAfford, buy, tapPower, upgradesDone, canAgeUp, ageUp, resInfo, tap, resAction, tickRes, canTrade, tradeRate, trade, neededMats, offline, bonusText, chBonus, chalFor, ageRange, partLevel, partPos, fmtKm, fmtNum };
})(typeof window !== 'undefined' ? window : globalThis);
