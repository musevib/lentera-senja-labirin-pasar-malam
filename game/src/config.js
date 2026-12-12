// Lentera Senja — level table and palette for the night-market maze.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TILE = 34;
export const VIEW_COLS = 26;
export const VIEW_ROWS = 19;
export const BOARD_X = 18;
export const BOARD_Y = 54;
export const PANEL_X = 920;
export const PANEL_W = 342;

export const LEVELS = [
  { name: 'Gang Kios Bunga', cols: 21, rows: 15, seconds: 95, loops: 5, oil: 2 },
  { name: 'Pasar Tengah', cols: 27, rows: 19, seconds: 130, loops: 8, oil: 3 },
  { name: 'Belakang Panggung', cols: 33, rows: 23, seconds: 170, loops: 12, oil: 4 },
];

export const PALETTE = {
  skyTop: '#241433',
  skyBottom: '#4a2438',
  ground: '#3a2a3f',
  groundAlt: '#43304a',
  wall: '#6b4632',
  wallTop: '#8a5f42',
  wallDark: '#4c3020',
  lantern: '#ffd98a',
  lanternCore: '#fff3c4',
  exit: '#7dffb0',
  key: '#ffd23e',
  gate: '#b08850',
  oil: '#7ad7ff',
  text: '#ffeeda',
  dimText: '#cdb6a4',
  panel: '#2c1c33',
  panelEdge: '#6e4a3a',
  accent: '#ffb35c',
  danger: '#ff7a6b',
};

export const LANTERN_RADIUS = 4.6;
export const STEP_MS = 130;
