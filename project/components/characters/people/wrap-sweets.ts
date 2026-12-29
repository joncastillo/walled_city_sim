import * as T from 'three'
import type { Person } from '.'
import { hand, handTurn, holdOf } from './pose'
import type { Side } from './skeleton'
import { finishedSweets, paperStack, wrappingPaper } from './wrapping-paper'

const { smoothstep } = T.MathUtils
const down = new T.Vector3(0, -1, 0)
const along = new T.Vector3(0, 0, 1)

// Solve against the two pads of a pinch. The ordinary hand target is at
// the knuckles. At that point a small piece disappears inside the palm.
function pinch(child: Person, side: Side, frame: T.Group) {
  const wrist = child.bones[`hand${side}`]
  const marker = new T.Vector3(), thumb = new T.Vector3(), goal = new T.Vector3(), error = new T.Vector3()
  const centre = new T.Vector3(), finger = new T.Vector3(), palm = new T.Vector3()
  const parent = new T.Quaternion(), twist = new T.Quaternion(), turn = new T.Quaternion()
  const index = child.jointsIn(side, 'index', 'pinch')[3].clone()
  const pad = child.jointsIn(side, 'thumb', 'pinch')[3].clone()
  const target = pad.sub(index).setLength(.011).add(index)
  const opposed = child.fingerTo(side, 'thumb', target, 'pinch')
  pad.copy(child.jointsIn(side, 'thumb', opposed)[3])
  const grip = child.fingerTo(side, 'index', index.sub(pad).setLength(.0105).add(pad), opposed)
  const offset = holdOf(side).sub(pad.lerp(child.jointsIn(side, 'index', grip)[3], .5))
  const sign = side === 'L' ? 1 : -1
  return (at: T.Vector3, angle: number, close: number, reach: number) => {
    child.shape(side, grip, close, 'rest')
    frame.getWorldQuaternion(parent)
    finger.set(.92, -.12 - reach * .57, sign * .84)
    palm.set(.17, -.56, sign * .94)
    turn.copy(parent).multiply(handTurn(side, finger, palm)).multiply(twist.setFromAxisAngle(down, angle))
    const aim = frame.localToWorld(at)
    goal.copy(offset).multiplyScalar(wrist.getWorldScale(marker).x).applyQuaternion(turn).add(aim)
    for (let pass = 0; pass < 3; pass++) {
      hand(child.bones, side, goal, turn, .49 + .12 * sign, true)
      child.tip(side, 'index', centre).lerp(child.tip(side, 'thumb', thumb), .5)
      error.subVectors(aim, centre)
      if (error.lengthSq() < .000001) break
      goal.addScaledVector(error, .78)
    }
    return frame.worldToLocal(centre)
  }
}

// The tray runs from x .26 to .46. The loose pink paper lies beyond
// its left edge. Keep a piece between the hands until the left hand lets go.
export function wrapSweets(frame: T.Group, child: Person, x: number, y: number, z: number) {
  const wrap = wrappingPaper()
  const piece = new T.Mesh(new T.IcosahedronGeometry(.0097, 1), new T.MeshStandardMaterial({ color: '#995220' }))
  piece.scale.set(1, .93, 1.38)
  piece.name = 'sweet'
  const stock = paperStack()
  stock.position.set(x + .019, y - .105, z - .155)
  stock.rotation.y = -.043
  const landing = new T.Vector3(x - .019, y - .091, z - .281)
  const { stack, roll: rollIntoPile } = finishedSweets(wrap, landing)
  frame.add(wrap, piece, stock, stack)
  const left = pinch(child, 'L', frame), right = pinch(child, 'R', frame)
  const axis = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), centre = new T.Vector3()
  const roll = new T.Quaternion()
  return (t: number, sway: number) => {
    const pick = 1 - smoothstep(t, .078, .29)
    const fold = smoothstep(t, .24, .49)
    const twist = smoothstep(t, .433, .577), finish = smoothstep(t, .548, .695)
    const across = smoothstep(t, .70, .875), letGo = smoothstep(t, .86, .935)
    const next = smoothstep(t, .90, 1)
    const rest = smoothstep(t, .711, .872) * (1 - next)
    const dip = 1 - smoothstep(t, .060, .188) + next
    centre.set(x + sway * .006, y + .029 * Math.sin(Math.PI * fold) + .005 * twist, z - .004 * sway)
    a.copy(centre).addScaledVector(along, -.021)
    a.x += .005 * finish
    a.y += .006 * twist
    a.lerp(b.set(x + .019, y - .084, z - .184), pick)
    a.y += .030 * Math.sin(Math.PI * pick)
    a.lerp(b.set(x - .019, y - .057, z - .302), across)
    a.y += .034 * Math.sin(Math.PI * across)
    a.lerp(b.set(x + .019, y - .084, z - .184), next)
    a.y += .039 * Math.sin(Math.PI * next)
    b.copy(centre).addScaledVector(along, .009 + .012 * fold)
    b.y += .01 * (1 - fold) - .006 * twist
    b.lerp(axis.set(x + .013, y - .048, z + .087), pick)
    b.lerp(axis.set(x - .043, y + .009, z + .126), rest)
    b.lerp(axis.set(x + .013, y - .048, z + .087), next)
    const l = left(a, .14 + .38 * finish - .26 * fold - .12 * across, 1 - .71 * letGo + .71 * next, .35 * dip + across - next)
    const r = right(b, -.33 - .31 * fold + .66 * twist - .35 * across, 1 - .49 * rest, dip)
    axis.subVectors(r, l).normalize().lerp(along, Math.max(across, pick)).normalize()
    wrap.position.copy(l).addScaledVector(axis, .021)
    wrap.position.y += .0105 * (1 - fold)
    wrap.quaternion.setFromUnitVectors(along, axis).multiply(roll.setFromAxisAngle(along, fold * .44 - twist * .21))
    wrap.morphTargetInfluences![0] = fold
    wrap.morphTargetInfluences![1] = finish
    wrap.morphTargetInfluences![2] = twist
    const drop = T.MathUtils.clamp((t - .859) * 53, 0, 1)
    if (drop) {
      wrap.position.lerp(landing, drop ** 2)
      wrap.quaternion.slerp(roll.setFromAxisAngle(along, .23), drop)
    }
    const slide = smoothstep(t, .878, .966)
    rollIntoPile(slide, wrap)
    piece.position.copy(r).lerp(wrap.position, smoothstep(t, .298, .405))
    piece.quaternion.copy(wrap.quaternion)
    wrap.visible = piece.visible = slide < 1
  }
}
