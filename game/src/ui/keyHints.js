// The key hints at the right end of the line under the build cards: the few keys worth learning
// first. keyboardShortcuts.js handles these and the rest (+/- speed, U upgrade, Esc, building keys).

export const KEY_HINTS = [
  { keys: ['SPACE'], label: 'pause' },
  { keys: ['L'], label: 'ledger' },
  { keys: ['O'], label: 'floor' },
  { keys: ['H'], label: 'almanac' },
];

export function keyHintsHtml(list = KEY_HINTS) {
  return list.map((h) => `<span class="khint">${h.keys.map((k) => `<kbd>${k}</kbd>`).join('')}${h.label}</span>`).join('');
}
