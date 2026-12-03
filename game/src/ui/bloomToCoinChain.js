// The loop the whole village runs on, as one row of linked chips with today's live numbers:
// BLOOM → HIVES → HONEY HOUSE → WORKS → SHOPS → COIN, and the coin goes back into bloom (state.chain).
// Counts of goods are drawn with their icons ("30 cakes" -> 30 + a little cake) to keep the row short.

import { goodIcon, icon } from './drawnIcons.js';
import { esc } from './numberFormat.js';

const WORD_TO_GOOD = { jar: 'jars', jars: 'jars', cake: 'cakes', cakes: 'cakes', candle: 'candles', candles: 'candles', mead: 'mead', tea: 'tea', apples: 'apples' };

// "30 cakes · 22 candles · 15 mead" -> <b>30</b>[cake] <b>22</b>[candle] <b>15</b>[mead]
function valueHtml(key, value) {
  let text = String(value ?? '');
  if (key === 'coin') {
    const n = Number(text.replace(/[^\d.-]/g, ''));
    return `${icon('coin', 'ico chain-coin')}<b>${Number.isFinite(n) ? (n >= 0 ? '+' : '−') + Math.abs(Math.round(n)).toLocaleString('en-US') : esc(text)}</b>`;
  }
  text = esc(text).replace(/\s*·\s*/g, ' ');
  return text.replace(/(\d[\d,]*)\s+(jars?|cakes?|candles?|mead|tea|apples)\b/gi,
    (_, n, w) => `<b>${n}</b>${goodIcon(WORD_TO_GOOD[w.toLowerCase()] || 'jars', 'ico chain-good')}`)
    .replace(/^(\d[\d,/]*)/, '<b>$1</b>');
}

export function chainHtml(chain) {
  if (!chain?.length) return '';
  const chips = chain.map((c) => `<span class="chain-chip chain-${esc(c.key)}"><small>${esc(c.label)}</small><span>${valueHtml(c.key, c.value)}</span></span>`);
  return chips.join('<i class="chain-arrow">→</i>') + '<i class="chain-loop" title="coin buys more bloom">↺</i>';
}
