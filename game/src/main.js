// Taman Panen — entry point: the loop, canvas scaling and ?shot= staging.
// One clear job: run the world and draw it, live or as a staged screenshot.
import { VIEW_H, VIEW_W } from './config.js';
import { attachInput } from './input.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';
import { newWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? '20261201') >>> 0 || 20261201;
const shot = params.get('shot');

const world = newWorld(seed);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
}

function toLogical(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((e.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function draw(time) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawWorld(ctx, world, time);
}

if (shot) {
  // Staged screenshot: one deterministic frame, then signal readiness.
  resize();
  stageShot(shot, world);
  draw(1200);
  window.__shotReady = true;
} else {
  resize();
  window.addEventListener('resize', resize);
  attachInput(canvas, world, toLogical);
  const status = document.getElementById('status');
  const loop = (time) => {
    draw(time);
    if (status) status.textContent = world.message;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
