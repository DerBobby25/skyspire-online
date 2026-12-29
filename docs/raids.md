# Raids (0.5.0) – vereinbartes Konzept

Erster Endgame-Bereich, frei nach dem Boss von Floor 100. Der Turm steht während eines Raids still.

## Ablauf
- Fester Weg je Raid: sechs Abschnitte zu drei Schritten, nach jedem ein Lagerfeuer (nur heilen), dann der Gatekeeper.
  Die ersten drei führen durch den Totenwald (im dritten schimmert das Gate durch), in den letzten drei kommt es näher.
  Monster werden je Abschnitt stärker: +14 % HP und +8 % Schlag (`RAID.perSection`), Abschnitt 6 also 1,7- und 1,4-fach.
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
- Angekündigte Angriffe mit Quicktime-Event (Leertaste/Klick): perfekt = 0, gut = ein Drittel (`RAID.goodShare`), verpasst = voller Schaden.
  Ein voller Treffer tötet nicht allein. Ein Wanken nach perfekten Antworten gibt es nicht mehr.
  Bellwarden: jeder Angriff ein eigener Rhythmus (`rhythms`), je Schlag ein Kreis: Third Toll drei gleichmäßige
  Schläge, Grave Quake zwei Doppelschläge, Death Knell einer, Pause, drei schnelle. „Perfect“ nur, wenn alle perfekt
  sind (±0,09 s), „Good“, wenn alle wenigstens gut sind (±0,22 s); ein verpasster Schlag bricht ab, voller Schaden.
  Plague Shepherd: Doppelklopfen (siehe unten); Jailer: halten und loslassen.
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

## Ankunft
Beim Betreten zeigt ein Vollbild das Gebiet (`RaidSplash.svelte`, `splash.png`) mit Name und eigenem Thema
(`playVista`); ein Klick geht weiter, sonst nach 11 s. Bisher nur für Raid 1.

## Weg und Events
Sechs Abschnitte mit je vier Schritten und einem Feuer: ein oder zwei Kämpfe, der Rest Events. In Abschnitt 2, 4 und 6
steht je ein Händler, und die beiden wechseln sich ab (wer zuerst kommt, ist Zufall): 17 Events, in einem Run kommt keins doppelt. Manche Wahl endet im Hinterhalt (`fight`), was
sich erst nach der Wahl zeigt; jede Wahl wird nacherzählt, mit bewegter Szene
und Ton (`RaidScene.svelte`, `raidScenes.ts`, `playFate`).

## Raid 2: The Festering Deep
- **Geschichte:** Als die Seuche kam, führte ein Hirte die Kranken in eine Höhle, um die Gesunden zu schützen, und
  versprach, keinen zurückzulassen. Die Höhle lebte und nahm sie in sich auf. Er hütet, was aus ihnen wurde.
- **Sporen** (`RAID.spores`): jeder Schritt +1, jeder Stack +3 % erlittener Schaden, höchstens 30. Der Shepherd
  gibt alle 11 s einen dazu, ein verpasster Angriff zwei.
- **Härte des Shepherd:** 30 % mehr Leben als das übliche Maß (`gatekeeperHealth`), und wie beim Bellwarden nimmt
  jeder normale Treffer mindestens 2 % der max. HP, egal wie gut man blockt (`RAID.bossBite`).
- **Monster:** jeder normale Treffer nimmt mindestens 1 % der max. HP (`monsterBite`), der Spezialangriff das
  Doppelte, egal wie gut man blockt.
- **Game Over:** Wer in einem Raid fällt oder aufgibt, sieht ein Bild über den ganzen Bildschirm, je Land eines, mit dem
  erreichten Schritt und der verlorenen Beute (`RaidOver.svelte`) und hört ein kurzes Stück. Der Turm steht still, bis
  man „Back to the tower“ drückt.
- **Gift** (`RAID.poison`): verpasste Angriffe (Monster und Boss) und Events. 2 % max. HP je Sekunde für 8 s, „Good“
  halbiert; bis 3 Dosen, die sich nur in der Dauer addieren. Läuft nur im Kampf.
- **Monster-Spezialangriff:** zwei statt drei normale Schläge, weil er zusätzlich vergiftet.
- **Bitter Antidote:** neuer Trank (55 Obols), beendet Gift und nimmt 10 Sporen. Nur hier, beim Händler immer dabei.
- **Lagerfeuer:** ausruhen oder an der Quelle alle Sporen abwaschen. Kein Grave Sage, Flüche bleiben.
- **Übergang:** Nach dem Bellwarden fällt ein Fluch gratis ab, dann beginnt Raid 2 an einem Feuer (keine
  automatische Heilung mehr). Sporen und Gift bleiben in ihrem Raid.
- **Shepherd:** Swarm, Bile Flood, Black Harvest, jeder Schlag ein Doppelklopfen (`rhythms`). Er singt ein
  Wiegenlied und mahnt mit „Shhh“ statt zu lachen.
- **Karte:** Am Eingang jedes Raids findet man sie (`MapFind.svelte`): in Raid 1 in der Hand eines Toten, in Raid 2
  in der Tasche des Shepherd an der Quelle. Reine Szene ohne Spielwirkung.
- **Events:** 14 eigene (`DEEP_EVENTS`), mit Sporen, Gift und Antidot direkt in den Ausgängen.
- **Händler:** The Apothecary verkauft die Tränke (Antidot immer dabei); der Shady Trader ist mit hinabgestiegen.
- **Eigene Sounds und Erzählungen** für Monster, Shepherd, Höhle, Händler und jede Event-Wahl, dazu ein Titelbild.
- **Eigenes Lager** unter einem großen Pilzhut, mit Quelle.
- **Eigene Musik**, alles aus dem Wiegenlied: Weg (Spieluhr und Tropfen), Lager, Monsterkampf, Erwachen, Banner,
  drei Kampfphasen (er allein, zweite schiefe Stimme, ganzer Chor) und Siegeslied.

## Händler
Beide nehmen Obols, die Münze aller Raids: 30 je gewonnenem Kampf, dazu Events.
- **Tränke** („A trader in the dark“): drei Tränke, 45 bis 60 Obols.
- **Shady Trader** (`shady`): Mann mit Hut, der seinen Mantel aufschlägt; vier von sechs Waren hängen im Futter.
  Jede ist einer der kleinen Event-Buffs (halbe Dungeon-Stärke), hält den ganzen Run und lässt sich stapeln:
  Notched Cleaver (Angriff, 90), Dented Buckler (weniger Schaden, 90), Warm Locket (max. HP, 80), Thief's Stiletto
  (Tempo, 80), Bone Saw (Krit-Schaden, 70), Cracked Monocle (Krit-Chance, 70). Werte in `WARES` (`raidContent.ts`).

## Buffs und Debuffs
Alles, was auf den Helden wirkt, steht als Symbol über seiner Lebensleiste (`RaidStatus.svelte`): Buffs grün mit
Pfeil nach oben (Boons, wirkende Tränke mit Restzeit), Debuffs rot mit Pfeil nach unten (Flüche). Gleiche zählen
zusammen (×2). Beim Bellwarden steht dort auch sein Toll mit dem aktuellen Wert. Name und Effekt beim Darüberfahren.

## Spezialangriffe der Monster
Jedes Monster hat einen, als Übung für den Gatekeeper: nach 4 s, dann alle 12 s (`RAID.special`). Verpasst kostet er
so viel wie 3 normale Schläge (Block zählt, Ausweichen nicht), „good“ ein Drittel davon, „perfect“ nichts. Währenddessen
schlägt das Monster nicht. Rhythmus nach Platz unter den vier (`MONSTER_BEATS`): Bone Reaver *Cleaving Arc* ein Druck;
Cinder Wraith *Ember Kiss* Doppelklick; Ossuary Hound *Twin Fangs* zwei einzelne; Pale Executioner *Headsman's Drop*
ein später Druck.

## Sword Arts und Tasten
Second Wind braucht in Raids 60 s (`RAID.windCooldown`), sonst war es alle paar Sekunden ein Heiltrank. Jede Art hat,
sobald im Shop freigeschaltet, ihren eigenen Auto-Schalter (kleiner Blitz am Ring, `raid.manual`). Tasten 1 bis 3
lösen die Arts aus, 4 bis 6 trinken die Tränke.

## Lagerfeuer
Entweder ausruhen (volle HP) oder, wenn ein Fluch auf dem Helden liegt, **Grave Sage** verbrennen: Der Rauch nimmt
einen Fluch nach Wahl mit, dafür gibt es keine Heilung (`raidCleanse`).

## Karte
Am rechten Bildrand liegt der Weg als Pergamentstreifen von unten nach oben (`RaidMap.svelte`): Gegangenes rot
nachgezogen, der Standort eingekreist („You Are Here“). Jeder Raid braucht eigene Landmarken (`raidMaps.ts`);
bisher hat sie nur Raid 1.

## Erzähler
Der Raid wird erzählt wie in einem Textadventure (`raidTales.ts`, `Narrator.svelte`): Text am unteren Bildrand,
bei Events über einem Vollbild je Schritt (`tale-*.png`). Ein Klick irgendwo schreibt den Text zu Ende, der nächste
geht weiter. Events, Monster und Torwächter warten auf den Klick
(`holdRaid`; ohne Bildschirm, also im Simulator, geht es sofort los). Monster in zwei Schritten: erst hört man sie
nur, nach dem Klick erscheinen sie, dann werden sie beschrieben. Weg,
Der Händler wird wie ein Event vorgestellt, ehe seine Ware zu sehen ist. Truhe, Lager und Tor erzählen oben mit, ohne
aufzuhalten. „Move on“ (beim Event, Händler und an der Truhe) läuft gleich weiter, ohne Zwischenhalt. Die Folgen einer Wahl werden nicht verraten.

## Ablauf eines Kampfs
Jeder Gegner erscheint erst (Monster 2,5 s, Gatekeeper 4 s) und fällt sichtbar (2,2 s / 3,5 s); in der Zeit schlägt
niemand zu und weder Skills noch Tränke wirken (`RAID.spawn`, `RAID.dying`). Truhen fallen vom Himmel. „Walk on“ und
das Rasten laufen hinter einer Schwarzblende.

Der Jailer hat eigene Pausen (4,4 / 6 / 8 s, so lang wie seine Laute) und schreit unter seinem Banner (`jailerroar`).

Der Gatekeeper hat je Phase eine eigene Gestalt (grün, orange, rot) und verwandelt sich in der Phasenpause (7,2 s und 8,4 s,
so lange wie man ihn dabei hört; die Kampfmusik schweigt solange). Beim Erscheinen hört man, wie er sich zusammensetzt; erst wenn er ganz steht,
lacht er, und danach beginnt der Dialog. Während er lacht (beim Banner und bei jedem
Wechsel) reißt er das Maul auf, hält sich den Bauch und wirft am Ende den Kopf zurück (Streifen `bellwarden*laugh`).
Von den drei Lebensbalken zeigt nur der laufende seine Zahlen; die noch kommenden sind rotgrau und in Ketten gelegt.
Ein abgearbeiteter Balken reißt und fällt in Scherben heraus; zurück bleibt ein durchsichtiger, brüchiger Rahmen; beim Phasenwechsel springt das Schloss des nächsten auf und sprengt die Ketten.
Getragene Tränke lassen sich jederzeit wegwerfen. Monster: doppelte HP, Schlag 1,44 statt 1,8 (gemessen mit dem
Teststand: 25 s statt 9 s je Kampf, rund 17 % HP Verlust statt 0 %).

Auf dem Weg (Laufen, Events, Händler) läuft leise eine ruhige Musik ohne Trommeln (Harfe, gehaltene Töne, ab und zu
eine Flöte), bei Monsterkämpfen ein gehetztes Stück in d-Moll (Streicher im doppelten Tempo, schwere Trommeln, Chor,
eine Klagemelodie, ab und zu eine Glocke und ein Schrei). Am Lagerfeuer spielt eine eigene, warme Melodie in
Dur, mit Knistern und Grillen (`setWildTheme`, `setAmbience`).

Während der Gatekeeper sich erhebt und spricht, liegt nur eine leise, dünne Bedrohung darunter (tiefer Ton,
langsamer Herzschlag, eine Stimme, ferne Glocke). Erst wenn der Dialog weggeklickt ist, steht 8 s ein Banner, solange sein eigenes Thema spielt, mit dem Namen des Gatekeepers (`RAID.herald`), erst dann beginnt der Kampf.
Während des Kampfs läuft sein Kampfthema (`setBattleTheme`): d-Moll, Chöre, große Schläge und ein Galopp, je Phase
schneller und lauter. Phase 1 ist bewusst schlank; ab Phase 2 kommen Chorschläge, ein zweiter Chor mit eigener
Melodie und rennende Streicher dazu, in Phase 3 ein dritter Chor, seine Glocken und Trommeln ohne Lücke. Weil das
zu viel ist, um es beim Spielen zu erzeugen, wird jede Phase vorab als Schleife berechnet (`prepareBossTheme`, etwa
5 s): hinter dem Ladebildschirm, sobald Raids offen sind, sonst beim Betreten des Raids.

Ein angekündigter Schlag: großer Zielkreis in der Bildmitte, der im Antwortfenster grün aufleuchtet; die Glocken
läuten an allen anderen Kampfgeräuschen vorbei. Trifft er, fällt je nach Schlag die große Glocke, brechen
Knochendornen aus dem Boden oder stürzt ein Totengesicht auf den Spieler zu, und der Gatekeeper lacht. Bei „Perfect“ prallt die Glocke an einem goldenen Schild ab, zerspringen die Dornen oder
wird das Totengesicht durchgeschnitten; der Held springt zur Seite, der Gatekeeper knurrt.

## Reihenfolge
1. Mechanik mit Platzhalter-Grafik zum Testen (fertig). 2. Raid 1 komplett als Vorlage (gebaut, Feinschliff offen):
`scripts/pixel/ossuary.mjs` (Figuren), `ossuaryScenes.mjs` (Orte), `src/ui/gfx/raid/ossuary.ts` (Szene), Sounds in
`sound.ts`, Stationen als anklickbare Dinge in `RaidStop.svelte` (keine Textkästen), Ambient-Sound und eigene Schreie je
Gegner. 3. Nach OK Raids 2 und 3.

## Der Bellwarden

- Er hat nie weniger Leben, als die Schläge des Helden in 4 Minuten austeilen (`RAID.bossMinSeconds`), egal wie
  überlevelt man ist.
- Jeder normale Treffer nimmt mindestens 2 % der maximalen HP (`RAID.bossBite`), egal wie viel der Held blockt;
  Tränke und Wards mildern ihn weiter.
- **Toll of the Living** (`raidToll`): Sein Schaden hängt an den aktuellen Lebenspunkten: × 1,5 bei voll, × 1,0 bei
  halb, × 0,7 nahe null. Gilt für Angriffe und Quick-Time-Schläge. Über der halben Leiste glüht die Glocke in seiner Brust rot,
  der Lebensbalken des Helden leuchtet mit und darüber steht, mit wie viel Prozent er gerade trifft.
- Ein Quick-Time-Schlag meldet sich laut und auffällig, ohne das Bild zu verdunkeln oder andere Töne zu dämpfen: Name
  auf rotem Streifen, Kreise (der nächste etwas heller, um jeden ein
  Schein: gold, wo der Ring „Perfect“ ist, grün, wo er „Good“ ist, der Kreis selbst leuchtet dann grün und im Perfect-Fenster gelb; nach jedem Druck fliegt ein Funke zum nächsten;
  schnell aufeinander folgende Schläge (bis 0,3 s Abstand) teilen sich einen Kreis mit doppeltem Rand, mit einem Ring je
  Schlag und dem Zähler „×2“/„×3“), die beim Erscheinen aufblitzen (ohne zu wachsen, damit man das Timing am Ring liest), der Ring kommt von weit außen.

## Raid 3: The Chained Abyss und der Portalkeeper

Der letzte Boss jeder Dreierfolge ist kein Gatekeeper, sondern ein **Portalkeeper**: Sein Sieg öffnet ein Portal in die
nächste Welt, deshalb kann man nach jedem dritten Raid neu einsteigen. The Jailer hält die fest, die aufgegeben haben.

- **Ketten:** Ein verfehlter Angriff (nicht bei „good“) legt eine Sword Art oder einen Trankplatz in Ketten. Gesprengt
  wird durch Gedrückthalten (2,5 s; Taste oder Maus), der Held schlägt so lange nicht zu. Die Kette bleibt an ihrem Trank.
- **Rusted Key:** beim Händler und in Truhen, sprengt alle Ketten. **Amboss** im Lager: alle Ketten weg, keine Heilung.
- **Folgen:** Die Angriffe des Jailers reihen Tippen, Halten (mind. 0,5 s, beim Ring loslassen) und Doppelschläge:
  Shackle Tipp–Halten, Falling Chains Tipp–Tipp–Doppel, Final Sentence Tipp–Tipp–Halten–Doppel, Portal Rend
  Doppel–Halten–Doppel.
- **Vier Phasen:** In der vierten kommen der Glockenschlag (Toll) und die Sporen zurück, dazu Portal Rend.
- **Fesselung** (nur Phase 4, `RAID.bind`): nach je 3 Angriffen legt er statt des nächsten den Helden in Ketten, quer
  über den Bildschirm. Der Held schlägt nicht zu (auch keine Sword Arts, Konter oder Brand; Tränke gehen), der Jailer
  heilt je Sekunde 2,5 % des Lebens dieser Phase (nie über die volle Phase) und schlägt normal weiter, angekündigte
  Angriffe ruhen. Frei kommt man mit 24 Mal Leertaste oder Linksklick; dabei reißt nach und nach eine Kette.
- **Gestalten:** ein gefangener Engel mit einem Auge: in seine Flügel gewickelt, dann entfaltet, dann aufgebrochen; in
  Phase 4 kommt heraus, was darin war (eigene Stimme `horror…`). Jeder Wechsel hat eine eigene Animation
  (`gfx/raid/jailer.ts`) über die Phasenpause; beim letzten wird kurz alles schwarz, dann springt es einen an.
- **Wirbel:** In Phase 4 dreht sich um den ganzen Bildschirm ein lila Portalwirbel (`gfx/raid/vortex.ts`, Teil des
  Hintergrundbilds).
- **Unerbittlich:** Seine Angriffe kommen viel öfter (Abstand × 0,6, in Phase 3 × 0,4
  und in Phase 4 × 0,35: rund 3,4 und 2,6 s zwischen zweien), und während einer ausholt, schlägt er mit 60 %
  seines Tempos normal weiter. Alle anderen Gegner halten dabei still.
- **Design Portalkeeper** (noch offen: die Malerei): deutlich epischer, breiter, die Karte ist im Kampf weg, Name in
  starkem Lila, Hintergrund dunkles Lila.

Stand: Orte, Monster, Jailer (vier Gestalten), Karte, Titelbild und Game Over (`scripts/pixel/abyss.mjs`,
`abyssScenes.mjs`), zwölf eigene Events mit Erzählbildern und der Locksmith (`abyssStops.mjs`), der Mantelhändler
(`ossuaryScenes.mjs`). Gehört wird alles: Monster, Jailer, Ketten, Orte, Wegmusik, Auftritt, Sieg und Game Over.
Events (nur vorhandene Wirkungen, Belohnung auch der Rusted Key): Last Prisoner, Locksmith's Bench, Hanging Lantern,
Tally Wall, Open Cage, Warder's Table, Forge of Irons, Counting Scales, Fallen Climber, Chain into the Dark, Crack in
the World, Singing Keys.
Angriffsbilder: Jeder der vier Angriffe hat eine Fassung für den Treffer und eine für die perfekte Abwehr. Shackle: zwei
Fesseln schnappen zu und werden verschlossen / bersten am Schild. Falling Chains: fünf Morgensterne schlagen ein / ein
Hieb kappt alle Ketten. Final Sentence: ein Käfig fällt und wird abgeschlossen / er wird gespalten. Portal Rend: die
Welt reißt auf und Hände greifen heraus / der Riss wird zugeschlagen. Ohne volle Bewegung steht nur ein Bild da.

Gebietsmusik: das Lied der Gefangenen (`abyssBar`). Männerstimmen in Ruf und Antwort, Hammer und Ketten im Takt: auf dem
Weg, am Feuer (nur gesummt), vor dem Jailer und im Monsterkampf mit Trommeln und langen Ahs. Der Kampf wird wie die
Boss-Themen hinter dem Ladebildschirm vorberechnet.

Banner: die ersten Takte des Requiems in voller Besetzung (`abyssFanfare`, hinter dem Ladebildschirm vorberechnet); sein
Schrei liegt leise darunter.

Theme: ein Requiem in vier Phasen.
