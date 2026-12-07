# kickoff-court

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Technique-S/kickoff-court/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Technique-S/kickoff-court/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A two-team arcade soccer match: orange SCORCH against blue TIDELINE on a single pitch, 90 seconds, with a keeper for each side, a ball you carry and shoot, a charge meter, a scoreboard and a clock that ends the match. Two teams of three — you, one striker and a keeper against one striker and a keeper — built as plain ES modules with no build step and no network request.

## Run it

```sh
node serve.ts
```

then open http://localhost:8080 in desktop Chrome. It plays with WASD or the arrow keys, the mouse aims, holding the left button charges a shot and releasing fires it, Space chips, Shift sprints, P pauses and R restarts. The hand-in itself runs on Node 22 with the standard library only: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies game/ and screenshots/ to `out` and writes `out/dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=deg3pknd&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>