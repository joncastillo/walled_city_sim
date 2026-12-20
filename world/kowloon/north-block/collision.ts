import * as T from 'three'

// Where Mei fits, read from the meshes themselves: every triangle between ankle and head height is stamped on a 5 cm
// grid, grown by the walker's radius. A flood fill from the alley mouth then drops any pocket she cannot reach, so
// walls, linings, doors, stalls and fittings block exactly where they are drawn.
export const cell = .05
const foot = .22, head = 1.45 // metres. The floor, kerb, door steps and litter stay below foot and are stepped over.

export type Area = { minX: number, maxX: number, minZ: number, maxZ: number }
export type Grid = Area & { nx: number, nz: number, open: (x: number, z: number) => boolean }

type P = [number, number]

// The part of a triangle inside the height band, as a flat polygon in (x, z).
function band(v: T.Vector3[]): P[] {
  let poly = v.map(p => [p.x, p.y, p.z])
  for (const [limit, sign] of [[foot, 1], [head, -1]]) {
    const next: number[][] = []
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], da = (a[1] - limit) * sign, db = (b[1] - limit) * sign
      if (da >= 0) next.push(a)
      if (da >= 0 !== db >= 0) next.push(a.map((value, k) => value + (b[k] - value) * da / (da - db)))
    })
    poly = next
  }
  return poly.map(p => [p[0], p[2]])
}

// Reused between calls: each edge's run, rise and sideways shift by r.
const edge = { dx: new Float64Array(8), dz: new Float64Array(8), ox: new Float64Array(8), oz: new Float64Array(8), flat: new Uint8Array(8) }

// This runs for every triangle near the ground, so it avoids closures and per-row setup.
function stamp(mask: Uint8Array, area: Area, nx: number, nz: number, poly: P[], r: number) {
  const n = poly.length
  if (n > edge.dx.length) for (const key of ['dx', 'dz', 'ox', 'oz'] as const) edge[key] = new Float64Array(n * 2)
  if (n > edge.flat.length) edge.flat = new Uint8Array(n * 2)
  let minZ = Infinity, maxZ = -Infinity
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz)
    minZ = Math.min(minZ, a[1]); maxZ = Math.max(maxZ, a[1])
    edge.dx[i] = dx; edge.dz[i] = dz
    // 2: no length, so only its end cap counts. 1: level with the rows, so no row crosses it.
    edge.flat[i] = len < 1e-6 ? 2 : Math.abs(dz) < 1e-9 ? 1 : 0
    edge.ox[i] = -dz / len * r; edge.oz[i] = dx / len * r
  }
  const k0 = Math.max(0, Math.floor((minZ - r - area.minZ) / cell))
  const k1 = Math.min(nz - 1, Math.ceil((maxZ + r - area.minZ) / cell))
  for (let k = k0; k <= k1; k++) {
    // Each row is covered by one span: the polygon grown by r is as wide as its edges are within r of the row.
    const z = area.minZ + (k + .5) * cell
    let lo = 1e9, hi = -1e9
    for (let i = 0; i < n; i++) {
      const a = poly[i]
      // End caps.
      const h = r * r - (z - a[1]) ** 2
      if (h >= 0) { const w = Math.sqrt(h); lo = Math.min(lo, a[0] - w); hi = Math.max(hi, a[0] + w) }
      if (edge.flat[i]) continue
      // The edge itself, shifted r to either side.
      const dx = edge.dx[i], dz = edge.dz[i], ox = edge.ox[i], oz = edge.oz[i]
      for (let s = -1; s <= 1; s++) {
        const t = (z - a[1] - oz * s) / dz
        if (t < 0 || t > 1) continue
        const x = a[0] + dx * t + ox * s
        lo = Math.min(lo, x); hi = Math.max(hi, x)
      }
    }
    if (lo > hi) continue
    const i0 = Math.max(0, Math.ceil((lo - area.minX) / cell - .5)), i1 = Math.min(nx - 1, Math.floor((hi - area.minX) / cell - .5))
    if (i1 >= i0) mask.fill(1, k * nx + i0, k * nx + i1 + 1)
  }
}

// Build one grid per radius from every mesh under root. Solid polygons (lot outlines) are filled as well.
export function walkGrids(root: T.Object3D, area: Area, radii: number[], solid: P[][], start: P): Grid[] {
  const nx = Math.ceil((area.maxX - area.minX) / cell), nz = Math.ceil((area.maxZ - area.minZ) / cell)
  const masks = radii.map(() => new Uint8Array(nx * nz))
  const v = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  const box = new T.Box3(), matrix = new T.Matrix4(), instance = new T.Matrix4()
  const reach = Math.max(...radii)
  root.updateMatrixWorld(true)
  root.traverse(o => {
    const mesh = o as T.InstancedMesh
    // Stains, shade and water are see-through sheets that write no depth: she walks through them.
    if (!mesh.isMesh || [mesh.material].flat().every(m => m.transparent && !m.depthWrite)) return
    const geo = mesh.geometry, position = geo.attributes.position, index = geo.index
    geo.computeBoundingBox()
    for (let n = 0; n < (mesh.isInstancedMesh ? mesh.count : 1); n++) {
      matrix.copy(mesh.matrixWorld)
      if (mesh.isInstancedMesh) { mesh.getMatrixAt(n, instance); matrix.multiply(instance) }
      box.copy(geo.boundingBox!).applyMatrix4(matrix)
      if (box.max.y < foot || box.min.y > head || box.max.x < area.minX - reach || box.min.x > area.maxX + reach ||
        box.max.z < area.minZ - reach || box.min.z > area.maxZ + reach) continue
      const count = index ? index.count : position.count
      for (let i = 0; i + 2 < count; i += 3) {
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(position, index ? index.getX(i + k) : i + k).applyMatrix4(matrix)
        if (Math.max(v[0].y, v[1].y, v[2].y) < foot || Math.min(v[0].y, v[1].y, v[2].y) > head) continue
        const poly = band(v)
        if (!poly.length) continue
        radii.forEach((r, j) => {
          stamp(masks[j], area, nx, nz, poly, r)
          // A level face inside the band (a table top) also covers what lies within it.
          fill(masks[j], area, nx, nz, poly)
        })
      }
    }
  })
  for (const poly of solid) radii.forEach((r, j) => {
    // A room cut into a wall makes this polygon concave. Grow each wall separately.
    poly.forEach((a, i) => stamp(masks[j], area, nx, nz, [a, poly[(i + 1) % poly.length]], r))
    fill(masks[j], area, nx, nz, poly)
  })
  return masks.map(mask => flood(mask, area, nx, nz, start))
}

function fill(mask: Uint8Array, area: Area, nx: number, nz: number, poly: P[]) {
  if (poly.length < 3) return
  const zs = poly.map(p => p[1])
  const k0 = Math.max(0, Math.ceil((Math.min(...zs) - area.minZ) / cell - .5))
  const k1 = Math.min(nz - 1, Math.floor((Math.max(...zs) - area.minZ) / cell - .5))
  for (let k = k0; k <= k1; k++) {
    const z = area.minZ + (k + .5) * cell, cross: number[] = []
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length]
      if (a[1] > z !== b[1] > z) cross.push(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]))
    })
    cross.sort((a, b) => a - b)
    for (let j = 0; j + 1 < cross.length; j += 2) {
      const i0 = Math.max(0, Math.ceil((cross[j] - area.minX) / cell - .5)), i1 = Math.min(nx - 1, Math.floor((cross[j + 1] - area.minX) / cell - .5))
      if (i1 >= i0) mask.fill(1, k * nx + i0, k * nx + i1 + 1)
    }
  }
}

function flood(mask: Uint8Array, area: Area, nx: number, nz: number, start: P): Grid {
  const reached = new Uint8Array(nx * nz), stack = new Int32Array(nx * nz)
  let top = 0
  const visit = (at: number) => { if (!mask[at] && !reached[at]) { reached[at] = 1; stack[top++] = at } }
  visit(Math.floor((start[1] - area.minZ) / cell) * nx + Math.floor((start[0] - area.minX) / cell))
  while (top) {
    const at = stack[--top], i = at % nx
    if (i > 0) visit(at - 1)
    if (i < nx - 1) visit(at + 1)
    if (at >= nx) visit(at - nx)
    if (at < nx * (nz - 1)) visit(at + nx)
  }
  return {
    ...area, nx, nz,
    open: (x, z) => {
      const i = Math.floor((x - area.minX) / cell), k = Math.floor((z - area.minZ) / cell)
      return i >= 0 && i < nx && k >= 0 && k < nz && reached[k * nx + i] === 1
    },
  }
}
