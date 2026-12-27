import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { paintScreed, type ScreedPlan, type Strip } from './paint'

export type { ScreedPlan } from './paint'
type Rect = [number, number, number, number]

// The weathered top of a flat concrete roof: a painted screed 2 mm above the slab, tar strips standing on its bay
// joints, a mortar fillet round the wall feet and loose grit. Metres. rects are [west, east, north, south] in the
// caller's plan; the slab top is at y = 0.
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
  // Lays a flat-lying geometry under the one painting of the whole plan.
  const drape = (geometry: T.BufferGeometry) => {
    const at = geometry.attributes.position
    const uv = new Float32Array(at.count * 2)
    for (let i = 0; i < at.count; i++) uv.set([(at.getX(i) - west) / (east - west), 1 - (at.getZ(i) - north) / (south - north)], i * 2)
    geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
    return new T.Mesh(geometry, finish)
  }
  for (const [x0, x1, z0, z1] of rects)
    g.add(drape(new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, .002, (z0 + z1) / 2)))
  const inside = (x: number, z: number, margin = .02) =>
    rects.some(([a, b, c, d]) => x >= a + margin && x <= b - margin && z >= c + margin && z <= d - margin)
  g.add(drape(raised(maps.strips, inside, r)), fillet(plan, r), ...grit(plan, rects, maps.strips, inside, r))
  return g
}

// The body of each tar strip: a low crown over the painted joint, its edges curled up here and there.
function raised(strips: Strip[], inside: (x: number, z: number, margin?: number) => boolean, r: () => number) {
  const points: number[] = []
  for (const { left, right } of strips) {
    let curl = 0, side = 0
    const rows = left.map(([x, z], i) => {
      if (curl > 0) curl--
      else if (r() < .035) { curl = 4; side = r() < .5 ? 0 : 3 }
      const lift = [0, .002, .006, .003, 0][curl]
      const across = (t: number, y: number) => [x + (right[i][0] - x) * t, y, z + (right[i][1] - z) * t]
      const row = [across(0, .0022), across(.2, .0046 + r() * .0012), across(.8, .0046 + r() * .0012), across(1, .0022)]
      row[side][1] += lift
      return row
    })
    for (let i = 0; i < rows.length - 1; i++) {
      if (![rows[i][0], rows[i][3], rows[i + 1][0], rows[i + 1][3]].every(([x, , z]) => inside(x, z, 0))) continue
      for (let k = 0; k < 3; k++) {
        const a = rows[i][k], b = rows[i + 1][k], c = rows[i + 1][k + 1], d = rows[i][k + 1]
        for (const p of [a, b, c, a, c, d]) points.push(...p)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.computeVertexNormals()
  return geometry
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
      return [[x, up, z], [x + nx * out * .45, up * .42, z + nz * out * .45], [x + nx * out, .0032, z + nz * out]]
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

// Loose matter on the deck: chips of brick and mortar swept against the walls and strewn thinly over the open floor,
// and fine grit banked along the walls, the strip edges and round the outlet.
function grit({ walls, outlet }: ScreedPlan, rects: Rect[], strips: Strip[],
  inside: (x: number, z: number, margin?: number) => boolean, r: () => number) {
  const tones = ['#6f6b62', '#8a857a', '#59564f', '#8d5f45', '#a29b8a']
  const finish = new T.MeshStandardMaterial({ roughness: .95 })
  const place = new T.Object3D(), colour = new T.Color()
  const areas = rects.map(([a, b, c, d]) => (b - a) * (d - c)), total = areas.reduce((sum, a) => sum + a, 0)
  const open = (): [number, number] => {
    let pick = r() * total, k = 0
    while (k < rects.length - 1 && pick > areas[k]) pick -= areas[k++]
    const [a, b, c, d] = rects[k]
    return [a + r() * (b - a), c + r() * (d - c)]
  }
  const byWall = (spread: number): [number, number] => {
    const [x0, z0, x1, z1] = walls[Math.floor(r() * walls.length)], t = r()
    return [x0 + (x1 - x0) * t + (r() - .5) * spread, z0 + (z1 - z0) * t + (r() - .5) * spread]
  }
  const scatter = (geometry: T.BufferGeometry, count: number, spot: (i: number) => [number, number], size: () => number) => {
    const mesh = new T.InstancedMesh(geometry, finish, count)
    let n = 0
    for (let i = 0; n < count && i < count * 8; i++) {
      const [x, z] = spot(i)
      // The grate stays clear: its own litter lies on it.
      if (!inside(x, z) || Math.hypot(x - outlet[0], z - outlet[1]) < .17) continue
      const s = size()
      place.position.set(x, .002 + s * .4, z)
      place.scale.set(s * (.7 + r() * .7), s * .55, s)
      place.rotation.set(r() * .5, r() * 6.3, r() * .5)
      place.updateMatrix()
      mesh.setMatrixAt(n, place.matrix)
      mesh.setColorAt(n++, colour.set(tones[Math.floor(r() * tones.length)]))
    }
    mesh.count = n
    return mesh
  }
  const chips = scatter(new T.DodecahedronGeometry(1, 0), 950, i => i % 4 ? byWall(.4) : open(), () => .0035 + r() ** 4 * .02)
  const fine = scatter(new T.TetrahedronGeometry(1, 0), 2400, i => {
    if (i % 3 === 0) return byWall(.22)
    if (i % 3 === 1) {
      const { left, right } = strips[Math.floor(r() * strips.length)], edge = r() < .5 ? left : right
      const [x, z] = edge[Math.floor(r() * edge.length)]
      return [x + (r() - .5) * .07, z + (r() - .5) * .07]
    }
    const a = r() * Math.PI * 2, out = .17 + r() ** 2 * .45
    return [outlet[0] + Math.cos(a) * out, outlet[1] + Math.sin(a) * out]
  }, () => .002 + r() ** 2 * .0035)
  return [chips, fine]
}
