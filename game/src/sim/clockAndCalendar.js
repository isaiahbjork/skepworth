// The village clock: days run 06:00 to 20:00, four days a month, twelve bee-months a year.

import { MONTHS, monthOf, DAYS_PER_MONTH, YEARS } from '../data/twelveBloomMonths.js';

export const DAY_START = 6;
export const DAY_END = 20;
export const LAST_DAY = YEARS * 12 * DAYS_PER_MONTH;

export function syncCalendar(s) {
  const { year, month, dayOfMonth } = monthOf(s.time.abs);
  Object.assign(s.time, { year, month, dayOfMonth, monthName: MONTHS[month].name, season: MONTHS[month].season });
  // days until the first winter month: the deadline every hive's stores are measured against
  const frostMonth = 9;
  const monthsAway = (frostMonth - month + 12) % 12;
  s.time.frostIn = monthsAway === 0 ? 0 : monthsAway * 4 - (dayOfMonth - 1);
}

// daylight for the renderer: a soft dawn, full day, and a long golden dusk
export function lightAt(hour) {
  if (hour < 7.5) return 0.6 + 0.4 * ((hour - DAY_START) / 1.5);
  if (hour > 17.5) return Math.max(0.42, 1 - 0.58 * ((hour - 17.5) / 2.5));
  return 1;
}

export const isWinter = (s) => s.time.season === 'winter';
export const isMonthEnd = (s) => s.time.dayOfMonth === DAYS_PER_MONTH;

export function clockLabel(s) {
  const h = Math.floor(s.time.hour);
  const m = Math.floor((s.time.hour - h) * 60 / 10) * 10;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
