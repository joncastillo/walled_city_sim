import * as T from 'three'
import { random, type XYZ } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

// A split bamboo cane, in metres: a half round of weathered skin with the pale pith flat behind it, swollen joint
// rings, a slanting saw cut at the top and its own colour, foot dirt and mildew. All canes share one material.
let shared: T.MeshStandardMaterial | undefined

function finish() {
  return shared ??= (() => {
    const r = random(617)
    // Fine fibres, a few hair cracks, soft sun and damp patches and mould gathered in colonies, in near white; each
    // cane's colour tints them.
    const map = canvasMap(128, 1024, c => {
      c.fillStyle = '#cfcac0'; c.fillRect(0, 0, 128, 1024)
      for (let i = 0; i < 70; i++) {
        const x = r() * 128, y = r() * 1024, R = 8 + r() * r() * 70, g = c.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, ['rgba(70,56,34,.34)', 'rgba(255,246,214,.42)', 'rgba(96,100,92,.3)'][i % 3]); g.addColorStop(1, 'rgba(120,110,90,0)')
        c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
      for (let i = 0; i < 1700; i++) { c.fillStyle = i % 2 ? 'rgba(96,76,46,.15)' : 'rgba(255,250,232,.24)'; c.fillRect(r() * 128, r() * 1024, .6 + r(), 12 + r() * r() * 130) }
      for (let i = 0; i < 9; i++) {
        const x = r() * 128, y = r() * 1024, long = 50 + r() * 160
        c.fillStyle = 'rgba(30,20,8,.75)'; c.fillRect(x, y, 1.3, long)
        c.fillStyle = 'rgba(255,240,204,.5)'; c.fillRect(x + 1.3, y + 4, 1, long - 8)
      }
      for (let i = 0; i < 34; i++) {
        const x = r() * 128, y = r() * 1024, spread = 5 + r() * 16
        for (let k = 0; k < 40; k++) {
          const a = r() * 6.28, far = r() * r() * spread
          c.fillStyle = `rgba(32,30,22,${.2 + r() * .45})`
          c.beginPath(); c.arc(x + Math.cos(a) * far, y + Math.sin(a) * far * 2.4, .5 + r() * r() * 2.4, 0, 7); c.fill()
        }
      }
    })
    // The waxy skin still shines where it is whole and is dull where it has perished.
    const gloss = canvasMap(64, 256, c => {
      c.fillStyle = '#b4b4b4'; c.fillRect(0, 0, 64, 256)
      for (let i = 0; i < 160; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.4)' : 'rgba(80,80,80,.35)'; c.beginPath(); c.ellipse(r() * 64, r() * 256, 1 + r() * 6, 3 + r() * 26, 0, 0, 7); c.fill() }
    })
    gloss.colorSpace = T.NoColorSpace
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .9, roughness: .72, roughnessMap: gloss, vertexColors: true })
  })()
}

export type SplitCane = {
  /** Half the width of the cane. */
  radius?: number
  seed?: number
  /** Colour of the weathered skin. */
  tone?: string
  /** How far the skin is turned from +z, in radians. Near PI the pith shows. */
  turn?: number
}

// The path must rise all the way. Returns the middle of the cane at a height, for lacing it; `depth` gives how far
// the cane reaches in front of that (+z) and behind it.
export function splitCane(o: T.Object3D, points: XYZ[], { radius = .006, seed = 1, tone = '#8a774a', turn = 0 }: SplitCane = {}) {
  const r = random(seed * 131 + 7), low = tier === 'low'
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  const dense = path.getPoints(120)
  const middle = (y: number) => {
    const i = Math.max(1, dense.findIndex(p => p.y >= y)), a = dense[i - 1], b = dense[i] ?? a
    return a.clone().lerp(b, b.y === a.y ? 0 : T.MathUtils.clamp((y - a.y) / (b.y - a.y), 0, 1))
  }
  const from = points[0][1], to = points[points.length - 1][1]
  // Rings: evenly up the cane, with close ones round each joint.
  const rings: [number, number, number, number?][] = [] // height, swelling, shade, waxy bloom
  const joints: number[] = []
  for (let y = from + .05 + r() * .25; y < to - .05; y += .2 + r() * .2) joints.push(y)
  for (let y = from, step = low ? .16 : .07; y < to; y += step) if (joints.every(j => y < j - .05 || y > j + .03)) rings.push([y, 1, 1])
  // Dirt lodges under each sheath scar and a pale bloom clings above it.
  for (const j of joints) rings.push([j - .045, .99, 1], [j - .014, .97, .7], [j - .004, 1.2, .82], [j, 1.06, .34], [j + .004, 1.22, 1.3], [j + .018, .96, .95, .6])
  rings.push([to, 1, .9])
  const kept = rings.filter(ring => ring[0] >= from && ring[0] <= to).sort((a, b) => a[0] - b[0])
  // Every length between two joints has taken the weather its own way.
  const lengths = Array.from({ length: joints.length + 1 }, () => ({ light: .76 + r() * .46, grey: r() * r() }))
  const ash = new T.Color('#85827a')

  const skin = new T.Color(tone), pith = skin.clone().lerp(new T.Color('#b9a478'), .65)
  const dirt = new T.Color('#2b251a'), at: number[] = [], uv: number[] = [], colour: number[] = [], index: number[] = []
  const phase = r() * 6.28, shift = r(), slant = (r() - .5) * 2.4
  const front = new T.Vector3(0, 0, 1), paint = new T.Color()
  const vertex = (p: T.Vector3, u: number, y: number, c: T.Color) => {
    at.push(p.x, p.y, p.z); uv.push(u + shift, y / 1.8 + .02); colour.push(c.r, c.g, c.b)
    return at.length / 3 - 1
  }
  // Round the skin from one edge to the other, then back across the flat of the pith.
  const arc = low ? 4 : 8, reach = 1.66
  const section = (ring: (typeof rings)[number], inner: boolean) => {
    const [y, swell, shade, bloom = 0] = ring, piece = lengths[joints.filter(j => j < y).length], c = middle(y)
    const along = path.getTangent(T.MathUtils.clamp((y - from) / (to - from), 0, 1)).normalize()
    const side = along.clone().cross(front).normalize(), face = side.clone().cross(along)
    const spin = turn + Math.sin(y * 2.7 + phase) * .22, R = radius * swell * (1.07 - .14 * (y - from) / (to - from))
    const round = (angle: number) => c.clone().addScaledVector(side, Math.sin(angle) * R).addScaledVector(face, Math.cos(angle) * R)
    const blotch = .84 + .3 * Math.sin(y * 9 + phase) * Math.sin(y * 23 + phase * 3)
    const foot = 1 - T.MathUtils.smoothstep(y, .03, .5)
    const n = inner ? 3 : arc + 1
    return Array.from({ length: n }, (_, k) => {
      const f = k / (n - 1)
      let p: T.Vector3
      // The pith is a little hollow.
      if (inner) p = round(spin + reach).lerp(round(spin - reach), f).addScaledVector(face, k === 1 ? Math.cos(spin) * R * .12 : 0).addScaledVector(side, k === 1 ? Math.sin(spin) * R * .12 : 0)
      else p = round(spin - reach + f * reach * 2)
      // The saw went through aslant.
      if (ring[0] === to) p.y += p.clone().sub(c).dot(side) * slant
      paint.copy(inner ? pith : skin).multiplyScalar((inner ? (k === 1 ? .7 : 1) : (k === 0 || k === arc ? 1.45 : 1)) * shade * blotch * piece.light)
        .lerp(ash, Math.min(.85, piece.grey * .8 + bloom * .5)).lerp(dirt, foot * .75)
      return { p, u: f * (inner ? .5 : 1), c: paint.clone() }
    })
  }
  for (const inner of [false, true]) {
    let below: number[] = []
    for (const ring of kept) {
      const row = section(ring, inner).map(v => vertex(v.p, v.u, ring[0], v.c))
      for (let k = 0; below.length && k < row.length - 1; k++) index.push(below[k], below[k + 1], row[k], below[k + 1], row[k + 1], row[k])
      below = row
    }
  }
  // Both cut ends, showing the dry fibre.
  for (const [ring, up] of [[kept[0], false], [kept[kept.length - 1], true]] as const) {
    const loop = [...section(ring, false), ...section(ring, true).slice(1, -1)].map(v => vertex(v.p, v.u, ring[0], pith.clone().multiplyScalar(.6)))
    for (let k = 1; k < loop.length - 1; k++) index.push(loop[0], loop[up ? k : k + 1], loop[up ? k + 1 : k])
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  o.add(new T.Mesh(geometry, finish()))
  const depth = (y: number) => {
    // The furthest the half round reaches either way, joints swelled.
    const spin = turn + Math.sin(y * 2.7 + phase) * .22, a = Math.atan2(Math.sin(spin), Math.cos(spin))
    const R = radius * (joints.some(j => Math.abs(j - y) < .012) ? 1.22 : 1) * (1.07 - .14 * (y - from) / (to - from))
    const edges = [Math.cos(a - reach), Math.cos(a + reach)]
    return {
      front: R * (Math.abs(a) <= reach ? 1 : Math.max(...edges)),
      back: R * (Math.abs(a) >= Math.PI - reach ? -1 : Math.min(...edges))
    }
  }
  return Object.assign(middle, { depth })
}
