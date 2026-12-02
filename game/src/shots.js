// Taman Panen — staged screenshot scenes behind ?shot=title|garden|harvest|end.
// Each scene plays the real rules forward from a fresh world, so every frame
// is what the real game looks like, and the same seed always gives the same frame.
import { CROPS } from './config.js';
import {
  SCREEN_TITLE, SCREEN_WIN, TOOL_HARVEST, TOOL_WATER,
  endDay, harvestPlot, newWorld, nextDay, plantSeed, startSeason, waterPlot,
} from './world.js';

function plantRow(world, cropId, bed, cols) {
  world.selectedCrop = cropId;
  for (const col of cols) plantSeed(world, bed, col);
}

function waterAll(world) {
  for (const plot of world.plots) {
    if (plot.crop) waterPlot(world, plot.bed, plot.col);
  }
}

/** Advance one day through the real rules, then step back onto the play screen. */
function simulateDay(world) {
  endDay(world);
  if (world.screen === 'summary') nextDay(world);
}

/** Days 1-5: a busy garden with crops at several stages of growth. */
function growToDay6(world) {
  startSeason(world);
  // Staged demo stock: plenty of seeds and coins so the beds fill up.
  for (const c of CROPS) world.seeds[c.id] = 30;
  world.coins = 300;
  // Day 1: wortel (fast) + tomat in bed 1, stroberi in bed 2.
  plantRow(world, 'wortel', 0, [0, 1, 2]);
  plantRow(world, 'tomat', 0, [3, 4, 5]);
  plantRow(world, 'stroberi', 1, [0, 1]);
  plantRow(world, 'jagung', 1, [2, 3]);
  waterAll(world);
  simulateDay(world); // -> day 2
  // Day 2: labu (slow) + more tomat, so stages stay staggered.
  plantRow(world, 'labu', 2, [0, 1, 2]);
  plantRow(world, 'tomat', 2, [3, 4, 5]);
  plantRow(world, 'wortel', 3, [0, 1]);
  plantRow(world, 'stroberi', 3, [2, 3]);
  plantRow(world, 'jagung', 3, [4, 5]);
  waterAll(world);
  simulateDay(world); // -> day 3
  // Day 3: top up the empty beds.
  plantRow(world, 'tomat', 1, [4, 5]);
  waterAll(world);
  simulateDay(world); // -> day 4
  waterAll(world);
  simulateDay(world); // -> day 5
  waterAll(world);
  simulateDay(world); // -> day 6, crops at seedling / sprout / growing / mature
}

/** Set `world` to the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  if (name === 'title') {
    startSeason(world);
    for (const c of CROPS) world.seeds[c.id] = 30;
    plantRow(world, 'tomat', 0, [1, 2, 3]);
    plantRow(world, 'wortel', 1, [0, 1, 4, 5]);
    plantRow(world, 'stroberi', 2, [2, 3]);
    plantRow(world, 'labu', 3, [1, 2]);
    waterAll(world);
    simulateDay(world);
    // Back to a fresh-looking title: day 1, starter coins and seeds.
    world.day = 1;
    world.coins = 80;
    for (const c of CROPS) world.seeds[c.id] = c.startSeeds;
    world.message = 'Pilih benih, tanam di bedeng, siram setiap hari, lalu panen!';
    world.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'garden') {
    // Cover: day 6, beds full of crops at several stages, watering can in hand.
    growToDay6(world);
    world.tool = TOOL_WATER;
    world.cursor = { bed: 0, col: 3 };
    world.mouse = { x: 248 + 3 * 132 + 61, y: 116 + 48, plot: { bed: 0, col: 3 } };
    world.message = 'Hari 6 — wortel sudah matang! Siram tomat dan labu agar cepat besar.';
    return { screen: 'play', best: world.best };
  }
  if (name === 'harvest') {
    // Day 8: several crops mature, some already harvested into the inventory.
    growToDay6(world);
    waterAll(world);
    simulateDay(world); // -> day 7
    waterAll(world);
    simulateDay(world); // -> day 8
    harvestPlot(world, 0, 0);
    harvestPlot(world, 0, 1);
    harvestPlot(world, 0, 2);
    harvestPlot(world, 1, 0);
    world.tool = TOOL_HARVEST;
    world.cursor = { bed: 0, col: 3 };
    world.mouse = { x: 248 + 3 * 132 + 61, y: 116 + 48, plot: { bed: 0, col: 3 } };
    world.message = 'Panen! Wortel dan stroberi masuk keranjang — +koin terus mengalir.';
    return { screen: 'play', best: world.best };
  }
  // end: reach the target on the last day and show the win screen.
  growToDay6(world);
  world.coins = 486;
  // Harvest mature crops one by one, just past the target, then end the day.
  for (const plot of [...world.plots]) {
    if (world.coins >= 520) break;
    if (plot.crop && plot.growth >= 2) {
      // Ripen it by hand for the staged shot, then harvest for real.
      plot.growth = 99;
      harvestPlot(world, plot.bed, plot.col);
    }
  }
  endDay(world); // coins >= target -> win screen
  if (world.screen !== SCREEN_WIN) {
    world.coins = 520;
    endDay(world);
  }
  return { screen: SCREEN_WIN, best: world.coins };
}

export { newWorld };
export { CROPS };
