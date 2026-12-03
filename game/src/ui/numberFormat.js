// Number and text formatting shared by every HUD panel: coins with thousands commas, signed deltas,
// kilograms, percentages and the clock. Kept here so every panel prints money the same way.

export function coins(n) {
  const v = Math.round(Number(n) || 0);
  return Math.abs(v).toLocaleString('en-US').replace(/^/, v < 0 ? '−' : '');
}

export function signed(n) {
  const v = Math.round(Number(n) || 0);
  if (v === 0) return '±0';
  return (v > 0 ? '+' : '−') + Math.abs(v).toLocaleString('en-US');
}

export function kg(n, digits = 0) {
  const v = Number(n) || 0;
  return `${v.toFixed(digits)} kg`;
}

export function pct(n) {
  return `${Math.round((Number(n) || 0) * 100)}%`;
}

export function clock(hour) {
  const h = Math.floor(hour || 0);
  const m = Math.floor(((hour || 0) - h) * 60 / 10) * 10;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function tone(n) {
  return n > 0 ? 'good' : n < 0 ? 'bad' : 'info';
}

// escape text we put into innerHTML (names come from catalogs and the sim)
export function esc(s) {
  return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// set textContent only when it changes, so the DOM is not rewritten every frame
export function setText(el, text) {
  const t = String(text);
  if (el.textContent !== t) el.textContent = t;
}

export function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
}
