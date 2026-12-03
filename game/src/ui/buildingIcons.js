// One tiny drawn silhouette per building type for the build bar, inspector and almanac.
// Each is a 24x24 SVG in the same ink as drawnIcons.js and echoes the 3D model's outline.

const INK = '#3b2414';
const S = `stroke="${INK}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"`;
const GROUND = (c = '#7fbf5a') => `<ellipse cx="12" cy="19.6" rx="10.4" ry="2.8" fill="${c}" ${S}/>`;

const DRAW = {
  clover: `${GROUND('#6fb453')}
    <g ${S}><circle cx="6.6" cy="16" r="2.4" fill="#ffffff"/><circle cx="11.6" cy="14.4" r="2.6" fill="#f4b8cf"/>
    <circle cx="16.8" cy="16.2" r="2.4" fill="#ffffff"/><circle cx="9.4" cy="18.4" r="1.9" fill="#f4b8cf"/><circle cx="14.6" cy="18.6" r="1.9" fill="#ffffff"/></g>`,
  lavender: `${GROUND('#8fbf6a')}
    <g ${S} fill="#9b7fd1"><rect x="2.8" y="12" width="4.4" height="8" rx="2.2"/><rect x="9.8" y="10.4" width="4.4" height="9.6" rx="2.2"/>
    <rect x="16.8" y="12" width="4.4" height="8" rx="2.2"/></g>`,
  heather: `${GROUND('#8aa65a')}
    <g ${S}><path d="M2 19.4c.4-5 3.4-7.4 6-7.4s4.6 2.6 5 7.4z" fill="#c9579a"/><path d="M10 19.6c.4-6 3.6-9 6.6-9s5.2 3 5.4 9z" fill="#de7ab4"/></g>`,
  orchard: `${GROUND('#7fbf5a')}
    <path d="M11 19.4v-6.4M13 19.4v-6.4" ${S}/><rect x="10.6" y="12.2" width="2.8" height="7.4" fill="#8a5a36" ${S}/>
    <circle cx="12" cy="8.6" r="6.6" fill="#f6c6d8" ${S}/><g fill="#ffffff"><circle cx="9.4" cy="7.2" r="1.2"/><circle cx="14.2" cy="9.6" r="1.2"/><circle cx="11.6" cy="5" r="1"/></g>`,
  sunflower: `${GROUND('#7fbf5a')}
    <path d="M12 19.6V9.8" stroke="#3f8f3a" stroke-width="2"/><path d="M12 15.6c-2.4-.2-3.6-1.6-3.8-3 1.8 0 3.4.8 3.8 3z" fill="#5fae4f" ${S}/>
    <circle cx="12" cy="7.2" r="5.6" fill="#f3c22c" ${S}/><circle cx="12" cy="7.2" r="2.6" fill="#7a4a1e" ${S}/>`,
  wildflower: `${GROUND('#86c060')}
    <g stroke="#3f8f3a" stroke-width="1.4"><path d="M5 19V12M9 19V9.6M13 19V11M17 19V9M20 19v-5"/></g>
    <g ${S}><circle cx="5" cy="11" r="1.9" fill="#e2453a"/><circle cx="9" cy="8.4" r="1.9" fill="#4f7cdf"/><circle cx="13" cy="10" r="1.9" fill="#ffffff"/>
    <circle cx="17" cy="7.8" r="1.9" fill="#f3c22c"/><circle cx="20" cy="13" r="1.7" fill="#e98a5d"/></g>`,
  skep: `<rect x="3.4" y="17.6" width="17.2" height="2.6" rx=".8" fill="#9a6b4a" ${S}/>
    <path d="M4.6 17.6C4.6 9 8 4.4 12 4.4S19.4 9 19.4 17.6z" fill="#e3b45a" ${S}/>
    <path d="M5.4 14h13.2M6.6 10.6h10.8M8.6 7.4h6.8" stroke="#b07a2a" stroke-width="1.2"/>
    <path d="M10.2 17.6a1.8 1.8 0 0 1 3.6 0z" fill="${INK}"/>`,
  boxhive: `<path d="M6 20.6v1.6M18 20.6v1.6" ${S}/><rect x="4.4" y="3.6" width="15.2" height="2.6" rx=".6" fill="#f2efe6" ${S}/>
    <rect x="5" y="6.2" width="14" height="4.6" fill="#8cc7c0" ${S}/><rect x="5" y="10.8" width="14" height="4.6" fill="#f2b6a6" ${S}/>
    <rect x="5" y="15.4" width="14" height="5.2" fill="#f5d77a" ${S}/><rect x="9.4" y="18.6" width="5.2" height="1.2" fill="${INK}"/>`,
  tallhive: `<path d="M5.4 7.4L12 1.8l6.6 5.6z" fill="#c26b3a" ${S}/>
    <rect x="7" y="7.4" width="10" height="3.6" fill="#c98a5a" ${S}/><rect x="7" y="11" width="10" height="3.6" fill="#e0b07a" ${S}/>
    <rect x="7" y="14.6" width="10" height="3.6" fill="#c98a5a" ${S}/><rect x="7" y="18.2" width="10" height="3.6" fill="#e0b07a" ${S}/>
    <rect x="10.4" y="20.4" width="3.2" height=".9" fill="${INK}"/>`,
  honeyhouse: `<path d="M2.6 10.4L12 3.2l9.4 7.2z" fill="#b5532f" ${S}/><rect x="4" y="10.4" width="16" height="10.4" fill="#e0b05a" ${S}/>
    <path d="M8.4 20.8v-6.6h7.2v6.6M12 14.2v6.6" fill="#8a5a36" ${S}/>
    <path d="M10.4 7.6h3.2v1.6c0 1.2-1.6 1.2-1.6 2.4 0-1.2-1.6-1.2-1.6-2.4z" fill="#f2b632" ${S}/>`,
  chandlery: `<rect x="13.4" y="1.4" width="2.6" height="5.4" fill="#fbf3e0" ${S}/><path d="M14.7 0.4c.9 1 .9 1.6 0 2.2-.9-.6-.9-1.2 0-2.2z" fill="#f2862b"/>
    <path d="M6 9.4L12 4.2l6 5.2z" fill="#6d7f9a" ${S}/><rect x="7" y="9.4" width="10" height="11.4" fill="#f2e3c2" ${S}/>
    <rect x="10.2" y="15.2" width="3.6" height="5.6" fill="#8a5a36" ${S}/><rect x="9.6" y="11" width="4.8" height="2.6" fill="#7fb6d9" ${S}/>
    <path d="M18.4 12.6h4M19.4 12.6v4M21.4 12.6v4" stroke="${INK}" stroke-width="1.2"/>`,
  meadery: `<path d="M1.8 20.8C2.4 12.6 6.6 8 12 8s9.6 4.6 10.2 12.8z" fill="#9aa66a" ${S}/>
    <path d="M7.6 20.8v-4.6a4.4 4.4 0 0 1 8.8 0v4.6z" fill="#b8b0a0" ${S}/><path d="M9.6 20.8v-4a2.4 2.4 0 0 1 4.8 0v4z" fill="#5a3b24" ${S}/>
    <rect x="17.4" y="16.2" width="5" height="4.6" rx="1.6" fill="#a8693a" ${S}/>`,
  bakehouse: `<rect x="15.4" y="3.6" width="3" height="7" fill="#c2412d" ${S}/><circle cx="17.6" cy="2.2" r="1.4" fill="#ffffff" stroke="#b9a37c" stroke-width="1"/>
    <path d="M2.8 20.8C2.8 12.4 7 8.4 12 8.4s9.2 4 9.2 12.4z" fill="#d77a4a" ${S}/>
    <path d="M8.4 20.8v-3.6a3.6 3.6 0 0 1 7.2 0v3.6z" fill="#3b2414"/><path d="M9.8 20.8v-2.6a2.2 2.2 0 0 1 4.4 0v2.6z" fill="#f2862b"/>`,
  stall: `<path d="M5 12v8.8M19 12v8.8" ${S}/><rect x="4" y="15.4" width="16" height="3" fill="#a8693a" ${S}/>
    <path d="M2.4 12l2-6.6h15.2l2 6.6z" fill="#f2b632" ${S}/><path d="M7.6 5.4L6.8 12M12 5.4V12M16.4 5.4l.8 6.6" stroke="#ffffff" stroke-width="2"/>
    <path d="M2.4 12l2-6.6h15.2l2 6.6z" fill="none" ${S}/>
    <g ${S} fill="#f2b632"><rect x="8.6" y="12.6" width="2.6" height="2.8" rx=".6"/><rect x="12.8" y="12.6" width="2.6" height="2.8" rx=".6"/></g>`,
  tearoom: `<path d="M3 11L12 4l9 7z" fill="#d06a4a" ${S}/><rect x="4.4" y="11" width="15.2" height="9.8" fill="#fbf3e0" ${S}/>
    <path d="M6.6 20.8v-6.4h5v6.4z" fill="#7fb6d9" ${S}/><path d="M6.6 14.4l-1.2-1.4h7.4l-1.2 1.4" fill="#ffffff" ${S}/>
    <rect x="14" y="14.6" width="3.4" height="6.2" fill="#3f8f3a" ${S}/>`,
  markethall: `<path d="M1.8 10L12 4.4 22.2 10z" fill="#c4513f" ${S}/><circle cx="12" cy="7.6" r="1.6" fill="#fbf3e0" ${S}/>
    <rect x="2.8" y="10" width="18.4" height="2.4" fill="#f2e3c2" ${S}/>
    <path d="M4.4 12.4v8.4M9.4 12.4v8.4M14.6 12.4v8.4M19.6 12.4v8.4" stroke="${INK}" stroke-width="1.7"/>
    <path d="M3.4 13.4l2.4 2 2.4-2 2.4 2 2.4-2 2.4 2 2.4-2 2.4 2" fill="none" stroke="#e2453a" stroke-width="1.2"/>
    <path d="M2 20.8h20" ${S}/>`,
  wasptrap: `<path d="M8 21L10 9.6M16 21l-2-11.4M8.8 16.4h6.4" ${S}/><rect x="8" y="6.2" width="8" height="3.4" fill="#a8693a" ${S}/>
    <path d="M7.2 6.2L12 2.6l4.8 3.6z" fill="#7a5a3a" ${S}/><path d="M16 3v-2.4" ${S}/><path d="M16 .8l4.6 1.4L16 3.6z" fill="#d6453a" ${S}/>
    <path d="M17.6 12.6c2.4 0 4 1.6 4 3.6s-1.6 3.6-4 3.6" fill="none" stroke="#8a9aa8" stroke-width="1.2" stroke-dasharray="1.2 1"/>`,
  coachstop: `<path d="M4 21V8.6" ${S}/><rect x="1.6" y="5.6" width="6" height="3.4" rx=".6" fill="#f2b632" ${S}/>
    <rect x="8.2" y="9.4" width="13.6" height="8.4" rx="1.6" fill="#5c7f5a" ${S}/><rect x="10" y="11" width="3.6" height="3" fill="#cfe6f2" ${S}/>
    <rect x="15.6" y="11" width="3.6" height="3" fill="#cfe6f2" ${S}/>
    <circle cx="11.4" cy="19" r="2" fill="#a8693a" ${S}/><circle cx="18.6" cy="19" r="2" fill="#a8693a" ${S}/>`,
};

export function buildingIcon(type, cls = 'bico') {
  const body = DRAW[type] || DRAW.stall;
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
}

// short labels that fit a build-bar card; the full name shows in the inspector and almanac
export const SHORT_NAME = {
  clover: 'Clover', lavender: 'Lavender', heather: 'Heather', orchard: 'Orchard', sunflower: 'Sunflower',
  wildflower: 'Wildflower', skep: 'Skep', boxhive: 'Box Hive', tallhive: 'Tall Hive', honeyhouse: 'Honeyhouse',
  chandlery: 'Chandlery', meadery: 'Meadery', bakehouse: 'Bakehouse', stall: 'Stall', tearoom: 'Tea Room',
  markethall: 'Market', wasptrap: 'Wasp Post', coachstop: 'Coach Stop',
};
