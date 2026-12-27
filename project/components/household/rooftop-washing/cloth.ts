import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { suspend } from '../../../../engine/cloth'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Cloth pegged along a sagging line that runs along X. `line` gives the height of the line at x. Every piece is
// marked to sway; give its pegs to another group so that they stay on the line.

export type Line = (x: number) => number
export type Point = [number, number]
type Hang = { line: Line, z: number }

// Woven cotton seen close: the threads stand a little proud.
let threads: T.Texture | undefined
function weave() {
  return threads ??= canvasMap(128, 128, c => {
    const r = random(4409)
    c.fillStyle = '#808080'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 3) {
      c.fillStyle = r() < .5 ? '#b0b0b0' : '#999999'; c.fillRect(i, 0, 1, 128)
      c.fillStyle = r() < .5 ? '#585858' : '#6c6c6c'; c.fillRect(0, i + 1, 128, 1)
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < .5 ? '#d0d0d0' : '#404040'; c.fillRect(r() * 128, r() * 128, 2, 1) }
  })
}

export function cottonFace(map: T.Texture) {
  return new T.MeshStandardMaterial({ map, bumpMap: weave(), bumpScale: .5, roughness: .96, side: T.DoubleSide,
    // The folds' own shade, so they still read under a flat sky.
    vertexColors: true,
    // Daylight comes through thin washing from behind.
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 })
}

// A sheet or blanket thrown over the line: the long side in front (+z), a shorter flap behind.
export function overLine(all: T.Object3D, { line, z }: Hang, x: number, wide: number, drop: number, material: T.Material, seed: number,
  { flap = drop * .28, fold = .045, breeze = .02 } = {}) {
  const r = random(seed), phase = r() * 6.3, skew = (r() - .5) * .08
  const across = Math.max(8, Math.ceil(wide / .045)), top = .011
  // Rows from the back hem, over the line, to the front hem: [side, depth below the line].
  const rows: Point[] = []
  const behind = Math.max(3, Math.ceil(flap / .08)), front = Math.max(6, Math.ceil(drop / .065))
  for (let i = behind; i > 0; i--) rows.push([-1, flap * i / behind])
  for (let i = 0; i <= 4; i++) rows.push([-Math.cos(i / 4 * Math.PI), -Math.sin(i / 4 * Math.PI) * top])
  for (let i = 1; i <= front; i++) rows.push([1, drop * i / front])
  const at: number[] = [], uv: number[] = [], colour: number[] = [], index: number[] = []
  for (let j = 0; j < rows.length; j++) {
    const [side, depth] = rows[j]
    const long = side < 0 ? flap : drop
    for (let i = 0; i <= across; i++) {
      const u = i / across, v = Math.max(0, depth) / drop
      // Deep folds fan out below the two pegs; both faces share them, so they never touch.
      const wave = Math.sin(u * wide * 11 + phase + v * 2.2) + .45 * Math.sin(u * wide * 27 - phase * 2 + v) + .3 * Math.sin(u * wide * 5 + v * 4)
      const ramp = Math.min(1, Math.max(0, depth) * 3.2)
      const px = x + (u - .5) * wide * (1 - .06 * Math.sin(v * 2.6)) + skew * v
      // The hem hangs unevenly and the free corners droop.
      const hem = (Math.sin(u * 7 + phase) * .014 + skew * (u - .5) * .5 + .02 * Math.abs(2 * u - 1) ** 3) * (depth / long > 0 ? depth / long : 0)
      at.push(px, line(px) - depth - hem, z + side * top + wave * fold * ramp * .7)
      uv.push(u, 1 - Math.max(0, depth) / drop)
      // Hollows are darker than ridges, and the cloth is pressed dark where it turns over the line.
      const shade = .9 + .13 * wave * ramp * side / 1.75 - .14 * Math.max(0, 1 - Math.abs(depth) / .045)
      colour.push(shade, shade, shade)
    }
    if (j) for (let i = 0; i < across; i++) {
      const p = (j - 1) * (across + 1) + i, q = p + across + 1
      index.push(p, q, p + 1, p + 1, q, q + 1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const piece = new T.Group()
  piece.add(new T.Mesh(geometry, material))
  suspend(piece, wide, drop, .03, breeze, 2)
  all.add(piece)
}

// Splits every triangle in four, `passes` times over, so a flat outline can take folds.
export function subdivide(flat: T.BufferGeometry, passes = 3) {
  let tri: T.Vector3[] = []
  const g = flat.index ? flat.toNonIndexed() : flat, p = g.attributes.position
  for (let i = 0; i < p.count; i++) tri.push(new T.Vector3().fromBufferAttribute(p, i))
  for (let pass = 0; pass < passes; pass++) {
    const next: T.Vector3[] = []
    for (let i = 0; i < tri.length; i += 3) {
      const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]]
      const ab = a.clone().lerp(b, .5), bc = b.clone().lerp(c, .5), ca = c.clone().lerp(a, .5)
      next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca)
    }
    tri = next
  }
  const made = new T.BufferGeometry().setFromPoints(tri)
  made.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(tri.length * 2), 2))
  return mergeVertices(made)
}

const bindings = new Map<string, T.MeshStandardMaterial>()

// A garment cut to an outline in metres, x across and y down from 0 at its top. `paint` draws its seams and marks
// on the cloth in the same metres. `lift` hangs it below the line, as on a hanger. For a piece seen close,
// `crease` adds deep hanging folds of that depth in metres and `passes` cuts the cloth finer to hold them.
export function cutCloth(all: T.Object3D, { line, z }: Hang, x: number, outline: Point[], tone: string, seed: number,
  paint?: (c: CanvasRenderingContext2D) => void, { lift = 0, fold = .026, crease = 0, passes = 3 } = {}) {
  const shape = new T.Shape(outline.map(([a, b]) => new T.Vector2(a, b)))
  const box = new T.Box2().setFromPoints(shape.getPoints())
  const wide = box.max.x - box.min.x, tall = box.max.y - box.min.y, r = random(seed)
  // Fine enough to stand against: small things take small pictures.
  const scale = Math.min(700, 512 / Math.max(wide, tall))
  const map = canvasMap(Math.max(64, Math.round(wide * scale)), Math.max(64, Math.round(tall * scale)), c => {
    const w = c.canvas.width, h = c.canvas.height
    c.fillStyle = tone; c.fillRect(0, 0, w, h)
    c.save()
    c.setTransform(w / wide, 0, 0, -h / tall, -box.min.x * w / wide, box.max.y * h / tall)
    paint?.(c)
    // The stitched hem just inside the edge.
    c.strokeStyle = '#00000048'; c.lineWidth = .009
    c.setLineDash([.006, .003]); c.beginPath()
    outline.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b))
    c.closePath(); c.stroke()
    c.restore()
    // Faded and marked by years of washing, weave over all of it.
    for (let i = 0; i < 16; i++) {
      const cx = r() * w, cy = r() * h, rad = 16 + r() * 60, g = c.createRadialGradient(cx, cy, 0, cx, cy, rad)
      g.addColorStop(0, i % 3 ? 'rgba(245,232,208,.14)' : 'rgba(60,45,35,.13)'); g.addColorStop(1, 'rgba(128,110,90,0)')
      c.fillStyle = g; c.fillRect(cx - rad, cy - rad, rad * 2, rad * 2)
    }
    for (let a = 0; a < w; a += 3) { c.fillStyle = 'rgba(20,14,10,' + r() * .12 + ')'; c.fillRect(a, 0, 1, h) }
    for (let a = 0; a < h; a += 3) { c.fillStyle = 'rgba(255,248,232,' + r() * .1 + ')'; c.fillRect(0, a, w, 1) }
  })
  const phase = r() * 6.3
  // Broad folds that drift as they fall, with small wrinkles across them: -1 in a hollow, 1 on a ridge.
  const creased = (px: number, py: number) => {
    const u = px / wide, depth = -py / tall
    return (Math.sin(u * 17 + phase * 3 + Math.sin(depth * 3 + phase) * 1.3) + .3 * Math.sin(py * 46 + u * 9 + phase)) / 1.3
  }
  const hang = (px: number, py: number, out: T.Vector3) => {
    const depth = -py / tall
    const wave = Math.sin(px * 41 + py * 8 + phase) + .6 * Math.sin(px * 17 - py * 19 + phase * 2)
    // Gathered at the pegs, opening out below them.
    const at = x + px * (1 - .05 * Math.sin(depth * Math.PI))
    // A creased piece also slumps between its two pegs.
    const slump = crease * .8 * Math.max(0, 1 - (2.6 * px / wide) ** 2) * Math.max(0, 1 - depth * 3)
    const top = T.MathUtils.lerp(line(at), line(x), Math.min(1, depth * 1.6)) - lift - slump
    return out.set(at, top + py - .006 * Math.sin(px * 23 + phase) * depth,
      z + .011 + wave * fold * Math.min(1, depth * 2.2) * .6 + creased(px, py) * crease * Math.min(1, .15 + depth * 1.8))
  }
  const geometry = subdivide(new T.ShapeGeometry(shape), passes)
  const p = geometry.attributes.position, uv = geometry.attributes.uv, v = new T.Vector3()
  const colour = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i)
    uv.setXY(i, (px - box.min.x) / wide, (py - box.min.y) / tall)
    hang(px, py, v)
    p.setXYZ(i, v.x, v.y, v.z)
    const shade = .9 + .11 * Math.min(1, -py / tall * 2.2 + .2) * (v.z - z - .011) / (fold * .96 + crease) - .12 * Math.max(0, 1 + py / .04)
      + (crease ? .2 * creased(px, py) * Math.min(1, .25 - py / tall * 2) : 0)
    colour.fill(shade, i * 3, i * 3 + 3)
  }
  geometry.setAttribute('color', new T.BufferAttribute(colour, 3))
  geometry.computeVertexNormals()
  const piece = new T.Group()
  piece.add(new T.Mesh(geometry, cottonFace(map)))
  // The doubled hem gives the cut edge its thickness.
  let binding = bindings.get(tone)
  if (!binding) bindings.set(tone, binding = new T.MeshStandardMaterial({ color: new T.Color(tone).multiplyScalar(.82), roughness: .9 }))
  const edge: T.Vector3[] = []
  outline.forEach(([a, b], i) => {
    const [c, d] = outline[(i + 1) % outline.length], steps = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / .025))
    for (let k = 0; k < steps; k++) edge.push(hang(a + (c - a) * k / steps, b + (d - b) * k / steps, new T.Vector3()))
  })
  piece.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge, true, 'centripetal'), edge.length * 2, .0032, 4, true), binding))
  suspend(piece, wide, tall, .025, .016)
  all.add(piece)
}
