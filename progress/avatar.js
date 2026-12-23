// Small drawings for the contributor page: a dressed avatar, name emblems, medals and the help icons.
// Every string here is fixed. Looks arrive as item names and are matched against these tables, never inserted.
const skin = '#e2b48c', dark = '#1a1a1a'
const tops = {
  '': '<path d="M8 48c0-12 8-17 16-17s16 5 16 17z" fill="#ece7d8"/>',
  'top-floral': '<path d="M8 48c0-12 8-17 16-17s16 5 16 17z" fill="#2f7f86"/><g fill="#ffb0c4"><circle cx="15" cy="40" r="1.6"/><circle cx="24" cy="44" r="1.6"/><circle cx="32" cy="39" r="1.6"/><circle cx="20" cy="36" r="1.2"/><circle cx="29" cy="45" r="1.2"/></g>',
  'top-jacket': '<path d="M8 48c0-12 8-17 16-17s16 5 16 17z" fill="#b3261e"/><path d="M24 32v16" stroke="#ffcf4a" stroke-width="1.2"/><g fill="#ffcf4a"><circle cx="24" cy="36" r="1.1"/><circle cx="24" cy="41" r="1.1"/><circle cx="24" cy="46" r="1.1"/></g>',
  'top-postman': '<path d="M8 48c0-12 8-17 16-17s16 5 16 17z" fill="#3f6b3a"/><path d="M19 32l5 5 5-5" fill="none" stroke="#dfe8d2" stroke-width="1.4"/><rect x="28" y="39" width="6" height="5" rx="1" fill="#2e5230"/>',
}
const hats = {
  'hat-rattan': '<path d="M7 14L24 3l17 11q-17 5-34 0z" fill="#d9b36a" stroke="#8a6a2f" stroke-width="1"/>',
  'hat-cap': '<path d="M15 14c0-9 18-9 18 0z" fill="#4a5560"/><path d="M14 13.5h21q2 3-3 3H14z" fill="#333c45"/>',
}
const held = {
  'held-thermos': '<rect x="36" y="31" width="7" height="14" rx="2" fill="#c0392b"/><rect x="37" y="28" width="5" height="4" rx="1" fill="#e6e6e6"/><path d="M43 34q4 3 0 7" fill="none" stroke="#e6e6e6" stroke-width="1.3"/>',
  'held-fan': '<path d="M32 42a8 8 0 0116 0z" fill="#f3e2b3" stroke="#a9843d" stroke-width="1"/><path d="M40 42l-5-5m5 5v-7m0 7l5-5" stroke="#a9843d" stroke-width=".8"/>',
  'held-cage': '<path d="M34 45V37a6 6 0 0112 0v8z" fill="none" stroke="#d9b36a" stroke-width="1.2"/><path d="M37 45V34m3 11V32m3 13V34M34 45h12" stroke="#d9b36a" stroke-width=".9"/><circle cx="40" cy="41" r="1.8" fill="#ffcf4a"/>',
}
const emblems = {
  'emblem-lantern': '<ellipse cx="12" cy="12" rx="7" ry="6.5" fill="#d92b21"/><path d="M8 5.5h8M8 18.5h8" stroke="#ffcf4a" stroke-width="2"/><path d="M12 19v4M9 7q-2 5 0 10M15 7q2 5 0 10" stroke="#ffcf4a" stroke-width="1" fill="none"/>',
  'emblem-teapot': '<ellipse cx="11" cy="14" rx="6.5" ry="5.5" fill="#b0623a"/><path d="M17 12l5-3M5 12q-4 2 0 5" stroke="#b0623a" stroke-width="2" fill="none"/><path d="M7 8.5h8" stroke="#7b4126" stroke-width="2"/><circle cx="11" cy="6.5" r="1.3" fill="#7b4126"/>',
  'emblem-mahjong': '<rect x="5" y="2" width="14" height="20" rx="2.5" fill="#f6f0df" stroke="#3d7a52" stroke-width="1.5"/><path d="M12 5v14M8 9h8v5H8z" stroke="#d92b21" stroke-width="1.8" fill="none"/>',
  'emblem-goldfish': '<ellipse cx="10" cy="12" rx="6.5" ry="4.5" fill="#ff8a2b"/><path d="M15 12l7-5v10z" fill="#ffb469"/><circle cx="7" cy="11" r="1" fill="#1a1a1a"/><path d="M10 8q2-3 4 0" fill="#ffb469"/>',
  'emblem-kite': '<path d="M12 2l7 8-7 10-7-10z" fill="#3fb7c9"/><path d="M12 2v18M5 10h14" stroke="#f6f0df" stroke-width="1"/><path d="M12 20q-3 1-1 3" stroke="#ffcf4a" stroke-width="1.2" fill="none"/>',
  'emblem-dragon': '<path d="M3 16q4-9 8-3t8-5" fill="none" stroke="#ff4fa3" stroke-width="2.6" stroke-linecap="round"/><path d="M19 8l3-3m-3 3l3 1" stroke="#ff4fa3" stroke-width="1.6" stroke-linecap="round"/><circle cx="18.5" cy="7.5" r="1" fill="#ffe36b"/><path d="M6 13l-1-3m5 1l1-3m3 5l2-2" stroke="#ffe36b" stroke-width="1.2" stroke-linecap="round"/>',
}
const pick = (table, name) => Object.hasOwn(table, name || '') ? table[name || ''] : ''
export const readLook = text => { try { return (typeof text === 'string' ? JSON.parse(text) : text) || {} } catch { return {} } }

export function avatar(look = {}, size = 40) {
  look = readLook(look)
  return '<svg viewBox="0 0 48 48" width="' + size + '" height="' + size + '" aria-hidden="true" class="shrink-0 rounded-full bg-panel">' +
    (pick(tops, look.top) || tops['']) + '<rect x="21" y="25" width="6" height="7" fill="' + skin + '"/><circle cx="24" cy="19" r="9" fill="' + skin + '"/>' +
    '<path d="M15 18c0-9 18-9 18 0-3-4-15-4-18 0z" fill="' + dark + '"/><circle cx="21" cy="20" r="1" fill="' + dark + '"/><circle cx="27" cy="20" r="1" fill="' + dark + '"/>' +
    '<path d="M21 23.5q3 2.5 6 0" fill="none" stroke="' + dark + '" stroke-width="1" stroke-linecap="round"/>' + pick(hats, look.hat) + pick(held, look.held) + '</svg>'
}

export function emblem(name, size = 20) {
  const art = pick(emblems, name)
  return art && '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true" class="shrink-0">' + art + '</svg>'
}

// Gold, silver and bronze for the first three places on a board.
export function medal(place) {
  const colour = ['#ffcf4a', '#cfd6dc', '#cd8a4b'][place - 1]
  if (!colour) return ''
  return '<svg viewBox="0 0 24 24" width="26" height="26" role="img" aria-label="' + ['Gold', 'Silver', 'Bronze'][place - 1] + ' medal"><path d="M7 2l5 8 5-8" fill="none" stroke="#d92b21" stroke-width="3"/>' +
    '<circle cx="12" cy="15" r="6.5" fill="' + colour + '" stroke="#0006" stroke-width="1"/><text x="12" y="18.2" text-anchor="middle" font-size="8" font-weight="700" fill="#101716">' + place + '</text></svg>'
}
