# Balancing: max HP und Regeneration (24.12.2026)

Commit mit der Änderung: `fa2698f` (Branch `regen-balance`)

## Warum

Die Regeneration war ein fester Anteil der max HP. Später heilte sie den Gegnerschaden vollständig weg.

## Was geändert wurde

| Wert | Datei | vorher | nachher |
|---|---|---|---|
| Regeneration bei vielen HP | `src/game/balance.ts` | voller Anteil | über 1000 max HP zählt der Anteil immer weniger (`regenFalloff: 0.2`) |
| Rüstung, max HP pro Stufe | `src/game/gear.ts` | ×1,08 | ×1,085 |
| Skill Vigor | `src/game/stats.ts`, `skills.ts` | +6 % max HP | +7 % |
| Skill Recovery | `src/game/stats.ts`, `skills.ts` | +0,2 % Regeneration | +0,15 % |
| HP auf Relikten (`scale`) | `src/game/relics.ts` | 0,32 | 0,4 |
| Buff Stout Heart | `src/game/dungeon.ts`, `dungeonBuffs.ts` | +30 % max HP | +40 % |
| Buff Titan Blood | `src/game/dungeon.ts`, `dungeonBuffs.ts` | +60 % max HP | +75 % |
| Buff Mending | `src/game/dungeon.ts`, `dungeonBuffs.ts` | +1,5 % Regeneration | +1 % |

Die Formel steht in `healPerSecond` in `src/game/balance.ts`:

    geheilt pro Sekunde = maxHp × Anteil × min(1, (maxHp / 1000) ^ -0,2)

## Gemessen (simulierter Spieler)

Geheilte Gegnertreffer pro Sekunde; Gegner schlagen einmal pro Sekunde zu.

| Spielzeit | vorher | nachher |
|---|---|---|
| 30 Minuten | 0,36 | 0,36 |
| 2 Stunden | 0,48 | 0,15 |
| 8 Stunden | 57 | 0,6 |
| 16 Stunden | 1757 | 2,1 |

Dungeon-Siegquote eines gerade passend starken Helden (vorher → nachher):
Floor 20: 9 → 0 %, Floor 30: 3 → 1 %, Floor 50: 27 → 6 %, Floor 100: 66 → 81 %.

## Rückgängig machen

Alles zurücknehmen:

    git revert fa2698f
    git push

Nur die Stärke der Bremse ändern: `regenFalloff` in `src/game/balance.ts`.
Kleiner heißt mehr Regeneration, `0` entspricht dem alten Verhalten.

Spielstände sind davon nicht betroffen, das Speicherformat ist gleich geblieben.
