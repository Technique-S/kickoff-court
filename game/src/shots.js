// The screenshot scenes behind ?shot=cover|play|goal|end. Each builds a real, valid game state —
// the same state object the loop runs on, placed and scored so the frame shows the match at its
// most legible — and hands back the screen to draw. Nothing is composited: the renderer paints the
// state exactly as it paints a live frame.
import { SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { L, R, T, B, CX, CY, GOAL } from './config.js';

function place(world, { ball, score, clock, strikerHome, strikerAway, goalieHome, goalieAway }) {
  const s = world.state;
  s.score.home = score.home;
  s.score.away = score.away;
  s.clock = clock;
  s.phase = 'play';
  s.phaseTimer = 0;
  s.ball.x = ball.x;
  s.ball.y = ball.y;
  s.ball.vx = ball.vx ?? 0;
  s.ball.vy = ball.vy ?? 0;
  s.ball.carrier = null;
  const set = (p, x, y) => {
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
  };
  set(s.home.striker, strikerHome.x, strikerHome.y);
  set(s.away.striker, strikerAway.x, strikerAway.y);
  set(s.home.goalie, goalieHome.x, goalieHome.y);
  set(s.away.goalie, goalieAway.x, goalieAway.y);
  s.events.length = 0;
}

/**
 * Stage a named scene and return the screen to draw over it.
 * cover: a shot from distance at the far goal, the keeper bailed out.
 * play: open play in the middle of the pitch after a goal.
 * goal: the ball in the net, the scoring side on the run.
 * end: the full-time whistle with the final score.
 */
export function stageShot(name, world) {
  const s = world.state;
  world.reset();
  if (name === 'goal') {
    place(world, {
      ball: { x: R - 6, y: GOAL.cy },
      score: { home: 2, away: 1 },
      clock: 78,
      strikerHome: { x: R - 110, y: GOAL.cy - 80 },
      strikerAway: { x: L + 170, y: GOAL.cy + 90 },
      goalieHome: { x: R - 70, y: GOAL.cy },
      goalieAway: { x: L + 70, y: GOAL.cy - 20 },
    });
    s.phase = 'goal';
    s.phaseTimer = 1.1;
    s.events.push({ type: 'goal', team: 'home' });
  } else if (name === 'end') {
    place(world, {
      ball: { x: CX, y: CY },
      score: { home: 3, away: 1 },
      clock: 0,
      strikerHome: { x: L + 260, y: CY },
      strikerAway: { x: R - 260, y: CY },
      goalieHome: { x: L + 80, y: GOAL.cy },
      goalieAway: { x: R - 80, y: GOAL.cy },
    });
    s.phase = 'fulltime';
  } else if (name === 'cover') {
    place(world, {
      ball: { x: R - 150, y: GOAL.cy - 30 },
      score: { home: 1, away: 1 },
      clock: 63,
      strikerHome: { x: R - 210, y: GOAL.cy - 40 },
      strikerAway: { x: R - 260, y: GOAL.cy + 110 },
      goalieHome: { x: L + 80, y: GOAL.cy },
      goalieAway: { x: R - 70, y: GOAL.cy + 60 },
    });
  } else {
    place(world, {
      ball: { x: CX + 40, y: CY - 20 },
      score: { home: 2, away: 2 },
      clock: 41,
      strikerHome: { x: CX - 120, y: CY - 90 },
      strikerAway: { x: CX + 140, y: CY + 80 },
      goalieHome: { x: L + 80, y: GOAL.cy + 120 },
      goalieAway: { x: R - 80, y: GOAL.cy - 100 },
    });
  }
  return { screen: s.phase === 'fulltime' ? SCREEN_OVER : SCREEN_PLAY };
}