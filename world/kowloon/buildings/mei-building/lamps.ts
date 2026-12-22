// The lamps in Mei's home: a tube under the room's ceiling, a bulb in the toilet and one in the attic. The light
// bake uses them as its night sources, so a lamp moved here moves its baked light at the next build.
import * as T from 'three'
import { box } from '../../../../engine/objects'
import { floorY, toilets } from './plan'
import { meiFloor, meiToilet } from './mei-finish'

export const lampGlass = new T.MeshBasicMaterial({ color: '#fff0d2' })
const t = toilets[meiToilet]
export const lamps = {
  room: [-6.7, floorY(meiFloor + 1) - .27, -.6],
  toilet: [(t.west + t.east) / 2, floorY(meiFloor + 1) - .3, (t.north + t.south) / 2],
  attic: [-7.2, floorY(meiFloor + 2) - .3, -3.1],
} as const

export function meiLamps(g: T.Object3D) {
  const [x, y, z] = lamps.room
  const from = g.children.length
  box(g, [x, y + .035, z], [.09, .035, .96], '#b9b3a2')
  const tube = new T.Mesh(new T.CylinderGeometry(.022, .022, .9, 10), lampGlass)
  tube.rotation.x = Math.PI / 2
  tube.position.set(x, y, z)
  g.add(tube)
  for (const part of g.children.slice(from)) part.userData.doc = 'room-tubelight'
  const rest = g.children.length
  for (const at of [lamps.toilet, lamps.attic]) {
    box(g, [at[0], at[1] + .08, at[2]], [.06, .09, .06], '#2b2723')
    const bulb = new T.Mesh(new T.SphereGeometry(.045, 12, 8), lampGlass)
    bulb.position.set(...at)
    g.add(bulb)
  }
  for (const part of g.children.slice(rest)) part.userData.doc = 'room-bulb'
}
