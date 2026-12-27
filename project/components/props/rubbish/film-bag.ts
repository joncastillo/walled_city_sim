import * as T from 'three'
import { random } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { fbm, lampSmears, noise } from '../ground'

// Thin polythene carrier bags, filled and knotted or burst. A bag is one radius for every direction from its
// middle: sagging weight, the corners of what is inside, pleats drawn up to the neck and sharp creases.
// Because the same radius tests whether a point is inside, a later bag flattens against an earlier one
// instead of passing through it. Metres. r() gives 0 to 1.

export type Obstacle = (p: T.Vector3) => boolean
export type BagShape = {
  at: T.Vector3 // middle of the bag
  half: [number, number, number] // half width, half height, half depth
  turn: T.Euler
  tint: string
  inside: string // colour of the contents where the film is stretched thin
  tied: boolean // knotted, or burst with its mouth fallen in
  floor: number // height of the ground it lies on
  dropped?: boolean // let down from `at` until it rests on the bags under it
  bare?: boolean // another bag will lie over its neck, so no knot stands there
}

type Rand = () => number
const smooth = T.MathUtils.smoothstep

// Crinkles finer than the mesh can carry, as a normal map worked from a height field.
let crinkles: T.Texture | undefined
function crinkle() {
  return crinkles ??= (() => {
    const size = lightGraphics ? 128 : 512, scale = size / 512
    const map = canvasMap(size, size, c => {
      // Short straight folds, raised or sunk, wrapping at the edges so the map repeats; then a fine grain.
      const high = new Float32Array(size * size), r = random(617)
      const wrap = (v: number) => ((v % size) + size) % size
      for (let n = 0; n < 150; n++) {
        const x = r() * 512 * scale, y = r() * 512 * scale, a = r() * Math.PI
        const half = (12 + r() * r() * 80) * scale, wide = (2 + r() * r() * 13) * scale, rise = (r() - .45) * wide * .5
        const ux = Math.cos(a), uy = Math.sin(a), reach = Math.ceil(half + wide)
        for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) {
          const along = Math.abs(i * ux + j * uy) / half, off = Math.abs(j * ux - i * uy) / wide
          if (along < 1 && off < 1) high[wrap(Math.round(y) + j) * size + wrap(Math.round(x) + i)] += rise * (1 - off) * (1 - along * along)
        }
      }
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) high[y * size + x] += noise(x / scale / 5, y / scale / 5) * .18 * scale
      const img = c.createImageData(size, size), n = new T.Vector3()
      const get = (x: number, y: number) => high[((y + size) % size) * size + (x + size) % size]
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        n.set(get(x - 1, y) - get(x + 1, y), get(x, y + 1) - get(x, y - 1), 1).normalize()
        img.data.set([n.x * 127.5 + 127.5, n.y * 127.5 + 127.5, n.z * 127.5 + 127.5, 255], (y * size + x) * 4)
      }
      c.putImageData(img, 0, 0)
    })
    map.colorSpace = T.NoColorSpace
    return map
  })()
}

let films: [T.MeshStandardMaterial, T.MeshStandardMaterial] | undefined
// [the filled body, the single loose layer of handles]
function film() {
  if (films) return films
  const body = new T.MeshStandardMaterial({ vertexColors: true, roughness: .27, metalness: .04, normalMap: crinkle(),
    normalScale: new T.Vector2(.7, .7), envMap: lampSmears(), envMapIntensity: .6, emissive: '#171715' })
  const loose = body.clone()
  loose.side = T.DoubleSide
  loose.transparent = true
  loose.opacity = .66
  loose.depthWrite = false
  return films = [body, loose]
}

function radius(shape: BagShape, r: Rand) {
  const neck = shape.bare ? 0 : .34
  const [a, b, c] = shape.half, seed = r() * 40, pleats = 9 + Math.floor(r() * 5)
  // Boxes, tins and stalks inside push the film out in a few places.
  const corners = Array.from({ length: 6 }, () => ({
    dir: new T.Vector3(r() - .5, r() * .7 - .3, r() - .5).normalize(), push: .1 + r() * .22, tight: 9 + r() * 22 }))
  // Film creases in short straight lines, each a narrow fold lying in its own patch.
  const unit = () => new T.Vector3(r() - .5, r() - .5, r() - .5).normalize()
  const folds = Array.from({ length: 34 }, () => {
    const middle = unit()
    return { middle, across: unit().cross(middle).normalize(), deep: (r() - .35) * .085, thin: .035 + r() * .07, short: 4 + r() * 9 }
  })
  return (d: T.Vector3) => {
    let far = 1 / Math.hypot(d.x / a, d.y / b, d.z / c)
    const around = Math.atan2(d.z, d.x), tip = Math.acos(T.MathUtils.clamp(d.y, -1, 1))
    // Noise on the direction itself, so there is no seam round the back.
    const u = d.x * 2.1 + d.y * .9 + seed, v = d.z * 2.1 - d.y * .7
    let grow = 1 + (fbm(u, v) - .5) * .34
    for (const k of corners) grow += k.push * Math.exp((d.dot(k.dir) - 1) * k.tight)
    for (const f of folds) {
      const off = Math.abs(d.dot(f.across) - f.middle.dot(f.across)) / f.thin
      if (off < 1) grow += f.deep * (1 - off) * Math.exp((d.dot(f.middle) - 1) * f.short)
    }
    const gathered = smooth(d.y, .05, .9)
    grow += gathered * (Math.abs(Math.sin(around * pleats / 2 + noise(u * 2, v * 2) * 4.5)) - .65) * .12
    // Weight spreads the foot.
    grow += smooth(-d.y, -.1, .5) * .12
    far *= grow
    if (shape.tied) far += b * neck * Math.exp(-((tip / .3) ** 2))
    else {
      far *= 1 - .62 * (1 - smooth(tip, .25, .85))
      far += b * .34 * Math.exp(-(((tip - .82) / .14) ** 2)) * noise(d.x * 5 + seed, d.z * 5)
    }
    return far
  }
}

function paint(geometry: T.BufferGeometry, tone: (p: T.Vector3, i: number) => T.Color) {
  const at = geometry.attributes.position, colour: number[] = [], p = new T.Vector3()
  for (let i = 0; i < at.count; i++) colour.push(...tone(p.fromBufferAttribute(at, i), i).toArray())
  geometry.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  return geometry
}

// Sphere copies meet down one side and at both ends; give those copies one normal so no hard line shows.
function weld(geometry: T.BufferGeometry, wide: number, high: number) {
  geometry.computeVertexNormals()
  const n = geometry.attributes.normal, sum = new T.Vector3(), one = new T.Vector3()
  const share = (list: number[]) => {
    sum.set(0, 0, 0)
    for (const i of list) sum.add(one.fromBufferAttribute(n, i))
    sum.normalize()
    for (const i of list) n.setXYZ(i, sum.x, sum.y, sum.z)
  }
  for (let y = 1; y < high; y++) share([y * (wide + 1), y * (wide + 1) + wide])
  for (const y of [0, high]) share(Array.from({ length: wide + 1 }, (_, x) => y * (wide + 1) + x))
}

// A flat strip of film along a curve, rumpled, for the two handles left standing above the knot.
function handle(points: T.Vector3[], wide: number, seed: number) {
  const curve = new T.CatmullRomCurve3(points), geometry = new T.PlaneGeometry(1, 1, 3, 14)
  const at = geometry.attributes.position, p = new T.Vector3(), side = new T.Vector3()
  for (let i = 0; i < at.count; i++) {
    const across = at.getX(i), along = at.getY(i) + .5
    curve.getPoint(along, p)
    side.copy(curve.getTangent(along)).cross(new T.Vector3(.2, .3, 1)).normalize()
    const ripple = (noise(along * 9 + seed, across * 5) - .5) * wide * .8
    p.addScaledVector(side, across * wide * (.55 + .7 * noise(along * 5, seed))).z += ripple
    at.setXYZ(i, p.x, p.y, p.z)
  }
  geometry.computeVertexNormals()
  return geometry
}

// Adds one bag to `g` and returns the space it fills, for later bags to rest against.
export function filmBag(g: T.Group, shape: BagShape, others: Obstacle[], r: Rand): Obstacle {
  const [body, loose] = film()
  const far = radius(shape, r), turn = new T.Quaternion().setFromEuler(shape.turn), back = turn.clone().invert()
  const [wide, high] = lightGraphics ? [28, 20] : [72, 50]
  const geometry = new T.SphereGeometry(1, wide, high), at = geometry.attributes.position, uv = geometry.attributes.uv
  const d = new T.Vector3(), p = new T.Vector3(), q = new T.Vector3(), thin: number[] = []
  const free = (x: T.Vector3) => !others.some(o => o(x))
  if (shape.dropped) {
    // Lower it until a fair part of its underside presses on something.
    const under = Array.from({ length: 40 }, (_, i) => {
      const a = i * 2.4, down = -.35 - .65 * (i / 40)
      d.set(Math.cos(a) * Math.sqrt(1 - down * down), down, Math.sin(a) * Math.sqrt(1 - down * down))
      return d.clone().multiplyScalar(far(d)).applyQuaternion(turn)
    })
    while (shape.at.y > shape.floor + shape.half[1] && under.filter(u => !free(q.copy(u).add(shape.at))).length < 15) shape.at.y -= .008
    // And let its weight settle a little into them.
    shape.at.y -= .022
  }
  // The neck of a tied bag sags to one side under the knot.
  const lean = new T.Vector2(r() - .5, r() - .5).multiplyScalar(shape.tied && !shape.bare ? shape.half[1] * 1.3 : 0)
  const bend = (x: T.Vector3, height: number) => {
    const over = smooth(height, .72, 1) ** 2
    x.x += lean.x * over
    x.z += lean.y * over
    x.y -= lean.length() * over * .35
    return x
  }
  for (let i = 0; i < at.count; i++) {
    d.fromBufferAttribute(at, i).normalize()
    const reach = far(d)
    thin.push(reach * Math.hypot(d.x / shape.half[0], d.y / shape.half[1], d.z / shape.half[2]))
    bend(p.copy(d).multiplyScalar(reach), d.y).applyQuaternion(turn).add(shape.at)
    // Where it would enter a neighbour, draw it back toward its own middle until it only touches.
    if (!free(p)) {
      let t = 1
      while (t > .08 && !free(q.lerpVectors(shape.at, p, t))) t -= .04
      // Close in on the exact point of contact, so the pressed edge is smooth and not stepped.
      for (let lo = t, hi = t + .04, n = 0; n < 6; n++) {
        const mid = (lo + hi) / 2
        if (free(q.lerpVectors(shape.at, p, mid))) lo = t = mid
        else hi = mid
      }
      p.lerpVectors(shape.at, p, t)
    }
    // Flat on the road, and stopped by the face of the low kerb (z .3); above the kerb it may bulge over.
    p.y = Math.max(shape.floor, p.y)
    if (p.y < .046) p.z = Math.min(p.z, .294)
    at.setXYZ(i, p.x, p.y, p.z)
    uv.setXY(i, uv.getX(i) * 2, uv.getY(i))
  }
  weld(geometry, wide, high)
  const base = new T.Color(shape.tint), stuff = new T.Color(shape.inside), mud = new T.Color('#6a5c44'), c = new T.Color()
  const stain = r() * 30
  paint(geometry, (v, i) => {
    // Contents show through where the film is pulled tight; creases hold several layers and stay pale.
    const through = smooth(thin[i], 1.02, 1.22) * .55 + smooth(fbm(v.x * 13 + stain, v.z * 13 + v.y * 9), .5, .68) * .45
    c.copy(base).lerp(stuff, through)
    c.multiplyScalar(.9 + .1 * smooth(thin[i], .82, 1.05))
    // Splash and gutter water up the foot, with an uneven tide line.
    const wet = 1 - smooth(v.y - shape.floor, .012, .04 + .07 * noise(v.x * 17 + stain, v.z * 17))
    // Road grime smeared on in patches higher up.
    const smear = smooth(fbm(v.x * 24 + v.y * 31, v.z * 24 - stain), .6, .78) * (1 - smooth(v.y, .08, .3))
    return c.lerp(mud, Math.min(.8, wet * .72 + smear * .5))
  })
  g.add(new T.Mesh(geometry, body))

  const inside: Obstacle = x => {
    q.copy(x).sub(shape.at)
    const length = q.length()
    if (length > Math.max(...shape.half) * 2.2) return false
    return length < far(q.divideScalar(length || 1).applyQuaternion(back)) + .006
  }
  const up = new T.Vector3(0, 1, 0)
  const top = bend(up.clone().multiplyScalar(far(up)), 1).applyQuaternion(turn).add(shape.at)
  // No knot where a neighbour already lies over the neck.
  if (!shape.tied || shape.bare || !free(top)) return inside

  const knot = new T.Group(), pale = base.clone().multiplyScalar(.96)
  knot.position.copy(top).y -= .008
  knot.rotation.set(lean.y * 7, 0, -lean.x * 7)
  knot.rotateY(r() * 6.3)
  const twist = new T.CylinderGeometry(.01, .022, .034, 28, 6, true), v = twist.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i), y = v.getY(i), z = v.getZ(i), pleat = 1 + .3 * Math.sin(Math.atan2(z, x) * 7 + y * 190)
    v.setXYZ(i, x * pleat, y, z * pleat)
  }
  twist.computeVertexNormals()
  const lump = new T.TorusKnotGeometry(.01, .0062, 48, 8, 2, 3).rotateX(Math.PI / 2).translate(0, .022, 0)
  for (const part of [twist, lump]) knot.add(new T.Mesh(paint(part, () => pale), body))
  g.add(knot)
  // The handles of a vest carrier, pulled through the knot: one stands, one has flopped over.
  knot.updateMatrixWorld()
  const taken: T.Vector3[] = []
  for (const s of [-1, 1]) {
    const long = .035 + r() * .03, drop = s < 0 ? .55 : -.1
    const strip = handle([new T.Vector3(s * .006, .026, 0), new T.Vector3(s * long * .55, .03 + long * (1 - drop * .5), r() * .012),
      new T.Vector3(s * long * 1.25, .032 + long * (1 - drop * 1.4), r() * .02 - .01)], .022 + r() * .014, r() * 20)
    // A handle that would run into a neighbour is left folded inside the knot.
    const points = strip.attributes.position
    const spots = Array.from({ length: points.count }, (_, i) => new T.Vector3().fromBufferAttribute(points, i).applyMatrix4(knot.matrix))
    if (!spots.every(free)) continue
    taken.push(...spots)
    knot.add(new T.Mesh(paint(strip, () => pale), loose))
  }
  return x => inside(x) || x.distanceTo(top) < .045 || taken.some(spot => x.distanceTo(spot) < .012)
}
