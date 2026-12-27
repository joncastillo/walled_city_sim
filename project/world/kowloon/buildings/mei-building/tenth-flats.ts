// The two households on 10/F: their walls, floors, ceilings and lamps, each then fitted out in its own file.
import * as T from 'three'
import { about } from '../../../../../engine/tag'
import { lampFitting } from './fittings'
import { bar, cord, finish, grounded } from './flat-kit'
import { floorPlan } from './layout'
import { floorCovering } from './flat-floor'
import { doorSill } from './floor-wear'
import { frameOf, slabCeiling, wallFace, type Face } from './flat-shell'
import { floorY } from './plan'
import { tenthLanding } from './tenth-landing'
import { bunkShell } from './tenth-bunk'
import { tenthLamps } from './tenth-lamps'
import { washShell } from './tenth-wash'
import { bunkFlat } from './rooms/bunk-flat'
import { washingFlat } from './rooms/washing-flat'

// Furniture that stands clear of the floor casts no contact patch.
const hung = new Set(['hungbed', 'hungbed2'])

// A sill in every opening that reaches the floor.
function sills(g: T.Object3D, face: Face) {
  const { along } = frameOf(face), at = (u: number): [number, number] => [face.from[0] + along[0] * u, face.from[1] + along[1] * u]
  for (const { u: [a, b], h: [low] } of face.holes ?? []) if (!low) doorSill(g, at(a), at(b))
}

export function tenthFlats(parent: T.Object3D) {
  tenthLanding(parent)
  const rooms = floorPlan(10), y = floorY(10)
  const glass = new T.MeshBasicMaterial({ color: '#eef4e4' })
  for (const [i, [shell, fitting]] of ([[bunkShell, bunkFlat], [washShell, washingFlat]] as const).entries()) {
    const room = rooms.find(p => p.name === fitting.name)!, g = new T.Group()
    g.position.set(room.x, y, room.z)
    g.userData.storey = 10
    g.userData.excludeFromBake = true
    parent.add(g)
    about(g, 'home-roof-extension', () => {
      for (const face of shell.faces) wallFace(g, face, shell.scheme)
      floorCovering(g, shell.area, shell.floor)
      for (const face of shell.faces) sills(g, face)
      slabCeiling(g, shell.area, shell.floor.seed + 1, shell.leaks, shell.soot)
      for (const [kind, x, z, , w, d] of fitting.items) if (w && d && !hung.has(kind)) grounded(g, x, z, w, d)
      shell.fitOut(g)
    })
    // The tube, its starter and its flex across the slab to the switch run.
    const lamp = tenthLamps[i], own = new T.Group()
    parent.add(own)
    own.userData.storey = 10
    lampFitting(own, lamp, glass)
    const x = lamp.at[0] - room.x, z = lamp.at[2] - room.z, [sx, sz] = shell.switchTop, top = 2.505
    const flex = finish('#4d4436', .7, 0, 'braid')
    cord(g, [[sx, 2.45, sz], [sx, top, sz], [(sx + x) / 2, top - .012, (sz + z) / 2 + .03], [x + .22, top, z], [x + .22, 2.43, z]], .0045, flex)
    for (const t of [.3, .62]) bar(g, [sx + (x - sx) * t - .012, top + .006, sz + (z - sz) * t + .02], [sx + (x - sx) * t + .012, top + .006, sz + (z - sz) * t + .02], .004, flex)
  }
}
