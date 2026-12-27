import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { jackets, torn } from '../cable-kit'

export type FallenWires = {
  // Half sizes of the heap on the floor, in metres, about the origin.
  spread: [number, number],
  // Cables still caught overhead: where each leaves the heap and where it is held.
  caught: { from: [number, number], to: XYZ }[],
  seed?: number,
}

// A run of cables that has torn from its shelf and dropped in a heap. The floor is y = 0.
export function fallenWires({ spread: [sx, sz], caught, seed = 41 }: FallenWires) {
  const r = random(seed), g = new T.Group()
  const inside = (x: number, z: number): [number, number] => [T.MathUtils.clamp(x, -sx, sx), T.MathUtils.clamp(z, -sz, sz)]
  // Each cable wanders over the ones already there, lifting where it crosses them.
  for (let n = 0; n < 17; n++) {
    const radius = .006 + r() ** 2 * .01, points: XYZ[] = []
    let x = (r() - .5) * sx * 1.5, z = (r() - .5) * sz * 1.5, heading = r() * Math.PI * 2
    const turn = (r() < .5 ? -1 : 1) * (.35 + r() * .75), layer = n / 17 * .07
    for (let i = 0; i < 9 + r() * 8; i++) {
      const pile = Math.max(0, 1 - Math.hypot(x / sx, z / sz))
      points.push([x, radius + pile * (layer + r() * .035), z])
      heading += turn * (.4 + r())
      ;[x, z] = inside(x + Math.cos(heading) * .13, z + Math.sin(heading) * .13)
    }
    wire(g, points, radius, jackets[n % jackets.length])
    for (const [end, before] of [[0, 1], [points.length - 1, points.length - 2]]) if (r() < .6) {
      const [a, b] = [points[end], points[before]]
      torn(g, a, [a[0] - b[0], 0, a[2] - b[2]], radius, r, .002)
    }
  }
  // Two loose coils that still hold the shape they were hung in.
  for (const [cx, cz, size] of [[sx * .45, -sz * .5, .13], [-sx * .35, sz * .55, .1]]) {
    const coil: XYZ[] = []
    for (let i = 0; i <= 44; i++) {
      const a = i / 11 * Math.PI * 2, k = size * (1 + .16 * Math.sin(a * .37))
      coil.push([cx + Math.cos(a) * k, .012 + i * .0011, cz + Math.sin(a) * k * .8])
    }
    wire(g, coil, .007, jackets[cx > 0 ? 0 : 4])
  }
  caught.forEach(({ from: [x, z], to }, n) => {
    const radius = .007 + (n % 3) * .002
    const rise = (t: number, out: number): XYZ => [T.MathUtils.lerp(x, to[0], out), radius + to[1] * t, T.MathUtils.lerp(z, to[2], out)]
    wire(g, [[x + .22, radius, z - .12], [x, radius + .02, z], rise(.16, .55), rise(.45, .86), rise(.74, .9), to], radius, jackets[n % jackets.length])
  })
  // The wooden batten they were stapled to came down with them.
  const wood = new T.MeshStandardMaterial({ color: '#6b5138', roughness: .92 })
  const batten = new T.Group()
  box(batten, [0, 0, 0], [sx * 1.3, .024, .05], wood)
  for (let i = -2; i <= 2; i++) {
    const at = i * sx * .27
    wire(batten, [[at, -.012, -.026], [at, .026, -.014], [at, .028, .014], [at, -.012, .026]], .0025, jackets[3])
  }
  batten.position.set(sx * .05, .045, sz * .12)
  batten.rotation.set(.06, .7, .09)
  g.add(batten)
  // White porcelain cleats, one broken.
  const china = new T.MeshStandardMaterial({ color: '#cfccc0', roughness: .25 })
  for (const [x, z, lie] of [[sx * .7, sz * .35, 1], [-sx * .55, -sz * .4, 0], [sx * .2, sz * .75, 1]]) {
    const from: XYZ = [x, lie ? .019 : .008, z], to: XYZ = lie ? [x + .05, .019, z + .022] : [x, .044, z]
    rod(g, from, to, .019, china, 12)
    rod(g, lie ? [x + .014, .02, z + .0062] : [x, .022, z], lie ? [x + .033, .02, z + .0145] : [x, .033, z], .0215, china, 12)
  }
  return g
}
