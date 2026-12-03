// The slim key bar under the build cards: which keys do what. The same table drives
// keyboardShortcuts.js, so the hints can never drift from what the keys really do.

export const KEY_HINTS = [
  { keys: ['SPACE'], label: 'pause' },
  { keys: ['+', '−'], label: 'speed' },
  { keys: ['U'], label: 'upgrade' },
  { keys: ['O'], label: 'shop floor' },
  { keys: ['L'], label: 'profit ledger' },
  { keys: ['H'], label: 'almanac' },
  { keys: ['ESC'], label: 'cancel' },
];

export function keyHintsHtml(list = KEY_HINTS) {
  return list.map((h) => `<span class="khint">${h.keys.map((k) => `<kbd>${k}</kbd>`).join('')}${h.label}</span>`).join('')
    + '<span class="khint khint-build"><kbd>1</kbd>…<kbd>B</kbd>build</span>';
}
