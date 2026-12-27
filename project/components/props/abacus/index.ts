import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { shopFinish } from '../../../materials/shop-finish'

// A Chinese abacus (suanpan): two beads over the beam and five under it on every rod. Metres.
// The pivot is the middle of the underside and the long side runs along x.
export const abacusDepth = .176
const deep = abacusDepth, tall = .028, rail = .013, beam = -.028, thick = .0114

export function abacus(rods = 13, seed = 7) {
  const g = new T.Group(), r = random(seed), spacing = .0228
  const width = rods * spacing + rail * 2 + .006
  const wood = shopFinish('rosewood', .42, 0, '#b39c92'), dark = shopFinish('rosewood', .24, 0, '#d8b8a0')
  const brass = shopFinish('oldbrass', .38, .85)
  const parts = new Map<T.Material, T.BufferGeometry[]>()
  const add = (finish: T.Material, geometry: T.BufferGeometry, x: number, y: number, z: number) => {
    geometry.translate(x, y, z)
    const list = parts.get(finish) ?? []
    list.push(geometry.index ? geometry.toNonIndexed() : geometry)
    parts.set(finish, list)
  }
  // Grain runs along each length of the frame.
  const bar = (w: number, h: number, d: number) => new RoundedBoxGeometry(w, h, d, 2, .0025)
  for (const z of [-1, 1]) add(wood, bar(width, tall, rail), 0, tall / 2, z * (deep - rail) / 2)
  for (const x of [-1, 1]) add(wood, bar(deep - rail * 2, tall, rail).rotateY(Math.PI / 2), x * (width - rail) / 2, tall / 2, 0)
  add(wood, bar(width - rail * 2, .019, .008), 0, .0175, beam)
  // Brass plates fold over the four corners, each held by two pins.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const cx = x * (width / 2 - .012), cz = z * (deep / 2 - rail / 2)
    add(brass, new T.BoxGeometry(.025, .0012, rail + .0012), cx, tall + .0003, cz)
    add(brass, new T.BoxGeometry(rail + .0012, .0012, .016), x * (width - rail) / 2, tall + .0003, z * (deep / 2 - .02))
    for (const dx of [-.007, .007]) add(brass, new T.SphereGeometry(.0017, 8, 4), cx + dx, tall + .0009, cz)
  }
  const profile = [[.0024, -.0057], [.0074, -.005], [.0106, -.0017], [.0108, 0], [.0106, .0017], [.0074, .005], [.0024, .0057]]
  const bead = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 14).rotateX(Math.PI / 2)
  const front = deep / 2 - rail, back = -front
  for (let i = 0; i < rods; i++) {
    const x = (i - (rods - 1) / 2) * spacing
    add(brass, new T.CylinderGeometry(.0017, .0017, deep - rail, 6, 1, true).rotateX(Math.PI / 2), x, .016, 0)
    add(brass, new T.SphereGeometry(.0016, 6, 4), x, .0272, beam)
    // Beads rest against the frame. A few rods hold a sum, pushed up to the beam.
    const count = i > rods - 7 && r() < .8 ? 1 + Math.floor(r() * 4) : 0, five = r() < .25 && i > rods - 7
    for (let k = 0; k < 2; k++) {
      const z = five && k === 1 ? beam - .004 - thick / 2 : back + thick / 2 + (five ? 0 : k) * thick
      add(dark, bead.clone().rotateZ(r() * 6), x, .016, z)
    }
    for (let k = 0; k < 5; k++) {
      const z = k < count ? beam + .004 + thick / 2 + k * thick : front - thick / 2 - (4 - k) * thick
      add(dark, bead.clone().rotateZ(r() * 6), x, .016, z)
    }
  }
  for (const [finish, list] of parts) g.add(new T.Mesh(mergeGeometries(list), finish))
  return g
}
