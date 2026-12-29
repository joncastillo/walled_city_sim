import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'

// The height of the fuk paper off the wall at a point of its own square (u, v from -.5 to .5): cockled by the paste,
// with a ridge where it was folded in the shop it came from.
const fukHeight = (u: number, v: number) => .0018 + .0007 * Math.sin(u * 19 + v * 7 + 1) * Math.sin(v * 13 - u * 4)
  + .00022 * Math.sin(u * 61 - v * 23) * Math.sin(v * 47 + 2) + .0011 * Math.exp(-(((u - v * .06) / .022) ** 2))

export const pinSeat = .00075

// Centres in metres in the upright diamond, 12 mm in from the points.
export function pinCentres(side: number) {
  const reach = side * Math.SQRT1_2 - .012
  return [[0, reach], [-reach, 0], [reach, 0]]
}

export function fukSheet(side: number) {
  const pins = pinCentres(side)
  const shape = new T.PlaneGeometry(side, side, 48, 48), at = shape.attributes.position
  const fold = .052, roll = .0175
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / side, v = at.getY(i) / side
    // Knife cuts wander slowly; they are not torn.
    let x = u * side, y = v * side, z = fukHeight(u, v)
    if (Math.abs(u) > .499) x += .0007 * Math.sin(v * 11 + u * 9) + .00025 * Math.sin(v * 43)
    if (Math.abs(v) > .499) y += .0007 * Math.sin(u * 13 + v * 5) + .00025 * Math.sin(u * 37)
    // Press the paper flat beneath each head, easing out through a puckered ring.
    // Allow a full mesh diagonal around the cap for triangles spanning the transition.
    const seat = .0065 + side * Math.SQRT2 / shape.parameters.widthSegments
    for (const [px, py] of pins) {
      const dx = (x - y) * Math.SQRT1_2 - px, dy = (x + y) * Math.SQRT1_2 - py
      const distance = Math.hypot(dx, dy)
      if (distance >= seat + .014) continue
      const t = T.MathUtils.smoothstep(distance, seat, seat + .014)
      z = pinSeat + t * (z - pinSeat) + .0014 * t * (1 - t) * Math.sin(6 * Math.atan2(dy, dx))
    }
    // Past the fold line the corner (-.5, -.5) wraps round a small roller, so its pale back shows.
    const past = fold - (u + v + 1) * side * Math.SQRT1_2
    if (past > 0) {
      const turn = past / roll, back = (past - roll * Math.sin(turn)) * Math.SQRT1_2
      x += back
      y += back
      z += roll * (1 - Math.cos(turn))
    }
    at.setXYZ(i, x, y, z)
  }
  shape.computeVertexNormals()
  return shape
}

// Walk the boundary counterclockwise, starting at the lower left.
function perimeter(shape: T.PlaneGeometry) {
  const n = shape.parameters.widthSegments, stride = n + 1
  const edge: number[] = []
  for (let i = 0; i < n; i++) edge.push(n * stride + i)
  for (let i = n; i > 0; i--) edge.push(i * stride + n)
  for (let i = n; i > 0; i--) edge.push(i)
  for (let i = 0; i < n; i++) edge.push(i * stride)
  return edge
}

// Give the rolled corner a cut edge. The back and the edge share the pale fibre finish.
export function paperBack(shape: T.PlaneGeometry) {
  const { position, normal, uv } = shape.attributes
  const points: number[] = [], coords: number[] = [], indices = Array.from(shape.index!.array)
  for (let i = 0; i < position.count; i++) {
    points.push(position.getX(i) - normal.getX(i) * .00016, position.getY(i) - normal.getY(i) * .00016,
      position.getZ(i) - normal.getZ(i) * .00016)
    coords.push(uv.getX(i), uv.getY(i))
  }
  const edge = perimeter(shape)
  for (let i = 0; i < edge.length; i++) {
    const a = edge[i], b = edge[(i + 1) % edge.length]
    const start = points.length / 3
    for (const k of [a, b]) {
      points.push(position.getX(k), position.getY(k), position.getZ(k))
      points.push(...points.slice(3 * k, 3 * k + 3))
      coords.push(uv.getX(k), uv.getY(k), uv.getX(k), uv.getY(k))
    }
    // Inward winding for the BackSide material.
    indices.push(start, start + 2, start + 1, start + 1, start + 2, start + 3)
  }
  const back = new T.BufferGeometry()
  back.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  back.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  back.setIndex(indices)
  back.computeVertexNormals()
  return back
}

// Project the outline onto the wall. Only the loose foot casts a long shadow.
export function paperShadow(shape: T.PlaneGeometry, side: number) {
  const width = side * Math.SQRT2 + .04, at = shape.attributes.position
  const map = canvasMap(256, 256, c => {
    c.translate(128, 128)
    c.filter = 'blur(3px)'
    c.fillStyle = 'rgba(28,12,4,.48)'
    c.beginPath()
    for (const i of perimeter(shape)) {
      const x = (at.getX(i) - at.getY(i)) * Math.SQRT1_2, y = (at.getX(i) + at.getY(i)) * Math.SQRT1_2
      const depth = at.getZ(i) + .0015
      c.lineTo((x + depth * .18) * 256 / width, (depth * .78 - y) * 256 / width)
    }
    c.closePath()
    c.fill()
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(width, width), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  mesh.position.z = .0002
  return mesh
}
