// Businesses above the flats, on 6/F to 8/F. The Grand Panorama section shows a spinning workshop, a room of desks
// and a hairdresser in the block beside Kwong Ming Street. Room sizes and fittings here are inferred.
import * as T from 'three'
import { about } from '../../../../../engine/tag'
import { box, rod, glow } from '../../../../../engine/objects'
import { wallFinish } from '../../../../../materials/wall-finish'
import { aged } from '../../../../../materials/oxidation'
import { firstY, nextFlight } from './plan'

const storey = nextFlight.steps * nextFlight.rise
const west = nextFlight.start, east = -7.55, north = -3.5, south = 2.3, ceiling = 2.4
const door = -1.1, half = .45
export const trades = [
  { level: 5, id: 'home-trade-spinning', place: 'Spinning workshop 6/F' },
  { level: 6, id: 'home-trade-desks', place: 'Room of desks 7/F' },
  { level: 7, id: 'home-trade-hair', place: 'Hairdresser 8/F' },
  { level: 8, id: 'home-trade-dorm', place: 'Sleeping rooms 9/F' },
]
export const tradeY = (level: number) => firstY + level * storey
export const tradesTop = trades.at(-1)!.level + 1

// Furniture that cannot be walked through: [west, east, north, south].
const solid: [number, number, number, number][][] = [
  [[-11.5, -8.4, -3.2, -2.4], [-11.5, -8.4, .9, 1.7]],
  [[-11.3, -10.5, -2.9, -2.2], [-9.9, -9.1, -2.9, -2.2], [-11.3, -10.5, .2, .9], [-9.9, -9.1, .2, .9], [-8.0, -7.55, -2.6, 1.4]],
  [[-11.4, -8.2, -3.5, -2.3], [-11.0, -9.0, 1.7, 2.3]],
  [[-12.66, -7.55, -3.5, -1.62], [-12.66, -7.55, -.58, 2.3]],
]

export function tradeAt(y: number) {
  return trades.find(t => Math.abs(y - tradeY(t.level)) < .24)
}

export function tradeRoute(x: number, z: number, r: number, y: number) {
  const trade = tradeAt(y)
  if (!trade || x <= west) return false
  // The doorway through the wall off the stair landing.
  if (x < west + .14 + r) return Math.abs(z - door) < half - r - .02
  if (x > east - r || z < north + r || z > south - r) return false
  return !solid[trades.indexOf(trade)].some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r)
}

export function tradeRooms(g: T.Group, concrete: T.Material) {
  const wall = wallFinish('cement', 71, '#b3ad98', 1.1)
  const paint = wallFinish('stairs', 63, '#8fa596', .8)
  const floor = wallFinish('cement', 35, '#7d776a', .9)
  const wood = aged('#7a5a3c'), dark = aged('#44413a'), iron = aged('#6f6a5e'), cloth = aged('#b9ae98')
  const tube = glow('#e8f4ff', 1.1)
  const span = (a: number, b: number, c: number, d: number, low: number, high: number, m: T.Material | string) =>
    box(g, [(a + b) / 2, (low + high) / 2, (c + d) / 2], [b - a, high - low, d - c], m)
  for (const [n, trade] of trades.entries()) {
    const y = tradeY(trade.level)
    // Start a hair inside the stair core's face so the two never share a plane.
    const x0 = west + .004
    about(g, 'home-core-walls', () => {
      span(x0, east, north, south, y - .22, y, floor)
      // Solid building north, south and east of the room, out to the faces of the block.
      span(x0, -7.4, -6.2, north, y - .22, y + storey - .22, wall)
      span(x0, -7.4, south, 3.7, y - .22, y + storey - .22, wall)
      // Painted lower walls.
      const dado = ['#6f7f73', '#7d8a94', '#8c7a63', '#73806a'][n]
      span(x0 + .14, east - .012, north, north + .012, y, y + 1.15, dado)
      span(x0 + .14, east - .012, south - .012, south, y, y + 1.15, dado)
      span(east - .012, east, north, south, y, y + 1.15, dado)
      span(east, -7.4, north, south, y - .22, y + storey - .22, wall)
      span(x0, east, north, south, y + ceiling, y + storey - .22, concrete)
      // The wall off the landing, with its doorway.
      span(x0, west + .14, north, door - half, y, y + ceiling, paint)
      span(x0, west + .14, door + half, south, y, y + ceiling, paint)
      span(x0, west + .14, door - half, door + half, y + 2.1, y + ceiling, paint)
      for (const z of [door - half, door + half]) span(west - .01, west + .15, z - .035, z + .035, y, y + 2.1, wood)
      for (const x of trade.id === 'home-trade-dorm' ? [-11.4, -8.8] : [-11, -9]) {
        span(x - .5, x + .5, -.7, -.58, y + ceiling - .07, y + ceiling, iron)
        rod(g, [x - .45, y + ceiling - .1, -.64], [x + .45, y + ceiling - .1, -.64], .02, tube)
      }
    })
    about(g, trade.id, () => [spinning, desks, hair, dorm][n](y))
  }

  // Six board cubicles off a narrow aisle, each with a bunk, and a shared toilet behind its own door.
  function dorm(y: number) {
    const board = '#a58a62', edge = '#6b5236', first = -12.52, width = (east - first) / 3
    for (const side of [-1, 1]) {
      const inner = door + side * .5, outer = side < 0 ? north : south
      const [near, far] = [Math.min(inner, outer), Math.max(inner, outer)]
      for (let i = 0; i < 3; i++) {
        const a = first + i * width, mid = a + width / 2, back = outer - side * .42
        // Boards between neighbours stop short of the ceiling so air can pass.
        span(a, a + .035, near, far, y, y + 2.02, board)
        for (const [from, to] of [[a + .035, mid - .36], [mid + .36, a + width]])
          span(from, to, inner - .018, inner + .018, y, y + 2.02, board)
        span(a + .035, a + width, inner - .03, inner + .03, y + 2.02, y + 2.07, edge)
        const drawn = (i + (side > 0 ? 1 : 0)) % 3
        for (let k = 0; k < 2 + drawn * 2; k++)
          span(mid - .36 + k * .1, mid - .27 + k * .1, inner + side * .022, inner + side * .04, y + .25, y + 1.93, ['#7d93a0', '#a9746a', '#8d9a72'][n3(i + side + 1)])
        for (const lift of [.34, 1.32]) {
          span(a + .08, a + width - .06, back - .36, back + .36, y + lift, y + lift + .06, wood)
          span(a + .1, a + width - .08, back - .34, back + .34, y + lift + .06, y + lift + .17, '#cbbfa5')
          span(a + .14, a + .44, back - .25, back + .25, y + lift + .17, y + lift + .26, '#e4d6ba')
          span(a + .55, a + width - .12, back - .345, back + .345, y + lift + .17, y + lift + .21, ['#7c8d83', '#9a6a55', '#66758c'][n3(i + Math.round(lift))])
        }
        for (const x of [a + .09, a + width - .07]) rod(g, [x, y, back - side * .35], [x, y + 1.9, back - side * .35], .022, iron)
        span(a + .5, a + 1.05, back - .26, back + .26, y, y + .24, ['#5a4636', '#6c5a44', '#41545a'][i])
      }
    }
    // The toilet at the end of the aisle.
    span(east - .03, east - .004, door - .36, door + .36, y, y + 1.98, '#5d7062')
    for (const z of [door - .39, door + .39]) span(east - .06, east, z - .03, z + .03, y, y + 2.02, wood)
    span(east - .06, east - .03, door + .2, door + .25, y + .95, y + 1.07, '#b59a5c')
  }

  // Two long frames of bobbins, a belt wheel on the end wall and bales by the door.
  function spinning(y: number) {
    for (const z of [-2.8, 1.3]) {
      for (const x of [-11.45, -9.95, -8.45]) span(x - .04, x + .04, z - .36, z + .36, y, y + 1.05, iron)
      for (const height of [.45, 1.02]) span(-11.5, -8.4, z - .3, z + .3, y + height, y + height + .05, dark)
      for (let i = 0; i < 19; i++) for (const side of [-.19, .19]) {
        const x = -11.38 + i * .162
        rod(g, [x, y + 1.07, z + side], [x, y + 1.27, z + side], .012, iron)
        rod(g, [x, y + 1.1, z + side], [x, y + 1.21, z + side], .038, (i + n3(i)) % 4 ? cloth : '#8c4a3c')
      }
      rod(g, [-11.5, y + 1.45, z], [-8.4, y + 1.45, z], .018, iron)
    }
    const wheel = new T.Mesh(new T.TorusGeometry(.42, .032, 8, 28), iron)
    wheel.rotation.y = Math.PI / 2
    wheel.position.set(east - .12, y + 1.65, 1.3)
    g.add(wheel)
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI / 3
      rod(g, [east - .12, y + 1.65 - Math.sin(a) * .42, 1.3 - Math.cos(a) * .42], [east - .12, y + 1.65 + Math.sin(a) * .42, 1.3 + Math.cos(a) * .42], .018, iron)
    }
    for (const side of [-.42, .42]) rod(g, [east - .12, y + 1.65, 1.3 + side], [east - .12, y + .5, 1.3 + side * .4], .01, dark)
    // Skeins hung to dry across the far end.
    rod(g, [-7.9, y + 2.05, north], [-7.9, y + 2.05, south], .014, iron)
    for (let i = 0; i < 16; i++) {
      const z = -3.1 + i * .34, drop = .42 + n3(i) * .09
      rod(g, [-7.9, y + 2.05 - drop, z], [-7.9, y + 2.04, z], .055 + n3(i) * .012, ['#d2cbb4', '#8c4a3c', '#54707c'][n3(i)])
    }
    for (const [x, z, h] of [[-12.2, 1.95, .5], [-12.2, 1.95, 1], [-11.75, 2.02, .5]]) span(x - .2, x + .2, z - .22, z + .22, y + h - .5, y + h - .04, cloth)
  }

  // Four desks with stools, a board on the end wall and a shelf of papers.
  function desks(y: number) {
    for (const x of [-10.9, -9.5]) for (const z of [-2.55, .55]) {
      span(x - .4, x + .4, z - .3, z + .3, y + .68, y + .73, wood)
      for (const [dx, dz] of [[-.35, -.25], [.35, -.25], [-.35, .25], [.35, .25]]) rod(g, [x + dx, y, z + dz], [x + dx, y + .69, z + dz], .022, dark)
      span(x - .16, x + .08, z - .1, z + .12, y + .73, y + .745, '#d8d0b8')
      span(x - .58, x - .38, z - .12, z + .12, y + .42, y + .46, wood)
      rod(g, [x - .48, y, z], [x - .48, y + .42, z], .03, dark)
    }
    span(east - .04, east - .005, -1.9, .7, y + .9, y + 1.9, '#27372f')
    span(east - .07, east - .02, -1.96, .76, y + .84, y + .9, wood)
    for (const height of [.35, .85, 1.35, 1.85]) {
      span(east - .4, east - .06, 1.5, 2.25, y + height, y + height + .035, wood)
      for (let i = 0; i < 8; i++) span(east - .34, east - .1, 1.56 + i * .085, 1.62 + i * .085, y + height + .035, y + height + .24 + n3(i) * .04, ['#a89a78', '#6d5a48', '#8b8f80'][n3(i)])
    }
  }

  // Three chairs under mirrors, two with hood dryers, a basin and a waiting bench.
  function hair(y: number) {
    // Towels drying on a line by the far wall.
    rod(g, [-7.75, y + 1.9, -3.2], [-7.75, y + 1.9, 1.9], .006, iron)
    for (let i = 0; i < 7; i++) span(-7.77, -7.74, -2.9 + i * .66, -2.55 + i * .66, y + 1.3, y + 1.9, ['#d8d4c4', '#9bb0ad', '#c98d83'][n3(i)])
    const mirror = new T.MeshStandardMaterial({ color: '#aebfc2', metalness: .9, roughness: .12 })
    span(-11.4, -8.2, north, north + .28, y + .78, y + .84, wood)
    for (const [i, x] of [-10.9, -9.8, -8.7].entries()) {
      span(x - .32, x + .32, north, north + .03, y + .95, y + 1.85, mirror)
      for (let k = 0; k < 3; k++) rod(g, [x - .2 + k * .15, y + .84, north + .15], [x - .2 + k * .15, y + .98, north + .15], .03, ['#b9c4b8', '#9a5a50', '#d4c9a6'][k])
      rod(g, [x, y, -2.65], [x, y + .42, -2.65], .06, iron)
      span(x - .24, x + .24, -2.9, -2.42, y + .42, y + .52, '#7a2f2a')
      span(x - .24, x + .24, -2.46, -2.38, y + .52, y + 1.02, '#7a2f2a')
      for (const side of [-.27, .27]) rod(g, [x + side, y + .68, -2.84], [x + side, y + .68, -2.45], .025, iron)
      if (i === 1) continue
      const hood = new T.Mesh(new T.SphereGeometry(.21, 18, 10, 0, Math.PI * 2, 0, Math.PI * .6), cloth)
      hood.position.set(x, y + 1.33, -2.55)
      g.add(hood)
      rod(g, [x, y + 1.5, -2.55], [x, y + 1.4, -2.34], .022, iron)
      rod(g, [x, y + 1.4, -2.34], [x, y + .9, -2.34], .022, iron)
    }
    span(-11, -9, 1.78, south, y + .4, y + .46, wood)
    for (const x of [-10.9, -9.1]) rod(g, [x, y, 2.05], [x, y + .4, 2.05], .03, dark)
    span(east - .5, east, -.1, .5, y + .72, y + .86, '#d6d8ce')
    rod(g, [east - .25, y, .2], [east - .25, y + .72, .2], .07, '#cfd0c4')
    rod(g, [east - .02, y + 1.05, .2], [east - .2, y + 1.05, .2], .018, iron)
  }
}

const n3 = (i: number) => (i * 7 + 3) % 3
