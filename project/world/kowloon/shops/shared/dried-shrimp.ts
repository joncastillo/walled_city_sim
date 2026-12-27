import * as T from 'three'
import { box, random, rod } from '../../../../../engine/objects'
import { tier } from '../../../../../engine/quality'
import { canvasMap } from '../../../../materials/canvas-map'

// Dried shrimp sold loose: three grades heaped in shallow cartons, a tin scoop, paper bags and what misses the bag.
// A bin's frame: origin on the shelf top under its middle, front toward -X. Layout and wear are inferred.

// Peeled small shrimp, tight golden hooks and larger whole dried ones with their feelers.
const grades = [
  { back: '#b8502a', belly: '#e59a6c', length: .021, thick: .0036, curl: 3.5, count: 760, under: '#e6c4ae', feelers: false },
  { back: '#c4761f', belly: '#efbd62', length: .025, thick: .0035, curl: 4.7, count: 660, under: '#ffd9a0', feelers: false },
  { back: '#8e3320', belly: '#c9785a', length: .033, thick: .0042, curl: 2.4, count: 420, under: '#d59a88', feelers: true },
]
const phone = tier === 'low'

// One curled body lying on its side in the XZ plane: ridged shell segments, a darker back, a pale belly and a tail fan.
const bodies: T.BufferGeometry[] = []
function body(grade: number) {
  if (bodies[grade]) return bodies[grade]
  const { back, belly, length, thick, curl, feelers } = grades[grade]
  const rows = phone ? 5 : 7, sides = phone ? 4 : 5, bend = length / curl
  const position: number[] = [], color: number[] = [], index: number[] = []
  const dark = new T.Color(back), pale = new T.Color(belly), mixed = new T.Color()
  const push = (p: number[], c: T.Color, shade = 1) => {
    position.push(...p)
    color.push(c.r * shade, c.g * shade, c.b * shade)
    return position.length / 3 - 1
  }
  // A point on the spine, `out` metres from it towards the back.
  const spine = (t: number, out: number, up: number) => {
    const a = curl * (t - .5), far = bend + out
    return [far * Math.sin(a), up, far * Math.cos(a) - bend]
  }
  for (let j = 0; j <= rows; j++) {
    const t = j / rows
    // Blunt head, then thinner to the tail, pinched between the segments.
    const wide = thick * (j === 0 ? .35 : j === rows ? .22 : (1 - .68 * t) * (j % 2 ? 1.14 : .9))
    for (let i = 0; i < sides; i++) {
      const a = i / sides * Math.PI * 2, out = Math.cos(a)
      mixed.copy(pale).lerp(dark, (out + 1) / 2)
      push(spine(t, out * wide, Math.sin(a) * wide * .72), mixed, j % 2 ? 1.1 : .76)
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides
    index.push(a, a + sides, b, b, a + sides, b + sides)
  }
  for (let i = 1; i < sides - 1; i++) {
    index.push(0, i, i + 1)
    const end = rows * sides
    index.push(end, end + i + 1, end + i)
  }
  const flat = (points: number[][], shade: number) => {
    for (const order of [[0, 1, 2], [0, 2, 1]]) index.push(...order.map(i => push(points[i], dark, shade)))
  }
  const tip = spine(1, 0, 0)
  for (const side of [-1, 1]) flat([tip, spine(1.13, side * thick * .9, side * .0004), spine(1.19, side * thick * .15, 0)], .85)
  if (feelers) for (const side of [-1, 1]) flat([spine(0, side * .0005, 0), spine(0, side * .0005, .0005), spine(-.3, side * .006, 0)], 1.2)
  const made = new T.BufferGeometry()
  made.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  made.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  made.setIndex(index)
  made.computeVertexNormals()
  return bodies[grade] = made
}

let shell: T.Material | undefined, flake: T.Material | undefined
// A dry waxy shell. The faint glow stands in for light passing through the thin bodies.
const shellSkin = () => shell ??= new T.MeshStandardMaterial({ vertexColors: true, roughness: .48, emissive: '#1c0903' })

// The mass under the top pieces: many more shrimp, painted with the shade between them.
const unders: T.Material[] = []
function underSkin(grade: number) {
  if (unders[0]) return unders[grade]
  const map = canvasMap(512, 384, c => {
    const r = random(159)
    c.fillStyle = '#6a3820'
    c.fillRect(0, 0, 512, 384)
    c.lineCap = 'round'
    for (let i = 0; i < 3200; i++) {
      const x = r() * 512, y = r() * 384, a = r() * 6.3, size = 6 + r() * 4
      for (const [color, width, lift] of [['#2a100666', 6.5, 1.5], [['#ad6c46', '#9a5334', '#c08660', '#85462c', '#c89a76'][i % 5], 5.5, 0], ['#f4c9a040', 1.5, -1]] as const) {
        c.strokeStyle = color
        c.lineWidth = width
        c.beginPath()
        c.arc(x + lift, y + lift, size, a, a + 3.3)
        c.stroke()
      }
    }
  })
  grades.forEach((g, i) => unders[i] = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.5, color: g.under, roughness: .75 }))
  return unders[grade]
}

// Shrimp strewn by the builder's `place`, which returns false to leave one out.
function strew(into: T.Object3D, grade: number, count: number, seed: number, place: (piece: T.Object3D, r: () => number) => boolean) {
  const r = random(seed), piece = new T.Object3D(), tone = new T.Color()
  const all = new T.InstancedMesh(body(grade), shellSkin(), count)
  let used = 0
  for (let i = 0; i < count; i++) {
    piece.rotation.set(0, 0, 0)
    piece.scale.setScalar(.8 + r() * .35)
    if (!place(piece, r)) continue
    piece.updateMatrix()
    all.setMatrixAt(used, piece.matrix)
    // Some have dried dark, a few carry a pale bloom of salt.
    const light = r()
    all.setColorAt(used++, light < .06 ? tone.setRGB(1.5, 1.6, 1.7) : tone.setScalar(.68 + light * .5))
  }
  all.count = used
  into.add(all)
}

// Inside faces of the carton's walls, and the tops of its front and back walls.
const inside = { x: .167, z: .121 }, low = .126, high = .176

// One folded kraft sheet: rounded corners, walls bellied out by the stock and a cut rim sloping from back to front.
function carton(paper: T.Material) {
  const rows = 5, thick = .005, position: number[] = [], uv: number[] = [], index: number[] = []
  const loop: { x: number, z: number, nx: number, nz: number, belly: number }[] = []
  const hx = inside.x + thick, hz = inside.z + thick, round = .009, steps = 8
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
  corners.forEach(([sx, sz], k) => {
    const cx = sx * (hx - round), cz = sz * (hz - round), from = k * Math.PI / 2
    for (let i = 0; i <= 3; i++) {
      const a = from + i / 3 * Math.PI / 2, nx = Math.cos(a), nz = Math.sin(a)
      loop.push({ x: cx + nx * round, z: cz + nz * round, nx, nz, belly: 0 })
    }
    // The straight run to the next corner.
    const [tx, tz] = corners[(k + 1) % 4], nx = Math.cos(from + Math.PI / 2), nz = Math.sin(from + Math.PI / 2)
    const ex = tx * (hx - round) + nx * round, ez = tz * (hz - round) + nz * round
    const last = loop[loop.length - 1], bx = last.x, bz = last.z
    for (let i = 1; i < steps; i++) {
      const s = i / steps
      loop.push({ x: bx + (ex - bx) * s, z: bz + (ez - bz) * s, nx, nz, belly: Math.sin(s * Math.PI) })
    }
  })
  const n = loop.length, top = (x: number) => T.MathUtils.lerp(low, high, T.MathUtils.smoothstep(x, -.12, .08))
  // Up the outside, over the rim and down the inside.
  const rings = [...Array.from({ length: rows + 1 }, (_, j) => [j / rows, 0]), ...Array.from({ length: rows + 1 }, (_, j) => [1 - j / rows, thick])]
  rings.forEach(([v, inset], j) => {
    let run = 0
    for (let i = 0; i <= n; i++) {
      const p = loop[i % n], last = loop[(i + n - 1) % n]
      if (i) run += Math.hypot(p.x - last.x, p.z - last.z)
      const out = .0028 * p.belly * Math.sin(v * Math.PI * .8) - inset
      const sag = .004 * p.belly * v
      position.push(p.x + p.nx * out, .001 + (top(p.x) - .001 - sag) * v, p.z + p.nz * out)
      uv.push(run / .35, j <= rows ? v : v * .85)
    }
  })
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const a = j * (n + 1) + i, b = a + n + 1
    index.push(a, b, a + 1, a + 1, b, b + 1)
  }
  const made = new T.BufferGeometry()
  made.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  made.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  made.setIndex(index)
  made.computeVertexNormals()
  return new T.Mesh(made, paper)
}

// A tin scoop, open side up, its sides cut away to a lip. Origin on its underside, mouth toward -X.
function scoop() {
  const g = new T.Group(), radius = .028, long = .08, gauge = .0012
  const tin = new T.MeshStandardMaterial({ color: '#aeb0a6', roughness: .38, metalness: .8, side: T.DoubleSide })
  const rim = (x: number) => radius - (radius - .009) * T.MathUtils.smoothstep(-x, -.012, long / 2)
  const half = new T.Shape()
  half.absarc(0, 0, radius, Math.PI, Math.PI * 2, false)
  half.absarc(0, 0, radius - gauge, Math.PI * 2, Math.PI, true)
  const trough = new T.ExtrudeGeometry(half, { depth: long, steps: 10, bevelEnabled: false, curveSegments: 14 }).rotateY(Math.PI / 2)
  trough.translate(-long / 2, radius, 0)
  const at = trough.attributes.position
  for (let i = 0; i < at.count; i++) at.setY(i, Math.min(at.getY(i), rim(at.getX(i))))
  trough.computeVertexNormals()
  g.add(new T.Mesh(trough, tin))
  const end = new T.Shape()
  end.absarc(0, 0, radius, Math.PI, Math.PI * 2, false)
  const cap = new T.Mesh(new T.ExtrudeGeometry(end, { depth: .0015, bevelEnabled: false, curveSegments: 14 }).rotateY(Math.PI / 2), tin)
  cap.position.set(long / 2 + .0002, radius, 0)
  g.add(cap)
  // Rolled edges along both sides.
  for (const side of [-1, 1]) {
    const edge = Array.from({ length: 9 }, (_, i) => {
      const x = -long / 2 + long * i / 8, y = rim(x)
      return new T.Vector3(x, y, side * Math.sqrt(radius ** 2 - (radius - y) ** 2))
    })
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge), 24, .0013, 5), tin))
  }
  rod(g, [long / 2 + .0015, .018, 0], [long / 2 + .022, .027, 0], .005, tin, 10)
  const grip = new T.MeshStandardMaterial({ color: '#7d5a32', roughness: .45 })
  rod(g, [long / 2 + .018, .0254, 0], [long / 2 + .068, .0454, 0], .0082, grip, 12)
  return g
}

// Brown bags in a loose stack: each with its cut teeth, a centre seam and a folded foot.
function bags(seed: number) {
  const g = new T.Group(), r = random(seed)
  const skins = ['#a98457', '#b7956a'].map(color => new T.MeshStandardMaterial({ color, roughness: .93 }))
  const outline = new T.Shape()
  outline.moveTo(-.038, -.052)
  outline.lineTo(.038, -.052)
  outline.lineTo(.038, .05)
  for (let i = 1; i <= 18; i++) outline.lineTo(.038 - i * .076 / 18, .05 + (i % 2) * .0035)
  const sheet = new T.ExtrudeGeometry(outline, { depth: .0011, bevelEnabled: false }).rotateX(-Math.PI / 2)
  for (let i = 0; i < 6; i++) {
    const bag = new T.Mesh(sheet, skins[i % 2])
    bag.position.set((r() - .5) * .006, i * .0016, (r() - .5) * .006)
    bag.rotation.y = (r() - .5) * .16
    g.add(bag)
  }
  box(g, [0, .0101, .006], [.003, .0005, .086], skins[0])
  box(g, [0, .0101, .045], [.07, .0005, .011], skins[0])
  return g
}

// A thing lying in the heap: its centre, half sizes, turn about Y and the height it rests at.
type Rest = { x: number, z: number, hx: number, hz: number, yaw: number, y: number }
const covers = (a: Rest, x: number, z: number, margin: number) => {
  const dx = x - a.x, dz = z - a.z, c = Math.cos(a.yaw), s = Math.sin(a.yaw)
  return Math.abs(dx * c - dz * s) < a.hx + margin && Math.abs(dx * s + dz * c) < a.hz + margin
}

// One carton of one grade at (0, y, z). The middle grade has the scoop in it and the last one the bags.
export function shrimpBin(into: T.Object3D, y: number, z: number, grade: number, seed: number, paper: T.Material) {
  const g = new T.Group()
  g.position.set(0, y, z)
  into.add(g)
  g.add(carton(paper))
  box(g, [0, .0058, 0], [inside.x * 2 - .001, .008, inside.z * 2 - .001], paper)
  const rest: Rest | undefined = grade === 1 ? { x: .012, z: .052, hx: .046, hz: .031, yaw: .3, y: .147 }
    : grade === 2 ? { x: .075, z: .028, hx: .042, hz: .058, yaw: -.35, y: .152 } : undefined
  // Heaped towards the middle, lumpy, and hollowed where something lies in it.
  const height = (x: number, z: number) => {
    const crown = Math.max(0, 1 - (x / .175) ** 2) * Math.max(0, 1 - (z / .132) ** 2)
    const lumps = Math.sin(x * 71 + seed * 2 + grade) * Math.sin(z * 93 + grade * 3) * .006 + Math.sin(x * 157 - z * 131) * .0025
    const h = .102 + .058 * crown ** .7 + lumps * Math.min(1, crown * 4)
    if (!rest) return h
    // A soft hollow under the thing. It stays flat one grid square past it, then banks back up into the heap.
    const c = Math.cos(rest.yaw), sn = Math.sin(rest.yaw), dx = x - rest.x, dz = z - rest.z
    const past = Math.hypot(Math.max(0, Math.abs(dx * c - dz * sn) - rest.hx - .014), Math.max(0, Math.abs(dx * sn + dz * c) - rest.hz - .014))
    return Math.min(h, rest.y - .003 + past * .8)
  }
  const mass = new T.PlaneGeometry(inside.x * 2 - .001, inside.z * 2 - .001, 34, 26).rotateX(-Math.PI / 2)
  const at = mass.attributes.position
  for (let i = 0; i < at.count; i++) at.setY(i, height(at.getX(i), at.getZ(i)))
  mass.computeVertexNormals()
  g.add(new T.Mesh(mass, underSkin(grade)))
  const { count, length } = grades[grade], up = new T.Vector3(0, 1, 0), normal = new T.Vector3(), lie = new T.Quaternion()
  const margin = length * .95
  const total = Math.round(count * (phone ? .5 : 1)), across = Math.round(Math.sqrt(total * 1.4)), deep = Math.ceil(total / across)
  let next = 0
  strew(g, grade, total, seed * 31 + grade, (piece, r) => {
    // One to a patch, loosely, so no bare ground opens between clumps.
    const i = next++
    const x = (((i % across) + r() * 1.6 - .3) / across * 2 - 1) * (inside.x - margin)
    const z = ((Math.floor(i / across) + r() * 1.6 - .3) / deep * 2 - 1) * (inside.z - margin)
    const lift = r()
    if (Math.abs(x) > inside.x - margin || Math.abs(z) > inside.z - margin) return false
    if (rest && covers(rest, x, z, length * .65)) return false
    piece.position.set(x, height(x, z) + .0022 + lift * lift * .007, z)
    normal.set(height(x - .006, z) - height(x + .006, z), .012, height(x, z - .006) - height(x, z + .006)).normalize()
    piece.rotation.set((r() - .5) * .8, r() * 6.3, (r() - .5) * .6)
    piece.quaternion.premultiply(lie.setFromUnitVectors(up, normal))
    return true
  })
  if (grade === 1 && rest) {
    const tool = scoop()
    tool.position.set(rest.x - .004, rest.y - .001, rest.z + .001)
    tool.rotation.y = rest.yaw
    g.add(tool)
    // A last scoopful left lying in the bowl.
    strew(tool, grade, 34, seed + 71, (piece, r) => {
      piece.position.set(-.022 + r() * .048, .005 + r() * .009, (r() - .5) * .024)
      piece.rotation.set((r() - .5) * .7, r() * 6.3, (r() - .5) * .5)
      piece.scale.multiplyScalar(.8)
      return true
    })
  }
  if (grade === 2 && rest) {
    const stack = bags(seed + 9)
    stack.position.set(rest.x, rest.y, rest.z)
    stack.rotation.y = rest.yaw
    g.add(stack)
  }
}

// What misses the bag ends on the floor along the shelf foot: whole ones, then shell and feelers ground small.
// `clear` says, in the frame of `into`, whether a spot on the floor is free. Nothing lands on a board or a sack.
export function shrimpSpill(into: T.Object3D, seed: number, clear: (x: number, z: number) => boolean) {
  const g = new T.Group()
  g.userData.excludeFromBake = true
  into.add(g)
  // Thickest just in front of the cabinet, where the broom misses, and thinning into the aisle.
  const spot = (r: () => number) => {
    const x = -.222 - r() ** 2 * .15, z = (r() < .65 ? .06 + (r() + r() - 1) * .2 : (r() - .5) * .76)
    return clear(x, z) ? { x, z } : undefined
  }
  for (const [grade, count] of [[0, 26], [1, 14], [2, 9]]) strew(g, grade, count, seed * 17 + grade, (piece, r) => {
    const p = spot(r)
    if (!p) return false
    piece.scale.multiplyScalar(.9)
    piece.position.set(p.x, .0036, p.z)
    piece.rotation.set((r() - .5) * .12, r() * 6.3, (r() - .5) * .12)
    return true
  })
  flake ??= new T.MeshStandardMaterial({ roughness: .7 })
  const r = random(seed * 911), bit = new T.Object3D(), tone = new T.Color()
  const bits = new T.InstancedMesh(new T.TetrahedronGeometry(1), flake, phone ? 120 : 300)
  let used = 0
  for (let i = 0; i < bits.instanceMatrix.count; i++) {
    const p = spot(r), size = .0008 + r() ** 2 * .0022, thin = r() < .15
    if (!p) continue
    bit.position.set(p.x, .0012 + size * .3, p.z)
    bit.rotation.set(0, r() * 6.3, 0)
    bit.scale.set(thin ? size * 3.5 : size, size * .25, thin ? size * .15 : size * .7)
    bit.updateMatrix()
    bits.setMatrixAt(used, bit.matrix)
    bits.setColorAt(used++, tone.set(['#c96f42', '#e2a574', '#9a4024', '#d9bfa0', '#6e3b25'][i % 5]))
  }
  bits.count = used
  g.add(bits)
}
