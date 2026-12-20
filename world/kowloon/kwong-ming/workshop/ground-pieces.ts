import * as T from 'three'
import * as ground from '../../../../components/props/ground'
import { tag } from '../../../../engine/tag'
import { tier } from '../../../../engine/quality'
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

  // The alley is very dim, and dimmer on Low, where the shop light is not added. A little of each tile
  // pattern is given back as glow, so that grooves and mosaic still read.
  const lifted = (piece: T.Object3D, strength: number) => {
    const made = new Map<T.Material, T.MeshStandardMaterial>()
    piece.traverse(o => {
      if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return
      let next = made.get(o.material) ?? lifts.get(o.material.uuid + strength)
      if (!next) {
        next = o.material.clone()
        next.emissive.set('#c8d0c4'); next.emissiveMap = next.map; next.emissiveIntensity = strength * (tier === 'low' ? 1.8 : 1)
        made.set(o.material, next); lifts.set(o.material.uuid + strength, next)
      }
      o.material = next
    })
    return piece
  }
  const lifts = new Map<string, T.MeshStandardMaterial>()

  // Under the taps: small wet setts and a floor drain (P27), the stamped drain mat and black mat (P26).
  const far = crossings[0].at.z + halfWidth
  put(ground.washFloor(2.2, .8, 12, [-.22, -.17]), 'lane-arrival-floor', 0, .001, far - .45)
  // Under the one bulb the pale plate and the black mat both need holding down to match P26.
  const toned = (piece: T.Object3D, tone: string) => (piece.traverse(o => {
    if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial) { o.material = o.material.clone(); o.material.color.multiply(new T.Color(tone)) }
  }), piece)
  put(toned(ground.drainMat(.72, .44), '#a49c8c'), 'lane-arrival-floor', -.74, .002, far - .66, .04)
  put(toned(ground.wetMat(.8, .42), '#343650'), 'lane-arrival-floor', .5, .001, far - 1.14, -.06)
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
    if (!made) { grimed.set(o.material, made = o.material.clone()); made.color.multiply(new T.Color('#85807a')); made.roughness = Math.max(made.roughness, .55) }
    o.material = made
  }), piece)
  for (const [i, [side, x, z]] of [[-1, .68, 5.4], [1, .76, 5.6], [-1, .72, 3.1], [1, .74, -6.3], ].entries())
    put(dim(ground.litterDrift(.3, 1.1, 34, 11 + i)), 'lane-litter', side * x, laneHeight(side * x, z), z, side < 0 ? 0 : Math.PI)
  // North of the toilet the walls close in to .7 m and the floor steps up. Each scrap sits on its own
  // step, and stays paler than the rest because hardly any light reaches this end.
  for (const [i, [side, z]] of [[-1, -7.55], [1, -8.2], [-1, -9.1], [1, -9.7]].entries()) {
    const x = side * .5, drift = ground.litterDrift(.3, 1.1, 30, 31 + i)
    for (const scrap of drift.children) scrap.position.y += laneHeight(x - side * scrap.position.x, z - side * scrap.position.z) - laneHeight(x, z) + .012
    put(lifted(dim(drift), .0045), 'lane-litter', x, laneHeight(x, z), z, side < 0 ? 0 : Math.PI)
  }
  // Standing water and a broken corner of slab along the walls (P24).
  // The shop fronts stand out to about .85 m from the middle, so these lie in the walkway: water is flat.
  for (const [i, [x, z, wide, long]] of [[-.42, 1.15, .6, 1.3], [.36, -.35, .5, 1], [-.3, 3.9, .55, 1.1], [.34, 6.3, .5, .9], [-.12, -6.45, .5, .8]].entries())
    put(ground.puddle(wide, long, 21 + i, 1.3), 'lane-pavement', x, laneHeight(x, z) + .004, z)
  put(ground.brokenSlab(.3, .5, .04, 9), 'lane-broken-slab', -.7, 0, 1.9, .2)

  // Broken mortar and a raised slab under the bench at the noodle works (P29).
  put(ground.flouredFloor(1.1, .6, 6, false), 'lane-litter', noodleBay.rear - .72, .001, noodleBay.south - .34)

  // Tiled treads with grooved nosings over the home stair (P38).
  const lower = near - (hall[0] + inset), north = hall[0], turnY = lowerSteps * rise
  for (let i = 0; i < lowerSteps; i++)
    put(lifted(ground.stairTread(lower, tread, rise, i % 3), .058), 'home-stair-steps', -(start + tread * i), (i + 1) * rise, center, Math.PI / 2)
  for (let i = 0; i < steps - lowerSteps; i++)
    put(lifted(ground.stairTread(divider - bend, tread, rise, i % 3), .058), 'home-stair-steps', -(bend + divider) / 2, turnY + (i + 1) * rise, north - tread * i)
}

// The landing sits where almost no light falls, so it gives back a little of its own tiles.
export function lightLanding(piece: T.Object3D) {
  piece.traverse(o => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial) || !o.material.map) return
    o.material = o.material.clone()
    o.material.emissive.set('#d0d0c0'); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = tier === 'low' ? .11 : .055
  })
}
