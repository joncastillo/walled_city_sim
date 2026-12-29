import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { bakedMap } from '../../../materials/pbr/maps'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { grainHeap } from './grain-heap'

const maps = import.meta.glob<string>('./textures/rice-sack-*.webp', { eager: true, query: '?url', import: 'default' })

const WIDE = .148, DEEP = .126, MOUTH = .15
let hessian: T.MeshStandardMaterial | undefined

// The wrap picture carries the cloth's colour and mill stamp, its seam at the back. The weave stands up from a
// small tiling map of its own, so the crisscross holds close up.
function cloth() {
  if (hessian) return hessian
  const weave = canvasMap(128, 128, c => {
    const r = random(61)
    // Round each crossing over the thread below it. Keep the same yarn thickness along a strand.
    const yarn = Array.from({ length: 32 }, () => 2.7 + r() * .8)
    const pixels = c.createImageData(128, 128)
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const col = x >> 3, row = y >> 3
      const warp = (x % 8 - 3.5) / yarn[col], weft = (y % 8 - 3.5) / yarn[16 + row]
      const across = (col + row) % 2 === 0
      const top = across ? weft : warp, below = across ? warp : weft
      const arch = Math.sqrt(Math.max(0, 1 - top * top))
      const rise = Math.max(.38 * (1 - below * below), arch * (1 - .32 * below * below))
      const value = 38 + 170 * rise + r() * 22
      pixels.data.set([value, value, value, 255], 4 * (y * 128 + x))
    }
    c.putImageData(pixels, 0, 0)
  }, false)
  weave.wrapS = weave.wrapT = T.RepeatWrapping
  weave.colorSpace = T.NoColorSpace
  // One tile is sixteen threads, about 5 cm: the cloth is about 1 m round and .45 m high.
  weave.repeat.set(20, 9)
  hessian = new T.MeshStandardMaterial({
    map: bakedMap(maps, 'rice-sack-cloth', true), bumpMap: weave, bumpScale: 1.15,
    roughness: .95, side: T.DoubleSide, vertexColors: true,
  })
  return hessian
}

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const ease = (from: number, to: number, v: number) => { const t = clamp((v - from) / (to - from)); return t * t * (3 - 2 * t) }
// The shortest way round from one angle to another.
const apart = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b))
const bump = (v: number, wide: number) => Math.exp(-((v / wide) ** 2))
// The side seams, a little forward of each side, where a buyer sees them.
const SEAMS = [-.38, Math.PI + .38]

// One sack's own slump: where its creases fall, which side has given way and how its collar hangs.
function shapeOf(height: number, seed: number) {
  const r = random(seed * 977 + 41)
  const creases = Array.from({ length: 7 }, (_, i) => ({ at: (i + .15 + r() * .7) / 7 * Math.PI * 2, lean: (r() - .5) * 5,
    deep: .022 + r() * .045, wide: .07 + r() * .09, from: r() * .45, to: .6 + r() * .4 }))
  const lean = r() * Math.PI * 2, droop = Math.PI * (1.1 + r() * .8), H = height

  // The outline at angle a and height y, as a share of the half width. `loose` is how much it creases there.
  function radius(a: number, y: number, loose: number) {
    const c = Math.cos(a), s = Math.sin(a), h = y / H
    let out = (Math.abs(c) ** 2.7 + Math.abs(s) ** 2.7) ** (-1 / 2.7)
    // The rice has settled to one side.
    out += .055 * Math.cos(a - lean) * bump(h - .26, .24) - .025 * bump(h - .68, .18) * (1 + Math.cos(a - lean * 2))
    for (const f of creases) {
      const d = apart(a, f.at + f.lean * (y - H * .5)), on = ease(f.from - .15, f.from + .1, h) * (1 - ease(f.to - .1, f.to + .15, h))
      out += loose * f.deep * on * (.45 * bump(Math.abs(d) - f.wide * 1.7, f.wide) - bump(d, f.wide * .75))
    }
    // Short diagonal folds run down from the seams into the loaded belly.
    for (const seam of SEAMS) {
      const offset = apart(a, seam) * Math.sign(seam)
      const fold = y - H * (.37 + .07 * Math.sin(seed + seam)) + .062 * offset
      const pinch = bump(offset - .56, .52) * (.007 + .002 * Math.cos(seed + seam))
      out += pinch / WIDE * (.52 * bump(fold + .021, .016) - bump(fold, .012))
    }
    // Cross wrinkles where the weight folds the cloth on to the floor.
    out += .017 * Math.sin(y * 300 + 2.6 * Math.sin(3 * a + seed) + seed) * bump(y - .035, .032) * (.6 + .4 * Math.sin(2 * a + seed * 2))
    // Each side seam is a welt, and its bottom end stands out in a blunt ear.
    for (const seam of SEAMS) out += .018 * bump(apart(a, seam), .045) + .075 * bump(apart(a, seam), .2) * bump(y - .022, .018)
    return out + loose * (.012 * Math.sin(3 * a + seed + 9 * y) + .007 * Math.sin(8 * a - 23 * y + seed * 3))
  }
  // How far the mouth has dropped or lifted at angle a.
  const sag = (a: number) => -.03 * clamp(Math.cos(a - droop)) ** 3 + .007 * Math.sin(2 * a + seed) + .004 * Math.sin(5 * a + seed * 2)
  const point = (a: number, y: number, grow: number, loose: number, roll: number) => {
    const out = grow * (radius(a, y, loose) + roll * (.022 * Math.sin(3 * a + seed * 5) + .013 * Math.sin(7 * a + seed)))
    // The collar was turned down by hand: deeper in some places than others.
    const deeper = roll * ease(0, .03, H - y) * (.009 * Math.sin(2 * a + seed * 3) + .005 * Math.sin(5 * a + seed))
    return new T.Vector3(-Math.cos(a) * WIDE * out, y + sag(a) * ease(.35, 1, y / H) - deeper, -Math.sin(a) * DEEP * out)
  }
  return { radius, sag, point }
}

// A flat shade the shape of the foot: dark where the cloth meets the floor, gone a few centimetres out.
function footShade(foot: (a: number) => T.Vector3, lift: number) {
  const rings = [[.5, .8], [.93, .78], [1.01, .55], [1.065, .20], [1.12, 0]], turns = 48
  const at: number[] = [], shade: number[] = [], index: number[] = []
  rings.forEach(([grow, dark]) => {
    for (let i = 0; i < turns; i++) {
      const p = foot(i / turns * Math.PI * 2)
      at.push(p.x * grow, lift, p.z * grow)
      shade.push(.012, .009, .006, dark)
    }
  })
  for (let row = 0; row < rings.length - 1; row++) for (let i = 0; i < turns; i++) {
    const k = row * turns + i, m = row * turns + (i + 1) % turns
    index.push(k, m + turns, k + turns, k, m, m + turns)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(shade, 4))
  shape.setIndex(index)
  under ??= new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 })
  const mesh = new T.Mesh(shape, under)
  mesh.userData.contact = true
  return mesh
}
let under: T.Material | undefined, twine: T.Material | undefined, fibre: T.Material | undefined

// Whether a grain at x, z, measured from the middle of the sack of this height and seed, would lie under its cloth.
export function riceSackCovers(height: number, seed: number) {
  const shape = shapeOf(height, seed)
  return (x: number, z: number) => Math.hypot(x / WIDE, z / DEEP) < shape.radius(Math.atan2(-z / DEEP, -x / WIDE), .016, .6) * 1.075 + .025
}

// An open jute sack of rice with its collar rolled down. Base at the origin, stamp toward +Z.
export function riceSack(height = .4, seed = 1) {
  const g = new T.Group(), H = height, shape = shapeOf(H, seed)
  const around = tier === 'low' ? 64 : 128, steps = tier === 'low' ? 3 : 5
  // Height, spread, creasing and collar, from the settled foot to the lip and back down the two turns of the roll.
  const keys = [[.001, .93, .2, 0], [.004, 1.025, .3, 0], [.016, 1.075, .6, 0], [.05, 1.085, .8, 0], [H * .3, 1.07, .8, 0],
    [H * .55, 1.0, 1, 0], [H * .75, .965, 1.2, 0], [H - .045, .975, 1, .2], [H - .012, 1.0, .8, .6], [H + .002, 1.04, .6, 1],
    [H - .004, 1.1, .6, 1], [H - .018, 1.128, .5, 1], [H - .028, 1.095, .5, 1], [H - .033, 1.07, .5, 1], [H - .039, 1.115, .6, 1],
    [H - .052, 1.11, .7, 1], [H - .062, 1.065, .8, 1], [H - .055, .985, .8, 1]]
  const LIP = 9
  // A smooth curve through the keys.
  const rows: number[][] = []
  for (let k = 0; k < keys.length - 1; k++) for (let s = 0; s < steps; s++) {
    const t = s / steps, [a, b, c, d] = [Math.max(0, k - 1), k, k + 1, Math.min(keys.length - 1, k + 2)].map(i => keys[i])
    rows.push(b.map((v, i) => .5 * (2 * v + (c[i] - a[i]) * t + (2 * a[i] - 5 * v + 4 * c[i] - d[i]) * t * t + (3 * v - a[i] - 3 * c[i] + d[i]) * t ** 3)))
  }
  rows.push(keys[keys.length - 1])
  const at: number[] = [], uv: number[] = [], tint: number[] = [], index: number[] = []
  const soil = new T.Color(), dirt = new T.Color('#58472f'), meal = new T.Color(1.16, 1.15, 1.12), r = random(seed * 53 + 9)
  const blots = Array.from({ length: 9 }, () => ({ a: r() * Math.PI * 2, y: r() * r() * H * .8, wide: .12 + r() * .3, tall: .012 + r() * .04, dark: .14 + r() * .28 }))
  // Follow the turn of the hem without stretching a strip of the stamp over the shorter lip.
  const lip = LIP * steps
  const rollLength = [0]
  for (let row = lip + 1; row < rows.length; row++) {
    const [y, spread] = rows[row], [py, previous] = rows[row - 1]
    rollLength.push(rollLength[row - lip - 1] + Math.hypot(y - py, WIDE * (spread - previous)))
  }
  rows.forEach(([y, grow, loose, roll], row) => {
    const over = row > LIP * steps
    for (let i = 0; i <= around; i++) {
      // Angle runs from the back seam, so the stamp at u = .5 faces +Z and reads the right way.
      const a = Math.PI / 2 + (i % around) / around * Math.PI * 2
      const p = shape.point(a, y, grow, loose, roll)
      at.push(p.x, p.y, p.z)
      // The roll lies over the outside; it takes its cloth from the plain strip at the top of the picture.
      const v = over ? 1 - .176 * rollLength[row - lip] / rollLength[rollLength.length - 1] : y / keys[LIP][0]
      uv.push(1 - i / around, .99 * v)
      // Floor dirt climbing the foot, a tide mark from mopping, rubbed blots, shaded creases and rice meal on the lip.
      soil.setScalar(1).lerp(dirt, .95 * (1 - ease(.012, .11 + .028 * Math.sin(5 * a + seed) + .014 * Math.sin(13 * a), y)))
      soil.multiplyScalar(1 - .24 * bump(y - .1 - .012 * Math.sin(3 * a + seed) - .005 * Math.sin(11 * a), .006))
      for (const b of blots) soil.lerp(dirt, b.dark * bump(apart(a, b.a), b.wide) * bump(y - b.y, b.tall))
      if (!over) soil.multiplyScalar(1 + Math.min(.12, Math.max(-.32, (shape.radius(a, y, loose) - shape.radius(a, y, 0)) * 6)))
      // Shade caught under the collar and in the fold between its turns.
      if (!over) soil.multiplyScalar(1 - .35 * bump(y - (H - .064), .012))
      else soil.lerp(meal, .5 * bump(y - H, .018)).multiplyScalar(1 - .3 * bump(y - (H - .032), .004))
      tint.push(soil.r, soil.g, soil.b)
    }
  })
  for (let row = 0; row < rows.length - 1; row++) for (let i = 0; i < around; i++) {
    const k = row * (around + 1) + i, n = k + around + 1
    index.push(k, n, n + 1, k, n + 1, k + 1)
  }
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  body.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  body.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  body.setIndex(index)
  body.computeVertexNormals()
  // The first and last points of each row share a place: give them one normal, so no line shows.
  const normal = body.attributes.normal, one = new T.Vector3()
  for (let row = 0; row < rows.length; row++) {
    const a = row * (around + 1), b = a + around
    one.fromBufferAttribute(normal, a).add(new T.Vector3().fromBufferAttribute(normal, b)).normalize()
    normal.setXYZ(a, one.x, one.y, one.z)
    normal.setXYZ(b, one.x, one.y, one.z)
  }
  g.add(new T.Mesh(body, cloth()))

  // A place on the cloth, `lift` proud of it: `turn` is the angle and `key` counts along the keys above.
  const on = (turn: number, key: number, lift: number) => {
    const u = ((turn - Math.PI / 2) / (Math.PI * 2) % 1 + 1) % 1 * around, v = Math.min(rows.length - 1.001, key * steps)
    const i = Math.floor(u), j = Math.floor(v), place = new T.Vector3(), out = new T.Vector3()
    for (const [dj, wj] of [[0, 1 - (v - j)], [1, v - j]]) for (const [di, wi] of [[0, 1 - (u - i)], [1, u - i]]) {
      const k = (j + dj) * (around + 1) + i + di
      place.addScaledVector(one.fromBufferAttribute(body.attributes.position, k), wi * wj)
      out.addScaledVector(one.fromBufferAttribute(normal, k), wi * wj)
    }
    return place.addScaledVector(out.normalize(), lift)
  }
  // Twine: the overcast stitches down each side seam and round the hem, and a loose end where the mouth was cut open.
  twine ??= new T.MeshStandardMaterial({ color: '#b39a6a', roughness: .9 })
  const threads: T.BufferGeometry[] = []
  const thread = (points: T.Vector3[], thick = .0011) =>
    threads.push(new T.TubeGeometry(points.length > 2 ? new T.CatmullRomCurve3(points) : new T.LineCurve3(points[0], points[1]), points.length > 2 ? 16 : 1, thick, 4))
  for (const seam of SEAMS) for (let key = 1.6; key < 7.6; ) {
    // Longer keys are stitched in more steps, so the stitches stay about a centimetre apart.
    const k = Math.floor(key), step = .011 / Math.max(.011, Math.abs(keys[k + 1][0] - keys[k][0]))
    thread([on(seam - .03, key, .0007), on(seam, key + step * .35, .0024), on(seam + .03, key + step * .7, .0007)])
    key += step
  }
  for (let i = 0; i < 62; i++) {
    const a = i / 62 * Math.PI * 2 + (r() - .5) * .03
    thread([on(a, 15.1 + r() * .2, .001), on(a + .045, 16, .0016)], .0011)
  }
  const end = on(SEAMS[0], 11, .002), away = new T.Vector3(end.x, 0, end.z).normalize()
  thread([end, end.clone().addScaledVector(away, .013).setY(end.y - .016), end.clone().addScaledVector(away, .012).setY(end.y - .055),
    end.clone().addScaledVector(away, .019).setY(end.y - .092)], .0012)
  g.add(new T.Mesh(mergeGeometries(threads), twine))
  threads.forEach(t => t.dispose())
  // Stray jute fibres, which break the hard outline of the cloth.
  if (tier !== 'low') {
    const hairs: number[] = []
    for (let i = 0; i < 900; i++) {
      const a = r() * Math.PI * 2, key = i % 3 ? 8.5 + r() * 8 : 2.6 + r() * 5.4
      const root = on(a, key, 0), out = on(a, key, .002 + r() * .0045).sub(root)
      const tip = root.clone().add(out).add(new T.Vector3(r() - .5, r() - .5, r() - .5).multiplyScalar(.007))
      const side = new T.Vector3(r() - .5, r() - .5, r() - .5).normalize().multiplyScalar(.00035)
      hairs.push(...root.clone().add(side).toArray(), ...root.clone().sub(side).toArray(), ...tip.toArray())
    }
    const fuzz = new T.BufferGeometry()
    fuzz.setAttribute('position', new T.Float32BufferAttribute(hairs, 3))
    fuzz.computeVertexNormals()
    fibre ??= new T.MeshStandardMaterial({ color: '#b99a66', roughness: 1, side: T.DoubleSide })
    g.add(new T.Mesh(fuzz, fibre))
  }
  // The rice fills the mouth right out to the cloth, creases and all.
  const level = H - .016
  const rice = grainHeap('long', MOUTH, seed + 3, (x, z) => {
    const d = Math.hypot(x, z) / MOUTH
    if (!d) return [0, 0]
    // The outline's angle runs the other way round from the heap's.
    const a = Math.atan2(-z, -x), out = d * .988 * shape.radius(a, level, .9)
    return [-Math.cos(a) * WIDE * out, -Math.sin(a) * DEEP * out]
  })
  rice.position.y = level
  // Its edge follows the sag of the mouth.
  for (const part of rice.children as T.Mesh[]) {
    const p = part.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / WIDE, z = p.getZ(i) / DEEP, a = Math.atan2(-z, -x)
      const edge = clamp(Math.hypot(x, z) / shape.radius(a, level, .9))
      p.setY(i, p.getY(i) + shape.sag(a) * edge ** 2)
    }
    part.geometry.computeVertexNormals()
  }
  g.add(rice)
  g.add(footShade(a => shape.point(a, .018, 1.045, .5, 0), .00035 + seed % 4 * .00005))
  return g
}

// Long grain spilt on a floor at y 0: each drift is [x, z, half width, half depth, grains], thick in the middle and
// thinning out. `clear` says where grain can lie, so none goes inside a sack, a barrel or a wall.
export function spiltRice(drifts: number[][], clear: (x: number, z: number) => boolean, seed = 1) {
  const r = random(seed * 613 + 5), at: number[] = [], shade: number[] = [], index: number[] = []
  const tones = ['#ece2c4', '#e2d5b2', '#f3ead0', '#c9b98e'].map(c => new T.Color(c))
  // Keep a small rectangle round each grain, including across neighbouring drifts.
  const placed: T.Box2[] = []
  const bounds = new T.Box2()
  const sides = tier === 'low' ? 4 : 6
  for (const [cx, cz, wide, deep, count] of drifts) for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, d = r() ** .85, x = cx + Math.cos(a) * d * wide, z = cz + Math.sin(a) * d * deep
    if (!clear(x, z)) continue
    const yaw = r() * Math.PI, c = Math.cos(yaw), s = Math.sin(yaw)
    const half = .0034 + .0006 * r(), width = .00095 + .0002 * r()
    const dx = Math.abs(c) * half + Math.abs(s) * width, dz = Math.abs(s) * half + Math.abs(c) * width
    bounds.min.set(x - dx, z - dz)
    bounds.max.set(x + dx, z + dz)
    if (placed.some(box => box.intersectsBox(bounds))) continue
    if (![x - dx, x + dx].every(px => clear(px, z - dz) && clear(px, z + dz))) continue
    placed.push(bounds.clone())

    // Two rounded shoulders and a slightly narrower germ end. Both rest just above the contact shade.
    const tone = tones[Math.floor(r() * tones.length)], base = at.length / 3
    const vertex = (along: number, up: number, across: number, tint: number) => {
      at.push(x + c * along - s * across, .0006 + width + up, z + s * along + c * across)
      shade.push(tone.r * tint, tone.g * tint, tone.b * tint)
    }
    vertex(-half, 0, 0, .76)
    vertex(half, 0, 0, 1)
    for (const end of [-1, 1]) for (let j = 0; j < sides; j++) {
      const angle = j * 2 * Math.PI / sides, up = Math.cos(angle)
      vertex(end * half * .61, width * up, width * Math.sin(angle) * (end < 0 ? .89 : 1), .76 + .24 * up)
    }
    for (let j = 0; j < sides; j++) {
      const k = base + 2 + j, n = base + 2 + (j + 1) % sides
      index.push(base, n, k, k, n, n + sides, k, n + sides, k + sides, base + 1, k + sides, n + sides)
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  shape.setIndex(index)
  shape.computeVertexNormals()
  spilt ??= new T.MeshStandardMaterial({ vertexColors: true, roughness: .45 })
  const mesh = new T.Mesh(shape, spilt)
  mesh.raycast = () => {}
  return mesh
}
let spilt: T.Material | undefined
