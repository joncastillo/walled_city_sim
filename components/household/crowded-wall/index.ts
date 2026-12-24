import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { paint, random } from '../../../engine/objects'
import { finish, labelPaper, labelShape, type Surface } from './finishes'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { bagShape } from '../hung-bags'

// The back wall of a home as the section drawings (P60, P65) fill it: shelves of stacked things up under the ceiling,
// pans, brushes, bags and clothes on nails below, then a lower shelf. Metres, origin on the floor at the wall, back
// to -Z, nothing deeper than .24. Shared finishes, merged by colour, so a batch takes a panel in a few draws.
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
// The colours that are not cloth, and what they are made of.
const surfaces: Record<string, Surface> = { [cream]: 'enamel', [enamel]: 'enamel', [wood]: 'wood', [dark]: 'wood', [steel]: 'tin', [straw]: 'straw', [tin]: 'tin', '#8a6440': 'wood', '#a87d52': 'wood', '#5a4030': 'wood' }
const labelled = 'label'
// A colour with its surface named is not cloth whatever its hue: crocks, jars and painted tins.
const glazed = (colour: string) => colour + '|enamel'
// dust, 0 to 1, greys every colour as years of kitchen smoke would.
export function group(parts: Parts, dust = 0) {
  const g = new T.Group()
  for (const [key, shapes] of parts) {
    const [colour, surface] = key.split('|')
    const material = colour === labelled ? labelPaper()
      : finish(dust ? '#' + new T.Color(colour).lerp(new T.Color('#8d8270'), dust).getHexString() : colour, surface as Surface || surfaces[colour] || 'cloth')
    g.add(new T.Mesh(mergeGeometries(shapes), material))
  }
  return g
}
export const block = (w: number, h: number, d: number) => new T.BoxGeometry(w, h, d)
export const tube = (r: number, h: number, sides = 10, foot = r) => new T.CylinderGeometry(r, foot, h, sides)
export const ball = (w: number, h: number, d: number) => new T.SphereGeometry(.5, 14, 10).scale(w, h, d)
// Cloth, boxes and rolls with soft corners.
export const soft = (w: number, h: number, d: number, r = .012) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, h * .45))
// A turned pot or jar standing with its foot at y 0: belly, shoulder, neck and rolled lip.
export const turned = (r: number, h: number) => new T.LatheGeometry([[0, 0], [r * .72, 0], [r, h * .18], [r * .98, h * .62], [r * .62, h * .84], [r * .6, h * .92], [r * .72, h * .95], [r * .7, h], [0, h]].map(([x, y]) => new T.Vector2(x, y)), 16)
// A shirt as it hangs: shoulders, short sleeves and a slightly flared body, hung from y 0.
export function shirtShape(lean: number) {
  const s = new T.Shape()
  const points = [[-.035, 0], [-.11, -.025], [-.175, -.115], [-.13, -.15], [-.095, -.105], [-.092, -.22], [-.108, -.375], [-.02, -.365], [.05, -.38], [.104, -.37], [.09, -.22], [.095, -.105], [.13, -.15], [.175, -.115], [.11, -.025], [.035, 0], [0, -.028]]
  points.forEach(([x, y], i) => i ? s.lineTo(x + lean * y, y) : s.moveTo(x, y))
  return new T.ExtrudeGeometry(s, { depth: .02, bevelThickness: .009, bevelSize: .007, bevelSegments: 2 })
}

// shirt, when given, takes the place of the boxed shirt on its nail at (x, y). gap is a stretch of the ceiling
// timber, from x to x, left clear where a beam comes down on the wall.
export type CrowdOptions = { dust?: number, gap?: [number, number] }
export function crowdedWall(width: number, seed: number, rows: 'all' | 'upper' | 'rail' = 'all', shirt?: (x: number, y: number) => void, { dust = 0, gap }: CrowdOptions = {}) {
  const parts: Parts = new Map(), r = random(seed)
  const any = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const colour = () => any(cloth)
  const at = (c: string, s: T.BufferGeometry, x: number, y: number, z: number, turn = 0) => place(parts, c, s, [x, y, z], turn)
  const nail = (x: number, y: number) => at(dark, block(.012, .012, .05), x, y, .025)
  const cord = (x: number, top: number, drop: number) => at(dark, block(.007, drop, .007), x, top - drop / 2, .045)

  // What stands on a shelf, from x and no wider than w.
  const stands: ((x: number, y: number) => void)[] = [
    (x, y) => { for (let i = 0, n = 2 + Math.floor(r() * 3); i < n; i++) at(colour(), soft(.19 - r() * .03, .036, .17), x + (r() - .5) * .012, y + .02 + i * .037, .11) },
    (x, y) => { for (let i = 0, n = 2 + Math.floor(r() * 4); i < n; i++) at(i % 2 ? enamel : cream, tube(.075, .03, 12, .045), x, y + .016 + i * .028, .11) },
    (x, y) => { const c = glazed(colour()); at(c, tube(.055, .17, 18), x - .055, y + .085, .1); at(cream, tube(.0562, .07, 18), x - .055, y + .08, .1)
      for (const h of [.008, .165]) at(tin, new T.TorusGeometry(.055, .004, 6, 18).rotateX(Math.PI / 2), x - .055, y + h, .1)
      at(tin, tube(.052, .012, 18), x - .055, y + .176, .1); at(glazed(colour()), turned(.05, .13), x + .065, y, .1)
      at(labelled, labelShape(0, .056, .05), x - .055, y + .08, .1572) },
    (x, y) => { const c = any(['#7c3f30', '#4d6470', '#8a7448']); at(c, soft(.22, .13, .17), x, y + .065, .11); for (const s of [-.06, .06]) at(cream, soft(.022, .134, .174, .008), x + s, y + .065, .11); at(labelled, labelShape(1 + Math.round(Math.abs(x) * 10) % 3, .09, .055), x, y + .062, .197) },
    (x, y) => { at(enamel, turned(.088, .12), x, y, .11); at(dark, new T.TorusGeometry(.064, .004, 6, 20).rotateX(Math.PI / 2), x, y + .12, .11); at(enamel, ball(.12, .035, .12), x, y + .12, .11); at(dark, ball(.03, .026, .03), x, y + .145, .11)
      for (const s of [-1, 1]) at(dark, new T.TorusGeometry(.018, .005, 6, 10), x + s * .092, y + .08, .11) },
    (x, y) => { for (const [rad, long, dx, up] of [[.062, .21, 0, .063], [.05, .19, .005, .165]]) { at(colour(), tube(rad, long, 18), x + dx, y + up, .11, Math.PI / 2)
      for (const s of [-.055, .055]) at(dark, new T.TorusGeometry(rad, .0045, 5, 18).rotateY(Math.PI / 2), x + dx + s, y + up, .11) } },
  ]
  function shelf(x0: number, x1: number, y: number, full = .94) {
    at(wood, soft(x1 - x0, .028, .22, .006), (x0 + x1) / 2, y, .11)
    at(dark, block(x1 - x0 - .02, .012, .008), (x0 + x1) / 2, y - .02, .212)
    for (const x of [x0 + .05, x1 - .05]) {
      at(dark, block(.018, .16, .012), x, y - .09, .008); at(dark, block(.018, .012, .18), x, y - .022, .095)
      at(dark, block(.014, .012, .2).rotateX(.78), x, y - .088, .078) // the strut
    }
    for (let x = x0 + .13; x < x1 - .1; x += .245) if (r() < full) any(stands)(x + (r() - .5) * .02, y + .016)
  }

  // What hangs from a nail at x, from y down.
  const hangs: ((x: number, y: number) => void)[] = [
    // A pan by its handle.
    (x, y) => { cord(x, y, .1); at(dark, block(.025, .13, .015), x, y - .15, .05); at(tin, new T.CylinderGeometry(.095, .095, .035, 16).rotateX(Math.PI / 2), x, y - .3, .05); at(dark, new T.TorusGeometry(.095, .009, 6, 18), x, y - .3, .07) },
    // Ladle and spatula.
    (x, y) => { for (const [dx, long] of [[-.05, .26], [.05, .21]]) { at(steel, block(.012, long, .012), x + dx, y - long / 2, .045); at(steel, ball(.062, .08, .03), x + dx, y - long - .03, .045) } },
    // Two tied bags.
    (x, y) => { for (const dx of [-.055, .06]) { const low = .16 + r() * .08; const c = colour(); cord(x + dx, y, low); at(c, bagShape(r() * 6).scale(.052, .09, .045), x + dx, y - low - .072, .06); at(c, ball(.026, .024, .026), x + dx, y - low + .018, .06) } },
    // A shirt on a hanger.
    (x, y) => { const c = colour()
      if (shirt) return shirt(x, y)
      at(wood, block(.24, .016, .016), x, y - .06, .06); cord(x, y, .06)
      at(c, shirtShape((r() - .5) * .08), x, y - .06, .05)
      at(cream, block(.012, .2, .004), x, y - .19, .081)
      for (const s of [-1, 1]) at(cream, block(.05, .018, .008), x + s * .026, y - .08, .08, -s * .5) },
    // A straw hat.
    (x, y) => { at(straw, new T.CylinderGeometry(.135, .135, .018, 18).rotateX(Math.PI / 2), x, y - .16, .035); at(straw, ball(.14, .14, .09), x, y - .16, .06); at(dark, new T.TorusGeometry(.068, .007, 5, 18), x, y - .16, .07) },
    // A framed picture. No clocks here: a home with several panels would show one on each.
    (x, y) => { at(wood, block(.22, .27, .025), x, y - .17, .018); at(cream, block(.18, .23, .012), x, y - .17, .034); at(colour(), ball(.08, .11, .006), x, y - .18, .042) },
    // Brush and fan.
    (x, y) => { at(wood, block(.028, .18, .018), x - .055, y - .09, .035); at(straw, block(.075, .13, .04), x - .055, y - .24, .04); at(cream, new T.CylinderGeometry(.075, .075, .008, 7).rotateX(Math.PI / 2), x + .065, y - .14, .035); at(wood, block(.014, .12, .012), x + .065, y - .26, .035) },
    // A string of little things: garlic, dried fish, onions.
    (x, y) => { cord(x, y, .34); for (let i = 0; i < 5; i++) at(any([cream, '#b07a4a', '#a0453a']), ball(.06, .07, .055), x + (i % 2 ? .028 : -.028), y - .08 - i * .06, .05) },
  ]

  const left = -width / 2, right = width / 2
  // The ceiling line: a timber on brackets with rolled mats, flat boxes and pots pushed along it.
  const clear = (x: number, half: number) => !gap || x + half < gap[0] || x - half > gap[1]
  for (const [x0, x1] of gap ? [[left, gap[0]], [gap[1], right]] : [[left, right]]) {
    if (x1 - x0 < .05) continue
    at(dark, block(x1 - x0, .045, .12), (x0 + x1) / 2, 2.4, .06)
    for (let x = x0 + .06; x < x1; x += Math.max(.3, (x1 - x0 - .12) / Math.ceil((x1 - x0) / .7))) {
      at(steel, block(.02, .13, .006), x, 2.313, .003)
      at(steel, block(.014, .14, .006).rotateX(.72), x, 2.325, .052)
    }
  }
  for (let x = left + .14; x < right - .1; x += .27) {
    const k = r()
    if (!clear(x, .11)) continue
    if (k < .35) { at(colour(), tube(.045, .2, 16), x, 2.468, .08, Math.PI / 2); for (const s of [-.06, .06]) at(straw, new T.TorusGeometry(.046, .004, 5, 16).rotateY(Math.PI / 2), x + s, 2.468, .08) }
    else if (k < .65) { at(colour(), soft(.2, .055, .13), x, 2.45, .07); at(cream, block(.012, .058, .134), x + .03, 2.45, .07); at(labelled, labelShape(Math.round(k * 40) % 4, .06, .034), x - .045, 2.449, .1355) }
    else if (k < .85) at(enamel, tube(.05, .07, 10, .035), x, 2.458, .07)
    else { cord(x, 2.38, .06); at(tin, tube(.035, .06), x, 2.29, .045) }
  }
  // Over a bunk or a cabinet, use just the rows that fit above it.
  if (rows !== 'all') {
    if (rows === 'upper') shelf(left, right, 2.1)
    return group(parts, dust)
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
  return group(parts, dust)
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
