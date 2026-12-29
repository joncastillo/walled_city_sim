// Tray-local metres. The six fill levels and scoop marks are provisional.
import * as T from 'three'

const width = .296, depth = .206, across = 56, down = 40
const dx = width / across, dz = depth / down

// Peak position, rise, centre of the scoop cut and its depth.
const fills = [
  [-.012, -.018, .053, .018, .019],
  [.024, -.009, .043, -.034, .012],
  [-.026, -.022, .058, .041, .006],
  [.008, -.013, .049, -.017, .014],
  [-.015, -.006, .039, .026, .017],
  [.019, -.016, .056, -.039, .009],
]

function height(x: number, z: number, i: number) {
  const [cx, cz, rise, cut, taken] = fills[i]
  const u = (x - cx) / .145, v = (z - cz) / .112
  const radius = Math.sqrt(u * u + v * v + .018)
  const ridge = .032 * Math.sin(12 * u + i) * Math.sin(7 * v - i)
  const mound = Math.max(0, 1.11 - radius + ridge)
  // The scoop leaves a round heel and a widening track towards the low lip.
  const t = (z - .046) / .055
  const d = Math.hypot((x - cut + .009 * t) / (.058 + .009 * t), t)
  const hollow = Math.max(0, 1 - d * d)
  const crumbs = .0007 * Math.sin(x * 243 + i) * Math.sin(z * 187 - i)
  return .016 + .062 * z + rise * mound - taken * hollow ** 2 + crumbs
}

export function riceHeap(i: number) {
  const geometry = new T.PlaneGeometry(width, depth, across, down).rotateX(-Math.PI / 2)
  const vertices = geometry.attributes.position
  const shade = new T.Float32BufferAttribute(new Float32Array(vertices.count * 3), 3)
  for (let j = 0; j < vertices.count; j++) {
    const x = vertices.getX(j), z = vertices.getZ(j)
    vertices.setY(j, height(x, z, i))
    // The inside faces of the planks screen the outer few millimetres of grain.
    const edge = Math.min(width / 2 - Math.abs(x), depth / 2 - Math.abs(z))
    const light = 1 - .48 * Math.exp(-edge / .007)
    shade.setXYZ(j, light, light, light)
  }
  geometry.setAttribute('color', shade)
  geometry.computeVertexNormals()

  // Interpolate on the same diagonal as PlaneGeometry, including at the scoop cut.
  function level(x: number, z: number) {
    const u = (x + width / 2) / dx, v = (z + depth / 2) / dz
    const col = Math.min(across - 1, Math.floor(u)), row = Math.min(down - 1, Math.floor(v))
    const j = row * (across + 1) + col, a = u - col, b = v - row
    const left = vertices.getY(j + across + 1), right = vertices.getY(j + 1)
    if (a + b <= 1) return (1 - a - b) * vertices.getY(j) + a * right + b * left
    return (a + b - 1) * vertices.getY(j + across + 2) + (1 - a) * left + (1 - b) * right
  }
  return { geometry, level }
}

// A rounded kernel with a narrower end. Smooth normals keep the highlights soft.
export function kernel() {
  const shape = new T.SphereGeometry(1, 6, 4).rotateZ(Math.PI / 2)
  const p = shape.attributes.position
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j), girth = 1.14 - .13 * x
    p.setXYZ(j, x, p.getY(j) * girth, p.getZ(j) * girth)
  }
  return shape
}

export function topGrains(i: number, level: (x: number, z: number) => number, s: () => number, low: boolean) {
  const spots: T.Vector3[] = []
  // Reject neighbours within one full grain length, including the longest grade.
  const spacing = .0106, stride = 32
  const cells = new Map<number, T.Vector3>()
  function crowded(x: number, z: number, cell: number) {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const near = cells.get(cell + a * stride + b)
      if (near && (x - near.x) ** 2 + (z - near.z) ** 2 < spacing ** 2) return true
    }
    return false
  }
  for (let j = 0; j < (low ? 360 : 2600); j++) {
    const x = (s() - .5) * .284, z = (s() - .5) * .194
    if (i < 4 && Math.abs(x - .078) < .039 && Math.abs(z + .012) < .022) continue
    if (!i && Math.abs(x - .018) < .054 && Math.abs(z - .048) < .042) continue
    const cell = Math.floor(x / spacing) + stride * Math.floor(z / spacing)
    if (cells.has(cell) || crowded(x, z, cell)) continue
    const spot = new T.Vector3(x, level(x, z), z)
    cells.set(cell, spot)
    spots.push(spot)
  }
  return spots
}
