# Skyspire Simulator

Spielt das Spiel tausende Male ohne Bildschirm und sagt, wie es läuft: wie schnell Spieler vorankommen, was Bosse sie
kosten, wo sie hängen bleiben und was Exploits bringen. Die Bots rufen die Funktionen des Spiels selbst auf, es gibt
also **keine zweite Version der Regeln**.

## Echte Spielstände

Jeder Save führt eine Chronik (`src/game/history.ts`): Floors, Bosskämpfe, Dungeons und alle fünf Floors die Ausrüstung.
`node simulator/cli.mjs savereport <datei>` zeigt sie, mit `--json` vollständig. Saves bleiben außerhalb des Repos.

## Dokumente

| Datei | Inhalt |
|---|---|
| [anforderungen.md](anforderungen.md) | Was die Balance erreichen soll, jedes Ziel mit Begründung |
| [bots.md](bots.md) | Spielertypen, Verhalten, Builds, Gewohnheiten |
| [ablauf.md](ablauf.md) | Wie ein Lauf abläuft, Befehle, Bericht, Suche, Chaos-Test |
| [historie.md](historie.md) | Was wann an der Balance geändert wurde und was es gebracht hat |

## Schnellstart

| Befehl | Was er tut | Dauer (12 Kerne, grob) |
|---|---|---|
| `npm run sim -- --quick` | Schnellcheck: wenige Spieler bis Floor 100 | 1 min |
| `npm run sim` | Alle Spieler bis Floor 150, Bericht in `out/current.html` | 10-20 min |
| `npm run sim:search` | Sucht Werte, die die Ziele treffen | 30-60 min |
| `npm run sim:chaos` | Drückt alles in sinnloser Reihenfolge und meldet Unmögliches | 30 s |
| `npm run sim:same` | Prüft, dass eine Beschleunigung die Ergebnisse nicht verändert hat | 1 min |
| `npm test` | enthält die Alarm-Tests: kennen Bots und Doku alles Neue? | Sekunden |

Alle Läufe starten mit niedrigster Priorität; der Rechner bleibt benutzbar. Standard sind 8 von 12 Threads (mehr bringt kaum etwas), `--threads 6` begrenzt weiter.

## Dateien

| Datei | Aufgabe |
|---|---|
| `run.ts` | ein Spieler von Floor 1 an |
| `bots/` | Entscheidungen: `skills.ts`, `items.ts` (Ausrüstung, Relics, Shop, Seelen), `dungeon.ts` |
| `value.ts` | wie gut ein Held ist (für die Bots, die nachrechnen) |
| `pool.ts` | welche Spieler wie oft, verteilt auf alle Kerne |
| `aggregate.ts`, `report.ts` | zusammenfassen, Ziele prüfen, HTML-Bericht |
| `main.ts`, `search.ts`, `chaos.ts`, `same.ts` | die Befehle |
| `knobs.ts` | jede Zahl des Spiels per Namen verstellbar |
| `targets.json`, `search.json` | Ziele und Suchraum |
| `abdeckung.json` | jeder Teil des Spiels und wie die Simulation ihn behandelt |

Die echten Spielstände für den nachgespielten Run liegen **außerhalb des Repos** in `../skyspire-saves/`
(`run1-floorNNN.txt`) und dürfen nie eingecheckt werden. Ohne sie fehlt nur dieser eine Spieler.
