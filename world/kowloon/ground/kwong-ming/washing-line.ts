import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { contact } from '../../../../components/props/rubbish/contact'
import { puddle } from '../../../../components/props/ground'
import { bake, block, line, mottled, stick, vec } from './roof-kit'

// P54: a singlet and two pairs of briefs pegged on a sagging roof line, with slack lines running behind
// between two pipe posts that carry old aerials. Stands on y = 0, faces +Z. Copies no pixels.

// The front line, from post to post, and how far it hangs.
const ends = { a: vec(-1.02, 1.93, 0), b: vec(1.04, 1.83, 0), sag: .17 }
const lineY = (x: number) => {
  const t = (x - ends.a.x) / (ends.b.x - ends.a.x)
  return T.MathUtils.lerp(ends.a.y, ends.b.y, t) - ends.sag * 4 * t * (1 - t)
}

// Splits every triangle in four, three times over, so a flat outline can take folds.
function subdivide(flat: T.BufferGeometry) {
  let tri: T.Vector3[] = []
  const g = flat.toNonIndexed(), p = g.attributes.position
  for (let i = 0; i < p.count; i++) tri.push(new T.Vector3().fromBufferAttribute(p, i))
  for (let pass = 0; pass < 3; pass++) {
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

type Trim = { points: [number, number][], wide: number }

// A garment hung from the line: an outline (metres, top at y = 0) cut from ribbed knit, sewn with bound
// edges, folding as it hangs and following the dip of the line at its top.
function garment(all: T.Object3D, x: number, shape: T.Shape, tone: string, binding: string, seed: number, seams: Trim[] = []) {
  const box = new T.Box2().setFromPoints(shape.getPoints(32))
  const wide = box.max.x - box.min.x, tall = box.max.y - box.min.y
  const map = canvasMap(512, 512, c => {
    const r = random(seed)
    const px = (v: number) => (v - box.min.x) / wide * 512, py = (v: number) => (box.max.y - v) / tall * 512
    c.fillStyle = tone; c.fillRect(0, 0, 512, 512)
    // The fine rib of the knit, then years of boiling: yellowed patches and a mark or two.
    for (let i = 0; i < 512; i += 5) { c.fillStyle = '#00000012'; c.fillRect(i, 0, 2, 512); c.fillStyle = '#ffffff14'; c.fillRect(i + 2, 0, 1, 512) }
    for (let i = 0; i < 26; i++) {
      const cx = r() * 512, cy = r() * 512, rad = 20 + r() * 70, g = c.createRadialGradient(cx, cy, 0, cx, cy, rad)
      g.addColorStop(0, i % 3 ? 'rgba(150,118,60,.14)' : 'rgba(70,66,60,.14)'); g.addColorStop(1, 'rgba(150,118,60,0)')
      c.fillStyle = g; c.fillRect(cx - rad, cy - rad, rad * 2, rad * 2)
    }
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? '#0000001a' : '#ffffff20'; c.fillRect(r() * 512, r() * 512, 2, 2) }
    // Still damp toward the hem.
    const damp = c.createLinearGradient(0, 300, 0, 512)
    damp.addColorStop(0, 'rgba(60,60,70,0)'); damp.addColorStop(1, 'rgba(60,60,70,.22)')
    c.fillStyle = damp; c.fillRect(0, 300, 512, 212)
    for (const seam of seams) for (const [offset, tone, thick] of [[0, binding, seam.wide], [-seam.wide * .3, '#00000050', .003], [seam.wide * .3, '#00000050', .003]] as const) {
      c.strokeStyle = tone; c.lineWidth = thick / tall * 512
      c.beginPath()
      seam.points.forEach(([sx, sy], i) => i ? c.lineTo(px(sx), py(sy + offset)) : c.moveTo(px(sx), py(sy + offset)))
      c.stroke()
    }
  })
  const hang = (px: number, py: number) => {
    const depth = -py / tall
    const fold = Math.sin(px * 46 + py * 9 + seed) * .018 + Math.sin(px * 19 - py * 17 + seed * 2) * .012
    // Cloth gathers at the two pegs and opens out below.
    return vec(x + px * (1 - .05 * Math.sin(depth * Math.PI)), T.MathUtils.lerp(lineY(x + px), lineY(x), Math.min(1, depth * 1.6)) + py, fold * Math.min(1, depth * 2.2 + .12))
  }
  const geo = subdivide(new T.ShapeGeometry(shape, 24))
  const p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), at = hang(px, py)
    uv.setXY(i, (px - box.min.x) / wide, (py - box.min.y) / tall)
    p.setXYZ(i, at.x, at.y, at.z)
  }
  geo.computeVertexNormals()
  all.add(new T.Mesh(geo, new T.MeshStandardMaterial({ map, roughness: .95, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1 })))
  const edge = shape.getSpacedPoints(220).map(q => hang(q.x, q.y))
  all.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge, true, 'centripetal'), 260, .0055, 5, true), new T.MeshStandardMaterial({ color: binding, roughness: .85 })))
}

type Step = [number, number] | [number, number, number, number]
const outline = (start: [number, number], steps: Step[]) => {
  const s = new T.Shape()
  s.moveTo(...start)
  for (const [x, y, cx, cy] of steps) cx === undefined ? s.lineTo(x, y) : s.quadraticCurveTo(cx, cy!, x, y)
  return s
}

export function washingLine() {
  const all = new T.Group(), built = new T.Group(), r = random(54)
  const rope = new T.MeshStandardMaterial({ color: '#8c8474', roughness: .9 })
  const wire = new T.MeshStandardMaterial({ color: '#4a4448', roughness: .6, metalness: .4 })
  const iron = mottled(11, '#3c3834', '#161413', '#8a6c50', { size: 128, roughness: .6, metalness: .5 })
  const rust = mottled(518, '#5a382a', '#21130c', '#9a6444', { size: 128, roughness: .65, metalness: .4 })
  const alloy = mottled(15, '#989690', '#55524c', '#c4c2ba', { size: 128, roughness: .55, metalness: .6 })
  const cement = mottled(17, '#8a877e', '#45423c', '#b8b4a8', { size: 128, runs: 10 })
  const wood = mottled(21, '#a07a50', '#4a3420', '#c8a878', { size: 64 })

  // The singlet: two straps, a scooped neck, deep armholes and a slightly flared hem.
  const singlet = outline([-.2, 0], [[-.125, 0], [0, -.19, -.11, -.19], [.125, 0, .11, -.19], [.2, 0], [.29, -.3, .17, -.24], [.3, -.76, .25, -.5], [-.3, -.74, 0, -.8], [-.29, -.3, -.25, -.5], [-.2, 0, -.17, -.24]])
  garment(built, -.55, singlet, '#d8d2c2', '#b0a894', 31, [{ points: [[-.3, -.71], [0, -.74], [.3, -.73]], wide: .016 }])
  // Briefs: ribbed waistband, a stitched pouch and bound leg openings.
  const briefs = outline([-.215, 0], [[.215, 0, 0, -.012], [.21, -.13], [.065, -.33, .08, -.19], [-.065, -.33, 0, -.352], [-.21, -.13, -.08, -.19]])
  const seams: Trim[] = [{ points: [[-.215, -.032], [0, -.042], [.215, -.032]], wide: .044 }, { points: [[-.11, -.055], [-.075, -.2], [0, -.3], [.075, -.2], [.11, -.055]], wide: .008 }]
  garment(built, .08, briefs, '#b98434', '#e4d8bc', 32, seams)
  garment(built, .62, briefs, '#c6c4be', '#e8e6de', 33, seams)
  // Sprung wooden pegs astride the line.
  for (const [x, dx] of [[-.55, -.165], [-.55, .165], [.08, -.195], [.08, .195], [.62, -.195], [.62, .195]]) {
    const at = x + dx, y = lineY(at)
    const tilt = (r() - .5) * .3
    for (const z of [-.011, .011]) block(built, at, y - .005, z, .018, .085, .009, wood).rotation.set(-z * 9, 0, tilt)
    stick(built, vec(at - .012, y + .012, -.016), vec(at - .012, y + .012, .016), .004, wire, 5)
  }
  // The front line itself, knotted round each post with its tail left hanging.
  const curve = Array.from({ length: 25 }, (_, i) => { const x = T.MathUtils.lerp(ends.a.x, ends.b.x, i / 24); return vec(x, lineY(x), 0) })
  built.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(curve), 72, .0058, 6), rope))
  // Slack wires behind, one of them with a forgotten peg or two.
  for (const [y, z, sag] of [[1.62, -.3, .09], [1.42, -.5, .06], [1.2, -.62, .12], [1.0, -.22, .07]]) {
    line(built, vec(-1.01, y + .05, z), vec(1.04, y - .03, z), sag, .0032, wire)
    const t = .2 + r() * .6, x = T.MathUtils.lerp(-1.01, 1.04, t), at = T.MathUtils.lerp(y + .05, y - .03, t) - sag * 2 * t * (1 - t)
    for (const z2 of [-.006, .006]) block(built, x, at - .012, z + z2, .014, .06, .008, wood)
  }

  // Two pipe posts set in cement, cross arms carrying the back wires, and a stay to a ring in the deck.
  for (const [x, tall, side] of [[-1.02, 2.14, -1], [1.04, 2.24, 1]]) {
    stick(built, vec(x, 0, 0), vec(x, tall, 0), .024, rust, 10)
    stick(built, vec(x, .25, 0), vec(x, tall - .3, 0), .0255, iron, 10)
    for (const y of [1.0, 1.2, 1.42, 1.62]) stick(built, vec(x, y + (side < 0 ? .05 : -.03), .04), vec(x, y + (side < 0 ? .05 : -.03), -.65), .009, iron, 5)
    block(built, x, .06, 0, .3, .12, .3, cement).rotation.y = r() * .6
    stick(built, vec(x, 1.6, 0), vec(x + side * .42, .04, .12), .0035, wire, 4)
    block(built, x + side * .42, .02, .12, .09, .04, .09, cement)
    const top = side < 0 ? ends.a : ends.b
    for (const lift of [-.014, 0, .014]) {
      const turn = new T.Mesh(new T.TorusGeometry(.031, .006, 5, 14).rotateX(Math.PI / 2), rope)
      turn.position.set(x, top.y + lift, 0)
      built.add(turn)
    }
    line(built, vec(x, top.y, .03), vec(x + .05, top.y - .28, .05), -.02, .0045, rope)
  }
  // Old aerials still clamped to the posts, long since out of use.
  for (const [post, from, to] of [[1.04, vec(.74, 2.12, -.05), vec(1.3, 2.3, -.05)], [-1.02, vec(-1.3, .72, -.08), vec(-.74, .5, -.08)]] as const) {
    stick(built, from, to, .011, alloy, 6)
    const mid = from.clone().lerp(to, .5)
    stick(built, mid, vec(post, mid.y - .12, 0), .012, iron, 5)
    block(built, post, mid.y - .12, 0, .07, .06, .07, rust)
    for (let i = 0; i < 9; i++) {
      const at = from.clone().lerp(to, i / 8), h = .1 - i * .004
      stick(built, at.clone().add(vec(0, -h, 0)), at.clone().add(vec((r() - .5) * .02, h, 0)), .0055, alloy, 4)
    }
  }

  // The basin the washing came up in, with one twisted piece still in it, and the drips under the line.
  const enamel = mottled(555, '#e0ded0', '#5a4a38', '#fafaf0', { size: 128, roughness: .25 })
  const basin = new T.Mesh(new T.LatheGeometry([[0, 0], [.17, 0], [.25, .13], [.265, .135], [.24, .13], [.16, .015], [0, .015]].map(([a, b]) => new T.Vector2(a, b)), 28), enamel)
  basin.position.set(.55, 0, .22)
  const rim = new T.Mesh(new T.TorusGeometry(.258, .008, 5, 28).rotateX(Math.PI / 2), mottled(556, '#2c4a7a', '#101c34', '#6a8ab8', { size: 64 }))
  rim.position.set(.55, .136, .22)
  built.add(basin, rim)
  const wrung = mottled(558, '#6a8494', '#2a3440', '#a8c0cc', { size: 64 })
  const twist = Array.from({ length: 30 }, (_, i) => vec(.55 + Math.cos(i * .55) * (.13 - i * .002), .045 + Math.sin(i * 1.7) * .016 + i * .0015, .22 + Math.sin(i * .55) * (.13 - i * .002)))
  built.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(twist), 90, .028, 7), wrung))
  all.add(bake(built))
  contact(all, .62, .62).position.set(.55, .006, .22)
  for (const [x, z] of [[-1.02, 0], [1.04, 0]]) contact(all, .5, .5).position.set(x, .005, z)
  for (const [x, wide, long, seed] of [[-.55, .55, .28, 3], [.34, .36, .2, 8]]) {
    const wet = puddle(wide, long, seed)
    wet.position.set(x, 0, .02)
    all.add(wet)
  }
  return all
}
