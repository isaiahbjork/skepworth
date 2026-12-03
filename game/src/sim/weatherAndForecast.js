// Today's weather and tomorrow's forecast, drawn from each season's odds (events can force rain).

import { WEATHERS, SEASON_ODDS } from '../data/tenWeathers.js';
import { MONTHS, monthOf } from '../data/twelveBloomMonths.js';
import { pickWeighted } from './seededRandom.js';

function drawFor(s, abs) {
  const season = MONTHS[monthOf(abs).month].season;
  return pickWeighted(s.rng, SEASON_ODDS[season]);
}

export function startWeather(s) {
  s.weather = { ...WEATHERS[drawFor(s, s.time.abs)] };
  const t = WEATHERS[drawFor(s, s.time.abs + 1)];
  s.tomorrow = { id: t.id, name: t.name, icon: t.icon };
}

// at dawn tomorrow becomes today; a forced weather (a wet week) overrides the draw
export function advanceWeather(s, forced) {
  const id = forced || s.tomorrow.id;
  s.weather = { ...WEATHERS[id] };
  const t = WEATHERS[drawFor(s, s.time.abs + 1)];
  s.tomorrow = { id: t.id, name: t.name, icon: t.icon };
}

export const flightToday = (s) => s.weather.fly * (s.event?.fx?.fly ?? 1);
