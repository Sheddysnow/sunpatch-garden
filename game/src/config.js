// Sunpatch Garden: every tuning number, crop, season and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Seconds of play in one garden day. */
export const DAY_SECONDS = 45;
/** Days in each season. */
export const DAYS_PER_SEASON = 10;
/** The year's seasons, in order. */
export const SEASONS = ['Spring', 'Summer', 'Autumn'];
/** Coins the keeper must hold when Autumn ends to win the year. */
export const GOAL_COINS = 150;
/** Coins the keeper starts the year with. */
export const START_COINS = 40;

/** The fixed step the simulation advances in, in seconds. */
export const STEP = 1 / 60;

/**
 * Crops. stageSeconds is the watered seconds each growth stage takes in the
 * crop's favourite season; outside it the crop grows at half speed. A crop
 * whose favourite list holds every season grows full speed all year.
 */
export const CROPS = [
  { id: 'radish', name: 'Radish', cost: 2, sell: 6, stageSeconds: 26, fav: ['Spring', 'Summer', 'Autumn'], leaf: '#3f9e4d', fruit: '#e4574b' },
  { id: 'lettuce', name: 'Lettuce', cost: 4, sell: 10, stageSeconds: 40, fav: ['Spring'], leaf: '#7cc24a', fruit: '#a8d94e' },
  { id: 'sunflower', name: 'Sunflower', cost: 5, sell: 12, stageSeconds: 40, fav: ['Summer'], leaf: '#4d8a3a', fruit: '#f2c94c' },
  { id: 'tomato', name: 'Tomato', cost: 6, sell: 16, stageSeconds: 55, fav: ['Summer'], leaf: '#3e7d32', fruit: '#e0392f' },
  { id: 'pumpkin', name: 'Pumpkin', cost: 10, sell: 30, stageSeconds: 80, fav: ['Autumn'], leaf: '#2f6b2a', fruit: '#ef8b2c' },
];

/** Seeds the keeper starts with, by crop id. */
export const START_SEEDS = { radish: 3, lettuce: 2, sunflower: 2, tomato: 2, pumpkin: 1 };

/** Weather: how fast soil dries, and whether rain waters everything. */
export const WEATHER = {
  sunny: { label: 'Sunny', drain: 1.6, rain: false },
  dry: { label: 'Dry spell', drain: 2.6, rain: false },
  rain: { label: 'Rain', drain: 0, rain: true },
};
/** Chance of each weather when a new day is rolled. */
export const WEATHER_ODDS = [['sunny', 0.5], ['dry', 0.25], ['rain', 0.25]];
/** Chance a tilled empty plot sprouts a weed overnight. */
export const WEED_CHANCE = 0.15;

/** The watering can: how much it holds, and what one watering spends. */
export const CAN = { capacity: 100, perWatering: 20 };

/** The garden: four beds of four plots each. */
export const GARDEN = {
  x: 236, y: 66, width: 1028, height: 596,
  beds: 4, plotsPerBed: 4,
  plotWidth: 110, plotHeight: 140, plotGapX: 16, plotGapY: 16,
  bedGapX: 44, bedGapY: 44,
};
/** The pond the keeper refills the can from. */
export const POND = { x: 1088, y: 560, width: 168, height: 88 };

export const GARDENER = { radius: 20, speed: 280, startX: 700, startY: 600 };

export const PALETTE = {
  backdrop: '#1d3320',
  grass: '#5da244',
  grassDark: '#4c8a38',
  path: '#c9a86a',
  topbar: '#2c4a26',
  panel: '#f7f0d8',
  panelEdge: '#8a6b3f',
  ink: '#2b2118',
  muted: '#6b5b45',
  soilDry: '#8a5f3c',
  soilWet: '#5f3d22',
  soilUntilled: '#6f9e4f',
  bedWood: '#7a5230',
  gold: '#f2c94c',
  water: '#4fc3f7',
  white: '#fffdf5',
  danger: '#c0392b',
  good: '#2e7d32',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'sunpatch-garden.best';
