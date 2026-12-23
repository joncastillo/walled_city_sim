// A small cartoon face for each worker: an animal, a person or a monster, picked from the name,
// so the same name always gets the same face and colour.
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

export function face(name: string) {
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
