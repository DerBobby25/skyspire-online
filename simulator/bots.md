# Die Bots

Jeder Lauf hat ein **Profil**: Spielertyp (wie gut jemand entscheidet), Verhalten (wie oft jemand hinschaut), Build
(Richtung) und bei Min-Maxer und Bug-Abuser zusätzlich Gewohnheiten. `npm test` schlägt an, wenn hier ein Typ,
Verhalten, Build oder eine Gewohnheit aus dem Code fehlt.

## Spielertypen

| | `wild` (Planlos) | `normal` | `thinker` (Rechner) | `minmax` | `abuser` (Bug-Abuser) |
|---|---|---|---|---|---|
| Skillpunkte | zufällig, 1-3 Ränge | feste Reihenfolge des Builds | nimmt, was je Punkt am meisten bringt, plant ab und zu alles neu | wie Rechner | wie Rechner |
| Ausrüstung | zufällig, lässt Geld liegen | "Buy max" | bestes Verhältnis von Gewinn zu Preis, spart darauf | wie Rechner | wie Rechner |
| Relics | tauscht selten und zufällig | nach Seltenheit und Level | probiert aus, verkauft Überschuss | wie Rechner | wie Rechner |
| Seelen | zufällig | Lieblinge des Builds | probiert alle Kombinationen | wie Rechner | wie Rechner |
| Aether-Shop | zufällig | feste Liste | Komfort zuerst, dann Relics aufwerten und neu würfeln | wie Rechner | wie Rechner |
| Dungeon-Einstieg | sobald offen | 4 Floors über der Stufe | ab empfohlenem Floor (-1) | (-2), wiederholt den neuesten | wie Min-Maxer |
| im Dungeon | zufällig | Lagerfeuer bei wenig HP, Elite bei viel | plant den besten Weg durch die Karte | wie Rechner | wie Rechner |
| Boss | sobald möglich | sobald möglich | erst wenn die Schätzung gut ist (spätestens nach 4 min) | wie Rechner | wie Rechner |
| nach 4 Niederlagen | alles neu, zufällig | alles neu: erst `balanced`, später `tank` | plant neu | plant neu | plant neu |

**`replay` (dein Run):** folgt den echten Spielständen: Skills in Richtung des nächsten Stands, Ausrüstung im
gleichen Verhältnis, Relics und Seelen des passenden Stands, Dungeons bei den Floors, bei denen sie damals fertig
waren. Er spielt aktiv und ist damit meist schneller als das Original, das nebenbei lief.

## Verhalten

| | schaut hin | nach verlorenem Boss | Dungeons | Besonderes |
|---|---|---|---|---|
| `active` | alle 2 s | 45 s warten und erst stärker werden | ja | |
| `casual` | alle 5 min | überlässt es dem Auto-Advance | ja | Auto-Buy bleibt an |
| `rusher` | alle 2 s | 30 s, sofort wieder | **nie** | |
| `farmer` | alle 3 s | 180 s und erst stärker werden | ja, wiederholt den neuesten | farmt 150 s vor jedem Boss |

- In den ersten 15 Minuten schaut jeder mindestens alle 5 s hin.
- "Erst stärker werden" heißt: mindestens 2 Level bzw. 4 % mehr, höchstens 15 Minuten lang.
- Einen verlorenen Dungeon versucht man erst wieder mit 25 % mehr Level oder nach 1,5 Stunden.

## Builds

| | Reihenfolge (Typ `normal`) | Gewicht aufs Überleben (`value.ts`) |
|---|---|---|
| `attack` | Edge, Cleave, Mastery, dann Berserker und Duelist zuerst | 0,06 |
| `balanced` | Edge, Cleave, Vigor, Wind, dann Duelist und Bastion | 0,25 |
| `tank` | Vigor, Wind, Breath, Edge, Cleave, dann Bastion und Wanderer | 0,7 |

## Gewohnheiten (Min-Maxer und Bug-Abuser)

Jede wird **einzeln** gespielt, damit man sieht, was sie wert ist; in den Zielen zählt die schnellste Variante.

Vom Spiel so gewollt:
- `switch`: drei Builds (Farmen, Boss, Dungeon) mit eigenen Skills, Relics und Seelen.
- `rounds`: geht reihum durch alle geschafften Dungeons.

Nicht gewollt (nur Abuser, immer zusammen mit `switch`):
- `discount`: kauft Ausrüstung mit dem Rabatt-Build und wechselt zurück.
- `swap`: legt kurz vor dem Todesstoß den Farm-Build an, weil die Belohnung dann berechnet wird.
- `reload`: lädt die Seite neu, das setzt Abklingzeiten zurück.
- `sell`: hebt alte Relics mit Aether an und verkauft sie (Aether wird zu Coins).
- `pause`: geht mitten im Boss-Kampf in einen Dungeon; der angeschlagene Boss wartet.

`reload` und `pause` sind seit dem 2026-12-27 im Spiel geschlossen. Die Gewohnheiten bleiben, damit auffällt, falls sie
je wieder etwas bringen.

**Bekannte Eigenheit:** Ohne `switch` bleibt der Min-Maxer immer beim ersten Build, und der ist auf Farmen
ausgerichtet (der Rechner baut dagegen aufs Vorankommen). Oft ist das die schnellste Variante.

## Wie "gut" gerechnet wird

`value.ts` liest nur `computeStats`: Schaden je Sekunde, wie lange man gegen den Boss überlebt, Kills je Sekunde,
Coins, XP, Kosten. Daraus wird je nach Ziel (`push`, `farm`, `survive`) eine Zahl. Es ist eine Schätzung: Der Rechner
nimmt den besten **nächsten** Schritt, nicht den besten Gesamtplan. Ein Mensch kann also besser sein.

## Wie oft welcher Spieler läuft

Je Seed (Standard 20): `thinker` und `normal` in allen 4 Verhalten × 3 Builds einmal; `wild` je Verhalten
(`balanced`) dreimal; jede Gewohnheits-Variante von `minmax` (4) und `abuser` (6) × 3 Builds halb so oft; `replay`
halb so oft. Zusammen 1.030 Läufe.

## Raids (`bots/raid.ts`)

Ab Floor 101, außer Rusher und Replay. Casual höchstens stündlich, sonst alle 15 Minuten; nach einer Niederlage erst stärker werden. Tiefer geht, wer die Beute dieses Raids schon einmal heimgebracht hat (wild immer). Je Spielertyp: Genauigkeit beim Quicktime-Event (Casual schaut oft nicht hin) und Umgang mit Tränken (wild trinkt wahllos, wise hebt für Phase 3 auf). Bei vollen Plätzen werfen die Überlegten beim Händler den schwächsten Trank für einen besseren weg. Aus der Fesselung des Jailers befreien sie sich durch Hämmern (wild 5, normal und Rechner 7, Min-Maxer 8 Anschläge je Sekunde; wer nicht hinschaut, langsamer), der Bug-Abuser mit einem Auto-Klicker. Die Spezialangriffe der Monster beantworten sie mit derselben Genauigkeit wie den Bellwarden. Rechner, Min-Maxer und Abuser nehmen Second Wind von der Automatik und lösen es erst unter 45 % HP aus. Am Lagerfeuer verbrennen sie den Grave Sage gegen den schlimmsten Fluch statt zu rasten, wenn sie es sich leisten können: die Rechner ab 65 % HP, die Normalen ab 85 %, wild nach Laune. Beim Shady Trader kaufen alle die Ware mit dem größten Nutzen, die sie bezahlen können, solange etwas geht (wild greift zufällig zu oder geht weiter). Weil ein Buff den ganzen Run hält und ein Trank nur einmal, halten Rechner, Min-Maxer und Abuser beim Trankhändler 90 Obols zurück, solange der Shady Trader noch auf dem Weg liegt. Der Bug-Abuser mit `rounds` farmt Raid 1 ohne Pause (es gibt keinen Cooldown). Gegen den Bellwarden („Toll of the Living“: mehr Leben, härtere Schläge) heilen Rechner, Min-Maxer und Abuser später: sie bleiben knapp über dem, was ein Schlag nimmt. Events wählen alle blind (der Ausgang ist vorher nicht zu sehen), auch die, die in einen Hinterhalt führen; der Kampf läuft dann wie jeder andere. Im Festering Deep trinken sie das Antidot gegen Gift bei wenig HP (Rechner auch ab 18 Sporen), die Rechner waschen ab 10 Sporen am Feuer statt zu rasten, wenn sie gesund genug sind (wild nach Laune), und beim Weitergehen lassen alle den schlimmsten Fluch zurück (wild irgendeinen).
