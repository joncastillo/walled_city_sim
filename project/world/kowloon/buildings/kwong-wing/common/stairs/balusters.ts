import * as T from 'three'
import { tier } from '../../../../../../../engine/quality'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { random } from '../../../../../../../engine/objects'
import { stair } from '../../plan'

// P38 notes in entry-stair describe staggered returns. Keep the inferred
// post centres and iron sizes. All dimensions below are in metres.
const { landing, tread, divide } = stair
const z = divide - .08
const postX = (i: number) => landing + (i + .5) * tread
const radius = (i: number) => i === 0 || i === 3 || i === 7 ? .018 : .009

// Join consecutive rings without internal caps. Close the texture seam
// with matching normals, keeping roughly the same paint scale on each bar.
function sweep(group: T.Group, name: string, paint: T.Material, seed: number) {
  const sides = tier === 'low' ? 16 : 24
  const positions: number[] = [], colors: number[] = [], uv: number[] = [], faces: number[] = []
  const stride = sides + 1
  let length = 0
  function ring(point: (cos: number, sin: number) => number[], shade = 1, rust = 0) {
    const start = positions.length / 3
    for (let j = 0; j <= sides; j++) {
      const angle = j * 2 * Math.PI / sides
      const p = point(Math.cos(angle), Math.sin(angle))
      const k = start + j, prev = k - stride
      if (start && !j) {
        length += Math.hypot(...p.map((v, axis) => v - positions[3 * prev + axis]))
      }
      positions.push(...p)
      const stain = rust * (.5 + .31 * Math.sin(3 * angle + seed) + .19 * Math.cos(7 * angle - seed))
      colors.push(shade + stain * .58, shade - stain * .21, shade - stain * .49)
      uv.push(seed * .137 + j / sides, length / .31 + seed * .213)
      if (start && j) faces.push(prev - 1, k - 1, prev, prev, k - 1, k)
    }
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    const normals = geo.attributes.normal
    for (let i = 0; i < normals.count; i += stride) {
      const n = new T.Vector3().fromBufferAttribute(normals, i)
      n.add(new T.Vector3().fromBufferAttribute(normals, i + sides)).normalize()
      for (const j of [i, i + sides]) normals.setXYZ(j, n.x, n.y, n.z)
    }
    const mesh = new T.Mesh(geo, paint)
    mesh.name = name
    group.add(mesh)
  }
  return { ring, finish }
}

// The same flakes break the sheen and expose the darker metal underneath.
function brushedIron() {
  function coat(relief: boolean) {
    const next = random(3817)
    return canvasMap(192, 512, c => {
      c.fillStyle = relief ? '#bdbdbd' : '#504a40'
      c.fillRect(0, 0, 192, 512)
      for (let i = 0; i < 3500; i++) {
        const pale = next() < .5
        c.fillStyle = relief ? (pale ? '#cccccc' : '#aaaaaa') : (pale ? '#fff5df12' : '#20191124')
        c.fillRect(next() * 192, next() * 512, .4 + next(), next() ** 4 * 49 + 1)
      }
      for (let i = 0; i < 78; i++) {
        const x = 5 + next() * 182, y = 7 + next() * 498, size = .3 + next() ** 3 * 3
        for (let j = 0; j < 12; j++) {
          const dx = x + (next() - .5) * size * 2, dy = y + (next() - .5) * size * 3
          const edge = j < 5
          c.fillStyle = relief ? (edge ? '#ededed' : '#949494') : (edge ? '#9a603aaa' : '#322821bf')
          c.fillRect(dx, dy, .6 + next(), .5 + next() * 2)
        }
      }
    })
  }
  const wear = coat(true)
  wear.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({
    map: coat(false), roughnessMap: wear, bumpMap: wear, bumpScale: .12,
    vertexColors: true, roughness: .82, metalness: .2,
  })
}

export function balusters(group: T.Group, grip: T.Mesh[], first: number, rise: number) {
  const paint = brushedIron()
  const slope = rise / tread, scale = Math.hypot(1, slope)
  const height = (x: number) => first + .9 + (x - landing) * slope
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 1, 0))
  const rail = .01
  for (let i = 0; i <= 7; i++) {
    const x = postX(i), r = radius(i), main = r === .018
    const post = sweep(group, main ? 'Landing post ' + i : 'Stair upright', paint, i)
    if (main) {
      const base = first + (i + 1) * rise
      // Rolled flange, socket and shaft are one skin. Leave 1 mm at the cheek.
      for (const [dy, width, tone, rust] of [
        [.0004, .028, .42, .31], [.0015, .029, .56, .48], [.005, .029, .79, .58],
        [.0065, .0275, 1.19, .34], [.007, .023, .65, .45], [.009, .022, .76, .43],
        [.023, .022, .93, .21], [.025, .021, 1.22, .12], [.027, r, .68, .34],
        [.039, r, .89, .38], [.094, r, 1, .07],
      ]) post.ring((c, s) => [x + width * c, base + dy, z + width * s], tone, rust)
    } else {
      post.ring((c, s) => [x + r * c, height(x + r * c) - .64 + scale * Math.sqrt(rail ** 2 - (r * s) ** 2) + .0002,
        z + r * s], .59, .29)
    }
    post.ring((c, s) => [x + r * c, height(x) - .59, z + r * s])
    post.ring((c, s) => [x + r * c, height(x) - .09, z + r * s])
    // Fit the weld lip to the actual underside, including the landing bend.
    for (const [extra, gap, tone] of [[0, .009, .84], [.0006, .005, .71], [.002, .002, 1.17], [.0023, .0005, .64]]) {
      post.ring((c, s) => {
        const dx = (r + extra) * c, dz = (r + extra) * s
        ray.ray.origin.set(x + dx, height(x) - .12, z + dz)
        const hit = ray.intersectObjects(grip, false)[0]
        const underside = hit?.point.y ?? height(x + dx) - scale * Math.sqrt(.023 ** 2 - dz ** 2)
        return [x + dx, underside - gap, z + dz]
      }, tone, .14)
    }
    post.finish()
  }

  // Cut the ends around the receiving posts. The section is circular
  // perpendicular to the rake, so its vertical projection is an ellipse.
  function span(a: number, b: number, bent: boolean) {
    const left = postX(a), right = postX(b), mid = (left + right) / 2
    const r = bent ? .006 : rail
    const bar = sweep(group, bent ? 'Stair infill' : 'Lower rail', paint, a + (bent ? 8 : 16))
    function end(i: number, side: number, drop: number, inset: number, tone: number) {
      bar.ring((c, s) => {
        const dx = Math.sqrt(radius(i) ** 2 - (r * s) ** 2) + inset
        const x = postX(i) + side * dx
        return [x, height(x) - drop - r * c * scale, z + r * s]
      }, tone, .16)
    }
    const start = bent ? .55 : .64, stop = bent ? .14 : .64
    end(a, 1, start, .0002, .61)
    end(a, 1, start, .008, 1)
    if (bent) {
      // Sample the two tight bends separately from the long straight.
      const rake = new T.Vector2(1, slope).normalize()
      const vertical = new T.Vector2(0, 1)
      for (const upper of [false, true]) {
        const corner = new T.Vector2(mid, height(mid) - (upper ? stop : start))
        const curve = new T.QuadraticBezierCurve(
          corner.clone().addScaledVector(upper ? vertical : rake, -.018),
          corner, corner.clone().addScaledVector(upper ? rake : vertical, .018))
        for (let j = 0; j <= 5; j++) {
          const p = curve.getPoint(j / 5), t = curve.getTangent(j / 5)
          bar.ring((c, s) => [p.x + r * c * t.y, p.y - r * c * t.x, z + r * s])
        }
      }
    }
    end(b, -1, stop, .008, 1)
    end(b, -1, stop, .0002, .61)
    bar.finish()
  }
  span(0, 3, false)
  span(3, 7, false)
  for (let i = 0; i < 7; i++) span(i, i + 1, true)
}
