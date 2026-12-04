// Epochenschuss – ausführliche Anleitung (Runde 9, Nico: Tutorial, das erklärt, wie das Spiel funktioniert)
// Seiten mit Symbol, Titel und Text. ESTut.pages; game.js zeigt sie beim ersten Start, beim ersten Besuch
// eines Bereichs (nur die passende Seite) und jederzeit über ⚙️ → Anleitung.
(function (root) {
  'use strict';
  const P = [
    { id: 'ziel', icon: '🎯', title: 'Worum geht es?', body: `
      <p>Du bist der Schütze einer Kanone, die durch die Zeitalter wächst: von der <b>Steinschleuder</b> der Steinzeit bis zur <b>Railgun</b> der Zukunft.</p>
      <p><b>Ziel:</b> Schieß so weit wie möglich. Bei <b>1.000 km</b> hast du das Spiel durchgespielt.</p>
      <ul><li>Jeder Schuss bringt <b>Gold</b>, je weiter, desto mehr.</li>
      <li>Mit Gold und Rohstoffen kaufst du <b>Upgrades</b>, die deine Kanone stärker machen.</li>
      <li>Auf dem Weg stehen <b>Hindernisse</b>. Erst wenn alle des Zeitalters zerstört sind, darfst du <b>aufsteigen</b>.</li></ul>
      <p class="tut-tip">💡 Die Anleitung findest du jederzeit wieder unter ⚙️ → 📖 Anleitung.</p>` },
    { id: 'schuss', icon: '🔥', title: 'So schießt du', body: `
      <ol><li>Stell <b>Winkel</b> (10–80°) und <b>Stärke</b> (20–100 %) ein: mit den Reglern, durch Ziehen im Spielfeld oder mit den Pfeiltasten.</li>
      <li>Tippe <b>Laden</b>. Oben läuft eine <b>Timing-Leiste</b> hin und her.</li>
      <li>Tippe <b>Auslösen!</b>, wenn der Zeiger im <b style="color:#5ee07a">grünen Bereich</b> ist. Die helle Mitte ist <b>„Perfekt“</b>: ein kritischer Treffer mit +50 % Schaden.</li></ol>
      <p>Gelb oder Rot heißt: schwächerer Schuss. Die gepunktete Linie zeigt dir den Anfang der Flugbahn.</p>
      <ul><li>45° fliegt am weitesten. Steilere oder flachere Winkel brauchst du, um bestimmte Teile von Hindernissen zu treffen.</li>
      <li>Zoomen geht mit <b>+ / −</b>, dem Mausrad oder zwei Fingern.</li></ul>` },
    { id: 'hindernis', icon: '🧱', title: 'Hindernisse und Aufstieg', body: `
      <p>Jedes Zeitalter hat <b>2 Hindernisse</b>. Jedes besteht aus mehreren <b>Teilen</b> mit eigenem Lebensbalken: Mauern, Türme, Fahnen, gestapelte Kisten, Ballons, bewegliche Schilde und fahrende Karren.</p>
      <ul><li>Du musst <b>jedes Teil</b> zerstören. Gestapelte Teile fallen herunter, wenn ihre Unterlage weg ist.</li>
      <li>Ein Teil, das du nicht zerstörst, lässt die Kugel abprallen.</li>
      <li>Das erste Hindernis des nächsten Zeitalters siehst du schon, mit 🔒 Schloss: Es ist noch unverwundbar.</li></ul>
      <p>Sind alle Hindernisse zerstört, erscheint im Kanonen-Tab <b>Aufsteigen</b>. Offene Upgrades des Zeitalters bekommst du dabei geschenkt. Danach gibt es eine neue Kanone, einen neuen Schützen und eine neue Landschaft.</p>` },
    { id: 'upgrades', icon: '⚙️', title: 'Upgrades und Schütze', body: `
      <p>Im Tab <b>Kanone</b> kaufst du pro Zeitalter 8 Upgrades in 4 Linien:</p>
      <ul><li><b>Schusskraft</b>: mehr Reichweite (längeres Rohr).</li>
      <li><b>Wucht</b>: mehr Schaden an Hindernissen (andere Munition).</li>
      <li><b>Zielhilfe</b>: größere grüne Zone und längere Flugbahn-Vorschau. Gilt nur im aktuellen Zeitalter.</li>
      <li><b>Glück</b>: mehr Gold.</li></ul>
      <p>Upgrades kosten <b>Gold und Rohstoffe</b>. Jedes Upgrade sieht man an der Kanone, alle 4 Upgrades gibt es ein neues Gestell.</p>
      <p>Unter <b>Dein Schütze</b> wählst du Mann, Frau oder Kind. Jedes Zeitalter hat eigene Kleidung.</p>` },
    { id: 'res', icon: '⛏️', title: 'Rohstoffe', body: `
      <p>In der Ansicht <b>⛏️ Rohstoffe</b> baust du Holz, Stein, Bronze, Eisen und mehr ab. Jedes Zeitalter braucht <b>zwei</b> davon.</p>
      <ul><li><b>Antippen</b> der Abbaustelle lässt den Schützen arbeiten. Nach einigen Tipps ist ein Stück fertig.</li>
      <li><b>👷 Arbeiter</b> (kosten Gold) bauen von allein ab, auch wenn du nicht spielst (bis 8 Stunden).</li>
      <li><b>🔨 Werkzeug</b> bringt mehr pro Füllung.</li>
      <li><b>⇄ Tauschen</b>: Alte Rohstoffe, die du nicht mehr brauchst, tauschst du in die aktuell gebrauchten um.</li></ul>
      <p class="tut-tip">💡 Ausgegraute Rohstoffe brauchst du erst in späteren Zeitaltern.</p>` },
    { id: 'gold', icon: '⭐', title: 'Gold, Sterne, Ereignisse und Luftboxen', body: `
      <ul><li><b>Sterne</b> in der Luft: durchfliegen = Bonus-Gold.</li>
      <li><b>Ereignisse</b> halten 3–5 Schüsse und stehen oben links mit Restschüssen (grün = gut, rot = schlecht). Bis zu 2 gleichzeitig: Wind, Regen, Nebel, Maulwurf, Trampolin, Zeitportal, UFO, Goldrausch und viele mehr.</li>
      <li>Boden-Ereignisse wie der <b>Maulwurf</b> tauchen nah an deinem <b>Rekord</b> auf.</li>
      <li>🔮 <b>Kugelzauber</b> verwandelt deine normale Kugel ein paar Schüsse lang, z. B. in eine Hüpf- oder Sprengkugel.</li>
      <li>📦 <b>Luftboxen</b> schweben am Fallschirm. Triffst du eine, bekommst du etwas Zufälliges: Gold, Munition, einen Schrein oder Rohstoffe.</li></ul>` },
    { id: 'shop', icon: '🛒', title: 'Shop: Munition, Schuss-Bot, Schreine', body: `
      <p>Im Tab <b>Shop</b> gibst du Gold für Dinge aus, die nur für diesen Lauf gelten:</p>
      <ul><li><b>Munition</b>: Pfeil (×3 Schaden an Hindernissen), Sprengkugel, Bohrkugel, Hüpfkugel, Goldkugel und mehr. Du wählst sie in der Leiste unten im Spielfeld.</li>
      <li>🤖 <b>Schuss-Bot</b>: lädt und löst die Kanone selbst im grünen Bereich aus. Anfangs nur alle 12 Sekunden, mit jedem Upgrade schneller. Mit dem Knopf <b>🤖 Bot an/aus</b> unter „Laden“ entscheidest du, ob du selbst schießt oder der Bot.</li>
      <li>⛩️ <b>Schreine</b>: dauerhafte Prozent-Boni für den Lauf (Schaden, Reichweite, Gold …). Sie stehen sichtbar ein paar Meter hinter deiner Kanone. 🎲 bietet neue an.</li></ul>` },
    { id: 'chal', icon: '🏆', title: 'Challenges, Minispiele und Training', body: `
      <ul><li><b>Challenges</b> (Tab Challenges): besondere Aufgaben wie Zielscheiben, Ballonjagd oder Turmsturm. Jede gibt einen <b>dauerhaften Bonus</b> und ist danach erledigt. Manche gibt es erst ab einem bestimmten Zeitalter.</li>
      <li>🎮 <b>Minispiele</b>: Sternenfang, Tontauben, Memory und Turmbau. Geschafft gibt es Gold und dauerhaft +1 % Schaden, Reichweite oder Gold. Danach hat jedes Spiel 3 Minuten Pause.</li>
      <li>🏋️ <b>Training</b> (eigene Ansicht): Ziel nach Ziel abschießen, jedes gibt zufällig +1 % Schaden, Reichweite oder Gold, das auch nach einem Zeitsprung bleibt.</li></ul>` },
    { id: 'farm', icon: '🌾', title: 'Farm und Tierhof', body: `
      <p>In der Ansicht <b>🌾 Farm</b> verdienst du nebenbei Gold:</p>
      <ul><li><b>Feld:</b> Beet antippen zum Säen, Gießen und Ernten. Die Ernte verkaufst du für Gold. Neue Beete und Sorten (Kartoffel bis Sternfrucht) kosten Gold.</li>
      <li><b>Tierhof:</b> Kühe, Schafe, Schweine, Hühner und später Ziegen, Kaninchen, Enten, Alpakas und Bienen. Ablauf: füttern → tränken → warten → ernten. Tierprodukte bringen viel Gold.</li>
      <li><b>Bots</b> nehmen dir die Arbeit ab: Säen, Gießen, Ernten, Verkaufen und je Stall Füttern, Tränken, Ernten, Futter nachkaufen.</li>
      <li>Besseres <b>Futter</b> lässt die Tiere schneller produzieren.</li></ul>
      <p class="tut-tip">💡 Die Farm gehört zum Lauf und beginnt nach einem Zeitsprung von vorn.</p>` },
    { id: 'jump', icon: '💠', title: 'Zeitsprung und Zeitwerkstatt', body: `
      <p>Ab einem gewissen Rekord öffnet sich ein <b>Zeitriss</b>. Mit dem <b>Zeitsprung</b> beginnst du einen neuen Lauf und bekommst dafür <b>Zeitsplitter</b> 💠, je weiter dein Rekord, desto mehr.</p>
      <ul><li>In der <b>Zeitwerkstatt</b> kaufst du mit Splittern dauerhafte Verbesserungen: mehr Startgold, stärkere Munition, Farm-Vorteile, Start in einem späteren Zeitalter und vieles mehr.</li>
      <li><b>Bleibt:</b> Zeitsplitter, Zeitwerkstatt, Challenge- und Trainings-Boni, Skins.</li>
      <li><b>Weg:</b> Gold, Upgrades, Rohstoffe, Munition, Schreine, Schuss-Bot und Farm.</li></ul>
      <p class="tut-tip">💡 Ein Zeitsprung lohnt sich, wenn du nur noch langsam vorankommst.</p>` },
    { id: 'tipps', icon: '💡', title: 'Tipps zum Schluss', body: `
      <ul><li>Triff im grünen Bereich: Das bringt viel mehr Reichweite und Schaden als jedes einzelne Upgrade.</li>
      <li>Hohe Teile triffst du mit steilen Winkeln und weniger Stärke, ferne Teile mit 45°.</li>
      <li>Kaufe früh Arbeiter, dann fehlen dir später keine Rohstoffe.</li>
      <li>Nutze gute Ereignisse wie Goldrausch oder Trampolin, solange sie laufen.</li>
      <li>Wenn du keine Lust auf Zielen hast: Der Schuss-Bot schießt für dich, während du Farm und Rohstoffe pflegst.</li></ul>
      <p><b>Viel Spaß auf dem Weg zu 1.000 km!</b></p>` },
  ];
  root.ESTut = { pages: P, find: id => P.findIndex(p => p.id === id) };
})(window);
