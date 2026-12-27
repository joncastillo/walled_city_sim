// The lamps in Mei's home: a tube under the room's ceiling, a bulb in the toilet and one in the attic. The light
// bake uses them as its night sources, so a lamp moved here moves its baked light at the next build.
import * as T from 'three'
import { hasB1Part } from '../../../../components/architecture/b1-parts'
import { box, rod, wire } from '../../../../../engine/objects'
import { fine } from '../../../../materials/fine'
import { lampFitting } from './fittings'
import { floorY, toilets } from './plan'
import { meiFloor, meiToilet } from './mei-finish'

export const lampGlass = new T.MeshBasicMaterial({ color: '#fff0d2' })
const filament = new T.Color('#ffd28a')
const t = toilets[meiToilet]
export const lamps = {
  room: [-6.7, floorY(meiFloor + 1) - .27, -.6],
  toilet: [(t.west + t.east) / 2, floorY(meiFloor + 1) - .3, (t.north + t.south) / 2],
  attic: [-7.2, floorY(meiFloor + 2) - .3, -3.1],
} as const

export function meiLamps(g: T.Object3D) {
  const first = g.children.length
  plainLamps(g)
  if (!hasB1Part('lamp-bulb-glass')) return
  // The plain shapes stay, unseen: they are what the light bake samples, and it counts them. They take an unseen
  // finish, as batching forgets a mesh's own visibility.
  for (const part of g.children.slice(first)) (part as T.Mesh).material = unseen
  modelledLamps(g)
}

const unseen = new T.MeshStandardMaterial({ visible: false })

// The same fittings as on the other floors, at Mei's three lamps.
function modelledLamps(g: T.Object3D) {
  const [x, y, z] = lamps.room, ceiling = floorY(meiFloor + 1) - .2
  // Her tube runs north to south, and the shared fitting is built east to west: turn it about its middle.
  const turned = new T.Group()
  lampFitting(turned, { at: [x, y, z], ceiling, length: .9, kind: 'tube', place: 'room' }, lampGlass)
  for (const part of turned.children) { part.position.x -= x; part.position.z -= z }
  turned.position.set(x, 0, z)
  turned.rotation.y = Math.PI / 2
  g.add(turned)
  const cord = new T.MeshStandardMaterial({ color: '#8d8268', roughness: .85, map: fine('braid') })
  const bakelite = new T.MeshStandardMaterial({ color: '#2a1a12', roughness: .3 })
  const china = new T.MeshStandardMaterial({ color: '#d6d0bc', roughness: .3 })
  for (const [at, under] of [[lamps.toilet, ceiling], [lamps.attic, floorY(meiFloor + 2) - .2]] as const) {
    // Each bulb has its own glass, shaped round its own middle, sharing the colour that day and night set.
    const glass = new T.MeshBasicMaterial({ map: fine('glass') })
    // A filament bulb is yellower than the tube.
    glass.onBeforeRender = () => glass.color.copy(lampGlass.color).multiply(filament)
    // Hung a little below the bake's source, to leave room for the holder and a length of flex.
    const lamp = { at: [at[0], at[1] - .05, at[2]] as [number, number, number], ceiling: under, length: .2, kind: 'bulb' as const, place: 'washroom' as const }
    const from = g.children.length
    lampFitting(g, lamp, glass)
    // The ceiling pull switch: a china block, its knotted cord and a bakelite toggle.
    const sx = at[0] + .12, foot = under - .62
    rod(g, [sx, under, at[2]], [sx, under - .026, at[2]], .027, china, 16)
    wire(g, [[sx, under - .026, at[2]], [sx + .006, under - .3, at[2] + .004], [sx, foot, at[2]]], .0022, cord)
    rod(g, [sx, foot, at[2]], [sx, foot - .03, at[2]], .0085, bakelite, 10)
    for (const part of g.children.slice(from)) {
      part.userData.doc = 'room-bulb'
      part.userData.excludeFromBake = true
    }
  }
}

function plainLamps(g: T.Object3D) {
  const [x, y, z] = lamps.room
  const from = g.children.length
  box(g, [x, y + .035, z], [.09, .035, .96], '#b9b3a2')
  const tube = new T.Mesh(new T.CylinderGeometry(.022, .022, .9, 10), lampGlass)
  tube.rotation.x = Math.PI / 2
  tube.position.set(x, y, z)
  g.add(tube)
  // Sprung lamp holders at both ends, and the two drop rods with the flex beside one.
  for (const end of [-1, 1]) {
    box(g, [x, y + .012, z + end * .462], [.062, .07, .03], '#d6d0bd')
    box(g, [x, y, z + end * .443], [.05, .05, .012], '#6d685c')
    box(g, [x, y + .15, z + end * .34], [.012, .2, .012], '#4b453b')
  }
  box(g, [x + .025, y + .16, z + .31], [.007, .22, .007], '#171513')
  for (const part of g.children.slice(from)) part.userData.doc = 'room-tubelight'
  const rest = g.children.length
  for (const at of [lamps.toilet, lamps.attic]) {
    box(g, [at[0], at[1] + .08, at[2]], [.06, .09, .06], '#2b2723')
    const bulb = new T.Mesh(new T.SphereGeometry(.045, 12, 8), lampGlass)
    bulb.position.set(...at)
    g.add(bulb)
    // Brass collar on the holder, and the twisted flex up to the ceiling.
    box(g, [at[0], at[1] + .043, at[2]], [.048, .022, .048], '#8c6c34')
    box(g, [at[0], at[1] + .21, at[2]], [.008, .18, .008], '#171513')
    // A brass collar, the twisted flex up to a porcelain rose, and the pull switch's cord.
    const fit = (top: number, bottom: number, high: number, up: number, color: string, side = 0) => {
      const part = new T.Mesh(new T.CylinderGeometry(top, bottom, high, 10), new T.MeshStandardMaterial({ color, roughness: .45 }))
      part.position.set(at[0] + side, at[1] + up, at[2])
      part.userData.excludeFromBake = true
      g.add(part)
    }
    fit(.026, .03, .02, .04, '#9a7b35')
    fit(.004, .004, .16, .2, '#1d1b18')
    fit(.035, .045, .025, .285, '#d9d4c4')
    fit(.0015, .0015, .26, .14, '#b9b2a0', .034)
    fit(.009, .006, .022, .0, '#2b2723', .034)
  }
  for (const part of g.children.slice(rest)) part.userData.doc = 'room-bulb'
}
