// Sunpetal Acres — mouse + keyboard input: hit-testing over plots, tools,
// seed pouches and buttons, all in logical 1280x800 coordinates.
import { FIELD, CROPS, TOOLS } from './config.js';
import { plotRect } from './state.js';
import { layout } from './render.js';

export const ACTION_END_DAY = 1;
export const ACTION_CLICK = 2;

/** Convert a mouse event to logical canvas coordinates. */
function toLogical(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = FIELD.width / rect.width;
  const scaleY = FIELD.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function inside(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

/** Which plot (0-23), if any, a logical point falls on. */
export function plotAt(p) {
  for (let i = 0; i < 24; i += 1) {
    if (inside(p, plotRect(i))) return i;
  }
  return -1;
}

/** Which UI region a logical point falls on: tool / seed / sell / endDay / mute / plot. */
export function regionAt(p) {
  const L = layout();
  for (let i = 0; i < L.tools.length; i += 1) {
    if (inside(p, L.tools[i])) return { region: 'tool', index: i };
  }
  for (let i = 0; i < L.seeds.length; i += 1) {
    if (inside(p, L.seeds[i])) return { region: 'seed', index: i };
  }
  if (inside(p, L.sell)) return { region: 'sell' };
  if (inside(p, L.endDay)) return { region: 'endDay' };
  if (inside(p, L.mute)) return { region: 'mute' };
  const plot = plotAt(p);
  if (plot >= 0) return { region: 'plot', index: plot };
  return { region: 'none' };
}

/**
 * Wire mouse + keyboard to a garden state. `hooks` receives the game actions:
 * useTool(plot), selectTool(i), selectSeed(i), buySeed(i), sell(), endDay(), toggleMute().
 * Returns { hover, takeActions } — hover is the current mouse position in logical
 * coordinates plus the plot/region under it, for the renderer.
 */
export function createInput(canvas, hooks) {
  const hover = { x: -100, y: -100, plot: -1, region: 'none' };
  let endDayQueued = false;

  function updateHover(event) {
    const p = toLogical(canvas, event);
    hover.x = p.x;
    hover.y = p.y;
    const hit = regionAt(p);
    hover.plot = hit.region === 'plot' ? hit.index : -1;
    hover.region = hit.region;
  }

  canvas.addEventListener('mousemove', updateHover);
  canvas.addEventListener('mouseleave', () => { hover.x = -100; hover.y = -100; hover.plot = -1; });

  canvas.addEventListener('mousedown', (event) => {
    updateHover(event);
    const hit = regionAt({ x: hover.x, y: hover.y });
    if (hit.region === 'plot') hooks.useTool(hit.index);
    else if (hit.region === 'tool') hooks.selectTool(hit.index);
    else if (hit.region === 'seed') hooks.selectSeed(hit.index);
    else if (hit.region === 'sell') hooks.sell();
    else if (hit.region === 'endDay') hooks.endDay();
    else if (hit.region === 'mute') hooks.toggleMute();
    else hooks.clickEmpty();
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    const toolIndex = TOOLS.findIndex((t) => t.key === key);
    if (toolIndex >= 0) { hooks.selectTool(toolIndex); return; }
    const cropIndex = CROPS.findIndex((c) => c.key.toLowerCase() === key);
    if (cropIndex >= 0) { hooks.selectSeed(cropIndex); return; }
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      endDayQueued = true;
    }
  });

  return {
    hover,
    takeActions() {
      const actions = endDayQueued ? ACTION_END_DAY : 0;
      endDayQueued = false;
      return actions;
    },
  };
}
