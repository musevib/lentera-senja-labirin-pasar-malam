// Keyboard and mouse input: WASD/arrows queue single steps, a mouse click
// on the board asks for a path to that tile, R restarts, Enter confirms.

import { BOARD_X, BOARD_Y, TILE, VIEW_COLS, VIEW_ROWS } from './config.js';
import { boardLayout } from './render.js';

const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function attachInput(canvas, handlers) {
  window.addEventListener('keydown', (event) => {
    if (KEY_DIRS[event.code]) {
      event.preventDefault();
      handlers.onStep(KEY_DIRS[event.code][0], KEY_DIRS[event.code][1]);
    } else if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      handlers.onConfirm();
    } else if (event.code === 'KeyR') {
      handlers.onRestart();
    }
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (event.clientX - rect.left) * scaleX;
    const my = (event.clientY - rect.top) * scaleY;
    if (mx >= BOARD_X && mx < BOARD_X + VIEW_COLS * TILE && my >= BOARD_Y && my < BOARD_Y + VIEW_ROWS * TILE) {
      const layout = boardLayout(handlers.getState());
      const tx = Math.floor((mx - layout.ox) / layout.tile);
      const ty = Math.floor((my - layout.oy) / layout.tile);
      handlers.onClickTile(tx, ty);
    } else {
      handlers.onConfirm();
    }
  });
}
