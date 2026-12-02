// Taman Panen — the garden rules: planting, watering, growth, harvest,
// days, seasons, weather and the win/lose line. No drawing here.
import { BEDS, CROPS, CROP_BY_ID, PLOTS_PER_BED, SEASON } from './config.js';
import { rollWeather } from './random.js';
import {
  playCoinSound, playDaySound, playErrorSound,
  playHarvestSound, playPlantSound, playWaterSound,
} from './audio.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

export const TOOL_PLANT = 'plant';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';

/** A fresh garden: empty beds, starter coins and a few seeds of each crop. */
export function newWorld(seed) {
  const plots = [];
  for (let bed = 0; bed < BEDS; bed += 1) {
    for (let col = 0; col < PLOTS_PER_BED; col += 1) {
      plots.push({ bed, col, crop: null, growth: 0, water: 0 });
    }
  }
  const seeds = {};
  const harvest = {};
  for (const c of CROPS) {
    seeds[c.id] = c.startSeeds;
    harvest[c.id] = 0;
  }
  return {
    seed,
    screen: SCREEN_TITLE,
    day: 1,
    coins: SEASON.startCoins,
    seeds,
    harvest,
    totalHarvested: 0,
    totalEarned: 0,
    plots,
    weather: rollWeather(seed, SEASON.days),
    tool: TOOL_PLANT,
    selectedCrop: 'tomat',
    cursor: { bed: 0, col: 0 },
    mouse: { x: -1, y: -1, plot: null },
    message: 'Pilih benih, tanam di bedeng, siram setiap hari, lalu panen!',
    summary: null,
    best: 0,
  };
}

export function plotAt(world, bed, col) {
  return world.plots[bed * PLOTS_PER_BED + col];
}

/** Growth fraction 0..1 (1 = ready to harvest). */
export function growthFraction(plot) {
  if (!plot.crop) return 0;
  return Math.min(1, plot.growth / CROP_BY_ID[plot.crop].growDays);
}

export function isMature(plot) {
  return !!plot.crop && plot.growth >= CROP_BY_ID[plot.crop].growDays;
}

/** Buy one seed of a crop (coins must cover it). Returns true on success. */
export function buySeed(world, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return false;
  if (world.coins < crop.seedPrice) {
    world.message = `Koin kurang untuk benih ${crop.name} (${crop.seedPrice} koin).`;
    playErrorSound();
    return false;
  }
  world.coins -= crop.seedPrice;
  world.seeds[cropId] += 1;
  world.selectedCrop = cropId;
  world.tool = TOOL_PLANT;
  world.message = `Beli 1 benih ${crop.name}. Klik bedeng kosong untuk menanam.`;
  playCoinSound();
  return true;
}

/** Plant the selected crop on an empty plot. */
export function plantSeed(world, bed, col) {
  const plot = plotAt(world, bed, col);
  const crop = CROP_BY_ID[world.selectedCrop];
  if (plot.crop) {
    world.message = 'Bedeng ini sudah ditanami.';
    playErrorSound();
    return false;
  }
  if (world.seeds[crop.id] <= 0) {
    world.message = `Benih ${crop.name} habis — beli dulu di panel Benih (klik kartunya).`;
    playErrorSound();
    return false;
  }
  world.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.water = 0.4;
  world.message = `${crop.name} ditanam. Siram agar tumbuh cepat!`;
  playPlantSound();
  return true;
}

/** Water a plot: wet soil grows the crop a full day, dry soil barely grows. */
export function waterPlot(world, bed, col) {
  const plot = plotAt(world, bed, col);
  if (!plot.crop) {
    world.message = 'Tidak ada tanaman untuk disiram di sini.';
    playErrorSound();
    return false;
  }
  plot.water = 1;
  world.message = `${CROP_BY_ID[plot.crop].name} disiram — tanah basah, siap tumbuh.`;
  playWaterSound();
  return true;
}

/** Harvest a mature crop into the harvest inventory and pay its sell price. */
export function harvestPlot(world, bed, col) {
  const plot = plotAt(world, bed, col);
  if (!plot.crop) {
    world.message = 'Tidak ada tanaman untuk dipanen di sini.';
    playErrorSound();
    return false;
  }
  if (!isMature(plot)) {
    const left = CROP_BY_ID[plot.crop].growDays - plot.growth;
    world.message = `${CROP_BY_ID[plot.crop].name} belum matang — ${left.toFixed(1)} hari lagi.`;
    playErrorSound();
    return false;
  }
  const crop = CROP_BY_ID[plot.crop];
  world.harvest[crop.id] += 1;
  world.totalHarvested += 1;
  world.coins += crop.sellPrice;
  world.totalEarned += crop.sellPrice;
  plot.crop = null;
  plot.growth = 0;
  plot.water = 0;
  world.message = `Panen ${crop.name}! +${crop.sellPrice} koin.`;
  playHarvestSound();
  return true;
}

/** Apply the current tool to a plot (mouse click or keyboard Enter). */
export function applyTool(world, bed, col) {
  if (world.screen !== SCREEN_PLAY) return false;
  if (world.tool === TOOL_PLANT) return plantSeed(world, bed, col);
  if (world.tool === TOOL_WATER) return waterPlot(world, bed, col);
  return harvestPlot(world, bed, col);
}

/**
 * End the day: rain waters every bed; a watered crop grows one full day,
 * a dry one only a quarter day; wet soil dries out. Then the season either
 * continues with a clean day summary, or ends in a win or a loss.
 */
export function endDay(world) {
  if (world.screen !== SCREEN_PLAY) return;
  const rain = world.weather[world.day - 1] === 'hujan';
  let matured = 0;
  let grew = 0;
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    const before = plot.growth;
    if (rain) {
      plot.water = 1;
      plot.growth += 1;
    } else if (plot.water > 0) {
      plot.growth += 1;
    } else {
      plot.growth += 0.25;
    }
    plot.water = Math.max(0, plot.water - 0.5);
    if (plot.growth > before) grew += 1;
    const crop = CROP_BY_ID[plot.crop];
    if (before < crop.growDays && plot.growth >= crop.growDays) matured += 1;
  }
  const dayDone = world.day;
  world.day += 1;
  playDaySound();
  if (world.coins >= SEASON.targetCoins) {
    world.screen = SCREEN_WIN;
    world.best = Math.max(world.best, world.coins);
    world.message = `PANEN RAYA! ${world.coins} koin di hari ke-${dayDone}.`;
    return;
  }
  if (world.day > SEASON.days) {
    world.screen = SCREEN_LOSE;
    world.best = Math.max(world.best, world.coins);
    world.message = `Musim berakhir dengan ${world.coins} koin — target ${SEASON.targetCoins} belum tercapai.`;
    return;
  }
  world.summary = {
    dayDone,
    rain,
    grew,
    matured,
    weatherNext: world.weather[world.day - 1],
  };
  world.screen = SCREEN_SUMMARY;
  world.message = rain
    ? `Hari ${dayDone} hujan — semua bedeng basah. ${matured} tanaman matang!`
    : `Hari ${dayDone} selesai — ${grew} tanaman tumbuh, ${matured} matang.`;
}

/** Close the day summary and start the next day. */
export function nextDay(world) {
  if (world.screen !== SCREEN_SUMMARY) return;
  world.summary = null;
  world.screen = SCREEN_PLAY;
}

/** Start a fresh season from the title screen (or restart after win/lose). */
export function startSeason(world) {
  const fresh = newWorld(world.seed);
  fresh.best = world.best;
  Object.assign(world, fresh);
  world.screen = SCREEN_PLAY;
  world.message = 'Musim Semi, Hari 1 — tanam benih pertamamu!';
}

/** The real choice of the game: what to plant now vs what the season rewards. */
export function seasonTip(world) {
  const daysLeft = SEASON.days - world.day + 1;
  const affordable = CROPS.filter((c) => world.seeds[c.id] > 0 || world.coins >= c.seedPrice)
    .filter((c) => c.growDays <= daysLeft);
  if (affordable.length === 0) return 'Sisa hari tak cukup untuk menanam — panen yang sudah matang!';
  const best = [...affordable].sort((a, b) => (b.sellPrice - b.seedPrice) / b.growDays - (a.sellPrice - a.seedPrice) / a.growDays)[0];
  return `Sisa ${daysLeft} hari: ${best.name} paling cuan.`;
}
