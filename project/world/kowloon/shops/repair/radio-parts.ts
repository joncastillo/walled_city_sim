import * as T from 'three'
import { ferriteAerial, partFinishes, resistor, transistor, valve } from '../../../../components/props/electronic-parts'
import { radioBoard } from '../../../../components/props/electronic-parts/board'
import { partsCabinet } from '../../../../components/props/electronic-parts/cabinet'
import { discCapacitor, knob, looseElectrolytic, loudspeaker, tuningGang } from '../../../../components/props/electronic-parts/loose'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { box, random, rod } from '../../../../../engine/objects'
import { shopFinish } from '../../../../materials/shop-finish'

// Heights things rest at: the bench boards under their wear film, and the flat of the newspaper.
const bench = .8458, paper = .8481

// The loose stock of the bench, in the stall's frame: a board out of a set, a speaker, tuning capacitor and knobs,
// small parts shaken out beside them, spare valves by their cartons, a screw tray and a drawer cabinet.
export function radioParts(g: T.Group, strew: () => number) {
  const r = random(833)
  const shade = (x: number, z: number, w: number, d: number) => {
    const patch = contactShadow(w, d)
    patch.position.set(x, bench + .0004, z)
    g.add(patch)
  }
  // A printed circuit board out of a set, its parts still soldered on, clear of the coin tin and the message pad.
  const board = radioBoard()
  board.position.set(2.832, bench, -4.9)
  g.add(board)
  const underBoard = contactShadow(.21, .155)
  underBoard.position.set(2.832, bench - .0001, -4.9)
  g.add(underBoard)

  // The larger parts lie at the front left, where a walker sees them first.
  shade(2.675, -4.688, .09, .09)
  loudspeaker(g, 2.675, bench, -4.688, .033, .5)
  shade(2.582, -4.703, .07, .06)
  tuningGang(g, 2.582, bench, -4.703, 1.42)
  knob(g, 2.487, bench, -4.704, .013, '#1d1b18', 2.2)
  knob(g, 2.52, bench, -4.717, .0105, '#cfc6ac', .6)
  valve(g, 2.56, bench, -4.661, .05, true, -.1)
  ferriteAerial(g, 2.56, bench, -4.888, .05)
  strewn(g, strew)

  // Spare valves standing in their rows on the boards, past the edge of the newspaper.
  for (let i = 0; i < 8; i++) {
    const x = 3.705 + (i % 4) * .043 + (r() - .5) * .006
    valve(g, x, bench, -4.855 + Math.floor(i / 4) * .052, .038 + r() * .028)
  }
  // Two cartons the spares came in, one open with its valve still inside.
  carton(g, 3.89, -4.84, .3, false)
  carton(g, 3.878, -4.788, -.15, true)
  shade(3.885, -4.815, .07, .11)

  tray(g, r, 2.56, -4.8)
  shade(2.56, -4.8, .25, .16)

  const cabinet = partsCabinet()
  cabinet.position.set(3.7, .845, -5.25)
  g.add(cabinet)
  shade(3.7, -5.25, .38, .16)
  const note = shelfTag('\u96f6\u4ef6\u52ff\u52d5', '\u2022', .075)
  note.position.set(3.7, 1.095, -5.19)
  note.rotation.z = -.05
  g.add(note)
}

// Small parts shaken out where the bench is free: by the big parts, between the board and the soldering kit,
// and on the newspaper in front of the open set. The stall's own stream is drawn as before, so later stock
// stays put; a part that would land on another is left out.
function strewn(g: T.Group, strew: () => number) {
  const f = partFinishes(), tones = ['#2c4a7a', '#1c1a18', '#8a8c84']
  const zones: [number, number, number, number, number][] = [
    [2.47, 2.72, -4.712, -4.662, bench], [2.755, 2.862, -4.76, -4.67, bench], [3.42, 3.52, -4.745, -4.71, paper]]
  // What already lies in those places, as circles: speaker, tuning capacitor, knobs and the valve on its side.
  const down: [number, number, number][] = [[2.675, -4.688, .05], [2.582, -4.703, .05], [2.487, -4.704, .03], [2.52, -4.717, .027],
    [2.54, -4.663, .032], [2.5, -4.667, .032]]
  for (let i = 0; i < 46; i++) {
    const u = strew(), v = strew()
    const [a, b, c] = i % 3 ? [strew(), strew(), strew()] : [.5, .5, (i * .37) % 1]
    const [x0, x1, z0, z1, top] = zones[u < .25 ? 0 : u < .75 ? 1 : 2], along = u < .25 ? u * 4 : u < .75 ? u * 2 - .5 : u * 4 - 3
    const x = x0 + along * (x1 - x0), z = z0 + v * (z1 - z0), yaw = c * 6.3
    if (down.some(([px, pz, rad]) => Math.hypot(x - px, z - pz) < rad)) continue
    down.push([x, z, .034])
    if (i % 3 === 1) resistor(g, x, top, z, yaw, i)
    else if (i % 3 === 2 && a > .5) transistor(g, x, top, z, yaw)
    else if (i % 3 === 2) looseElectrolytic(g, x, top, z, yaw, .004 + b * .003, .011 + a * .012, tones[Math.floor(b * 3)])
    else if (i % 2) discCapacitor(g, x, top, z, yaw, i % 4 === 1 ? '#c9762a' : '#b58a4a')
    else rod(g, [x, top, z], [x, top + .0022, z], .0042, i % 4 ? f.tin : f.copper, 6)
  }
}

// A valve carton of printed board standing on end: closed, or open with a flap up and the valve showing.
function carton(g: T.Group, x: number, z: number, yaw: number, open: boolean) {
  const c = new T.Group(), card = shopFinish('greyboard', .82, 0, '#c79a3c', .3), w = .033, tall = .076, skin = .0008
  for (const s of [-1, 1]) {
    box(c, [0, tall / 2, s * (w - skin) / 2], [w, tall, skin], card)
    box(c, [s * (w - skin) / 2, tall / 2, 0], [skin, tall, w - skin * 2], card)
  }
  box(c, [0, skin / 2, 0], [w - skin * 2, skin, w - skin * 2], card)
  box(c, [0, .038, w / 2 + .0003], [w, .03, .0006], '#8e2a1e')
  box(c, [0, .048, w / 2 + .0007], [.024, .004, .0006], '#e8dab2')
  if (open) {
    valve(c, 0, skin, 0, .042)
    const flap = box(c, [0, tall + .013, -w / 2 - .007], [w - .001, skin, .03], card)
    flap.rotation.x = 1.1
    const tuck = box(c, [w / 2 + .0114, tall + .0062, 0], [.026, skin, w - .004], card)
    tuck.rotation.z = .5
  } else box(c, [0, tall + skin / 2, 0], [w, skin, w], card)
  c.position.set(x, bench, z)
  c.rotation.y = yaw
  g.add(c)
}

// Pressed tin tray in two wells with a rolled rim: steel screws and nuts in one, brass in the other.
function tray(g: T.Group, r: () => number, x: number, z: number) {
  const f = partFinishes(), tin = shopFinish('tinplate', .44, .6, '#8b8f86', .3), w = .2, d = .12, tall = .03, skin = .002
  const floor = bench + .003
  box(g, [x, bench + .0015, z], [w - skin * 2, .003, d - skin * 2], tin)
  for (const s of [-1, 1]) {
    box(g, [x, bench + tall / 2, z + s * (d - skin) / 2], [w, tall, skin], tin)
    box(g, [x + s * (w - skin) / 2, bench + tall / 2, z], [skin, tall, d - skin * 2], tin)
    rod(g, [x - w / 2, bench + tall, z + s * (d - skin) / 2], [x + w / 2, bench + tall, z + s * (d - skin) / 2], .0017, tin, 8)
    rod(g, [x + s * (w - skin) / 2, bench + tall, z - d / 2], [x + s * (w - skin) / 2, bench + tall, z + d / 2], .0017, tin, 8)
  }
  box(g, [x, bench + .003 + (tall - .007) / 2, z], [skin, tall - .007, d - skin * 2], tin)
  for (let i = 0; i < 96; i++) {
    const side = i % 2 ? 1 : -1, px = x + side * (.014 + r() * .064), pz = z + (r() - .5) * (d - .034), a = r() * 6.3
    const metal = side > 0 ? f.copper : f.tin, y = floor + .0028 + r() * .005
    if (i % 6 === 0) rod(g, [px, floor, pz], [px, floor + .0024, pz], .0032, metal, 6)
    else {
      rod(g, [px, y, pz], [px + Math.cos(a) * .011, y + r() * .003, pz + Math.sin(a) * .011], .0011, metal, 5)
      rod(g, [px, y, pz], [px + Math.cos(a) * .0016, y, pz + Math.sin(a) * .0016], .0027, metal, 7)
    }
  }
}
