// Taman Panen — every pixel: beds, crops at each growth stage, the
// watering can in hand, both inventories and the season calendar.
// One clear job: draw the world, nothing else.
import {
  BEDS, CALENDAR, CROPS, CROP_BY_ID, GARDEN, PLOTS_PER_BED,
  SEASON, SEED_PANEL, SIDE_PANEL, plotRect,
} from './config.js';
import {
  SCREEN_LOSE, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE, SCREEN_WIN,
  TOOL_HARVEST, TOOL_PLANT, TOOL_WATER,
  growthFraction, isMature, seasonTip,
} from './world.js';

export { SCREEN_LOSE, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE, SCREEN_WIN };

const SKY = '#bfe8ff';
const GRASS = '#7ec850';
const GRASS_DARK = '#67ad42';
const PANEL = '#fff8e7';
const PANEL_EDGE = '#d9c49a';
const INK = '#2b3a1e';
const SOIL_DRY = '#8a5a33';
const SOIL_WET = '#5d3a1e';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

/** A leaf: two arcs meeting at a tip. */
function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One crop at growth fraction f (0 seed .. 1 mature), centred at (cx, cy). */
export function drawCrop(ctx, crop, f, cx, cy) {
  const s = 46; // plant footprint
  if (f < 0.15) {
    // Seeds: three dots in the soil.
    ctx.fillStyle = '#f5e6c8';
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + 8, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const h = 10 + f * 34;
  // Stem.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 14);
  ctx.lineTo(cx, cy + 14 - h);
  ctx.stroke();
  if (f < 0.4) {
    leaf(ctx, cx, cy + 14 - h * 0.6, 20, -0.6, crop.leaf);
    leaf(ctx, cx, cy + 14 - h * 0.6, 20, Math.PI + 0.6, crop.leaf);
    return;
  }
  // Bush: leaves fanning out.
  for (const [a, l] of [[-0.9, 26], [-0.35, 30], [0.35, 30], [0.9, 26]]) {
    leaf(ctx, cx, cy + 14 - h * 0.55, l, a - Math.PI / 2, crop.leaf);
  }
  if (f < 0.75) return;
  // Fruit, crop by crop.
  const top = cy + 14 - h;
  ctx.fillStyle = crop.color;
  if (crop.id === 'tomat' || crop.id === 'stroberi') {
    for (const [dx, dy, r] of [[-12, 2, 8], [10, -2, 8], [0, 8, 9]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, top + dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + dx - 3, top + dy - 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.color;
    }
  } else if (crop.id === 'wortel') {
    for (const dx of [-10, 0, 10]) {
      ctx.fillStyle = '#e8710a';
      ctx.beginPath();
      ctx.moveTo(cx + dx - 6, top + 2);
      ctx.lineTo(cx + dx + 6, top + 2);
      ctx.lineTo(cx + dx, top + 22);
      ctx.closePath();
      ctx.fill();
    }
  } else if (crop.id === 'labu') {
    ctx.beginPath();
    ctx.ellipse(cx, top + 8, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c96a00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 7, top - 4);
    ctx.quadraticCurveTo(cx - 7, top + 20, cx - 7, top + 20);
    ctx.moveTo(cx + 7, top - 4);
    ctx.quadraticCurveTo(cx + 7, top + 20, cx + 7, top + 20);
    ctx.stroke();
  } else if (crop.id === 'jagung') {
    ctx.fillStyle = '#f2c200';
    roundRect(ctx, cx - 8, top - 6, 16, 30, 8);
    ctx.fill();
    ctx.strokeStyle = '#d9a400';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx - 8, top + 2 + i * 8);
      ctx.lineTo(cx + 8, top + 2 + i * 8);
      ctx.stroke();
    }
  }
}

/** The watering can, drawn at the mouse when the water tool is in hand. */
function drawWateringCan(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#3f8fd2';
  roundRect(ctx, -14, -10, 26, 22, 5);
  ctx.fill();
  ctx.strokeStyle = '#2f6ea6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(12, -4);
  ctx.quadraticCurveTo(28, -8, 30, 4);
  ctx.stroke();
  ctx.fillStyle = '#2f6ea6';
  ctx.beginPath();
  ctx.arc(31, 7, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7cc4ff';
  for (const [dx, dy] of [[34, 16], [28, 20], [38, 22]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Tiny weather icon: a sun for 'cerah', a cloud with a drop for 'hujan'. */
function drawWeatherIcon(ctx, weather, x, y) {
  if (weather === 'hujan') {
    ctx.fillStyle = '#5a7d9e';
    ctx.beginPath();
    ctx.arc(x, y - 2, 7, 0, Math.PI * 2);
    ctx.arc(x + 7, y - 1, 5, 0, Math.PI * 2);
    ctx.arc(x - 6, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f8fd2';
    ctx.beginPath();
    ctx.moveTo(x, y + 12);
    ctx.quadraticCurveTo(x - 3.5, y + 5, x, y + 5);
    ctx.quadraticCurveTo(x + 3.5, y + 5, x, y + 12);
    ctx.fill();
  } else {
    ctx.fillStyle = '#f2b705';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2b705';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8);
      ctx.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11);
      ctx.stroke();
    }
  }
}

function drawCalendar(ctx, world) {
  const { x, y, w, h } = CALENDAR;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, `${SEASON.name} — Kalender ${SEASON.days} Hari`, x + 14, y + h / 2, 15, INK);
  const cellW = 62;
  const startX = x + 250;  for (let d = 1; d <= SEASON.days; d += 1) {
    const cx = startX + (d - 1) * (cellW + 6);
    const done = d < world.day;
    const current = d === world.day && world.screen !== SCREEN_WIN && world.screen !== SCREEN_LOSE;
    ctx.fillStyle = current ? '#ffd94d' : done ? '#cfe8b8' : '#ffffff';
    roundRect(ctx, cx, y + 5, cellW, h - 10, 6);
    ctx.fill();
    ctx.strokeStyle = current ? '#b8860b' : PANEL_EDGE;
    ctx.lineWidth = current ? 2.5 : 1.5;
    ctx.stroke();
    const weather = world.weather[d - 1];
    text(ctx, `H${d}`, cx + 6, y + h / 2, 12, INK);
    drawWeatherIcon(ctx, weather, cx + 42, y + h / 2);
    if (done) {
      ctx.strokeStyle = '#5a7d3a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + 48, y + 10);
      ctx.lineTo(cx + 56, y + 18);
      ctx.lineTo(cx + 48, y + 26);
      ctx.stroke();
    }
  }
}

function drawSeedPanel(ctx, world) {
  const { x, y, w, h } = SEED_PANEL;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'BENIH — klik kartu beli', x + 12, y + 22, 14, INK);
  const cardH = 62;
  const top = y + 36;
  CROPS.forEach((crop, i) => {
    const cy = top + i * (cardH + 8);
    const selected = world.selectedCrop === crop.id && world.tool === TOOL_PLANT;
    ctx.fillStyle = selected ? '#ffe9a8' : '#ffffff';
    roundRect(ctx, x + 8, cy, w - 16, cardH, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e8a100' : PANEL_EDGE;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.stroke();
    // Swatch plant.
    ctx.fillStyle = '#8a5a33';
    roundRect(ctx, x + 16, cy + 34, 34, 18, 4);
    ctx.fill();
    drawCrop(ctx, crop, 1, x + 33, cy + 30);
    text(ctx, `${crop.key}. ${crop.name}`, x + 58, cy + 16, 13, INK);
    text(ctx, `${crop.growDays} hari • jual ${crop.sellPrice}`, x + 58, cy + 36, 12, '#5a6b4a', 'normal');
    text(ctx, `${crop.seedPrice} koin`, x + 58, cy + 52, 12, '#8a6d00');
    text(ctx, `x${world.seeds[crop.id]}`, x + w - 30, cy + 16, 16, INK, 'bold', 'right');
    text(ctx, 'dimiliki', x + w - 30, cy + 36, 11, '#5a6b4a', 'normal', 'right');
  });
  // Tool buttons.
  const tools = [
    { id: TOOL_PLANT, label: 'Tanam', x: x + 8, w: w - 16 },
    { id: TOOL_WATER, label: 'Siram (W)', x: x + 8, w: (w - 24) / 2 },
    { id: TOOL_HARVEST, label: 'Panen (H)', x: x + 16 + (w - 24) / 2, w: (w - 24) / 2 },
  ];
  text(ctx, 'ALAT — klik atau tekan tombol', x + 12, y + h - 84, 12, '#5a6b4a', 'normal');
  ctx.fillStyle = world.tool === TOOL_PLANT ? '#ffe9a8' : '#ffffff';
  roundRect(ctx, tools[0].x, y + h - 72, tools[0].w, 30, 7);
  ctx.fill();
  ctx.strokeStyle = world.tool === TOOL_PLANT ? '#e8a100' : PANEL_EDGE;
  ctx.stroke();
  text(ctx, tools[0].label, x + w / 2, y + h - 57, 13, INK, 'bold', 'center');
  for (const t of tools.slice(1)) {
    ctx.fillStyle = world.tool === t.id ? '#ffe9a8' : '#ffffff';
    roundRect(ctx, t.x, y + h - 36, t.w, 30, 7);
    ctx.fill();
    ctx.strokeStyle = world.tool === t.id ? '#e8a100' : PANEL_EDGE;
    ctx.stroke();
    text(ctx, t.label, t.x + t.w / 2, y + h - 21, 13, INK, 'bold', 'center');
  }
}

function drawSidePanel(ctx, world) {
  const { x, y, w, h } = SIDE_PANEL;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'PANEN — hasil kebunmu', x + 12, y + 22, 15, INK);
  let hy = y + 48;
  for (const crop of CROPS) {
    const n = world.harvest[crop.id];
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(x + 24, hy, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, x + 40, hy, 13, INK, 'normal');
    text(ctx, `x${n}`, x + w - 14, hy, 14, INK, 'bold', 'right');
    hy += 28;
  }
  ctx.strokeStyle = PANEL_EDGE;
  ctx.beginPath();
  ctx.moveTo(x + 12, hy + 6);
  ctx.lineTo(x + w - 12, hy + 6);
  ctx.stroke();
  text(ctx, `Total panen: ${world.totalHarvested} • Total jual: ${world.totalEarned} koin`, x + 12, hy + 26, 12, '#5a6b4a', 'normal');
  // Target bar.
  const ty = hy + 52;
  text(ctx, `TARGET: ${world.coins} / ${SEASON.targetCoins} koin`, x + 12, ty, 12.5, INK);
  const barW = w - 24;
  ctx.fillStyle = '#e8e0c8';
  roundRect(ctx, x + 12, ty + 12, barW, 16, 8);
  ctx.fill();
  const frac = Math.min(1, world.coins / SEASON.targetCoins);
  ctx.fillStyle = frac >= 1 ? '#3f9e4d' : '#e8a100';
  roundRect(ctx, x + 12, ty + 12, Math.max(16, barW * frac), 16, 8);
  ctx.fill();
  text(ctx, `${Math.round(frac * 100)}%`, x + 12 + barW / 2, ty + 20, 11, '#ffffff', 'bold', 'center');
  // End day button.
  const by = y + h - 76;
  ctx.fillStyle = '#3f9e4d';
  roundRect(ctx, x + 12, by, w - 24, 44, 9);
  ctx.fill();
  text(ctx, 'Akhiri Hari (Spasi)', x + w / 2, by + 22, 15, '#ffffff', 'bold', 'center');
  text(ctx, seasonTip(world), x + 12, by + 62, 11.5, '#5a6b4a', 'normal');
}

function drawGarden(ctx, world, time) {
  // Bed labels + plots.
  for (let bed = 0; bed < BEDS; bed += 1) {
    for (let col = 0; col < PLOTS_PER_BED; col += 1) {
      const plot = world.plots[bed * PLOTS_PER_BED + col];
      const r = plotRect(bed, col);
      // Soil.
      ctx.fillStyle = plot.water > 0.5 ? SOIL_WET : SOIL_DRY;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (const fy of [r.y + 26, r.y + 52, r.y + 78]) {
        ctx.beginPath();
        ctx.moveTo(r.x + 10, fy);
        ctx.lineTo(r.x + r.w - 10, fy);
        ctx.stroke();
      }
      // Dry cracks.
      if (plot.crop && plot.water <= 0) {
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.moveTo(r.x + 20, r.y + 14);
        ctx.lineTo(r.x + 34, r.y + 30);
        ctx.lineTo(r.x + 26, r.y + 44);
        ctx.moveTo(r.x + r.w - 24, r.y + 60);
        ctx.lineTo(r.x + r.w - 40, r.y + 76);
        ctx.stroke();
      }
      // Water drops on wet soil.
      if (plot.water > 0.5) {
        ctx.fillStyle = '#7cc4ff';
        for (const [dx, dy] of [[18, 16], [r.w - 20, 20], [r.w - 34, r.h - 16]]) {
          ctx.beginPath();
          ctx.arc(r.x + dx, r.y + dy, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (plot.crop) {
        const crop = CROP_BY_ID[plot.crop];
        const f = growthFraction(plot);
        drawCrop(ctx, crop, f, r.x + r.w / 2, r.y + r.h / 2 - 4);
        if (isMature(plot)) {
          // Mature glow + bobbing "!" — ready to harvest.
          const pulse = 0.6 + 0.4 * Math.sin(time / 280);
          ctx.fillStyle = `rgba(255, 217, 77, ${0.25 + 0.35 * pulse})`;
          roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
          ctx.fill();
          const bob = Math.sin(time / 300) * 3;
          ctx.fillStyle = '#ffd94d';
          ctx.beginPath();
          ctx.arc(r.x + r.w - 18, r.y + 18 + bob, 11, 0, Math.PI * 2);
          ctx.fill();
          text(ctx, '!', r.x + r.w - 18, r.y + 19 + bob, 15, '#7a5200', 'bold', 'center');
        } else {
          // Growth progress dots.
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          const dots = Math.max(1, Math.round(f * 4));
          for (let i = 0; i < 4; i += 1) {
            ctx.beginPath();
            ctx.arc(r.x + r.w / 2 - 15 + i * 10, r.y + r.h - 10, 3, 0, Math.PI * 2);
            ctx.fillStyle = i < dots ? '#ffe9a8' : 'rgba(255,255,255,0.35)';
            ctx.fill();
          }
        }
      }
      // Keyboard cursor + mouse hover.
      const isCursor = world.cursor.bed === bed && world.cursor.col === col;
      const isHover = world.mouse.plot && world.mouse.plot.bed === bed && world.mouse.plot.col === col;
      if (isCursor) {
        ctx.strokeStyle = '#ffd94d';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 11);
        ctx.stroke();
      } else if (isHover) {
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 2;
        roundRect(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 10);
        ctx.stroke();
      }
    }
  }
}

function drawHeader(ctx, world) {
  ctx.fillStyle = '#2f5d23';
  ctx.fillRect(0, 0, 1280, 52);
  text(ctx, 'TAMAN PANEN', 16, 27, 24, '#ffe9a8');
  text(ctx, 'Kebun Musim Semi — tanam, siram, panen!', 250, 28, 14, '#cfe8b8', 'normal');
  text(ctx, `${world.coins} koin`, 880, 27, 20, '#ffd94d');
  text(ctx, `Hari ${Math.min(world.day, SEASON.days)} / ${SEASON.days}`, 1040, 27, 18, '#ffffff');
  text(ctx, `Skor ${world.coins + world.totalHarvested * 5}`, 1264, 27, 16, '#cfe8b8', 'bold', 'right');
}

function overlay(ctx, title, lines, hint) {
  ctx.fillStyle = 'rgba(20, 40, 15, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = PANEL;
  roundRect(ctx, 340, 180, 600, 330, 16);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, title, 640, 230, 34, INK, 'bold', 'center');
  let y = 285;
  for (const line of lines) {
    text(ctx, line, 640, y, 16, '#3d4a2f', 'normal', 'center');
    y += 30;
  }
  text(ctx, hint, 640, 470, 15, '#8a6d00', 'bold', 'center');
}

export function drawWorld(ctx, world, time) {
  // Sky + grass.
  ctx.fillStyle = SKY;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = GRASS;
  ctx.fillRect(0, 104, 1280, 616);
  ctx.fillStyle = GRASS_DARK;
  for (let i = 0; i < 24; i += 1) {
    const x = (i * 53) % 1280;
    const y = 108 + ((i * 37) % 600);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 5, y - 8);
    ctx.lineTo(x + 10, y);
    ctx.closePath();
    ctx.fill();
  }
  drawHeader(ctx, world);
  drawCalendar(ctx, world);
  drawSeedPanel(ctx, world);
  drawGarden(ctx, world, time);
  drawSidePanel(ctx, world);
  // Message + controls bar.
  ctx.fillStyle = 'rgba(20, 40, 15, 0.85)';
  ctx.fillRect(0, 648, 1280, 72);
  text(ctx, world.message, 16, 672, 15, '#ffffff', 'normal');
  text(ctx, '1–5 pilih benih • W siram • H panen • ←→↑↓ pindah bedeng • Enter pakai alat • Spasi akhiri hari • R mulai lagi', 16, 700, 13, '#cfe8b8', 'normal');
  // Watering can follows the mouse while the water tool is in hand.
  if (world.screen === SCREEN_PLAY && world.tool === TOOL_WATER && world.mouse.x >= 0) {
    drawWateringCan(ctx, world.mouse.x, world.mouse.y - 6);
  }
  if (world.screen === SCREEN_TITLE) {
    overlay(ctx, 'TAMAN PANEN', [
      'Kebun musim semi milikmu sendiri.',
      'Tanam benih, siram setiap hari, panen saat matang.',
      `Kumpulkan ${SEASON.targetCoins} koin sebelum Hari ${SEASON.days} berakhir`,
      'untuk merayakan PANEN RAYA!',
      'Wortel cepat, labu lambat tapi mahal — pilih dengan bijak.',
    ], 'Tekan Enter atau klik untuk mulai menanam');
  } else if (world.screen === SCREEN_SUMMARY && world.summary) {
    const s = world.summary;
    overlay(ctx, `Hari ${s.dayDone} Selesai`, [
      s.rain ? 'Hujan turun — semua bedeng basah kuyup.' : 'Hari cerah — tanaman yang disiram tumbuh penuh.',
      `${s.grew} tanaman tumbuh, ${s.matured} tanaman matang dan siap panen.`,
      `Besok Hari ${s.dayDone + 1}: ${s.weatherNext === 'hujan' ? 'hujan (gratis siram!)' : 'cerah — jangan lupa menyiram.'}`,
      `Koinmu ${world.coins} — target ${SEASON.targetCoins}.`,
    ], 'Tekan Spasi atau klik untuk lanjut ke hari berikutnya');
  } else if (world.screen === SCREEN_WIN) {
    overlay(ctx, 'PANEN RAYA!', [
      `Kamu mengumpulkan ${world.coins} koin — target ${SEASON.targetCoins} tercapai!`,
      `${world.totalHarvested} tanaman dipanen sepanjang musim.`,
      'Kebunmu subur, tanganmu hijau. Selamat, pekebun hebat!',
    ], 'Tekan Enter atau R untuk musim baru');
  } else if (world.screen === SCREEN_LOSE) {
    overlay(ctx, 'Musim Berakhir', [
      `Kamu mengumpulkan ${world.coins} koin — target ${SEASON.targetCoins} belum tercapai.`,
      `${world.totalHarvested} tanaman dipanen. Musim depan pasti lebih subur!`,
      'Tips: siram setiap hari — tanaman kering hanya tumbuh seperempat hari.',
    ], 'Tekan Enter atau R untuk mencoba musim baru');
  }
}
