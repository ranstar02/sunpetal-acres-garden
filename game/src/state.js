// Sunpetal Acres — garden state: plots, seeds, harvest, coins, days, weather.
// Pure logic, no drawing and no DOM here, so the shot scenes can drive it directly.
import { CROPS, PLOT_COUNT, SEASONS, SEASON_DAYS, START_COINS, START_SEEDS, WEATHERS, GOAL_HARVESTS, GARDEN, COLS } from './config.js';

/** Tiny deterministic RNG (mulberry32) so a seed always replays the same weather. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

export function seasonForDay(day) {
  return SEASONS[Math.floor((day - 1) / SEASON_DAYS) % SEASONS.length];
}

export function seasonDayIndex(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}

/** Weather for a day, rolled from the run seed so it is stable across frames. */
export function weatherForDay(day, seed) {
  const roll = createRandom(seed * 7919 + day * 131)();
  if (roll < 0.22) return 'Rain';
  if (roll < 0.5) return 'Cloudy';
  return 'Sunny';
}

export function emptyPlot() {
  return { crop: null, progress: 0, moisture: 0, tilled: false };
}

export function createGarden(seed) {
  const state = {
    seed,
    day: 1,
    coins: START_COINS,
    tool: 'water',
    selectedCrop: 0,
    seeds: {},
    harvest: {},
    totalHarvests: 0,
    weather: weatherForDay(1, seed),
    plots: [],
    popups: [],
    particles: [],
    message: 'Welcome to Sunpetal Acres! Pick a seed, plant it, water it.',
    muted: false,
    master: false,
  };
  for (const c of CROPS) {
    state.seeds[c.id] = START_SEEDS;
    state.harvest[c.id] = 0;
  }
  for (let i = 0; i < PLOT_COUNT; i += 1) state.plots.push(emptyPlot());
  return state;
}

/** Growth stage name for a plot: seed, sprout, growing, mature, overripe. */
export function plotStage(plot) {
  if (!plot.crop) return 'empty';
  const crop = cropById(plot.crop);
  if (plot.progress >= crop.growDays + 2) return 'overripe';
  if (plot.progress >= crop.growDays) return 'mature';
  if (plot.progress >= Math.ceil(crop.growDays * 0.66)) return 'growing';
  if (plot.progress >= 1) return 'sprout';
  return 'seed';
}

export function isMature(plot) {
  const s = plotStage(plot);
  return s === 'mature' || s === 'overripe';
}

/** Sell price of one crop, with the +50% bonus in its favourite season. */
export function sellPrice(crop, day) {
  const bonus = seasonForDay(day) === crop.season;
  return { price: bonus ? Math.round(crop.sell * 1.5) : crop.sell, bonus };
}

function addPopup(state, x, y, text, colour) {
  state.popups.push({ x, y, text, colour: colour || '#ffb300', life: 1 });
  if (state.popups.length > 24) state.popups.shift();
}

export function plotRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

/** Plant the selected seed on a plot. Returns true when something changed. */
export function plantSeed(state, index) {
  const plot = state.plots[index];
  if (!plot || plot.crop) return false;
  const crop = CROPS[state.selectedCrop];
  if (state.seeds[crop.id] <= 0) {
    state.message = `Out of ${crop.name} seeds — buy more with the + button!`;
    return false;
  }
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.progress = 0;
  plot.tilled = true;
  const r = plotRect(index);
  addPopup(state, r.x + r.w / 2, r.y + 10, crop.name + ' planted', '#66bb6a');
  state.message = `${crop.name} planted. Water it so it grows!`;
  return true;
}

/** Water a plot: moisture 0-2. Returns true when something changed. */
export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return false;
  if (plot.moisture >= 2) {
    state.message = 'That soil is already soaked.';
    return false;
  }
  plot.moisture = 2;
  plot.tilled = true;
  const r = plotRect(index);
  for (let i = 0; i < 10; i += 1) {
    state.particles.push({
      x: r.x + 20 + Math.random() * (r.w - 40),
      y: r.y + 8 + Math.random() * 20,
      vy: 90 + Math.random() * 60, vx: (Math.random() - 0.5) * 30,
      life: 0.6, colour: '#4fc3f7',
    });
  }
  state.message = 'Splish! Soil watered — crops grow on watered soil.';
  return true;
}

/** Harvest a mature crop into the harvest basket. */
export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.crop || !isMature(plot)) return false;
  const crop = cropById(plot.crop);
  state.harvest[crop.id] += 1;
  state.totalHarvests += 1;
  const { price, bonus } = sellPrice(crop, state.day);
  const r = plotRect(index);
  addPopup(state, r.x + r.w / 2, r.y + 10, `+1 ${crop.name}${bonus ? ' ★' : ''}`, '#ffb300');
  state.plots[index] = { crop: null, progress: 0, moisture: plot.moisture, tilled: true };
  if (state.totalHarvests >= GOAL_HARVESTS && !state.master) {
    state.master = true;
    state.message = '🏆 MASTER GARDENER! You harvested 40 crops!';
  } else {
    state.message = `${crop.name} harvested! Sell it for ${price} coins${bonus ? ' (season bonus!)' : ''}.`;
  }
  return true;
}

/** Clear a plot back to bare earth. */
export function clearPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || (!plot.crop && !plot.tilled)) return false;
  state.plots[index] = emptyPlot();
  state.message = 'Plot cleared.';
  return true;
}

/** Buy one seed of the selected crop. */
export function buySeed(state, cropIndex) {
  const crop = CROPS[cropIndex];
  if (state.coins < crop.seedCost) {
    state.message = `Not enough coins for ${crop.name} seeds (${crop.seedCost}c).`;
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[crop.id] += 1;
  state.message = `Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`;
  return true;
}

/** Sell the whole harvest basket. Returns coins earned. */
export function sellHarvest(state) {
  let earned = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id];
    if (n <= 0) continue;
    const { price } = sellPrice(crop, state.day);
    earned += n * price;
    count += n;
    state.harvest[crop.id] = 0;
  }
  if (count === 0) {
    state.message = 'Harvest basket is empty — nothing to sell yet.';
    return 0;
  }
  state.coins += earned;
  addPopup(state, 640, 300, `+${earned} coins!`, '#ffb300');
  state.message = `Sold ${count} crops for ${earned} coins!`;
  return earned;
}

/**
 * End the day: watered crops grow one step, dry soil stalls, moisture dries
 * by one, rain waters everything, then the calendar rolls on.
 */
export function endDay(state) {
  const nextDay = state.day + 1;
  const weather = weatherForDay(nextDay, state.seed);
  const rained = weather === 'Rain';
  let grew = 0;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    if (rained) plot.moisture = 2;
    if (plot.moisture > 0) {
      plot.progress += 1;
      plot.moisture -= 1;
      grew += 1;
    }
  }
  state.day = nextDay;
  state.weather = weather;
  const season = seasonForDay(nextDay);
  state.message = rained
    ? `Day ${nextDay} — ${season}, rain watered every plot! ${grew} crops grew.`
    : `Day ${nextDay} — ${season}, ${weather}. ${grew} crops grew.`;
  return { grew, rained };
}

/** Advance floating popups and water particles (called every frame). */
export function tickEffects(state, dt) {
  for (const p of state.popups) { p.y -= 28 * dt; p.life -= dt * 0.8; }
  state.popups = state.popups.filter((p) => p.life > 0);
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  state.particles = state.particles.filter((p) => p.life > 0);
}
