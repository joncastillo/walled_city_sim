import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { paint, random } from '../../../engine/objects'

// The back wall of a home as the section drawings (P60, P65) fill it: shelves of stacked things up under the ceiling,
// pans, brushes, bags and clothes on nails below, then a lower shelf. Metres, origin on the floor at the wall, back
// to -Z, nothing deeper than .24. Plain shared paints, merged by colour, so a batch takes a panel in a few draws.
const cloth = ['#a44a3a', '#5b7f96', '#e3dccb', '#7d8a58', '#8d6b8c', '#c89a52', '#456288', '#b86a4c']
const cream = '#ddd5c0', enamel = '#cfd4cc', wood = '#6e4a30', dark = '#352a20', steel = '#8b8c84', straw = '#c4a466', tin = '#9aa09a'
type XYZ = [number, number, number]

export type Parts = Map<string, T.BufferGeometry[]>
export function place(parts: Parts, colour: string, shape: T.BufferGeometry, [x, y, z]: XYZ, turn = 0) {
  const ready = shape.index ? shape.toNonIndexed() : shape
  if (turn) ready.rotateZ(turn)
  ready.translate(x, y, z)
  if (!parts.has(colour)) parts.set(colour, [])
  parts.get(colour)!.push(ready)
}
export function group(parts: Parts) {
  const g = new T.Group()
  for (const [colour, shapes] of parts) g.add(new T.Mesh(mergeGeometries(shapes), paint(colour)))
  return g
}
export const block = (w: number, h: number, d: number) => new T.BoxGeometry(w, h, d)
export const tube = (r: number, h: number, sides = 10, foot = r) => new T.CylinderGeometry(r, foot, h, sides)
const ball = (w: number, h: number, d: number) => new T.SphereGeometry(.5, 10, 7).scale(w, h, d)

export function crowdedWall(width: number, seed: number, rows: 'all' | 'upper' | 'rail' = 'all') {
  const parts: Parts = new Map(), r = random(seed)
  const any = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const colour = () => any(cloth)
  const at = (c: string, s: T.BufferGeometry, x: number, y: number, z: number, turn = 0) => place(parts, c, s, [x, y, z], turn)
  const nail = (x: number, y: number) => at(dark, block(.012, .012, .05), x, y, .025)
  const cord = (x: number, top: number, drop: number) => at(dark, block(.007, drop, .007), x, top - drop / 2, .045)

  // What stands on a shelf, from x and no wider than w.
  const stands: ((x: number, y: number) => void)[] = [
    (x, y) => { for (let i = 0, n = 2 + Math.floor(r() * 3); i < n; i++) at(colour(), block(.19 - r() * .03, .036, .17), x, y + .02 + i * .038, .11) },
    (x, y) => { for (let i = 0, n = 2 + Math.floor(r() * 4); i < n; i++) at(i % 2 ? enamel : cream, tube(.075, .03, 12, .045), x, y + .016 + i * .028, .11) },
    (x, y) => { const c = colour(); at(c, tube(.055, .17), x - .055, y + .085, .1); at(tin, tube(.057, .02), x - .055, y + .178, .1); at(colour(), tube(.045, .12), x + .065, y + .06, .1) },
    (x, y) => { const c = any(['#7c3f30', '#4d6470', '#8a7448']); at(c, block(.22, .13, .17), x, y + .065, .11); for (const s of [-.06, .06]) at(cream, block(.022, .134, .174), x + s, y + .065, .11) },
    (x, y) => { at(enamel, tube(.085, .11, 14), x, y + .055, .11); at(dark, tube(.09, .016, 14), x, y + .118, .11); at(dark, ball(.035, .03, .035), x, y + .14, .11) },
    (x, y) => { at(colour(), tube(.062, .21, 12), x, y + .063, .11, Math.PI / 2); at(colour(), tube(.05, .19, 12), x + .005, y + .165, .11, Math.PI / 2) },
  ]
  function shelf(x0: number, x1: number, y: number, full = .94) {
    at(wood, block(x1 - x0, .028, .22), (x0 + x1) / 2, y, .11)
    for (const x of [x0 + .05, x1 - .05]) at(dark, block(.018, .15, .02), x, y - .07, .02)
    for (let x = x0 + .13; x < x1 - .1; x += .245) if (r() < full) any(stands)(x + (r() - .5) * .02, y + .016)
  }

  // What hangs from a nail at x, from y down.
  const hangs: ((x: number, y: number) => void)[] = [
    // A pan by its handle.
    (x, y) => { cord(x, y, .1); at(dark, block(.025, .13, .015), x, y - .15, .05); at(tin, new T.CylinderGeometry(.095, .095, .035, 16).rotateX(Math.PI / 2), x, y - .3, .05); at(dark, new T.TorusGeometry(.095, .009, 6, 18), x, y - .3, .07) },
    // Ladle and spatula.
    (x, y) => { for (const [dx, long] of [[-.05, .26], [.05, .21]]) { at(steel, block(.012, long, .012), x + dx, y - long / 2, .045); at(steel, ball(.062, .08, .03), x + dx, y - long - .03, .045) } },
    // Two tied bags.
    (x, y) => { for (const dx of [-.055, .06]) { const low = .16 + r() * .08; cord(x + dx, y, low); at(colour(), ball(.095, .17, .09), x + dx, y - low - .07, .06); at(dark, ball(.03, .03, .03), x + dx, y - low + .02, .06) } },
    // A shirt on a hanger.
    (x, y) => { const c = colour()
      at(wood, block(.24, .016, .016), x, y - .06, .06); cord(x, y, .06)
      at(c, block(.19, .34, .035), x, y - .24, .06)
      for (const s of [-1, 1]) at(c, block(.07, .2, .03), x + s * .12, y - .16, .06, s * .45)
      at(cream, block(.07, .03, .04), x, y - .075, .062) },
    // A straw hat.
    (x, y) => { at(straw, new T.CylinderGeometry(.135, .135, .018, 18).rotateX(Math.PI / 2), x, y - .16, .035); at(straw, ball(.14, .14, .09), x, y - .16, .06); at(dark, new T.TorusGeometry(.068, .007, 5, 18), x, y - .16, .07) },
    // A clock or a framed picture.
    (x, y) => { if (r() < .5) { at(dark, new T.CylinderGeometry(.11, .11, .035, 20).rotateX(Math.PI / 2), x, y - .15, .03); at(cream, new T.CylinderGeometry(.092, .092, .01, 20).rotateX(Math.PI / 2), x, y - .15, .05); at(dark, block(.009, .065, .006), x, y - .12, .058); at(dark, block(.05, .009, .006), x + .022, y - .15, .058) }
      else { at(wood, block(.22, .27, .025), x, y - .17, .018); at(cream, block(.18, .23, .012), x, y - .17, .034); at(colour(), ball(.08, .11, .006), x, y - .18, .042) } },
    // Brush and fan.
    (x, y) => { at(wood, block(.028, .18, .018), x - .055, y - .09, .035); at(straw, block(.075, .13, .04), x - .055, y - .24, .04); at(cream, new T.CylinderGeometry(.075, .075, .008, 7).rotateX(Math.PI / 2), x + .065, y - .14, .035); at(wood, block(.014, .12, .012), x + .065, y - .26, .035) },
    // A string of little things: garlic, dried fish, onions.
    (x, y) => { cord(x, y, .34); for (let i = 0; i < 5; i++) at(any([cream, '#b07a4a', '#a0453a']), ball(.06, .07, .055), x + (i % 2 ? .028 : -.028), y - .08 - i * .06, .05) },
  ]

  const left = -width / 2, right = width / 2
  // The ceiling line: a timber on brackets with rolled mats, flat boxes and pots pushed along it.
  at(dark, block(width, .045, .07), 0, 2.4, .035)
  for (let x = left + .14; x < right - .1; x += .27) {
    const k = r()
    if (k < .35) at(colour(), tube(.045, .2), x, 2.46, .08, Math.PI / 2)
    else if (k < .65) at(colour(), block(.2, .055, .13), x, 2.45, .07)
    else if (k < .85) at(enamel, tube(.05, .07, 10, .035), x, 2.455, .07)
    else { cord(x, 2.38, .06); at(tin, tube(.035, .06), x, 2.29, .045) }
  }
  // Over a bunk or a cabinet, use just the rows that fit above it.
  if (rows !== 'all') {
    if (rows === 'upper') shelf(left, right, 2.1)
    return group(parts)
  }
  // Small things fill what is left between the nails: cups on hooks, cards, packets and tins on tiny ledges.
  for (let x = left + .31; x < right - .1; x += .3) for (const y of [1.73, 1.24, 1.03]) {
    const k = r()
    if (k < .25) { nail(x, y + .04); at(any([cream, enamel, '#a44a3a']), tube(.033, .06), x, y - .01, .06) }
    else if (k < .5) { at(cream, block(.085, .11, .008), x, y, .008); at(colour(), block(.06, .04, .006), x, y + .015, .015) }
    else if (k < .7) { at(wood, block(.14, .015, .08), x, y - .05, .04); at(colour(), block(.05, .08, .05), x - .035, y, .045); at(tin, tube(.026, .06), x + .035, y - .012, .045) }
    else if (k < .8) { const red = '#a32d24'; at(red, block(.09, .09, .006), x, y, .008, Math.PI / 4); at('#d8b45a', block(.03, .03, .004), x, y, .014, Math.PI / 4) }
  }
  // The top row: one long shelf under the ceiling, with things hung from its edge.
  shelf(left, right, 2.1)
  for (let x = left + .15; x < right - .1; x += .21) if (r() < .5) { const d = .07 + r() * .09; at(dark, block(.006, d, .006), x, 2.085 - d / 2, .2); at(colour(), ball(.06, .1, .05), x, 2.06 - d, .2) }
  // Then nails, a short shelf here and there, more nails and a low shelf.
  let turn = seed
  for (let x = left + .16; x < right - .12; x += .3) {
    const y = 1.93 - r() * .06
    nail(x, y)
    hangs[turn++ % hangs.length](x, y)
    if (turn % 3 === 0 && x + .34 < right) shelf(x - .13, x + .37, 1.38 + r() * .08)
    else { nail(x, 1.5); hangs[(turn * 3 + 1) % hangs.length](x, 1.5 - r() * .05) }
  }
  shelf(left + .04, right - .04, .82, .86)
  return group(parts)
}

// A tall chest of five drawers with the television on it and its rabbit-ear aerial: the drawing's tower.
export function tvChest() {
  const parts: Parts = new Map()
  const at = (c: string, s: T.BufferGeometry, x: number, y: number, z: number, turn = 0) => place(parts, c, s, [x, y, z], turn)
  at('#8a6440', block(.56, .96, .4), 0, .48, 0)
  for (let i = 0; i < 5; i++) { at('#a87d52', block(.5, .15, .02), 0, .12 + i * .18, .2); at(dark, block(.11, .022, .025), 0, .13 + i * .18, .22) }
  at(cream, block(.6, .018, .43), 0, .97, 0)
  at('#5a4030', block(.48, .37, .32), 0, 1.165, -.01)
  at('#9fb0ac', block(.31, .27, .02), -.05, 1.17, .155)
  for (const y of [1.25, 1.14, 1.05]) at(cream, new T.CylinderGeometry(.022, .022, .02, 10).rotateX(Math.PI / 2), .17, y, .16)
  for (const s of [-1, 1]) at(steel, block(.009, .4, .009), s * .11, 1.53, -.05, -s * .5)
  at(dark, ball(.07, .04, .07), 0, 1.36, -.05)
  return group(parts)
}
