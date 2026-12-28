# Skyspire

## Die Simulation gehört zu jedem Feature

`simulator/` spielt das Spiel ohne Bildschirm und prüft die Balance. Wer etwas am Spiel hinzufügt oder ändert, das
Fortschritt, Stärke, Gegner, Belohnungen oder Aktionen des Spielers betrifft (auch ganz neue Mechaniken wie Raids oder
Prestige), passt sie **im selben Arbeitsgang** an. Fertig ist ein Feature erst, wenn:

1. die Bots es benutzen, je Spielertyp so, wie ein solcher Spieler es täte (`simulator/run.ts`, `bots/`, `value.ts`);
2. überlegt ist, wie man es ausnutzen könnte, und das eine Gewohnheit des Bug-Abusers ist;
3. `chaos.ts` die neuen Aktionen drückt;
4. die Dokumente und `abdeckung.json` stimmen, neue Ziele in `anforderungen.md` und `targets.json` mit dem Nutzer
   abgesprochen sind;
5. `npm test` und `npm run check` durchlaufen und der `balancer`-Agent (Skill `balancing`) die Wirkung gemessen hat.
