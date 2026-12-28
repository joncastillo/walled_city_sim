import type { Spot } from '../areas'
import type { Listed } from './index'

// Estimate the first views from the street's existing centimetre boxes. A coarse
// grid of rays distinguishes a shopfront from entire rooms hidden behind it.
const columns = 48, rows = 30, scale = 26, horizon = rows * .64, reach = 13
export type Facing = Spot & { faceX: number, faceZ: number }

export function routeCoverage(file: ArrayBuffer, pieces: Pick<Listed, 'box' | 'boxes'>[], views: Facing[]) {
  const boxes = new Int16Array(file), covered = new Float32Array(pieces.length)
  const hit = new Int32Array(columns * rows), depth = new Float32Array(hit.length)
  const inverseX = new Float64Array(columns), inverseZ = new Float64Array(columns)
  const from = new Float64Array(rows), to = new Float64Array(rows)
  for (const [index, view] of views.entries()) {
    hit.fill(-1)
    depth.fill(reach)
    const { x, z, faceX, faceZ } = view, y = view.eyeY ?? (view.y ?? 0) + 1.45
    for (let col = 0; col < columns; col++) {
      const side = (col + .5 - columns / 2) / scale
      inverseX[col] = 1 / ((faceX - faceZ * side) || 1e-9)
      inverseZ[col] = 1 / ((faceZ + faceX * side) || 1e-9)
    }
    let k = 0
    for (let i = 0; i < pieces.length; i++) {
      const { box: b, boxes: count = 0 } = pieces[i], end = k + count * 8
      if (b[3] < x - reach * 1.5 || b[0] > x + reach * 1.5 || b[4] < y - reach || b[1] > y + reach ||
          b[5] < z - reach * 1.5 || b[2] > z + reach * 1.5) { k = end; continue }
      for (; k < end; k += 8) {
        const x0 = boxes[k] / 100 - x, x1 = boxes[k + 3] / 100 - x
        const y0 = boxes[k + 1] / 100 - y, y1 = boxes[k + 4] / 100 - y
        const z0 = boxes[k + 2] / 100 - z, z1 = boxes[k + 5] / 100 - z
        const near = Math.max(.12, Math.min(x0 * faceX, x1 * faceX) + Math.min(z0 * faceZ, z1 * faceZ))
        const far = Math.min(reach, Math.max(x0 * faceX, x1 * faceX) + Math.max(z0 * faceZ, z1 * faceZ))
        if (far < near) continue
        const bottom = Math.max(0, Math.ceil(horizon - .5 + scale * y0 / (y0 < 0 ? near : far)))
        const top = Math.min(rows - 1, Math.floor(horizon - .5 + scale * y1 / (y1 > 0 ? near : far)))
        if (top < bottom) continue
        for (let row = bottom; row <= top; row++) {
          const inv = scale / (row + .5 - horizon)
          from[row] = Math.min(y0 * inv, y1 * inv)
          to[row] = Math.max(y0 * inv, y1 * inv)
        }
        for (let col = 0; col < columns; col++) {
          const a = x0 * inverseX[col], b = x1 * inverseX[col], c = z0 * inverseZ[col], d = z1 * inverseZ[col]
          const entry = Math.max(.12, Math.min(a, b), Math.min(c, d)), exit = Math.min(reach, Math.max(a, b), Math.max(c, d))
          if (exit < entry) continue
          for (let row = bottom; row <= top; row++) {
            const slot = col * rows + row, distance = Math.max(entry, from[row])
            if (distance <= Math.min(exit, to[row]) && distance < depth[slot]) {
              depth[slot] = distance
              hit[slot] = i
            }
          }
        }
      }
    }
    for (const i of hit) if (i >= 0) covered[i] += 1 / (1 + .35 * index)
  }
  return covered
}

// Follow the same clearance and ground height as a normal walk. A closed shop
// door should not make us preload its back room in preference to the street.
export function firstSteps(start: Facing, open: (x: number, z: number, radius: number, y: number) => boolean,
  height: (x: number, z: number, y: number) => number, step?: (x: number, z: number, y: number) => void) {
  const views = [start]
  let y = start.y ?? 0
  for (let n = 1; n <= 24; n++) {
    const x = start.x + start.faceX * n / 4, z = start.z + start.faceZ * n / 4
    if (!open(x, z, .21, y)) break
    const next = height(x, z, y)
    if (Math.abs(next - y) > .35) break
    y = next
    step?.(x, z, y)
    if (!(n % 8)) views.push({ x, z, y, faceX: start.faceX, faceZ: start.faceZ })
  }
  return views
}

// A background request can otherwise undo the preload before the first step.
// Keep its order only while looking down this stretch, on the same floor.
export function followsRoute(start: Facing, at: Spot) {
  const dx = at.x - start.x, dz = at.z - start.z
  const along = dx * start.faceX + dz * start.faceZ
  return along >= -1 && along <= 6.5 && Math.abs(dx * start.faceZ - dz * start.faceX) <= 1.5 &&
    Math.abs((at.y ?? 0) - (start.y ?? 0)) < 1.5 && Math.abs(at.faceY ?? 0) < .55 &&
    start.faceX * (at.faceX ?? 0) + start.faceZ * (at.faceZ ?? 0) > .7
}
