import * as T from 'three'
import { batch, rod } from '../../../../../engine/objects'
import { tier } from '../../../../../engine/quality'
import { layout } from './layout'
import { nickel } from './chair'
import { rollerStack } from './roller-stack'

// The barber's rolling tray of curlers, at his elbow (study-9).
export function curlerStand(g: T.Group, at: { x: number, z: number } = layout.stand) {
  const merged = new T.Group(), room = new T.Group()
  merged.userData.excludeFromBake = true
  room.position.set(at.x, 0, at.z)
  merged.add(room)
  rod(room, [0, 0, 0], [0, .024, 0], .12, nickel, 24)
  rod(room, [0, .02, 0], [0, .93, 0], .017, nickel, 12)
  const rim = [[0, .925], [.155, .925], [.165, .933], [.168, .995], [.172, 1], [.163, 1.002], [.156, .94], [0, .94]]
  room.add(new T.Mesh(new T.LatheGeometry(rim.map(([a, b]) => new T.Vector2(a, b)), 32), nickel))
  const colors = ['#c9929a', '#b9402f', '#d8b293', '#7a4a3c', '#c96a55']
  // A round tin lies on the floor of the tray. The rollers keep clear of it and of each other.
  const tin = { x: -.07, z: .045, r: .045 }
  rod(room, [tin.x, .9401, tin.z], [tin.x, .961, tin.z], tin.r, '#b9402f', 20)
  // Separate patches inside the 156 mm dish, leaving room for the tin.
  const stacks = [
    [.033, -.003, 1.17, .0135, 4, 9],
    [.010, -.104, 1.64, .012, 3, 6],
    [.009, .103, 1.97, .012, 3, 5],
    [-.078, -.060, 1.60, .012, 3, 5],
    [.089, -.065, 1.51, .012, 2, 3],
    [.110, .023, 1.09, .012, 1, 1],
    [.081, .080, 2.46, .012, 1, 1],
  ]
  let i = 0
  const nextColour = () => colors[i++ % colors.length]
  for (const [x, z, angle, radius, base, full] of stacks) {
    const amount = tier === 'low' ? Math.floor(base / 2) + (base === 2 ? 0 : 1) : full
    rollerStack(room, x, .94, z, angle, radius, .064, base, amount, nextColour)
  }
  batch(merged)
  g.add(merged)
}
