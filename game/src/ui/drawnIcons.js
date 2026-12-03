// Small hand-drawn SVG icons for goods, weather and HUD controls (no emoji, no image files).
// Every icon is a 24x24 drawing with a dark-brown ink outline so it reads on cream paper when tiny.

const INK = '#3b2414';
const S = `stroke="${INK}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"`;

const CLOUD = 'M6.5 17h11a3.6 3.6 0 0 0 .4-7.2A5.2 5.2 0 0 0 8 8.6 4.2 4.2 0 0 0 6.5 17z';

const DRAW = {
  coin: `<circle cx="12" cy="12" r="9.2" fill="#f5c542" ${S}/><circle cx="12" cy="12" r="6.2" fill="none" stroke="#c98a14" stroke-width="1.3"/>
    <path d="M8.8 14.8h6.4M9.4 12.6h5.2M10.3 10.4h3.4" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>`,
  jar: `<rect x="5" y="3.5" width="14" height="4.6" rx="1.3" fill="#c2412d" ${S}/>
    <path d="M6 8.1h12v10.6a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="#f2b632" ${S}/>
    <rect x="8.6" y="11.6" width="6.8" height="5.2" rx="1" fill="#fbf3e0" stroke="${INK}" stroke-width="1"/>`,
  wax: `<path d="M12 2.6l8.4 4.8v9.4L12 21.4l-8.4-4.6V7.4z" fill="#f8e28c" ${S}/>
    <path d="M12 7.4l4.2 2.4v4.6L12 16.8l-4.2-2.4V9.8z" fill="#f2c13e" stroke="#c98a14" stroke-width="1.1"/>`,
  candle: `<path d="M12 2.2c2.3 2.8 2.6 4.6 0 6.6-2.6-2-2.3-3.8 0-6.6z" fill="#f2862b" ${S}/>
    <rect x="8.6" y="9.6" width="6.8" height="12" rx="1" fill="#fbf3e0" ${S}/>
    <path d="M15.4 12.4c-1 .2-1.2 1.6-.2 2.4" fill="none" stroke="${INK}" stroke-width="1.1"/>`,
  mead: `<rect x="10" y="1.8" width="4" height="3" rx=".6" fill="#d9a441" ${S}/>
    <path d="M10.2 4.8h3.6v3.1l2.6 3v9a2 2 0 0 1-2 2H9.6a2 2 0 0 1-2-2v-9l2.6-3z" fill="#9a4f1f" ${S}/>
    <rect x="8.9" y="13" width="6.2" height="4.4" rx=".8" fill="#f2b632" stroke="${INK}" stroke-width="1"/>`,
  cake: `<path d="M3.6 13h16.8v5.6a2.4 2.4 0 0 1-2.4 2.4H6a2.4 2.4 0 0 1-2.4-2.4z" fill="#d9894f" ${S}/>
    <path d="M3.6 13.2c0-3.6 3.8-5.6 8.4-5.6s8.4 2 8.4 5.6c-1.2 1.4-2 .2-2.8 1.6-.8-1.6-2 .6-3-.4-.9 1.2-2.2.2-3 1.2-.8-1.4-2-.2-2.8-1.4-.9 1-2.2.2-3.2-1z" fill="#f5c542" ${S}/>
    <circle cx="12" cy="6" r="1.8" fill="#c2412d" ${S}/>`,
  sugar: `<path d="M7 7.4C7 5.8 9 5 12 5s5 .8 5 2.4l1.4 11.4a2.2 2.2 0 0 1-2.2 2.4H7.8a2.2 2.2 0 0 1-2.2-2.4z" fill="#ffffff" ${S}/>
    <path d="M9 7.6c2 1 4 1 6 0" fill="none" stroke="#c2412d" stroke-width="1.6"/><path d="M9.5 14h5" stroke="#b9a37c" stroke-width="1.4"/>`,
  tea: `<path d="M4.5 9.5h12v4.6a6 6 0 0 1-12 0z" fill="#7fb6d9" ${S}/>
    <path d="M16.5 11h1.4a2.4 2.4 0 0 1 0 4.8h-2" fill="none" ${S}/>
    <path d="M8 3.6c-1 1.4 1 2 0 3.6M12 3.6c-1 1.4 1 2 0 3.6" fill="none" stroke="#b29070" stroke-width="1.3" stroke-linecap="round"/>`,
  apple: `<path d="M12 8.4c-4-2.6-8 0-7.4 4.8.6 4.8 3.6 8.4 7.4 6.6 3.8 1.8 6.8-1.8 7.4-6.6.6-4.8-3.4-7.4-7.4-4.8z" fill="#d9453a" ${S}/>
    <path d="M12 8.4c0-2.4.8-4 2.4-4.8" fill="none" ${S}/><path d="M13.4 5.6c1.6-1.4 3.6-1 4 0-1.4 1.2-2.8 1.2-4 0z" fill="#3f8f3a" stroke="${INK}" stroke-width="1"/>`,
  cask: `<rect x="4" y="5" width="16" height="14" rx="5" fill="#a8693a" ${S}/>
    <path d="M4.6 9h14.8M4.6 15h14.8" stroke="${INK}" stroke-width="1.3"/><circle cx="12" cy="12" r="1.3" fill="${INK}"/>`,
  bee: `<ellipse cx="9" cy="7.8" rx="3.6" ry="2.6" fill="#ffffff" ${S} transform="rotate(-25 9 7.8)"/>
    <ellipse cx="14.6" cy="7.4" rx="3.6" ry="2.6" fill="#ffffff" ${S} transform="rotate(25 14.6 7.4)"/>
    <ellipse cx="12" cy="14.6" rx="7" ry="5" fill="#f5c542" ${S}/>
    <path d="M10 10.2v8.8M13.6 10.2v8.8" stroke="${INK}" stroke-width="2"/>`,
  star: `<path d="M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill="#f5c542" ${S}/>`,
  starEmpty: `<path d="M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill="#efe2c2" ${S}/>`,
  person: `<circle cx="12" cy="7" r="3.6" fill="#f2c8a0" ${S}/><path d="M4.8 21c.4-4.6 3.4-7.2 7.2-7.2s6.8 2.6 7.2 7.2z" fill="#2f6f9f" ${S}/>`,
  crown: `<path d="M3.6 17.6l-.8-10 5.4 4.4L12 5l3.8 7 5.4-4.4-.8 10z" fill="#f5c542" ${S}/><rect x="3.6" y="17.6" width="16.8" height="3" rx="1" fill="#c2412d" ${S}/>`,
  warn: `<path d="M12 2.8l10 17.6H2z" fill="#f5c542" ${S}/><path d="M12 9v5.4" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17.4" r="1.3" fill="${INK}"/>`,
  alarm: `<circle cx="12" cy="12" r="9.6" fill="#c2412d" ${S}/><path d="M12 6.6v6.6" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="17" r="1.5" fill="#fff"/>`,
  clock: `<circle cx="12" cy="12" r="9" fill="#fbf3e0" ${S}/><path d="M12 6.6V12l3.6 2.2" fill="none" ${S}/>`,
  leaf: `<path d="M5 19C4 10 10 4.6 20 4.4 20 14 14.4 20 5 19z" fill="#5fae4f" ${S}/><path d="M5 19L14 10" stroke="${INK}" stroke-width="1.3"/>`,
  scythe: `<path d="M5 21L15 4" ${S}/><path d="M15 4c3 0 6 2 6.4 5.6C19 7.6 16.4 7 13.6 7.4z" fill="#b9c2c9" ${S}/>`,
  pause: `<rect x="6" y="5" width="4.2" height="14" rx="1" fill="${INK}"/><rect x="13.8" y="5" width="4.2" height="14" rx="1" fill="${INK}"/>`,
  // weather
  sun: `<g stroke="#e7a614" stroke-width="2" stroke-linecap="round"><path d="M12 1.6v3M12 19.4v3M1.6 12h3M19.4 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></g>
    <circle cx="12" cy="12" r="5.2" fill="#f5c542" ${S}/>`,
  heat: `<g stroke="#e0612b" stroke-width="2" stroke-linecap="round"><path d="M12 1.6v3M12 19.4v3M1.6 12h3M19.4 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></g>
    <circle cx="12" cy="12" r="5.6" fill="#f29a3a" ${S}/>`,
  partsun: `<g stroke="#e7a614" stroke-width="1.8" stroke-linecap="round"><path d="M9 1.8v2.4M2.4 8.4h2.4M4.2 3.6l1.6 1.6M13.8 3.6l-1.6 1.6"/></g>
    <circle cx="9" cy="8.6" r="4" fill="#f5c542" ${S}/><path d="${CLOUD}" fill="#ffffff" ${S} transform="translate(1.6 2)"/>`,
  cloud: `<path d="${CLOUD}" fill="#ffffff" ${S} transform="translate(0 1)"/>`,
  rain: `<path d="${CLOUD}" fill="#dfe8ef" ${S} transform="translate(0 -2.6)"/>
    <path d="M8 17.4l-1.2 3M12 17.4l-1.2 3M16 17.4l-1.2 3" stroke="#2f6f9f" stroke-width="2" stroke-linecap="round"/>`,
  storm: `<path d="${CLOUD}" fill="#9aa7b4" ${S} transform="translate(0 -2.6)"/>
    <path d="M12.6 14l-3 4.4h3l-1.6 4.4" fill="none" stroke="#e7a614" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`,
  snow: `<path d="${CLOUD}" fill="#ffffff" ${S} transform="translate(0 -2.6)"/>
    <g fill="#2f6f9f"><circle cx="8" cy="18.6" r="1.3"/><circle cx="12" cy="20.4" r="1.3"/><circle cx="16" cy="18.6" r="1.3"/></g>`,
  frost: `<g stroke="#2f6f9f" stroke-width="1.9" stroke-linecap="round"><path d="M12 2.6v18.8M3.9 7.3l16.2 9.4M3.9 16.7l16.2-9.4"/>
    <path d="M9.6 4.4L12 6.6l2.4-2.2M9.6 19.6L12 17.4l2.4 2.2"/></g>`,
  wind: `<g fill="none" stroke="#2f6f9f" stroke-width="2" stroke-linecap="round"><path d="M3 9h11.4a2.8 2.8 0 1 0-2.8-2.8"/><path d="M3 13.6h15a2.8 2.8 0 1 1-2.8 2.8"/><path d="M3 18h7"/></g>`,
  fog: `<g stroke="#8a9aa8" stroke-width="2.2" stroke-linecap="round"><path d="M4 8h16M3 12h14M6 16h15M4 20h11"/></g>`,
  // shop-floor moods
  happy: `<circle cx="12" cy="12" r="9.4" fill="#f5c542" ${S}/><circle cx="9" cy="10" r="1.2" fill="${INK}"/><circle cx="15" cy="10" r="1.2" fill="${INK}"/>
    <path d="M7.8 13.6c2.2 3 6.2 3 8.4 0" fill="none" ${S}/>`,
  meh: `<circle cx="12" cy="12" r="9.4" fill="#f2d98a" ${S}/><circle cx="9" cy="10" r="1.2" fill="${INK}"/><circle cx="15" cy="10" r="1.2" fill="${INK}"/>
    <path d="M8.4 15.2h7.2" ${S}/>`,
  cross: `<circle cx="12" cy="12" r="9.4" fill="#f0a08e" ${S}/><path d="M7.6 8.6l2.6 1.2M16.4 8.6l-2.6 1.2" ${S}/><circle cx="9.4" cy="11.4" r="1.1" fill="${INK}"/><circle cx="14.6" cy="11.4" r="1.1" fill="${INK}"/>
    <path d="M8 17c2.2-2.6 5.8-2.6 8 0" fill="none" ${S}/>`,
};

const WEATHER_ALIAS = {
  clear: 'sun', sunny: 'sun', bright: 'sun', fine: 'sun', hot: 'heat', heatwave: 'heat', drought: 'heat',
  overcast: 'cloud', grey: 'cloud', cloudy: 'cloud', showers: 'rain', drizzle: 'rain', wet: 'rain', downpour: 'rain',
  thunder: 'storm', gale: 'wind', windy: 'wind', blizzard: 'snow', mist: 'fog', haze: 'fog', partly: 'partsun', sunshowers: 'partsun',
};

export function icon(name, cls = 'ico') {
  const key = DRAW[name] ? name : WEATHER_ALIAS[name] || 'coin';
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${DRAW[key]}</svg>`;
}

export function weatherIcon(w, cls = 'ico') {
  if (!w) return icon('sun', cls);
  const name = w.icon || w.id || 'sun';
  if (DRAW[name] || WEATHER_ALIAS[name]) return icon(name, cls);
  if ((w.snow || 0) > 0.3) return icon('snow', cls);
  if ((w.rain || 0) > 0.3) return icon('rain', cls);
  if ((w.wind || 0) > 0.5) return icon('wind', cls);
  return icon('sun', cls);
}

// goods in the order the strip and the ledgers list them
export const GOODS = [
  { id: 'jars', name: 'Honey jars', short: 'Jars', icon: 'jar' },
  { id: 'wax', name: 'Beeswax', short: 'Wax', icon: 'wax' },
  { id: 'candles', name: 'Candles', short: 'Candles', icon: 'candle' },
  { id: 'mead', name: 'Mead', short: 'Mead', icon: 'mead' },
  { id: 'cakes', name: 'Honey cakes', short: 'Cakes', icon: 'cake' },
  { id: 'sugar', name: 'Sugar', short: 'Sugar', icon: 'sugar' },
  { id: 'tea', name: 'Honey tea', short: 'Tea', icon: 'tea' },
  { id: 'apples', name: 'Apples', short: 'Apples', icon: 'apple' },
];

export const goodIcon = (id, cls) => icon((GOODS.find((g) => g.id === id) || { icon: 'coin' }).icon, cls);
export const goodName = (id) => (GOODS.find((g) => g.id === id) || { name: id }).name;

// five stars, half stars allowed (rating 0..5)
export function starRow(rating, cls = 'ico star') {
  let out = '';
  for (let i = 0; i < 5; i++) {
    const f = Math.max(0, Math.min(1, rating - i));
    out += f >= 0.75 ? icon('star', cls) : f >= 0.25 ? icon('star', cls + ' half') : icon('starEmpty', cls);
  }
  return out;
}

export function moodFace(mood, cls = 'ico') {
  return icon(mood > 0.25 ? 'happy' : mood < -0.25 ? 'cross' : 'meh', cls);
}
