// Keyboard + mouse input. Keys are read as a held set each frame; presses
// (edge) are consumed once by the game loop via takeActions().
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let mouseX = 0;
  let mouseY = 0;
  let mousePressed = false;

  function key(e) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    return k;
  }

  function onDown(e) {
    const k = key(e);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
    if (!held.has(k)) pressed.add(k);
    held.add(k);
  }
  function onUp(e) {
    held.delete(key(e));
  }

  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = e.clientX - r.left;
    mouseY = e.clientY - r.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    e.preventDefault();
    mousePressed = true;
  });
  window.addEventListener('blur', () => held.clear());

  return {
    held,
    takePressed() {
      const out = new Set(pressed);
      pressed.clear();
      return out;
    },
    takeMouse() {
      const p = mousePressed;
      mousePressed = false;
      return { pressed: p, x: mouseX, y: mouseY };
    },
    direction() {
      let x = 0;
      let y = 0;
      if (held.has('a') || held.has('ArrowLeft')) x -= 1;
      if (held.has('d') || held.has('ArrowRight')) x += 1;
      if (held.has('w') || held.has('ArrowUp')) y -= 1;
      if (held.has('s') || held.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y };
    },
  };
}
