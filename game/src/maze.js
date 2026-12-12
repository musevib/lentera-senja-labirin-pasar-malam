// Maze generation (recursive backtracker with a few loops knocked through),
// placement of the key, the locked gate, the exit and lantern-oil pickups,
// plus breadth-first pathfinding used by click-to-move and the shot staging.

import { shuffle } from './random.js';

export const WALL = 1;
export const FLOOR = 0;

export function generateMaze(rng, cols, rows, loops) {
  const grid = Array.from({ length: rows }, () => Array(cols).fill(WALL));
  const stack = [[1, 1]];
  grid[1][1] = FLOOR;
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];
    const options = dirs.filter(([dx, dy]) => {
      const nx = cx + dx;
      const ny = cy + dy;
      return nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && grid[ny][nx] === WALL;
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const [dx, dy] = options[Math.floor(rng() * options.length)];
    grid[cy + dy / 2][cx + dx / 2] = FLOOR;
    grid[cy + dy][cx + dx] = FLOOR;
    stack.push([cx + dx, cy + dy]);
  }
  // Knock a few extra walls through so wrong turns loop back instead of
  // always ending in a dead end.
  let opened = 0;
  let guard = 0;
  while (opened < loops && guard++ < 400) {
    const x = 1 + Math.floor(rng() * (cols - 2));
    const y = 1 + Math.floor(rng() * (rows - 2));
    if (grid[y][x] !== WALL) continue;
    const horizontal = grid[y][x - 1] === FLOOR && grid[y][x + 1] === FLOOR;
    const vertical = grid[y - 1][x] === FLOOR && grid[y + 1][x] === FLOOR;
    if (horizontal || vertical) {
      grid[y][x] = FLOOR;
      opened++;
    }
  }
  return grid;
}

export function bfsDistances(grid, start, blocked) {
  const rows = grid.length;
  const cols = grid[0].length;
  const dist = Array.from({ length: rows }, () => Array(cols).fill(-1));
  const prev = new Map();
  const queue = [start];
  dist[start.y][start.x] = 0;
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (dist[ny][nx] !== -1 || grid[ny][nx] === WALL) continue;
      if (blocked && blocked.has(`${nx},${ny}`)) continue;
      dist[ny][nx] = dist[cur.y][cur.x] + 1;
      prev.set(`${nx},${ny}`, cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return { dist, prev };
}

export function bfsPath(grid, start, goal, blocked) {
  const { dist, prev } = bfsDistances(grid, start, blocked);
  if (dist[goal.y][goal.x] === -1) return null;
  const path = [];
  let cur = goal;
  while (!(cur.x === start.x && cur.y === start.y)) {
    path.unshift(cur);
    cur = prev.get(`${cur.x},${cur.y}`);
  }
  return path;
}

export function farthestCell(dist) {
  let best = { x: 1, y: 1 };
  let bestD = -1;
  for (let y = 0; y < dist.length; y++) {
    for (let x = 0; x < dist[0].length; x++) {
      if (dist[y][x] > bestD) {
        bestD = dist[y][x];
        best = { x, y };
      }
    }
  }
  return best;
}

export function placeLevelObjects(rng, grid, start, oilCount) {
  const { dist, prev } = bfsDistances(grid, start, null);
  const exit = farthestCell(dist);
  // The gate is the exit's only doorway: it stands on the solution path one
  // step before the exit, and any other floor neighbour of the exit is
  // walled off, so a loop in the maze can never bypass the locked gate.
  const gate = prev.get(`${exit.x},${exit.y}`) || exit;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = exit.x + dx;
    const ny = exit.y + dy;
    if (grid[ny] && grid[ny][nx] === FLOOR && !(nx === gate.x && ny === gate.y)) {
      grid[ny][nx] = WALL;
    }
  }
  const blocked = new Set([`${gate.x},${gate.y}`, `${exit.x},${exit.y}`]);
  const keyDist = bfsDistances(grid, start, blocked).dist;
  // Key: far from the start, but never behind the gate.
  const candidates = [];
  for (let y = 1; y < grid.length - 1; y++) {
    for (let x = 1; x < grid[0].length - 1; x++) {
      if (keyDist[y][x] > 6) candidates.push({ x, y, d: keyDist[y][x] });
    }
  }
  candidates.sort((a, b) => b.d - a.d);
  const keyPool = candidates.slice(0, Math.max(3, Math.floor(candidates.length / 4)));
  const key = keyPool[Math.floor(rng() * keyPool.length)] || farthestCell(keyDist);
  // Oil flasks sit in dead ends: a wrong turn can still pay off.
  const deadEnds = [];
  for (let y = 1; y < grid.length - 1; y++) {
    for (let x = 1; x < grid[0].length - 1; x++) {
      if (grid[y][x] !== FLOOR || keyDist[y][x] <= 3) continue;
      const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => grid[y + dy][x + dx] === FLOOR).length;
      if (open === 1 && !(x === key.x && y === key.y)) deadEnds.push({ x, y });
    }
  }
  const oils = shuffle(rng, deadEnds).slice(0, oilCount);
  return { exit, gate, key, oils };
}
