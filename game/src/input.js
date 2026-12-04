// Keyboard + mouse input. Keys are tracked as a live set; the game reads
// them once per tick. Also tracks one-shot presses (scan, board, pause,
// chart, restart, class select) so a single keydown fires once.
export function makeInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    thrust: false,
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    pressed: {}, // one-shot keys consumed by the game loop
  };
}

const KEYMAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'thrust',
};

export function bindInput(input, target) {
  const down = (e) => {
    const mapped = KEYMAP[e.code];
    if (mapped) {
      input[mapped] = true;
      e.preventDefault();
    }
    // One-shot actions.
    if (['KeyE', 'Tab', 'KeyP', 'KeyM', 'KeyR', 'Enter'].includes(e.code)) {
      input.pressed[e.code] = true;
      e.preventDefault();
    }
    if (e.code.startsWith('Digit')) input.pressed[e.code] = true;
  };
  const up = (e) => {
    const mapped = KEYMAP[e.code];
    if (mapped) input[mapped] = false;
  };
  const mouse = (e) => {
    const rect = target.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * 480;
  };
  target.addEventListener('keydown', down);
  target.addEventListener('keyup', up);
  target.addEventListener('mousemove', mouse);
  target.addEventListener('mousedown', (e) => {
    mouse(e);
    input.mouseDown = true;
  });
  target.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  return () => {
    target.removeEventListener('keydown', down);
    target.removeEventListener('keyup', up);
    target.removeEventListener('mousemove', mouse);
  };
}

// Consume a one-shot press if it fired since the last tick.
export function takePress(input, code) {
  if (input.pressed[code]) {
    delete input.pressed[code];
    return true;
  }
  return false;
}
