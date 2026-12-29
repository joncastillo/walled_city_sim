import * as T from 'three'
import { box, light } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { shadeLift } from '../../../../components/architecture/self-light'
import { paintedLeaf } from '../../../../components/architecture/painted-leaf'
import { litRoom } from '../../../../components/architecture/lit-room'
import { wallTube } from '../../../../components/household/wall-tube'
import { westRecess } from './plan'
import { creamPillar, greenStrip, litRender } from './west-paint'

// The open door of the west recess after Girard's Kwong Ming Street alley (moma96): a lit room behind it, its leaf
// swung in, a tube over the head and the painted pillar beside it. The photo shows the door on a left-hand wall;
// here it stands on the west wall, so the same order reads near to far looking south.
export function westDoorway(g: T.Group, scene: T.Scene) {
  const door = westRecess.door, front = -.87, back = -1.5, floor = .4215
  const put = <O extends T.Object3D>(object: O, id: string, x: number, y: number, z: number, yaw = 0) => {
    object.position.set(x, y, z)
    object.rotation.y = yaw
    g.add(tag(object, id))
    return object
  }

  // The pillar: its face to the lane and its return, each 2 mm proud of the pier.
  const north = door - .528, end = westRecess.start
  put(creamPillar(north - end, 3.236), 'lane-recess-wall', front + .002, 1.62, (end + north) / 2, Math.PI / 2)
  put(greenStrip(front - back - .006, 3.236), 'lane-recess-wall', (front + back) / 2 - .001, 1.62, end - .002, Math.PI)

  // Inside: the lit room, its things slid a little so they stand clear of the leaf. Its front is just behind the
  // jambs' face and its back just proud of the bills on the old wall behind, so nothing of theirs comes through.
  put(litRoom({ width: .91, high: 1.878, deep: .55, aside: .06 }), 'lane-steel-door', front - .01, floor + .003, door, Math.PI / 2)
  const concrete = new T.MeshStandardMaterial({ color: '#4a443a', roughness: .9 })
  tag(box(g, [-1.455, floor - .016, door], [.088, .03, .906], concrete), 'lane-steel-door')
  tag(box(g, [-1.19, 2.312, door], [.6, .012, .906], concrete), 'lane-steel-door')
  light(scene, [-1.14, 1.95, door - .1], '#ffe6c4', .7, 1.9)

  // The leaf, hinged on the far jamb and swung right back inside, so nothing stands out into Mei's way and the
  // walker sees past it into the room.
  put(paintedLeaf(.49, 1.84), 'lane-steel-door', -.9, floor + .006, door + .43, Math.PI / 2)

  // A projecting ledge over the head, and a small latch keeper on the near jamb.
  const frame = new T.MeshStandardMaterial({ color: '#1b1d1d', roughness: .5, metalness: .4 })
  shadeLift(tag(box(g, [front + .018, 2.465, door], [.034, .022, 1.1], frame), 'lane-steel-door'), .1)
  const keeper = new T.MeshStandardMaterial({ color: '#2b2a27', roughness: .45, metalness: .6 })
  tag(box(g, [-.842, 1.6, door - .49], [.022, .062, .045], keeper), 'lane-steel-door')
  tag(box(g, [-.829, 1.612, door - .49], [.006, .014, .014], new T.MeshStandardMaterial({ color: '#8f8b7c', roughness: .3, metalness: .8 })), 'lane-steel-door')

  // The lit render over the door.
  const high = { bottom: 2.48, top: 3.236 }, wide = .916
  put(litRender(wide, high.top - high.bottom, [.55, 1]),
    'lane-recess-wall', front + .0015, (high.bottom + high.top) / 2, door, Math.PI / 2)
  // The slanting tube hangs on two stems from the pipe brackets, just out from the head, where it can be seen
  // below the pipes.
  const a = { y: 2.232, z: door - .3 }, b = { y: 2.11, z: door + .2 }, out = -.47
  const from = g.children.length
  wallTube(g, [out, a.y, a.z], [out, b.y, b.z], [0, .03, 0])
  for (const end of [a, b]) box(g, [out, (end.y + 2.27) / 2, end.z + (end === a ? -.022 : .022)], [.008, 2.27 - end.y + .012, .008], frame)
  box(g, [out - .006, 2.262, door - .05], [.03, .012, 1.11], frame)
  for (const part of g.children.slice(from)) tag(part, 'lane-tube-light')
  light(scene, [out + .06, 2.02, door - .08], '#dfeaf0', 1.9, 3.6)
}
