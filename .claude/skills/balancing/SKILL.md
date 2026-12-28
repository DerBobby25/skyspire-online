---
name: balancing
description: Balance von Skyspire messen und prüfen mit dem Simulator in simulator/. Benutzen, wenn eine Änderung das Balancing betreffen kann (Gegner, Bosse, Dungeons, Skills, Ausrüstung, Relics, Seelen, Shop, XP, Coins, neue Mechaniken), bei Fragen zu Tempo, Schwierigkeit oder Exploits, und bevor Werte geändert werden.
---

# Balancing mit dem Simulator

## Zuerst lesen

1. `simulator/anforderungen.md`: was erreicht werden soll und warum.
2. `simulator/ablauf.md`: Befehle, Optionen, Vorgehen.
3. `simulator/bots.md`: wer da spielt. Nötig, um Ergebnisse richtig zu deuten.
4. `simulator/historie.md`: was schon versucht wurde. Nicht unbemerkt zurückdrehen, was dort steht.

## Regeln

- **Werte nur nach Zustimmung des Nutzers ändern.** Erst messen, dann vorschlagen: was, warum, erwartete Wirkung.
- **Ziele ändert nur der Nutzer.** Ein Ziel, das nicht passt, wird benannt, nicht umgangen.
- Nie committen oder pushen, ohne dass der Nutzer es sagt. Die Spielstände in `../skyspire-saves/` nie ins Repo.
- Läuft der Dev-Server des Nutzers, lädt jede Änderung in `src/` das Spiel im Browser neu. Vorher Bescheid sagen.
- Bevor ein langer Lauf als "läuft" gemeldet wird, die Ausgabe ansehen. Ein stiller Lauf kann hängen.
- Lange Läufe im Hintergrund starten und die Ausgabe in eine Datei in `simulator/out/` schreiben.

## Welcher Lauf?

| Änderung | Lauf |
|---|---|
| reine Optik, Ton, Text | keiner |
| ein einzelner Wert, kleiner Skill oder Effekt | `npm run sim -- --quick` |
| mehrere Werte, neue Skills/Relics/Seelen, Dungeon-Regeln | Baseline, `--quick`, dann großer Lauf |
| neue Mechanik | zuerst Bots erweitern (unten), dann großer Lauf, `sim:chaos` |
| Werte sollen gefunden werden | `npm run sim:search`, Ergebnis mit großem Lauf prüfen |

Der Schnellcheck zeigt nur Grobes. Unterschiede unter etwa 15 % sind bei wenigen Spielern Rauschen.

## Neue Features

1. `npm test`: die Alarm-Tests nennen, was Bots oder Doku nicht kennen.
2. Neue Mechanik (Raid, Prestige …): Eintrag in `abdeckung.json`, Schritt in `run.ts`, Entscheidung je Spielertyp in `bots/`, Bewertung in `value.ts`, Knöpfe in
   `chaos.ts`. Überlegen, wie man sie **missbrauchen** könnte, und das als Gewohnheit für den Bug-Abuser einbauen.
3. Verstellbare Zahlen in `BALANCE`, `DUNGEON` oder `GEAR` legen, ggf. in `search.json` aufnehmen.
4. `anforderungen.md`, `bots.md`, `ablauf.md` anpassen.

## Ergebnisse lesen

- Mediane je Profil. `stuck`: 8 Spielstunden ohne neuen Floor.
- Erst prüfen, ob ein seltsames Ergebnis ein **Bot-Fehler** ist (z. B. aktive Spieler langsamer als nebenbei
  spielende), bevor man das Spiel danach verbiegt.
- Die Suche nutzt jede Lücke der Ziele. Sinnlose Werte hinterfragen.

## Bericht an den Nutzer

Auf Deutsch, kurz: die wichtigsten Zahlen vorher/nachher mit Ziel, was getroffen ist, was nicht, ein Vorschlag, die
Grenzen der Messung und der Pfad zum HTML-Bericht. Nach übernommenen Änderungen ein Eintrag in `historie.md`.
