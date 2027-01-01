import * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { paintedMap } from '../../../materials/painted'
import { tier } from '../../../../engine/quality'
import { wallShade } from '../opening-light'
import { lump } from './decay'
import { noise } from './hewn'

// U14: a closed dark louvre set in a broken skim coat, a conduit bent over it, leads slung across its foot and a
// chipped pier to the right. Built facing +z like the other lane windows; the plaster face stands at `face`.
// Where render has dropped off, the coat and the pier are broken back in the geometry, not painted.
const face = .046
const pierOffset = .17, pierHalf = .1, pierY = -.02

// Smooth unevenness along the height, -1 to 1.
const wander = (y: number, phase: number) => Math.sin(y * 7.3 + phase) * .55
  + Math.sin(y * 19 + phase * 2.7) * .3 + Math.sin(y * 53 + phase * 5.1) * .15
// Distance from the opening to the side of the pier at window height y, in metres.
const jamb = (y: number) => pierOffset - pierHalf + wander(y - pierY, 1) * .007

// Old dark paint on wood: thinned to grey primer, flaked to bare timber, dusty along the top and run with water.
function paint(base: string, r: () => number, lip = false) {
  const map = canvasMap(256, 64, c => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? 'rgba(12,8,12,.3)' : 'rgba(176,162,170,.14)'; c.fillRect(r() * 256, r() * 64, 2 + r() * r() * 26, 1 + r() * 3) }
    for (let i = 0; i < 22; i++) {
      const x = r() * 256, y = r() < .6 ? r() * 14 : r() * 64, R = 1.5 + r() * r() * 9
      const flake = (dy: number, color: string) => {
        c.fillStyle = color; c.beginPath()
        for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, d = R * (.4 + (Math.sin(i * 7 + k * 5) + 1) * .5); c.lineTo(x + Math.cos(a) * d * 1.8, y + dy + Math.sin(a) * d * .6) }
        c.fill()
      }
      flake(1, 'rgba(10,7,8,.8)'); flake(0, i % 3 ? '#77695c' : '#8d8588')
    }
    for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(170,148,122,' + r() * .35 + ')'; c.fillRect(r() * 256, r() * r() * 24, 1 + r() * 3, 1) }
    // Hands and weather have rubbed the lower arris back to grey wood in broken lengths.
    if (lip) for (let x = r() * 20; x < 256; x += 3 + r() * 9) {
      if (r() < .45) { x += r() * 30; continue }
      c.fillStyle = r() < .5 ? 'rgba(134,116,106,.6)' : 'rgba(150,134,128,.45)'; c.fillRect(x, 61 - r() * r() * 7, 2 + r() * 12, 8)
    }
    if (lip) wornGrain(c, parseInt(base.slice(1, 3), 16))
  })
  if (lip) return new T.MeshStandardMaterial({ map, roughness: .79, vertexColors: true })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8, roughness: .68 })
}

// Long fibres show through the failing paint, especially along the exposed lower edge.
function wornGrain(c: CanvasRenderingContext2D, seed: number) {
  const pixels = c.getImageData(0, 0, 256, 64)
  for (let x = 0; x < 256; x++) {
    const bend = noise(x / 70, seed, 4) * 5
    for (let y = 0; y < 64; y++) {
      const grain = noise(x / 24, (y + bend) * .62, seed), grit = noise(x, y, seed)
      const wear = noise(x / 15, y / 9, seed) + .34 * grain + .22 * grit
      const bare = T.MathUtils.smoothstep(wear + .42 * (y / 64) ** 5, 1.1, 1.2)
      const fibre = 32 * (grain - .5) + 23 * (grit - .5)
      const light = .62 + .38 * T.MathUtils.smoothstep(y, 0, 34)
      for (let k = 0; k < 3; k++) {
        const i = (y * 256 + x) * 4 + k
        pixels.data[i] = light * (T.MathUtils.lerp(pixels.data[i], 121 - 12 * k, bare) + fibre)
      }
    }
  }
  c.putImageData(pixels, 0, 0)
}

// Cable sheath gone chalky, with dust lying on it.
function sheath(base: string, r: () => number) {
  const map = canvasMap(128, 32, c => {
    c.fillStyle = base; c.fillRect(0, 0, 128, 32)
    for (let i = 0; i < 220; i++) { c.fillStyle = i % 4 ? 'rgba(170,150,128,.22)' : 'rgba(8,6,8,.45)'; c.fillRect(r() * 128, r() * 32, 1 + r() * r() * 9, 1 + r() * 2) }
  })
  return new T.MeshStandardMaterial({ map, roughness: .5 })
}

// Old iron and tin fittings: the last of the paint, rust in freckles and blooms, grease and dust.
function iron(base: string, r: () => number) {
  const map = canvasMap(128, 128, c => {
    c.fillStyle = base; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = ['rgba(108,58,30,.55)', 'rgba(52,30,22,.6)', 'rgba(146,88,44,.4)', 'rgba(24,20,20,.45)'][i % 4]
      const x = r() * 128, y = r() * 128, R = 2 + r() * r() * 17
      for (let k = 0; k < R * 5; k++) { const a = r() * 6.283, d = r() * R; c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 1 + r() * 2.5, 1 + r() * 2.5) }
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 3 ? 'rgba(16,12,12,.55)' : 'rgba(178,160,140,.4)'; c.fillRect(r() * 128, r() * 128, 1 + r() * 2, 1 + r()) }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: .62, metalness: .25 })
}

// The mauve-grey skim: broad damp and pale blotches under a fine sandy grain, on a canvas of any size.
function skimGround(c: CanvasRenderingContext2D, W: number, H: number, r: () => number) {
  const share = W * H / (512 * 640)
  c.fillStyle = '#9d928c'; c.fillRect(0, 0, W, H)
  const blot = (x: number, y: number, R: number, color: string) => { const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, color); g.addColorStop(1, 'rgba(120,108,112,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
  for (let i = 0; i < 520 * share; i++) blot(r() * W, r() * H, 5 + r() * r() * 80, i % 3 ? 'rgba(52,42,46,.15)' : 'rgba(204,192,186,.17)')
  // Sand in the lime, fine and faint, with a few open pits lit along their lower lips.
  for (let i = 0; i < 9000 * share; i++) { c.fillStyle = i % 2 ? 'rgba(38,30,32,.18)' : 'rgba(224,214,208,.14)'; c.beginPath(); c.arc(r() * W, r() * H, .4 + r() * r() * 1.3, 0, 7); c.fill() }
  for (let i = 0; i < 110 * share; i++) {
    const x = r() * W, y = r() * H, R = .8 + r() * r() * 3.2
    c.fillStyle = 'rgba(232,222,212,.3)'; c.beginPath(); c.ellipse(x, y + R * .5, R, R * .7, 0, 0, 7); c.fill()
    c.fillStyle = 'rgba(34,26,28,.6)'; c.beginPath(); c.ellipse(x, y, R, R * .7, 0, 0, 7); c.fill()
  }
  // Where the float dragged: short ragged smears of sand, none of them a clean line.
  for (let i = 0; i < 240 * share; i++) {
    let x = r() * W, y = r() * H, a = (r() - .5) * 1.8
    c.fillStyle = i % 2 ? 'rgba(226,214,204,.09)' : 'rgba(44,34,38,.1)'
    for (let k = 4 + r() * 16; k > 0; k--) {
      x += Math.cos(a) * 3.5; y += Math.sin(a) * 3.5; a += (r() - .5) * .3
      for (let j = 0; j < 4; j++) c.fillRect(x + (r() - .5) * 9, y + (r() - .5) * 9, 1 + r() * 3.5, 1 + r() * 2)
    }
  }
  // Black mould gathers in freckled colonies where the wall stays damp.
  for (let i = 0; i < 26 * share; i++) {
    const x = r() * W, y = r() * H, R = 9 + r() * 34
    for (let k = 0; k < R * 4; k++) {
      const a = r() * 6.283, d = r() ** .7 * R * (1 + .5 * Math.sin(a * 3 + i))
      c.fillStyle = 'rgba(38,32,28,' + (.08 + r() * .25) + ')'; c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, .8 + r() * 1.8, .8 + r() * 1.8)
    }
  }
}

// What lies under the skim: sandy brown-grey bedding with grit, and courses of thin brick showing through it.
// One tile covers 26 cm.
function bedding(r: () => number) {
  const map = canvasMap(256, 256, c => {
    c.fillStyle = '#85766a'; c.fillRect(0, 0, 256, 256)
    for (let course = 0; course < 4; course++) for (let x = course % 2 ? -50 : 0; x < 256; x += 106) {
      if (r() < .45) continue
      c.fillStyle = ['#7d5d50', '#6e5248', '#88695a'][Math.floor(r() * 3)]; c.fillRect(x + 5, course * 64 + 9, 92, 48)
    }
    for (let i = 0; i < 4200; i++) {
      c.fillStyle = i % 5 < 3 ? 'rgba(40,30,24,' + (.2 + r() * .5) + ')' : 'rgba(206,190,170,' + (.2 + r() * .45) + ')'
      c.beginPath(); c.arc(r() * 256, r() * 256, .5 + r() * r() * 3.5, 0, 7); c.fill()
    }
  })
  map.repeat.set(1 / .26, 1 / .26)
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 3, roughness: .97, side: T.DoubleSide })
}

export function louvreWindow(o: T.Object3D, w: number, h: number, r: () => number) {
  const at = (x: number, y: number, z: number, sx: number, sy: number, sz: number, m: T.Material) => box(o, [x, y, z], [sx, sy, sz], m)
  const bar = (a: [number, number, number], b: [number, number, number], radius: number, m: T.Material, sides = 8) => rod(o, a, b, radius, m, sides)
  const flat = (color: string) => new T.MeshStandardMaterial({ color, roughness: .95 })
  const slats = ['#463b42', '#52464a', '#3d343c', '#584c4c'].map(tone => paint(tone, r, true)), frame = paint('#2c232a', r)

  // The skim coat has no straight side: it has let go in broad scallops and small snapped bites, most at the
  // corners and along the foot. The right side follows the pier.
  const x0 = -w / 2 - .31, x1 = w / 2 + .1, y0 = -h / 2 - .25, y1 = h / 2 + .28, edge: [number, number][] = []
  // Where pieces of the face have dropped out, as centre and half sizes.
  const holes = [[-w / 2 - .11, -h / 2 - .07, .056, .062], [-w / 2 - .157, .02, .022, .062], [-w * .2, h / 2 + .095, .064, .029], [w * .27, -h / 2 - .12, .078, .036]]
  // How far each point of the old outline has fallen back towards the opening.
  const fallen = (long: number, deep: number) => {
    const knots = [r() * deep]
    for (let d = 0; d < long;) { const span = .05 + r() * .12; knots.push(r() < .3 ? r() * .15 * deep : r() * deep); d += span }
    return (d: number) => { const k = d / long * (knots.length - 1), i = Math.min(knots.length - 2, Math.floor(k)); return T.MathUtils.lerp(knots[i], knots[i + 1], T.MathUtils.smoothstep(k - i, 0, 1)) }
  }
  for (const [ax, ay, bx, by, deep] of [[x0, y0, x1, y0, .085], [x1, y0, x1, y1, 0], [x1, y1, x0, y1, .09], [x0, y1, x0, y0, .11]]) {
    const long = Math.hypot(bx - ax, by - ay), n = Math.ceil(long / .018), back = fallen(long, deep)
    let bite = 0
    for (let i = 0; i < n; i++) {
      let x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n
      if (deep) {
        if (r() < .045) bite = .01 + r() * .022
        const pull = back(long * i / n) + (r() - .5) * .006 + bite
        bite *= .55
        const tx = Math.max(-w / 2, Math.min(w / 2, x)) - x, ty = Math.max(-h / 2, Math.min(h / 2, y)) - y, far = Math.hypot(tx, ty)
        x += tx / far * pull; y += ty / far * pull
        // Both left corners have broken off on a slant.
        const corner = y > 0 ? .17 : .23, cut = corner - (x - x0) - (y > 0 ? y1 - y : y - y0)
        if (cut > 0 && x < 0) { x += cut * .5; y -= Math.sign(y) * cut * .5 }
        // It still holds where the slung lead is saddled to it.
        if (y > -.2 && y < h / 2 + .2) x = Math.min(x, -w / 2 - .256)
        // The break passes round the places where pieces have dropped out of the face.
        for (const [cx, cy, rx, ry] of holes) {
          const near = Math.hypot((x - cx) / (rx + .055), (y - cy) / (ry + .055))
          if (near < 1) { x = cx + (x - cx) / near; y = cy + (y - cy) / near }
        }
      }
      // Fit the last strip to the pier, leaving a narrow joint for the crumbled edge.
      if (x > w / 2) x = w / 2 + (x - w / 2) / (x1 - w / 2) * (jamb(y) - .004)
      edge.push([x, y])
    }
  }
  // It breaks down to the wall in two uneven steps rather than standing as a cut board.
  let wide = .035
  const rings = edge.map(([x, y]) => {
    wide = Math.max(.014, Math.min(.05, wide + (r() - .5) * .016))
    const tx = Math.max(-w / 2 - .03, Math.min(w / 2, x)) - x, ty = Math.max(-h / 2 - .03, Math.min(h / 2 + .03, y)) - y, far = Math.hypot(tx, ty) || 1
    // Only the thin skin has chipped back along the sheltered joint.
    const depth = 1 - .78 * T.MathUtils.smoothstep(x - w / 2, 0, .055)
    const ring = (d: number, z: number) => [x + tx / far * d * depth, y + ty / far * d * depth, z]
    return [[x, y, .0015], ring(wide * .3, .026 + r() * .012), ring(wide * .75 + .006, face)]
  })
  // Painted to the skin itself: blotches, cracks from the corners, patched render and the damp below the sill.
  const field = canvasMap(512, 640, c => {
    const px = (x: number) => (x - x0) / (x1 - x0) * 512, py = (y: number) => (y1 - y) / (y1 - y0) * 640
    skimGround(c, 512, 640, r)
    c.lineJoin = 'round'
    for (const [wide, tone] of [[34, .1], [18, .14], [7, .22]]) {
      c.strokeStyle = 'rgba(48,36,30,' + tone + ')'; c.lineWidth = wide; c.beginPath()
      for (const [x, y] of edge) c.lineTo(px(x), py(y))
      c.closePath(); c.stroke()
    }
    c.strokeStyle = 'rgba(22,16,22,.75)'
    for (const [sx, sy, dx, dy] of [[-w / 2, h / 2, -1, 1], [w / 2, -h / 2, .4, -1], [-w / 2, -h / 2, -1, -.6], [w * .1, h / 2, .2, 1]]) {
      let x = px(sx), y = py(sy)
      for (let i = 0; i < 12; i++) {
        c.beginPath(); c.moveTo(x, y)
        x += dx * 9 + (r() - .5) * 12; y -= dy * 9 + (r() - .5) * 10
        c.lineTo(x, y); c.lineWidth = 2 - i * .13; c.stroke()
      }
    }
    for (let i = 0; i < 46; i++) {
      const x = px(-w / 2 - .06 + r() * (w + .12)), y = py(-h / 2 - .02), long = 30 + r() * r() * 170
      const g = c.createLinearGradient(0, y, 0, y + long); g.addColorStop(0, 'rgba(26,18,26,' + (.25 + r() * .4) + ')'); g.addColorStop(1, 'rgba(26,18,26,0)')
      c.fillStyle = g; c.fillRect(x, y, 1 + r() * r() * 10, long)
    }
    // Rust weeps from the hinge side and grime packs round the frame.
    for (let i = 0; i < 14; i++) {
      const x = px(-w / 2 - r() * .03), y = py((i % 2 ? h * .3 : -h * .3) - .02), long = 20 + r() * 80
      const g = c.createLinearGradient(0, y, 0, y + long); g.addColorStop(0, 'rgba(112,58,28,.45)'); g.addColorStop(1, 'rgba(112,58,28,0)')
      c.fillStyle = g; c.fillRect(x, y, 1 + r() * 4, long)
    }
    for (let i = 0; i < 5200; i++) {
      const side = i % 4, t = r() - .5, off = .001 + r() * r() * r() * .05
      const x = side < 2 ? (side ? 1 : -1) * (w / 2 + off) : t * (w + .04), y = side < 2 ? t * (h + .04) : (side === 2 ? 1 : -1) * (h / 2 + off)
      c.fillStyle = 'rgba(30,22,21,' + (.06 + r() * .2) * (1 - off * 14) + ')'
      c.fillRect(px(x) - 1, py(y) - 1, 1 + r() * r() * 4, 1 + r() * r() * 11)
    }
  })
  field.repeat.set(1 / (x1 - x0), 1 / (y1 - y0)); field.offset.set(-x0 / (x1 - x0), -y0 / (y1 - y0))
  const coat = new T.MeshStandardMaterial({ map: field, bumpMap: field, bumpScale: 1.6, roughness: .95 })
  const under = coat.clone(); under.color.set('#bcb2aa')
  // UVs are the position in metres, so the painting runs unbroken from the face down the broken edge.
  const surface = (points: number[][], m: T.Material, index?: number[]) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(points.flatMap(p => [p[0], p[1]]), 2))
    if (index) g.setIndex(index)
    g.computeVertexNormals()
    o.add(new T.Mesh(g, m))
  }
  // The lower step is the bedding the skim was laid on; the upper is the skim's own snapped edge.
  const steps: number[][] = [[], []]
  rings.forEach((_, i) => {
    const a = i * 3, b = (i + 1) % rings.length * 3
    for (const k of [0, 1]) steps[k].push(a + k, b + k, b + k + 1, a + k, b + k + 1, a + k + 1)
  })
  const coarse = bedding(r)
  surface(rings.flat(), coarse, steps[0])
  surface(rings.flat(), under, steps[1])
  const inner = rings.map(p => new T.Vector2(p[2][0], p[2][1])).filter((p, i, all) => p.distanceTo(all[(i + 1) % all.length]) > 1e-5)
  const skin = new T.Shape(inner), hw = w / 2 + .001, hh = h / 2 + .001
  skin.holes.push(new T.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([x, y]) => new T.Vector2(x * hw, y * hh))))
  // Places where the skim and its bedding have dropped away: ragged holes through the plate, each with a broken
  // edge and a rough floor still clear of the wall. They keep off the conduit, the leads and their saddles.
  for (const [cx, cy, rx, ry] of holes) {
    const n = 30, rim = Array.from({ length: n }, (_, i) => {
      const a = i / n * Math.PI * 2, k = .68 + r() * .2 + .12 * Math.sin(a * 3 + cx * 40)
      return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]
    })
    skin.holes.push(new T.Path(rim.map(([x, y]) => new T.Vector2(x, y))))
    const steps = [[1, face], [.9, .031], [.55, .022], [.2, .024]].map(([k, z], j) => rim.map(([x, y]) =>
      [cx + (x - cx) * k, cy + (y - cy) * k, z + (j ? (r() - .5) * .008 : 0)]))
    const index: number[] = []
    for (let j = 0; j < steps.length; j++) for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + (i + 1) % n
      if (j < steps.length - 1) index.push(a, b, b + n, a, b + n, a + n)
      else index.push(a, b, steps.length * n)
    }
    surface([...steps.flat(), [cx, cy, .023]], coarse, index)
  }
  const plate = new T.Mesh(new T.ShapeGeometry(skin), coat)
  plate.position.z = face
  o.add(plate)
  // The four sides of the opening.
  const sides: number[][] = [], corner = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]
  corner.forEach(([ax, ay], i) => {
    const [bx, by] = corner[(i + 1) % 4], a = [ax, ay], b = [bx, by]
    sides.push([...a, .01], [...b, face], [...b, .01], [...a, .01], [...a, face], [...b, face])
  })
  surface(sides, under)
  at(0, 0, .02, w, h, .01, flat('#181216'))

  for (let y = -h / 2 + .03, k = 0; y < h / 2 - .02; y += .034, k++) {
    // Each half is its own blade, a little out of true; one on the right has slipped its end.
    for (const s of [-1, 1]) {
      const slipped = k === 5 && s > 0, long = w / 2 - .02
      const offset = slipped ? 0 : (r() - .5) * .0006
      const skew = slipped ? 0 : (r() - .5) * .004
      const m = slats[Math.floor(r() * 4)], tilt = -.42 + (r() - .5) * .12
      const g = new T.BoxGeometry(long, .027, .006, 18, 4, 1)
      const p = g.attributes.position, uv = g.attributes.uv, colours: number[] = []
      const bow = (r() - .5) * .0012, phase = r() * 6, nick = (r() - .5) * long
      const broke = r() < .3 ? .003 + r() * .004 : 0, shift = r()
      // Share the drop between the loose blade and the five below it.
      const drop = s > 0 && k <= 5 ? .003 * k : 0
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), t = x / long + .5, z = p.getZ(i)
        const row = Math.round(p.getY(i) / .00675)
        const bite = broke * Math.max(0, 1 - Math.abs(x - nick) / .025)
        const bevel = .0014 + .0005 * Math.sin(x * 130 + phase)
        const edge = Math.abs(row) === 2
        const rise = row < 0 ? bite : 0
        const py = row * (edge ? .00675 : .012) + rise + bow * Math.sin(t * Math.PI)
        const pz = z > 0 && edge ? z - bevel : z
        // Tilt before settling the blade so the dropped tip stays clear of the backing.
        const height = py * Math.cos(tilt) - pz * Math.sin(tilt)
        p.setXYZ(i, x, height + skew * x - drop * t, py * Math.sin(tilt) + pz * Math.cos(tilt))
        uv.setX(i, uv.getX(i) + shift)
        if (Math.abs(g.attributes.normal.getZ(i)) > .5) uv.setY(i, .5 + py / .027)
        const shade = (.5 + .5 * T.MathUtils.smoothstep(Math.min(t, 1 - t), 0, .13)) * (1 + .12 * Math.sin(phase))
        colours.push(shade, shade, shade)
      }
      g.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
      g.computeVertexNormals()
      const board = new T.Mesh(g, m)
      board.position.set(s * w / 4, y - offset, .0355)
      o.add(board)
    }
  }
  // Each member is laid out along x, so its grain runs with it, and no edge of it is quite true.
  const member = (x: number, y: number, z: number, long: number, wide: number, turn: number, shift = r(), seed = r() * 50) => {
    const g = new T.BoxGeometry(long, wide, .012, Math.ceil(long / .012), 3, 1), p = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), edge = Math.abs(py) > wide / 2 - .001
      if (edge) p.setY(i, py - Math.sign(py) * Math.max(0, noise(px * 26 + seed, Math.sign(py) * 3, seed) - .55) * .006)
      if (edge && pz > 0) p.setZ(i, pz - .0012 - noise(px * 90, seed, py * 40) * .0018)
      uv.setX(i, uv.getX(i) * Math.max(1, long / .4) + shift)
    }
    g.computeVertexNormals()
    const m = new T.Mesh(g, frame)
    m.position.set(x, y, z); m.rotation.z = turn
    o.add(m)
  }
  const rails = [-h / 2 + .013, -h * .2, h / 2 - .013]
  for (const x of [-w / 2 + .012, 0, w / 2 - .012]) {
    const shift = r(), seed = r() * 50
    for (const i of [0, 1]) {
      const y = (rails[i] + rails[i + 1]) / 2
      member(x, y, .052, rails[i + 1] - rails[i] - .023, x ? .022 : .02, Math.PI / 2, shift + y, seed)
    }
  }
  for (const y of rails) member(0, y, .0555, w - .005, .022, 0)
  // Two rusty butt hinges, screw heads at the joints and a ring pull hung from its staple.
  const hinge = iron('#54423a', r), screw = iron('#6a4c3c', r), slot = flat('#140e0c')
  for (const y of [-h * .3, h * .3]) {
    at(-w / 2 + .035, y, .061, .05, .03, .005, hinge)
    for (let k = -1; k < 2; k++) bar([-w / 2 + .002, y + k * .021 - .01, .067], [-w / 2 + .002, y + k * .021 + .01, .067], .0068, hinge)
    for (const x of [.018, .044]) bar([-w / 2 + x, y, .0638], [-w / 2 + x, y, .0673], .0042, screw)
  }
  for (const y of rails) for (const x of [-w / 2 + .012, 0, w / 2 - .012]) {
    bar([x, y, .0618], [x, y, .065], .0045, screw)
    // Every screwdriver stopped at its own angle.
    at(x, y, .0657, .0072, .0012, .0006, slot).rotation.z = r() * 3.1416
  }
  // A folded staple on the solid rail carries the ring through its eye.
  const rx = w * .16, ry = rails[1]
  at(rx, ry, .0635, .018, .018, .003, hinge)
  for (const side of [-1, 1]) at(rx, ry + side * .0065, .0725, .005, .004, .014, screw)
  at(rx, ry, .082, .005, .017, .004, screw)
  const ring = new T.Mesh(new T.TorusGeometry(.022, .0038, 8, 24), screw)
  ring.position.set(rx, ry - .0225, .0725)
  o.add(ring)
  sill(o, w, h, paint('#51464b', r), r)

  pier(o, w, h, coarse, r)
  // The shade under the sill stops short of the pier.
  wallShade(o, w - .12, .03, { x: -.06, y: -h / 2 - .02, z: .052, strength: .6 })

  // The conduit lies on the plaster, from a round box up over the head and into the pier.
  const steel = sheath('#4c4648', r), black = sheath('#29232a', r), grey = sheath('#5c5259', r), brown = sheath('#46342c', r)
  const lie = face + .0135, top = h / 2 + .16, cx = -w / 2 - .09
  const stop = w / 2 + jamb(top) - .003
  wire(o, [
    [cx, h * .28, lie], [cx, h * .42, lie], [cx + .012, h / 2 + .09, lie], [cx + .05, h / 2 + .14, lie],
    [-w / 2 + .03, top, lie], [w * .05, top, lie], [w * .3, top, lie], [stop, top, lie],
  ], .012, steel)
  const can = iron('#4c4648', r)
  bar([cx, h * .26, face + .001], [cx, h * .26, face + .028], .032, can, 18)
  bar([cx, h * .26, face + .028], [cx, h * .26, face + .033], .027, can, 18)
  for (const s of [-1, 1]) bar([cx + s * .013, h * .26, face + .032], [cx + s * .013, h * .26, face + .036], .0035, screw)
  wire(o, [[-w / 2 - .22, h / 2 + .33, .012], [-w / 2 - .228, h / 2 + .24, face + .007], [-w / 2 - .23, h * .14, face + .007], [-w / 2 - .19, -h * .12, face + .012], [-w / 2 - .14, -h * .25, face + .007], [-w / 2 - .08, -h * .46, .12], [-w / 2 + .03, -h * .52, .14]], .005, black)
  // Tin saddles strapped over each run and nailed either side.
  const tin = iron('#6e655c', r)
  for (const [x, y, z, radius, turn] of [[-w / 2 - .23, h * .14, face + .007, .0065, 0], [-w / 2 - .14, -h * .25, face + .007, .0065, -.5], [cx, h * .42, lie, .0135, 0], [w * .05, top, lie, .0135, Math.PI / 2]]) {
    const clip = new T.Group(); clip.position.set(x, y, 0); clip.rotation.z = turn; o.add(clip)
    const strap = new T.Mesh(new T.TorusGeometry(radius, .0028, 6, 12, Math.PI), tin)
    strap.position.z = z; strap.rotation.x = Math.PI / 2; clip.add(strap)
    for (const s of [-1, 1]) {
      rod(clip, [s * radius, 0, face + .001], [s * radius, 0, z], .0028, tin, 6)
      box(clip, [s * (radius + .007), 0, face + .0025], [.014, .011, .003], tin)
      rod(clip, [s * (radius + .009), 0, face + .004], [s * (radius + .009), 0, face + .007], .0032, screw, 8)
    }
  }
  // The bundle slung across the foot, both ends of each run turning back into the wall.
  const ends: [number, number][] = []
  for (let i = 0; i < 6; i++) {
    const y = -h * .48 - i * .022 + r() * .03
    ends.push([-w / 2 - .322, y + .02], [w / 2 + .35, y + .15 - i * .02])
    wire(o, [[-w / 2 - .322, y + .02, .016], [-w / 2 - .285, y + r() * .04, .09], [-w / 2, y - r() * .03, .14 + r() * .02], [w * .05, y - .02 + r() * .03, .15], [w / 2 + .05, y + i * .018, .16], [w / 2 + .3, y + .14 - i * .02, .15], [w / 2 + .35, y + .15 - i * .02, .016]], .005 + r() * .007, [black, black, grey, black, brown, grey][i])
  }
  // Where the runs turn into the wall each hole has been daubed round with mortar.
  const daub = new T.MeshStandardMaterial({ color: '#584e47', bumpMap: paintedMap('wornenamel', 'color'), roughness: .97, flatShading: true })
  for (const [x, y] of ends) lump(o, [x, y, .013], [.027, .027, .01], daub, r)
  junction(o, -w * .14, -h / 2 - .12, black, screw, slot)
  wire(o, [[-w * .14 + .028, -h / 2 - .125, face + .022], [w * .05, -h / 2 - .125, .11], [w * .3, -h * .48, .178], [w / 2 + .3, -h * .28, .175], [w / 2 + .36, -h * .26, .016]], .009, grey)
  for (let i = 0; i < 7; i++) {
    const x = -w / 2 - .25 + r() * .2, y = -h * .5 - r() * .08
    wire(o, [[x, y, .12], [x + .05 + r() * .06, y + (r() - .5) * .1, .17], [x + .12 + r() * .08, y - r() * .07, .13]], .003 + r() * .005, i % 3 ? black : brown)
  }
}

// A small bakelite joint box with its corners rounded, a raised lid and the two screws that hold it.
function junction(o: T.Object3D, x: number, y: number, m: T.Material, screw: T.Material, slot: T.Material) {
  const rounded = (w: number, h: number, deep: number, z: number) => {
    const s = new T.Shape(), a = w / 2, b = h / 2, c = .01
    s.moveTo(-a + c, -b); s.lineTo(a - c, -b); s.quadraticCurveTo(a, -b, a, -b + c); s.lineTo(a, b - c); s.quadraticCurveTo(a, b, a - c, b)
    s.lineTo(-a + c, b); s.quadraticCurveTo(-a, b, -a, b - c); s.lineTo(-a, -b + c); s.quadraticCurveTo(-a, -b, -a + c, -b)
    const g = new T.ExtrudeGeometry(s, { depth: deep, bevelSize: .003, bevelThickness: .003, bevelSegments: 2, curveSegments: 4 })
    // Extruded shapes are mapped in metres, so scale them to show the whole of the grime.
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 9 + .5, uv.getY(i) * 9 + .5)
    const part = new T.Mesh(g, m)
    part.position.set(x, y, z)
    o.add(part)
  }
  rounded(.05, .064, .02, face + .004)
  // The lid's bevel sinks a millimetre into the body, so no two faces lie together.
  rounded(.036, .048, .004, face + .029)
  for (const s of [-1, 1]) {
    rod(o, [x, y + s * .015, face + .036], [x, y + s * .015, face + .04], .0042, screw, 8)
    box(o, [x, y + s * .015, face + .0404], [.0068, .0011, .0006], slot).rotation.z = s * .7
  }
}

// The timber sill: its front arris rubbed round and split, a few pieces gone from the edge.
function sill(o: T.Object3D, w: number, h: number, m: T.Material, r: () => number) {
  const long = w + .09, g = new T.BoxGeometry(long, .026, .07, 48, 2, 4), p = g.attributes.position
  const bites = Array.from({ length: 7 }, () => [(r() - .5) * long, .008 + r() * .026, .005 + r() * .012])
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    if (p.getZ(i) < .034) continue
    const bite = bites.reduce((deep, [at, half, d]) => Math.max(deep, d * Math.max(0, 1 - Math.abs(x - at) / half)), 0)
    p.setZ(i, p.getZ(i) - bite - (y > .012 ? .005 : 0) - Math.abs(Math.sin(x * 140)) * .0012)
    if (y > 0) p.setY(i, y - bite * .5 - .002)
  }
  g.computeVertexNormals()
  const board = new T.Mesh(g, m)
  board.position.set(0, -h / 2 - .03, .075); board.rotation.x = .12; o.add(board)
}

// The pier that stands out to the right: rendered by hand, so its sides wander and swell. Its arrises are worn
// round and knocked through to the bedding, and its ragged ends die back into the wall.
function pier(o: T.Object3D, w: number, h: number, coarse: T.Material, r: () => number) {
  const tall = h + .5, half = pierHalf, front = .06, back = -.068, low = tier === 'low'
  const map = canvasMap(256, 768, c => {
    skimGround(c, 256, 768, r)
    for (let i = 0; i < 30; i++) {
      const x = r() * 256, y = r() * r() * 500, long = 40 + r() * 220
      const g = c.createLinearGradient(0, y, 0, y + long); g.addColorStop(0, 'rgba(40,30,30,' + (.1 + r() * .25) + ')'); g.addColorStop(1, 'rgba(40,30,30,0)')
      c.fillStyle = g; c.fillRect(x, y, 2 + r() * r() * 14, long)
    }
    const foot = c.createLinearGradient(0, 560, 0, 768); foot.addColorStop(0, 'rgba(48,40,32,0)'); foot.addColorStop(1, 'rgba(48,40,32,.5)')
    c.fillStyle = foot; c.fillRect(0, 560, 256, 208)
    c.strokeStyle = 'rgba(36,28,28,.7)'
    for (let k = 0; k < 6; k++) {
      let x = r() * 256, y = r() * 768
      let lean = (r() - .5) * 2
      for (let i = 0; i < 44; i++) {
        lean = lean * .8 + (r() - .5) * 1.6
        c.beginPath(); c.moveTo(x, y); x += lean + (r() - .5) * 3; y += 1.5 + r() * 3; c.lineTo(x, y); c.lineWidth = 1.7 - i * .033; c.stroke()
      }
    }
  })
  map.repeat.set(1 / .46, 1 / tall); map.offset.set(0, .5)
  const skin = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.8, vertexColors: true, roughness: .95 })
  const exposed = coarse.clone()
  exposed.vertexColors = true

  // The outer side leans and hollows where the render was laid thin, so it never stands as a ruled line.
  const edgeAt = (y: number) => half + wander(y, 4) * .007 - Math.max(0, wander(y * .43, 2.2)) * .026 - Math.max(0, y) * .022
    // Lumps of the hand-thrown render, and lengths where a whole skin of it has sheared off the corner.
    - noise(y * 11, 3.1, .5) * .012 - T.MathUtils.smoothstep(noise(y * 5.5, 8.4, 2), .56, .66) * .022
  // A point of the cross section at 'u' metres round it from the left foot of the pier, with the way out of it.
  const section = (u: number, y: number) => {
    const left = jamb(y + pierY) - pierOffset, right = edgeAt(y), face = front - .003 + wander(y, 2) * .003
    const round = [.016 + wander(y, 3) * .007, .018 + wander(y, 6) * .008]
    const runs = [face - round[0] - back, round[0] * Math.PI / 2, right - left - round[0] - round[1], round[1] * Math.PI / 2, face - round[1] - back]
    let k = 0, t = u * runs.reduce((a, b) => a + b) / .46
    while (k < 4 && t > runs[k]) t -= runs[k++]
    t = Math.min(1, t / runs[k])
    if (k === 0) return [left, back + runs[0] * t, -1, 0]
    if (k === 2) return [left + round[0] + runs[2] * t, face, 0, 1]
    if (k === 4) return [right, face - round[1] - runs[4] * t, 1, 0]
    const s = k === 1 ? 0 : 1, a = (k === 1 ? 1 - t * .5 : .5 - t * .5) * Math.PI
    return [(s ? right - round[1] : left + round[0]) + Math.cos(a) * round[s], face - round[s] + Math.sin(a) * round[s], Math.cos(a), Math.sin(a)]
  }
  // The breaks: where round the section and how high, their half sizes and depth. Most take an arris.
  const breaks = [[.12, .33, .05, .085, .016], [.13, -.2, .03, .052, .011], [.33, .06, .046, .11, .015], [.34, -.46, .062, .09, .019],
    [.11, -.55, .048, .058, .014], [.34, .31, .06, .075, .046], [.36, -.14, .048, .04, .03], [.11, .2, .032, .07, .024], [.24, -.33, .042, .034, .009], [.33, .47, .028, .038, .01], [.12, .55, .022, .03, .009]]
  const across = low ? 48 : 84, up = low ? 100 : 210
  const points: number[] = [], uv: number[] = [], bare: number[] = [], colors: number[] = []
  for (let j = 0; j <= up; j++) for (let i = 0; i <= across; i++) {
    const u = i / across * .46, y = (j / up - .5) * tall
    let [x, z, nx, nz] = section(u, y)
    let deep = 0, cut = 0
    for (const [bu, by, a, b, d] of breaks) {
      const du = (u - bu) / a, dy = (y - by) / b
      const ragged = 1 + (noise(u * 45, y * 45, by * 9) - .5) * 1.1 + (noise(u * 80, y * 80, bu * 7) - .5) * .25
      const inside = (1 - Math.hypot(du, dy) * ragged) * Math.min(a, b)
      // A crisp step at the edge of the break, then a lumpy floor.
      if (inside <= 0) continue
      const sink = Math.min(1, inside / .012) * (.72 + .56 * noise(u * 55, y * 55, 4))
      // On the flat front the face is pushed in. A corner snaps off along a slanting plane instead, so the
      // surface never folds over itself round the arris.
      if (bu > .16 && bu < .28) { deep = Math.max(deep, d * sink); continue }
      const way = bu < .23 ? -1 : 1, corner = way < 0 ? jamb(y + pierY) - pierOffset : edgeAt(y)
      const over = ((x - corner) * way + (z - front + .003)) * Math.SQRT1_2 + (d + .006) * sink
      if (over > cut) { cut = over; nx = way * Math.SQRT1_2; nz = Math.SQRT1_2 }
    }
    deep = Math.max(deep, cut)
    let grit = (noise(u * 85, y * 85, 1) - .5) * (deep ? .0035 : .0018)
    // Deep in a break the brick courses stand out of their raked joints.
    if (deep > .01) grit += ((y / .062 % 1 + 1) % 1 < .2 ? -.003 : .0015)
    x -= nx * (deep - grit); z -= nz * (deep - grit)
    // Each end breaks off unevenly and runs back to the wall.
    const end = tall / 2 - Math.abs(y), ragged = .045 + .018 * Math.sin(u * 47 + Math.sign(y)) + .008 * Math.sin(u * 160)
    const keep = T.MathUtils.smoothstep(end, 0, Math.max(.02, ragged))
    z = back + (z - back) * keep
    // Head and foot have no sawn end: the render stops in bites and tongues.
    const short = noise(u * 17, Math.sign(y) * 5, 3) * .085 + noise(u * 70, Math.sign(y) * 9, 6) * .022
    // Keep the return whole at the conduit and carry the sand grain to the broken ends at its original scale.
    const shorten = T.MathUtils.lerp(u * .16, short, T.MathUtils.smoothstep(u, .065, .125))
    const height = y - Math.sign(y) * shorten * Math.max(0, 1 - end / .12)
    points.push(x, height, z)
    uv.push(u, height)
    // Grime stays in the joint and the pits. The exposed ridges retain the colour of the surrounding skim.
    const recess = 1 - T.MathUtils.smoothstep(z, back, .037)
    const pit = T.MathUtils.smoothstep(deep, .002, .022)
    const tone = (1 - .44 * recess) * (1 - .32 * pit)
    colors.push(tone, tone * (1 - .05 * recess), tone * (1 - .09 * recess))
    bare.push(deep > .004 ? 1 : 0)
  }
  const whole: number[] = [], broken: number[] = []
  for (let j = 0; j < up; j++) for (let i = 0; i < across; i++) {
    const a = j * (across + 1) + i, c = a + across + 1
    for (const tri of [[a, a + 1, c + 1], [a, c + 1, c]]) (tri.every(k => bare[k]) ? broken : whole).push(...tri)
  }
  const all = new T.BufferGeometry()
  all.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  all.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  all.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  all.setIndex([...whole, ...broken])
  all.computeVertexNormals()
  // Two meshes on the same points, so the normals run on across the edge of a break.
  for (const [index, material] of [[whole, skin], [broken, exposed]] as const) {
    let g = new T.BufferGeometry()
    for (const name of ['position', 'normal', 'uv', 'color']) g.setAttribute(name, all.getAttribute(name))
    g.setIndex(index)
    // Snapped render is all small flat faces; the skim round it stays smooth.
    if (material === exposed) { g = g.toNonIndexed(); g.computeVertexNormals() }
    const m = new T.Mesh(g, material)
    m.position.set(w / 2 + pierOffset, pierY, .07)
    o.add(m)
  }
}
