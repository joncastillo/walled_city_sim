import * as T from 'three'

// Keung's middle tray. The colour and handling marks are inferred.
const skins = new WeakMap<T.MeshStandardMaterial, T.MeshStandardMaterial[]>()
function skin(source: T.MeshStandardMaterial, finish: number) {
  let choices = skins.get(source)
  if (!choices) {
    choices = [.54, .63, .71].map(roughness => {
      const made = source.clone()
      made.vertexColors = true
      made.roughness = roughness
      return made
    })
    skins.set(source, choices)
  }
  return choices[finish]
}

// Work on the heap's private geometry. Keep the scan's markings and vary the blush
// around the shoulder. One exposed apple has a soft pressure mark facing the aisle.
function ripen(piece: T.Mesh, i: number, bruised: boolean) {
  const geometry = piece.geometry, p = geometry.attributes.position
  const source = piece.material as T.MeshStandardMaterial
  const base = source.vertexColors && geometry.getAttribute('color')
  const colours = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  const bounds = geometry.boundingBox!, centre = bounds.getCenter(new T.Vector3())
  const radius = bounds.getSize(new T.Vector3()).multiplyScalar(.5)
  const shoulder = new T.Color(i % 3 ? '#ffe8b0' : '#d9a59b')
  const brown = new T.Color('#995d36'), shade = new T.Color(), original = new T.Color()
  const point = new T.Vector3()
  for (let j = 0; j < p.count; j++) {
    point.fromBufferAttribute(p, j).sub(centre).divide(radius)
    const angle = Math.atan2(point.z, point.x) + i * 2.4
    const streak = .07 * Math.sin(13 * angle + point.y * 3) + .04 * Math.sin(23 * angle)
    const blush = T.MathUtils.smoothstep(point.y * .56 + Math.cos(angle) * .47 + streak, -.45, .95)
    shade.setRGB(1, 1, 1).lerp(shoulder, blush)
    if (bruised) {
      point.applyQuaternion(piece.quaternion)
      const d = Math.hypot((point.x + .12) / .34, (point.y - .58) / .24, (point.z + .81) / .32)
      shade.lerp(brown, 1 - T.MathUtils.smoothstep(d + streak, .15, 1.2))
    }
    if (base) shade.multiply(original.fromBufferAttribute(base, j))
    colours.setXYZ(j, shade.r, shade.g, shade.b)
  }
  geometry.setAttribute('color', colours)
  piece.material = skin(source, bruised ? 2 : i % 3)
}

// Extent of a rotated scan along a separating plane's normal, relative to its centre.
function reach(points: Float32Array, x: number, y: number, z: number) {
  let far = -Infinity
  for (let k = 0; k < points.length; k += 3)
    far = Math.max(far, x * points[k] + y * points[k + 1] + z * points[k + 2])
  return far
}

type Apple = { centre: T.Vector3, points: Float32Array, scale: number }

// Lower a fruit into the hollow between the ones below. Each slope gives a safe
// height above a neighbour. Take the tightest fit, then respect the highest neighbour.
function rest(a: Apple, below: Apple[], pitch: number) {
  for (const b of below) {
    const dx = a.centre.x - b.centre.x, dz = a.centre.z - b.centre.z
    if (Math.abs(dx) >= pitch || Math.abs(dz) >= pitch) continue
    const distance = Math.hypot(dx, dz)
    let rise = Infinity
    for (const slope of [0, .5, .75, 1, 1.25, 1.6, 2.2, 4]) {
      const x = slope * dx / (distance || 1), z = slope * dz / (distance || 1)
      const gap = b.scale * reach(b.points, x, 1, z) + a.scale * reach(a.points, -x, -1, -z)
      rise = Math.min(rise, gap - slope * distance)
      if (rise <= 0) break
    }
    a.centre.y = Math.max(a.centre.y, b.centre.y + rise + .0003)
  }
}

// heap() fills the lower layer column by column, then skips some upper slots.
// Keep that order, including the gaps, so the tissue and stalks follow the same fruit.
export function arrangeApples(fruit: T.Object3D[], [x, floor, z]: [number, number, number]) {
  const pieces = fruit.filter((piece): piece is T.Mesh => piece instanceof T.Mesh)
  const bottom = pieces.filter(piece => piece.position.y === floor)
  if (!bottom.length) return
  const next = bottom.findIndex(piece => piece.position.x > bottom[0].position.x + .025)
  const rows = next < 0 ? bottom.length : next, cols = bottom.length / rows
  const limit = Math.min(.36 / cols, .284 / rows)
  const below: Apple[] = []
  const front = pieces.slice(bottom.length).sort((a, b) => a.position.z - b.position.z)[0] ?? bottom[0]
  // Recover the original spacing from the span of the longest row.
  const step = cols > 1 ? (bottom[(cols - 1) * rows].position.x - bottom[0].position.x) / (cols - 1) : limit
  const pitch = Math.min(limit, step * 1.04)
  const slot = (offset: number, count: number) => {
    const half = Math.max(0, (count - 2) / 2)
    return T.MathUtils.clamp(Math.round(offset / step + half) - half, -half, half)
  }
  pieces.forEach((piece, i) => {
    const upper = i >= bottom.length
    const col = upper ? slot(piece.position.x - x, cols) : Math.floor(i / rows) - (cols - 1) / 2
    const row = upper ? slot(piece.position.z - z, rows) : i % rows - (rows - 1) / 2
    piece.rotation.x += Math.sin(i * 7.3) * .35
    piece.rotation.z += Math.cos(i * 4.1) * .35
    piece.geometry.computeBoundingBox()
    const offset = piece.geometry.boundingBox!.getCenter(new T.Vector3()).applyQuaternion(piece.quaternion)
    const p = piece.geometry.attributes.position, points = new Float32Array(p.count * 3)
    const point = new T.Vector3()
    for (let j = 0; j < p.count; j++)
      point.fromBufferAttribute(p, j).applyQuaternion(piece.quaternion).sub(offset).toArray(points, j * 3)

    const jitter = (delta: number) => T.MathUtils.clamp(delta * .3, -.0015, .0015)
    const cx = col * pitch + jitter(piece.position.x - x - col * step)
    const cz = row * pitch + jitter(piece.position.z - z - row * step)
    const centre = new T.Vector3(x + cx, floor, z + cz)
    const width = Math.max(reach(points, 1, 0, 0), reach(points, -1, 0, 0), reach(points, 0, 0, 1), reach(points, 0, 0, -1))
    // The inside corners of the posts are .164 and .1275 m from the tray centre.
    const corner = reach(points, Math.sign(col) || 1, 0, Math.sign(row) || 1)
    const clearance = .29 - Math.abs(cx) - Math.abs(cz)
    const scale = Math.min(piece.scale.x, (pitch / 2 - .0018) / width, clearance / corner)
    centre.y += .012 + scale * reach(points, 0, -1, 0)
    const apple = { centre, points, scale }
    if (upper) rest(apple, below, pitch)
    else below.push(apple)
    piece.scale.setScalar(scale)
    piece.position.copy(centre).addScaledVector(offset, -scale)
    ripen(piece, i, piece === front)
  })
}
