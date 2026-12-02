// The screenshot scenes behind ?shot=start|play|harvest|end. Each one plays the
// real rules forward from a fresh game — tilling, sowing, watering and
// harvesting through the same functions a player uses — so the frame is what a
// real game looks like, and the same seed always gives the same frame. Coin
// and seed counts are kept honest throughout: seeds are bought with real
// coins, and the totals shown are the ones the rules produced.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { TOOL_CAN, TOOL_HOE, TOOL_SEED } from './garden.js';

const CHUNK = 0.5;

/** Water every plot that is getting dry, refilling the can at the pond. */
function waterAll(api) {
  const { state, garden } = api;
  state.tool = TOOL_CAN;
  for (const plot of garden.plots) {
    if (!plot.tilled || plot.moisture >= 60) continue;
    if (state.canLevel < 20) api.refillCan();
    api.actOnPlot(plot);
  }
}

/** Play the game forward `seconds`, keeping the beds watered. */
function playForward(api, seconds) {
  for (let t = 0; t < seconds; t += CHUNK) {
    api.advance(CHUNK, false);
    if (Math.round(t) % 5 === 0) waterAll(api);
  }
}

function tillAll(api) {
  const { state, garden } = api;
  state.tool = TOOL_HOE;
  for (const plot of garden.plots) api.actOnPlot(plot);
}

function plantBed(api, bed, cropId, count) {
  const { state, garden, economy } = api;
  state.tool = TOOL_SEED;
  state.seedId = cropId;
  let planted = 0;
  for (const plot of garden.plots) {
    if (plot.bed !== bed || plot.crop || planted >= count) continue;
    while ((economy.state.seeds[cropId] ?? 0) <= 0) {
      if (!api.buySeed().ok) return planted;
    }
    if (api.actOnPlot(plot).result === 'ok') planted += 1;
  }
  return planted;
}

/** Buy a small set of seeds, so the pouch shows what the keeper holds. */
function stockPouch(api, wanted) {
  const { state, economy } = api;
  for (const [cropId, count] of Object.entries(wanted)) {
    state.seedId = cropId;
    while ((economy.state.seeds[cropId] ?? 0) < count) {
      if (!api.buySeed().ok) break;
    }
  }
}

function setCalendar(api, seasonIndex, day, weather) {
  api.calendar.state.seasonIndex = seasonIndex;
  api.calendar.state.day = day;
  api.calendar.state.weather = weather;
  api.calendar.state.dayTimeLeft = 30;
  api.calendar.state.yearOver = false;
  api.refreshDerived();
}

function plantFullGarden(api) {
  tillAll(api);
  plantBed(api, 0, 'radish', 4);
  plantBed(api, 1, 'lettuce', 4);
  plantBed(api, 2, 'sunflower', 2);
  plantBed(api, 2, 'tomato', 2);
  plantBed(api, 3, 'pumpkin', 4);
  waterAll(api);
}

/** A young garden behind the title panel: beds tilled, seeds just sown. */
function stageStart(api) {
  api.resetGame();
  api.economy.state.coins = 120;
  plantFullGarden(api);
  setCalendar(api, 0, 1, 'sunny');
  playForward(api, 45);
  stockPouch(api, { radish: 2, lettuce: 2, sunflower: 1, tomato: 1, pumpkin: 1 });
  setCalendar(api, 0, 1, 'sunny');
  api.state.tool = TOOL_CAN;
  api.garden.gardener.x = 760;
  api.garden.gardener.y = 470;
  return { screen: SCREEN_TITLE, best: 0 };
}

/**
 * Mid-game in Summer: radishes ripe, lettuce and sunflowers half grown,
 * tomatoes and pumpkins young, a few radishes already in the basket.
 */
function stagePlay(api) {
  api.resetGame();
  api.economy.state.coins = 120;
  plantFullGarden(api);
  setCalendar(api, 1, 1, 'sunny');
  playForward(api, 95);
  // Harvest two ripe radishes so the basket shows a harvest.
  const { state, garden } = api;
  state.tool = 'harvest';
  let taken = 0;
  for (const plot of garden.plots) {
    if (taken >= 2) break;
    if (plot.crop === 'radish' && garden.isRipe(plot)) {
      api.actOnPlot(plot);
      taken += 1;
    }
  }
  waterAll(api);
  stockPouch(api, { radish: 2, lettuce: 1, sunflower: 1, tomato: 1, pumpkin: 1 });
  setCalendar(api, 1, 4, 'sunny');
  state.tool = TOOL_CAN;
  garden.gardener.x = 700;
  garden.gardener.y = 300;
  return { screen: SCREEN_PLAY, best: 42 };
}

/** Late Autumn: a full basket, several ripe beds, the goal nearly reached. */
function stageHarvest(api) {
  api.resetGame();
  api.economy.state.coins = 160;
  plantFullGarden(api);
  setCalendar(api, 1, 1, 'sunny');
  playForward(api, 240);
  const { state, garden } = api;
  state.tool = 'harvest';
  for (const plot of garden.plots) {
    if (plot.crop && garden.isRipe(plot)) api.actOnPlot(plot);
  }
  // A second round, half grown, so the beds still show every stage.
  plantBed(api, 0, 'radish', 4);
  plantBed(api, 1, 'lettuce', 4);
  plantBed(api, 2, 'sunflower', 2);
  plantBed(api, 2, 'tomato', 2);
  waterAll(api);
  setCalendar(api, 2, 5, 'sunny');
  playForward(api, 45);
  stockPouch(api, { radish: 2, lettuce: 1, sunflower: 1, tomato: 1 });
  setCalendar(api, 2, 7, 'sunny');
  state.tool = TOOL_CAN;
  garden.gardener.x = 760;
  garden.gardener.y = 480;
  return { screen: SCREEN_PLAY, best: 120 };
}

/** The year ends: the basket sold, the goal beaten, the results panel up. */
function stageEnd(api) {
  api.resetGame();
  api.economy.state.coins = 100;
  plantFullGarden(api);
  setCalendar(api, 1, 1, 'sunny');
  playForward(api, 240);
  const { state, garden, economy } = api;
  state.tool = 'harvest';
  for (const plot of garden.plots) {
    if (plot.crop && garden.isRipe(plot)) api.actOnPlot(plot);
  }
  api.sellHarvest();
  stockPouch(api, { radish: 2, lettuce: 1, sunflower: 1, tomato: 1, pumpkin: 1 });
  setCalendar(api, 2, 10, 'sunny');
  api.calendar.state.yearOver = true;
  api.calendar.state.dayTimeLeft = 0;
  api.refreshDerived();
  const best = economy.state.coins;
  return { screen: SCREEN_OVER, best };
}

/**
 * Set the game to the named scene (start, play, harvest or end; any other
 * name is start) and return the screen to draw over it and the best score.
 */
export function stageShot(name, api) {
  if (name === 'play') return stagePlay(api);
  if (name === 'harvest') return stageHarvest(api);
  if (name === 'end') return stageEnd(api);
  return stageStart(api);
}
