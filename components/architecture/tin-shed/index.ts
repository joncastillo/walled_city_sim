import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { reclaimed } from '../../../materials/reclaimed'
import { aged } from '../../../materials/oxidation'
import { painted } from '../../../materials/painted'
import { roofSheet } from '../roof-sheet'

// A squatters' store room on a roof: patched sheet walls on a timber frame, a plank door,
// a barred window and a tin roof weighed down with bricks. Metres. Origin at the centre of its floor, front at -Z.
export function tinShed(width = 1.3, height = .95, depth = 1, seed = 1) {
  const g = new T.Group(), r = random(seed * 367 + 23), timber = reclaimed(3), iron = aged('#3f382e')
  const tints = ['#9a9d8f', '#8c6a50', '#66807a', '#a8a59a', '#7a7f86']
  const wall = (w: number, h: number, x: number, z: number, yaw: number) => {
    // Overlapping sheets of different age, ridges upright.
    for (let at = -w / 2; at < w / 2 - .01;) {
      const span = Math.min(w / 2 - at, .3 + r() * .22)
      const sheet = roofSheet(span + .03, h, tints[Math.floor(r() * tints.length)], r)
      const holder = new T.Group()
      holder.position.set(x, h / 2, z)
      holder.rotation.y = yaw
      sheet.rotation.x = -Math.PI / 2
      sheet.position.set(at + span / 2, 0, -.006 - r() * .012)
      sheet.scale.y = .35
      holder.add(sheet)
      g.add(holder)
      at += span
    }
  }
  wall(width, height, 0, -depth / 2, 0)
  wall(width, height + .08, 0, depth / 2, Math.PI)
  wall(depth, height, -width / 2, 0, Math.PI / 2)
  wall(depth, height, width / 2, 0, -Math.PI / 2)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, [sx * width / 2, height / 2, sz * depth / 2], [.055, height, .055], timber)
  const front = -depth / 2 - .065, door = width * .14
  box(g, [-door, height * .4, front + .02], [.4, height * .8, .018], '#1d1b17')
  for (let i = 0; i < 4; i++) box(g, [-door - .15 + i * .1, height * .39, front + (i % 2) * .003], [.092, height * .76 - r() * .03, .02], reclaimed(i))
  for (const y of [.16, .58]) box(g, [-door, height * y, front - .016], [.4, .045, .014], timber)
  rod(g, [-door + .14, height * .42, front - .012], [-door + .14, height * .42, front - .045], .016, iron, 8)
  const wx = width * .28
  box(g, [wx, height * .58, front + .02], [.34, .3, .02], '#202a2b')
  for (const e of [-1, 1]) {
    box(g, [wx, height * .58 + e * .16, front], [.39, .028, .035], timber)
    box(g, [wx + e * .18, height * .58, front], [.028, .3, .035], timber)
  }
  for (let i = -2; i <= 2; i++) rod(g, [wx + i * .065, height * .43, front - .014], [wx + i * .065, height * .73, front - .014], .006, iron, 6)
  const top = roofSheet(width + .26, depth + .34, tints[seed % tints.length], r)
  top.position.y = height + .085
  top.rotation.x = -.09
  g.add(top)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * width * .28 + (r() - .5) * .1, z = (r() - .5) * depth * .7
    const brick = box(g, [x, height + .12 + z * .09, z], [.19, .06, .09], painted('hollowblock', i % 2 ? '#c8907a' : '#b8b2a4', .5))
    brick.rotation.set(-.09, r() * 3, 0)
  }
  // A drum for water off the low eave, with its hoops.
  const drum = painted('iron', '#6d8aa0', .7), x = width / 2 + .2
  rod(g, [x, 0, -depth * .2], [x, .55, -depth * .2], .17, drum, 20)
  for (const y of [.03, .2, .38, .54]) {
    const hoop = new T.Mesh(new T.TorusGeometry(.173, .008, 5, 28), iron)
    hoop.rotation.x = Math.PI / 2
    hoop.position.set(x, y, -depth * .2)
    g.add(hoop)
  }
  return g
}
