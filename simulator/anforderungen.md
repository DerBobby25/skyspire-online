# Anforderungen an die Balance

Die Zahlen stehen in `targets.json`; hier steht, **warum**. Jedes Ziel aus `targets.json` hat hier einen Abschnitt mit
genau seinem Namen, sonst schlägt `npm test` an. Kommt ein Feature dazu, wird diese Datei mit angepasst.

Ziele ändert nur der Nutzer. Wer meint, ein Ziel passe nicht, sagt das und begründet es.

## Grundsätze

1. Normale Monster im Turm dürfen ungefährlich sein, man soll sie farmen können.
2. Bei **Bossen und Dungeon-Kämpfen** müssen HP und Regeneration zählen, nicht nur die Zeitlimits.
3. Wer länger gefarmt und gute Relics hat, soll das merken. Wer rusht, soll schnell merken, dass die Bosse aufholen.
4. Man muss klar sehen, dass man stärker wird: alte Floors sind deutlich leichter.
5. Der Turm bremst immer wieder, damit sich Dungeons und Seelen lohnen. Dungeons dürfen den Helden nicht übermächtig machen.
6. Nachdenken wird belohnt, aber auch wer wild verteilt, kommt ans Ziel.
7. Exploits sollen nichts Nennenswertes bringen.

## Ziele

"Normal" ist ein Spieler, der einer Richtung folgt ohne nachzurechnen (siehe [bots.md](bots.md)).

### Normal, casual: hours to floor 100
2,5 bis 3,5 Stunden. Der wichtigste Maßstab für das Tempo: jemand, der nebenbei spielt. Vor der ersten Balance-Runde
waren es 1,7 h, viel zu schnell, die Dungeons kamen nicht hinterher.

### Thinker takes this share of the normal player's time
60 bis 80 %. Wer rechnet, ist deutlich, aber nicht doppelt so schnell.

### Wild takes this share of the normal player's time
105 bis 150 %. Planloses Verteilen kostet Zeit, sperrt aber niemanden aus.

### Min-maxer takes this share of the thinker's time
82 bis 93 %. Alles Gewollte auszureizen bringt 10 bis 15 % Vorsprung.

### Bug abuser takes this share of the min-maxer's time
Mindestens 95 %. Ist der Abuser viel schneller, ist ein Exploit zu viel wert.

### Active is not several times faster than casual
Aktiv braucht 60 bis 100 % der Zeit von nebenbei. Es ist ein Idle-Spiel: Dabeisitzen hilft, ist aber keine Pflicht.

### Wild players who never get on
Keiner. Auch Pech beim Verteilen darf nicht für immer festsetzen (nach Niederlagen wird umgeskillt).

### HP a boss costs the normal player
40 bis 55 % der HP beim gewonnenen Versuch.

### HP a boss costs the rusher
65 bis 90 %, manchmal der Tod. Rushen soll gefährlich sein.

### HP a boss costs the farmer
15 bis 35 %. Gut gefarmt soll man die Überlegenheit merken, ohne unverwundbar zu sein.
*Stand 2026-12-27: wird verfehlt (0 %). Der Farmer-Bot farmt extrem; offen, ob das Ziel gelockert wird.*

### HP an old boss (15 floors back) costs
Höchstens 10 %. So sieht man den Fortschritt.

### Boss fights over within two seconds
Höchstens 5 % der Boss-Kämpfe. Ein Boss, der sofort umfällt, ist keiner (früher durch Crescent Cleave).

### Normal players who stop getting on
Keiner. Wer normal und nebenbei spielt, bleibt nie dauerhaft hängen.

### A theme boss floor takes this many times as long as others
2- bis 8-mal so lang. Jeder zehnte Floor ist eine spürbare Hürde, die einen Dungeon und eine Seele wert ist.

### Dungeon runs the normal player wins
50 bis 85 %. Dungeons sind eine Herausforderung, keine Formsache und keine Wand.

### Seconds a boss fight takes
Ein typischer gewonnener Boss-Kampf dauert 10 bis 45 Sekunden. Seit dem 2026-12-28 gibt es kein Zeitlimit mehr; der
Gegner schlägt immer härter, je länger der Kampf dauert, und HP, Regeneration und Block sind damit die Kampfzeit.

### Boss fights that drag on beyond two minutes
Höchstens 2 %. Auch ein sehr zäher Held soll nicht minutenlang in einem Kampf festsitzen.

## Nicht messbar

Ob sich etwas gut anfühlt, ob die Oberfläche verständlich ist und ob etwas Spaß macht. Das prüft nur ein Mensch.
