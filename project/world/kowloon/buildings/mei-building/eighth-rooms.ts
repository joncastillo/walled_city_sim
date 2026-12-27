// The 8/F landing and the old resident's room: their walls, floors and ceilings, each fitted out in its own file.
import * as T from 'three'
import { about } from '../../../../../engine/tag'
import { oldResidentShell } from './eighth-home'
import { eighthLamps } from './eighth-lamps'
import { lampFitting } from './fittings'
import { landingShell } from './eighth-landing'
import { grounded } from './flat-kit'
import { floorCovering } from './flat-floor'
import { slabCeiling, wallFace } from './flat-shell'
import { floorPlan } from './layout'
import { floorY } from './plan'
import { landing } from './rooms/landing'
import { oldResidentsRoom } from './rooms/old-residents-room'

// Furniture that stands clear of the floor casts no contact patch.
const hung = new Set(['hungbed', 'cage', 'radio'])

export function eighthRooms(parent: T.Object3D) {
  const rooms = floorPlan(8), glass = new T.MeshBasicMaterial({ color: '#eef4e4' })
  for (const lamp of eighthLamps) {
    const own = new T.Group()
    own.userData.storey = 8
    parent.add(own)
    lampFitting(own, lamp, glass)
  }
  for (const [shell, name, items] of [[landingShell, landing.name, []], [oldResidentShell, oldResidentsRoom.name, oldResidentsRoom.items]] as const) {
    const room = rooms.find(p => p.name === name)!, g = new T.Group()
    g.position.set(room.x, floorY(8), room.z)
    g.userData.storey = 8
    g.userData.excludeFromBake = true
    parent.add(g)
    about(g, 'home-walls', () => {
      for (const face of shell.faces) wallFace(g, face, shell.scheme)
      floorCovering(g, shell.area, shell.floor)
      slabCeiling(g, shell.area, shell.floor.seed + 1, shell.leaks, shell.soot)
      for (const [kind, x, z, , w, d] of items) if (w && d && !hung.has(kind)) grounded(g, x, z, w, d)
      shell.fitOut(g)
    })
  }
}
