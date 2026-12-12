// All drawing for Lentera Senja: the lantern-lit maze board, the minimap
// that fills in as you walk, the timed-and-counted run HUD, and the
// title / win / lose screens.

import { BOARD_X, BOARD_Y, LANTERN_RADIUS, PALETTE, PANEL_W, PANEL_X, TILE, VIEW_COLS, VIEW_H, VIEW_ROWS, VIEW_W } from './config.js';
import { WALL } from './maze.js';

export function boardLayout(state) {
  const tile = state.tile;
  const w = state.grid[0].length * tile;
  const h = state.grid.length * tile;
  return {
    tile,
    ox: BOARD_X + Math.floor((VIEW_COLS * TILE - w) / 2),
    oy: BOARD_Y + Math.floor((VIEW_ROWS * TILE - h) / 2),
    w,
    h,
  };
}

export function cameraFor(state) {
  return { x: 0, y: 0 };
}

function tileLight(state, tx, ty) {
  const dx = tx + 0.5 - (state.player.px / state.tile);
  const dy = ty + 0.5 - (state.player.py / state.tile);
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d <= LANTERN_RADIUS) return 1 - (d / LANTERN_RADIUS) * 0.4;
  return 0;
}

function drawWallTile(ctx, sx, sy, t, light, seedShade) {
  ctx.fillStyle = PALETTE.wallDark;
  ctx.fillRect(sx, sy, t, t);
  ctx.fillStyle = PALETTE.wall;
  ctx.fillRect(sx + 1, sy + 3, t - 2, t - 5);
  ctx.fillStyle = PALETTE.wallTop;
  ctx.fillRect(sx + 1, sy + 3, t - 2, 5);
  ctx.strokeStyle = 'rgba(40,20,10,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx + t / 3, sy + 5);
  ctx.lineTo(sx + t / 3, sy + t - 3);
  ctx.moveTo(sx + (2 * t) / 3, sy + 5);
  ctx.lineTo(sx + (2 * t) / 3, sy + t - 3);
  ctx.stroke();
  if (seedShade) {
    ctx.fillStyle = 'rgba(255,150,90,0.2)';
    ctx.fillRect(sx + 4, sy + 1, t - 8, 3);
  }
  ctx.fillStyle = `rgba(8,4,18,${(1 - light) * 0.62})`;
  ctx.fillRect(sx, sy, t, t);
}

function drawFloorTile(ctx, sx, sy, t, light, alt) {
  ctx.fillStyle = alt ? PALETTE.groundAlt : PALETTE.ground;
  ctx.fillRect(sx, sy, t, t);
  ctx.strokeStyle = 'rgba(20,10,26,0.35)';
  ctx.strokeRect(sx + 0.5, sy + 0.5, t - 1, t - 1);
  ctx.fillStyle = `rgba(255,190,110,${light * 0.2})`;
  ctx.fillRect(sx, sy, t, t);
  ctx.fillStyle = `rgba(8,4,18,${(1 - light) * 0.58})`;
  ctx.fillRect(sx, sy, t, t);
}

function drawKey(ctx, cx, cy, t) {
  const bob = Math.sin(t / 300) * 2;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.strokeStyle = PALETTE.key;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-4, 0, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.lineTo(10, 0);
  ctx.moveTo(7, 0);
  ctx.lineTo(7, 5);
  ctx.moveTo(10, 0);
  ctx.lineTo(10, 4);
  ctx.stroke();
  ctx.restore();
}

function drawGate(ctx, sx, sy, t, open) {
  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(sx + 2, sy + 2, t - 4, t - 4);
  ctx.strokeStyle = PALETTE.gate;
  ctx.lineWidth = 2;
  ctx.strokeRect(sx + 4, sy + 4, t - 8, t - 8);
  ctx.beginPath();
  ctx.moveTo(sx + t / 2, sy + 4);
  ctx.lineTo(sx + t / 2, sy + t - 4);
  ctx.stroke();
  if (!open) {
    ctx.fillStyle = PALETTE.key;
    ctx.beginPath();
    ctx.arc(sx + t / 2, sy + t / 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(sx + t / 2 - 1, sy + t / 2, 2, 4);
  }
}

function drawExit(ctx, sx, sy, tile, t, unlocked) {
  const pulse = 0.65 + Math.sin(t / 260) * 0.2;
  ctx.fillStyle = unlocked ? `rgba(125,255,176,${pulse * 0.4})` : 'rgba(125,255,176,0.14)';
  ctx.fillRect(sx, sy, tile, tile);
  ctx.strokeStyle = PALETTE.exit;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(sx + 4, sy + 3, tile - 8, tile - 6);
  ctx.fillStyle = PALETTE.exit;
  ctx.font = `bold ${Math.max(12, tile - 16)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('➜', sx + tile / 2, sy + tile / 2 + 5);
}

function drawOil(ctx, cx, cy, t) {
  const bob = Math.sin(t / 340 + cx) * 1.5;
  ctx.fillStyle = PALETTE.oil;
  ctx.beginPath();
  ctx.arc(cx, cy + bob + 2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 2, cy + bob - 6, 4, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.arc(cx - 1.5, cy + bob, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, cx, cy, t, facing) {
  const bob = Math.sin(t / 160) * 1.2;
  ctx.save();
  ctx.translate(cx, cy + bob);
  // body: teal shirt
  ctx.fillStyle = '#2fa8a0';
  ctx.beginPath();
  ctx.arc(0, 3, 8, 0, Math.PI * 2);
  ctx.fill();
  // head
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, -5, 5.5, 0, Math.PI * 2);
  ctx.fill();
  // cap
  ctx.fillStyle = '#c94f6d';
  ctx.beginPath();
  ctx.arc(0, -7, 5.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(facing >= 0 ? 2 : -9, -8, 7, 2.5);
  // lantern in hand
  const lx = facing >= 0 ? 10 : -10;
  ctx.strokeStyle = '#8a5f42';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(facing >= 0 ? 5 : -5, 2);
  ctx.lineTo(lx, 4);
  ctx.stroke();
  ctx.fillStyle = PALETTE.lantern;
  ctx.fillRect(lx - 3.5, 4, 7, 9);
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.fillRect(lx - 2, 6, 4, 5);
  ctx.restore();
}

export function drawBoard(ctx, state, t) {
  const layout = boardLayout(state);
  const tile = layout.tile;
  const boardW = VIEW_COLS * TILE;
  const boardH = VIEW_ROWS * TILE;
  ctx.save();
  ctx.beginPath();
  ctx.rect(BOARD_X, BOARD_Y, boardW, boardH);
  ctx.clip();
  ctx.fillStyle = '#160d20';
  ctx.fillRect(BOARD_X, BOARD_Y, boardW, boardH);
  for (let ty = 0; ty < state.grid.length; ty++) {
    for (let tx = 0; tx < state.grid[0].length; tx++) {
      const sx = layout.ox + tx * tile;
      const sy = layout.oy + ty * tile;
      const explored = state.explored.has(`${tx},${ty}`);
      const light = tileLight(state, tx, ty);
      if (!explored && light === 0) {
        ctx.fillStyle = '#1a0f2a';
        ctx.fillRect(sx, sy, tile, tile);
        ctx.strokeStyle = 'rgba(90,60,110,0.25)';
        ctx.strokeRect(sx + 0.5, sy + 0.5, tile - 1, tile - 1);
        continue;
      }
      const shown = Math.max(light, explored ? 0.58 : 0);
      if (state.grid[ty][tx] === WALL) {
        drawWallTile(ctx, sx, sy, tile, shown, (tx * 7 + ty * 13) % 5 === 0);
      } else {
        drawFloorTile(ctx, sx, sy, tile, shown, (tx + ty) % 2 === 0);
      }
      if (tx === state.exit.x && ty === state.exit.y) drawExit(ctx, sx, sy, tile, t, state.gateOpen);
      if (tx === state.gate.x && ty === state.gate.y) drawGate(ctx, sx, sy, tile, state.gateOpen);
      if (!state.hasKey && tx === state.key.x && ty === state.key.y) drawKey(ctx, sx + tile / 2, sy + tile / 2, t);
      if (state.oils.has(`${tx},${ty}`)) drawOil(ctx, sx + tile / 2, sy + tile / 2, t);
    }
  }
  // path preview for click-to-move
  if (state.path.length > 0) {
    ctx.fillStyle = 'rgba(255,217,138,0.55)';
    for (const step of state.path) {
      const sx = layout.ox + step.x * tile + tile / 2;
      const sy = layout.oy + step.y * tile + tile / 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // lantern glow
  const pcx = layout.ox + state.player.px;
  const pcy = layout.oy + state.player.py;
  const flicker = 1 + Math.sin(t / 90) * 0.03 + Math.sin(t / 37) * 0.02;
  const radius = LANTERN_RADIUS * tile * flicker;
  const glow = ctx.createRadialGradient(pcx, pcy, 8, pcx, pcy, radius);
  glow.addColorStop(0, 'rgba(255,224,160,0.5)');
  glow.addColorStop(0.55, 'rgba(255,185,95,0.2)');
  glow.addColorStop(1, 'rgba(255,160,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(BOARD_X, BOARD_Y, boardW, boardH);
  ctx.strokeStyle = 'rgba(255,217,138,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(pcx, pcy, radius * 0.98, 0, Math.PI * 2);
  ctx.stroke();
  drawPlayer(ctx, pcx, pcy, t, state.player.facing);
  ctx.restore();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(BOARD_X, BOARD_Y, boardW, boardH);
}

function drawMinimap(ctx, state) {
  const cols = state.grid[0].length;
  const rows = state.grid.length;
  const w = PANEL_W - 28;
  const cell = Math.min(w / cols, 196 / rows);
  const mw = cell * cols;
  const mh = cell * rows;
  const ox = PANEL_X + (PANEL_W - mw) / 2;
  const oy = 108;
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PETA PASAR — terisi sambil jalan', PANEL_X + 14, 96);
  ctx.fillStyle = '#170e22';
  ctx.fillRect(ox - 3, oy - 3, mw + 6, mh + 6);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!state.explored.has(`${x},${y}`)) continue;
      ctx.fillStyle = state.grid[y][x] === WALL ? '#7a5138' : '#57436b';
      ctx.fillRect(ox + x * cell, oy + y * cell, Math.max(1, cell - 0.5), Math.max(1, cell - 0.5));
    }
  }
  const mark = (p, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (p.x + 0.5) * cell, oy + (p.y + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
  };
  if (state.explored.has(`${state.exit.x},${state.exit.y}`)) mark(state.exit, PALETTE.exit, 4);
  if (state.explored.has(`${state.gate.x},${state.gate.y}`)) mark(state.gate, state.gateOpen ? '#9be8b6' : PALETTE.gate, 3.4);
  if (!state.hasKey && state.explored.has(`${state.key.x},${state.key.y}`)) mark(state.key, PALETTE.key, 3.6);
  mark(state.player, '#ffffff', 4);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(ox - 3, oy - 3, mw + 6, mh + 6);
  return oy + mh + 16;
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function drawPanel(ctx, state, levelName, levelIndex, levelCount) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(PANEL_X, BOARD_Y, PANEL_W, VIEW_ROWS * TILE);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(PANEL_X, BOARD_Y, PANEL_W, VIEW_ROWS * TILE);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Level ${levelIndex + 1}/${levelCount} — ${levelName}`, PANEL_X + 14, BOARD_Y + 28);
  let y = drawMinimap(ctx, state);
  // timer bar
  const frac = Math.max(0, state.timeLeft / state.timeTotal);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`⏱ Waktu ${formatTime(state.timeLeft)}`, PANEL_X + 14, y + 8);
  ctx.fillStyle = '#170e22';
  ctx.fillRect(PANEL_X + 14, y + 16, PANEL_W - 28, 14);
  ctx.fillStyle = frac < 0.22 ? PALETTE.danger : PALETTE.accent;
  ctx.fillRect(PANEL_X + 14, y + 16, (PANEL_W - 28) * frac, 14);
  y += 52;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`👣 Langkah ${state.steps}`, PANEL_X + 14, y);
  ctx.fillText(`⭐ Skor ${state.score}`, PANEL_X + 176, y);
  y += 28;
  ctx.fillStyle = state.hasKey ? PALETTE.key : PALETTE.dimText;
  ctx.fillText(state.hasKey ? '🔑 Kunci di tangan — gerbang terbuka!' : '🔑 Kunci belum ditemukan', PANEL_X + 14, y);
  y += 30;
  ctx.fillStyle = PALETTE.text;
  ctx.font = '15px system-ui, sans-serif';
  const objective = !state.hasKey
    ? 'Tujuan: cari kunci emas di labirin.'
    : 'Tujuan: capai pintu keluar hijau ➜';
  ctx.fillText(objective, PANEL_X + 14, y);
  y += 22;
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '13.5px system-ui, sans-serif';
  ctx.fillText('Botol biru = minyak lentera (+10 detik).', PANEL_X + 14, y);
  y += 26;
  ctx.fillText('Gerak: WASD / tombol panah', PANEL_X + 14, y);
  y += 20;
  ctx.fillText('atau klik petak tujuan dengan mouse.', PANEL_X + 14, y);
  y += 20;
  ctx.fillText('R = ulang level · Enter = mulai', PANEL_X + 14, y);
  if (state.toast) {
    y += 34;
    ctx.fillStyle = 'rgba(255,179,92,0.16)';
    ctx.fillRect(PANEL_X + 10, y - 20, PANEL_W - 20, 30);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(state.toast, PANEL_X + 16, y);
  }
}

export function drawTopBar(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Lentera Senja — Labirin Pasar Malam', 18, 36);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dimText;
  ctx.textAlign = 'right';
  ctx.fillText('Temukan kunci · buka gerbang · capai pintu keluar sebelum lentera padam', VIEW_W - 18, 36);
}

function centerPanel(ctx, w, h) {
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(18,8,26,0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, w, h);
  return { x, y };
}

export function drawTitle(ctx, t) {
  const { x, y } = centerPanel(ctx, 640, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('Lentera Senja', VIEW_W / 2, y + 74);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Labirin Pasar Malam', VIEW_W / 2, y + 112);
  ctx.font = '16.5px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.dimText;
  const lines = [
    'Senja turun di pasar malam. Bawa lentera menyusuri labirin kios,',
    'temukan kunci emas, buka gerbang, dan capai pintu keluar hijau',
    'sebelum waktu habis. Peta di kanan terisi mengikuti langkahmu.',
    '',
    'Gerak: WASD / panah · Klik mouse untuk jalan ke tujuan',
    'Botol minyak biru menambah waktu. 3 level, makin besar & sempit.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 156 + i * 25));
  const pulse = 0.7 + Math.sin(t / 300) * 0.3;
  ctx.fillStyle = `rgba(255,217,138,${pulse})`;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('▶ Klik atau tekan Enter untuk mulai', VIEW_W / 2, y + 336);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`skor terbaik sesi ini: ${ctx.__best || 0}`, x + 320, y + 362);
}

export function drawEnd(ctx, state, won) {
  const { y } = centerPanel(ctx, 560, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? PALETTE.exit : PALETTE.danger;
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.fillText(won ? '★ Pasar Malam Terlewati!' : 'Lentera Padam…', VIEW_W / 2, y + 70);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '18px system-ui, sans-serif';
  if (won) {
    ctx.fillText('Kamu mencapai pintu keluar di ketiga level.', VIEW_W / 2, y + 112);
    ctx.fillText(`Skor akhir: ${state.score}`, VIEW_W / 2, y + 152);
    ctx.fillText(`Total langkah: ${state.totalSteps}`, VIEW_W / 2, y + 182);
    ctx.fillText(`Sisa waktu terakhir: ${formatTime(state.timeLeft)}`, VIEW_W / 2, y + 212);
  } else {
    ctx.fillText('Waktu habis di tengah labirin.', VIEW_W / 2, y + 112);
    ctx.fillText(`Skor: ${state.score} · Langkah level ini: ${state.steps}`, VIEW_W / 2, y + 152);
    ctx.fillText('Coba lagi — peta yang sudah terisi membantumu.', VIEW_W / 2, y + 182);
  }
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(won ? '▶ Klik / Enter — main lagi dari level 1' : '▶ Klik / Enter — ulangi level ini', VIEW_W / 2, y + 272);
}
