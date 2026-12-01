// Sunpetal Acres — boot and the one loop: input every frame, effects tick,
// renderer paints what is there. Title screen first; click to start playing.
//
// ?seed=N fixes the weather rolls. ?shot=start|play|harvest (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createGarden, plantSeed, waterPlot, harvestPlot, clearPlot, buySeed, sellHarvest, endDay, tickEffects } from './state.js';
import { createInput, ACTION_END_DAY } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY } from './render.js';
import { stageShot } from './shots.js';
import { soundPlant, soundWater, soundHarvest, soundSell, soundError, soundDay, soundClick, setMuted } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; }
  catch { return 0; }
}

function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); }
  catch { /* Storage can be off: the best then lasts this visit only. */ }
}

function runShot(name) {
  const state = stageShot(name, seed);
  let painted = 0;
  function paint() {
    renderer.draw(state, SCREEN_PLAY, { x: 700, y: 300, plot: -1, region: 'none' });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const state = createGarden(seed);
  let best = readBest();
  let screen = SCREEN_TITLE;
  let last = performance.now();

  function announce(message) { status.textContent = message; }

  function startGame() {
    screen = SCREEN_PLAY;
    soundClick();
    announce('Playing Sunpetal Acres. Plant seeds with the trowel, water them, harvest when ready.');
  }

  const input = createInput(canvas, {
    useTool(index) {
      if (screen !== SCREEN_PLAY) { startGame(); return; }
      let ok = false;
      if (state.tool === 'trowel') { ok = plantSeed(state, index); if (ok) soundPlant(); }
      else if (state.tool === 'water') { ok = waterPlot(state, index); if (ok) soundWater(); }
      else if (state.tool === 'basket') { ok = harvestPlot(state, index); if (ok) soundHarvest(); }
      else if (state.tool === 'shovel') { ok = clearPlot(state, index); if (ok) soundClick(); }
      if (!ok) soundError();
      announce(state.message);
    },
    selectTool(i) {
      state.tool = ['trowel', 'water', 'basket', 'shovel'][i];
      soundClick();
      announce(`Tool: ${state.tool}.`);
    },
    selectSeed(i) {
      if (state.selectedCrop === i) {
        // Clicking the selected pouch again buys one more seed of it.
        if (buySeed(state, i)) soundSell(); else soundError();
      } else {
        state.selectedCrop = i;
        state.tool = 'trowel';
        soundClick();
      }
      announce(state.message);
    },
    buySeed(i) { buySeed(state, i); },
    sell() {
      if (screen !== SCREEN_PLAY) return;
      const earned = sellHarvest(state);
      if (earned > 0) soundSell(); else soundError();
      announce(state.message);
    },
    endDay() {
      if (screen !== SCREEN_PLAY) return;
      endDay(state);
      soundDay();
      if (state.totalHarvests > best) { best = state.totalHarvests; saveBest(best); }
      announce(state.message);
    },
    toggleMute() {
      state.muted = !state.muted;
      setMuted(state.muted);
      announce(state.muted ? 'Sound off.' : 'Sound on.');
    },
    clickEmpty() {
      if (screen === SCREEN_TITLE) startGame();
    },
  });

  // Buying a seed: press B for one more of the selected crop.
  window.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'b' && screen === SCREEN_PLAY) {
      if (buySeed(state, state.selectedCrop)) soundSell(); else soundError();
      announce(state.message);
    }
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (input.takeActions() & ACTION_END_DAY) {
      if (screen === SCREEN_TITLE) startGame();
      else { endDay(state); soundDay(); announce(state.message); }
    }
    if (screen === SCREEN_PLAY) tickEffects(state, dt);
    renderer.draw(state, screen, input.hover);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) announce('Sunpetal Acres — take your time, the garden waits.');
  });

  announce('Sunpetal Acres. Click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
