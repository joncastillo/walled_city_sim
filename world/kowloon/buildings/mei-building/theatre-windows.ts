// The two windows of the 7/F operating room: the casement to the light well behind the stair, and the lane window,
// curtained for privacy with an extractor fan over it. Also the irrigator can hung beside the lane window. All
// inferred; no photo shows this room.
import * as T from 'three'
import { cloth, flat, material, Parts, texture, type XYZ } from '../../../../components/props/parts'
import { cotton } from '../../../../components/household/theatre/fittings'
import { enamel, glass, lifted, rubber } from '../../../../components/household/theatre/finishes'
import type { theatreRoom } from './theatre-room'

export const joinery = () => lifted(flat('#5f776a', .45), .2)
const iron = () => flat('#3b332a', .55, .6), brass = () => lifted(flat('#9a8350', .32, .8), .2)
const cement = () => lifted(flat('#8f8b7d', .9), .08), steel = () => lifted(flat('#8b8d86', .4, .6), .15)

// Reeded glass greyed by the lane, giving back what little daylight reaches it.
const reeded = () => material('or-reeded', () => {
  const map = texture(256, 512, 91, (c, r, w, h) => {
    c.fillStyle = '#8c9c94'; c.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x += 14) { c.fillStyle = 'rgba(232,240,226,.28)'; c.fillRect(x, 0, 4, h); c.fillStyle = 'rgba(16,28,24,.24)'; c.fillRect(x + 8, 0, 4, h) }
    const soot = c.createLinearGradient(0, 0, 0, h)
    soot.addColorStop(0, 'rgba(20,18,10,.1)'); soot.addColorStop(1, 'rgba(48,34,14,.6)')
    c.fillStyle = soot; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(40,30,16,${.05 + r() * .2})`; c.beginPath(); c.arc(r() * w, h * (.3 + r() * .7), 1 + r() * r() * 12, 0, 7); c.fill() }
  })
  return new T.MeshStandardMaterial({ map, roughness: .2, emissive: '#56635c', emissiveMap: map, side: T.DoubleSide })
})

// A timber casement on the inner face of a wall, in its own frame: the wall on z 0, the room toward +z, centred on x.
// Each leaf is turned into the room by its swing.
function casement(p: Parts, wide: number, sill: number, head: number, pane: T.Material, swings: [number, number]) {
  const wood = joinery(), tall = head - sill, half = wide / 2
  for (const x of [-half, half]) p.box(wood, [.045, tall + .05, .03], [x, sill + tall / 2, .012], .003)
  p.box(wood, [wide + .09, .045, .03], [0, head + .012, .012], .003)
  // A cement sill, proud of the wall.
  p.box(cement(), [wide + .14, .045, .11], [0, sill - .022, .03], .008)
  for (const [n, swing] of swings.entries()) {
    const way = n ? -1 : 1, hinge = -way * (half - .022)
    const at = (along: number, y: number): XYZ => [hinge + way * Math.cos(swing) * along, y, .026 + Math.sin(swing) * along]
    const span = half - .024
    for (const u of [.02, span - .018]) p.bar(wood, at(u, sill + .02), at(u, head - .03), .019, .019, 4)
    for (const y of [sill + .025, sill + tall * .55, head - .03]) p.bar(wood, at(.02, y), at(span - .018, y), .016, .016, 4)
    p.add(pane, new T.PlaneGeometry(span - .04, tall - .08).rotateY(-way * swing), at(span / 2, sill + tall / 2))
    p.ball(brass(), [.022, .022, .022], at(span - .03, sill + tall * .42), 8)
    for (const y of [sill + .12, head - .14]) p.bar(iron(), [hinge, y, .034], [hinge, y + .06, .034], .007)
  }
}

// A square extractor in the wall over the window, its louvres greasy and its flex dropped to a plug.
function extractor(p: Parts, x: number, y: number) {
  const body = lifted(flat('#b9b39a', .55), .16)
  for (const s of [-1, 1]) { p.box(body, [.3, .035, .06], [x, y + s * .132, .03], .006); p.box(body, [.035, .23, .06], [x + s * .132, y, .03], .006) }
  p.add(flat('#0c0b09', 1), new T.PlaneGeometry(.23, .23), [x, y, .004])
  for (let i = 0; i < 4; i++) p.add(flat('#3a3830', .5, .4), new T.BoxGeometry(.11, .045, .004).translate(.055, 0, 0).rotateZ(i * 1.571 + .35), [x, y, .018])
  p.add(body, new T.CylinderGeometry(.025, .025, .02, 16).rotateX(Math.PI / 2), [x, y, .028])
  for (let i = -3; i <= 3; i++) p.bar(steel(), [x - .116, y + i * .032, .052], [x + .116, y + i * .032, .052], .0035)
  p.cord(rubber(), [[x + .14, y - .1, .03], [x + .2, y - .16, .016], [x + .19, y - .42, .012], [x + .22, y - .6, .014]], .005)
  p.box(lifted(flat('#d8cfb2', .4), .2), [.07, .07, .02], [x + .22, y - .635, .01], .006)
  p.box(rubber(), [.045, .035, .022], [x + .22, y - .628, .03], .006)
}

// An enamel irrigator on its nail, the red rubber tube looped under it and clipped off.
export function irrigator(p: Parts, x: number, y: number, wall: number) {
  const z = wall - .075, red = lifted(flat('#7a2a20', .4), .2), can = lifted(enamel(), .14)
  p.turned(can, [[0, 0], [.06, 0], [.068, .012], [.068, .19], [.074, .196], [.064, .2], [.062, .016], [0, .016]], [x, y - .2, z], 28)
  p.add(lifted(flat('#25406a', .25), .2), new T.TorusGeometry(.071, .004, 8, 32).rotateX(Math.PI / 2), [x, y - .006, z])
  p.cord(iron(), [[x - .066, y - .01, z], [x - .03, y + .06, z + .02], [x, y + .085, wall - .02], [x + .03, y + .06, z + .02], [x + .066, y - .01, z]], .003)
  p.bar(iron(), [x, y + .082, wall], [x, y + .09, wall - .03], .004)
  p.cord(red, [[x, y - .2, z], [x + .02, y - .34, z], [x + .11, y - .52, wall - .04], [x + .16, y - .42, wall - .03], [x + .11, y - .22, wall - .02], [x + .09, y - .06, wall - .012], [x + .1, y - .3, wall - .02], [x + .08, y - .62, wall - .03]], .0065)
  p.bar(steel(), [x + .08, y - .62, wall - .03], [x + .078, y - .7, wall - .03], .009, .004)
}

export function theatreWindows({ main, back, floor }: NonNullable<ReturnType<typeof theatreRoom>>) {
  // The light well's casement, on the north wall of the corner: one leaf shut, one swung in.
  const well = new Parts()
  casement(well, 1, 1.2, 2.1, glass('#8fa79c', .42), [0, 1.25])
  const inner = well.group()
  inner.position.set(main.west + 1.4, floor, back.north)

  // The lane window: both leaves shut, a faded half curtain on a wire, the fan above and two things on the sill.
  const p = new Parts(), wide = 1.2, sill = .9, head = 2.15
  casement(p, wide, sill, head, reeded(), [0, 0])
  const fabric = lifted(cotton('#c4b594'), .16), rail = 1.6
  p.bar(steel(), [-wide / 2 - .04, rail, .115], [wide / 2 + .04, rail, .115], .0035)
  for (const [x, w, drop] of [[-.33, .54, .69], [.29, .6, .66]]) {
    p.add(fabric, cloth(w, drop, 7, .022), [x, rail - .006, .118])
    for (let i = 0; i < 6; i++) p.add(steel(), new T.TorusGeometry(.012, .0024, 5, 14).rotateY(Math.PI / 2), [x - w / 2 + .02 + i * (w - .04) / 5, rail, .115])
  }
  extractor(p, .3, 2.34)
  p.turned(lifted(enamel(), .12), [[0, 0], [.038, 0], [.042, .085], [.046, .088], [.036, .082], [.034, .008], [0, .008]], [-.46, sill, .05], 20)
  p.add(lifted(flat('#25406a', .25), .2), new T.TorusGeometry(.028, .006, 6, 16), [-.41, sill + .045, .05])
  p.turned(lifted(flat('#6a3a14', .15, .2), .2), [[0, 0], [.03, 0], [.03, .11], [.012, .14], [.012, .17], [0, .17]], [.45, sill, .045], 16)
  const lane = p.group()
  lane.position.set(main.west + 1.45, floor, main.south)
  lane.rotation.y = Math.PI
  return [inner, lane]
}
