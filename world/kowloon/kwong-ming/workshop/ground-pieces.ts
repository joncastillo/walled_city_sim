import * as T from 'three'
import * as ground from '../../../../components/props/ground'
import { tag } from '../../../../engine/tag'
import { crossings, halfWidth } from './map'
import { laneHeight } from './grade'
import { noodleBay } from './plan'
import { bend, center, divider, inset, lowerSteps, near, rise, start, steps, tread } from './stair-plan'
import { hall } from './upper/plan'

// The reusable ground pieces, placed in the 26 m lane where the photographs show them. Everything here is
// flat enough to walk over or sits where nobody can walk. ?ground=off leaves the lane as it was.
export const placed = new URLSearchParams(location.search).get('ground') !== 'off'

export function groundPieces(shell: T.Group) {
  if (!placed) return
  function put(piece: T.Object3D, id: string, x: number, y: number, z: number, yaw = 0) {
    piece.position.set(x, y, z)
    piece.rotation.y = yaw
    // Batching moves geometry in place, so no two meshes may share one.
    piece.traverse(o => { if (o instanceof T.Mesh) o.geometry = o.geometry.clone() })
    shell.add(tag(piece, id))
  }

  // Under the taps: small wet setts and a floor drain (P27), the stamped drain mat and black mat (P26).
  const far = crossings[0].at.z + halfWidth
  put(ground.washFloor(2.2, .8, 12, [-.22, -.17]), 'lane-arrival-floor', 0, .001, far - .45)
  // Under the one bulb the pale plate and the black mat both need holding down to match P26.
  const toned = (piece: T.Object3D, tone: string) => (piece.traverse(o => {
    if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial) { o.material = o.material.clone(); o.material.color.multiply(new T.Color(tone)) }
  }), piece)
  put(toned(ground.drainMat(.72, .44), '#a49c8c'), 'lane-arrival-floor', -.74, .002, far - .66, .04)
  put(toned(ground.wetMat(.8, .42), '#4c4a50'), 'lane-arrival-floor', .5, .001, far - 1.14, -.06)
  // Instanced pieces are marked live, so that batching leaves their instances alone.
  const drops = ground.droplets(1.7, .7, 180, 4)
  drops.userData.live = true
  put(drops, 'lane-arrival-floor', 0, .004, far - .55)

  // Litter drifted to the wall feet (P23). Each drift thickens toward its own -X, which faces the wall.
  // It is trodden and grimed, so it is darker than the loose pieces.
  const grimed = new Map<T.Material, T.MeshStandardMaterial>()
  const dim = (piece: T.Object3D) => (piece.traverse(o => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return
    let made = grimed.get(o.material)
    if (!made) { grimed.set(o.material, made = o.material.clone()); made.color.multiply(new T.Color('#6f6757')); made.roughness = Math.max(made.roughness, .55) }
    o.material = made
  }), piece)
  for (const [i, [side, x, z]] of [[-1, .68, 5.4], [1, .76, 5.6], [-1, 1.2, 3.1], [1, 1.2, -6.6], [-1, 1.22, -8.4], [1, 1.22, -9.1]].entries())
    put(dim(ground.litterDrift(.3, 1.1, 24, 11 + i)), 'lane-litter', side * x, laneHeight(side * x, z), z, side < 0 ? 0 : Math.PI)
  // Standing water and a broken corner of slab along the walls (P24).
  for (const [i, [x, z]] of [[-1.15, 1.3], [1.18, .2], [-1.2, -8], [1.12, 6.8]].entries())
    put(ground.puddle(.34, .9, 21 + i), 'lane-pavement', x, laneHeight(x, z) + .004, z)
  put(ground.brokenSlab(.3, .5, .04, 9), 'lane-broken-slab', -1.28, 0, 1.3, .2)

  // Broken mortar and a raised slab under the bench at the noodle works (P29).
  put(ground.flouredFloor(1.1, .6, 6, false), 'lane-litter', noodleBay.rear - .72, .001, noodleBay.south - .34)

  // Tiled treads with grooved nosings over the home stair (P38).
  const lower = near - (hall[0] + inset), north = hall[0], turnY = lowerSteps * rise
  for (let i = 0; i < lowerSteps; i++)
    put(ground.stairTread(lower, tread, rise, i % 3), 'home-stair-steps', -(start + tread * i), (i + 1) * rise, center, Math.PI / 2)
  for (let i = 0; i < steps - lowerSteps; i++)
    put(ground.stairTread(divider - bend, tread, rise, i % 3), 'home-stair-steps', -(bend + divider) / 2, turnY + (i + 1) * rise, north - tread * i)
}
