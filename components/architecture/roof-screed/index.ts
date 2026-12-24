import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'
import { paintScreed, type ScreedPlan } from './paint'

export type { ScreedPlan } from './paint'
type Rect = [number, number, number, number]

// The weathered top of a flat concrete roof: a painted screed 3 mm above the slab, a mortar fillet round the wall
// feet and loose stones. Metres. rects are [west, east, north, south] in the caller's plan; the slab top is at y = 0.
export function roofScreed(rects: Rect[], plan: ScreedPlan, seed: number) {
  const g = new T.Group(), r = random(seed + 1)
  const [west, east, north, south] = plan.bounds
  const maps = paintScreed(plan, seed)
  const texture = (canvas: HTMLCanvasElement, colour = false) => {
    const map = new T.CanvasTexture(canvas)
    map.anisotropy = 8
    if (colour) map.colorSpace = T.SRGBColorSpace
    return map
  }
  const finish = new T.MeshStandardMaterial({ map: texture(maps.colour, true), bumpMap: texture(maps.height), bumpScale: 1.4,
    roughnessMap: texture(maps.rough), roughness: 1 })
  for (const [x0, x1, z0, z1] of rects) {
    const geometry = new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, .003, (z0 + z1) / 2)
    const at = geometry.attributes.position, uv = geometry.attributes.uv
    for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) - west) / (east - west), 1 - (at.getZ(i) - north) / (south - north))
    g.add(new T.Mesh(geometry, finish))
  }
  g.add(fillet(plan, r), stones(plan, rects, r))
  return g
}

// The coved mortar that seals each wall foot, uneven and broken in places. The roof is taken to lie on the side of
// each wall line that faces the middle of the plan.
function fillet({ bounds: [west, east, north, south], walls }: ScreedPlan, r: () => number) {
  const parts: T.BufferGeometry[] = []
  for (const [x0, z0, x1, z1] of walls) {
    const long = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / long, uz = (z1 - z0) / long
    let nx = -uz, nz = ux
    if (nx * ((west + east) / 2 - x0) + nz * ((north + south) / 2 - z0) < 0) { nx = -nx; nz = -nz }
    const count = Math.ceil(long / .09)
    const rows = Array.from({ length: count + 1 }, (_, i) => {
      const s = i / count * long, x = x0 + ux * s, z = z0 + uz * s, out = .045 + r() * .025, up = .04 + r() * .022
      return [[x, up, z], [x + nx * out * .45, up * .42, z + nz * out * .45], [x + nx * out, .0042, z + nz * out]]
    })
    const points: number[] = []
    // Wind the faces so that they look up and into the roof.
    const flip = ux * nz - uz * nx > 0
    for (let i = 0; i < count; i++) {
      if (r() < .05) continue
      for (let k = 0; k < 2; k++) {
        const a = rows[i][k], b = rows[i + 1][k], c = rows[i + 1][k + 1], d = rows[i][k + 1]
        for (const p of flip ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) points.push(...p)
      }
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geometry.computeVertexNormals()
    parts.push(geometry)
  }
  const mesh = new T.Mesh(mergeGeometries(parts)!, new T.MeshStandardMaterial({ color: '#77736a', roughness: .95 }))
  parts.forEach(part => part.dispose())
  return mesh
}

// Grit and chips of brick and mortar, mostly swept against the walls.
function stones({ walls }: ScreedPlan, rects: Rect[], r: () => number) {
  const tones = ['#6f6b62', '#8a857a', '#59564f', '#8d5f45', '#a29b8a']
  const stone = new T.DodecahedronGeometry(1, 0)
  const mesh = new T.InstancedMesh(stone, new T.MeshStandardMaterial({ roughness: .95 }), 340)
  const place = new T.Object3D(), colour = new T.Color()
  const inside = (x: number, z: number) => rects.some(([a, b, c, d]) => x > a + .02 && x < b - .02 && z > c + .02 && z < d - .02)
  let n = 0
  for (let i = 0; n < mesh.count && i < 4000; i++) {
    let x: number, z: number
    if (i % 5) {
      const [x0, z0, x1, z1] = walls[Math.floor(r() * walls.length)], t = r()
      x = x0 + (x1 - x0) * t + (r() - .5) * .4
      z = z0 + (z1 - z0) * t + (r() - .5) * .4
    } else {
      const [a, b, c, d] = rects[0]
      x = a + r() * (b - a)
      z = c + r() * (d - c)
    }
    if (!inside(x, z)) continue
    const size = .0035 + r() ** 4 * .02
    place.position.set(x, .003 + size * .4, z)
    place.scale.set(size * (.7 + r() * .7), size * .55, size)
    place.rotation.set(r() * .5, r() * 6.3, r() * .5)
    place.updateMatrix()
    mesh.setMatrixAt(n, place.matrix)
    mesh.setColorAt(n++, colour.set(tones[Math.floor(r() * tones.length)]))
  }
  mesh.count = n
  return mesh
}
