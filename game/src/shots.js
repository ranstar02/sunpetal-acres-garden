// Sunpetal Acres — deterministic screenshot scenes for ?shot=start|play|harvest.
// Each scene sets the garden state directly (day, coins, plots, inventories),
// so the same ?shot=&seed= always renders the same frame. No autopilot needed:
// the scenes are hand-staged snapshots of a real playthrough.
import { CROPS } from './config.js';
import { createGarden, weatherForDay } from './state.js';

function setPlot(state, index, cropId, progress, moisture) {
  state.plots[index] = { crop: cropId, progress, moisture, tilled: true };
}

function setEmpty(state, index, tilled) {
  state.plots[index] = { crop: null, progress: 0, moisture: tilled ? 1 : 0, tilled };
}

/** Day 1, Spring: mostly empty tilled beds, a few seeds just planted. */
function stageStart(state) {
  state.day = 1;
  state.coins = 60;
  state.tool = 'water';
  state.selectedCrop = 0;
  for (const c of CROPS) { state.seeds[c.id] = 5; state.harvest[c.id] = 0; }
  state.totalHarvests = 0;
  state.master = false;
  state.weather = 'Sunny';
  state.message = 'Day 1 — Spring sunshine! Plant your first seeds, then water them.';
  // Row 1: two fresh seeds, rest tilled and waiting.
  setPlot(state, 0, 'sunpetal', 0, 1);
  setPlot(state, 1, 'sunpetal', 0, 1);
  setPlot(state, 2, 'frostpea', 1, 2);
  setPlot(state, 3, 'moonberry', 0, 0);
  setEmpty(state, 4, true);
  setEmpty(state, 5, true);
  for (let i = 6; i < 24; i += 1) setEmpty(state, i, i % 3 === 0);
}

/** Day 12, Summer: beds full of crops at mixed stages, wet soil, basket partly full. */
function stagePlay(state) {
  state.day = 12;
  state.coins = 184;
  state.tool = 'water';
  state.selectedCrop = 4; // Cloud Melon selected
  state.seeds = { sunpetal: 3, moonberry: 2, embercarrot: 4, starturnip: 1, cloudmelon: 2, frostpea: 3 };
  state.harvest = { sunpetal: 4, moonberry: 2, embercarrot: 3, starturnip: 1, cloudmelon: 0, frostpea: 2 };
  state.totalHarvests = 24;
  state.master = false;
  state.weather = 'Sunny';
  state.message = 'Day 12 — Summer! Cloud Melon pays +50% this season. Keep watering!';
  const plan = [
    ['sunpetal', 2, 2], ['sunpetal', 1, 1], ['moonberry', 2, 2], ['moonberry', 3, 1],
    ['embercarrot', 2, 2], ['embercarrot', 3, 2],
    ['starturnip', 3, 1], ['starturnip', 2, 2], ['cloudmelon', 3, 2], ['cloudmelon', 2, 1],
    ['frostpea', 2, 2], ['frostpea', 1, 0],
    ['sunpetal', 2, 1], ['moonberry', 1, 2], ['embercarrot', 1, 1], ['starturnip', 4, 2],
    ['cloudmelon', 4, 2], ['cloudmelon', 1, 2], ['frostpea', 0, 1], ['sunpetal', 0, 2],
    ['moonberry', 3, 2], ['embercarrot', 2, 0], ['starturnip', 1, 1], ['cloudmelon', 2, 2],
  ];
  plan.forEach(([crop, progress, moisture], i) => setPlot(state, i, crop, progress, moisture));
}

/** Day 20, Autumn: many mature golden crops ready, harvest basket full, coins high. */
function stageHarvest(state) {
  state.day = 20;
  state.coins = 542;
  state.tool = 'water'; // watering can in hand in every screenshot
  state.selectedCrop = 1; // Moonberry selected (Autumn bonus)
  state.seeds = { sunpetal: 6, moonberry: 4, embercarrot: 5, starturnip: 3, cloudmelon: 2, frostpea: 4 };
  state.harvest = { sunpetal: 8, moonberry: 6, embercarrot: 5, starturnip: 4, cloudmelon: 3, frostpea: 5 };
  state.totalHarvests = 38;
  state.master = false;
  state.weather = 'Cloudy';
  state.message = 'Day 20 — Autumn! Moonberry pays +50% now. Harvest the golden crops!';
  const plan = [
    ['moonberry', 3, 1], ['moonberry', 3, 2], ['sunpetal', 2, 1], ['sunpetal', 2, 0],
    ['embercarrot', 3, 1], ['embercarrot', 3, 2],
    ['starturnip', 4, 1], ['starturnip', 4, 2], ['cloudmelon', 5, 1], ['cloudmelon', 5, 2],
    ['frostpea', 2, 0], ['frostpea', 2, 1],
    ['moonberry', 3, 2], ['sunpetal', 2, 2], ['embercarrot', 3, 0], ['starturnip', 4, 1],
    ['cloudmelon', 5, 2], ['moonberry', 3, 1], ['frostpea', 2, 2], ['sunpetal', 2, 1],
    ['embercarrot', 3, 2], ['starturnip', 4, 0], ['cloudmelon', 4, 2], ['moonberry', 2, 1],
  ];
  plan.forEach(([crop, progress, moisture], i) => setPlot(state, i, crop, progress, moisture));
}

/**
 * Stage `name` (start | play | harvest; anything else is start) on a fresh
 * garden and return the screen to draw. Shot scenes skip the title overlay.
 */
export function stageShot(name, seed) {
  const state = createGarden(seed);
  if (name === 'play') stagePlay(state);
  else if (name === 'harvest') stageHarvest(state);
  else stageStart(state);
  // Keep the calendar/weather consistent with the staged day.
  state.weather = name === 'start' ? 'Sunny' : weatherForDay(state.day, seed);
  if (name === 'harvest') state.weather = 'Cloudy';
  return state;
}
