// STARFALL CHARTER — input.js
// Keyboard + mouse state. The game reads this object each fixed tick; the
// module only records key transitions, it never touches game state.

export const keys = {}; // code -> boolean (held)
export const pressed = {}; // code -> boolean (pressed this tick, consumed by main)
export const mouse = { x: 0, y: 0, down: false, clicked: false };

const CODE_ALIASES = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

export function initInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Tab') e.preventDefault();
    if (e.code === 'Space') e.preventDefault();
    if (!e.repeat) pressed[e.code] = true;
    keys[e.code] = true;
    const alias = CODE_ALIASES[e.code];
    if (alias) keys[alias] = true;
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    const alias = CODE_ALIASES[e.code];
    if (alias) keys[alias] = false;
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(keys)) keys[k] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    mouse.down = true;
    mouse.clicked = true;
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    e.preventDefault();
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
}

// Poll the movement intent for this tick.
export function moveInput() {
  return {
    thrust: !!(keys.up || keys.KeyW),
    reverse: !!(keys.down || keys.KeyS),
    left: !!(keys.left || keys.KeyA),
    right: !!(keys.right || keys.KeyD),
    scan: !!keys.KeyE,
    mine: !!keys.Space,
  };
}

// Consume one-shot presses (called at the end of each tick).
export function consumePressed() {
  for (const k of Object.keys(pressed)) pressed[k] = false;
  mouse.clicked = false;
}
