// Timber and water stains for the windows of 4/F.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { clamp, fbm, mix, smooth } from '../../../../materials/lattice-noise'

/** A member with eased edges. Its picture is laid in metres, the grain along the longest side. */
export function joinery(g: T.Object3D, at: XYZ, size: XYZ, finish: T.Material, radius = .006) {
  const shape = new RoundedBoxGeometry(...size, 2, Math.min(radius, Math.min(...size) * .45))
  const p = shape.attributes.position, n = shape.attributes.normal, uv = shape.attributes.uv
  const long = size.indexOf(Math.max(...size))
  for (let i = 0; i < p.count; i++) {
    const point = [p.getX(i), p.getY(i), p.getZ(i)], face = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs)
    const out = face.indexOf(Math.max(...face)), [a, b] = [0, 1, 2].filter(k => k !== out)
    const [along, across] = b === long ? [b, a] : [a, b]
    uv.setXY(i, (point[across] + at[across]) / .45, (point[along] + at[along]) / .9)
  }
  const mesh = new T.Mesh(shape, finish)
  mesh.position.set(...at)
  mesh.castShadow = mesh.receiveShadow = true
  g.add(mesh)
  return mesh
}

const stains = new Map<number, T.Material>()

// Years of rain under a sill: a wet patch with a brown tide line, runs from the two ends where the water
// gathers, mould just under the sill and paint lifted off the grey render. The top of the picture is the sill.
function stainFinish(seed: number) {
  const made = stains.get(seed)
  if (made) return made
  const w = 384, h = 288
  const map = canvasMap(w, h, c => {
    const picture = c.createImageData(w, h)
    // Where each run starts across, how far down it gets and how wide it is.
    const runs = [[.14, .98, .022], [.19, .62, .012], [.37, .4, .009], [.58, .52, .011], [.8, .7, .014], [.855, .93, .024]]
    const wet = (u: number, v: number) => {
      const ends = Math.max(1 - Math.abs(u - .16) / .24, 1 - Math.abs(u - .84) / .24, 0)
      return v + (fbm(u, v, 7, 5, seed, 5) - .5) * .7 - ends * .2
    }
    const lifted = (u: number, v: number) => smooth(.645, .665, fbm(u, v, 13, 10, seed + 5, 5)) * (1 - smooth(.22, .42, wet(u, v)))
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = (i + .5) / w, v = (j + .5) / h, d = wet(u, v)
      let color = [104, 70, 48], alpha = (1 - smooth(.18, .4, d)) * (.34 + fbm(u, v, 24, 18, seed + 1) * .3)
      const tide = smooth(.33, .385, d) * (1 - smooth(.39, .41, d))
      color = mix(color, [78, 48, 28], tide)
      alpha = Math.max(alpha, tide * .6)
      for (const [k, [x, long, wide]] of runs.entries()) {
        const off = Math.abs(u - x - (fbm(v, k / 7, 5, 7, seed + 2) - .5) * .09)
        const run = (1 - smooth(wide * .3, wide, off)) * (1 - smooth(long * .45, long, v))
        if (run * .78 > alpha) { alpha = run * .78; color = mix([86, 54, 32], [128, 92, 54], fbm(u, v, 40, 9, seed + 3)) }
      }
      const mould = smooth(.55, .7, fbm(u, v, 60, 45, seed + 4)) * (1 - smooth(.04, .24, d))
      color = mix(color, [36, 38, 28], mould)
      alpha = Math.max(alpha, mould * .85)
      // A flake shows grey render, a shadow under its upper edge and a pale lip along its lower one.
      const flake = lifted(u, v)
      if (flake > 0) {
        const under = flake * (1 - lifted(u, v - .016)), lip = flake * (1 - lifted(u, v + .016))
        const render = mix([128, 116, 102], [160, 148, 130], fbm(u, v, 96, 72, seed + 6))
        color = mix(color, mix(mix(render, [58, 42, 34], under), [198, 184, 168], lip), flake)
        alpha = Math.max(alpha, flake * .95)
      }
      const fade = smooth(0, .07, u) * (1 - smooth(.93, 1, u)) * (1 - smooth(.82, 1, v))
      picture.data.set([...color, clamp(alpha * fade) * 255], (j * w + i) * 4)
    }
    c.putImageData(picture, 0, 0)
  })
  const finish = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .72,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  stains.set(seed, finish)
  return finish
}

/** The stain below a sill, facing +Z, its top edge at the middle of 'top'. */
export function sillStain(g: T.Object3D, top: XYZ, wide: number, tall: number, seed: number) {
  const mesh = new T.Mesh(new T.PlaneGeometry(wide, tall), stainFinish(seed))
  mesh.position.set(top[0], top[1] - tall / 2, top[2])
  mesh.receiveShadow = true
  g.add(mesh)
  return mesh
}
