import * as T from 'three'

// Atlas coordinates in the original drawing, in pixels. One pixel spans 2.5 mm.
type Vent = [x: number, y: number, width: number, height: number, pitch: number, vertical?: boolean]
export const vents: Vent[][] = [
  [[23, 27, 290, 144, 9]],
  [[24, 27, 134, 145, 8, true], [170, 27, 134, 145, 8, true]],
  [[23, 24, 217, 157, 7], [252, 80, 53, 97, 11]],
  [[23, 28, 289, 68, 13], [23, 112, 289, 68, 13]],
]

// Replace just the flat street face of the non-indexed rounded case. Keep the
// rolled edges and their smooth normals. All the folds go inside the cabinet.
export function pressGrille(caseGeo: T.BufferGeometry, model: number) {
  const { position, normal } = caseGeo.attributes
  const points: number[] = [], normals: number[] = []
  for (let i = 0; i < position.count; i += 3) {
    if (normal.getZ(i) === 1 && normal.getZ(i + 1) === 1 && normal.getZ(i + 2) === 1) continue
    for (let j = i; j < i + 3; j++) {
      points.push(position.getX(j), position.getY(j), position.getZ(j))
      normals.push(normal.getX(j), normal.getY(j), normal.getZ(j))
    }
  }
  const first = points.length / 3
  const corner = (x: number, y: number, depth = 0) => {
    points.push((x - 168) / 400, (108 - y) / 400, .2 - depth)
  }

  // Tile the enamel around the openings up to the 14 mm corner radius.
  const openings = vents[model]
  const sorted = (values: number[]) => [...new Set(values)].sort((a, b) => a - b)
  const xs = sorted([13.6, 322.4, ...openings.flatMap(([x, , w]) => [x, x + w])])
  const ys = sorted([13.6, 202.4, ...openings.flatMap(([, y, , h]) => [y, y + h])])
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
    const l = xs[i - 1], r = xs[i], t = ys[j - 1], b = ys[j]
    if (openings.some(([x, y, w, h]) => l >= x && r <= x + w && t >= y && b <= y + h)) continue
    corner(l, t); corner(l, b); corner(r, t)
    corner(r, t); corner(l, b); corner(r, b)
  }

  for (const [x, y, w, h, pitch, vertical] of openings) {
    const span = vertical ? h : w, length = vertical ? w : h
    // Run vertical blades bottom to top to preserve winding.
    const vertex = (along: number, across: number, depth: number) => {
      if (vertical) corner(x + across, y + h - along, depth)
      else corner(x + along, y + across, depth)
    }
    let last = 0, back = 0
    function fold(next: number, depth: number) {
      // Taper the ends back into the pressed surround.
      for (const [left, right] of [[0, 2], [2, span - 2], [span - 2, span]]) {
        const a = left === 0 ? 0 : 1, b = right === span ? 0 : 1
        vertex(left, last, a * back); vertex(left, next, a * depth); vertex(right, last, b * back)
        vertex(right, last, b * back); vertex(left, next, a * depth); vertex(right, next, b * depth)
      }
      last = next
      back = depth
    }
    fold(2, .012)
    for (let k = 4; k < length - 4; k += pitch) {
      fold(k, .002)
      fold(k + 3, .005)
      fold(k + 4, .012)
    }
    fold(length, 0)
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.computeVertexNormals()
  geo.attributes.normal.array.set(normals)
  geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(points.length / 3 * 2), 2))
  return { geo, first }
}
