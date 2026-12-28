// Ambient visibility in the bind pose. Project the meshes along evenly
// spaced directions and count the blocked light at each surface point.
// No renderer, scene lighting or random seed is needed.
export function occlusion(receiver, neighbours, centre, radius, samples = 256) {
  const size = 448, depth = new Float32Array(size * size)
  const meshes = [receiver, ...neighbours].map(({ positions, triangles }) => ({
    positions, triangles, projected: new Float32Array(positions.length),
  }))
  const count = receiver.positions.length / 3, { normals } = receiver
  const total = new Float64Array(count), covered = new Float64Array(count)
  const scale = size / (2 * radius)
  const bound = x => Math.max(0, Math.min(size - 1, x))
  for (let i = 0; i < samples; i++) {
    const azimuth = i * 2.399963229728653
    const y = (2 * i + 1) / samples - 1, horizontal = Math.sqrt(1 - y * y)
    const u = Math.cos(azimuth), v = Math.sin(azimuth)
    depth.fill(-Infinity)
    for (const { positions, triangles, projected: p } of meshes) {
      for (let j = 0; j < positions.length; j += 3) {
        const a = positions[j] - centre[0], b = positions[j + 1] - centre[1], c = positions[j + 2] - centre[2]
        const radial = a * u + c * v
        p[j] = size / 2 + scale * (c * u - a * v)
        p[j + 1] = size / 2 + scale * (b * horizontal - y * radial)
        p[j + 2] = b * y + horizontal * radial
      }
      for (let j = 0; j < triangles.length; j += 3) {
        const a = triangles[j] * 3, b = triangles[j + 1] * 3, c = triangles[j + 2] * 3
        const x0 = p[a], y0 = p[a + 1], z0 = p[a + 2]
        const bx = p[b] - x0, by = p[b + 1] - y0, cx = p[c] - x0, cy = p[c + 1] - y0
        const det = bx * cy - by * cx
        if (Math.abs(det) < .001) continue
        const x1 = bound(Math.ceil(Math.min(x0, p[b], p[c]))), x2 = bound(Math.floor(Math.max(x0, p[b], p[c])))
        const y1 = bound(Math.ceil(Math.min(y0, p[b + 1], p[c + 1]))), y2 = bound(Math.floor(Math.max(y0, p[b + 1], p[c + 1])))
        const dz1 = p[b + 2] - z0, dz2 = p[c + 2] - z0
        for (let row = y1; row <= y2; row++) for (let col = x1; col <= x2; col++) {
          const s = ((col - x0) * cy - (row - y0) * cx) / det
          const t = (bx * (row - y0) - by * (col - x0)) / det
          if (s < 0 || t < 0 || s + t > 1) continue
          const k = row * size + col
          depth[k] = Math.max(depth[k], z0 + s * dz1 + t * dz2)
        }
      }
    }
    const p = meshes[0].projected
    for (let k = 0; k < count; k++) {
      const j = 3 * k
      const light = normals[j + 1] * y + (normals[j] * u + normals[j + 2] * v) * horizontal
      if (light <= 0) continue
      total[k] += light
      const x = Math.round(p[j]), z = Math.round(p[j + 1])
      if (x < 0 || x >= size || z < 0 || z >= size) continue
      const distance = depth[z * size + x] - p[j + 2]
      // Ignore the receiving triangle itself and fade out distant blockers.
      if (distance > 1.4 / scale) covered[k] += light / (1 + (distance / (.48 * radius)) ** 2)
    }
  }
  return Uint8Array.from(covered, (v, i) => Math.round(255 * v / (total[i] || 1)))
}
