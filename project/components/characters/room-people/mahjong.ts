import * as T from 'three'
import { tiles, tileSize } from '../../household/mahjong/tiles'
import type { Person } from '../people'
import { handTurn, palmOf } from '../people/pose'
import { between } from '../people/holds'
import { pinch } from './fingers'
import { hands, soft, type Way } from './hands'

const { wide, long, thick } = tileSize
const cloth = .735
export const flatY = cloth + thick / 2
const slot = (i: number) => (i - 6.5) * (wide + .001)

export function playingTile(face: number, standing = false) {
  // Centre the shared tile on its pivot. The seated player looks along +Z.
  return tiles([{
    x: 0, y: -(standing ? long : thick) / 2, z: 0, yaw: standing ? Math.PI : 0,
    pose: standing ? 'standing' : 'up', face,
  }])
}

export function rackPosition(at: T.Vector3, i: number, move: { from: number, to: number, s: number } | null) {
  at.set(slot(i), cloth + long / 2, .355)
  if (move?.from !== i) return
  // Lift straight out of the row, cross above the other tiles, then lower into the gap.
  const s = move.s, cross = soft((s - .4) / .26)
  at.x = T.MathUtils.lerp(slot(i), slot(move.to), cross)
  at.y += (long + .009) * soft((s - .25) / .15) * soft((.81 - s) / .15)
}

// Three groups sweep past each other. Leave a tile diagonal between paths,
// including the small radial drift and the uneven spacing within each group.
export function washTile(tile: T.Group, i: number, seconds: number) {
  const ring = i < 5 ? 0 : i < 14 ? 1 : 2
  const count = [5, 9, 14][ring]
  const phase = i * 2 * Math.PI / count
  const t = seconds * soft(seconds / .8)
  const angle = phase + t * [1.7, 1.24, .93][ring] + .05 * Math.sin(3 * t + i)
  const radius = .05 + .062 * ring + .005 * Math.sin(4 * t + i)
  tile.position.set(radius * Math.cos(angle), flatY + .0004, .7 + radius * Math.sin(angle))
  tile.rotation.set(i % 4 ? Math.PI : 0, angle * 1.7 + i, 0)
}

// Grip an upright tile across its thickness and a flat tile by its edges.
// Keep the wrist near its palm-down pose by choosing the nearer side for the thumb.
export function tileGrip(self: Person, g: T.Group, standing: boolean) {
  const arm = hands(g, self)
  const shape = pinch(self, 'R', (standing ? thick : wide) + .014)
  const centre = between(self, 'R', shape)
  const turn = handTurn('R', new T.Vector3(.32, -.48, .82), new T.Vector3(.14, -1, -.12))
  const axis = self.jointsIn('R', 'index', shape)[3].sub(centre).normalize().applyQuaternion(turn)
  const target = standing ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0)
  if (axis.dot(target) < 0) target.negate()
  turn.premultiply(new T.Quaternion().setFromUnitVectors(axis, target))
  const fingers = new T.Vector3(0, -1, 0).applyQuaternion(turn).toArray() as Way
  const palm = palmOf('R').applyQuaternion(turn).toArray() as Way
  const inverse = turn.invert(), point = new T.Vector3(), world = new T.Quaternion()
  const rotation = new T.Quaternion()
  function place(at: T.Vector3, weight: number, hover = 0) {
    point.copy(at)
    point.y += (standing ? long / 2 - .008 : 0) + hover
    arm.place('R', point, fingers, palm, weight, centre)
  }
  // Once clear of the table, keep the tile rigid relative to the hand as the wrist rolls.
  function carry(tile: T.Group, weight: number) {
    arm.inHand('R', centre, point)
    tile.position.lerp(point, weight)
    g.getWorldQuaternion(world).invert()
    world.multiply(self.bones.handR.getWorldQuaternion(rotation)).multiply(inverse)
    tile.quaternion.slerp(world, weight)
  }
  return { shape, place, carry }
}
