import * as T from 'three'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { fbm, hash, smooth } from '../../../../../../../materials/lattice-noise'

// 1C. A provisional pressed rim in the ochre finish of the cup shelf.
// Millimetres from the outer edge, projection from plaster, distance across the texture.
// The roll ends before the clip seats at 7 mm. Glass starts at 32.5 mm from the wall.
const profile = [
  [5, .6, 1], [5, 3, 3.4], [4.7, 3.6, 4], [4, 4, 5],
  [2, 4, 7], [.6, 4.6, 8.5], [0, 6, 10], [0, 29, 33],
  [.3, 30.6, 34.6], [1.2, 31.9, 36.2], [2.5, 32.7, 37.7],
  [3.6, 32.9, 38.8], [4.6, 32.6, 40], [5.6, 32, 41.2],
  [6.5, 31.9, 42.2], [24, 31.9, 59.7],
]

function pressedRim() {
  const points: number[] = [], uv: number[] = [], indices: number[] = []
  const steps = 8, stride = profile.length
  // Start at the left end of the bottom rail and unwrap once around the rim.
  const corners = [[161.5, -207], [161.5, 207], [-161.5, 207], [-161.5, -207]]
  let distance = 0
  const perimeter = 2 * (323 + 414) + 52 * Math.PI
  for (const [corner, [z, y]] of corners.entries()) {
    distance += corner % 2 ? 414 : 323
    for (let i = 0; i <= steps; i++) {
      const angle = (corner - 1 + i / steps) * Math.PI / 2
      const along = distance + 13 * Math.PI * i / steps
      for (const [inset, depth, across] of profile) {
        const radius = 26 - inset
        points.push(-depth, y + radius * Math.sin(angle), z + radius * Math.cos(angle))
        uv.push(along / perimeter, 1 - across / 62)
      }
    }
    distance += 13 * Math.PI
  }
  // Duplicate the last column at u=0 for the bottom straight.
  points.unshift(...points.slice(-3 * stride))
  uv.unshift(...profile.flatMap(([, , across]) => [0, 1 - across / 62]))
  const center = points.length / 3
  points.push(-31.9, 0, 0)
  uv.push(.5, .02)
  for (let a = 0; a < center - stride; a++) {
    const b = a + stride
    if ((a + 1) % stride) indices.push(a, b, a + 1, a + 1, b, b + 1)
    else indices.push(a, b, center)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.scale(.001, .001, .001)
  geometry.computeVertexNormals()
  // Keep the highlight continuous across the texture seam.
  const normals = geometry.getAttribute('normal')
  for (let i = 0; i < stride; i++) {
    const last = center - stride + i
    const n = new T.Vector3().fromBufferAttribute(normals, i)
    n.add(new T.Vector3().fromBufferAttribute(normals, last)).normalize()
    normals.setXYZ(i, n.x, n.y, n.z)
    normals.setXYZ(last, n.x, n.y, n.z)
  }
  return geometry
}

function ochreEnamel() {
  const width = 2048, height = 80
  const map = canvasMap(width, height, c => {
    const image = c.createImageData(width, height)
    for (let y = 0; y < height; y++) {
      const v = (y + .5) / height, across = 62 * v
      const lip = 1 - smooth(0, 4, Math.abs(across - 38))
      const socket = 1 - smooth(4, 10, across)
      for (let x = 0; x < width; x++) {
        const u = x / width
        const grain = hash(x, y, 857)
        const mottling = fbm(u, v, 70, 3, 733)
        const pits = fbm(u, v, 360, 14, 857, 3)
        // Water collects below the pane and around the two lower clips.
        const bottom = 1 - smooth(.20, .26, Math.min(Math.abs(u - .10), 1 - Math.abs(u - .10)) * 2)
        const clip = 1 - smooth(0, .014, Math.abs(Math.abs(u - .099) - .073))
        const damp = bottom * smooth(36, 55, across) * (.55 + clip)
        const wear = .55 * pits + .35 * mottling + .1 * grain + .08 * lip + .12 * damp
        const chip = smooth(.78, .86, wear)
        const stain = smooth(.59, .81, wear)
        const tone = 30 * (mottling - .5) + 10 * (grain - .5) - 42 * socket - 14 * damp
        const at = 4 * (y * width + x)
        image.data[at] = 191 + tone - 38 * stain - 82 * chip
        image.data[at + 1] = 166 + tone - 61 * stain - 56 * chip
        image.data[at + 2] = 115 + tone - 46 * stain - 23 * chip
        image.data[at + 3] = 255
      }
    }
    c.putImageData(image, 0, 0)
  }, false, 512)
  return new T.MeshPhongMaterial({
    map, bumpMap: map, bumpScale: .00045, specularMap: map, specular: '#847969', shininess: 32,
  })
}

export function ochreSurround(g: T.Group, wall: number, mid: number, z: number) {
  const frame = new T.Mesh(pressedRim(), ochreEnamel())
  frame.name = 'Mirror surround'
  frame.position.set(wall, mid, z)
  g.add(frame)
}
