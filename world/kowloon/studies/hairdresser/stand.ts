import * as T from 'three'
import { batch, random, rod } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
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
  for (let i = 0; i < count; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * .115, turn = r() * 6.28
    const x = d * Math.cos(a), z = d * Math.sin(a), y = .952 + (i > count * .66 ? .03 : 0)
    const curler = hairCurler(colors[i % colors.length], .064, .0135)
    curler.position.set(x, y, z)
    curler.rotation.set(0, turn, (r() - .5) * .18)
    room.add(curler)
  }
  rod(room, [-.035, .985, .02], [-.035, 1.008, .02], .05, '#b9402f', 20)
  batch(merged)
  g.add(merged)
}
