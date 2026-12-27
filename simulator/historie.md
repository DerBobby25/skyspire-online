# Balance-Historie

Neueste Einträge oben: Anlass, Änderung, gemessene Wirkung, offene Punkte.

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
