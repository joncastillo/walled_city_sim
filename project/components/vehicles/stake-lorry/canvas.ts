import * as T from 'three'

// Longitudinal coordinates from model/load.py. The exported UVs run from tail to cab.
export const ties = [.14, .5, .85]
const { smoothstep } = T.MathUtils

// A raised pleat with a narrower crown than its two sloping sides.
function pleat(distance: number, width: number) {
  return Math.max(0, 1 - Math.abs(distance) / width) ** 2
}

function gather(p: T.Vector3, u: number, v: number) {
  const side = Math.sign(p.z)
  const across = Math.abs(2 * v - 1)
  const skirt = smoothstep(across, .69, .94)
  const free = smoothstep(Math.min(u, 1 - u), .055, .11)
  const tie = ties.reduce((near, t) => Math.abs(u - t) < Math.abs(u - near) ? t : near)
  const distance = Math.abs(u - tie)
  // Leave the rope and the neighbouring strip of triangles on the original surface.
  const slack = free * smoothstep(distance, .034, .079)
  if (!slack) return

  // Folds fan out from each tied shoulder. Bracket a broad roll with a smaller return
  // fold, changing the slope and spacing on opposite sides of the load.
  const slope = .39 + .08 * side + .07 * Math.sign(u - tie)
  const pull = distance - slope * (.89 - across)
  const roll = pleat(pull, .068) + .53 * pleat(pull - .085, .049)
  const rise = slack * (.034 * roll + .013 * pleat(distance - .12 - side * .04 * skirt, .064))
  p.y += rise * (1 - skirt)
  // Leave the widest existing billows at their original width.
  p.z += side * Math.min(rise * skirt, Math.max(0, 1.09 - Math.abs(p.z)))

  // Ease the lower edge down between ties, clear of the boards and bolts.
  p.y -= .023 * slack * smoothstep(across, .88, 1) * smoothstep(distance, .065, .17)
}

// Split the full sheet once for the diagonal creases. Keep the original surface
// under the ropes and share midpoints except where the exporter split a sharp edge.
export function foldCanvas(source: T.BufferGeometry, phone: boolean) {
  const { position, uv } = source.attributes
  const index = source.index
  if (!index || !uv) return source
  const points: T.Vector3[] = []
  const coords: T.Vector2[] = []
  for (let i = 0; i < position.count; i++) {
    points.push(new T.Vector3().fromBufferAttribute(position, i))
    coords.push(new T.Vector2(uv.getX(i), uv.getY(i)))
  }

  const edges = new Map<number, number>()
  function middle(a: number, b: number) {
    const key = Math.min(a, b) * position.count + Math.max(a, b)
    const known = edges.get(key)
    if (known !== undefined) return known
    const i = points.length
    points.push(points[a].clone().add(points[b]).multiplyScalar(.5))
    coords.push(coords[a].clone().add(coords[b]).multiplyScalar(.5))
    edges.set(key, i)
    return i
  }

  const triangles: number[] = []
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2)
    if (phone) {
      triangles.push(a, b, c)
      continue
    }
    const ab = middle(a, b), bc = middle(b, c), ca = middle(c, a)
    triangles.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca)
  }
  points.forEach((p, i) => gather(p, coords[i].x, coords[i].y))
  const sheet = new T.BufferGeometry().setFromPoints(points)
  sheet.setAttribute('uv', new T.Float32BufferAttribute(coords.flatMap(uv => uv.toArray()), 2))
  sheet.setIndex(triangles)
  sheet.computeVertexNormals()
  return sheet
}
