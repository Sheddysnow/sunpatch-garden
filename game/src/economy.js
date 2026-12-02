// The keeper's purse: coins, the seed pouch and the harvest basket. Buying a
// seed spends coins; selling the basket turns the harvest into coins.
import { CROPS, GOAL_COINS, START_COINS, START_SEEDS } from './config.js';
import { cropById } from './garden.js';

export function createEconomy() {
  const state = {
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    basket: {},
    earned: 0,
    harvested: 0,
    sold: 0,
  };

  function reset() {
    state.coins = START_COINS;
    state.seeds = { ...START_SEEDS };
    state.basket = {};
    state.earned = 0;
    state.harvested = 0;
    state.sold = 0;
  }

  function buySeed(cropId) {
    const crop = cropById(cropId);
    if (!crop) return { ok: false, message: 'Pick a seed first.' };
    if (state.coins < crop.cost) return { ok: false, message: `A ${crop.name} seed costs ${crop.cost} coins.` };
    state.coins -= crop.cost;
    state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
    return { ok: true, message: `Bought a ${crop.name} seed.` };
  }

  function addHarvest(cropId) {
    state.basket[cropId] = (state.basket[cropId] ?? 0) + 1;
    state.harvested += 1;
  }

  /** What the basket is worth right now, in coins. */
  function basketValue() {
    let value = 0;
    for (const crop of CROPS) value += (state.basket[crop.id] ?? 0) * crop.sell;
    return value;
  }

  function basketCount() {
    return Object.values(state.basket).reduce((sum, n) => sum + n, 0);
  }

  function sellAll() {
    const value = basketValue();
    if (value <= 0) return { ok: false, message: 'The basket is empty — harvest something first.' };
    const count = basketCount();
    state.coins += value;
    state.earned += value;
    state.sold += count;
    state.basket = {};
    return { ok: true, message: `Sold ${count} crops for ${value} coins!` };
  }

  function goalReached() {
    return state.coins >= GOAL_COINS;
  }

  return { state, reset, buySeed, addHarvest, basketValue, basketCount, sellAll, goalReached };
}
