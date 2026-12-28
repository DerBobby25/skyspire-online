# Balance-Historie

Neueste Einträge oben: Anlass, Änderung, gemessene Wirkung, offene Punkte.

## 2026-12-28: Wachsender Schaden statt Boss-Timer und Dungeon-Wut

**Anlass:** Seit HP als Grenze taugen, wirkte das Zeitlimit unpassend.

**Regel:** Turm-Bosse und alle Dungeon-Gegner schlagen mit 80 % ihres Werts und dann quadratisch härter,
`fightStartShare * (1 + (t / Spanne)²)`. Spanne: Turm-Boss 30 s (Summit 150 s), Dungeon 60 s, Dungeon-Boss 75 s,
höhere Dungeons kürzer. Forced March und World Walker verlängern die Spanne der Turm-Bosse.

**Nach der Suche geändert:** `killCoinsGrowth` 1.16→1.17, `themeBossHp` 1.4→1.7, `bossDamageFactor` 1.9→2.25,
`bossMaxMiss` 0.53→0.52, `attackPerLevel` 1.4→1.7, erster Dungeon-Sieg 7→8 Level, Dungeon-Elite-Schaden 2.1→2.5,
Dungeon-Boss-HP 55→75.

| Stunden bis Floor 100 | mit Timer | wachsend |
|---|---|---|
| Normal, nebenbei | 3,8 | 2,5 |
| Normal, aktiv | 3,7 | 2,5 |
| Echter Run nachgespielt | 1,8 | 1,1 |
| Planlos, nebenbei | 6,6 | 5,6 |
| Min-Maxer | 1,5 | 0,7 |

**Offen:** 12 von 17 Zielen. Planlos 223 % der normalen Zeit (≤150); Rusher verlieren >100 % HP je gewonnenem Boss und
sterben sehr oft, bleiben aber nicht mehr hängen; Farmer 0 % HP-Verlust; Normal nebenbei 2,497 h (≥2,5); Aktiv 102 %
von nebenbei (≤100). Starke Spieler sind deutlich schneller geworden.

## 2026-12-27: Zwei Exploits geschlossen

Neuladen ändert nichts mehr (HP, Abklingzeiten, Wartezeit und ein laufender Boss-Kampf werden gespeichert). Während
eines Boss-Kampfs kann man keinen Dungeon betreten. Chaos-Test: nur noch die kurz zu hohen HP nach An-/Ablegen.

## 2026-12-27: Erste Runde (Branch `balance`, Testphase)

**Anlass:** HP und Regeneration wurden schnell bedeutungslos, nur Zeitlimits bremsten; Floor 100 kam viel zu früh.

| Wert | vorher | nachher |
|---|---|---|
| `enemyHpGrowth` | 1.19 | 1.2 |
| `killCoinsGrowth` | 1.15 | 1.16 |
| `xpExponent` | 1.5 | 1.6 |
| `bossDamageFactor` | 2.3 | 1.9 |
| `themeBossHp` / `themeBossDamage` (neu) | 1 / 1 | 1.4 / 1.1 |
| `bossRamp` je Floor, 10-150 (neu) | 1 | 1.008 |
| `bossHealShare` (neu) | 1 | 0.7 |
| `bossMaxMiss` (neu) | 0.9 | 0.53 |
| `cleaveBossShare` (neu) | 1 | 0.25 |
| `hpPerLevel` / `attackPerLevel` | 12 / 2 | 8 / 1.4 |
| `maxOverkill` | 10 | 7 |
| `coatGrowth` | 1.085 | 1.067 |
| Dungeon-Level: erster Sieg / Wiederholung | 25 / 8 | 7 / 2 |
| Dungeon-Schaden Monster/Elite/Boss | 1.65 / 2.64 / 4.1 | 1.8 / 2.1 / 2.9 |
| Dungeon-Boss HP | 72 | 55 |

Dazu zwei neue Relic-Effekte: HP-Regeneration und Boss-Resistenz.

| Stunden bis Floor 100 | vorher | nachher |
|---|---|---|
| Normal, nebenbei | 1,7 | 3,8 |
| Normal, aktiv | 1,7 | 3,7 |
| Echter Run nachgespielt | 0,8 | 1,8 |
| Planlos | 4,8 | 6,6 |
| Min-Maxer | 0,8 | 1,5 |

HP-Verlust des normalen Spielers je Boss: 9 % → 48 %. Der Ausgangslauf enthielt bereits die neuen Relic-Effekte.

**Offen:** 8 von 15 Zielen getroffen. Rusher bleiben teils hängen; 10er-Floors 10-mal so lang (Ziel ≤8); Planlos
174 % (≤150); Rechner 53 % (≥60); Dungeon-Siege 43 % (≥50); Farmer 0 % HP-Verlust. Rückmeldung aus dem Spielen steht aus.
