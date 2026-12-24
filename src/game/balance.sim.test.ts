import { it } from 'vitest';
import { playIdle } from './simulate';
import { newGame } from './state';

// Run with: SIM=1 npx vitest run sim --disableConsoleIntercept
it.runIf(process.env.SIM)('prints progression of an idle player', { timeout: 300_000 }, () => {
  const s = newGame();
  let done = 0;
  for (const minutes of [1, 5, 15, 30, 60, 120, 240, 480]) {
    playIdle(s, (minutes - done) * 60);
    done = minutes;
    console.log(`${minutes} min: floor ${s.highestFloor}, level ${s.level}, blade ${s.gear.blade}, coins ${s.coins.toExponential(1)}`);
  }
});
