# Ablauf

## Ein einzelner Lauf (`run.ts`)

1. Neues Spiel, Zufall fest nach Seed: **gleicher Seed, gleiches Ergebnis**.
2. Alle 0,1 Spielsekunden läuft `tick` (Turm) bzw. `advance` (Dungeon) aus dem Spiel.
3. Wenn der Bot "hinschaut": Aether, Relics, Skills, Ausrüstung, Sword Arts, ggf. Dungeon, sonst Boss.
4. Mitgeschrieben werden: Zeit und Level je Floor, jeder Boss (Versuche, verlorene HP, Dauer), alle 10 Floors ein
   Boss von 15 Floors früher, Tode, Dungeons.
5. Ende: Ziel-Floor erreicht, 8 Stunden kein neuer Floor (`stuck`) oder Zeitlimit.

## Alle Läufe (`main.ts`)

`pool.ts` verteilt die Profile auf alle Kerne, `aggregate.ts` bildet Mediane je Profil und prüft die Ziele,
`report.ts` schreibt `out/<title>.html` und `.json`.

| Option | Bedeutung | Standard | mit `--quick` |
|---|---|---|---|
| `--seeds N` | Wiederholungen je Profil | 20 | 2 |
| `--floors N` | Ziel-Floor | 150 | 100 |
| `--hours N` | Zeitlimit in Spielstunden | 40 | 20 |
| `--only a,b` | nur diese Spielertypen | alle | normal, thinker, wild, replay |
| `--set name=wert` | eine Zahl probeweise ändern (mehrfach möglich) | | |
| `--baseline` | als Vergleich merken | | |
| `--title name` | Dateiname des Berichts | current | quick |
| `--threads N` | Zahl der Kerne | zwei Drittel (8 von 12) | |

Der Schnellcheck lässt Min-Maxer und Abuser weg (deren Ziele zeigen dann MISS mit `null`) und misst nur bis Floor
100. Er taugt, um grobe Verschiebungen zu sehen, nicht um Feinheiten zu entscheiden.

## Der Bericht

Zielliste (grün/rot), Grafiken je Floor mit Filtern nach Verhalten und Build, was jede Gewohnheit wert ist, Tabelle
aller Spieler. Gestrichelt ist der mit `--baseline` gemerkte Stand. Vor einer Änderung also:
`npm run sim -- --baseline --title baseline`, danach `npm run sim -- --title nachher`.

## Vorgehen bei einer Balance-Frage

1. Baseline vom Stand **vor** der Änderung.
2. Änderung oder Idee mit `--quick` (ggf. `--set`) ansehen.
3. Bei mehreren Stellschrauben `search.json` anpassen und suchen lassen. Die Suche rechnet mit wenigen Spielern,
   ihr Ergebnis **immer** mit einem großen Lauf nachprüfen.
4. Werte nur nach Absprache übernehmen, `npm test` und `npm run check`.
5. Großer Lauf, Vorher/Nachher zeigen, Eintrag in [historie.md](historie.md).

## Suche (`search.ts`)

Probiert je Runde mehrere Wertesätze rund um den bisher besten und behält ihn, wenn er näher an den Zielen liegt.
`search.json` nennt je Stellschraube `min` und `max` (optional `start`, sonst der Wert des Spiels). Der Abstand
zählt je Ziel mit seinem `weight`. Ergebnis in `out/search.json`, mit `--from` geht es dort weiter.
Optionen: `--rounds 30 --per-round 8 --seeds 2 --threads N`. Grenzen, an denen ein Wert klebt, sind ein Hinweis, den
Bereich zu weiten. Die Bug-Abuser sind nicht Teil der Stichprobe.

## Chaos-Test (`chaos.ts`)

Drückt zufällig alle Knöpfe und prüft nach jedem Druck Unmögliches (mehr Skillpunkte als verdient, HP über Maximum,
doppelte Relics, Coins aus dem Nichts, Vorteile durch Neuladen). Optionen: `--sessions 400 --presses 5000`.

Stand 2026-12-27: Neuladen und Dungeon im Boss-Kampf sind geschlossen. Offen ist nur, dass nach An-/Ablegen von Relics die
HP für einen Augenblick über dem Maximum liegen.

## Gleiche Ergebnisse (`same.ts`)

`npm run sim:same -- --save` merkt sich die Ergebnisse fester Läufe, `npm run sim:same` vergleicht. Wer nur
beschleunigt, muss **identisch** bleiben. Nach Änderungen an Spiel oder Bots ist ein Unterschied normal.

## Wenn das Spiel etwas Neues bekommt

`npm test` meldet, was die Bots noch nicht kennen:

| Neu | Zu tun |
|---|---|
| Stat oder Seelen-Kraft | in `value.ts` gewichten |
| Skill | wird von selbst genutzt; ggf. `START`/`PATHS_OF` in `bots/skills.ts` |
| Komfort im Shop | in `WISHES` in `bots/items.ts` |
| Dungeon-Buff | in `strength` in `bots/dungeon.ts` |
| Ziel, Spielertyp, Verhalten, Build, Gewohnheit | in den Dokumenten beschreiben |

Eine **ganz neue Mechanik** (Raid, Prestige) fällt auf, weil sie ein neues Modul in `src/game` oder einen neuen Teil
des Spielstands mitbringt: `npm test` schlägt an, bis `abdeckung.json` sagt, wie die Simulation damit umgeht. Ein
Eintrag dort **ohne** die Bots zu erweitern, ist Selbstbetrug. Dafür braucht `run.ts`
einen neuen Schritt, die Bots eine Entscheidung je Spielertyp, `chaos.ts` die neuen Knöpfe, und `bots.md` und
`anforderungen.md` neue Abschnitte. Neue verstellbare Zahlen gehören in `BALANCE`, `DUNGEON` oder `GEAR`.

## Grenzen

Ohne Bildschirm bleiben Klick-Fehler und mehrere Tabs unentdeckt. Exploits findet er nur, wenn jemand sie als
Gewohnheit eingebaut hat oder der Chaos-Test darüber stolpert.
