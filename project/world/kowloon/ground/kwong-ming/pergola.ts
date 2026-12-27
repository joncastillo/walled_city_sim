import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { contact } from '../../../../components/props/rubbish/contact'
import { wornBlock } from '../../../../components/architecture/worn-stone'
import { bake, block, line, mottled, stick, vec } from './roof-kit'

// P52: two slatted shade frames on teal posts, washing cords, potted plants and stone benches, on their own
// patch of roof. Stands on y = 0, faces +Z. 'leaves' is the number on each plant.

type Rand = () => number

// Old paint over steel: chalked and streaked, chipped through to rust, rusted most at the foot of a length.
function paint() {
  return canvasMap(128, 512, c => {
    const r = random(521)
    c.fillStyle = '#4a8880'; c.fillRect(0, 0, 128, 512)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 2 ? 'rgba(170,206,194,.2)' : 'rgba(16,42,40,.22)'
      c.fillRect(r() * 128, r() * 512, 1 + r() * 5, 8 + r() * 60)
    }
    for (let i = 0; i < 150; i++) {
      const foot = i < 90, x = r() * 128, y = foot ? 512 - r() * r() * 110 : r() * 512, s = 1 + r() * r() * (foot ? 16 : 8)
      c.fillStyle = 'rgba(150,84,40,.4)'; c.beginPath(); c.ellipse(x, y, s * 1.5, s * 2.4, 0, 0, 7); c.fill()
      c.fillStyle = ['#5c2e18', '#7a4222', '#38201a'][i % 3]; c.beginPath(); c.ellipse(x, y, s * .8, s, 0, 0, 7); c.fill()
    }
  })
}

// Weathered plank: grain that wanders and closes round knots, checks with a pale lip, old blue-grey paint flaking
// off silvered wood.
function timber() {
  return canvasMap(256, 1024, c => {
    const r = random(532)
    c.fillStyle = '#77736a'; c.fillRect(0, 0, 256, 1024)
    const knots = Array.from({ length: 5 }, () => [r() * 256, r() * 1024, 7 + r() * 11])
    const run = (x: number, y: number) => knots.reduce((to, [kx, ky, s]) => {
      const near = Math.exp(-(((y - ky) / (s * 5)) ** 2)) * Math.exp(-(((x - kx) / (s * 3)) ** 2))
      return to + (x < kx ? -1 : 1) * s * 1.3 * near
    }, x + Math.sin(y * .011 + x * .05) * 5)
    const trace = (x: number, from: number, long: number) => {
      c.beginPath()
      for (let y = from; y <= from + long; y += 8) c.lineTo(run(x, y), y)
      c.stroke()
    }
    // Flakes of the old paint, longer than they are wide.
    for (let i = 0; i < 80; i++) {
      const x = r() * 256, y = r() * 1024, w = 6 + r() * r() * 30, h = w * (6 + r() * 10)
      c.fillStyle = ['rgba(70,92,104,.55)', 'rgba(84,108,116,.45)', 'rgba(56,74,84,.5)'][i % 3]
      c.beginPath()
      for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2, q = .45 + r() * .55; c.lineTo(x + Math.cos(a) * w * q, y + Math.sin(a) * h * q * .5) }
      c.fill()
    }
    for (let x = 2; x < 256; x += 3 + r() * 6) {
      c.strokeStyle = r() < .7 ? `rgba(30,24,16,${.18 + r() * .35})` : 'rgba(188,180,160,.28)'
      c.lineWidth = .8 + r() * 2.2
      trace(x, 0, 1024)
    }
    for (const [x, y, s] of knots) {
      for (let k = 3; k >= 0; k--) {
        c.fillStyle = k ? 'rgba(50,36,22,.3)' : '#241a10'
        c.beginPath(); c.ellipse(x, y, s * (.4 + k * .2), s * (.9 + k * .55), 0, 0, 7); c.fill()
      }
    }
    for (let i = 0; i < 26; i++) {
      const x = r() * 256, y = r() * 1000, long = 20 + r() * r() * 220
      c.lineWidth = 3.4; c.strokeStyle = 'rgba(196,188,168,.4)'; trace(x + 2, y, long)
      c.lineWidth = .8 + r() * 2; c.strokeStyle = '#17120c'; trace(x, y, long)
    }
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(14,10,6,.3)' : 'rgba(200,196,180,.18)'; c.fillRect(r() * 256, r() * 1024, 1, 2 + r() * 5) }
  })
}

// A plank of its own: ragged arrises, bowed up between its rails, its grain running along it.
function plank(seed: number, wide: number, thick: number, long: number, material: T.Material) {
  const r = random(seed), m = wornBlock(wide, thick, long, material, seed, .007, [3, 1, 16], .006)
  const g = m.geometry, at = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv
  const u = new Float32Array(at.count * 2), shift = r(), along = r()
  for (let i = 0; i < at.count; i++) {
    const across = Math.abs(n.getX(i)) > .7 ? at.getY(i) : at.getX(i)
    const down = Math.abs(n.getZ(i)) > .7 ? at.getY(i) : at.getZ(i)
    u.set([across * 4.2 + shift, down / 1.6 + along], i * 2)
  }
  uv.array.set(u)
  const bow = .004 + r() * .005, waver = r() * 6
  for (let i = 0; i < at.count; i++) {
    const z = at.getZ(i), t = z / long + .5
    at.setXYZ(i, at.getX(i) * (1 + Math.sin(z * 9 + waver) * .05), at.getY(i) + bow * Math.max(0, Math.sin(t * Math.PI)), z)
  }
  g.computeVertexNormals()
  return m
}

// One leaf with its midrib and side veins, in three greens and a yellowing one.
function leafFinish(tone: string, seed: number) {
  const map = canvasMap(64, 128, c => {
    const r = random(seed)
    c.fillStyle = tone; c.fillRect(0, 0, 64, 128)
    c.strokeStyle = 'rgba(190,214,130,.55)'; c.lineWidth = 2.4
    c.beginPath(); c.moveTo(32, 128); c.lineTo(32, 4); c.stroke()
    c.lineWidth = 1
    for (let y = 110; y > 16; y -= 15) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(32, y); c.quadraticCurveTo(32 + s * 16, y - 6, 32 + s * 28, y - 22); c.stroke() }
    for (let i = 0; i < 80; i++) { c.fillStyle = r() < .5 ? 'rgba(180,156,60,.25)' : 'rgba(8,26,6,.3)'; c.fillRect(r() * 64, r() * 128, 2 + r() * 3, 2 + r() * 4) }
  })
  return new T.MeshStandardMaterial({ map, roughness: .55, side: T.DoubleSide })
}

function leafShape(length: number, width: number) {
  const g = new T.PlaneGeometry(width, length, 2, 4), at = g.attributes.position
  for (let i = 0; i < at.count; i++) {
    const v = at.getY(i) / length + .5, u = at.getX(i) * Math.sin(Math.min(1, v * .92 + .05) * Math.PI) ** .8
    at.setXYZ(i, u, v * length, Math.abs(u) * .45 - v * v * length * .28)
  }
  g.computeVertexNormals()
  return g
}

// A length of washing thrown over a cord: two falls with folds, the back one shorter.
function washed(p: T.Object3D, at: T.Vector3, wide: number, long: number, yaw: number, material: T.Material, r: Rand) {
  const geo = new T.PlaneGeometry(wide, 1, 14, 16), a = geo.attributes.position, phase = r() * 6
  const over = .6 + r() * .08
  for (let i = 0; i < a.count; i++) {
    const t = .5 - a.getY(i), x = a.getX(i), front = t > 1 - over
    const drop = front ? (t - (1 - over)) * long : (1 - over - t) * long
    const fold = Math.sin(x * 34 + phase) * .02 + Math.sin(x * 13 - phase) * .016
    a.setXYZ(i, x * (1 - drop * .14), -drop + .008, (front ? 1 : -1) * Math.min(.035, drop * .3 + .009) + fold * Math.min(1, drop * 4))
  }
  geo.computeVertexNormals()
  const m = new T.Mesh(geo, material)
  m.position.copy(at); m.rotation.y = yaw
  p.add(m)
}

function cloth(seed: number, base: string, draw: (c: CanvasRenderingContext2D, r: Rand) => void) {
  const map = canvasMap(128, 256, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 128, 256)
    draw(c, r)
    for (let i = 0; i < 2400; i++) { c.fillStyle = i % 2 ? '#00000018' : '#ffffff1c'; c.fillRect(r() * 128, r() * 256, 2, 1) }
  })
  return new T.MeshStandardMaterial({ map, roughness: .95, side: T.DoubleSide })
}

export function pergola(leaves = 170) {
  // The furniture stands on the tiles, which are bedded on the deck.
  const root = new T.Group(), ground = new T.Group(), built = new T.Group(), all = new T.Group(), r = random(52)
  const floor = .012
  built.position.y = floor
  root.add(ground, built)
  const teal = new T.MeshStandardMaterial({ map: paint(), roughness: .6, metalness: .2 })
  const wood = timber()
  const slats = ['#ffffff', '#cfd0cc', '#e8dccb'].map(color => new T.MeshStandardMaterial({ map: wood, bumpMap: wood, bumpScale: 2.5, color, roughness: .85 }))
  const stone = mottled(54, '#96948e', '#4e4c46', '#cac8c0', { runs: 14 })
  const mossy = mottled(541, '#77786c', '#2a3620', '#a8a89a', { blots: 420, runs: 26, size: 256 })
  const rust = mottled(518, '#5a382a', '#21130c', '#9a6444', { size: 128, roughness: .65, metalness: .4 })
  const deck = mottled(59, '#66645f', '#2a2a28', '#98968c', { blots: 520, size: 1024 })
  const gap = new T.MeshStandardMaterial({ color: '#2b2a27', roughness: .95 })
  const grout = mottled(591, '#3a382f', '#1a1c12', '#5e5a4c', { size: 256 })
  const tiles = ['#6e6b64', '#77726a', '#64635d'].map((tone, i) => mottled(595 + i, tone, '#2e2d27', '#97938a', { blots: 150, size: 256 }))
  const granite = mottled(596, '#77746c', '#2c2b26', '#a5a196', { blots: 340 })

  // The roof deck laid in square tiles with open joints, butted against the parapets; no two lie quite level.
  block(ground, .25, -.06, -.3, 6.3, .12, 4.2, grout)
  const xs = [-2.9, -2.4, -1.8, -1.2, -.6, 0, .6, 1.2, 1.8, 2.4, 3, 3.4], zs = [-2.07, -1.9, -1.3, -.7, -.1, .5, 1.1, 1.7, 1.8]
  let laid = 0
  for (let j = 1; j < zs.length; j++) for (let i = 1; i < xs.length; i++) {
    const walled = zs[j - 1] < 1
    const x0 = Math.max(xs[i - 1], walled ? -2.716 : -2.9), x1 = Math.min(xs[i], walled ? 3.216 : 3.4)
    const w = x1 - x0 - .008, d = zs[j] - zs[j - 1] - .008
    const tile = wornBlock(w, .016, d, tiles[(i * 5 + j * 3 + (r() < .2 ? 1 : 0)) % 3], 600 + laid++, .0035, [3, 1, 3], .006)
    tile.position.set((x0 + x1) / 2, floor - .008 - r() * .0016, (zs[j - 1] + zs[j]) / 2)
    ground.add(tile)
  }
  // Parapets, capped with worn stones laid end to end.
  for (const x of [-2.8, 3.3]) {
    block(ground, x, .45, -.6, .16, .9, 3.2, mossy)
    for (let k = 0; k < 3; k++) {
      const cap = wornBlock(.24, .07, 1.022, granite, 720 + k + (x > 0 ? 3 : 0), .008, [4, 2, 14], .012)
      cap.position.set(x, .93, -2.026 + 1.028 * (k + .5))
      ground.add(cap)
    }
  }
  block(ground, 0, .45, -2.15, 6.2, .9, .16, mossy)
  // The back caps run between and over the ends of the side caps.
  for (let k = 0; k < 6; k++) {
    const cap = wornBlock(1.045, .07, .24, granite, 730 + k, .008, [14, 2, 4], .012)
    cap.position.set(-3.15 + 1.05 * (k + .5), .93, -2.15)
    ground.add(cap)
  }
  for (const x of [-1.6, 1.8]) block(built, x, .06, -2.065, .14, .07, .012, gap)

  // Posts of pipe set in cement, cross heads, rails, and plank slats that have shifted; one is gone.
  for (const [x, back, front] of [[-2.3, -1.3, .5], [-.2, -1.3, .5], [.95, -1.7, .1], [2.55, -1.7, .1], [2.9, .3, .9]]) {
    for (const z of [back, front]) {
      stick(built, vec(x, 0, z), vec(x, 2.1, z), .045, teal, 10)
      const foot = new T.Mesh(new T.CylinderGeometry(.075, .13, .11, 12), stone)
      foot.position.set(x, .055, z)
      built.add(foot)
      block(built, x, 2.085, z, .12, .025, .12, rust)
    }
    stick(built, vec(x, 2.11, back - .2), vec(x, 2.11, front + .2), .032, teal, 8)
    // Corner braces.
    stick(built, vec(x, 1.82, back), vec(x, 2.1, back + .28), .014, teal, 5)
    stick(built, vec(x, 1.82, front), vec(x, 2.1, front - .28), .014, teal, 5)
  }
  for (const [from, to, z0, z1] of [[-2.6, .2, -1.55, -.15], [.75, 3.15, -2, -.45]]) {
    let i = 0
    for (let x = from; x <= to; x += .175) if (++i !== 11) {
      const long = z1 - z0 - r() * .12, board = plank(800 + i + (from > 0 ? 40 : 0), .1, .032, long, slats[Math.floor(r() * 3)])
      board.position.set(x + (r() - .5) * .025, 2.19 + r() * .008, (z0 + z1) / 2 + (r() - .5) * .1)
      board.rotation.y = .12 + (r() - .5) * .07
      built.add(board)
      // A rusty nail head over each rail.
      for (const z of [z0 + .08, z1 - .08]) {
        const dz = z - board.position.z, t = dz / long + .5
        const nail = new T.Mesh(new T.CylinderGeometry(.007, .008, .012, 7), rust)
        nail.position.set(board.position.x + dz * Math.tan(board.rotation.y), board.position.y + .017 + .006 * Math.max(0, Math.sin(t * Math.PI)), z)
        built.add(nail)
      }
    }
    for (const z of [z0 + .08, z1 - .08]) block(built, (from + to) / 2, 2.145, z, to - from + .1, .055, .06, teal)
  }

  // Washing cords: thin nylon, sagging, wound round the posts, tails hanging.
  const cord = new T.MeshStandardMaterial({ color: '#d8d4c4', roughness: .7 })
  const cords: [T.Vector3, T.Vector3, number][] = [
    [vec(-2.3, 1.7, .5), vec(-.2, 1.65, .5), .06], [vec(-.2, 1.65, .5), vec(2.55, 1.52, .1), .09], [vec(-2.3, 1.25, .5), vec(-.2, 1.2, .5), .05],
    [vec(-.2, 1.34, .5), vec(-2.72, .9, 1.2), .12], [vec(2.55, 1.4, .1), vec(.95, 1.45, .1), .07], [vec(2.9, 1.55, .9), vec(.95, 1.8, .1), .1], [vec(2.55, 1.9, .1), vec(3.3, .97, .9), .05]]
  for (const [a, b, sag] of cords) {
    line(built, a, b, sag, .0045, cord)
    for (const end of [a, b]) if (end.y > 1.1) for (const lift of [-.012, 0, .012]) {
      const turn = new T.Mesh(new T.TorusGeometry(.05, .0045, 4, 14).rotateX(Math.PI / 2), cord)
      turn.position.set(end.x, end.y + lift, end.z)
      built.add(turn)
    }
    line(built, a, a.clone().add(vec(.05, -.3 - r() * .2, .06)), -.03, .003, cord)
  }
  // What hangs: a striped bath towel, a flowered pillow case, a checked cloth, work trousers' blue.
  const hung = [
    cloth(593, '#d6cfc0', c => { c.fillStyle = '#b0463c'; for (const y of [34, 50, 200, 216]) c.fillRect(0, y, 128, 9) }),
    cloth(594, '#7e98ac', (c, r) => { for (let i = 0; i < 70; i++) { const x = r() * 128, y = r() * 256; c.fillStyle = i % 2 ? '#e8d8d0' : '#a85068'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.26) * 5, y + Math.sin(k * 1.26) * 5, 3.6, 0, 7); c.fill() } } }),
    cloth(595, '#c8b88a', c => { c.fillStyle = 'rgba(70,100,70,.45)'; for (let i = 0; i < 256; i += 22) { c.fillRect(i, 0, 9, 256); c.fillRect(0, i, 128, 9) } }),
    cloth(596, '#3c4658', c => { c.strokeStyle = '#8a93a8'; c.lineWidth = 2; for (const x of [10, 62, 68, 118]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke() } }),
  ]
  const peg = mottled(21, '#a07a50', '#4a3420', '#c8a878', { size: 64 })
  for (const [cordAt, t, wide, long, kind] of [[0, .28, .42, .78, 0], [0, .72, .34, .5, 1], [1, .42, .5, .62, 2], [1, .74, .28, .72, 3], [2, .5, .3, .36, 2]]) {
    const [a, b, sag] = cords[cordAt]
    const at = a.clone().lerp(b, t)
    at.y -= sag * 2 * t * (1 - t)
    const yaw = -Math.atan2(b.z - a.z, b.x - a.x)
    washed(built, at, wide, long, yaw, hung[kind], r)
    for (const s of [-.38, .38]) block(built, at.x + Math.cos(yaw) * wide * s, at.y + .012, at.z - Math.sin(yaw) * wide * s, .016, .07, .034, peg).rotation.y = yaw
  }

  // Benches: a thick dressed slab on two blocks, its arrises rounded and knocked about.
  for (const [n, [x, z, yaw]] of [[-.95, 1.35, 0], [2.1, -.1, 1.45]].entries()) {
    const seat = new T.Group()
    const slab = wornBlock(1.3, .095, .36, granite, 740 + n * 7, .016, [30, 4, 10], .018)
    slab.position.y = .458
    seat.add(slab)
    for (const s of [-.45, .45]) {
      const leg = wornBlock(.14, .43, .3, mossy, 741 + n * 7 + (s > 0 ? 1 : 0), .01, [4, 10, 8], .012)
      leg.position.set(s, .215, 0)
      seat.add(leg)
    }
    seat.position.set(x, 0, z); seat.rotation.y = yaw
    built.add(seat)
    const shade = contact(all, 1.5, .55)
    shade.position.set(x, floor + .006, z); shade.rotation.y = yaw
  }

  // Plants: terracotta, glazed and old paint tins, each with soil, stems and leaves of its own habit.
  const clay = mottled(551, '#9a5434', '#4a2416', '#c89474', { size: 128, runs: 6 })
  const glazed = mottled(592, '#d0d4cc', '#70807e', '#f4f6ee', { size: 128, roughness: .3 })
  const oil = mottled(552, '#3c5a80', '#4a2410', '#8aa0b4', { size: 128, roughness: .5, metalness: .4 })
  const soil = mottled(553, '#3a2c1e', '#161008', '#6a5640', { size: 64 })
  const stem = mottled(554, '#5a4a2e', '#2a2010', '#8a7a50', { size: 64 })
  const greens = [leafFinish('#3f6a2c', 561), leafFinish('#557a30', 562), leafFinish('#2e4e26', 563), leafFinish('#9a8a34', 564)]
  const broad = leafShape(.11, .065), narrow = leafShape(.17, .028), small = leafShape(.065, .042)
  const pots: [number, number][] = [[-2.35, .1], [-2.4, -.5], [-1.85, -1.75], [-1.3, -1.8], [-.6, -1.75], [1.6, -1.8], [2.6, -1.75], [2.95, -1.1], [2.9, -.3], [-1.75, -.9], [.35, -1.8], [-2.55, .7], [-2.5, -1.15], [-1, -1.4], [2.2, -1.35], [3, .35], [.9, -1.75]]
  for (const [i, [x, z]] of pots.entries()) {
    const kind = i % 3, size = .8 + r() * .45, rad = .15 * size, tall = .27 * size
    const skin = kind === 1 ? glazed : i % 5 === 3 ? oil : clay
    const profile = skin === oil ? [[0, 0], [rad, 0], [rad, tall * 1.1], [rad * .92, tall * 1.1]]
      : [[0, 0], [rad * .72, 0], [rad * .98, tall * .7], [rad * .95, tall * .86], [rad * 1.12, tall * .88], [rad * 1.1, tall], [rad * .9, tall]]
    const body = new T.Mesh(new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 18), skin)
    body.position.set(x, 0, z)
    const earth = new T.Mesh(new T.CircleGeometry(rad * .92, 16).rotateX(-Math.PI / 2), soil)
    earth.position.set(x, tall * .93, z)
    built.add(body, earth)
    contact(all, rad * 3.4, rad * 3.4).position.set(x, floor + .007 + i * .0001, z)
    const high = tall + .15 + r() * .6, shape = kind === 2 ? narrow : i % 2 ? small : broad
    const heads: T.Vector3[] = []
    for (let k = 0; k < (kind === 2 ? 1 : 4); k++) {
      const head = vec(x + (r() - .5) * .3, kind === 2 ? tall + .06 : high - r() * .25, z + (r() - .5) * .3)
      line(built, vec(x, tall * .9, z), head, -.05, .007, stem)
      heads.push(head)
    }
    // The same curve the stem is drawn on, so that each twig leaves the wood.
    const bends = heads.map(head => {
      const foot = vec(x, tall * .9, z), mid = foot.clone().lerp(head, .5)
      mid.y += .05
      return new T.QuadraticBezierCurve3(foot, mid, head)
    })
    for (let k = 0; k < leaves; k++) {
      const head = heads[k % heads.length], a = r() * 6.3
      // Broad plants hold leaves round the head of each stem and down it; grassy ones fan from the soil.
      const down = kind === 2 ? 0 : r() * r() * .55, far = kind === 2 ? r() * .04 : Math.sqrt(r()) * .1
      const at = vec(x, tall, z).lerp(head, 1 - down)
      const one = new T.Mesh(shape, greens[r() < .05 ? 3 : (kind + (k % 7 === 0 ? 1 : 0)) % 3])
      one.position.set(at.x + Math.cos(a) * far, at.y + (r() - .5) * .1, at.z + Math.sin(a) * far)
      one.rotation.set(kind === 2 ? .15 + r() * .9 : .7 + r() * 1.1, Math.PI / 2 - a, 0, 'YXZ')
      one.scale.setScalar((.7 + r() * .55) * (kind === 2 ? 1.5 : 1))
      built.add(one)
      if (kind !== 2) {
        // A short stalk, leaving the stem below the leaf so that it rises to it.
        const from = bends[k % heads.length].getPoint(Math.max(.1, .86 - down))
        stick(built, from, one.position, .0015, stem, 3)
      }
    }
  }
  // A creeper over the back parapet, hanging lower here and there.
  const ivy = leafShape(.09, .075)
  for (let i = 0; i < leaves * 5; i++) {
    const x = -2.9 + r() * 6.1, low = .22 + .5 * Math.max(0, Math.sin(x * 2.3) * Math.sin(x * .9 + 2))
    const one = new T.Mesh(ivy, greens[i % 11 ? (i % 2) * 2 : 1])
    one.position.set(x, .99 - r() * r() * low, -2.02 + r() * .06)
    one.rotation.set(Math.PI + (r() - .5), (r() - .5) * 1.2, (r() - .5) * 1.6)
    one.scale.setScalar(.6 + r() * .7)
    built.add(one)
  }
  // Fallen leaves, an enamel basin left by a bench and a watering can.
  for (let i = 0; i < 90; i++) {
    const one = new T.Mesh(small, greens[i % 3 ? 3 : 2])
    one.position.set(-2.6 + r() * 5.8, .008 + r() * .006, -1.9 + r() * r() * 3.3)
    one.rotation.set(Math.PI / 2 + (r() - .5) * .2, r() * 6, 0, 'YXZ')
    one.scale.setScalar(.5 + r() * .5)
    built.add(one)
  }
  const enamel = mottled(555, '#e0ded0', '#5a4a38', '#fafaf0', { size: 128, roughness: .25 })
  const basin = new T.Mesh(new T.LatheGeometry([[0, 0], [.14, 0], [.21, .11], [.225, .115], [.2, .11], [.13, .015], [0, .015]].map(([a, b]) => new T.Vector2(a, b)), 24), enamel)
  basin.position.set(-.2, 0, 1.25)
  const rim = new T.Mesh(new T.TorusGeometry(.218, .007, 5, 24).rotateX(Math.PI / 2), mottled(556, '#2c4a7a', '#101c34', '#6a8ab8', { size: 64 }))
  rim.position.set(-.2, .115, 1.25)
  const tin = mottled(557, '#8a9092', '#4a3426', '#c8ccc8', { size: 128, roughness: .4, metalness: .6 })
  const can = new T.Mesh(new T.CylinderGeometry(.12, .12, .24, 18), tin)
  can.position.set(1.35, .12, .75)
  built.add(basin, rim, can)
  stick(built, vec(1.45, .07, .75), vec(1.72, .27, .75), .016, tin)
  const handle = new T.Mesh(new T.TorusGeometry(.1, .01, 6, 16, Math.PI), tin)
  handle.position.set(1.34, .23, .75)
  built.add(handle)
  contact(all, .34, .34).position.set(1.35, floor + .008, .75)
  all.add(bake(root))
  return all
}
