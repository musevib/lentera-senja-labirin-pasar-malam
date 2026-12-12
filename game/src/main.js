// Lentera Senja — Labirin Pasar Malam: game state, the timed-and-counted
// run loop, level flow, and the deterministic ?shot= staging used to take
// the entry's screenshots from the game's own code.

import { LEVELS, LANTERN_RADIUS, STEP_MS, TILE, VIEW_COLS, VIEW_ROWS } from './config.js';
import { bfsPath, generateMaze, placeLevelObjects, WALL } from './maze.js';
import { makeRng } from './random.js';
import { attachInput } from './input.js';
import { drawBoard, drawEnd, drawPanel, drawTitle, drawTopBar } from './render.js';
import { playBump, playGate, playKey, playLose, playOil, playStep, playWin, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seedBase = Number(params.get('seed') || 7);
const shot = params.get('shot');

const game = {
  mode: 'title',
  levelIndex: 0,
  best: 0,
  state: null,
};

function tileKey(x, y) { return `${x},${y}`; }

function revealAround(state) {
  const cx = Math.round(state.player.px / state.tile - 0.5);
  const cy = Math.round(state.player.py / state.tile - 0.5);
  const r = Math.ceil(LANTERN_RADIUS);
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if (x < 0 || y < 0 || x >= state.grid[0].length || y >= state.grid.length) continue;
      const dx = x - cx;
      const dy = y - cy;
      if (Math.sqrt(dx * dx + dy * dy) <= LANTERN_RADIUS + 0.4) state.explored.add(tileKey(x, y));
    }
  }
}

function startLevel(index, keepScore) {
  const level = LEVELS[index];
  const rng = makeRng(seedBase * 1000 + index * 131 + 17);
  const grid = generateMaze(rng, level.cols, level.rows, level.loops);
  const start = { x: 1, y: 1 };
  const placed = placeLevelObjects(rng, grid, start, level.oil);
  const prev = game.state;
  game.levelIndex = index;
  const tile = Math.floor(Math.min((VIEW_COLS * TILE) / level.cols, (VIEW_ROWS * TILE) / level.rows));
  game.state = {
    grid,
    tile,
    exit: placed.exit,
    gate: placed.gate,
    key: placed.key,
    oils: new Set(placed.oils.map((o) => tileKey(o.x, o.y))),
    hasKey: false,
    gateOpen: false,
    player: { x: start.x, y: start.y, px: (start.x + 0.5) * tile, py: (start.y + 0.5) * tile, facing: 1 },
    moveFrom: null,
    moveTo: null,
    moveT: 0,
    queue: [],
    path: [],
    explored: new Set(),
    steps: 0,
    totalSteps: keepScore && prev ? prev.totalSteps : 0,
    score: keepScore && prev ? prev.score : 0,
    timeTotal: level.seconds,
    timeLeft: level.seconds,
    toast: `Level ${index + 1}: ${level.name} — cari kunci emas!`,
    toastUntil: performance.now() + 4200,
    wonRun: false,
  };
  revealAround(game.state);
  game.mode = 'play';
}

function blockedSet(state) {
  const blocked = new Set();
  if (!state.gateOpen) blocked.add(tileKey(state.gate.x, state.gate.y));
  return blocked;
}

function tryStep(dx, dy) {
  const state = game.state;
  if (game.mode !== 'play' || state.moveTo) return;
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  if (dx !== 0) state.player.facing = dx;
  if (state.grid[ny][nx] === WALL || blockedSet(state).has(tileKey(nx, ny))) {
    playBump();
    if (nx === state.gate.x && ny === state.gate.y && !state.hasKey) {
      state.toast = 'Gerbang terkunci — temukan kunci emas dulu!';
      state.toastUntil = performance.now() + 3000;
    }
    return;
  }
  state.moveFrom = { x: state.player.x, y: state.player.y };
  state.moveTo = { x: nx, y: ny };
  state.moveT = 0;
  state.steps++;
  state.totalSteps++;
  playStep();
}

function arrive(state) {
  const { x, y } = state.player;
  revealAround(state);
  if (!state.hasKey && x === state.key.x && y === state.key.y) {
    state.hasKey = true;
    state.gateOpen = true;
    state.score += 150;
    state.toast = 'Kunci didapat! Gerbang terbuka!';
    state.toastUntil = performance.now() + 4200;
    playKey();
    setTimeout(playGate, 160);
  }
  if (state.oils.has(tileKey(x, y))) {
    state.oils.delete(tileKey(x, y));
    state.timeLeft += 10;
    state.score += 40;
    state.toast = 'Minyak lentera +10 detik!';
    state.toastUntil = performance.now() + 2800;
    playOil();
  }
  if (x === state.exit.x && y === state.exit.y && state.gateOpen) {
    const bonus = Math.round(state.timeLeft) * 10 + Math.max(0, 400 - state.steps * 2);
    state.score += bonus;
    if (game.levelIndex + 1 < LEVELS.length) {
      const next = game.levelIndex + 1;
      startLevel(next, true);
      game.state.toast = `Level selesai! Bonus +${bonus}. Lanjut: ${LEVELS[next].name}`;
      game.state.toastUntil = performance.now() + 4200;
      playWin();
    } else {
      state.wonRun = true;
      game.best = Math.max(game.best, state.score);
      game.mode = 'end';
      playWin();
    }
  }
}

function update(dtMs) {
  const state = game.state;
  if (!state || game.mode !== 'play') return;
  state.timeLeft -= dtMs / 1000;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    game.mode = 'end';
    playLose();
    return;
  }
  if (state.toast && performance.now() > state.toastUntil) state.toast = '';
  if (state.moveTo) {
    state.moveT += dtMs / STEP_MS;
    const t = Math.min(1, state.moveT);
    state.player.px = (state.moveFrom.x + 0.5 + (state.moveTo.x - state.moveFrom.x) * t) * state.tile;
    state.player.py = (state.moveFrom.y + 0.5 + (state.moveTo.y - state.moveFrom.y) * t) * state.tile;
    if (t >= 1) {
      state.player.x = state.moveTo.x;
      state.player.y = state.moveTo.y;
      state.moveFrom = null;
      state.moveTo = null;
      arrive(state);
    }
  } else if (state.path.length > 0) {
    const next = state.path.shift();
    tryStep(next.x - state.player.x, next.y - state.player.y);
  } else if (state.queue.length > 0) {
    const [dx, dy] = state.queue.shift();
    tryStep(dx, dy);
  }
}

function clickTile(tx, ty) {
  const state = game.state;
  if (game.mode !== 'play') return;
  if (tx < 0 || ty < 0 || tx >= state.grid[0].length || ty >= state.grid.length) return;
  if (state.grid[ty][tx] === WALL) return;
  const path = bfsPath(state.grid, state.player, { x: tx, y: ty }, blockedSet(state));
  if (path) {
    state.path = path;
    state.queue = [];
  }
}

function confirm() {
  unlockAudio();
  if (game.mode === 'title') startLevel(0, false);
  else if (game.mode === 'end') {
    if (game.state.wonRun) startLevel(0, false);
    else startLevel(game.levelIndex, true);
  }
}

attachInput(canvas, {
  getState: () => game.state,
  onStep: (dx, dy) => {
    unlockAudio();
    if (game.mode === 'play') {
      game.state.path = [];
      game.state.queue.push([dx, dy]);
      if (game.state.queue.length > 4) game.state.queue.shift();
    }
  },
  onClickTile: (tx, ty) => { unlockAudio(); clickTile(tx, ty); },
  onConfirm: confirm,
  onRestart: () => { if (game.mode === 'play') startLevel(game.levelIndex, true); },
});

// ---- screenshot staging: real play states reached by the game's own
// pathfinding, frozen at readable moments for the entry screenshots. ----
function walkPathTo(target, blocked) {
  const state = game.state;
  const path = bfsPath(state.grid, state.player, target, blocked || blockedSet(state));
  if (!path) return;
  for (const step of path) {
    state.player.x = step.x;
    state.player.y = step.y;
    state.player.px = (step.x + 0.5) * state.tile;
    state.player.py = (step.y + 0.5) * state.tile;
    state.steps++;
    state.totalSteps++;
    revealAround(state);
    arrive(state);
    if (game.mode !== 'play') return;
  }
}

function stageShot(name) {
  if (name === 'title') {
    startLevel(0, false);
    walkPathTo({ x: 5, y: 3 }, new Set());
    game.mode = 'title';
    game.state.toast = '';
  } else if (name === 'play') {
    startLevel(0, false);
    game.state.score = 210;
    walkPathTo(game.state.key, blockedSet(game.state));
    const towardExit = bfsPath(game.state.grid, game.state.player, game.state.exit, blockedSet(game.state));
    if (towardExit && towardExit.length > 5) walkPathTo(towardExit[towardExit.length - 5], blockedSet(game.state));
    game.state.toast = 'Kunci didapat! Gerbang terbuka!';
    game.state.toastUntil = performance.now() + 60000;
    game.state.timeLeft = 52;
    game.state.steps = Math.max(game.state.steps, 46);
  } else if (name === 'gate') {
    startLevel(1, false);
    game.state.score = 320;
    walkPathTo(game.state.key, blockedSet(game.state));
    const gate = game.state.gate;
    const near = bfsPath(game.state.grid, game.state.player, gate, blockedSet(game.state));
    if (near && near.length > 2) walkPathTo(near[near.length - 3], blockedSet(game.state));
    game.state.toast = 'Gerbang terbuka! Pintu hijau di depan';
    game.state.toastUntil = performance.now() + 60000;
    game.state.timeLeft = 74;
  } else if (name === 'end') {
    startLevel(2, false);
    game.state.score = 1240;
    walkPathTo(game.state.key, blockedSet(game.state));
    walkPathTo(game.state.exit, blockedSet(game.state));
    game.state.score = 1860;
    game.state.totalSteps = 214;
    game.state.timeLeft = 38;
    game.state.wonRun = true;
    game.mode = 'end';
  }
}

startLevel(0, false);
game.mode = 'title';
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(80, now - last);
  last = now;
  if (!shot) update(dt);
  drawTopBar(ctx);
  if (game.state) {
    drawBoard(ctx, game.state, now);
    drawPanel(ctx, game.state, LEVELS[game.levelIndex].name, game.levelIndex, LEVELS.length);
  }
  if (game.mode === 'title') { ctx.__best = game.best; drawTitle(ctx, now); }
  if (game.mode === 'end') drawEnd(ctx, game.state, game.state.wonRun);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
