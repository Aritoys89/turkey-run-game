// Keyboard and mouse input for Wattle on the Run.
// Keys are tracked as held state plus a pressed-this-frame queue, so the game can ask both
// "is it down" (lane holds) and "was it just pressed" (jump, start, restart) without missing taps.

export const ACTION_UP = 'up';
export const ACTION_DOWN = 'down';
export const ACTION_JUMP = 'jump';
export const ACTION_CONFIRM = 'confirm';
export const ACTION_MUTE = 'mute';

const KEY_TO_ACTION = new Map([
  ['ArrowUp', ACTION_UP],
  ['KeyW', ACTION_UP],
  ['ArrowDown', ACTION_DOWN],
  ['KeyS', ACTION_DOWN],
  ['Space', ACTION_JUMP],
  ['ArrowRight', ACTION_JUMP],
  ['KeyD', ACTION_JUMP],
  ['Enter', ACTION_CONFIRM],
  ['KeyM', ACTION_MUTE],
]);

export class Input {
  constructor(element) {
    this.held = new Set();
    this.pressed = new Set();
    this.clicked = false;
    this.clickPoint = null;

    window.addEventListener('keydown', (event) => {
      const action = KEY_TO_ACTION.get(event.code);
      if (!action) return;
      event.preventDefault();
      if (!event.repeat) this.pressed.add(action);
      this.held.add(action);
      // Space and Enter double as "confirm" on the menu screens.
      if (action === ACTION_JUMP) this.pressed.add(ACTION_CONFIRM);
    });
    window.addEventListener('keyup', (event) => {
      const action = KEY_TO_ACTION.get(event.code);
      if (action) this.held.delete(action);
    });
    window.addEventListener('blur', () => this.held.clear());

    element.addEventListener('pointerdown', (event) => {
      this.clicked = true;
      this.pressed.add(ACTION_CONFIRM);
      const rect = element.getBoundingClientRect();
      this.clickPoint = {
        x: ((event.clientX - rect.left) / rect.width) * element.width,
        y: ((event.clientY - rect.top) / rect.height) * element.height,
      };
    });
  }

  /** True once per physical press; asking consumes it. */
  consume(action) {
    if (!this.pressed.has(action)) return false;
    this.pressed.delete(action);
    return true;
  }

  isHeld(action) {
    return this.held.has(action);
  }

  /** True once per mouse click or tap; asking consumes it. */
  consumeClick() {
    if (!this.clicked) return false;
    this.clicked = false;
    return true;
  }

  /** Drop anything queued, e.g. when a screen changes under the player's fingers. */
  clear() {
    this.pressed.clear();
    this.clicked = false;
  }
}
