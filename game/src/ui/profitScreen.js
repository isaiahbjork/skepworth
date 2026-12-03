import { el } from './numberFormat.js';
export function createProfitScreen(actions) {
  const root = el('div', 'screen off');
  return { el: root, update() {}, open() {} };
}
