import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { gloss, matte, metal, type Cell, type Parts } from './double-decker-bus-kit'
import { printedBox, type Skins } from './news-stand-goods'
import { cells, packCell } from './news-stand-print'
import { sheet } from './news-stand-timber'

// What a day's trade leaves on the pavement round the stand: a blown sheet of newsprint, the brown wrapper the
// morning's bundles came in, balls of paper, the seller's cigarette ends, a trodden pack, cut twine and bottle caps.
// All of it lies within the stand's own footprint or a hand's width outside, and a few millimetres clear of the
// ground, above the stand's soft shadow patch.

// A sheet lying on the ground, crumpled: w along x, d along z, rising by up to `high`.
function crumpled(w: number, d: number, high: number, seed: number) {
  const g = new T.PlaneGeometry(w, d, 7, 6).rotateX(-Math.PI / 2), at = g.attributes.position, r = random(seed)
  const a = r() * 6, b = r() * 6, c = 14 + r() * 10, e = 11 + r() * 9
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i)
    const fold = Math.abs(Math.sin(a + x * c + z * 5)) * .6 + Math.abs(Math.sin(b + z * e - x * 7)) * .4
    at.setY(i, .002 + high * fold * (.35 + r() * .65))
  }
  g.computeVertexNormals()
  return g
}

// A ball of screwed-up paper.
function ball(radius: number, seed: number) {
  const g = new T.IcosahedronGeometry(radius, 1), at = g.attributes.position, r = random(seed)
  const push = new Map<string, number>()
  for (let i = 0; i < at.count; i++) {
    const key = [at.getX(i), at.getY(i), at.getZ(i)].map(n => n.toFixed(4)).join()
    const f = push.get(key) ?? push.set(key, .68 + r() * .42).get(key)!
    at.setXYZ(i, at.getX(i) * f, at.getY(i) * f * .8, at.getZ(i) * f)
  }
  g.computeVertexNormals()
  return g
}

export function litter(k: Parts, sk: Skins) {
  const r = random(613)
  // Newsprint: one sheet blown against the trestle's front leg, one flat in front of the crate.
  k.add(crumpled(.36, .26, .028, 3), sk.print, { cell: cells.blank, turn: [.1, .5, 0], at: [-.52, .01, .44] })
  k.add(crumpled(.3, .2, .014, 8), sk.print, { cell: cells.blank, turn: [0, -.9, 0], at: [.3, .008, .43] })
  // The kraft wrapper of the morning's bundles, kicked under the table.
  k.add(crumpled(.5, .34, .05, 5), sk.rough, { cell: sheet.carton, turn: [0, .25, 0], at: [-.78, .008, .1], color: '#8f7450' })
  for (const [x, z, size] of [[-.06, .3, .034], [-.9, .43, .028], [.5, -.44, .03]]) {
    const cell: Cell = [cells.blank[0], cells.blank[1], cells.blank[0] + .08, cells.blank[1] + .06]
    k.add(ball(size, Math.round(x * 100) + 40), sk.print, { cell, at: [x, size * .62, z], turn: [r() * 3, r() * 6, 0] })
  }
  // Cigarette ends round the stool: a cork tip and a stub of paper, some trodden flat.
  for (let i = 0; i < 9; i++) {
    const x = .42 + r() * .5, z = .12 + r() * .36, a = r() * 6, flat = r() < .4 ? .55 : 1
    const dx = Math.cos(a), dz = Math.sin(a), y = .006 + .0042 * flat
    for (const [from, to, color] of [[0, .014, '#b9783a'], [.014, .02 + r() * .012, '#e6e0cf']] as const)
      k.add(new T.CylinderGeometry(.0042, .0042, to - from, 6, 1, false).rotateZ(Math.PI / 2), matte(),
        { scale: [1, flat, 1 / flat], turn: [0, -a, 0], at: [x + dx * (from + to) / 2, y, z + dz * (from + to) / 2], color })
  }
  // An empty pack, trodden.
  k.add(printedBox(.054, .007, .086, 'top', packCell(5), packCell(5)), sk.print, { turn: [0, .7, .04], at: [.93, .011, .4] })
  // Twine cut from the bundles.
  k.pipe(matte(), [[-.62, .01, .3], [-.55, .01, .34], [-.47, .011, .31], [-.4, .01, .36], [-.36, .01, .33]], .0035, { color: '#b9a888', sides: 4 })
  k.pipe(matte(), [[-.2, .01, .4], [-.14, .011, .45], [-.19, .01, .49], [-.26, .01, .46], [-.23, .01, .42]], .0035, { color: '#b9a888', sides: 4 })
  // Crown caps from the soft drinks the seller keeps under the case, and a spent match or two.
  for (const [x, z, up] of [[.06, .44, 1], [.44, .36, 0], [-.3, .46, 0]]) {
    k.add(new T.CylinderGeometry(.0135, .0155, .006, 12, 1, false), metal(), { at: [x, .009, z], turn: [up ? 0 : Math.PI, 0, 0], color: up ? '#b9382c' : '#a9aaa4' })
  }
  for (let i = 0; i < 4; i++) {
    const x = .5 + r() * .4, z = .2 + r() * .26, a = r() * 6
    k.rod(matte(), [x, .008, z], [x + Math.cos(a) * .04, .008, z + Math.sin(a) * .04], .0012, { color: i % 2 ? '#2a2420' : '#c9b98c', sides: 4 })
  }
  // An orange peel, dropped.
  k.add(new T.SphereGeometry(.03, 8, 4, 0, 2.2, .5, 1.1), gloss(), { scale: [1, .5, 1], turn: [Math.PI, .4, 0], at: [-.84, .018, .4], color: '#d9822a' })
}
