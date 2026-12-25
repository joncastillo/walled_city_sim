// The painted walls and wash room partitions of the two homes on 8/F: a dado in gloss paint under smoked
// distemper, door and window edges handled for years, and the switch by each door. The colours and wear are
// inferred; no photo shows these rooms. Added after the light is baked, as the fittings are.
import type * as T from 'three'
import { doorFrame, onWall, socket, switchRun } from './flat-kit'
import { wallFace, type Face, type Scheme } from './flat-shell'
import { floorPlan } from './layout'
import { floorY, toiletDoor, toilets } from './plan'
import { altarRoom } from './rooms/altar-room'
import { doorHead } from './rooms/module'
import { oldResidentsRoom } from './rooms/old-residents-room'

// A room's wash room takes one of its south corners. Faces run left to right as seen from inside the room, in its
// own metres.
function room(name: string, wash: typeof toilets[number]) {
  const placed = floorPlan(8).find(p => p.name === name)!
  const { width: wide, depth: deep, door, windows } = placed.room
  const west = wash.west - placed.x, east = wash.east - placed.x, north = wash.north - placed.z
  const hole = (side: string, mirrored = false) => windows.filter(w => w.side === side).map(w => ({
    u: (mirrored ? [wide - w.to, wide - w.from] : [w.from, w.to]) as [number, number], h: [w.sill, w.head] as [number, number],
  }))
  // The wash room's door, as a distance from 'from' along its front wall.
  const mid = (west + east) / 2
  const washDoor = (from: number): Face['holes'] => [{ u: [Math.abs(from - mid) - toiletDoor / 2, Math.abs(from - mid) + toiletDoor / 2], h: [0, doorHead] }]
  return { placed, wide, deep, door: door!, west, east, north, hole, washDoor }
}

function altar(g: T.Object3D) {
  const { wide, deep, door, east, north, hole, washDoor } = room(altarRoom.name, toilets[1])
  // Cream over an oxblood dado, browned above the shrine by incense.
  const scheme: Scheme = { upper: '#d2c6a4', dado: '#8a3d2e', rail: 1.02, old: '#97a68c', render: '#8b857a' }
  const back: Face = { from: [0, 0], to: [wide, 0], seed: 801, holes: [{ u: [door.from, door.to], h: [0, doorHead] }],
    marks: [{ kind: 'soot', u: 2.22, h: 2.2, w: 1.4, t: .7 }, { kind: 'hands', u: door.to + .12, h: 1.1, w: .24, t: .5 }] }
  const faces: Face[] = [back,
    { from: [wide, 0], to: [wide, deep], seed: 803, holes: hole('east'),
      marks: [{ kind: 'soot', u: .4, h: 2.15, w: .8, t: .7 }, { kind: 'soot', u: 3.05, h: 2.3, w: .6, t: .5 }] },
    { from: [wide, deep], to: [east, deep], seed: 809, holes: hole('south', true),
      marks: [{ kind: 'rub', u: .6, h: .5, w: .9, t: .4 }] },
    { from: [east, deep], to: [east, north - .004], seed: 811,
      marks: [{ kind: 'damp', u: .5, h: .25, w: .7, t: .5 }] },
    { from: [east + .004, north], to: [0, north], seed: 821, holes: washDoor(east + .004),
      marks: [{ kind: 'hands', u: east - .08, h: 1.05, w: .2, t: .4 }] },
    { from: [0, north], to: [0, 0], seed: 823,
      marks: [{ kind: 'hands', u: north - .1, h: 1.2, w: .24, t: .5 }, { kind: 'rub', u: .9, h: .8, w: 1.1, t: .25 }] },
  ]
  for (const face of faces) wallFace(g, face, scheme)
  doorFrame(onWall(g, back), door.from, door.to, doorHead, '#6b2c22')
  // On the west wall beside the door: the north wall there is hung with a scroll.
  switchRun(onWall(g, faces[5]), north - .12, 1.32, 2.5)
}

function oldResidents(g: T.Object3D) {
  const { wide, deep, door, west, north, hole, washDoor } = room(oldResidentsRoom.name, toilets[0])
  // Green dado gone dull, the family's stove and beds rubbed into it.
  const scheme: Scheme = { upper: '#cbc6ac', dado: '#66877a', rail: 1.16, old: '#b7a077', render: '#847e72' }
  const side: Face = { from: [wide, 0], to: [wide, north], seed: 827, holes: [{ u: [door.from, door.to], h: [0, doorHead] }],
    marks: [{ kind: 'grease', u: 1.75, h: 1.15, w: .6, t: .8 }, { kind: 'soot', u: 1.75, h: 2.0, w: .7, t: .7 },
      { kind: 'hands', u: door.to + .12, h: 1.1, w: .24, t: .5 }] }
  const faces: Face[] = [side,
    { from: [0, 0], to: [wide, 0], seed: 829,
      marks: [{ kind: 'soot', u: .35, h: 2.25, w: .7, t: .5 }, { kind: 'rub', u: 1.7, h: .7, w: 1.4, t: .3 }] },
    { from: [wide + .004, north], to: [west - .004, north], seed: 839, holes: washDoor(wide + .004),
      marks: [{ kind: 'hands', u: wide - west - .08, h: 1.05, w: .2, t: .4 }] },
    { from: [west, north - .004], to: [west, deep], seed: 853,
      marks: [{ kind: 'damp', u: .6, h: .3, w: .8, t: .55 }] },
    { from: [west, deep], to: [0, deep], seed: 857, holes: hole('south', true).map(h => ({ ...h, u: [h.u[0] - (wide - west), h.u[1] - (wide - west)] as [number, number] })) },
    { from: [0, deep], to: [0, 0], seed: 859,
      marks: [{ kind: 'rub', u: 1.0, h: .85, w: 1.5, t: .3 }, { kind: 'rub', u: 2.9, h: .6, w: 1.4, t: .35 }, { kind: 'hands', u: 4.1, h: 1.2, w: .5, t: .5 }] },
  ]
  for (const face of faces) wallFace(g, face, scheme)
  doorFrame(onWall(g, side), door.from, door.to, doorHead, '#4d5f4c', 'right')
  switchRun(onWall(g, side), door.to + .13, 1.32, 2.5)
  socket(onWall(g, faces[5]), deep - 1.06, .42)
}

export function eighthWalls(g: T.Object3D) {
  const rooms = floorPlan(8)
  for (const [name, build] of [[altarRoom.name, altar], [oldResidentsRoom.name, oldResidents]] as const) {
    const placed = rooms.find(p => p.name === name)!, own = g.clone(false)
    own.position.set(placed.x, floorY(8), placed.z)
    g.add(own)
    build(own)
  }
}
