// Keyboard and mouse. Held keys walk and jump; the mouse aims at a cell; holding the left button
// breaks blocks (the game paces the blows), a right click places one wardstone, and E wakes a
// lantern pillar. One-shot presses (start, pause, restart, new cave, light) are queued as bit
// flags and taken once by the loop.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_LIGHT = 4;
export const ACTION_NEW = 8;

export function createInput(canvas, view) {
  const held = new Set();
  const mouse = { x: view.width / 2, y: view.height / 2, dig: false, place: false };
  let actions = 0;
  let digHeld = false;
  let digPressed = false;
  let placeQueued = false;

  window.addEventListener('keydown', (event) => {
    if (['Space', 'Enter'].includes(event.code) && !event.repeat) actions |= ACTION_CONFIRM;
    if (['KeyP', 'Escape'].includes(event.code) && !event.repeat) actions |= ACTION_PAUSE;
    if (event.code === 'KeyE' && !event.repeat) actions |= ACTION_LIGHT;
    if (event.code === 'KeyN' && !event.repeat) actions |= ACTION_NEW;
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    digHeld = false;
    digPressed = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', (event) => {
    const box = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - box.left) / box.width) * view.width;
    mouse.y = ((event.clientY - box.top) / box.height) * view.height;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const box = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - box.left) / box.width) * view.width;
    mouse.y = ((event.clientY - box.top) / box.height) * view.height;
    if (event.button === 0) {
      digHeld = true;
      digPressed = true;
    }
    if (event.button === 2) placeQueued = true;
    actions |= ACTION_CONFIRM;
    canvas.setPointerCapture?.(event.pointerId);
  });
  // Releasing anywhere ends the dig, even off the canvas or outside the window.
  window.addEventListener('pointerup', (event) => {
    if (event.button === 0) digHeld = false;
  });
  window.addEventListener('pointercancel', () => {
    digHeld = false;
  });

  // A press that starts the run should not also break the block under the cursor.
  const dropClicks = () => {
    mouse.dig = false;
    mouse.place = false;
    digHeld = false;
    digPressed = false;
    placeQueued = false;
  };

  return {
    mouse,
    dropClicks,
    move() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    jump() {
      return held.has('KeyW') || held.has('ArrowUp') || held.has('Space');
    },
    takeClicks() {
      // A tap that begins and ends inside one frame still counts as one blow.
      const clicks = { dig: digHeld || digPressed, place: placeQueued };
      mouse.dig = clicks.dig;
      mouse.place = placeQueued;
      digPressed = false;
      placeQueued = false;
      return clicks;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
