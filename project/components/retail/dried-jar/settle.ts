import type { BufferGeometry } from 'three'

// Drop each piece onto the stock below. Each millimetre square stores the
// highest surface already there, and the bottom and top of the incoming piece.
const step = .001
const width = 144
const cells = width * width

export function jarBed() {
  const bed = new Float32Array(cells).fill(.007)
  const low = new Float32Array(cells).fill(Infinity)
  const high = new Float32Array(cells).fill(-Infinity)
  const used: number[] = []

  function sample(x: number, z: number, y: number) {
    const k = x + z * width
    if (low[k] === Infinity) used.push(k)
    low[k] = Math.min(low[k], y)
    high[k] = Math.max(high[k], y)
  }

  // Scan both sets of grid lines. The extrema of a triangle within a
  // square occur at a vertex, an edge crossing or a covered grid corner.
  function span(x: number, z: number, y: number, u: number, v: number, h: number, swap: boolean) {
    for (let row = Math.ceil(z); row <= v; row++) {
      if (v === z) break
      const t = (row - z) / (v - z)
      const column = Math.floor(x + t * (u - x)), height = y + t * (h - y)
      if (swap) {
        sample(row - 1, column, height)
        sample(row, column, height)
      } else {
        sample(column, row - 1, height)
        sample(column, row, height)
      }
    }
  }

  return (piece: BufferGeometry, spots: { x: number, z: number, limit: number }[]) => {
    const p = piece.attributes.position, index = piece.index!
    const xs = [], zs = []
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / step + width / 2, z = p.getZ(i) / step + width / 2
      xs.push(x)
      zs.push(z)
      sample(Math.floor(x), Math.floor(z), p.getY(i))
    }
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2)
      for (let j = i; j < i + 3; j++) {
        const m = index.getX(j), n = index.getX(j === i + 2 ? i : j + 1)
        const l = xs[m] < xs[n] ? m : n, r = l === m ? n : m
        const s = zs[m] < zs[n] ? m : n, t = s === m ? n : m
        span(zs[l], xs[l], p.getY(l), zs[r], xs[r], p.getY(r), true)
        span(xs[s], zs[s], p.getY(s), xs[t], zs[t], p.getY(t), false)
      }
      const dx = xs[b] - xs[a], dz = zs[b] - zs[a], ex = xs[c] - xs[a], ez = zs[c] - zs[a]
      const det = dx * ez - dz * ex
      if (!det) continue
      const right = Math.max(xs[a], xs[b], xs[c]), end = Math.max(zs[a], zs[b], zs[c])
      for (let x = Math.ceil(Math.min(xs[a], xs[b], xs[c])); x <= right; x++) {
        for (let z = Math.ceil(Math.min(zs[a], zs[b], zs[c])); z <= end; z++) {
          const u = ((x - xs[a]) * ez - (z - zs[a]) * ex) / det
          const v = ((z - zs[a]) * dx - (x - xs[a]) * dz) / det
          if (u < 0 || v < 0 || u + v > 1) continue
          const y = p.getY(a) * (1 - u - v) + p.getY(b) * u + p.getY(c) * v
          sample(x - 1, z - 1, y)
          sample(x, z - 1, y)
          sample(x - 1, z, y)
          sample(x, z, y)
        }
      }
    }
    let peak = -Infinity
    for (const k of used) peak = Math.max(peak, high[k])
    let best = Infinity, dx = 0, dz = 0
    for (const spot of spots) {
      const x = Math.round(spot.x / step), z = Math.round(spot.z / step)
      const shift = x + width * z
      let lift = -Infinity
      for (const k of used) {
        lift = Math.max(lift, bed[k + shift] - low[k] + .00005)
        if (lift >= best || lift + peak > spot.limit) break
      }
      if (lift < best && lift + peak <= spot.limit) {
        best = lift
        dx = x
        dz = z
      }
    }
    const fits = Number.isFinite(best)
    for (const k of used) {
      if (fits) bed[k + dx + width * dz] = high[k] + best
      low[k] = Infinity
      high[k] = -Infinity
    }
    used.length = 0
    if (fits) piece.translate(dx * step, best, dz * step)
    return fits
  }
}
