import { el } from './numberFormat.js';
export function createShopFloorView(actions) {
  const root = el('div', 'screen off');
  return { el: root, update() {}, open() {} };
}
