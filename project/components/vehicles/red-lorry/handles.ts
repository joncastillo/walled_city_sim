import * as T from 'three'

// Match doors() in red-lorry.py. Both exports use the same square backing
// and grip. Keep the door seams, lock and all other hardware in their meshes.
const cx = 1.24 + .16 * (2.67 - 1.24) + .04
const cy = 1.25
const skin = .975

function cup() {
  const vertices: number[] = [], indices: number[] = []
  const count = 20
  // Half width, half height, corner radius and distance out from the skin.
  // Roll the lip back down to a shallow dish just clear of the door.
  const profile = [
    [.1, .042, .019, .0005],
    [.098, .04, .018, .006],
    [.095, .037, .017, .008],
    [.091, .033, .016, .008],
    [.086, .029, .015, .004],
    [.078, .024, .013, .001],
  ]
  for (const [w, h, r, depth] of profile) {
    const base = vertices.length / 3
    for (let i = 0; i < count; i++) {
      const corner = Math.floor(i / 5)
      const a = (corner + i % 5 / 4) * Math.PI / 2
      const x = (corner === 0 || corner === 3 ? 1 : -1) * (w - r) + r * Math.cos(a)
      const y = (corner < 2 ? 1 : -1) * (h - r) + r * Math.sin(a)
      vertices.push(x, y, depth)
      if (!base) continue
      const p = base + i, q = base + (i + 1) % count
      indices.push(p - count, q - count, p, p, q - count, q)
    }
  }
  const centre = vertices.length / 3
  vertices.push(0, 0, .001)
  for (let i = 0; i < count; i++) indices.push(centre, centre - count + i, centre - count + (i + 1) % count)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  const uv: number[] = []
  for (let i = 0; i < vertices.length; i += 3) uv.push(vertices[i] * 3 + .5, vertices[i + 1] * 3 + .5)
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function fitHandles(body: T.Group, finish: Record<string, T.Material>) {
  let backing: T.BufferGeometry | undefined, grip: T.BufferGeometry | undefined
  body.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    if (part.material === finish.gap) backing = part.geometry
    if (part.material === finish.chrome) grip = part.geometry
  })
  if (!backing || !grip) return
  const panel = backing.getAttribute('position'), bar = grip.getAttribute('position')
  const index = backing.index
  const keep: number[] = [], move: number[] = []
  for (let i = 0; i < (index?.count ?? panel.count); i++) {
    const k = index ? index.getX(i) : i
    const x = Math.abs(panel.getX(k) - cx), y = Math.abs(panel.getY(k) - cy)
    const z = Math.abs(panel.getZ(k)) - skin
    if (Math.abs(x - .1) < .0001 && Math.abs(y - .0425) < .0001 && Math.abs(z - .002) < .0031) continue
    keep.push(k)
  }
  for (let i = 0; i < bar.count; i++) {
    if (Math.abs(bar.getX(i) - cx) < .071 && Math.abs(bar.getY(i) - cy - .012) < .016 &&
        Math.abs(Math.abs(bar.getZ(i)) - skin - .018) < .012) move.push(i)
  }
  // Leave a changed model alone if the two 12-triangle boxes no longer match.
  if ((index?.count ?? panel.count) - keep.length !== 72 || !move.length) return
  backing.setIndex(keep)
  for (const i of move) {
    const z = bar.getZ(i)
    bar.setZ(i, z + Math.sign(z) * .017)
  }
  grip.computeBoundingBox()
  grip.computeBoundingSphere()
  const dish = cup()
  const foot = new T.BoxGeometry(.016, .011, .0226)
  for (const s of [-1, 1]) {
    const recess = new T.Mesh(dish, finish.bumper)
    recess.position.set(cx, cy, s * skin)
    if (s < 0) recess.rotation.y = Math.PI
    body.add(recess)
    for (const dx of [-.05, .05]) {
      const support = new T.Mesh(foot, finish.chrome)
      support.position.set(cx + dx, cy + .012, s * (skin + .0125))
      body.add(support)
    }
  }
}
