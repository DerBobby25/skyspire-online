# Skyspire Online

Idle RPG about climbing an endless tower.

```
npm install
npm run dev      # play at the printed local address
npm test         # game logic tests
npm run sim      # balance simulation, see simulator/README.md
npm run check    # type check
npm run build    # static files in dist/
SIM=1 npx vitest run sim   # print progression over 8 simulated hours (Git Bash)
```

Tuning values are in `src/game/balance.ts`. The roadmap is in `PLAN.md`.
