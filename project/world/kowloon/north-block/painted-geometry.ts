import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Match the 80 cm wear tile on engine boxes. Work in local axes before turning the wall.
function fitGrime(g: T.BufferGeometry, x: number, y: number, z: number) {
  const { uv, normal } = g.attributes
  const offset = Math.sin(x * 7 + y * 13 + z * 29)
  const tile = .8
  if (g instanceof T.BoxGeometry) {
    const { width, height, depth } = g.parameters
    for (let i = 0; i < uv.count; i++) {
      const across = Math.abs(normal.getX(i)) > .5 ? depth : width
      const up = Math.abs(normal.getY(i)) > .5 ? depth : height
      uv.setXY(i, offset + uv.getX(i) * across / tile, offset * 3 + uv.getY(i) * up / tile)
    }
  } else if (g instanceof T.CylinderGeometry && g.parameters.height > 1) {
    // Keep one full turn at the pipe seam and leave the circular caps alone.
    const { height, heightSegments, radialSegments } = g.parameters
    const sideCount = (heightSegments + 1) * (radialSegments + 1)
    for (let i = 0; i < sideCount; i++) uv.setY(i, offset + uv.getY(i) * height / tile)
  }
}

// Keep shared vertices, normals and UV seams when combining the block's fixed fittings.
export function paintGeometry(g: T.BufferGeometry, color: string, x: number, y: number, z: number, yaw: number) {
  fitGrime(g, x, y, z)
  g.rotateY(yaw).translate(x, y, z)
  const tint = new T.Color(color)
  const rgb = [tint.r, tint.g, tint.b].map(c => Math.round(c * 65535))
  const colors = new Uint16Array(g.attributes.position.count * 3)
  for (let i = 0; i < colors.length; i += 3) colors.set(rgb, i)
  g.setAttribute('color', new T.BufferAttribute(colors, 3, true))
  g.computeBoundingBox()
  // Dirt and shade gather towards the foot of each fitting: its colour deepens downward.
  const { min, max } = g.boundingBox!, rise = max.y - min.y, at = g.attributes.position
  if (rise > .06) for (let i = 0; i < at.count; i++) {
    const shade = .72 + .28 * Math.sqrt(Math.max(0, (at.getY(i) - min.y) / rise))
    for (let k = 0; k < 3; k++) colors[i * 3 + k] = Math.round(rgb[k] * shade)
  }
  // Uneven weathering: patches of darker grime and rust tinge vary along each fitting.
  for (let i = 0; i < at.count; i++) {
    const n = Math.sin(at.getX(i) * 7.3 + at.getZ(i) * 5.1) * Math.sin(at.getY(i) * 3.9 + at.getX(i) * 2.2)
    if (n > .25) for (let k = 0; k < 3; k++) colors[i * 3 + k] = Math.round(colors[i * 3 + k] * (1 - (n - .25) * [.22, .36, .48][k]))
  }
  return g
}

export function paintedCells(parts: T.BufferGeometry[], material: T.Material) {
  const cells = new Map<string, T.BufferGeometry[]>()
  const center = new T.Vector3()
  for (const part of parts) {
    part.boundingBox!.getCenter(center).divideScalar(12).floor()
    // Three.js merges indexed and unindexed geometry separately.
    const key = [center.x, center.y, center.z, !!part.index].join(',')
    const cell = cells.get(key)
    if (cell) cell.push(part)
    else cells.set(key, [part])
  }
  const group = new T.Group()
  for (const cell of cells.values()) group.add(new T.Mesh(mergeGeometries(cell)!, material))
  return group
}
