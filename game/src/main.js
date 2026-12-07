// Boot and the one loop. The input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), the renderer paints what is there, and the four
// screens — title, play, paused and full time — are driven from the same state. With ?shot=<name>
// the page stages a screenshot scene instead of running the loop, paints it twice and sets
// window.__shotReady so a headless browser can capture the frame.
import { W, STEP } from './config.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);

const canvas = document.getElementById('game');
const world = createWorld(seedParam >>> 0);
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let charge = 0;
  let accumulator = 0;
  let last = performance.now();

  function start() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
  }

  function handleActions(actions) {
    if (actions.includes('restart')) start();
    else if (actions.includes('pause') && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
    else if (actions.includes('pause') && screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    else if (actions.length && screen !== SCREEN_PLAY) start();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const actions = input.consumeActions();
    handleActions(actions);

    if (screen === SCREEN_TITLE) {
      world.step(STEP, { dir: { x: 0, y: 0 }, aim: { x: W / 2, y: H / 2 }, actions: [], power: 0, sprint: false });
      renderer.draw(world.state, SCREEN_TITLE);
      return;
    }
    if (screen === SCREEN_PAUSED) {
      renderer.draw(world.state, SCREEN_PAUSED);
      return;
    }

    if (input.holding() && world.state.ball.carrier === world.state.home.striker && world.state.phase === 'play') {
      charge = Math.min(1, charge + 0.016);
    } else if (!input.holding()) {
      charge = 0;
    }

    const firing = actions.includes('shoot');
    const aim = input.aim();
    const sprint = input.sprint();
    const power = firing ? charge : 0;

    while (accumulator >= STEP && screen === SCREEN_PLAY) {
      world.step(STEP, { dir: input.direction(), aim, sprint, actions: screen === SCREEN_PLAY ? actions : [], power });
      accumulator -= STEP;
      if (world.state.phase === 'fulltime') {
        screen = SCREEN_OVER;
        break;
      }
    }
    if (firing) charge = 0;

    renderer.draw(world.state, screen);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();