import * as T from 'three'
import { block, group, place, tube, type Parts } from '.'

// Bigger things from the section drawings that the crowded wall panels do not hold: a tall open shelving unit, a
// framed picture with a moon clock, a diagonal-slashed glass pane and a row of bottles hung from the ceiling. Metres,
// origin on the floor at the wall, back to -Z, as the crowded wall panels.
const cloth = ['#a44a3a', '#5b7f96', '#e3dccb', '#7d8a58', '#8d6b8c', '#c89a52', '#456288', '#b86a4c']
const cream = '#ddd5c0', enamel = '#cfd4cc', wood = '#6e4a30', dark = '#352a20', steel = '#8b8c84', tin = '#9aa09a'

const make = () => {
  const parts: Parts = new Map()
  return { parts, at: (c: string, s: T.BufferGeometry, x: number, y: number, z: number, turn = 0) => place(parts, c, s, [x, y, z], turn) }
}
const ring = (r: number, h: number, sides = 16) => new T.CylinderGeometry(r, r, h, sides).rotateX(Math.PI / 2)

// A tall open shelving unit: five shelves of folded clothes, tins and a bucket, a rail of dresses across its top.
export function shelving(width = .9, seed = 3) {
  const { parts, at } = make()
  const h = 1.9, d = .36
  for (const s of [-1, 1]) at(wood, block(.035, h, d), s * (width / 2 - .0175), h / 2, d / 2)
  at(wood, block(width, h, .015), 0, h / 2, .008)
  for (let i = 0; i < 6; i++) at(wood, block(width, .026, d), 0, .05 + i * .36, d / 2)
  for (let i = 0; i < 5; i++) {
    const y = .063 + i * .36
    const kind = (i + seed) % 5
    if (kind === 0 || kind === 3) for (let k = 0; k < 3; k++) for (let j = 0; j < 3 + (k + i) % 3; j++) at(cloth[(i * 3 + k + j) % 8], block(.23, .045, .27), -.2 + k * .26, y + .0225 + j * .047, .2)
    else if (kind === 1) { at('#a94a40', tube(.12, .24, 14, .09), -.2, y + .12, .2); at(enamel, tube(.1, .12, 14), .15, y + .06, .2); at(cream, tube(.07, .2, 12), .32, y + .1, .18) }
    else if (kind === 2) for (let k = 0; k < 5; k++) at(k % 2 ? tin : cream, tube(.05, .13 + (k % 3) * .03), -.3 + k * .15, y + .08, .22)
    else { at(cloth[i], block(.5, .16, .28), -.12, y + .08, .2); at(cream, block(.2, .1, .25), .26, y + .05, .2) }
  }
  at(steel, tube(.01, width), 0, 1.83, .3, Math.PI / 2)
  for (let k = 0; k < 4; k++) { const c = cloth[(k * 2 + seed) % 8]; at(wood, block(.22, .014, .014), -.3 + k * .2, 1.79, .3); at(c, block(.2, .36, .03), -.3 + k * .2, 1.6, .3) }
  return group(parts)
}

// A framed picture, a moon clock and a small notice side by side, hung at eye height.
export function wallArt() {
  const { parts, at } = make()
  at(wood, block(.26, .32, .03), 0, 1.62, .015); at(cream, block(.21, .27, .012), 0, 1.62, .03)
  at(dark, block(.07, .13, .008), 0, 1.6, .038); at('#b44a3a', block(.05, .05, .008), .02, 1.68, .04)
  at(dark, ring(.1, .035, 20), .3, 1.7, .02); at(cream, ring(.082, .01, 20), .3, 1.7, .04); at(dark, block(.008, .06, .006), .3, 1.72, .048)
  at('#a32d24', block(.1, .13, .006), .52, 1.55, .006); at('#d8b45a', block(.04, .04, .004), .52, 1.55, .012)
  return group(parts)
}

// A glass pane in a wooden frame with two bright diagonal streaks across it.
export function slashMirror() {
  const { parts, at } = make()
  const w = .62, h = .52, y = 1.15
  at(wood, block(w + .06, h + .06, .03), 0, y, .015)
  at('#a9b8b2', block(w, h, .012), 0, y, .032)
  for (const [x, wide] of [[-.1, .03], [.08, .06]]) at('#e8efe9', block(wide, h * 1.18, .006), x, y, .04, -.78)
  return group(parts)
}

// Bottles and gourds hung by string from the ceiling timber, three pairs.
export function hungBottles() {
  const { parts, at } = make()
  for (let i = 0; i < 3; i++) {
    const x = -.18 + i * .18, drop = .2 + (i % 2) * .08
    for (const s of [-.035, .035]) {
      at(dark, block(.006, drop, .006), x + s, 2.4 - drop / 2, .06)
      at(i % 2 ? '#6d8a5a' : '#8a5a34', tube(.04, .2, 10, .055), x + s, 2.4 - drop - .1, .06)
      at(i % 2 ? '#6d8a5a' : '#8a5a34', tube(.018, .08, 8), x + s, 2.4 - drop + .02, .06)
    }
  }
  return group(parts)
}

// A small oven or microwave: dark glass door, two dials, a plug cord down the back.
export function oven() {
  const { parts, at } = make()
  at('#cfcfc4', block(.46, .28, .34), 0, .14, .17)
  at(dark, block(.28, .2, .012), -.06, .15, .345); at('#4d6470', block(.24, .16, .014), -.06, .15, .347)
  for (const y of [.2, .1]) at(dark, ring(.025, .02, 10), .17, y, .348)
  return group(parts)
}

// A purple dress on a hanger, hung from a hook on a cupboard front.
export function hungDress() {
  const { parts, at } = make()
  at(wood, block(.3, .014, .014), 0, 1.78, 0); at(dark, block(.008, .06, .008), 0, 1.82, 0)
  at('#8c78a8', block(.2, .3, .035), 0, 1.6, 0)
  at('#8c78a8', block(.38, .5, .03), 0, 1.2, 0)
  for (const s of [-1, 1]) at('#8c78a8', block(.07, .2, .03), s * .13, 1.66, 0, s * .4)
  at('#ddd5c0', block(.1, .025, .036), 0, 1.74, 0)
  return group(parts)
}
