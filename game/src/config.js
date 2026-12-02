// Taman Panen — configuration: canvas, crops, seasons and tuning.
// One clear job: every number the game balances on lives here.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SEASON = {
  name: 'Musim Semi',
  days: 12,
  targetCoins: 500,
  startCoins: 80,
};

// Crops, cheapest and fastest first. Each pays off on its own schedule:
// wortel is quick cash, labu is slow but rich, the rest sit between.
export const CROPS = [
  { id: 'wortel',   name: 'Wortel Jingga',  key: '1', growDays: 2, seedPrice: 8,  sellPrice: 22, color: '#e8710a', leaf: '#3f9e4d', startSeeds: 2 },
  { id: 'tomat',    name: 'Tomat Ceria',    key: '2', growDays: 3, seedPrice: 10, sellPrice: 30, color: '#e23b3b', leaf: '#2f7d32', startSeeds: 3 },
  { id: 'stroberi', name: 'Stroberi Manis', key: '3', growDays: 4, seedPrice: 14, sellPrice: 45, color: '#ef2d6b', leaf: '#3f9e4d', startSeeds: 2 },
  { id: 'jagung',   name: 'Jagung Emas',    key: '4', growDays: 4, seedPrice: 12, sellPrice: 40, color: '#f2c200', leaf: '#4c8a2f', startSeeds: 2 },
  { id: 'labu',     name: 'Labu Raksasa',   key: '5', growDays: 5, seedPrice: 18, sellPrice: 60, color: '#f08c1a', leaf: '#2f7d32', startSeeds: 1 },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Garden geometry: 4 beds x 6 plots.
export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const GARDEN = { x: 248, y: 116, plotW: 122, plotH: 96, gapX: 10, gapY: 14 };

export const SEED_PANEL = { x: 8, y: 104, w: 232, h: 536 };
export const SIDE_PANEL = { x: 1044, y: 104, w: 228, h: 536 };
export const CALENDAR = { x: 8, y: 60, w: 1264, h: 38 };

export function plotRect(bed, col) {
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + bed * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

export function plotAt(px, py) {
  for (let bed = 0; bed < BEDS; bed += 1) {
    for (let col = 0; col < PLOTS_PER_BED; col += 1) {
      const r = plotRect(bed, col);
      if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return { bed, col };
    }
  }
  return null;
}
