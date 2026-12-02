// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between
// four screens: title, play, paused and game over.
//
// ?seed=N fixes the weather and weeds. ?shot=start|play|harvest|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY, CAN, CROPS, DAY_SECONDS, GARDENER, GOAL_COINS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createCalendar } from './calendar.js';
import { createEconomy } from './economy.js';
import { TOOL_CAN, TOOL_HARVEST, TOOL_HOE, TOOL_SEED, createGarden } from './garden.js';
import { ACTION_BUY, ACTION_CONFIRM, ACTION_CYCLE_SEED, ACTION_MUTE, ACTION_PAUSE, ACTION_SELL, createInput } from './input.js';
import { createSound } from './sound.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, TOOLS, createRenderer, uiRects } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const garden = createGarden(random);
const calendar = createCalendar(random);
const economy = createEconomy();
const sound = createSound();
const renderer = createRenderer(canvas);
const rects = uiRects();

const state = {
  garden,
  calendar: calendar.state,
  calendarSeason: 'Spring',
  economy: economy.state,
  basketValue: 0,
  tool: TOOL_CAN,
  seedId: CROPS[0].id,
  canLevel: CAN.capacity,
  toast: '',
  toastUntil: 0,
  time: 0,
  waterAnim: 0,
  hover: null,
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function showToast(message) {
  state.toast = message;
  state.toastUntil = state.time + 2.5;
}

function refreshDerived() {
  state.calendarSeason = calendar.season();
  state.basketValue = economy.basketValue();
}

/** Advance the world by dt seconds of play; handles the day rolling over. */
function advance(dt, withSound) {
  state.time += dt;
  if (state.waterAnim > 0) state.waterAnim = Math.max(0, state.waterAnim - dt);
  garden.step(dt, calendar.season(), calendar.state.weather);
  const event = calendar.step(dt);
  if (event === 'day') {
    const weeds = garden.overnight(calendar.state.weather);
    const weatherLabel = calendar.state.weather === 'rain' ? 'Rain' : calendar.state.weather === 'dry' ? 'Dry spell' : 'Sunny';
    showToast(`Day ${calendar.state.day} of ${calendar.season()} — ${weatherLabel}${weeds > 0 ? ` · ${weeds} weed${weeds === 1 ? '' : 's'} sprouted!` : ''}`);
    if (withSound) sound.dayEnd();
  }
  return event;
}

function resetGame() {
  garden.reset();
  calendar.reset();
  economy.reset();
  state.tool = TOOL_CAN;
  state.seedId = CROPS[0].id;
  state.canLevel = CAN.capacity;
  state.toast = '';
  state.waterAnim = 0;
  refreshDerived();
}

/** Use the selected tool on a plot; answers with a toast and a sound. */
function actOnPlot(plot) {
  const can = { get level() { return state.canLevel; }, set level(v) { state.canLevel = v; } };
  const outcome = garden.applyTool(plot, state.tool, state.seedId, economy.state.seeds, can, CAN.perWatering);
  if (outcome.result === 'ok') {
    if (state.tool === TOOL_SEED) sound.plant();
    else if (state.tool === TOOL_CAN) {
      sound.water();
      state.waterAnim = 0.7;
    } else if (state.tool === TOOL_HARVEST) {
      sound.harvest();
      economy.addHarvest(outcome.crop);
    } else sound.plant();
    showToast(outcome.message);
  } else if (outcome.result === 'fail') {
    sound.error();
    showToast(outcome.message);
  } else {
    showToast(outcome.message);
  }
  refreshDerived();
  return outcome;
}

function refillCan() {
  if (state.canLevel >= CAN.capacity) {
    showToast('The can is already full.');
    return;
  }
  state.canLevel = CAN.capacity;
  sound.water();
  showToast('Can refilled at the pond.');
}

function sellHarvest() {
  const outcome = economy.sellAll();
  if (outcome.ok) {
    sound.coin();
    showToast(outcome.message);
  } else {
    sound.error();
    showToast(outcome.message);
  }
  refreshDerived();
  return outcome;
}

function cycleSeed() {
  const index = CROPS.findIndex((crop) => crop.id === state.seedId);
  state.seedId = CROPS[(index + 1) % CROPS.length].id;
  state.tool = TOOL_SEED;
  showToast(`Seed: ${CROPS[(index + 1) % CROPS.length].name}.`);
}

function buySeed() {
  const outcome = economy.buySeed(state.seedId);
  if (outcome.ok) sound.coin();
  else sound.error();
  showToast(outcome.message);
  refreshDerived();
  return outcome;
}

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height;
}

/** A pointer press at logical field coordinates. Returns true when handled. */
function handlePointer(x, y) {
  for (const toolButton of rects.tools) {
    if (!inRect(x, y, toolButton)) continue;
    const id = toolButton.id.slice(5);
    if (id === 'sell') {
      sellHarvest();
      return true;
    }
    state.tool = id;
    showToast(`${TOOLS.find((t) => t.id === id).name} selected.`);
    return true;
  }
  for (const seedRow of rects.seeds) {
    if (!inRect(x, y, seedRow)) continue;
    state.seedId = seedRow.id.slice(5);
    state.tool = TOOL_SEED;
    showToast(`Seed: ${CROPS.find((c) => c.id === state.seedId).name}.`);
    return true;
  }
  if (inRect(x, y, rects.pond)) {
    refillCan();
    return true;
  }
  const plot = garden.plotAt(x, y);
  if (plot) {
    actOnPlot(plot);
    return true;
  }
  return false;
}

/** The plot nearest the gardener, for the Space key. */
function nearestPlot() {
  let best = null;
  let bestDistance = Infinity;
  for (const plot of garden.plots) {
    const cx = plot.x + plot.width / 2;
    const cy = plot.y + plot.height / 2;
    const d = (cx - garden.gardener.x) ** 2 + (cy - garden.gardener.y) ** 2;
    if (d < bestDistance) {
      bestDistance = d;
      best = plot;
    }
  }
  return best;
}

function runShot(name) {
  const api = { state, garden, calendar, economy, actOnPlot, refillCan, sellHarvest, buySeed, advance, resetGame, refreshDerived };
  const scene = stageShot(name, api);
  // A staged scene shows no toast: the frame is the game, not a message.
  state.toast = '';
  state.toastUntil = 0;
  refreshDerived();
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best, state.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => {
    if (screen === SCREEN_PLAY) handlePointer(x, y);
    else if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
    else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
  }, (toolIndex) => {
    if (screen !== SCREEN_PLAY) return;
    const tool = TOOLS[toolIndex];
    if (tool.id === 'sell') sellHarvest();
    else {
      state.tool = tool.id;
      showToast(`${tool.name} selected.`);
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.hover = {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  });
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetGame();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing Sunpatch Garden. Reach ${GOAL_COINS} coins by the end of Autumn.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (economy.state.coins > best) {
      best = economy.state.coins;
      saveBest(best);
    }
    const won = economy.state.coins >= GOAL_COINS;
    if (won) sound.win();
    announce(won ? `A golden year! ${economy.state.coins} coins.` : `The year ends with ${economy.state.coins} coins.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      else if (screen === SCREEN_PLAY) {
        const plot = nearestPlot();
        if (plot) actOnPlot(plot);
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (actions & ACTION_BUY && screen === SCREEN_PLAY) buySeed();
    if (actions & ACTION_SELL && screen === SCREEN_PLAY) sellHarvest();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      showToast(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CYCLE_SEED && screen === SCREEN_PLAY) cycleSeed();
  }

  function moveGardener(dt) {
    const steer = input.steer();
    if (steer.x === 0 && steer.y === 0) return;
    const nextX = garden.gardener.x + steer.x * GARDENER.speed * dt;
    const nextY = garden.gardener.y + steer.y * GARDENER.speed * dt;
    const inPond = nextX > 1088 && nextX < 1256 && nextY > 560 && nextY < 648;
    if (!inPond) {
      garden.gardener.x = Math.min(1264, Math.max(236, nextX));
      garden.gardener.y = Math.min(668, Math.max(66, nextY));
    }
  }

  function step() {
    moveGardener(STEP);
    const event = advance(STEP, true);
    if (event === 'year') endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    refreshDerived();
    renderer.draw(state, screen, best, state.time);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunpatch Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

// The live test's hook: the real state, not a copy.
window.__game = { state, garden, calendar, economy, actOnPlot, handlePointer, nearestPlot, resetGame };

if (shot) runShot(shot);
else runGame();
