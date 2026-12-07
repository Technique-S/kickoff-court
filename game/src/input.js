// Keyboard, mouse and the two actions that are not continuous: the actions edge-triggered once per
// frame (shoot released, chip pressed, pause, restart) and the continuous ones read every frame
// (movement vector, aim direction, whether the shot is held down).
const KEY_ACTIONS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };

export function createInput(canvas) {
  const keys = new Set();
  const actions = new Set();
  let pointer = { x: 0, y: 0, inside: false };
  let holding = false;

  const rect = () => canvas.getBoundingClientRect();

  const toCanvas = (clientX, clientY) => {
    const r = rect();
    return {
      x: (clientX - r.left) * (canvas.width / r.width),
      y: (clientY - r.top) * (canvas.height / r.height),
    };
  };

  window.addEventListener('keydown', (e) => {
    const map = KEY_ACTIONS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (map) {
      keys.add(map);
      e.preventDefault();
    } else if (e.code === 'Space') {
      actions.add('chip');
      e.preventDefault();
    } else if (e.code === 'KeyP') actions.add('pause');
    else if (e.code === 'KeyR') actions.add('restart');
  });
  window.addEventListener('keyup', (e) => {
    const map = KEY_ACTIONS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (map) keys.delete(map);
  });
  canvas.addEventListener('mousemove', (e) => {
    pointer = toCanvas(e.clientX, e.clientY);
    pointer.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { pointer.inside = false; });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
      holding = true;
      actions.add('shootStart');
    }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0 && holding) {
      holding = false;
      actions.add('shoot');
    }
  });
  window.addEventListener('blur', () => { holding = false; });

  const direction = () => {
    let x = 0;
    let y = 0;
    if (keys.has('left')) x -= 1;
    if (keys.has('right')) x += 1;
    if (keys.has('up')) y -= 1;
    if (keys.has('down')) y += 1;
    if (x !== 0 && y !== 0) {
      x *= 0.7071;
      y *= 0.7071;
    }
    return { x, y };
  };

  const aim = () => {
    if (!pointer.inside) return { x: 1, y: 0 };
    return { x: pointer.x, y: pointer.y };
  };

  const sprint = () => keys.has('Shift') || keys.has('shift');

  const consumeActions = () => {
    const out = [...actions];
    actions.clear();
    return out;
  };

  return { direction, aim, sprint, holding: () => holding, consumeActions };
}