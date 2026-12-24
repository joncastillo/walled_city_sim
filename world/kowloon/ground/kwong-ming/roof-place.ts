import * as T from 'three'
import { tier } from '../../../../engine/quality'
import { gate } from '../tung-tau-tsuen/approach/plan'
import { bayWidth, gateHalfWidth, road, roofTop } from '../tung-tau-tsuen/shops/plan'
import { estateSlabs, lionRidge, redCapTowers, whiteTowers } from './distant-view'
import { airliner } from './airliner'
import { rooftopSign } from '../../../../components/signs/rooftop-sign'
import { aerialMasts } from './aerial-stand'
import { roofHut } from './roof-hut'
import { pergola } from './pergola'
import { parasol } from './parasol'
import { swanNeckLamp } from '../../../../components/street/swan-neck-lamp'
import { washingLine } from './washing-line'

type Put = (piece: T.Object3D, id: string, x: number, y: number, z: number, yaw?: number) => void

const sized = (piece: T.Object3D, scale: number) => { piece.scale.setScalar(scale); return piece }

// The road front roofs, by bay as the frontage numbers them. These roofs are seen, not walked.
const roofAt = (bay: number) => ({
  x: gate.x + (bay < 5 ? -1 : 1) * (gateHalfWidth + (bay % 5 + .5) * bayWidth),
  y: roofTop(bay) - .008,
})

// The airliner crosses the road on its way down to Kai Tak, once every twenty seconds or so.
function approach(plane: T.Group) {
  const run = new T.Group(), clock = new T.Mesh(new T.BoxGeometry(.01, .01, .01), new T.MeshBasicMaterial({ visible: false }))
  plane.scale.setScalar(.3)
  run.add(plane)
  clock.frustumCulled = false
  clock.material.visible = true
  clock.material.colorWrite = false
  clock.material.depthWrite = false
  clock.onBeforeRender = () => {
    const t = performance.now() / 1000 % 22
    plane.position.set(110 - t * 11, -t * .25, 0)
    plane.updateMatrixWorld()
  }
  run.add(clock)
  run.userData.live = true
  // The plane moves while the frame is drawn, so the game must not test where it stood before.
  run.userData.movedInDraw = true
  return run
}

export function roofScenery(put: Put) {
  const on = (piece: T.Object3D, bay: number, z: number, yaw = 0) => {
    const at = roofAt(bay)
    put(piece, 'road-roof-shed', at.x, at.y, gate.z + z, yaw)
  }
  on(sized(aerialMasts(49), .8), 2, 1.3)
  on(sized(aerialMasts(53), .7), 7, 1.1, .7)
  on(washingLine(), 9, 3.3)
  // P60: a dentist's name on the front edge of a tall roof, read from across the road. Which roof it stood on is
  // not known; the photograph is of another side of the City.
  on(rooftopSign('\u7259\u91ab\u9673\u570b\u7965', { lift: .9, braced: false }), 3, .34, Math.PI)
  on(sized(roofHut(), .55), 8, 2.6, Math.PI)
  on(sized(pergola(70), .48), 4, 2.95)
  on(parasol({ deck: false }), 1, 1.6)
  // Swan neck lamps at the two ends of the road, past where anyone walks, reaching out over it.
  for (const x of [road.west - 1, road.east + 1]) put(swanNeckLamp(8), 'road-lamp-post', gate.x + x, 0, gate.z + road.farCurb - .4, Math.PI / 2)
  // The view north over the estate, shrunk and brought near so that it falls inside the camera's reach.
  if (tier === 'low') return
  // Far blocks butt into one another. Each box is nudged by a few centimetres of its own, so that no two
  // faces share a plane and flicker.
  const apart = (piece: T.Object3D) => {
    let k = 0
    piece.traverse(o => {
      if (!(o instanceof T.Mesh) || !(o.geometry instanceof T.BoxGeometry)) return
      k++
      // Long decimals: with .618 and the like, two boxes 500 apart in the list got the same nudge.
      o.position.x += ((k * .6180339887) % 1 - .5) * .14
      o.position.y += ((k * .4142135623) % 1 - .5) * .14
      o.position.z += ((k * .7320508075) % 1 - .5) * .14
    })
    return piece
  }
  const view = (piece: T.Object3D, scale: number, x: number, y: number, z: number) =>
    put(sized(apart(piece), scale), 'road-estate', gate.x + x, y, gate.z + z)
  view(redCapTowers({ hill: false }), .3, -26, 6, -44)
  // Stands high enough that its roofs and lift rooms show over Mei Tung House from the City's roofs.
  view(estateSlabs(), .36, 24, 12, -42)
  view(whiteTowers({ hill: false }), .34, -1, 5, -50)
  // Tall enough that the white towers stand under it.
  view(lionRidge(), .22, 0, 10, -55)
  put(approach(airliner()), 'road-estate', gate.x, 52, gate.z - 24)
}
