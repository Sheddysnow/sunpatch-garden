// The garden itself: beds and plots, tilling, sowing, watering, growth, weeds
// and harvest. No drawing and no browser in it — the renderer reads this state
// and paints it. Tools act through applyTool(plot, tool, ...) and answer with
// what happened, so the caller can play a sound and show a toast.
import { CROPS, GARDEN, POND, WEATHER, WEED_CHANCE } from './config.js';

export const TOOL_HOE = 'hoe';
export const TOOL_SEED = 'seed';
export const TOOL_CAN = 'can';
export const TOOL_HARVEST = 'harvest';

export const RESULT_OK = 'ok';
export const RESULT_NOOP = 'noop';
export const RESULT_FAIL = 'fail';

export function cropById(id) {
  return CROPS.find((crop) => crop.id === id) ?? null;
}

/** Plot rectangles, laid out in beds across the garden area. */
export function plotRects() {
  const rects = [];
  const bedWidth = GARDEN.plotsPerBed * GARDEN.plotWidth + (GARDEN.plotsPerBed - 1) * GARDEN.plotGapX;
  const bedHeight = GARDEN.plotHeight;
  const bedsPerRow = 2;
  for (let bed = 0; bed < GARDEN.beds; bed += 1) {
    const col = bed % bedsPerRow;
    const row = Math.floor(bed / bedsPerRow);
    const bedX = GARDEN.x + col * (bedWidth + GARDEN.bedGapX);
    const bedY = GARDEN.y + 26 + row * (bedHeight + GARDEN.bedGapY + 30);
    for (let plot = 0; plot < GARDEN.plotsPerBed; plot += 1) {
      rects.push({
        bed,
        plot,
        x: bedX + plot * (GARDEN.plotWidth + GARDEN.plotGapX),
        y: bedY,
        width: GARDEN.plotWidth,
        height: GARDEN.plotHeight,
      });
    }
  }
  return rects;
}

/** Growth stage of a plot: 0 seed, 1 sprout, 2 growing, 3 ripe, or -1 with no crop. */
export function stageOfPlot(plot) {
  if (!plot.crop) return -1;
  const crop = cropById(plot.crop);
  const stage = Math.floor(plot.growth / crop.stageSeconds);
  return Math.min(3, stage);
}

export function createGarden(random) {
  const rects = plotRects();
  const plots = rects.map((rect) => ({
    ...rect,
    tilled: false,
    crop: null,
    growth: 0,
    moisture: 0,
    weed: false,
  }));
  const gardener = { x: 700, y: 600 };

  function reset() {
    for (const plot of plots) {
      plot.tilled = false;
      plot.crop = null;
      plot.growth = 0;
      plot.moisture = 0;
      plot.weed = false;
    }
    gardener.x = 700;
    gardener.y = 600;
  }

  function plotAt(x, y) {
    for (const plot of plots) {
      if (x >= plot.x && x < plot.x + plot.width && y >= plot.y && y < plot.y + plot.height) return plot;
    }
    return null;
  }

  function isRipe(plot) {
    return plot.crop !== null && stageOfPlot(plot) >= 3;
  }

  function growthSpeed(plot, season) {
    if (!plot.crop || plot.moisture <= 0) return 0;
    const crop = cropById(plot.crop);
    return crop.fav.includes(season) ? 1 : 0.5;
  }

  /**
   * Use a tool on a plot. `seeds` is the seed pouch ({id: count}) and `can`
   * the watering can's water level; both are changed in place on success.
   * Returns {result, message} — ok with a message when something changed,
   * noop when the tool did nothing here, fail when it could not be used.
   */
  function applyTool(plot, tool, seedId, seeds, can, canPerWatering) {
    if (tool === TOOL_HOE) {
      if (plot.weed) {
        plot.weed = false;
        return { result: RESULT_OK, message: 'Weed cleared.' };
      }
      if (plot.crop) return { result: RESULT_NOOP, message: 'A crop grows here — hoe an empty plot.' };
      if (plot.tilled) return { result: RESULT_NOOP, message: 'Already tilled.' };
      plot.tilled = true;
      return { result: RESULT_OK, message: 'Soil tilled.' };
    }
    if (tool === TOOL_SEED) {
      const crop = cropById(seedId);
      if (!crop) return { result: RESULT_FAIL, message: 'Pick a seed first.' };
      if (!plot.tilled) return { result: RESULT_NOOP, message: 'Till the soil with the hoe first.' };
      if (plot.crop) return { result: RESULT_NOOP, message: 'Already planted.' };
      if (plot.weed) return { result: RESULT_NOOP, message: 'Clear the weed first.' };
      if ((seeds[seedId] ?? 0) <= 0) return { result: RESULT_FAIL, message: `No ${crop.name} seeds left — buy more.` };
      seeds[seedId] -= 1;
      plot.crop = seedId;
      plot.growth = 0;
      plot.moisture = Math.max(plot.moisture, 30);
      return { result: RESULT_OK, message: `${crop.name} sown.` };
    }
    if (tool === TOOL_CAN) {
      if (!plot.tilled && !plot.crop) return { result: RESULT_NOOP, message: 'Nothing to water here.' };
      if (can.level < canPerWatering) return { result: RESULT_FAIL, message: 'The can is empty — refill at the pond.' };
      if (plot.moisture >= 100) return { result: RESULT_NOOP, message: 'Already soaked.' };
      can.level -= canPerWatering;
      plot.moisture = 100;
      return { result: RESULT_OK, message: 'Watered.' };
    }
    if (tool === TOOL_HARVEST) {
      if (!plot.crop) return { result: RESULT_NOOP, message: 'Nothing grows here.' };
      if (!isRipe(plot)) return { result: RESULT_NOOP, message: 'Not ripe yet — keep watering.' };
      const crop = cropById(plot.crop);
      plot.crop = null;
      plot.growth = 0;
      plot.moisture = Math.max(0, plot.moisture - 20);
      return { result: RESULT_OK, message: `${crop.name} harvested!`, crop: crop.id };
    }
    return { result: RESULT_FAIL, message: 'Unknown tool.' };
  }

  /** One fixed step: dry the soil, grow watered crops, rain soaks the beds. */
  function step(dt, season, weather) {
    const drain = WEATHER[weather].drain;
    for (const plot of plots) {
      if (WEATHER[weather].rain) plot.moisture = 100;
      else if (plot.moisture > 0) plot.moisture = Math.max(0, plot.moisture - drain * dt);
      if (plot.crop) plot.growth += growthSpeed(plot, season) * dt;
    }
  }

  /** Overnight: weeds sprout on tilled empty plots, rain soaks the beds. */
  function overnight(weather) {
    let weeds = 0;
    for (const plot of plots) {
      if (WEATHER[weather].rain) plot.moisture = 100;
      if (plot.tilled && !plot.crop && !plot.weed && random() < WEED_CHANCE) {
        plot.weed = true;
        weeds += 1;
      }
    }
    return weeds;
  }

  function counts() {
    let planted = 0;
    let ripe = 0;
    let tilled = 0;
    for (const plot of plots) {
      if (plot.tilled) tilled += 1;
      if (plot.crop) {
        planted += 1;
        if (isRipe(plot)) ripe += 1;
      }
    }
    return { planted, ripe, tilled, total: plots.length };
  }

  return { plots, gardener, reset, plotAt, stageOf: stageOfPlot, isRipe, applyTool, step, overnight, counts, pond: POND };
}
