// The year's calendar: seasons, days and weather. The calendar is the game's
// clock — a day lasts DAY_SECONDS of play, a season is DAYS_PER_SEASON days,
// and the year runs Spring, Summer, Autumn. Weather is rolled each morning and
// decides how fast soil dries and whether rain waters the beds.
import { DAYS_PER_SEASON, DAY_SECONDS, SEASONS, WEATHER_ODDS } from './config.js';

export function createCalendar(random) {
  const state = {
    seasonIndex: 0,
    day: 1,
    dayTimeLeft: DAY_SECONDS,
    weather: 'sunny',
    yearOver: false,
  };

  function season() {
    return SEASONS[state.seasonIndex];
  }

  function rollWeather() {
    const roll = random();
    let acc = 0;
    for (const [name, odds] of WEATHER_ODDS) {
      acc += odds;
      if (roll < acc) return name;
    }
    return 'sunny';
  }

  function reset() {
    state.seasonIndex = 0;
    state.day = 1;
    state.dayTimeLeft = DAY_SECONDS;
    state.weather = 'sunny';
    state.yearOver = false;
  }

  /**
   * Advance the clock by dt seconds. Returns 'day' when a day ended and the
   * calendar rolled on, 'year' when the last day of Autumn ended, else ''.
   */
  function step(dt) {
    if (state.yearOver) return '';
    state.dayTimeLeft -= dt;
    if (state.dayTimeLeft > 0) return '';
    if (state.seasonIndex === SEASONS.length - 1 && state.day === DAYS_PER_SEASON) {
      state.yearOver = true;
      state.dayTimeLeft = 0;
      return 'year';
    }
    state.day += 1;
    if (state.day > DAYS_PER_SEASON) {
      state.day = 1;
      state.seasonIndex += 1;
    }
    state.dayTimeLeft = DAY_SECONDS;
    state.weather = rollWeather();
    return 'day';
  }

  /** Total days played so far, starting at 0 on Spring day 1. */
  function totalDays() {
    return state.seasonIndex * DAYS_PER_SEASON + (state.day - 1);
  }

  return { state, season, reset, step, totalDays };
}
