import * as T from 'three'
import { random, type XYZ } from '../../../engine/objects'
import { tier } from '../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

// A split bamboo cane, in metres: a half round of weathered skin with the pale pith flat behind it, swollen joint
// rings, a slanting saw cut at the top and its own colour, foot dirt and mildew. All canes share one material.
let shared: T.MeshStandardMaterial | undefined

function finish() {
  return shared ??= (() => {
    const r = random(617)
    // Long fibres, hair cracks and mould specks in near white; each cane's colour tints them.
    const map = canvasMap(128, 1024, c => {
      c.fillStyle = '#cfcac0'; c.fillRect(0, 0, 128, 1024)
      for (let i = 0; i < 1500; i++) { c.fillStyle = i % 3 ? 'rgba(84,68,44,.18)' : 'rgba(255,250,232,.3)'; c.fillRect(r() * 128, r() * 1024, .8 + r() * 1.8, 10 + r() * r() * 110) }
      for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(38,26,12,.55)'; c.fillRect(r() * 128, r() * 1024, 1 + r(), 30 + r() * 120) }
      for (let i = 0; i < 1100; i++) {
        c.fillStyle = `rgba(30,26,18,${.2 + r() * .5})`
        c.beginPath(); c.ellipse(r() * 128, r() * 1024, .6 + r() * r() * 4, .6 + r() * r() * 9, 0, 0, 7); c.fill()
      }
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .9, roughness: .58, vertexColors: true })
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

// The path must rise all the way. Returns the middle of the cane at a height, for lacing it.
export function splitCane(o: T.Object3D, points: XYZ[], { radius = .006, seed = 1, tone = '#8a774a', turn = 0 }: SplitCane = {}) {
  const r = random(seed * 131 + 7), low = tier === 'low'
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  const dense = path.getPoints(120)
  const middle = (y: number) => {
    const i = Math.max(1, dense.findIndex(p => p.y >= y)), a = dense[i - 1], b = dense[i] ?? a
    return a.clone().lerp(b, b.y === a.y ? 0 : T.MathUtils.clamp((y - a.y) / (b.y - a.y), 0, 1))
  }
  const from = points[0][1], to = points[points.length - 1][1]
  // Rings: evenly up the cane, with five close ones round each joint.
  const rings: [number, number, number][] = [] // height, swelling, shade
  const joints: number[] = []
  for (let y = from + .05 + r() * .25; y < to - .05; y += .24 + r() * .16) joints.push(y)
  for (let y = from, step = low ? .16 : .07; y < to; y += step) if (joints.every(j => Math.abs(j - y) > .022)) rings.push([y, 1, 1])
  for (const j of joints) rings.push([j - .016, .97, 1.04], [j - .004, 1.2, .82], [j, 1.06, .34], [j + .004, 1.22, 1.3], [j + .018, .96, .88])
  rings.push([to, 1, .9])
  rings.sort((a, b) => a[0] - b[0])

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
  const section = (ring: [number, number, number], inner: boolean) => {
    const [y, swell, shade] = ring, c = middle(y)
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
      paint.copy(inner ? pith : skin).multiplyScalar((inner ? (k === 1 ? .7 : 1) : (k === 0 || k === arc ? 1.45 : 1)) * shade * blotch).lerp(dirt, foot * .75)
      return { p, u: f * (inner ? .5 : 1), c: paint.clone() }
    })
  }
  for (const inner of [false, true]) {
    let below: number[] = []
    for (const ring of rings) {
      const row = section(ring, inner).map(v => vertex(v.p, v.u, ring[0], v.c))
      for (let k = 0; below.length && k < row.length - 1; k++) index.push(below[k], below[k + 1], row[k], below[k + 1], row[k + 1], row[k])
      below = row
    }
  }
  // Both cut ends, showing the dry fibre.
  for (const [ring, up] of [[rings[0], false], [rings[rings.length - 1], true]] as const) {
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
  return middle
}
