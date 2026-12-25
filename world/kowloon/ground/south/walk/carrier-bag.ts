import * as T from 'three'
import { random } from '../../../../../engine/objects'

// A thin vest carrier with shopping in it. The open mouth is at y = 0 and the bag hangs down, facing +z.
// Its handles rise from the two sides of the mouth (see filmHandle).
// The map wraps once round it: u = .25 is the front, v runs from the base up to the mouth.
export function vestBagShape(width: number, drop: number, depth: number, mouth: number, seed: number) {
  const around = 144, down = 96, r = random(seed * 13)
  const phase = [r() * 6, r() * 6, r() * 6, r() * 6]
  // Things inside press out: round fruit and tins mostly low down.
  const lumps = Array.from({ length: 8 }, () => ({ a: r() * Math.PI * 2 - Math.PI, t: .5 + r() * .34, k: .05 + r() * .11, w: .22 + r() * .22 }))
  // Sharp short creases left where the film was folded and crushed, each a ridge or a groove.
  const creases = Array.from({ length: 110 }, () => {
    const lean = (r() - .5) * 2.2
    return { a: r() * Math.PI * 2 - Math.PI, t: r() * .95, x: Math.cos(lean), y: Math.sin(lean), long: .045 + r() * .11, k: (r() < .5 ? -1 : 1) * (.018 + r() * .032) }
  })
  const positions: number[] = [], colours: number[] = [], uvs: number[] = [], index: number[] = []
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
  for (let j = 0; j <= down; j++) {
    const s = j / down
    // The last fifth of the rows turns under to make a flat, sagging base.
    const under = Math.max(0, (s - .8) / .2) * Math.PI / 2
    const t = s <= .8 ? s / .8 * .86 : .86 + .14 * Math.sin(under)
    const swell = Math.pow(smooth(Math.min(1, t / .7)), .8)
    const base = under ? Math.pow(Math.max(0, Math.cos(under)), .5) : 1
    const square = 2 + .9 * smooth(Math.min(1, t / .8))
    for (let i = 0; i <= around; i++) {
      const a = Math.PI - i / around * Math.PI * 2, c = Math.cos(a), n = Math.sin(a)
      const wrap = Math.atan2(n, c)
      let lump = 0
      for (const l of lumps) lump += l.k * Math.exp(-(turn(wrap - l.a) ** 2) / (l.w * l.w) - (t - l.t) ** 2 / .007)
      let crease = 0
      for (const f of creases) {
        const u = turn(wrap - f.a) * .13, v = (t - f.t) * drop
        const along = (u * f.x + v * f.y) / f.long, across = Math.abs(u * f.y - v * f.x) / .014
        if (across < 1 && Math.abs(along) < 1) crease += f.k * (1 - across) * (1 - along * along)
      }
      // Tension folds run down from the two handle roots towards the load, sharp at the bottom of each groove.
      const side = Math.min(Math.abs(turn(wrap)), Math.abs(turn(wrap - Math.PI)))
      const drag = .2 * (Math.pow(Math.abs(Math.sin(side * 6.5 - t * 2.6 + phase[0] * .2)), .55) - .7) * Math.pow(Math.max(0, 1 - t), .8) * Math.min(1, t * 6 + .25)
      // The side gussets fold inwards.
      const gusset = -.2 * Math.exp(-(side * side) / .022) * (1 - .6 * smooth(t))
      const fold = .022 * (Math.abs(Math.sin(t * 19 + Math.sin(a * 3 + phase[1]) * 1.8)) - .6) * smooth(t)
      // The two bottom corners of the gussets stick out.
      const ear = .16 * Math.exp(-((t - .87) ** 2) / .003) * Math.pow(Math.abs(c), 12)
      const k = base * (1 + lump + drag + gusset + fold + crease + ear)
      const w = mouth + (width / 2 - mouth) * swell, d = mouth * .5 + (depth / 2 - mouth * .5) * swell
      const x = Math.sign(c) * Math.pow(Math.abs(c), 2 / square) * k * w
      const z = Math.sign(n) * Math.pow(Math.abs(n), 2 / square) * k * d
      // The rim sags front and back and is never level. The load settles to one side.
      // At the sides the film is drawn up into the roots of the handles.
      const rim = (-.028 * n * n + .03 * Math.pow(Math.abs(c), 10) + .005 * Math.sin(a * 9 + phase[2])) * Math.pow(1 - t, 3)
      const y = -t * drop + rim + .014 * c * smooth(t) + .007 * Math.sin(a * 2 + phase[1]) * t * t
      positions.push(x, y, z)
      uvs.push(i / around, 1 - t)
      // Dirt and scuffing gather at the foot and down in the grooves.
      const shade = 1 + Math.min(0, drag + gusset * .5 + crease * 3) * .55 - .16 * smooth(Math.max(0, (t - .72) / .28)) * (.7 + .3 * Math.sin(a * 13 + t * 40))
      colours.push(shade, shade * .992, shade * .975)
    }
  }
  for (let j = 0; j < down; j++) for (let i = 0; i < around; i++) {
    const a = j * (around + 1) + i, b = a + 1, c = a + around + 1
    index.push(a, c, b, b, c, c + 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  // Close the shading seam where the wrap meets itself.
  const normal = geometry.attributes.normal, sum = new T.Vector3()
  for (let j = 0; j <= down; j++) {
    const a = j * (around + 1), b = a + around
    sum.fromBufferAttribute(normal, a).add(new T.Vector3().fromBufferAttribute(normal, b)).normalize()
    normal.setXYZ(a, sum.x, sum.y, sum.z)
    normal.setXYZ(b, sum.x, sum.y, sum.z)
  }
  return geometry
}

// A carrier's handle: a band of film, wide and flat front to back where it leaves the bag, bunched into a
// narrow pleated cord towards the top. 'points' run from the root to the free end.
export function filmHandle(points: [number, number, number][], root: number, tip: number, turn: number) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  const across = 12, along = 40
  const geometry = new T.PlaneGeometry(1, 1, across, along), at = geometry.attributes.position
  const colours: number[] = []
  for (let i = 0; i < at.count; i++) {
    const t = .5 - at.getY(i), s = at.getX(i) // s runs from -.5 to .5 across the band
    const centre = curve.getPoint(t)
    const bunched = Math.min(1, t / .65)
    const width = root + (tip - root) * Math.pow(bunched, .6)
    // Pleats deepen as the band is drawn together.
    // The band turns part of its face to the front on the way up, and lies flat again over the hook.
    const q = turn * Math.sin(Math.PI * Math.min(1, t / .62))
    const pleat = Math.abs(((s * 4 + 8.25) % 1) - .5) - .25
    const deep = .004 + .012 * bunched * (1 - .5 * Math.max(0, t - .7) / .3)
    at.setXYZ(i, centre.x + s * width * Math.sin(q) + pleat * deep * Math.cos(q), centre.y + .002 * Math.sin(s * 19 + t * 31), centre.z + s * width * Math.cos(q) - pleat * deep * Math.sin(q))
    const shade = 1 + Math.min(0, pleat) * .9
    colours.push(shade, shade * .992, shade * .975)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  return geometry
}
