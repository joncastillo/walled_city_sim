import * as T from 'three'
import { batch, random, rod } from '../../../../../engine/objects'
import { tier } from '../../../../../engine/quality'
import { layout } from './layout'
import { nickel } from './chair'
import { hairCurler } from '../../../../components/props/hair-curler'

// The barber's rolling tray of curlers, at his elbow (study-9).
export function curlerStand(g: T.Group, at: { x: number, z: number } = layout.stand) {
  const merged = new T.Group(), room = new T.Group(), r = random(515)
  merged.userData.excludeFromBake = true
  room.position.set(at.x, 0, at.z)
  merged.add(room)
  rod(room, [0, 0, 0], [0, .024, 0], .12, nickel, 24)
  rod(room, [0, .02, 0], [0, .93, 0], .017, nickel, 12)
  const rim = [[0, .925], [.155, .925], [.165, .933], [.168, .995], [.172, 1], [.163, 1.002], [.156, .94], [0, .937]]
  room.add(new T.Mesh(new T.LatheGeometry(rim.map(([a, b]) => new T.Vector2(a, b)), 32), nickel))
  const colors = ['#c9929a', '#b9402f', '#d8b293', '#7a4a3c', '#c96a55']
  const count = tier === 'low' ? 12 : 30
  // A round tin lies on the floor of the tray. The rollers keep clear of it and of each other.
  const tin = { x: -.07, z: .045, r: .045 }
  rod(room, [tin.x, .938, tin.z], [tin.x, .961, tin.z], tin.r, '#b9402f', 20)
  const length = .064, radius = .0135, wide = radius * 2.3
  const layers: [T.Vector2, T.Vector2][][] = [[], [], []]
  // Points along one roller, close enough together to stand for its whole length.
  const along = ([a, b]: [T.Vector2, T.Vector2]) => [0, .2, .4, .6, .8, 1].map(k => a.clone().lerp(b, k))
  const touches = (one: [T.Vector2, T.Vector2], others: [T.Vector2, T.Vector2][]) =>
    others.some(other => along(one).some(p => along(other).some(q => p.distanceTo(q) < wide)))
  for (let i = 0; i < count; i++) {
    for (let tries = 0; tries < 80; tries++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * .125, turn = r() * 6.28
      const middle = new T.Vector2(d * Math.cos(a), d * Math.sin(a))
      const half = new T.Vector2(Math.cos(turn), -Math.sin(turn)).multiplyScalar(length / 2)
      const ends: [T.Vector2, T.Vector2] = [middle.clone().sub(half), middle.clone().add(half)]
      if (ends.some(p => p.length() > .15) || along(ends).some(p => p.distanceTo(new T.Vector2(tin.x, tin.z)) < tin.r + radius)) continue
      // The floor first. A roller lies on top only where there are others under it to carry it.
      const level = layers.findIndex(layer => !touches(ends, layer))
      if (level < 0) continue
      layers[level].push(ends)
      const curler = hairCurler(colors[i % colors.length], length, radius)
      curler.position.set(middle.x, .938 + radius * 1.13 + level * radius * 1.8, middle.y)
      curler.rotation.y = turn
      room.add(curler)
      break
    }
  }
  batch(merged)
  g.add(merged)
}
