// The simulation: two teams, four players, a ball with carry, a 90 second match, goals and the
// clock. Pure logic with no drawing — the renderer paints state, the screenshot scenes stage it.
import { L, R, T, B, GOAL, PLAYER, BALL, GOALIE, MATCH_SECONDS, GOAL_PAUSE_SECONDS, TEAMS, USER_TEAM, AI_TEAM, CX, CY } from './config.js';
import { createRandom } from './random.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx; const dy = ay - by; return dx * dx + dy * dy; };
const len = (x, y) => Math.hypot(x, y) || 1;

function makePlayer({ team, role, x, y, isUser = false }) {
  const kit = TEAMS[team];
  // A striker and a keeper wear different numbers so both players read on the pitch.
  const num = role === 'striker' ? kit.num : team === 'home' ? 1 : 2;
  return {
    team, role, isUser, x, y, vx: 0, vy: 0, r: role === 'goalie' ? GOALIE.r : PLAYER.r,
    stamina: 1, dirX: 0, dirY: 0, carry: null, num, kit, shootCd: 0,
  };
}

function resetPositions(state, keepScore) {
  const s = state;
  s.home.striker.x = L + 200; s.home.striker.y = CY + 40;
  s.home.goalie.x = L + 70; s.home.goalie.y = CY;
  s.away.striker.x = R - 200; s.away.striker.y = CY - 40;
  s.away.goalie.x = R - 70; s.away.goalie.y = CY;
  s.ball.x = CX; s.ball.y = CY;
  s.ball.vx = 0; s.ball.vy = 0;
  s.ball.carrier = null;
  for (const p of [s.home.striker, s.home.goalie, s.away.striker, s.away.goalie]) {
    p.vx = 0; p.vy = 0; p.dirX = 0; p.dirY = 0; p.stamina = 1; p.carry = null;
  }
  if (!keepScore) {
    s.score.home = 0;
    s.score.away = 0;
  }
}

export function createWorld(seed = 7) {
  const rng = typeof seed === 'function' ? seed : createRandom(seed);
  const state = {
    rng,
    clock: MATCH_SECONDS,
    score: { home: 0, away: 0 },
    phase: 'kickoff',
    phaseTimer: 0,
    time: 0,
    ball: { x: CX, y: CY, vx: 0, vy: 0, r: BALL.r, carrier: null },
    events: [],
    shots: { home: 0, away: 0 },
  };
  const home = { team: 'home', striker: null, goalie: null };
  const away = { team: 'away', striker: null, goalie: null };
  state.home = home;
  state.away = away;
  home.striker = makePlayer({ team: 'home', role: 'striker', x: L + 200, y: CY + 40, isUser: true });
  home.goalie = makePlayer({ team: 'home', role: 'goalie', x: L + 70, y: CY });
  away.striker = makePlayer({ team: 'away', role: 'striker', x: R - 200, y: CY - 40 });
  away.goalie = makePlayer({ team: 'away', role: 'goalie', x: R - 70, y: CY });

  const all = () => [home.striker, home.goalie, away.striker, away.goalie];

  function reset() {
    state.clock = MATCH_SECONDS;
    state.phase = 'kickoff';
    state.phaseTimer = 0;
    state.time = 0;
    state.events = [];
    resetPositions(state, false);
  }

  function score(team) {
    state.score[team] += 1;
    state.shots[team] = (state.shots[team] ?? 0) + 1;
    state.phase = 'goal';
    state.phaseTimer = GOAL_PAUSE_SECONDS;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.carrier = null;
    state.events.push({ type: 'goal', team });
  }

  function launch(player, angle, speed) {
    state.ball.carrier = null;
    state.ball.x = player.x;
    state.ball.y = player.y;
    state.ball.vx = Math.cos(angle) * speed;
    state.ball.vy = Math.sin(angle) * speed;
  }

  function tryShoot(p, aim, speed, power = 1) {
    const dx = aim.x - p.x;
    const dy = aim.y - p.y;
    const angle = Math.atan2(dy, dx);
    // A little aim error so a missed shot is a miss, and the ball reads as travelling.
    const jitter = (state.rng() - 0.5) * 0.05 * (2 - power);
    launch(p, angle + jitter, speed * (0.55 + 0.45 * power));
  }

  function updatePlayer(p, desired, dt, sprinting) {
    const speed = p.role === 'goalie' ? GOALIE.speed : PLAYER.speed * (sprinting && p.stamina > 0.05 ? 1.42 : 1);
    if (sprinting && p.role !== 'goalie') p.stamina = Math.max(0, p.stamina - dt * 0.55);
    else p.stamina = Math.min(1, p.stamina + dt * 0.22);

    const tx = desired.x * speed;
    const ty = desired.y * speed;
    p.vx += (tx - p.vx) * Math.min(1, dt * 12);
    p.vy += (ty - p.vy) * Math.min(1, dt * 12);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.dirX = p.vx > 4 ? 1 : p.vx < -4 ? -1 : 0;
    p.dirY = p.vy > 4 ? 1 : p.vy < -4 ? -1 : 0;

    p.x = clamp(p.x, p.r, R - p.r);
    p.y = clamp(p.y, p.r, B - p.r);
  }

  function aiDesired(p) {
    const ball = state.ball;
    if (p.role === 'goalie') {
      // The keeper holds its own goal line and only comes out when the ball is on its doorstep,
      // so a well placed shot beats it but a panicked one does not.
      const edge = p.team === 'home' ? L + 70 : R - 70;
      const close = Math.abs(ball.x - (p.team === 'home' ? L : R)) < 320;
      // The keeper reads an inbound shot and comes out for it, otherwise it holds its line.
      const incoming = (p.team === 'home' && ball.vx < 0) || (p.team === 'away' && ball.vx > 0);
      const targetY = close || incoming ? ball.y : CY;
      const d = len(edge - p.x, targetY - p.y) || 1;
      const pull = close || incoming ? 1 : 0.45;
      return { x: ((edge - p.x) / d) * pull, y: ((targetY - p.y) / d) * pull };
    }
    // Striker: chase the ball, but a striker near its own goal drops back a little to help.
    const dx = ball.x - p.x;
    const dy = ball.y - p.y;
    const d = len(dx, dy);
    const ownGoal = p.team === 'home' ? L : R;
    const urgency = Math.abs(p.x - ownGoal) < 300 ? 0.6 : 1;
    return { x: (dx / d) * urgency, y: (dy / d) * urgency };
  }

  function step(dt, input) {
    state.time += dt;
    state.events.length = 0;

    if (state.phase === 'fulltime') return;
    if (state.phase === 'goal') {
      state.phaseTimer -= dt;
      if (state.phaseTimer <= 0) {
        state.phase = 'play';
        resetPositions(state, true);
      }
      return;
    }

    if (state.phase === 'kickoff') {
      state.phase = 'play';
      resetPositions(state, true);
    }

    state.clock -= dt;
    if (state.clock <= 0) {
      state.clock = 0;
      state.phase = 'fulltime';
      state.events.push({ type: 'fulltime', score: { ...state.score } });
      return;
    }

    const user = state.home.striker;
    const actions = new Set(input.actions ?? []);
    const userAim = input.aim ?? { x: CX, y: CY };

    // Whoever is near the ball carries it; the keepers never carry, they defend the line.
    let carrier = null;
    let best = Infinity;
    for (const p of all()) {
      if (p.role === 'goalie') continue;
      const d = dist2(p.x, p.y, state.ball.x, state.ball.y);
      if (d < best) { best = d; carrier = p; }
    }
    const carryDist = PLAYER.carry + BALL.r;
    state.ball.carrier = best < carryDist * carryDist ? carrier : null;

    updatePlayer(user, input.dir, dt, input.sprint === true);

    // The AI striker decides: chase the ball, dribble it forward when it carries it, and shoot
    // once it is close enough to the far goal. The cooldown keeps it re-firing the same shot.
    const ai = state.away.striker;
    ai.shootCd = Math.max(0, ai.shootCd - dt);
    const distGoal = Math.hypot(ai.x - L, ai.y - GOAL.cy);
    if (state.ball.carrier === ai) {
      if (distGoal < 520 && ai.shootCd <= 0) {
        ai.shootCd = 1.4;
        const keeper = home.goalie;
        const roll = state.rng();
        const spread = roll < 0.75 ? (state.rng() - 0.5) * 80 : (state.rng() - 0.5) * 160;
        tryShoot(ai, { x: L - 10, y: keeper.y + spread }, PLAYER.kick, 0.9 + state.rng() * 0.1);
      } else {
        const dx = L - ai.x;
        const dy = GOAL.cy - ai.y;
        const d = Math.hypot(dx, dy) || 1;
        updatePlayer(ai, { x: dx / d, y: dy / d }, dt, false);
      }
    } else {
      updatePlayer(ai, aiDesired(ai), dt, false);
    }
    updatePlayer(home.goalie, aiDesired(home.goalie), dt, false);
    updatePlayer(away.goalie, aiDesired(away.goalie), dt, false);

    // The user shoots or chips when it carries the ball. The caller tracks the charge (0..1 while
    // the left button is held) and passes it as `power`.
    if (carrier === user) {
      if (actions.has('shoot')) {
        const charge = Math.max(0.15, Math.min(1, input.power ?? 0.5));
        tryShoot(user, userAim, PLAYER.kick, charge);
      } else if (actions.has('chip')) {
        tryShoot(user, userAim, PLAYER.kick * 0.62, 0.9);
      }
    }

    // Ball: carried players drag it, a free ball flies with friction and bounces off the touchlines.
    const b = state.ball;
    if (b.carrier) {
      // Walking the ball into the net is a goal too (a tap-in).
      const c = b.carrier;
      if (c.team === 'home' && b.x > R && Math.abs(b.y - GOAL.cy) < GOAL.halfHeight) { score('home'); return; }
      if (c.team === 'away' && b.x < L && Math.abs(b.y - GOAL.cy) < GOAL.halfHeight) { score('away'); return; }
      const p = b.carrier;
      b.x = p.x + (b.x - p.x) * 0.6;
      b.y = p.y + (b.y - p.y) * 0.6;
      b.vx = p.vx * 1.1;
      b.vy = p.vy * 1.1;
      b.x = clamp(b.x, p.r + b.r, R - p.r - b.r);
      b.y = clamp(b.y, p.r + b.r, B - p.r - b.r);
    } else {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > BALL.maxSpeed) { b.vx = b.vx / sp * BALL.maxSpeed; b.vy = b.vy / sp * BALL.maxSpeed; }
      const f = BALL.friction;
      b.vx *= f;
      b.vy *= f;
      if (Math.abs(b.vx) < 3) b.vx = 0;
      if (Math.abs(b.vy) < 3) b.vy = 0;

      // Touchlines.
      if (b.y < b.r + T) { b.y = b.r + T; b.vy = Math.abs(b.vy); }
      if (b.y > B - b.r) { b.y = B - b.r; b.vy = -Math.abs(b.vy); }

      // Goals: only across the goal line, inside the mouth.
      // A keeper that the ball reaches blocks it: the ball is cleared away from the keeper.
      if (!b.carrier) {
        for (const g of [home.goalie, away.goalie]) {
          const d = Math.hypot(b.x - g.x, b.y - g.y);
          // A keeper dives for an inbound shot and holds its line otherwise.
          const dive = (g.team === 'home' && b.vx < 0) || (g.team === 'away' && b.vx > 0);
          if (d < (dive ? g.r * 6 + b.r : g.r + b.r)) {
            const ux = (b.x - g.x) / (d || 1);
            const uy = (b.y - g.y) / (d || 1);
            const speed = 400 + state.rng() * 180;
            const base = Math.atan2(uy, ux) + (state.rng() - 0.5) * 0.7;
            b.x = g.x + ux * (g.r + b.r);
            b.y = g.y + uy * (g.r + b.r);
            b.vx = Math.cos(base) * speed;
            b.vy = Math.sin(base) * speed;
            break;
          }
        }
      }

      if (b.x < L && Math.abs(b.y - GOAL.cy) < GOAL.halfHeight) { score('away'); return; }
      if (b.x > R && Math.abs(b.y - GOAL.cy) < GOAL.halfHeight) { score('home'); return; }
      if (b.x < L) { b.x = L; b.vx = Math.abs(b.vx) * 0.5; }
      if (b.x > R) { b.x = R; b.vx = -Math.abs(b.vx) * 0.5; }
    }

    // Player/body collisions: push apart so two players cannot occupy one point.
    const ps = all();
    for (let i = 0; i < ps.length; i += 1) {
      for (let j = i + 1; j < ps.length; j += 1) {
        const a = ps[i];
        const c = ps[j];
        const dx = c.x - a.x;
        const dy = c.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const min = a.r + c.r;
        if (d < min) {
          const push = (min - d) / 2;
          const ux = dx / d;
          const uy = dy / d;
          a.x -= ux * push; a.y -= uy * push;
          c.x += ux * push; c.y += uy * push;
        }
      }
    }
  }

  reset();
  return { state, reset, step, all };
}