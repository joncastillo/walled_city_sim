// Walls, floor, ceiling and fixed fittings of the north block salon, in the shop's frame: x runs along the alley,
// z into the lot.
import * as T from 'three'
import { box, rod } from '../../../../../engine/objects'
import { about } from '../../../../../engine/tag'
import { painted } from '../../../../materials/painted'
import { wallFinish } from '../../../../materials/wall-finish'
import { canvasMap } from '../../../../materials/canvas-map'
import { plasticChair } from '../../../../components/household/plastic-chair'
import { wallClock } from '../../../../components/household/wall-clock'
import { hungTube } from '../../../../components/household/hung-tube'
import { tiles } from '../../studies/hairdresser/tiles'
import { mosaic } from '../../studies/hairdresser/floor'
import { stripes, towel } from '../../studies/hairdresser/hangers'
import { washBucket } from '../../interiors/washroom'
import { salonRoom as plan } from './plan'
import { prop } from './props'
import { folded, powder, spray, washer } from './salon-back'
import { shopFinish } from '../../../../materials/shop-finish'

export const paint = () => wallFinish('paint', 41, '#bfa55c', .34)
export const render = () => wallFinish('cement', 41, '#c4b595', .95) // The same render as the rest of the lot's corner.
export const barred = { a0: -1.7, a1: -1.0, y0: 1.86, y1: 2.36 } // the alley window

type Span = [number, number]
const block = (g: T.Object3D, [a0, a1]: Span, [y0, y1]: Span, [i0, i1]: Span, m: T.Material | string) =>
  box(g, [(a0 + a1) / 2, (y0 + y1) / 2, (i0 + i1) / 2], [a1 - a0, y1 - y0, i1 - i0], m)

// A slab whose street end follows the skewed cross lane face.
function toFace(g: T.Object3D, to: number, y: Span, i: Span, m: T.Material | string) {
  const slab = block(g, [plan.southAt, to], y, i, m)
  const p = slab.geometry.getAttribute('position')
  for (let k = 0; k < p.count; k++)
    if (p.getX(k) < 0) p.setX(k, plan.southAt + .03 - plan.southSlope * (p.getZ(k) + slab.position.z) - slab.position.x)
}

// The square of red paper pasted up for luck, on the diagonal (p. 181).
function luck() {
  const map = canvasMap(256, 256, c => {
    c.fillStyle = '#b3261c'
    c.fillRect(0, 0, 256, 256)
    c.translate(128, 128)
    c.rotate(Math.PI / 4)
    c.fillStyle = '#1f130c'
    c.font = 'bold 170px serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('\u{798f}', 0, 6)
  })
  const sheet = new T.Mesh(new T.PlaneGeometry(.3, .3), new T.MeshStandardMaterial({ map, roughness: .85 }))
  sheet.rotation.set(0, -Math.PI / 2, Math.PI / 4, 'YXZ')
  return sheet
}

export function salonShell(g: T.Group, low: boolean) {
  const outer = render(), wall = paint(), { west, east, north, back } = plan
  const [d0, d1] = back.door, south = -2.96
  about(g, 'shop-salon-walls', () => {
    // The alley face, round its one barred window: render outside, tile dado and paint inside.
    const face = (a0: number, a1: number, y0: number, y1: number) => {
      block(g, [a0, a1], [y0, y1], [-.003, .14], outer)
      const from = Math.max(a0, plan.southAt - .02), top = Math.min(y1, 2.675)
      if (top > y0) block(g, [from, a1], [y0, top], [.14, west], y1 <= 1 ? tiles(a1 - from, 1) : wall)
    }
    const w = barred
    face(plan.southAt, north, 0, 1)
    face(plan.southAt, north, 1, w.y0)
    face(plan.southAt, w.a0, w.y0, w.y1)
    face(w.a1, north, w.y0, w.y1)
    face(plan.southAt, north, w.y1, 3)
    // The mirror wall, with the storage room's door at its far end.
    block(g, [south, d0], [0, 3], [east, back.i[0]], wall)
    block(g, [d1, north], [0, 3], [east, back.i[0]], wall)
    block(g, [d0, d1], [plan.door.high, 3], [east, back.i[0]], wall)
    // The far wall, and the walls that close the back room.
    const green = wallFinish('paint', 57, '#a9aa74', .34)
    block(g, [north, north + .1], [0, 3], [0, back.outer], green)
    block(g, [back.a[0] - .1, back.a[0]], [0, 3], [back.i[0], back.outer], wall)
    block(g, [back.a[0] - .1, north + .1], [0, 3], [back.i[1], back.outer], wall)
    // Ceiling slabs up to the floor above, and a beam across the middle.
    toFace(g, north, [2.675, 3], [.14, east], wall)
    block(g, [back.a[0], north], [2.5, 3], [back.i[0], back.i[1]], wall)
    block(g, [-.18, .02], [2.55, 2.675], [west, east], wall)
    toFace(g, north, [-.1, .006], [.02, back.i[0]], mosaic(north - plan.southAt, back.i[0]))
    block(g, [back.a[0], north], [-.1, .006], [back.i[0], back.i[1]], wallFinish('cement', 31, '#8d867a', 1.1))
    // Upright boards up to the dado on the far wall (p. 181).
    const boards = ['#8d6a42', '#7f5e3a', '#96734a'].map(color => new T.MeshStandardMaterial({ color, roughness: .72 }))
    for (let i = west, k = 0; i < east - .05; i += .125, k++)
      block(g, [north - .018, north], [0, 1.14], [i + .003, Math.min(east, i + .125)], boards[k % 3])
    block(g, [north - .03, north], [1.14, 1.17], [west, east], '#5a4028')
    // The storage door: a painted timber frame and its leaf, kept shut. The handle is by the far wall.
    const timber = painted('teal', '#8f9a8a')
    for (const a of [d0 - .02, d1 + .02]) block(g, [a - .03, a + .03], [0, plan.door.high + .03], [east - .015, back.i[0] + .015], timber)
    block(g, [d0 - .05, d1 + .05], [plan.door.high, plan.door.high + .07], [east - .015, back.i[0] + .015], timber)
    block(g, [d0, d1], [0, .012], [east - .012, back.i[0]], '#6a5c48')
  })
  prop(g, 'storedoor', d0 + .01, .014, east + .032, 0, 'shop-salon-walls')

  // The far wall: clock, lucky paper, a small mirror, coats and the trolley (pp. 180-181).
  const facing = -Math.PI / 2
  about(g, 'shop-salon-clock', () => {
    const clock = wallClock('round')
    clock.position.set(north, 2.34, 1.25)
    clock.rotation.y = facing
    g.add(clock)
  })
  about(g, 'shop-salon-walls', () => {
    const paper = luck()
    paper.position.set(north - .004, 1.98, 1.62)
    g.add(paper)
    block(g, [north - .024, north], [1.3, 2.02], [.55, 1.01], '#5b4330')
    block(g, [north - .027, north - .024], [1.33, 1.99], [.58, .98],
      new T.MeshStandardMaterial({ color: '#aab8b4', roughness: .12, metalness: .9, emissive: '#1c1d18' }))
  })
  prop(g, 'coats', north, 1.78, 2.28, facing, 'shop-salon-walls')
  prop(g, 'trolley', north - .02, .006, 1.05, facing, 'shop-salon-counter')

  // Two waiting chairs inside the door, under the window.
  for (const [a, color, turn] of [[-2.05, '#a94a32', .1], [-1.55, '#517d75', -.12]] as const)
    about(g, 'shop-waiting-chairs', () => {
      const seat = plasticChair(color)
      seat.position.set(a, .006, west + .26)
      seat.rotation.y = turn
      g.add(seat)
    })

  // The washing side, along the alley wall: the gas heater over the shampoo chair and basin, towels on hangers.
  prop(g, 'shampoo', 1.07, .006, west, 0, 'shop-basin')
  prop(g, 'heater', 1.55, 1.42, west, 0, 'shop-basin')
  about(g, 'shop-drying-towels', () => {
    const cloth = stripes()
    rod(g, [-.82, 2.06, west + .05], [.18, 2.06, west + .05], .008, '#8d8d85', 8)
    for (const [a, yaw, length] of [[-.68, -.12, .52], [-.45, .16, .4], [-.3, -.05, .47], [.02, .09, .36]])
      towel(g, cloth, [a, 2.047, west + .05], yaw, length, a * 9)
    for (const a of [-.82, .18]) rod(g, [a, 2.06, west], [a, 2.06, west + .05], .008, '#8d8d85', 8)
  })
  prop(g, 'window', (barred.a0 + barred.a1) / 2, (barred.y0 + barred.y1) / 2, -.003, Math.PI, 'shop-salon-walls')
  // Frosted panes, pale from the lit room.
  block(g, [barred.a0, barred.a1], [barred.y0, barred.y1], [.07, .08],
    new T.MeshStandardMaterial({ color: '#b9b9a2', roughness: .35, emissive: '#8f7f56', emissiveIntensity: .5 }))

  // The storage room behind the shut door: washing machine, towel shelves and a bucket. Inferred.
  about(g, 'home-washer', () => {
    const machine = new T.Group() // turned to face the shelves' side, its hose out on the floor
    machine.position.set(.5, 0, 3.3)
    machine.rotation.y = Math.PI
    washer(machine, 0, .006, 0)
    g.add(machine)
    powder(g, .36, .99, 3.2)
    spray(g, .62, .99, 3.42, '#5a8f6a')
  })
  about(g, 'shop-shelf-odds', () => {
    for (const y of [.55, 1.15, 1.75]) block(g, [.86, north], [y - .015, y + .015], [3.38, back.i[1]], shopFinish('rosewood', .6, 0, '#88908c', .6))
    for (const a of [.9, 1.86]) block(g, [a - .018, a + .018], [0, 1.9], [3.38, 3.415], shopFinish('rosewood', .6, 0, '#687270', .6))
    for (let k = 0; k < 4; k++) spray(g, .98 + k * .12, 1.165, 3.5, ['#5a8f6a', '#c9b24a', '#6a8fb5'][k % 3])
    folded(g, 1.6, 1.165, 3.48, 5)
    folded(g, 1.1, 1.765, 3.48, 3)
    folded(g, 1.48, 1.765, 3.48, 4)
    powder(g, 1.0, .565, 3.5)
    powder(g, 1.18, .565, 3.5)
  })
  about(g, 'shop-wash-bucket', () => washBucket(g, 1.55, .006, 3.45))

  // Surface conduit, switches and a fuse box, as on the heater wall (p. 181).
  about(g, 'shop-salon-walls', () => {
    rod(g, [-2.3, 2.56, west + .015], [1.55, 2.56, west + .015], .012, '#55564f', 6)
    rod(g, [1.55, 2.56, west + .015], [1.55, 1.9, west + .015], .012, '#55564f', 6)
    rod(g, [.55, 2.56, west + .015], [.55, 1.52, west + .015], .009, '#55564f', 6)
    block(g, [.47, .63], [1.42, 1.52], [west, west + .035], '#d8d4c4')
    block(g, [.38, .66], [1.66, 1.88], [west, west + .08], '#6d6a5c')
  })

  // Every light has its fitting: two pairs of tubes over the chairs and aisle, and a bare bulb in the shut storage
  // room, which is left unlit: a point light there would only shine through the wall.
  about(g, 'shop-tube-light', () => {
    for (const a of [-1.25, .75]) for (const i of [1.2, 1.42]) {
      const tube = hungTube(1.1, 1.3, .1)
      tube.position.set(a, 2.575, i)
      tube.rotation.y = Math.PI / 2
      g.add(tube)
    }
    rod(g, [1.2, 2.5, 3.2], [1.2, 2.36, 3.2], .006, '#2b2a27')
    rod(g, [1.2, 2.36, 3.2], [1.2, 2.31, 3.2], .025, '#3a3128', 12)
    const bulb = new T.Mesh(new T.SphereGeometry(.038, 12, 10), new T.MeshStandardMaterial({ color: '#cfc4a4', roughness: .3 }))
    bulb.position.set(1.2, 2.28, 3.2)
    g.add(bulb)
  })
  if (low) return
  const lamp = (color: string, power: number, reach: number, a: number, y: number, i: number) => {
    const l = new T.PointLight(color, power, reach, 1.6)
    l.position.set(a, y, i)
    g.add(l)
  }
  lamp('#ffe9c6', 2.2, 4.5, -1.25, 2.35, 1.2)
  lamp('#f1f0dc', 2.0, 4.5, .75, 2.35, 1.2)
}
