import * as T from 'three'
import { random } from '../../../../../../engine/objects'

// A thin vest carrier with shopping in it. The open mouth is at y = 0 and the bag hangs down, facing +z.
// Its handles rise from the two sides of the mouth (see filmHandle).
// The map wraps once round it: u = .25 is the front, v runs from the base up to the mouth.
export function vestBagShape(width: number, drop: number, depth: number, mouth: number, seed: number) {
  const around = 192, down = 128, r = random(seed * 13)
  const phase = [r() * 6, r() * 6, r() * 6, r() * 6]
  // Things inside press out: round fruit and tins mostly low down.
  const lumps = Array.from({ length: 8 }, () => ({ a: r() * Math.PI * 2 - Math.PI, t: .5 + r() * .34, k: .035 + r() * .07, w: .22 + r() * .22 }))
  // Sharp short creases left where the film was folded and crushed, each a ridge or a groove.
  const creases = Array.from({ length: 110 }, () => {
    const lean = (r() - .5) * 2.2
    return { a: r() * Math.PI * 2 - Math.PI, t: r() * .95, x: Math.cos(lean), y: Math.sin(lean), long: .045 + r() * .11, k: (r() < .5 ? -1 : 1) * (.018 + r() * .032) }
  })
  const crumple = facets(width, drop, depth, seed)
  const positions: number[] = [], colours: number[] = [], uvs: number[] = [], index: number[] = []
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
  for (let j = 0; j <= down; j++) {
    const s = j / down
    // Turn the front and back under the load to meet at one heat seal.
    const under = Math.max(0, (s - .8) * 5) * Math.PI / 2
    const t = s <= .8 ? s / .8 * .86 : .86 + .14 * Math.sin(under)
    const swell = Math.pow(smooth(Math.min(1, t / .7)), .8)
    const base = j === down ? 0 : Math.cos(under)
    const pinch = smooth(1 - base)
    const square = 2 + .9 * smooth(Math.min(1, t / .8))
    for (let i = 0; i <= around; i++) {
      const a = Math.PI - i / around * Math.PI * 2, c = Math.cos(a), n = Math.sin(a)
      const wrap = Math.atan2(n, c)
      let lump = 0
      for (const l of lumps) lump += l.k * Math.exp(-(turn(wrap - l.a) ** 2) / (l.w * l.w) - (t - l.t) ** 2 / .007)
      // Things seen dimly through the thin film: greens and stalks upright, a tin and a dark packet low down.
      const through = (at: number, level: number, across: number, high: number) =>
        Math.exp(-((turn(wrap - at) / across) ** 6) - ((t - level) / high) ** 6)
      const leaf = through(2.05, .34, .3, .24), tin = through(.85, .7, .34, .13), packet = through(2.35, .72, .42, .11)
      let crease = 0
      for (const f of creases) {
        const u = turn(wrap - f.a) * .13, v = (t - f.t) * drop
        const along = (u * f.x + v * f.y) / f.long, across = Math.abs(u * f.y - v * f.x) / .014
        if (across < 1 && Math.abs(along) < 1) crease += f.k * (1 - across) * (1 - along * along)
      }
      // Tension folds run down from the two handle roots towards the load, sharp at the bottom of each groove.
      const side = Math.min(Math.abs(turn(wrap)), Math.abs(turn(wrap - Math.PI)))
      const stray = Math.sin(wrap * 3 + phase[3] + t * 4) * .9 + Math.sin(wrap * 7 + phase[2] - t * 9) * .45
      const drag = .15 * (Math.pow(Math.abs(Math.sin(side * 6.5 - t * 2.6 + phase[0] * .2 + stray)), .55) - .7) * Math.pow(Math.max(0, 1 - t), .8) * Math.min(1, t * 6 + .25)
      // The side gussets fold inwards.
      const gusset = -.2 * Math.exp(-(side * side) / .022) * (1 - .6 * smooth(t))
      const fold = .009 * (Math.abs(Math.sin(t * 19 + Math.sin(a * 3 + phase[1]) * 1.8)) - .6) * smooth(t)
      // The two bottom corners of the gussets stick out.
      const ear = .16 * Math.exp(-((t - .87) ** 2) / .003) * Math.pow(Math.abs(c), 12)
      const k = 1 + lump + drag + gusset + fold + crease + ear
      const w = mouth + (width / 2 - mouth) * swell, d = mouth * .5 + (depth / 2 - mouth * .5) * swell
      const x = Math.sign(c) * Math.pow(Math.abs(c), 2 / square) * k * w
      const z = Math.sign(n) * Math.pow(Math.abs(n), 2 / square) * k * d
      // The rim sags front and back and is never level. The load settles to one side.
      // At the sides the film is drawn up into the roots of the handles.
      const rim = (-.028 * n * n + .03 * Math.pow(Math.abs(c), 10) + .005 * Math.sin(a * 9 + phase[2])) * Math.pow(1 - t, 3)
      const y = -t * drop + rim + .014 * c * smooth(t) + .007 * Math.sin(a * 2 + phase[1]) * t * t
      // Crumpling stands out from the middle of the bag. It dies away at the cut mouth.
      const out = Math.hypot(x / w, z / d) || 1, bent = crumple(x, y, z) * Math.min(1, .25 + t * 4)
      // Both halves use the same seam coordinates. Keep the corners raised and
      // let short puckers fade into the belly, leaving a narrow pressed lip.
      const seamX = width * .38 * c
      const ripple = Math.sin(c * 19 + phase[0]) + .4 * Math.sin(c * 37 + phase[1])
      const seamY = -drop + .014 * c + .009 * c * c + .0012 * ripple
      const lip = .002 * Math.max(0, 1 - base / .13)
      positions.push(
        T.MathUtils.lerp(x + x / w / out * bent, seamX, pinch),
        T.MathUtils.lerp(y, seamY, pinch) - lip,
        (z + z / d / out * bent) * base + .002 * ripple * pinch
      )
      uvs.push(i / around, 1 - t)
      // Dirt and scuffing gather at the foot and down in the grooves.
      const shade = 1 + Math.min(0, drag + gusset * .5 + crease * 3) * .55 - .16 * smooth(Math.max(0, (t - .72) / .28)) * (.7 + .3 * Math.sin(a * 13 + t * 40))
      // Stretched film over a load is thinner and paler.
      const pressed = T.MathUtils.smoothstep(base, .03, .1)
      const lit = shade * (1 + Math.max(0, lump) * .35) * (.87 + .13 * pressed)
      colours.push(lit * (1 - .2 * leaf - .13 * tin - .2 * packet), lit * .992 * (1 - .05 * leaf - .12 * tin - .24 * packet), lit * .975 * (1 - .27 * leaf - .07 * tin - .22 * packet))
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

// Crumpled thin film is made of small flat facets that meet in sharp folds. Each facet leans its own way round a
// point scattered through the bag's space; the nearest points decide the offset, so the surface stays unbroken.
function facets(width: number, drop: number, depth: number, seed: number) {
  const r = random(seed * 41)
  // Points lie near the film itself, so the facets come out an even size.
  const onSkin = (a: number, t: number) => {
    const wide = .35 + .65 * Math.min(1, t / .6)
    return { x: Math.cos(a) * width / 2 * wide, y: -t * drop, z: Math.sin(a) * depth / 2 * wide }
  }
  const scatter = (count: number, lean: number, lift: number) => Array.from({ length: count }, () => ({
    ...onSkin(r() * Math.PI * 2, r()),
    gx: (r() - .5) * lean, gy: (r() - .5) * lean, gz: (r() - .5) * lean, h: (r() - .5) * lift
  }))
  const layers = [{ points: scatter(105, .48, .0054), sharp: .0024 }, { points: scatter(380, .26, .0014), sharp: .0017 }]
  const far = new Float64Array(380)
  return (x: number, y: number, z: number) => {
    let total = 0
    for (const { points, sharp } of layers) {
      let sum = 0, weight = 0, nearest = Infinity
      for (let i = 0; i < points.length; i++) {
        const p = points[i], dx = x - p.x, dy = y - p.y, dz = z - p.z
        far[i] = Math.sqrt(dx * dx + dy * dy + dz * dz) // Math.hypot is several times slower
        if (far[i] < nearest) nearest = far[i]
      }
      // A point this much further off than the nearest has no say.
      const reach = nearest + sharp * 7
      for (let i = 0; i < points.length; i++) {
        if (far[i] > reach) continue
        const k = Math.exp((nearest - far[i]) / sharp), p = points[i]
        sum += k * (p.h + p.gx * (x - p.x) + p.gy * (y - p.y) + p.gz * (z - p.z))
        weight += k
      }
      total += sum / weight
    }
    return total
  }
}

// The cut edge round the open mouth, doubled enough to catch the light. It follows the first row of the bag.
export function mouthEdge(bag: T.BufferGeometry) {
  const at = bag.attributes.position, uv = bag.attributes.uv, points: T.Vector3[] = []
  for (let i = 0; uv.getY(i) === 1 && i < at.count; i++) points.push(new T.Vector3().fromBufferAttribute(at, i))
  points.pop() // the last point of the row repeats the first
  const geometry = new T.TubeGeometry(new T.CatmullRomCurve3(points, true), points.length, .0011, 5, true)
  geometry.setAttribute('color', new T.Float32BufferAttribute(new Array(geometry.attributes.position.count * 3).fill(1), 3))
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
    const deep = .0025 + .0065 * bunched * (1 - .5 * Math.max(0, t - .7) / .3)
    at.setXYZ(i, centre.x + s * width * Math.sin(q) + pleat * deep * Math.cos(q), centre.y + .002 * Math.sin(s * 19 + t * 31), centre.z + s * width * Math.cos(q) - pleat * deep * Math.sin(q))
    const shade = 1 + Math.min(0, pleat) * .4
    colours.push(shade, shade * .992, shade * .975)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  return geometry
}
