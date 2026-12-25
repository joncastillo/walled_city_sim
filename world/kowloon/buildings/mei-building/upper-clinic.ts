// The 7/F consulting room: green gloss dado under cream distemper, worn small tiles, the limewashed slab, and the
// joinery and wiring on them. No photograph shows this room, so all of it is inferred. The furniture is in
// rooms/clinic.
import * as T from 'three'
import { about } from '../../../../engine/tag'
import { bar, cord, doorFrame, finish, grounded, onWall, socket, switchRun, windowFrame } from './flat-kit'
import { floorCovering } from './flat-floor'
import { slabCeiling, wallFace, type Area, type Face, type Scheme } from './flat-shell'
import { floorPlan } from './layout'
import { floorY, toiletDoor, toilets } from './plan'
import { clinic } from './rooms/clinic'
import { doorHead } from './rooms/module'

const scheme: Scheme = { upper: '#d9d3ba', dado: '#86a390', rail: 1.18, old: '#a7b9b4', render: '#938775' }

export function upperClinicRoom(parent: T.Object3D) {
  const placed = floorPlan(7).find(p => p.name === clinic.name)!, { room } = placed
  const g = new T.Group()
  g.position.set(placed.x, floorY(7), placed.z)
  g.userData.storey = 7
  g.userData.excludeFromBake = true
  parent.add(g)
  const { width: wide, depth: deep, door } = room, [east, south] = room.windows
  // The washroom stands in the south-west corner.
  const wc = toilets[1], wcEast = wc.east - placed.x, wcNorth = wc.north - placed.z, wcMid = (wc.west + wc.east) / 2 - placed.x
  const doorway = (mid: number): [number, number] => [mid - toiletDoor / 2, mid + toiletDoor / 2]
  const [wcFrom, wcTo] = doorway(wcEast - wcMid)
  const north: Face = { from: [0, 0], to: [wide, 0], seed: 701, holes: [{ u: [door!.from, door!.to], h: [0, doorHead] }],
    marks: [{ kind: 'hands', u: door!.to + .14, h: 1.1, w: .3, t: .55 }] }
  const eastFace: Face = { from: [wide, 0], to: [wide, deep], seed: 709, holes: [{ u: [east.from, east.to], h: [east.sill, east.head] }],
    marks: [{ kind: 'hands', u: 1.9, h: .3, w: .7, t: .4 }, { kind: 'rub', u: .55, h: .85, w: .7, t: .25 }] }
  const southFace: Face = { from: [wide, deep], to: [wcEast, deep], seed: 719,
    holes: [{ u: [wide - south.to, wide - south.from], h: [south.sill, south.head] }],
    marks: [{ kind: 'rub', u: .9, h: .85, w: 1.4, t: .22 }] }
  const washSide: Face = { from: [wcEast, deep], to: [wcEast, wcNorth - .004], seed: 727,
    // The shower behind has soaked through the foot of this partition.
    marks: [{ kind: 'seep', u: .75, h: .32, w: .9, t: .75 }, { kind: 'damp', u: .9, h: .18, w: .45, t: .3 }, { kind: 'hands', u: .7, h: .25, w: .9, t: .55 }] }
  const washFront: Face = { from: [wcEast + .004, wcNorth], to: [0, wcNorth], seed: 733, holes: [{ u: [wcFrom, wcTo], h: [0, doorHead] }],
    marks: [{ kind: 'hands', u: wcTo + .08, h: 1.1, w: .22, t: .4 }, { kind: 'hands', u: .1, h: .2, w: .3, t: .5 },
      { kind: 'seep', u: wcTo + .12, h: .22, w: .4, t: .5 }] }
  const west: Face = { from: [0, wcNorth], to: [0, 0], seed: 739,
    marks: [{ kind: 'hands', u: .5, h: .7, w: .5, t: .5 }, { kind: 'grease', u: 1.3, h: 1.0, w: .3, t: .3 }] }
  const area: Area = { size: [wide, deep], rects: [[0, wide, 0, wcNorth], [wcEast, wide, wcNorth, deep]] }

  about(g, 'home-walls', () => {
    for (const face of [north, eastFace, southFace, washSide, washFront, west]) wallFace(g, face, scheme)
    slabCeiling(g, area, 743, [[3, 3.1, .55], [.7, 1.9, .4]], [])
    // Cream and grey-green squares, worn from the door to the table, with old iodine and mercurochrome spills.
    floorCovering(g, area, { kind: 'tiles', seed: 751, colours: ['#bdb59a', '#87907f'], path: [[.65, .1], [1.2, 1.3], [1.9, 2.1], [2.6, 2.4]],
      spills: [[2.55, 1.75, .22, '#5a2408'], [.45, 1.75, .3, '#2a2418'], [1.75, 1.0, .16, '#6a1410']] })
    for (const [kind, x, z, , w, d] of clinic.items) if (w && d && !['doctor', 'childpatient', 'waiting'].includes(kind)) grounded(g, x, z, w, d)
    const front = onWall(g, north)
    doorFrame(front, door!.from, door!.to, doorHead)
    switchRun(front, door!.to + .11, 1.32, 2.5)
    for (const [face, window, from, curtain] of [[eastFace, east, east.from, ['#8aa596', '#96b0a1']], [southFace, south, wide - south.to, null]] as const) {
      windowFrame(onWall(g, face), from, from + window.to - window.from, window.sill, window.head, curtain as [string, string] | null)
    }
    socket(onWall(g, eastFace), .2, .42)
    socket(onWall(g, west), wcNorth - 1.02, .42)
    // Flex on china cleats from the switch run to the tube and the fan.
    const flex = finish('#d5cdb4', .6, 0, 'braid'), china = finish('#d9d4c0', .3, 0, 'china'), sx = door!.to + .11
    cord(g, [[sx, 2.49, .02], [sx, 2.508, .05], [1.65, 2.5, .72], [2.1, 2.508, 1.1], [2.18, 2.5, 1.75], [2.4, 2.508, 2.4]], .0045, flex)
    for (const [x, z] of [[1.65, .72], [2.1, 1.1], [2.18, 1.75]]) bar(g, [x, 2.516, z], [x, 2.496, z], .012, china)
  })
}
