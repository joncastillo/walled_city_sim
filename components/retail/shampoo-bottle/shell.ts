import * as T from 'three'

// The moulded wall of the bottle, cut into two meshes that meet edge to edge: the bare plastic and the label panel
// with rounded corners. Nothing lies behind the label, so no hidden wall shows through or darkens it.

// Half width against height: recessed base, rolled heel, waist, shoulders, a collar and the neck.
const PROFILE: [number, number][] = [[0, .004], [.022, .0016], [.0285, .0003], [.0318, .0016], [.0338, .005], [.0345, .012],
  [.0344, .018], [.0334, .032], [.0322, .048], [.0312, .066], [.031, .08], [.0316, .096], [.033, .112], [.0344, .128],
  [.0343, .137], [.0334, .144], [.0312, .1525], [.027, .159], [.0215, .1635], [.0158, .1665], [.0134, .1682],
  [.0132, .1705], [.0158, .1712], [.0158, .1736], [.0132, .1743], [.0132, .1785]]
const DEPTH = .72
// The label: its height span, half angle from the front, and the size of its corners.
const FOOT = .046, HEAD = .124, HALF = 1.15, CORNER = .009, TURN = .22
const FILL = .116

// A point of the oval, flatter at front and back than an ellipse. Angle 0 faces +Z.
const oval = (angle: number) => {
  const s = Math.sin(angle), c = Math.cos(angle)
  return { x: s * (1 + .05 * c * c), z: c * (1 + .12 * s * s) * DEPTH }
}

function rings() {
  const list = PROFILE.map(([radius, y]) => new T.Vector2(radius, y))
  const steps = [0, .0008, .0025, .005, CORNER]
  for (const y of [...steps.map(s => FOOT + s), ...steps.map(s => HEAD - s)]) {
    const i = list.findIndex((p, n) => n > 4 && p.y > y)
    const a = list[i - 1], b = list[i]
    if (y - a.y > 1e-5) list.splice(i, 0, a.clone().lerp(b, (y - a.y) / (b.y - a.y)))
  }
  return list
}

// Half angle of the label at a height: full in the middle, drawn in round the corners.
function edge(y: number) {
  const near = Math.min(y - FOOT, HEAD - y)
  if (near < 0 || near >= CORNER) return HALF
  const t = 1 - near / CORNER
  return HALF - TURN * (1 - Math.sqrt(1 - t * t))
}

export function bottleShell(plastic: string, low: boolean) {
  const list = rings(), front = low ? 10 : 20, back = low ? 16 : 36
  const base = new T.Color(plastic), dust = new T.Color('#8f8570'), grime = new T.Color('#3f3424'), tone = new T.Color()
  const part = () => ({ position: [] as number[], normal: [] as number[], uv: [] as number[], color: [] as number[], index: [] as number[] })
  const body = part(), label = part()

  // Add one strip of the wall between two angles, on the rows the caller keeps.
  function strip(to: ReturnType<typeof part>, from: (y: number) => number, until: (y: number) => number, cells: number,
    keep: (low: number, high: number) => boolean, printed: boolean) {
    const start = to.position.length / 3
    for (const [j, ring] of list.entries()) {
      const before = list[Math.max(0, j - 1)], after = list[Math.min(list.length - 1, j + 1)]
      const rise = after.clone().sub(before).normalize()
      for (let i = 0; i <= cells; i++) {
        const angle = T.MathUtils.lerp(from(ring.y), until(ring.y), i / cells)
        const at = oval(angle), ahead = oval(angle + .001), behind = oval(angle - .001)
        to.position.push(at.x * ring.x, ring.y, at.z * ring.x)
        const around = new T.Vector3(ahead.x - behind.x, 0, ahead.z - behind.z)
        const up = new T.Vector3(at.x * rise.x, rise.y, at.z * rise.x)
        const n = ring.x ? around.cross(up).normalize() : new T.Vector3(0, -1, 0)
        to.normal.push(n.x, n.y, n.z)
        if (printed) {
          to.uv.push((angle + HALF) / (HALF * 2), (ring.y - FOOT) / (HEAD - FOOT))
          continue
        }
        to.uv.push(angle / (Math.PI * 2), ring.y / .18)
        tone.copy(base)
        // The shampoo shows through below its level.
        if (ring.y < FILL) tone.multiplyScalar(.82)
        // The mould left a fine bright seam down each side.
        if (Math.abs(Math.abs(Math.sin(angle)) - 1) < .006) tone.multiplyScalar(1.14)
        // Grime round the foot, dust on the shoulders and collar.
        tone.lerp(grime, .3 * Math.max(0, 1 - ring.y / .022))
        tone.lerp(dust, .42 * Math.max(0, 1 - Math.abs(ring.y - .163) / .017))
        to.color.push(tone.r, tone.g, tone.b)
      }
    }
    for (let j = 0; j + 1 < list.length; j++) {
      if (!keep(list[j].y, list[j + 1].y)) continue
      for (let i = 0; i < cells; i++) {
        const a = start + j * (cells + 1) + i, b = a + 1, c = b + cells + 1, d = a + cells + 1
        if (list[j].x) to.index.push(a, b, c, a, c, d)
        else to.index.push(a, c, d)
      }
    }
  }

  const inside = (a: number, b: number) => a >= FOOT - 1e-5 && b <= HEAD + 1e-5
  strip(label, y => -edge(y), edge, front, inside, true)
  strip(body, y => -edge(y), edge, front, (a, b) => !inside(a, b), false)
  strip(body, edge, y => Math.PI * 2 - edge(y), back, () => true, false)

  const geometry = (from: ReturnType<typeof part>) => {
    const made = new T.BufferGeometry()
    made.setAttribute('position', new T.Float32BufferAttribute(from.position, 3))
    made.setAttribute('normal', new T.Float32BufferAttribute(from.normal, 3))
    made.setAttribute('uv', new T.Float32BufferAttribute(from.uv, 2))
    if (from.color.length) made.setAttribute('color', new T.Float32BufferAttribute(from.color, 3))
    made.setIndex(from.index)
    return made
  }
  // Unindexed, each mesh keeps only the corners it draws, so unused rows cannot widen its bounds.
  return { body: geometry(body).toNonIndexed(), label: geometry(label).toNonIndexed() }
}
