// Taman Panen — keyboard and mouse input.
// One clear job: turn keys and clicks into tool choices and plot actions.
import { CROPS, plotAt } from './config.js';
import {
  SCREEN_LOSE, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE, SCREEN_WIN,
  TOOL_HARVEST, TOOL_PLANT, TOOL_WATER,
  applyTool, buySeed, endDay, nextDay, startSeason,
} from './world.js';

function seedCardAt(world, px, py) {
  // Seed cards live in the left panel; their geometry mirrors render.js.
  const panel = { x: 8, y: 104, w: 232 };
  if (px < panel.x || px > panel.x + panel.w) return null;
  const cardH = 62;
  const top = 140;
  for (let i = 0; i < CROPS.length; i += 1) {
    const y = top + i * (cardH + 8);
    if (py >= y && py < y + cardH) return CROPS[i].id;
  }
  return null;
}

function buttonAt(px, py) {
  // End-day button (right panel) and tool buttons (left panel bottom).
  if (px >= 1044 && px <= 1272 && py >= 560 && py <= 604) return 'endDay';
  if (px >= 16 && px <= 120 && py >= 596 && py <= 628) return 'water';
  if (px >= 128 && px <= 232 && py >= 596 && py <= 628) return 'harvest';
  if (px >= 16 && px <= 232 && py >= 560 && py <= 592) return 'plant';
  return null;
}

/** Wire a canvas to the world: mouse clicks and every key the game uses. */
export function attachInput(canvas, world, toLogical) {
  canvas.addEventListener('mousemove', (e) => {
    const p = toLogical(e);
    world.mouse.x = p.x;
    world.mouse.y = p.y;
    world.mouse.plot = plotAt(p.x, p.y);
  });

  canvas.addEventListener('click', (e) => {
    const p = toLogical(e);
    if (world.screen === SCREEN_TITLE) { startSeason(world); return; }
    if (world.screen === SCREEN_SUMMARY) { nextDay(world); return; }
    if (world.screen === SCREEN_WIN || world.screen === SCREEN_LOSE) { startSeason(world); return; }
    const btn = buttonAt(p.x, p.y);
    if (btn === 'endDay') { endDay(world); return; }
    if (btn === 'water') { world.tool = TOOL_WATER; world.message = 'Genggam gayung — klik tanaman untuk menyiram.'; return; }
    if (btn === 'harvest') { world.tool = TOOL_HARVEST; world.message = 'Siap panen — klik tanaman yang sudah matang.'; return; }
    if (btn === 'plant') { world.tool = TOOL_PLANT; world.message = 'Pilih benih, lalu klik bedeng kosong.'; return; }
    const card = seedCardAt(world, p.x, p.y);
    if (card) { buySeed(world, card); return; }
    const plot = plotAt(p.x, p.y);
    if (plot) {
      world.cursor = { bed: plot.bed, col: plot.col };
      applyTool(world, plot.bed, plot.col);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key;
    if (world.screen === SCREEN_TITLE && (k === 'Enter' || k === ' ')) { startSeason(world); return; }
    if (world.screen === SCREEN_SUMMARY && (k === 'Enter' || k === ' ')) { nextDay(world); return; }
    if ((world.screen === SCREEN_WIN || world.screen === SCREEN_LOSE) && (k === 'Enter' || k === 'r' || k === 'R')) { startSeason(world); return; }
    if (world.screen !== SCREEN_PLAY) return;
    if (k >= '1' && k <= '5') {
      const crop = CROPS[Number(k) - 1];
      if (crop) {
        world.selectedCrop = crop.id;
        world.tool = TOOL_PLANT;
        world.message = `${crop.name} dipilih — klik bedeng kosong untuk menanam.`;
      }
      return;
    }
    if (k === 'w' || k === 'W') { world.tool = TOOL_WATER; world.message = 'Genggam gayung — klik tanaman untuk menyiram.'; return; }
    if (k === 'h' || k === 'H') { world.tool = TOOL_HARVEST; world.message = 'Siap panen — klik tanaman yang sudah matang.'; return; }
    if (k === ' ') { e.preventDefault(); endDay(world); return; }
    if (k === 'Enter') { applyTool(world, world.cursor.bed, world.cursor.col); return; }
    if (k === 'r' || k === 'R') { startSeason(world); return; }
    const c = world.cursor;
    if (k === 'ArrowLeft') c.col = Math.max(0, c.col - 1);
    else if (k === 'ArrowRight') c.col = Math.min(5, c.col + 1);
    else if (k === 'ArrowUp') c.bed = Math.max(0, c.bed - 1);
    else if (k === 'ArrowDown') c.bed = Math.min(3, c.bed + 1);
  });
}
