import * as T from 'three'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { fbm, hash } from '../../../../../../../materials/lattice-noise'

// The grip replaces four angular panels on the cylindrical part of the lip.
// Start on the lower edge and follow the opening around to close the moulding.
function grip(sides: number) {
  const points: number[] = [], triangles: number[] = []
  const perimeter = [
    [2, -1], [1, -1], [0, -1], [-1, -1], [-2, -1], [-2, 0],
    [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1], [2, 0],
  ]
  const count = perimeter.length
  for (const [step, height] of perimeter) {
    const angle = step * Math.PI * 2 / sides
    points.push(.083 * Math.cos(angle), .25 + .005 * height, .083 * Math.sin(angle))
  }

  // Lift the handle away from the water, narrowing at the neck and flaring
  // into a rounded thumb rest. All sections are in metres from the bowl axis.
  for (const [x, y, width, depth] of [
    [.085, .25, .016, .005], [.091, .25, .014, .0048], [.11, .251, .012, .0042],
    [.155, .255, .0125, .004], [.209, .261, .015, .004], [.241, .264, .017, .0045],
    [.249, .2645, .0165, .0046], [.256, .265, .014, .0045], [.261, .265, .01, .004],
    [.264, .265, .0055, .003], [.265, .265, .002, .0015],
  ]) {
    const base = points.length / 3
    for (let i = 0; i < count; i++) {
      const [step, h] = perimeter[i]
      const corner = Math.abs(step) === 2 && h !== 0
      points.push(x, y + h * depth * (corner ? .66 : 1), width * step / 2 * (corner ? .91 : 1))
      const a = base + i, b = base + (i + 1) % count
      triangles.push(a - count, b - count, a, a, b - count, b)
    }
  }
  const end = points.length / 3
  points.push(.2654, .265, 0)
  for (let i = 0; i < count; i++) triangles.push(end - count + i, end - count + (i + 1) % count, end)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setIndex(triangles)
  geo.computeVertexNormals()
  return geo
}

function creamPlastic() {
  const map = canvasMap(256, 256, c => {
    const image = c.createImageData(256, 256)
    for (let i = 0; i < image.data.length; i += 4) {
      const x = (i / 4) % 256, y = Math.floor(i / 1024)
      const patina = 22 * fbm(x / 256, y / 256, 6, 6, 312, 3) + 7 * hash(x, y, 94)
      image.data[i] = 248 - patina
      image.data[i + 1] = 238 - patina
      image.data[i + 2] = 205 - patina * 1.4
      image.data[i + 3] = 255
    }
    c.putImageData(image, 0, 0)
  })
  return new T.MeshStandardMaterial({ map, roughness: .39, bumpMap: map, bumpScale: .00018 })
}

export function dipper(sides: number) {
  const profile = [
    [0, .184], [.052, .184], [.06, .188], [.066, .2], [.082, .242],
    [.083, .245], [.083, .25], [.083, .255], [.082, .2565], [.0805, .257],
    [.078, .256], [.077, .248], [.058, .196], [.052, .191], [0, .191],
  ].map(([r, y]) => new T.Vector2(r, y))
  const bowl = new T.LatheGeometry(profile, sides)
  const faces = bowl.index!.array
  const kept: number[] = []
  for (let i = 0; i < faces.length; i += 6) {
    const angle = Math.floor(faces[i] / profile.length)
    const row = faces[i] % profile.length
    if (angle >= sides / 4 - 2 && angle < sides / 4 + 2 && (row === 5 || row === 6)) continue
    kept.push(...faces.slice(i, i + 6))
  }
  bowl.setIndex(kept)
  const handle = grip(sides)
  for (const geo of [bowl, handle]) {
    const p = geo.attributes.position
    const uv = []
    for (let i = 0; i < p.count; i++) uv.push(p.getX(i) * 6, (p.getZ(i) + p.getY(i) * .7) * 6)
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  }
  const cream = creamPlastic()
  const scoop = new T.Mesh(bowl, cream)
  scoop.name = 'Dipper'
  const stem = new T.Mesh(handle, cream)
  stem.name = 'Thumb grip'
  scoop.add(stem)
  return scoop
}
