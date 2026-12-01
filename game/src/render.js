// Sunpetal Acres — all canvas drawing: sky, beds, crops at every stage,
// HUD, season calendar, tool bar, seed pouches, harvest basket, popups.
import { CROPS, FIELD, GARDEN, PALETTE, FONT, ROWS, COLS, SEASONS, SEASON_DAYS, TOOLS, GOAL_HARVESTS } from './config.js';
import { cropById, plotStage, seasonForDay, seasonDayIndex, sellPrice, plotRect } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';

/** Layout of the bottom panel, shared with input.js hit-testing. */
export function layout() {
  const toolW = 185;
  const toolH = 40;
  const tools = TOOLS.map((t, i) => ({ id: t.id, x: 40 + i * (toolW + 8), y: 648, w: toolW, h: toolH }));
  const seedW = 128;
  const seeds = CROPS.map((c, i) => ({ id: c.id, x: 40 + i * (seedW + 6), y: 712, w: seedW, h: 52 }));
  const harvestX = 40 + CROPS.length * (seedW + 6) + 16;
  return {
    tools,
    seeds,
    sell: { x: 40, y: 584, w: 190, h: 44 },
    endDay: { x: 240, y: 584, w: 190, h: 44 },
    mute: { x: 1180, y: 584, w: 60, h: 44 },
    harvest: { x: harvestX, y: 700, w: 1280 - harvestX - 40, h: 52 },
    goal: { x: 880, y: 584, w: 290, h: 44 },
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrop(ctx, crop, stage, cx, baseY, scale) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(s, s);
  ctx.strokeStyle = crop.stem;
  ctx.lineWidth = 3;
  if (stage === 'seed') {
    ctx.fillStyle = '#6d4c41';
    ctx.beginPath(); ctx.ellipse(0, -2, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, -1, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-7, -1, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 'sprout') {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -16); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-7, -14, 8, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, -14, 8, 4, 0.5, 0, Math.PI * 2); ctx.fill();
  } else {
    const tall = stage === 'mature' || stage === 'overripe' ? 30 : 22;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -tall); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(-9, -tall + 6, 10, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9, -tall + 8, 10, 5, 0.5, 0, Math.PI * 2); ctx.fill();
    const golden = stage === 'mature' || stage === 'overripe';
    ctx.fillStyle = golden ? '#ffd54f' : crop.petal;
    const top = -tall - 8;
    if (crop.shape === 'flower') {
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * 9, top + Math.sin(a) * 9, 6, 6, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#ff8f00';
      ctx.beginPath(); ctx.arc(0, top, 6, 0, Math.PI * 2); ctx.fill();
    } else if (crop.shape === 'berry' || crop.shape === 'pea') {
      const n = crop.shape === 'pea' ? 3 : 3;
      for (let i = 0; i < n; i += 1) {
        ctx.beginPath(); ctx.arc(-10 + i * 10, top + (i % 2) * 6, 6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath(); ctx.arc(-12, top - 2, 2, 0, Math.PI * 2); ctx.fill();
    } else if (crop.shape === 'carrot') {
      ctx.fillStyle = crop.petal;
      ctx.beginPath(); ctx.moveTo(-8, top - 4); ctx.lineTo(8, top - 4); ctx.lineTo(0, top + 16); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#bf360c'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-4, top + 2); ctx.lineTo(4, top + 2); ctx.stroke();
    } else if (crop.shape === 'turnip') {
      ctx.fillStyle = '#fff8e1';
      ctx.beginPath(); ctx.arc(0, top + 4, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.petal;
      ctx.beginPath(); ctx.arc(0, top - 2, 9, Math.PI, 0); ctx.fill();
    } else if (crop.shape === 'melon') {
      ctx.fillStyle = crop.petal;
      ctx.beginPath(); ctx.ellipse(0, top + 4, 14, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0288d1'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, top + 4, 8, 6, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (stage === 'overripe') {
      ctx.fillStyle = 'rgba(120,90,40,0.55)';
      ctx.beginPath(); ctx.arc(0, top, 12, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

/** The watering can, drawn in hand: used on the toolbar and as the cursor. */
export function drawWateringCan(ctx, x, y, scale) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#42a5f5';
  ctx.strokeStyle = '#1565c0';
  ctx.lineWidth = 2;
  roundRect(ctx, -16, -12, 30, 22, 6); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(30, -16); ctx.lineTo(32, -10); ctx.lineTo(14, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(32, -14, 5, 0, Math.PI * 2); ctx.fillStyle = '#90caf9'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(-16, -1, 8, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.fillStyle = '#1565c0';
  ctx.fillRect(-14, -16, 8, 5);
  ctx.restore();
}

function drawToolIcon(ctx, toolId, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (toolId === 'trowel') {
    ctx.fillStyle = '#90a4ae';
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(10, 2); ctx.lineTo(0, 12); ctx.lineTo(-10, 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6d4c41'; ctx.fillRect(-3, 10, 6, 10);
  } else if (toolId === 'water') {
    drawWateringCan(ctx, 0, 0, 0.9);
  } else if (toolId === 'basket') {
    ctx.fillStyle = '#a1887f';
    ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(14, -4); ctx.lineTo(10, 12); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -4, 10, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(-5, -8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff7043'; ctx.beginPath(); ctx.arc(5, -8, 4, 0, Math.PI * 2); ctx.fill();
  } else if (toolId === 'shovel') {
    ctx.fillStyle = '#90a4ae';
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(9, 0); ctx.lineTo(0, 10); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, 20); ctx.stroke();
  }
  ctx.restore();
}

function weatherGlyph(ctx, weather, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (weather === 'Sunny') {
    ctx.fillStyle = '#ffb300';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14); ctx.lineTo(Math.cos(a) * 19, Math.sin(a) * 19); ctx.stroke();
    }
  } else if (weather === 'Cloudy') {
    ctx.fillStyle = '#eceff1';
    ctx.beginPath(); ctx.arc(-6, 2, 8, 0, Math.PI * 2); ctx.arc(4, -2, 9, 0, Math.PI * 2); ctx.arc(10, 3, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b0bec5'; ctx.fillRect(-13, 2, 28, 7);
  } else {
    ctx.fillStyle = '#90a4ae';
    ctx.beginPath(); ctx.arc(-6, -2, 8, 0, Math.PI * 2); ctx.arc(4, -5, 9, 0, Math.PI * 2); ctx.arc(10, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = 2.5;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath(); ctx.moveTo(i * 8 - 2, 8); ctx.lineTo(i * 8 - 5, 15); ctx.stroke();
    }
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = FIELD.width;
  const H = FIELD.height;

  function draw(state, screen, hover) {
    // Scale the fixed logical field to the canvas.
    const scale = Math.min(canvas.width / W, canvas.height / H);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
    drawSky(state);
    drawHeader(state);
    drawCalendar(state);
    drawGarden(state, hover);
    drawBottomPanel(state, hover);
    drawPopups(state);
    if (screen === SCREEN_TITLE) drawTitle(state);
    // Watering can follows the mouse when it is the active tool.
    if (state.tool === 'water' && hover && hover.x !== undefined && screen === SCREEN_PLAY) {
      drawWateringCan(ctx, hover.x, hover.y - 6, 1.1);
    }
  }

  function drawSky(state) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    if (state.weather === 'Rain') { grad.addColorStop(0, '#90a4ae'); grad.addColorStop(1, '#b0bec5'); }
    else if (state.weather === 'Cloudy') { grad.addColorStop(0, '#cfd8dc'); grad.addColorStop(1, '#eceff1'); }
    else { grad.addColorStop(0, PALETTE.sky); grad.addColorStop(1, '#e8f5e9'); }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Sun / clouds drifting across the top.
    if (state.weather === 'Sunny') {
      ctx.fillStyle = '#fff176';
      ctx.beginPath(); ctx.arc(1150, 40, 26, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const [cx, cy, r] of [[220, 30, 18], [420, 22, 14], [900, 34, 16]]) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.arc(cx + r, cy + 4, r * 0.8, 0, Math.PI * 2); ctx.fill();
    }
    // Grass field behind the beds.
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 116, W, 470);
    ctx.fillStyle = PALETTE.grassDark;
    for (let x = 0; x < W; x += 46) {
      ctx.beginPath(); ctx.moveTo(x, 580); ctx.lineTo(x + 8, 566); ctx.lineTo(x + 16, 580); ctx.closePath(); ctx.fill();
    }
  }

  function drawHeader(state) {
    ctx.fillStyle = PALETTE.header;
    ctx.fillRect(0, 0, W, 62);
    ctx.fillStyle = PALETTE.headerText;
    ctx.font = 'bold 26px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌻 Sunpetal Acres', 18, 32);
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`Day ${state.day}`, 330, 32);
    const season = seasonForDay(state.day);
    ctx.fillText(season, 430, 32);
    weatherGlyph(ctx, state.weather, 540, 32);
    ctx.font = '18px ' + FONT;
    ctx.fillText(state.weather, 562, 32);
    ctx.fillStyle = '#ffd54f';
    ctx.font = 'bold 22px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(`🪙 ${state.coins} coins`, 760, 32);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(state.master ? '🏆 MASTER GARDENER!' : `Harvest ${state.totalHarvests}/${GOAL_HARVESTS} to Master Gardener`, 790, 32);
    // Goal progress bar (top right).
    const pct = Math.min(1, state.totalHarvests / GOAL_HARVESTS);
    ctx.fillStyle = '#5d4037';
    roundRect(ctx, 790, 44, 300, 10, 5); ctx.fill();
    ctx.fillStyle = '#ffd54f';
    roundRect(ctx, 790, 44, 300 * pct, 10, 5); ctx.fill();
  }

  function drawCalendar(state) {
    ctx.fillStyle = 'rgba(255,248,225,0.95)';
    roundRect(ctx, 16, 68, W - 32, 42, 8); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1; ctx.stroke();
    const cellW = (W - 32 - 16) / 28;
    for (let i = 0; i < 28; i += 1) {
      const seasonIdx = Math.floor(i / SEASON_DAYS);
      const dayInSeason = (i % SEASON_DAYS) + 1;
      const x = 24 + i * cellW;
      const y = 72;
      const isCurrent = (i + 1) === ((state.day - 1) % 28) + 1;
      const seasonColours = ['#c8e6c9', '#fff9c4', '#ffccbc', '#bbdefb'];
      ctx.fillStyle = seasonColours[seasonIdx];
      roundRect(ctx, x, y, cellW - 3, 34, 4); ctx.fill();
      if (isCurrent) {
        ctx.strokeStyle = '#e65100'; ctx.lineWidth = 3; ctx.stroke();
      }
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 11px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${SEASONS[seasonIdx].slice(0, 2)}${dayInSeason}`, x + (cellW - 3) / 2, y + 17);
    }
  }

  function drawGarden(state, hover) {
    for (let i = 0; i < state.plots.length; i += 1) {
      const plot = state.plots[i];
      const r = plotRect(i);
      // Wooden bed frame.
      ctx.fillStyle = PALETTE.bedWood;
      roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 8); ctx.fill();
      // Soil: wet is dark, dry is light, tilled is mid.
      ctx.fillStyle = plot.moisture > 0 ? PALETTE.soilWet : plot.tilled ? PALETTE.soilTilled : PALETTE.soilDry;
      roundRect(ctx, r.x, r.y, r.w, r.h, 6); ctx.fill();
      // Furrow lines.
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (let f = 1; f < 4; f += 1) {
        ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + (r.h / 4) * f); ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * f); ctx.stroke();
      }
      // Moisture drops, bottom-right corner so they never cover the crop label.
      if (plot.moisture > 0) {
        ctx.fillStyle = '#4fc3f7';
        ctx.font = '14px ' + FONT;
        ctx.textAlign = 'right';
        ctx.fillText('💧'.repeat(plot.moisture), r.x + r.w - 6, r.y + r.h - 8);
      }
      // The crop itself, centre stage.
      if (plot.crop) {
        const crop = cropById(plot.crop);
        const stage = plotStage(plot);
        drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 18, 1.15);
        if (stage === 'mature') {
          ctx.fillStyle = '#ffd54f';
          ctx.font = 'bold 13px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText('READY!', r.x + r.w / 2, r.y + 16);
        } else if (stage === 'overripe') {
          ctx.fillStyle = '#bf360c';
          ctx.font = 'bold 13px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText('OVERIPE — harvest fast!', r.x + r.w / 2, r.y + 16);
        } else {
          ctx.fillStyle = '#fffde7';
          ctx.font = '12px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText(`${crop.name} · ${stage} (${plot.progress}/${crop.growDays}d)`, r.x + r.w / 2, r.y + 16);
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.font = '13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText(plot.tilled ? 'tilled — ready to plant' : 'empty plot', r.x + r.w / 2, r.y + r.h / 2 + 5);
      }
      // Hover highlight.
      if (hover && hover.plot === i) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 8); ctx.stroke();
      }
    }
  }

  function drawBottomPanel(state, hover) {
    const L = layout();
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 16, 578, W - 32, 206, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1; ctx.stroke();

    // Buttons: Sell Harvest, End Day, goal, mute.
    const buttons = [
      { ...L.sell, label: '💰 Sell Harvest', bg: PALETTE.sellButton, hovered: hover && hover.region === 'sell' },
      { ...L.endDay, label: '🌙 End Day (Space)', bg: PALETTE.endButton, hovered: hover && hover.region === 'endDay' },
      { ...L.mute, label: state.muted ? '🔇' : '🔊', bg: '#bcaaa4', hovered: hover && hover.region === 'mute' },
    ];
    for (const b of buttons) {
      ctx.fillStyle = b.bg;
      roundRect(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
      if (b.hovered) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(`Goal: harvest ${GOAL_HARVESTS} crops — ${state.totalHarvests} done`, L.goal.x, L.goal.y + 12);
    ctx.font = '13px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(state.master ? 'You are a Master Gardener! 🏆' : 'Season-best crop pays +50% when sold.', L.goal.x, L.goal.y + 32);

    // Tool bar.
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Tools (keys 1-4) — click a plot to use:', 40, 638);
    for (let i = 0; i < TOOLS.length; i += 1) {
      const t = TOOLS[i];
      const b = L.tools[i];
      const active = state.tool === t.id;
      ctx.fillStyle = active ? '#ffe082' : '#efebe9';
      roundRect(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
      ctx.strokeStyle = active ? '#ff8f00' : '#bcaaa4';
      ctx.lineWidth = active ? 3 : 1.5;
      ctx.stroke();
      drawToolIcon(ctx, t.id, b.x + 20, b.y + b.h / 2);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 13px ' + FONT;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${t.name} [${t.key}]`, b.x + 48, b.y + b.h / 2);
    }

    // Seed pouches with counts and prices.
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('Seed pouches (keys Q/W/E/R/T/Y — click to select, click again to buy):', 40, 704);
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const b = L.seeds[i];
      const selected = state.selectedCrop === i;
      ctx.fillStyle = selected ? '#c8e6c9' : '#efebe9';
      roundRect(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
      ctx.strokeStyle = selected ? '#2e7d32' : '#bcaaa4';
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.stroke();
      drawCrop(ctx, crop, 'mature', b.x + 20, b.y + b.h - 8, 0.65);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 12px ' + FONT;
      ctx.textAlign = 'left';
      ctx.fillText(crop.name, b.x + 36, b.y + 13);
      ctx.font = '11px ' + FONT;
      ctx.fillText(`x${state.seeds[crop.id]} · ${crop.seedCost}c · ${crop.growDays}d`, b.x + 36, b.y + 29);
      ctx.fillStyle = '#2e7d32';
      ctx.font = 'bold 11px ' + FONT;
      ctx.fillText(`sell ${sellPrice(crop, state.day).price}c${seasonForDay(state.day) === crop.season ? ' ★' : ''}`, b.x + 36, b.y + 44);
    }

    // Harvest basket (two lines so the counts never run off the panel).
    const hb = L.harvest;
    ctx.fillStyle = '#fff3e0';
    roundRect(ctx, hb.x, hb.y, hb.w, hb.h, 8); ctx.fill();
    ctx.strokeStyle = '#ffcc80'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = 'left';
    let total = 0;
    for (const crop of CROPS) total += state.harvest[crop.id];
    ctx.fillText(`🧺 Harvest basket — Total: ${total} crops`, hb.x + 10, hb.y + 14);
    // Counts in two rows of three so they fit the basket's width.
    const rows = [CROPS.slice(0, 3), CROPS.slice(3)];
    rows.forEach((row, ri) => {
      let hx = hb.x + 10;
      for (const crop of row) {
        const n = state.harvest[crop.id];
        ctx.fillStyle = crop.petal;
        ctx.beginPath(); ctx.arc(hx + 6, hb.y + 31 + ri * 14, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PALETTE.text;
        ctx.font = '11px ' + FONT;
        const label = `${crop.name} x${n}`;
        ctx.fillText(label, hx + 15, hb.y + 35 + ri * 14);
        hx += 15 + ctx.measureText(label).width + 14;
      }
    });

    // Message line.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'italic 14px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(state.message, 40, 776);
    ctx.textAlign = 'right';
    ctx.fillText('Sunpetal Acres', W - 40, 776);
  }

  function drawPopups(state) {
    ctx.textAlign = 'center';
    for (const p of state.popups) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.font = 'bold 18px ' + FONT;
      ctx.fillStyle = p.colour;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 3;
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6));
      ctx.fillStyle = p.colour;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawTitle(state) {
    ctx.fillStyle = 'rgba(62,39,35,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 340, 220, 600, 300, 16); ctx.fill();
    ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 44px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('🌻 Sunpetal Acres', 640, 290);
    ctx.font = '18px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('A cosy garden: plant six original crops, water the soil,', 640, 330);
    ctx.fillText('watch them grow through the seasons, sell the harvest.', 640, 356);
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillStyle = '#2e7d32';
    ctx.fillText('Harvest 40 crops to become Master Gardener!', 640, 392);
    ctx.fillStyle = PALETTE.button;
    roundRect(ctx, 520, 420, 240, 52, 10); ctx.fill();
    ctx.fillStyle = '#3e2723';
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillText('Click to start', 640, 453);
    ctx.font = '14px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Tools 1-4 · Seeds Q/W/E/R/T/Y · Space = End Day', 640, 498);
    void state;
  }

  return { draw };
}
