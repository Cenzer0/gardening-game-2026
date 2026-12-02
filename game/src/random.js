// Taman Panen — deterministic random numbers (mulberry32).
// One clear job: the seeded stream behind weather and the staged shots.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Roll one weather value per season day: 'hujan' (rain) about 1 day in 4. */
export function rollWeather(seed, days) {
  const rnd = mulberry32(seed);
  const out = [];
  for (let i = 0; i < days; i += 1) out.push(rnd() < 0.25 ? 'hujan' : 'cerah');
  return out;
}
