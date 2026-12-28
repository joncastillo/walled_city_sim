import { robot } from './robot.ts'

// A small cartoon face for each worker: an animal, a person or a monster, picked from the name,
// so the same name always gets the same face and colour. A few names have a face drawn just for them.
const hash = (name: string) => {
  let h = 2166136261
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  // Mix once more, so names that differ by a digit still look different.
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}

const fur = ['#f2a65a', '#c98d5f', '#e8d3b0', '#9fb4c7', '#f4f1ea', '#d9c04a']
const skin = ['#f6d2ae', '#e8b48a', '#c98f66', '#9c6b49']
const hair = ['#1d1a18', '#4a2e1c', '#7a7a80', '#b5542c']
const hide = ['#8fd36b', '#b38cf0', '#63c7d9', '#f27d9d', '#ffb347']

const dot = (x: number, y: number, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1b1414"/><circle cx="${x + 1}" cy="${y - 1}" r="${r / 3}" fill="#fff"/>`
const disc = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const path = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`
const line = (d: string) => `<path d="${d}" fill="none" stroke="#1b1414" stroke-width="1.8" stroke-linecap="round"/>`
const smiles = ['M18 31q6 5 12 0', 'M19 32q5 3 10 0', 'M18 30q3 4 6 0q3 4 6 0']
const cheeks = '<g fill="#e8607a" opacity=".45"><circle cx="13" cy="29" r="3"/><circle cx="35" cy="29" r="3"/></g>'

// Faces a person can choose by name. Each is drawn by hand and has the colour its speech bubbles take
// until the person picks a colour of their own.
const oval = (x: number, y: number, rx: number, ry: number, fill: string, turn = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${turn ? ` transform="rotate(${turn} ${x} ${y})"` : ''}/>`
const box = (x: number, y: number, w: number, h: number, r: number, fill: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`
const eyes = (y = 25, gap = 7.5, r = 2.8) => dot(24 - gap, y, r) + dot(24 + gap, y, r)
const dark = '#2a2222', cream = '#fff7ea'
const muzzle = line('M24 32.5v2M20.5 35q1.75 2 3.5 0q1.75 2 3.5 0')
const CUTE: Record<string, [colour: string, art: string]> = {
  panda: ['#f4f1ea', disc(10, 12, 6.5, '#4a4444') + disc(38, 12, 6.5, '#4a4444') + disc(24, 27, 17, '#f7f5ef') + oval(16.5, 25, 4.6, 5.8, dark, 18) + oval(31.5, 25, 4.6, 5.8, dark, -18) +
    disc(17, 25, 2.1, '#fff') + disc(31, 25, 2.1, '#fff') + disc(17.3, 25.3, 1.1, '#1b1414') + disc(30.7, 25.3, 1.1, '#1b1414') + oval(24, 30.5, 2.4, 1.7, dark) + cheeks + line('M20.5 34q3.5 2.6 7 0')],
  fox: ['#f08a3c', path('M6 24L7 4l15 10zM42 24L41 4l-15 10z', '#f08a3c') + path('M10 17L10.5 9l6.5 4.5zM38 17L37.5 9l-6.5 4.5z', dark) + disc(24, 27, 17, '#f08a3c') +
    path('M8.5 30q7.5-1 15.5 4q8-5 15.5-4a16 16 0 01-31 0z', cream) + eyes(25) + disc(24, 35, 2.2, dark) + cheeks + line('M21 38.5q3 2 6 0')],
  dog: ['#f0cf9f', disc(24, 27, 16.5, '#f0cf9f') + disc(31.5, 24.5, 6.2, '#d9a86c') + oval(8.5, 23, 5.5, 11, '#9a6a44', 14) + oval(39.5, 23, 5.5, 11, '#9a6a44', -14) +
    oval(24, 33.5, 8, 6.5, cream) + eyes(25) + oval(24, 30.5, 2.8, 2.1, dark) + muzzle + path('M22.6 36.4h2.8v2.6a1.4 1.4 0 01-2.8 0z', '#f27d9d') + cheeks],
  penguin: ['#7fb2ff', disc(24, 27, 17, '#3d4d6b') + disc(17.5, 27, 8.5, '#fff') + disc(30.5, 27, 8.5, '#fff') + oval(24, 33, 11, 8.5, '#fff') + eyes(26, 7) +
    path('M20.5 30h7l-3.5 4z', '#ffb347') + cheeks],
  chick: ['#ffd95a', path('M24 12c-5-3-4-8-1-10c0 3 2 4 3 3c2 2 1 6-2 7z', '#ffc93c') + disc(24, 27, 17, '#ffd95a') + eyes(25) + path('M20 29.5h8l-4 4.5z', '#ff9838') + cheeks],
  pig: ['#f9bfca', path('M9 20L8 7l12 6zM39 20L40 7l-12 6z', '#f090a6') + disc(24, 27, 17, '#f9bfca') + eyes(24) + oval(24, 32, 7.5, 5.5, '#f090a6') +
    oval(21.5, 32, 1.3, 2, '#b8506a') + oval(26.5, 32, 1.3, 2, '#b8506a') + cheeks + line('M20.5 39.6q3.5 2 7 0')],
  koala: ['#b7bdc6', disc(8.5, 16, 8.5, '#a9b0ba') + disc(39.5, 16, 8.5, '#a9b0ba') + disc(8.5, 16, 4.8, '#f3dfe5') + disc(39.5, 16, 4.8, '#f3dfe5') + disc(24, 27, 16.5, '#b7bdc6') +
    eyes(25, 8.5, 2.6) + oval(24, 29.5, 3.8, 5.2, '#3a3a44') + cheeks + line('M20.5 37.4q3.5 2 7 0')],
  owl: ['#d9a86c', path('M8 20L7 5l13 8zM40 20L41 5l-13 8z', '#8a6a48') + disc(24, 27, 17, '#b08a62') + disc(16.5, 25, 8, '#f6ead6') + disc(31.5, 25, 8, '#f6ead6') +
    dot(16.5, 25, 3.4) + dot(31.5, 25, 3.4) + path('M21.5 29.5h5l-2.5 5z', '#ffb347') + line('M19 39q2.5 2 5 0q2.5 2 5 0')],
  tiger: ['#f6a23c', disc(10, 12, 6.5, '#f6a23c') + disc(38, 12, 6.5, '#f6a23c') + disc(10, 12, 3.3, cream) + disc(38, 12, 3.3, cream) + disc(24, 27, 17, '#f6a23c') +
    path('M22.6 10.5h2.8l-1.4 6zM17.5 11.5l2.4-.9.4 5zM30.5 11.5l-2.4-.9-.4 5zM7.5 24l5 1.4-5 1.6zM8.5 30.5l4.5.4-3.8 2.4zM40.5 24l-5 1.4 5 1.6zM39.5 30.5l-4.5.4 3.8 2.4z', dark) +
    oval(24, 33.5, 8, 6, cream) + eyes(24.5) + path('M21.5 30h5l-2.5 3z', '#e8607a') + muzzle],
  mouse: ['#d5d8df', disc(9, 13, 9, '#c9ccd4') + disc(39, 13, 9, '#c9ccd4') + disc(9, 13, 5.5, '#f6c1cf') + disc(39, 13, 5.5, '#f6c1cf') + disc(24, 28, 16, '#d5d8df') + eyes(26, 7) +
    disc(24, 31.5, 2.2, '#f27d9d') + path('M22.5 35h3v3h-3z', '#fff') + line('M21 35q3 1.5 6 0') + cheeks],
  ghost: ['#f4f1ea', path('M7 27a17 17 0 0134 0v15l-5.7-4-5.6 4.5-5.7-4.5-5.7 4.5-5.6-4.5-5.7 4z', '#f4f1ea') + oval(18, 25, 2.6, 3.6, '#1b1414') + oval(30, 25, 2.6, 3.6, '#1b1414') +
    disc(18.8, 23.8, .9, '#fff') + disc(30.8, 23.8, .9, '#fff') + oval(24, 32.5, 2.4, 3, '#3a2626') + cheeks],
  robot: ['#a9d8ec', line('M24 11V5') + disc(24, 4, 3, '#ff8a7a') + box(3.5, 22, 5, 10, 2, '#7fa9bd') + box(39.5, 22, 5, 10, 2, '#7fa9bd') + box(7, 11, 34, 30, 9, '#a9d8ec') +
    box(11.5, 18, 25, 12, 6, '#23323a') + disc(18.5, 24, 3, '#7ef0d0') + disc(29.5, 24, 3, '#7ef0d0') + line('M19.5 35.5q4.5 2.5 9 0') +
    '<g fill="#e8607a" opacity=".45"><circle cx="12.5" cy="35" r="2.5"/><circle cx="35.5" cy="35" r="2.5"/></g>'],
}
// The names, in the order the settings offer them.
export const CUTE_FACES = Object.keys(CUTE)

export function face(name: string) {
  if (name.startsWith('robot:')) return robot(name.slice(6))
  if (name.startsWith('(vast-')) return robot(name)
  const drawn = CUTE[name.toLowerCase()]
  if (drawn) return { colour: drawn[0], svg: `<svg viewBox="0 0 48 48" aria-hidden="true">${drawn[1]}</svg>` }
  const h = hash(name.toLowerCase())
  const pick = <T>(list: T[], shift: number) => list[(h >>> shift) % list.length]
  const smile = line(pick(smiles, 17))
  let colour: string, art: string
  if (h % 3 === 0) { // animal: cat, bear, rabbit or frog
    const kind = (h >>> 5) % 4
    colour = kind === 3 ? '#8fd36b' : pick(fur, 9)
    const ears = [
      path('M8 22L9 4l13 9zM40 22L39 4l-13 9z', colour),
      disc(11, 13, 7, colour) + disc(37, 13, 7, colour),
      `<ellipse cx="16" cy="11" rx="5" ry="12" fill="${colour}"/><ellipse cx="32" cy="11" rx="5" ry="12" fill="${colour}"/>`,
      disc(15, 14, 8, colour) + disc(33, 14, 8, colour),
    ][kind]
    art = ears + disc(24, 27, 17, colour) + (kind === 3 ? dot(15, 14) + dot(33, 14) : dot(17, 24) + dot(31, 24) + path('M21 28h6l-3 3z', '#5a2d2d')) + cheeks + smile
  } else if (h % 3 === 1) { // person: short hair, bob, bun or cap
    const kind = (h >>> 5) % 4
    const tone = pick(skin, 9), top = pick(hair, 13)
    colour = tone
    const back = kind === 1 ? path('M6 40V22a18 18 0 0136 0v18z', top) : kind === 2 ? disc(24, 7, 7, top) : ''
    const front = kind === 3 ? path('M8 20a16 14 0 0132 0zM30 18h16v4H30z', pick(hide, 21)) : path('M8 24C8 6 40 6 40 24C32 22 30 15 26 14C22 20 14 21 8 24z', top)
    art = back + disc(24, 27, 16, tone) + front + dot(18, 27, 2.6) + dot(30, 27, 2.6) + cheeks + line(pick(['M19 34q5 4 10 0', 'M20 35h8'], 17))
  } else { // monster: one, two or three eyes, with horns or an antenna
    const eyes = (h >>> 5) % 3
    colour = pick(hide, 9)
    const top = (h >>> 7) % 2 ? path('M9 18L7 3l12 9zM39 18L41 3l-12 9z', '#f4e3b0') : line('M24 12V5') + disc(24, 4, 3.5, colour)
    const white = (x: number, y: number, r: number) => disc(x, y, r, '#fff') + dot(x, y, r / 2.2)
    art = top + path('M7 28a17 17 0 0134 0v14l-6-4-5 5-6-5-6 5-5-5-6 4z', colour) +
      (eyes === 0 ? white(24, 24, 8) : eyes === 1 ? white(17, 24, 5.5) + white(31, 24, 5.5) : white(14, 25, 4.5) + white(24, 19, 5) + white(34, 25, 4.5)) +
      smile + path('M21 32.5l2 4 2-4z', '#fff')
  }
  return { colour, svg: `<svg viewBox="0 0 48 48" aria-hidden="true">${art}</svg>` }
}
