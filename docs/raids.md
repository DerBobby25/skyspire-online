# Raids (0.5.0) – vereinbartes Konzept

Erster Endgame-Bereich, frei nach dem Boss von Floor 100. Der Turm steht während eines Raids still.

## Ablauf
- Fester Weg je Raid: sechs Abschnitte zu drei Schritten, nach jedem ein Lagerfeuer (nur heilen), dann der Gatekeeper.
  Die ersten drei führen durch den Totenwald (im dritten schimmert das Gate durch), in den letzten drei kommt es näher.
  Monster werden je Abschnitt stärker: +10 % HP und +8 % Schlag (`RAID.perSection`), Abschnitt 6 also 1,5- und 1,4-fach.
- Schritte: Monster, Event, Shop. Keine Elites, keine Dungeon-Buffs. Jeder Abschnitt hat einen Kampf, je Raid
  zwei bis drei Shops, höchstens einer je Abschnitt, keiner im ersten.
- Raids laufen nacheinander. Nach jedem Gatekeeper: Lagerfeuer und Wahl zwischen weitergehen und mit Beute gehen.
  Beim Tod (oder Aufgeben) ist die Beute weg. Checkpoint nach jedem dritten Raid. HP und Tränke werden mitgenommen,
  jeder Lauf beginnt ohne Tränke. Kein Cooldown (vorerst, zum Testen).
- Werte des Helden werden beim Betreten eingefroren; Sword Arts, Seelen und Relics zählen. Keine Relic-Drops.
- Beute vorerst XP und Coins (eigene Währung später).

## Tränke
Drei Plätze. Heilung, Regeneration, Stärke, Ausweichen, Schutz. Aus Kisten (manchmal nach Kämpfen), Events, Shop.
Von Hand im Kampf benutzt.

## Gatekeeper
- 3–5 Minuten, viele HP, wenig Schaden, der langsam wächst. Eine lange HP-Leiste in drei Dritteln = drei Phasen mit
  kurzer Pause dazwischen; Schaden stoppt an der Grenze. Phase 2 bringt einen zweiten, Phase 3 einen dritten Angriff.
- Angekündigte Angriffe mit Quicktime-Event (Leertaste/Klick): perfekt = 0, gut = halber, verpasst = voller Schaden.
  Ein voller Treffer tötet nicht allein. Ein Wanken nach perfekten Antworten gibt es nicht mehr.
  Bellwarden: jeder Angriff ein eigener Rhythmus (`rhythms`), je Schlag ein Kreis: Third Toll drei gleichmäßige
  Schläge, Grave Quake zwei Doppelschläge, Death Knell einer, Pause, drei schnelle. „Perfect“ nur, wenn alle perfekt
  sind (±0,09 s), „Good“, wenn alle wenigstens gut sind (±0,22 s); ein verpasster Schlag bricht ab, voller Schaden.
  Plague Shepherd: zweimal; Jailer: halten und loslassen.
- Keine Automatik-Einstellung (vorerst). Manchmal fällt beim Phasenwechsel ein Trank zum Aufheben (Idee).

## Bild
Alles im Vollbild. Jeder Raid ein eigenes, bedrohliches Gebiet (nach oben Luft lassen), Camp und Shop je Gebiet
eigen, Event-Objekte vor dem Gebiets-Hintergrund. Gatekeeper vor einem gigantischen verschlossenen Gate, das sich
nach dem Sieg öffnet; Figur in Größe und Detail der Dungeon-Vorschau. Vier neue Monster je Raid, mindestens auf dem
Niveau der 10er-Bosse. Eigene Auftritts-Sounds und Umgebungsklang.

| Raid | Gebiet | Gatekeeper |
|---|---|---|
| 1 | Ashen Ossuary: Knochenfelder, Ascheregen, fahles grünes Feuer | The Bellwarden |
| 2 | The Festering Deep: lebende Höhle, Sporen, Säure | The Plague Shepherd |
| 3 | The Chained Abyss: zerbrochene Felsen über dem Nichts, glühende Ketten | The Jailer |

## Ablauf eines Kampfs
Jeder Gegner erscheint erst (Monster 2,5 s, Gatekeeper 4 s) und fällt sichtbar (2,2 s / 3,5 s); in der Zeit schlägt
niemand zu und weder Skills noch Tränke wirken (`RAID.spawn`, `RAID.dying`). Truhen fallen vom Himmel. „Walk on“ und
das Rasten laufen hinter einer Schwarzblende.

Der Gatekeeper hat je Phase eine eigene Gestalt (grün, orange, rot) und verwandelt sich in der Phasenpause (4 s).
Getragene Tränke lassen sich jederzeit wegwerfen. Monster: doppelte HP, Schlag 1,44 statt 1,8 (gemessen mit dem
Teststand: 25 s statt 9 s je Kampf, rund 17 % HP Verlust statt 0 %).

Auf dem Weg (Laufen, Events, Händler) läuft leise eine ruhige Musik ohne Trommeln (Harfe, gehaltene Töne, ab und zu
eine Flöte), bei Monsterkämpfen ein eigenes treibendes Stück (Bass im Galopp, Schlagzeug, Horn). Am Lagerfeuer spielt eine eigene, warme Melodie in
Dur, mit Knistern und Grillen (`setWildTheme`, `setAmbience`).

Nach dem Spawn steht 7,2 s ein Banner, solange sein eigenes Thema spielt, mit dem Namen des Gatekeepers (`RAID.herald`), erst dann beginnt der Kampf.
Während des Kampfs läuft eine längere Fassung des Themas leiser in Schleife, je Phase schneller
(`setBattleTheme`). Ab Phase 2 singt eine Geisterstimme dazu, in Phase 3 eine zweite und ein Cembalo. Seine Flammen lodern hörbar (`setFire`), je Phase lauter und wilder.

Ein angekündigter Schlag: großer Zielkreis in der Bildmitte, der im Antwortfenster grün aufleuchtet; die Glocken
läuten an allen anderen Kampfgeräuschen vorbei. Trifft er, fällt je nach Schlag die große Glocke, brechen
Knochendornen aus dem Boden oder stürzt ein Totengesicht auf den Spieler zu, und der Gatekeeper lacht. Bei „Perfect“ prallt die Glocke an einem goldenen Schild ab, zerspringen die Dornen oder
wird das Totengesicht durchgeschnitten; der Held springt zur Seite, der Gatekeeper knurrt.

## Reihenfolge
1. Mechanik mit Platzhalter-Grafik zum Testen (fertig). 2. Raid 1 komplett als Vorlage (gebaut, Feinschliff offen):
`scripts/pixel/ossuary.mjs` (Figuren), `ossuaryScenes.mjs` (Orte), `src/ui/gfx/raid/ossuary.ts` (Szene), Sounds in
`sound.ts`, Stationen als anklickbare Dinge in `RaidStop.svelte` (keine Textkästen), Ambient-Sound und eigene Schreie je
Gegner. 3. Nach OK Raids 2 und 3.
