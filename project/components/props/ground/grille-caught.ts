import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'

// The fine stuff a catching grille collects and lets trail: snagged twine, tufts of black fluff clotted on the
// wires, and dry twigs. Each kind is one merged mesh.

// tie(x, z) is the underside of the wire nearest to (x, z); spot() picks a place where rubbish has caught.
export function grilleCaught(wide: number, long: number, seed: number, tie: (x: number, z: number) => T.Vector3,
  spot: () => readonly [number, number, number], span: number) {
  const g = new T.Group(), r = random(seed + 41), area = wide * long
  const inside = (v: number, size: number) => Math.max(-size / 2 + .06, Math.min(size / 2 - .06, v))
  // Kept off the beams and the struts under them.
  const clear = (z: number) => {
    const beam = Math.round((z + long / 2) / span) * span - long / 2
    return Math.abs(z - beam) > .09 ? z : beam + (beam >= long / 2 - .01 || z < beam && beam > -long / 2 + .01 ? -.09 : .09)
  }
  const tube = (points: T.Vector3[], thick: number, steps: number) =>
    new T.TubeGeometry(new T.CatmullRomCurve3(points), steps, thick, 4, false)
  const add = (parts: T.BufferGeometry[], material: T.Material) => {
    g.add(new T.Mesh(mergeGeometries(parts), material))
    for (const part of parts) part.dispose()
  }

  // Twine and unravelled thread: single tails, and loops snagged in two places.
  const twine: T.BufferGeometry[] = []
  for (let i = 0; i < Math.round(area * 6); i++) {
    const [x, z] = spot(), from = tie(inside(x, wide), clear(z))
    const drop = .05 + r() ** 2 * .3
    if (i % 3) {
      const sway = () => (r() - .5) * .035
      twine.push(tube([from, from.clone().add(new T.Vector3(sway(), -drop * .4, sway())), from.clone().add(new T.Vector3(sway(), -drop * .75, sway())),
        from.clone().add(new T.Vector3(sway() * 2, -drop, sway() * 2))], .0012, 10))
    } else {
      const to = tie(inside(from.x + (r() - .5) * .36, wide), from.z)
      const low = from.clone().lerp(to, .3 + r() * .4)
      low.y -= drop * .6
      twine.push(tube([from, low, to], .0014, 14))
    }
  }
  add(twine, new T.MeshStandardMaterial({ color: '#5d5443', roughness: .95, emissive: '#0d0c09' }))

  // Lint, hair and soot clotted where wires cross: small ragged tufts with a few hairs hanging out of them.
  const tufts: T.BufferGeometry[] = [], hairs: T.BufferGeometry[] = []
  for (let i = 0; i < Math.round(area * 11); i++) {
    const [x, z] = spot()
    const from = tie(inside(i % 3 ? x : (r() - .5) * wide, wide), clear(i % 3 ? z : (r() - .5) * long))
    const s = .003 + r() ** 3 * .016
    const geo = new T.IcosahedronGeometry(s, 1), p = geo.attributes.position
    for (let k = 0; k < p.count; k++) {
      const n = .55 + .9 * Math.abs(Math.sin(p.getX(k) * 911 + p.getY(k) * 577 + p.getZ(k) * 739 + i))
      p.setXYZ(k, p.getX(k) * n, p.getY(k) * n * .5, p.getZ(k) * n * (.4 + (i % 5) * .15))
    }
    geo.computeVertexNormals()
    tufts.push(geo.translate(from.x, from.y - s * .2, from.z))
    for (let k = 0; k < 3; k++) {
      const end = from.clone().add(new T.Vector3((r() - .5) * .03, -s - r() * .035, (r() - .5) * .03))
      hairs.push(tube([from, from.clone().lerp(end, .5).add(new T.Vector3((r() - .5) * .012, 0, (r() - .5) * .012)), end], .00065, 4))
    }
  }
  const soot = new T.MeshStandardMaterial({ color: '#2a251d', roughness: .97, emissive: '#0b0a08' })
  add(tufts, soot)
  add(hairs, soot)

  // Dry stems and bits of split bamboo caught across the underside of a wire, their ends drooping.
  const twigs: T.BufferGeometry[] = []
  for (let i = 0; i < Math.round(area * 3); i++) {
    const [x, z] = spot(), from = tie(inside(x, wide), clear(z))
    const turn = r() * 6.3, reach = .05 + r() * .08
    const way = new T.Vector3(Math.cos(turn), 0, Math.sin(turn))
    const end = (side: number) => {
      const p = from.clone().add(new T.Vector3(side * way.x * reach, -.012 - r() * .05, side * way.z * reach))
      p.x = inside(p.x, wide); p.z = clear(p.z)
      return p
    }
    const low = end(-1), high = end(1), mid = from.clone().setY(from.y - .005)
    twigs.push(tube([low, mid, high], .0022 + r() * .0022, 8))
    const fork = low.clone().lerp(mid, .45)
    twigs.push(tube([fork, fork.clone().add(new T.Vector3((r() - .5) * .07, -r() * .035, (r() - .5) * .07))], .0015, 2))
  }
  add(twigs, new T.MeshStandardMaterial({ color: '#6b5636', roughness: .9, emissive: '#0f0c07' }))
  return g
}
