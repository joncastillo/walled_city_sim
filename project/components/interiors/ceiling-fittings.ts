// What is fixed to the underside of a lived-in concrete slab: surface conduit with its saddles and boxes, flakes of
// paint hanging from the worst patches, hooks and cobweb in the corners. Inferred from how walled-city flats were
// wired; nothing here casts into the baked light.
import * as T from 'three'
import { box, rod, paint, random, type XYZ } from '../../../engine/objects'
import { fine } from '../../materials/fine'

export type Ceiling = {
  // World height of the underside, and its extent.
  y: number, west: number, east: number, north: number, south: number,
  // Conduit runs as points on the plan, [x, z]. A box is fixed at the far end of each.
  runs: [number, number][][],
  // Where paint hangs loose, as [x, z, spread].
  flakes: [number, number, number][],
  hooks: [number, number][],
}

let limewash: T.MeshStandardMaterial | undefined, web: T.MeshBasicMaterial | undefined

// A ragged chip of paint, held along one edge and curling down from it.
function flake(rand: () => number, size: number) {
  const corners = 9, at: number[] = [0, 0, 0], index: number[] = []
  for (let i = 0; i < corners; i++) {
    const a = i / corners * Math.PI * 2, r = size * (.45 + rand() * .65)
    const x = Math.cos(a) * r, z = Math.sin(a) * r * .7
    // The further from the held edge, the lower it hangs.
    at.push(x, -(Math.max(0, x + size * .2) ** 2) / size * .42 - rand() * .002, z)
    index.push(0, 1 + i, 1 + (i + 1) % corners)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  shape.setIndex(index)
  shape.computeVertexNormals()
  return shape
}

export function ceilingFittings(g: T.Object3D, c: Ceiling, seed = 7) {
  const rand = random(seed), group = g as T.Group
  const steel = paint('#6d6a60'), dark = paint('#36322b'), bakelite = paint('#4a3a2a')
  for (const run of c.runs) {
    const points = run.map(([x, z]): XYZ => [x, c.y - .013, z])
    for (let i = 1; i < points.length; i++) {
      const a = new T.Vector3(...points[i - 1]), b = new T.Vector3(...points[i]), long = a.distanceTo(b)
      rod(group, points[i - 1], points[i], .0095, steel, 8)
      // A saddle and its two screws about every half metre.
      for (let d = .2; d < long - .1; d += .48) {
        const p = a.clone().lerp(b, d / long), across = Math.abs(b.x - a.x) > Math.abs(b.z - a.z)
        box(group, [p.x, c.y - .012, p.z], across ? [.016, .022, .05] : [.05, .022, .016], dark)
      }
      // An elbow where it turns.
      if (i < points.length - 1) rod(group, [b.x, c.y - .024, b.z], [b.x, c.y, b.z], .017, dark, 10)
    }
    const [x, z] = run[run.length - 1]
    rod(group, [x, c.y - .032, z], [x, c.y, z], .044, bakelite, 18)
    rod(group, [x, c.y - .037, z], [x, c.y - .031, z], .036, dark, 18)
    for (const s of [-1, 1]) rod(group, [x + s * .024, c.y - .04, z], [x + s * .024, c.y - .036, z], .004, steel, 8)
  }

  limewash ??= new T.MeshStandardMaterial({ map: fine('china'), color: '#aaa491', roughness: .92, side: T.DoubleSide })
  for (const [x, z, spread] of c.flakes) for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2, far = Math.sqrt(rand()) * spread
    const px = x + Math.cos(a) * far, pz = z + Math.sin(a) * far * .8
    if (px < c.west + .06 || px > c.east - .06 || pz < c.north + .06 || pz > c.south - .06) continue
    const chip = new T.Mesh(flake(rand, .014 + rand() ** 2 * .05), limewash)
    chip.position.set(px, c.y - .0025, pz)
    chip.rotation.y = rand() * 6.3
    g.add(chip)
  }

  for (const [x, z] of c.hooks) {
    rod(group, [x, c.y - .006, z], [x, c.y, z], .016, dark, 10)
    const curve = new T.CatmullRomCurve3([[0, 0, 0], [0, -.045, 0], [.022, -.066, 0], [.034, -.048, 0]].map(([a, b, d]) => new T.Vector3(x + a, c.y + b, z + d)))
    g.add(new T.Mesh(new T.TubeGeometry(curve, 20, .0036, 6), dark))
  }

  // Old web and dust strung across the four corners, sagging.
  web ??= new T.MeshBasicMaterial({ color: '#8b877c', transparent: true, opacity: .2, depthWrite: false })
  for (const [x, sx] of [[c.west, 1], [c.east, -1]]) for (const [z, sz] of [[c.north, 1], [c.south, -1]]) for (let i = 0; i < 7; i++) {
    const far = .09 + rand() * .2, other = .09 + rand() * .2
    const from = new T.Vector3(x + sx * far, c.y - .003, z + sz * .004), to = new T.Vector3(x + sx * .004, c.y - .003, z + sz * other)
    const mid = from.clone().lerp(to, .5)
    mid.y -= .02 + rand() * .09
    g.add(new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(from, mid, to), 10, .0007 + rand() * .0006, 3), web))
  }
}
