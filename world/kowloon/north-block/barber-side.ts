import * as T from 'three'
import { box, random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { wallFinish } from '../../../materials/wall-finish'
import { layout } from '../studies/hairdresser/layout'
import { tiles } from '../studies/hairdresser/tiles'
import { hungTube } from '../../../components/household/hung-tube'
import { claimOpening } from './wall-claims'
import { settle } from '../shops/shared/settle'
import { barberSide, type Shop } from './shops'

// The hairdresser's front on alley B is walled up; its one door is in the side on the cross lane, with an air conditioner
// beside it. The wash basin stands inside against the closed front.
// Metres. The salon's lane-side wall is cut back to this far in from the road, leaving an alcove up to the lot's edge.
const bay = 1.26, basinAt = -.15
export const door = { from: .12, to: 1.02, high: 2.12 }

// Cut back the salon's own side wall (salon frame: +x to the road, lane side +z before mirroring) and its stains.
export function openSalonSide(salon: T.Group, advance: number) {
  const end = advance - bay, half = layout.width / 2, length = layout.depth + advance
  for (const m of [...salon.children]) {
    if (!(m instanceof T.Mesh) || m.position.z < half - .02) continue
    if (Math.abs(m.position.z - half - .11) < .001) {
      m.scale.x = (end + layout.depth) / length
      m.position.x = (end - layout.depth) / 2
      continue
    }
    m.geometry.computeBoundingBox()
    const size = m.geometry.boundingBox!.getSize(new T.Vector3())
    if (m.position.z < half + .01 && m.position.x + Math.max(size.x, size.z) / 2 > end) salon.remove(m)
  }
}

export function barberWashBay(root: T.Group, s: Shop) {
  const { corner, along, length } = barberSide(s)
  // Frame on the lane edge: x = minus the distance from the road corner, +z into the lot.
  const g = new T.Group()
  g.position.set(corner[0], 0, corner[1])
  g.rotation.y = Math.atan2(along[1], -along[0])
  root.add(g)
  const outer = wallFinish('cement', 41, '#c4b595', .95) // The same render as the rest of the lot's road corner.
  const paint = wallFinish('paint', 41, '#b9a46a', .34)
  const span = (d0: number, d1: number, y0: number, y1: number) => {
    box(g, [-(d0 + d1) / 2, (y0 + y1) / 2, .07], [d1 - d0, y1 - y0, .14], outer)
    const end = Math.min(d1, bay), wide = end - d0, top = Math.min(y1, 2.675)
    if (wide <= 0) return
    if (y0 < .91) box(g, [-(d0 + end) / 2, (y0 + Math.min(top, .91)) / 2, .15], [wide, Math.min(top, .91) - y0, .02], tiles(wide, .91))
    if (top > .91) box(g, [-(d0 + end) / 2, (Math.max(y0, .91) + top) / 2, .15], [wide, top - Math.max(y0, .91), .02], paint)
  }
  span(0, door.from, 0, 3)
  span(door.from, door.to, door.high, 3)
  span(door.to, length, 0, 3)

  // Closed front, floor, ceiling and back of the alcove, in the shop's road frame (along from mid-front, into the lot).
  const room = new T.Group()
  room.position.set(s.x, 0, s.z)
  room.rotation.y = Math.atan2(s.nx, s.nz)
  root.add(room)
  const edge = -s.width / 2 - s.lane, side = -layout.width / 2, end = s.width / 2
  const put = (a0: number, a1: number, y0: number, y1: number, i0: number, i1: number, m: T.Material) =>
    box(room, [(a0 + a1) / 2, (y0 + y1) / 2, (i0 + i1) / 2], [a1 - a0, y1 - y0, i1 - i0], m)
  put(edge, end, 0, 3, -.003, .14, outer)
  put(edge, -side, 0, .91, .14, .16, tiles(-side - edge, .91))
  put(edge, -side, .91, 2.675, .14, .16, paint)
  put(edge, side + .01, -.11, -.002, .02, bay, wallFinish('cement', 31, '#8d867a', 1.1))
  put(edge, side + .01, 2.675, 2.77, .02, bay, paint)
  put(edge, -s.width / 2 + .02, 0, 2.675, bay, bay + .1, paint)

  // The basin, clear of the door, the mirror and the waiting chairs.
  const wash = new T.Group()
  wash.position.x = basinAt + .66
  basin(wash)
  room.add(wash)

  // The doorway: a timber frame and step, and the leaf swung in flat against the closed front.
  for (const d of [door.from, door.to]) box(g, [-d, door.high / 2, .07], [.06, door.high, .18], '#4f6258')
  box(g, [-(door.from + door.to) / 2, door.high, .07], [door.to - door.from + .06, .07, .18], '#4f6258')
  box(g, [-(door.from + door.to) / 2, .01, .06], [door.to - door.from, .03, .2], '#6e6a5e')
  box(g, [-door.from - .07, 1.04, .57], [.04, 2.06, .84], '#5b6f66')
  box(g, [-door.from - .1, 1.45, .57], [.012, .7, .56], '#8ea59a')
  box(g, [-door.from - .11, 1.02, .9], [.03, .1, .03], '#9a7b3f')
  airConditioner(g, door.to + .48)
  // The one daylight tube outside the shop hangs over its door.
  const lamp = hungTube(.8, .7)
  lamp.position.set(-(door.from + door.to) / 2, 2.45, -.1)
  lamp.rotation.y = Math.PI / 2
  g.add(lamp)
  settle(room)
  const at = (d: number): [number, number] => [corner[0] + along[0] * d, corner[1] + along[1] * d]
  claimOpening(at(door.from), at(door.to), door.high)
  claimOpening(at(door.to + .1), at(door.to + .86), 2.3)
  return g
}

// An old window air conditioner let through the wall: rusty case, louvred front and a drip pipe.
function airConditioner(g: T.Group, d: number) {
  box(g, [-d, 1.9, -.08], [.66, .42, .2], '#7d776a')
  box(g, [-d, 1.9, -.185], [.6, .36, .012], '#3a3128')
  for (let k = 0; k < 8; k++) box(g, [-d, 1.77 + k * .037, -.195], [.56, .012, .012], '#a39a84')
  box(g, [-d, 1.665, -.09], [.72, .03, .24], '#4b443a')
  rod(g, [-d - .24, 1.69, -.12], [-d - .24, 1.45, -.03], .012, '#b9b5a4')
  rod(g, [-d - .24, 1.45, -.03], [-d - .24, .06, -.03], .012, '#b9b5a4')
}

// A stained white enamel hair-wash basin on iron brackets, its tap, supply and trap left showing, a towel and a jug.
function basin(g: T.Group) {
  const r = random(777)
  const enamel = new T.MeshStandardMaterial({ roughness: .28, side: T.DoubleSide, map: canvasMap(256, 256, c => {
    c.fillStyle = '#dcd8c8'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = 'rgba(122,88,44,' + (.04 + r() * .14) + ')'
      c.fillRect(r() * 256, 256 - r() * r() * 230, 1 + r() * 4, 2 + r() * 22)
    }
    for (let i = 0; i < 12; i++) { c.fillStyle = '#35302a'; c.beginPath(); c.arc(r() * 256, r() * 256, .5 + r() * 2.5, 0, 7); c.fill() }
  }) })
  const turned = (profile: number[][], x: number, y: number, z: number) => {
    const m = new T.Mesh(new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 32), enamel)
    m.position.set(x, y, z)
    g.add(m)
    return m
  }
  turned([[0, -.15], [.09, -.145], [.17, -.08], [.2, 0], [.225, .012], [.215, .022], [.185, .005], [.155, -.07], [.08, -.12], [0, -.128]], -.66, .88, .4).scale.x = 1.3
  const rim = new T.Mesh(new T.TorusGeometry(.221, .006, 6, 40), new T.MeshStandardMaterial({ color: '#2b3f66', roughness: .35 }))
  rim.position.set(-.66, .897, .4)
  rim.rotation.x = Math.PI / 2
  rim.scale.x = 1.3
  g.add(rim)
  for (const x of [-.86, -.46]) {
    rod(g, [x, .78, .16], [x, .78, .46], .012, '#4b443a')
    rod(g, [x, .56, .16], [x, .775, .38], .01, '#4b443a')
  }
  // Supply up the wall to a brass tap, and the drain with its bent trap back into the wall.
  rod(g, [-.66, 0, .18], [-.66, 1.03, .18], .014, '#6d6a60')
  rod(g, [-.66, 1.03, .18], [-.66, 1.03, .3], .016, '#9a7b3f')
  rod(g, [-.66, 1.03, .3], [-.66, .975, .31], .013, '#9a7b3f')
  rod(g, [-.69, 1.055, .22], [-.63, 1.055, .22], .009, '#9a7b3f')
  wire(g, [[-.66, .74, .4], [-.66, .5, .4], [-.66, .43, .34], [-.66, .5, .28], [-.66, .5, .18]], .022, '#6d6a60')
  // A striped towel over a rail and an enamel jug on a bracket shelf.
  rod(g, [-1.2, 1.06, .19], [-.96, 1.06, .19], .007, '#8c928c')
  box(g, [-1.08, .9, .2], [.18, .32, .025], '#d9cfba')
  for (const y of [.79, .83]) box(g, [-1.08, y, .214], [.182, .018, .004], '#8a3a30')
  box(g, [-.24, .8, .26], [.2, .02, .2], '#6b5234')
  turned([[0, 0], [.062, 0], [.078, .06], [.058, .15], [.068, .19]], -.24, .81, .27)
  wire(g, [[-.18, .98, .27], [-.13, .95, .27], [-.135, .87, .27], [-.172, .86, .27]], .008, '#2b3f66')
}
