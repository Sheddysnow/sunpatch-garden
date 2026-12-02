// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred. Flat shapes and
// canvas text: the beds and their crops are the hero, the panels stay tidy.
import { CROPS, DAY_SECONDS, DAYS_PER_SEASON, FIELD, FONT, GOAL_COINS, PALETTE, POND, WEATHER } from './config.js';
import { TOOL_CAN, TOOL_HARVEST, TOOL_HOE, TOOL_SEED, cropById, stageOfPlot } from './garden.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const TOOLS = [
  { id: TOOL_HOE, key: '1', name: 'Hoe', hint: 'till soil' },
  { id: TOOL_SEED, key: '2', name: 'Seeds', hint: 'sow a seed' },
  { id: TOOL_CAN, key: '3', name: 'Watering can', hint: 'water' },
  { id: TOOL_HARVEST, key: '4', name: 'Harvest', hint: 'pick ripe' },
  { id: 'sell', key: '5', name: 'Sell harvest', hint: 'sell all' },
];

/** Clickable rectangles, one source of truth for drawing and hit-testing. */
export function uiRects() {
  const panelX = 8;
  const panelW = 212;
  const tools = TOOLS.map((tool, i) => ({ id: `tool:${tool.id}`, x: panelX + 8, y: 92 + i * 28, width: panelW - 16, height: 26 }));
  const seeds = CROPS.map((crop, i) => ({ id: `seed:${crop.id}`, x: panelX + 8, y: 288 + i * 30, width: panelW - 16, height: 28 }));
  return {
    panel: { x: panelX, y: 62, width: panelW, height: 606 },
    tools,
    seeds,
    sell: { id: 'sell', x: panelX + 8, y: 596, width: panelW - 16, height: 30 },
    pond: { id: 'pond', x: POND.x, y: POND.y, width: POND.width, height: POND.height },
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const rects = uiRects();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function leaf(x, y, size, color, angle) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  // ---- the garden ----

  function drawCrop(plot, time) {
    const crop = cropById(plot.crop);
    const cx = plot.x + plot.width / 2;
    const base = plot.y + plot.height - 12;
    const stage = stageOfPlot(plot);
    const bounce = stage === 3 ? Math.sin(time * 3 + plot.x) * 2 : 0;
    if (stage === 0) {
      circle(cx - 6, base - 4, 3, crop.leaf);
      circle(cx + 6, base - 4, 3, crop.leaf);
      leaf(cx, base - 8, 6, crop.leaf, -0.6);
      leaf(cx, base - 8, 6, crop.leaf, 0.6);
    } else if (stage === 1) {
      leaf(cx, base - 12, 9, crop.leaf, -0.7);
      leaf(cx, base - 12, 9, crop.leaf, 0.7);
      leaf(cx, base - 16, 8, crop.leaf, 0);
      context.fillStyle = crop.leaf;
      context.fillRect(cx - 1, base - 16, 2, 16);
    } else if (stage === 2) {
      const tall = crop.id === 'sunflower' || crop.id === 'tomato';
      const h = tall ? 52 : 34;
      context.fillStyle = crop.leaf;
      context.fillRect(cx - 2, base - h, 4, h);
      leaf(cx - 8, base - h + 12, 11, crop.leaf, -0.8);
      leaf(cx + 8, base - h + 12, 11, crop.leaf, 0.8);
      leaf(cx, base - h + 4, 10, crop.leaf, -0.3);
      leaf(cx, base - h + 4, 10, crop.leaf, 0.3);
      if (crop.id === 'sunflower') circle(cx, base - h - 6, 9, '#8a6b3f');
      if (crop.id === 'tomato') {
        circle(cx - 8, base - 22, 5, '#7cc24a');
        circle(cx + 9, base - 30, 5, '#7cc24a');
      }
      if (crop.id === 'pumpkin') {
        leaf(cx - 16, base - 10, 13, crop.leaf, -0.5);
        leaf(cx + 16, base - 10, 13, crop.leaf, 0.5);
      }
      if (crop.id === 'radish') circle(cx, base - 6, 6, crop.fruit);
      if (crop.id === 'lettuce') circle(cx, base - 12, 11, crop.fruit);
    } else {
      const tall = crop.id === 'sunflower' || crop.id === 'tomato';
      const h = tall ? 58 : 36;
      context.fillStyle = crop.leaf;
      context.fillRect(cx - 2, base - h + bounce, 4, h);
      leaf(cx - 10, base - h + 16, 12, crop.leaf, -0.8);
      leaf(cx + 10, base - h + 16, 12, crop.leaf, 0.8);
      leaf(cx, base - h + 8, 11, crop.leaf, -0.3);
      leaf(cx, base - h + 8, 11, crop.leaf, 0.3);
      if (crop.id === 'radish') {
        circle(cx, base - 8 + bounce, 13, crop.fruit);
        circle(cx - 4, base - 12 + bounce, 3, '#c0392b');
      }
      if (crop.id === 'lettuce') circle(cx, base - 14 + bounce, 17, crop.fruit);
      if (crop.id === 'sunflower') {
        for (let p = 0; p < 8; p += 1) {
          const a = (p / 8) * Math.PI * 2;
          leaf(cx + Math.cos(a) * 13, base - h - 8 + bounce + Math.sin(a) * 13, 8, crop.fruit, a);
        }
        circle(cx, base - h - 8 + bounce, 10, '#6b4a1f');
      }
      if (crop.id === 'tomato') {
        circle(cx - 10, base - 24 + bounce, 8, crop.fruit);
        circle(cx + 10, base - 34 + bounce, 8, crop.fruit);
        circle(cx, base - 16 + bounce, 8, crop.fruit);
      }
      if (crop.id === 'pumpkin') {
        circle(cx, base - 12 + bounce, 18, crop.fruit);
        context.fillStyle = '#c96a1e';
        context.fillRect(cx - 2, base - 32 + bounce, 4, 8);
        leaf(cx - 18, base - 10, 13, crop.leaf, -0.5);
        leaf(cx + 18, base - 10, 13, crop.leaf, 0.5);
      }
      // Ripe sparkle.
      context.fillStyle = PALETTE.gold;
      const sx = cx + 26;
      const sy = base - h - 6 + bounce;
      context.beginPath();
      context.moveTo(sx, sy - 6);
      context.lineTo(sx + 2, sy - 2);
      context.lineTo(sx + 6, sy);
      context.lineTo(sx + 2, sy + 2);
      context.lineTo(sx, sy + 6);
      context.lineTo(sx - 2, sy + 2);
      context.lineTo(sx - 6, sy);
      context.lineTo(sx - 2, sy - 2);
      context.closePath();
      context.fill();
    }
  }

  function drawPlot(plot, time) {
    // Soil: untilled grass, tilled rows, darker when wet.
    if (!plot.tilled) {
      context.fillStyle = PALETTE.soilUntilled;
      roundRect(plot.x, plot.y, plot.width, plot.height, 8);
      context.fill();
      context.fillStyle = '#5d8a44';
      for (let i = 0; i < 4; i += 1) {
        const gx = plot.x + 16 + i * 26;
        context.fillRect(gx, plot.y + 18, 3, 12);
        context.fillRect(gx + 6, plot.y + 60, 3, 12);
        context.fillRect(gx + 12, plot.y + 100, 3, 12);
      }
    } else {
      context.fillStyle = plot.moisture > 40 ? PALETTE.soilWet : PALETTE.soilDry;
      roundRect(plot.x, plot.y, plot.width, plot.height, 8);
      context.fill();
      context.fillStyle = plot.moisture > 40 ? '#4a2e18' : '#75492a';
      for (let r = 0; r < 4; r += 1) {
        context.fillRect(plot.x + 8, plot.y + 22 + r * 32, plot.width - 16, 5);
      }
      if (plot.moisture > 40) {
        // Water droplet in the corner: this plot is watered.
        context.fillStyle = PALETTE.water;
        context.beginPath();
        context.arc(plot.x + plot.width - 14, plot.y + 14, 5, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.moveTo(plot.x + plot.width - 14, plot.y + 4);
        context.lineTo(plot.x + plot.width - 9, plot.y + 13);
        context.lineTo(plot.x + plot.width - 19, plot.y + 13);
        context.closePath();
        context.fill();
      }
    }
    if (plot.weed) {
      context.strokeStyle = '#1e4d1e';
      context.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        context.beginPath();
        context.moveTo(plot.x + plot.width / 2 + i * 10, plot.y + plot.height - 14);
        context.lineTo(plot.x + plot.width / 2 + i * 14, plot.y + plot.height - 44);
        context.stroke();
      }
      text('weed!', plot.x + plot.width / 2, plot.y + 22, 13, '#d8f0c0', 'center', true);
    }
    if (plot.crop) drawCrop(plot, time);
  }

  function drawGardener(gardener, tool, time, watering) {
    const x = gardener.x;
    const y = gardener.y;
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.beginPath();
    context.ellipse(x, y + 22, 22, 7, 0, 0, Math.PI * 2);
    context.fill();
    // Body: green overalls, shirt, head, straw hat.
    context.fillStyle = '#3e7d32';
    roundRect(x - 13, y - 6, 26, 28, 8);
    context.fill();
    context.fillStyle = '#f2e3c6';
    circle(x, y - 16, 12, '#f2c6a0');
    context.fillStyle = '#f2c94c';
    context.beginPath();
    context.ellipse(x, y - 24, 17, 5, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#d9a93b';
    context.beginPath();
    context.arc(x, y - 25, 9, Math.PI, 0);
    context.fill();
    // The watering can, always in hand.
    const tilt = tool === TOOL_CAN ? -0.5 : -0.15;
    context.save();
    context.translate(x + 16, y + 2);
    context.rotate(tilt);
    context.fillStyle = '#3a9bdc';
    roundRect(-8, -8, 22, 15, 4);
    context.fill();
    context.fillStyle = '#2b7cb0';
    context.fillRect(10, -4, 16, 4);
    context.fillStyle = '#3a9bdc';
    context.beginPath();
    context.arc(27, -2, 3, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#2b7cb0';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(-10, -2, 7, Math.PI * 0.5, Math.PI * 1.5);
    context.stroke();
    context.restore();
    if (watering > 0) {
      context.fillStyle = PALETTE.water;
      for (let i = 0; i < 5; i += 1) {
        const dx = 34 + i * 5;
        const dy = 12 + ((time * 90 + i * 17) % 34);
        circle(x + dx, y + dy, 2.5, PALETTE.water);
      }
    }
  }

  function drawPond(time) {
    context.fillStyle = '#2b7cb0';
    context.beginPath();
    context.ellipse(POND.x + POND.width / 2, POND.y + POND.height / 2, POND.width / 2, POND.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#4fc3f7';
    context.beginPath();
    context.ellipse(POND.x + POND.width / 2, POND.y + POND.height / 2 - 6, POND.width / 2 - 12, POND.height / 2 - 12, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(255,255,255,0.5)';
    context.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const yy = POND.y + 24 + i * 22;
      const xx = POND.x + 40 + ((time * 12 + i * 30) % 90);
      context.beginPath();
      context.arc(xx, yy, 6 + ((time * 8 + i * 5) % 8), 0, Math.PI * 2);
      context.stroke();
    }
    text('Pond — click to refill the can', POND.x + POND.width / 2, POND.y + POND.height + 18, 13, PALETTE.white, 'center', true);
  }

  function drawGarden(state, time) {
    context.fillStyle = PALETTE.grass;
    context.fillRect(228, 58, 1044, 612);
    context.fillStyle = PALETTE.grassDark;
    for (let gx = 228; gx < 1272; gx += 44) {
      for (let gy = 58; gy < 670; gy += 44) {
        if (((gx + gy) / 44) % 2 === 0) context.fillRect(gx, gy, 22, 22);
      }
    }
    // Beds with wooden frames and name signs.
    const bedNames = ['Bed 1 · North', 'Bed 2 · North', 'Bed 3 · South', 'Bed 4 · South'];
    for (let bed = 0; bed < state.garden.plots.length / 4; bed += 1) {
      const first = state.garden.plots[bed * 4];
      const last = state.garden.plots[bed * 4 + 3];
      context.fillStyle = PALETTE.bedWood;
      roundRect(first.x - 8, first.y - 8, last.x + last.width - first.x + 16, first.height + 16, 10);
      context.fill();
      text(bedNames[bed], first.x, first.y - 14, 13, PALETTE.white, 'left', true);
    }
    for (const plot of state.garden.plots) drawPlot(plot, time);
    drawPond(time);
    // Scarecrow in the corner.
    const sx = 1230;
    const sy = 120;
    context.strokeStyle = '#7a5230';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(sx, sy - 30);
    context.lineTo(sx, sy + 26);
    context.moveTo(sx - 18, sy - 12);
    context.lineTo(sx + 18, sy - 12);
    context.stroke();
    context.fillStyle = '#e4574b';
    roundRect(sx - 12, sy - 26, 24, 18, 4);
    context.fill();
    circle(sx, sy - 32, 8, '#f2c6a0');
    context.fillStyle = '#f2c94c';
    context.beginPath();
    context.ellipse(sx, sy - 38, 12, 4, 0, 0, Math.PI * 2);
    context.fill();
    drawGardener(state.garden.gardener, state.tool, time, state.waterAnim);
  }

  // ---- the HUD ----

  function drawTopBar(state) {
    context.fillStyle = PALETTE.topbar;
    context.fillRect(0, 0, FIELD.width, 54);
    text('Sunpatch Garden', 16, 35, 26, PALETTE.white, 'left', true);
    // Coins and the goal.
    circle(300, 27, 11, PALETTE.gold);
    text('¢', 300, 31, 15, '#7a5a00', 'center', true);
    text(`Coins ${state.economy.coins} / ${GOAL_COINS}`, 318, 35, 22, PALETTE.white, 'left', true);
    const goalW = 120;
    context.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(500, 18, goalW, 16, 8);
    context.fill();
    context.fillStyle = PALETTE.gold;
    roundRect(500, 18, goalW * Math.min(1, state.economy.coins / GOAL_COINS), 16, 8);
    context.fill();
    text('goal', 628, 32, 14, '#cfe8c0', 'left');
    // Season calendar: season, day, the season's day cells, weather.
    const cal = state.calendar;
    const season = state.calendarSeason;
    const weather = WEATHER[cal.weather];
    text(`${season} · Day ${cal.day} of ${DAYS_PER_SEASON}`, 700, 24, 20, PALETTE.white, 'left', true);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const cx = 700 + d * 24;
      const cy = 34;
      context.fillStyle = d + 1 < cal.day ? '#7cc24a' : d + 1 === cal.day ? PALETTE.gold : 'rgba(255,255,255,0.25)';
      roundRect(cx, cy, 20, 14, 3);
      context.fill();
      if (d + 1 === cal.day) text(String(d + 1), cx + 10, cy + 11, 10, '#2b2118', 'center', true);
    }
    // Day clock: how much of today is left.
    const dayLeft = cal.dayTimeLeft / DAY_SECONDS;
    context.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(960, 34, 120, 8, 4);
    context.fill();
    context.fillStyle = PALETTE.water;
    roundRect(960, 34, 120 * dayLeft, 8, 4);
    context.fill();
    text('day', 1086, 43, 12, '#cfe8c0', 'left');
    // Weather.
    if (cal.weather === 'sunny') circle(1140, 24, 10, PALETTE.gold);
    else if (cal.weather === 'dry') {
      context.fillStyle = '#f2c94c';
      context.beginPath();
      context.arc(1140, 24, 10, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#c0392b';
      context.fillRect(1136, 12, 8, 4);
    } else {
      context.fillStyle = '#cfd8dc';
      circle(1136, 22, 8, '#cfd8dc');
      circle(1146, 22, 8, '#cfd8dc');
      context.fillStyle = PALETTE.water;
      for (let i = 0; i < 3; i += 1) circle(1134 + i * 6, 36, 2, PALETTE.water);
    }
    text(weather.label, 1158, 30, 16, PALETTE.white, 'left', true);
  }

  function drawSidePanel(state) {
    const p = rects.panel;
    context.fillStyle = PALETTE.panel;
    roundRect(p.x, p.y, p.width, p.height, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(p.x, p.y, p.width, p.height, 10);
    context.stroke();

    text('TOOLS', p.x + 12, 86, 15, PALETTE.muted, 'left', true);
    TOOLS.forEach((tool, i) => {
      const r = rects.tools[i];
      const selected = tool.id === state.tool || (tool.id === 'sell' && false);
      context.fillStyle = selected ? '#ffe9a8' : '#fffdf5';
      roundRect(r.x, r.y, r.width, r.height, 6);
      context.fill();
      if (selected) {
        context.strokeStyle = PALETTE.gold;
        context.lineWidth = 2;
        roundRect(r.x, r.y, r.width, r.height, 6);
        context.stroke();
      }
      text(`${tool.key}  ${tool.name}`, r.x + 8, r.y + 18, 15, PALETTE.ink, 'left', tool.id === state.tool);
      text(tool.hint, r.x + r.width - 8, r.y + 18, 12, PALETTE.muted, 'right');
    });

    text('SEED POUCH', p.x + 12, 272, 15, PALETTE.muted, 'left', true);
    CROPS.forEach((crop, i) => {
      const r = rects.seeds[i];
      const count = state.economy.seeds[crop.id] ?? 0;
      const selected = state.tool === TOOL_SEED && state.seedId === crop.id;
      context.fillStyle = selected ? '#ffe9a8' : '#fffdf5';
      roundRect(r.x, r.y, r.width, r.height, 6);
      context.fill();
      if (selected) {
        context.strokeStyle = PALETTE.gold;
        context.lineWidth = 2;
        roundRect(r.x, r.y, r.width, r.height, 6);
        context.stroke();
      }
      circle(r.x + 12, r.y + 14, 7, crop.fruit);
      text(crop.name, r.x + 26, r.y + 19, 15, PALETTE.ink, 'left', selected);
      text(`x${count} · ${crop.cost}¢`, r.x + r.width - 8, r.y + 19, 13, count > 0 ? PALETTE.ink : PALETTE.danger, 'right');
    });
    text('Click a seed to sow it · B buys one', p.x + 12, 448, 12, PALETTE.muted, 'left');

    text('HARVEST BASKET', p.x + 12, 478, 15, PALETTE.muted, 'left', true);
    const entries = CROPS.filter((crop) => (state.economy.basket[crop.id] ?? 0) > 0);
    if (entries.length === 0) {
      text('Empty — harvest ripe crops.', p.x + 12, 496, 13, PALETTE.muted, 'left');
    } else {
      const shown = entries.slice(0, 3);
      shown.forEach((crop, i) => {
        const count = state.economy.basket[crop.id];
        const by = 496 + i * 20;
        circle(p.x + 24, by - 4, 7, crop.fruit);
        text(`${crop.name} x${count}`, p.x + 38, by, 14, PALETTE.ink, 'left');
        text(`${count * crop.sell}¢`, p.x + p.width - 12, by, 14, PALETTE.ink, 'right');
      });
      if (entries.length > 3) text(`…and ${entries.length - 3} more kinds`, p.x + 12, 496 + 3 * 20, 13, PALETTE.muted, 'left');
    }
    text(`Basket worth ${state.basketValue}¢`, p.x + 12, 580, 14, PALETTE.ink, 'left', true);

    const sell = rects.sell;
    context.fillStyle = state.basketValue > 0 ? PALETTE.gold : '#d8cdb2';
    roundRect(sell.x, sell.y, sell.width, sell.height, 6);
    context.fill();
    text('Sell harvest (5)', sell.x + sell.width / 2, sell.y + 20, 15, PALETTE.ink, 'center', true);
  }

  function drawWaterMeter(state) {
    const x = 20;
    const y = 650;
    const w = 188;
    const h = 12;
    text(`Watering can ${Math.round(state.canLevel)}%`, x, y - 4, 13, PALETTE.ink, 'left', true);
    context.fillStyle = '#d8cdb2';
    roundRect(x, y, w, h, 6);
    context.fill();
    context.fillStyle = PALETTE.water;
    roundRect(x, y, w * (state.canLevel / 100), h, 6);
    context.fill();
  }

  function drawBottomBar(state) {
    context.fillStyle = PALETTE.topbar;
    context.fillRect(0, 676, FIELD.width, 44);
    const hints = 'Move: WASD / arrows · Act on a plot: click it or press Space · Tools: 1-5 · Seeds: Q/E or click a packet · Buy seed: B · Sell: 5 · Pause: P · Mute: M';
    text(hints, FIELD.width / 2, 703, 15, '#d8e8c8', 'center');
  }

  function drawToast(state) {
    if (!state.toast || state.toastUntil <= state.time) return;
    context.font = `700 17px ${FONT}`;
    const width = context.measureText(state.toast).width + 32;
    context.fillStyle = 'rgba(43,33,24,0.88)';
    roundRect((FIELD.width - width) / 2, 616, width, 34, 8);
    context.fill();
    text(state.toast, FIELD.width / 2, 639, 17, PALETTE.white, 'center', true);
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const height = 150 + lines.length * 32;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20,30,18,0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(x, y, width, height, 14);
    context.stroke();
    text(title, FIELD.width / 2, y + 62, 44, PALETTE.ink, 'center', true);
    lines.forEach((line, i) => {
      text(line, FIELD.width / 2, y + 108 + i * 32, 20, PALETTE.muted, 'center');
    });
    text(prompt, FIELD.width / 2, y + height - 30, 20, '#8a6b3f', 'center', true);
  }

  /** Paint one frame: the garden, the HUD, then a panel for the screen. */
  function draw(state, screen, best, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawGarden(state, time);
    drawSidePanel(state);
    drawTopBar(state);
    drawWaterMeter(state);
    drawBottomBar(state);
    drawToast(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('Sunpatch Garden', [
        'Till the soil, sow seeds, water them through',
        'four stages of growth, and sell the harvest.',
        'Reach 150 coins by the end of Autumn to win the year.',
        `Best harvest: ${best} coins`,
      ], 'Press Space or click to start');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden waits for you.'], 'Press P to keep gardening');
    } else if (screen === SCREEN_OVER) {
      const won = state.economy.coins >= GOAL_COINS;
      drawPanel(
        won ? 'A Golden Year!' : 'The Year Ends',
        [
          won ? `You finished with ${state.economy.coins} coins — the goal was ${GOAL_COINS}.` : `You finished with ${state.economy.coins} coins — the goal was ${GOAL_COINS}.`,
          `${state.economy.harvested} crops harvested · ${state.economy.earned} coins earned at market.`,
          `Best harvest: ${best} coins`,
        ],
        'Press Space or click to garden again',
      );
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
