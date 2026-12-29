import * as T from 'three'

// Sweep a rounded rectangle around the bin. Each row gives height and corner
// radius in metres. The straight spans stay fixed through the swages and lip.
type Row = [height: number, radius: number]
const steps = 8
const count = 4 * (steps + 1)

function pressing(rows: Row[], part: 'body' | 'hood' | 'well') {
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const stride = count + 1
  for (const [j, [y, radius]] of rows.entries()) {
    let distance = 0
    const perimeter = 1.04 + 2 * Math.PI * radius
    for (let i = 0; i <= count; i++) {
      const corner = Math.floor((i % count) / (steps + 1))
      const a = (corner + (i % (steps + 1)) / steps) * Math.PI / 2
      const x = (corner === 0 || corner === 3 ? .155 : -.155) + radius * Math.cos(a)
      const z = (corner < 2 ? .105 : -.105) + radius * Math.sin(a)
      positions.push(x, y, z)
      // Unfold the eave beyond the crown so its vertical edge gets paint too.
      if (part === 'hood') {
        const scale = 1 + Math.max(0, .965 - y) * 5
        uv.push(.5 + x * scale / .62, .5 - z * scale / .5)
      } else {
        uv.push(distance / perimeter, (y - .16) / .664)
      }
      distance += i % (steps + 1) === steps ? (corner % 2 ? .21 : .31) : radius * Math.PI / (2 * steps)
      if (!j || i === count) continue
      const b = j * stride + i
      indices.push(b - stride, b, b + 1, b - stride, b + 1, b + 1 - stride)
    }
  }
  // The body continues down into the well. The well closes below the lip.
  function cap(row: number, up: boolean) {
    const centre = positions.length / 3
    positions.push(0, rows[row][0], 0)
    uv.push(.5, .5)
    for (let i = row * stride; i < row * stride + count; i++) {
      if (up) indices.push(centre, i + 1, i)
      else indices.push(centre, i, i + 1)
    }
  }
  if (part !== 'well') cap(0, false)
  if (part !== 'body') cap(rows.length - 1, true)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const normals = geometry.getAttribute('normal')
  for (let i = 0; i < rows.length * stride; i += stride) {
    const n = new T.Vector3().fromBufferAttribute(normals, i)
    n.add(new T.Vector3().fromBufferAttribute(normals, i + count)).normalize()
    for (const v of [i, i + count]) normals.setXYZ(v, n.x, n.y, n.z)
  }
  return geometry
}

function rib(y: number): Row[] {
  return [[y - .012, .075], [y - .007, .076], [y - .004, .08], [y + .004, .08], [y + .007, .076], [y + .012, .075]]
}

export function binShell() {
  return pressing([
    [.16, .05], [.16, .06], [.163, .068], [.17, .074], [.18, .075],
    ...rib(.31), ...rib(.72),
    [.793, .075], [.8, .076], [.806, .082], [.814, .083], [.822, .078],
    [.824, .072], [.824, .036], [.822, .032], [.816, .03],
  ], 'body')
}

export function binHood() {
  return pressing([
    [.93, .069], [.93, .087], [.932, .092], [.936, .095], [.942, .095],
    [.946, .091], [.949, .09], [.96, .09], [.973, .087], [.987, .079],
    [1.002, .065], [1.015, .046], [1.025, .024], [1.03, .009], [1.03, .004],
  ], 'hood')
}

export function binWell() {
  return pressing([[.816, .03], [.674, .03], [.66, .022], [.66, .018]], 'well')
}
