import * as T from 'three'
import * as ground from '../../../../components/props/ground'
import { tag, docOf } from '../../../../engine/tag'
import { concreteFloor } from '../../../../materials/concrete'
import { tier } from '../../../../engine/quality'
import { crossings, halfWidth } from './map'
import { laneHeight } from './grade'
import { noodleBay } from './plan'
import { bend, center, divider, inset, lowerSteps, near, rise, start, steps, tread } from './stair-plan'
import { hall } from './upper/plan'

// The reusable ground pieces, placed in the 26 m lane where the photographs show them. Everything here is
// flat enough to walk over or sits where nobody can walk. ?ground=off leaves the lane as it was.
export const placed = new URLSearchParams(location.search).get('ground') !== 'off'

// Batching merges by material and drops face groups, so a mesh with a material per face would vanish.
function plain(mesh: T.Mesh) {
  if (!Array.isArray(mesh.material)) return
  mesh.material = mesh.material[0]
  mesh.geometry.clearGroups()
}

export function groundPieces(shell: T.Group) {
  if (!placed) return
  function put(piece: T.Object3D, id: string, x: number, y: number, z: number, yaw = 0) {
    piece.position.set(x, y, z)
    piece.rotation.y = yaw
    // Batching moves geometry in place, so no two meshes may share one.
    piece.traverse(o => { if (o instanceof T.Mesh) { o.geometry = o.geometry.clone(); plain(o) } })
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
    put(lifted(ground.litterDrift(.3, 1.1, 34, 11 + i), .003), 'lane-litter', side * x, laneHeight(side * x, z), z, side < 0 ? 0 : Math.PI)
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

// The lane floor as P22 and P24 show it: pale grey concrete under a film of water that throws back the
// sky slot and the lamps. It reuses the floor already there and changes only how it takes the light.
const floors = new Set(['lane-steps', 'lane-wet-grit', 'lane-broken-slab', 'lane-arrival-floor', 'lane-side-floor'])
export function wetLane(shell: T.Group, pavement: T.Mesh) {
  if (!placed) return
  const sky = ground.lampSmears(), done = new Set<T.Material>()
  function wet(material: T.Material | T.Material[], tone: number, gloss: number, shine: number) {
    if (!(material instanceof T.MeshStandardMaterial) || done.has(material)) return
    done.add(material)
    // A touch warm of neutral, as the old concrete in P22 is.
    material.color.multiply(new T.Color(tone, tone * .96, tone * .9))
    material.roughness *= gloss
    material.envMap = sky
    material.envMapIntensity = shine
  }
  wet(pavement.material, 1.55, .55, .5)
  shell.traverse(o => { if (o instanceof T.Mesh && floors.has(docOf(o) ?? '')) wet(o.material, 1.7, .9, .5) })

  // The cover in the road with the crescent ridges of P22, in place of the plainer one.
  for (const part of shell.children.filter(o => docOf(o) === 'lane-drain-cover')) shell.remove(part)
  const cover = ground.ironCover(.235)
  cover.position.set(.27, .004, -2.75)
  cover.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    o.geometry = o.geometry.clone()
    wet(o.material, 1.3, 1, .9)
  })
  shell.add(tag(cover, 'lane-drain-cover'))

  // The same worn concrete as the floor, wetter, so a slab reads as a piece of it lifted.
  const old = concreteFloor()
  old.color.set('#8f8e84')
  old.roughness = .34
  old.normalScale.set(2.2, 2.2)
  old.envMap = sky
  old.envMapIntensity = .7

  // Heaved slabs lying a little askew in the walkway (P24). Three to four centimetres, so Mei steps over them.
  for (const [i, [x, z, wide, long, yaw]] of [[.12, 5.1, .62, .7, .14], [-.2, 3.0, .7, .9, -.1], [.2, 1.9, .55, .75, .22], [-.08, .45, .74, .95, .07], [.14, -.62, .5, .6, -.2], [-.1, -5.9, .56, .7, .12]].entries()) {
    const slab = ground.brokenSlab(wide, long, .05, 140 + i, i % 2 ? '#66665e' : '#54544f', .16, .3)
    slab.position.set(x, .002, z)
    slab.rotation.set((i % 2 ? 1 : -1) * .012, yaw, (i % 3 - 1) * .012)
    // Only every third slab holds water on top.
    if (i % 3) slab.remove(slab.children[slab.children.length - 1])
    slab.traverse(o => {
      if (!(o instanceof T.Mesh)) return
      o.geometry = o.geometry.clone()
      // The first mesh is the slab itself; the grit in its joint keeps its own finish.
      if (!Array.isArray(o.material)) return
      o.geometry.clearGroups()
      o.material = old
      const uv = o.geometry.attributes.uv
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * .45, uv.getY(k) * .45)
    })
    // Beads of water standing on the top, as in P24.
    const beads = ground.droplets(wide * .8, long * .8, 70, 190 + i)
    beads.position.y = .019
    beads.userData.live = true
    slab.add(beads)
    shell.add(tag(slab, 'lane-broken-slab'))
  }
}
