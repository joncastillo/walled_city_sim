import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { scrap } from '../ground'
import { contact } from './contact'
import { fbm, noise } from './noise'

// A roof water tank: hand-laid cement render with damp runs under a cast cap, fallen away in one place to show
// the brickwork, a rusty bolted lid on its curb,
// beans drying on sacking, litter, a coil of blue cord, and galvanised pipes with a valve and an overflow. Metres,
// origin on the deck under the middle, front toward +Z. No pipe, cord or line passes through another part.

const WIDE = 1.9, DEEP = 1.05, HIGH = .55, LIP = .07
// The four walls are one picture, unwrapped from the front left corner: front, right, back, left.
const ROUND = 2 * (WIDE + DEEP), OVERFLOW = .6, OUTLET_Y = .4

const smooth = T.MathUtils.smoothstep

// Where the pipes run over the top, and where iron stands on it, as [x, z] (and the rust's reach).
const PIPES_ON_TOP = [
  [[-.98, -.14], [-.25, -.14], [.02, .4], [.3, .4], [.3, .56]],
  [[-.62, .56], [-.62, -.43], [.14, -.38]],
]
const RUST_FEET = [
  [-.93, .2, .05], [.93, .3, .05], [.02, .4, .075], [.3, .4, .05], [-.25, -.14, .05], [.14, -.38, .055],
  [-.45, -.11, .045], [.72, -.06, .06], [.25, -.06, .05], [.71, -.4, .04],
]

// Where the render has fallen from the front wall, in the tank's metres. Under 1 is inside its ragged edge.
const SPALL = { x: -.22, y: .2, wide: .17, high: .095, deep: .034 }
const spalled = (x: number, y: number) => Math.hypot((x - SPALL.x) / SPALL.wide, (y - SPALL.y) / SPALL.high)
  + (noise(x * 14 + 2, y * 14) - .5) * .55 + (noise(x * 37, y * 37 + 5) - .5) * .22

type Press = (draw: (height: CanvasRenderingContext2D) => void) => void

// Colour and height from one function of canvas pixels, then strokes drawn over both: 'press' keeps a stroke
// for the height picture.
function skinMaps(w: number, h: number, at: (i: number, j: number) => [number[], number, number?],
  over: (colour: CanvasRenderingContext2D, press: Press) => void) {
  // Three reads bump from red and roughness from green. Keep both in the same linear texture.
  let varied = false
  const colour = new ImageData(w, h), relief = new ImageData(w, h)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const [c, high, rough] = at(i, j), o = (j * w + i) * 4
    if (rough !== undefined) varied = true
    colour.data.set([c[0], c[1], c[2], 255], o)
    relief.data.set([high, rough === undefined ? high : rough * 255, high, 255], o)
  }
  const strokes: Parameters<Press>[0][] = []
  const map = canvasMap(w, h, c => { c.putImageData(colour, 0, 0); over(c, draw => strokes.push(draw)) })
  const height = canvasMap(w, h, c => { c.putImageData(relief, 0, 0); for (const draw of strokes) draw(c) })
  height.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap: height, bumpScale: 2,
    roughnessMap: varied ? height : null, roughness: varied ? 1 : .92 })
}

// A hairline that wanders and forks, cut into the height as well.
function crack(colour: CanvasRenderingContext2D, press: Press, r: () => number, x: number, y: number, way: number, steps: number) {
  for (let s = 0; s < steps; s++) {
    const nx = x + Math.cos(way) * 7, ny = y + Math.sin(way) * 7
    const fromX = x, fromY = y, thin = 1 - s / steps * .6
    const cut = (c: CanvasRenderingContext2D, ink: string, thick: number) => {
      c.strokeStyle = ink; c.lineWidth = thick * thin
      c.beginPath(); c.moveTo(fromX, fromY); c.lineTo(nx, ny); c.stroke()
    }
    cut(colour, 'rgba(38,33,24,.6)', 1.3)
    press(c => cut(c, 'rgba(20,20,20,.8)', 1.8))
    x = nx; y = ny; way += (r() - .5) * 1.1
    if (r() < .04) crack(colour, press, r, x, y, way + (r() < .5 ? 1 : -1), Math.floor((steps - s) / 2))
  }
}

// Old cement render on the walls: patched coats, damp soaking down from under the cap and up from the deck,
// runs where the tank has overflowed, and white salt at their edges.
function walls(seed: number) {
  const w = 2048, h = 224, r = random(seed), per = w / ROUND
  return skinMaps(w, h, (i, j) => {
    const x = i / per, y = (h - 1 - j) / (h - 1) * HIGH, speck = noise(x * 190, y * 190) - .5, sand = noise(x * 75 + 4, y * 75) - .5
    const coat = smooth(fbm(x * 1.6 + seed % 17, y * 3.1), .47, .53)
    const k = .9 + fbm(x * 5, y * 5 + 3) * .22 + speck * .14 + sand * .1
    const top = smooth(y + (fbm(x * 9, y * 4) - .5) * .28, HIGH - .2, HIGH)
    const foot = 1 - smooth(y - (fbm(x * 6 + 5, y * 6) - .5) * .22, .02, .15)
    const patch = smooth(fbm(x * 2.6 + 11, y * 4.2 + 2), .58, .72)
    const moss = foot * smooth(noise(x * 38, y * 38), .45, .75) * smooth(noise(x * 2.7 + 3, 7), .3, .7)
    // Arcs left by the float, which a low sun picks out.
    const sweep = noise(x * 9 + y * 15, y * 34 - x * 12) - .5
    // Water follows a narrow track below the socket, spreading as it reaches the damp foot.
    const drop = OUTLET_Y - y
    const drift = (noise(y * 19, 4) - .5) * .017 + .012 * Math.sin(drop * 15)
    const across = Math.abs(x - WIDE / 2 - OVERFLOW + drift)
    const trail = smooth(drop, 0, .025) * (1 - smooth(across, .004, .033 + foot * .032 + sand * .019))
    const rust = trail * (1 - smooth(across, .001, .012 + sand * .01)) * (.35 + .65 * noise(x * 92, y * 30))
    const damp = Math.min(1, trail + foot * .56 + top * .28)
    const c = [164, 156, 138].map((v, n) => {
      let t = v + ([180, 174, 160][n] - v) * coat
      t += ([98, 92, 76][n] - t) * Math.min(1, top * .75 + patch * .55 + foot * .8)
      t += ([64, 76, 40][n] - t) * moss * .7
      t += ([80, 83, 46][n] - t) * trail * (.6 + sand * .35)
      t += ([132, 71, 32][n] - t) * rust
      return t * (k + sweep * .05 - trail * .16)
    })
    return [c, 128 + speck * 50 + sand * 60 + coat * 14 + (fbm(x * 14, y * 14) - .5) * 40 + sweep * 34, .94 - damp * .39 + sand * .05]
  }, (c, press) => {
    // Runs cluster under a few leaking spots on the rim; each is soft edged and fades downward.
    const run = (x: number, wide: number, long: number, dark: number, tone = '46,42,28') => {
      for (let s = 0; s < 5; s++) {
        const half = wide * (1 - s * .17) / 2, fall = c.createLinearGradient(0, 0, 0, long)
        fall.addColorStop(0, `rgba(${tone},${dark / 4})`); fall.addColorStop(.7, `rgba(${tone},${dark / 7})`); fall.addColorStop(1, `rgba(${tone},0)`)
        c.fillStyle = fall
        c.beginPath(); c.moveTo(x - half, 0)
        for (let y = 0; y <= long; y += 8) c.lineTo(x - half * (1 - y / long * .6) + (noise(x, y * .06) - .5) * 6, y)
        for (let y = long; y >= 0; y -= 8) c.lineTo(x + half * (1 - y / long * .6) + (noise(x + 9, y * .06) - .5) * 6, y)
        c.fill()
      }
    }
    for (let spot = 0; spot < 11; spot++) {
      const mid = r() * w
      for (let i = 0; i < 9; i++) run(mid + (r() - .5) * 130, 3 + r() * r() * 26, 24 + r() * r() * h * .95, .3 + r() * .6)
      run(mid + (r() - .5) * 90, 2 + r() * 4, 30 + r() * 90, .5, '214,208,190')
    }
    for (let i = 0; i < 7; i++) crack(c, press, r, r() * w, r() < .6 ? 0 : h, r() < .5 ? 1.3 : 1.8, 8 + Math.floor(r() * 18))
    for (const [dx, dy, way, steps] of [[-.8, .5, -2.6, 9], [.9, .3, -.5, 12], [.3, -.8, 1.4, 7]])
      crack(c, press, r, (SPALL.x + dx * SPALL.wide + WIDE / 2) * per, h * (1 - (SPALL.y + dy * SPALL.high) / HIGH), way, steps)
    // Pits where the sand coat has dropped out: small ragged holes, each lit along its lower lip.
    for (let i = 0; i < 240; i++) {
      const x = r() * w, y = r() * h, size = .6 + r() ** 5 * 5.5
      const corners = Array.from({ length: 7 }, (_, k) => {
        const a = k / 7 * 6.3, far = size * (.35 + r())
        return [x + Math.cos(a) * far, y + Math.sin(a) * far * .7]
      })
      const hole = (on: CanvasRenderingContext2D, ink: string, down = 0) => {
        on.fillStyle = ink; on.beginPath()
        for (const [px, py] of corners) on.lineTo(px, py + down)
        on.fill()
      }
      hole(c, 'rgba(208,200,180,.4)', 1.4)
      hole(c, 'rgba(62,54,40,.55)')
      press(on => hole(on, 'rgba(40,40,40,.65)'))
    }
  })
}

// Soft dirt drawn into the top's picture, at places given in the tank's own metres.
function halo(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, ink: string, dark: number) {
  c.save(); c.translate(x, y); c.scale(rx, ry)
  const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  fade.addColorStop(0, `rgba(${ink},${dark})`); fade.addColorStop(.55, `rgba(${ink},${dark * .5})`); fade.addColorStop(1, `rgba(${ink},0)`)
  c.fillStyle = fade; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill()
  c.restore()
}

// The cast top: trowelled pale cement, dirty water stains with tide rings, grit and lichen.
function capTop(seed: number) {
  const w = 1024, h = 576, r = random(seed), per = w / (WIDE + LIP)
  return skinMaps(w, h, (i, j) => {
    const x = i / per, z = j / per, speck = noise(x * 170, z * 170) - .5, trowel = noise(x * 6 + z * 3, z * 38 - x * 9) - .5
    // Read on bent axes and broken finely, so that the stains keep no round edge.
    const bx = x + (fbm(x * 7, z * 7) - .5) * .3, bz = z + (fbm(x * 7 + 5, z * 7 + 2) - .5) * .3
    const wet = fbm(bx * 2.4 + seed % 13, bz * 2.4) + (noise(x * 17, z * 17) - .5) * .1 + (fbm(x * 31, z * 31) - .5) * .16
    const stain = smooth(wet, .49, .68), tide = smooth(wet, .46, .5) * (1 - smooth(wet, .5, .55))
    const edge = 1 - smooth(Math.min(x, WIDE + LIP - x, z, DEEP + LIP - z) + (fbm(x * 11, z * 11) - .5) * .12, 0, .11)
    const k = .9 + fbm(x * 9, z * 9) * .2 + speck * .16 + trowel * .07
    const c = [168, 161, 144].map((v, n) => {
      let t = v + ([102, 96, 80][n] - v) * Math.min(1, stain * .8 + edge * .6)
      return (t - tide * [20, 26, 34][n]) * k
    })
    return [c, 128 + speck * 56 + trowel * 34 - stain * 8, .93 - stain * .3 + speck * .06]
  }, (c, press) => {
    for (let i = 0; i < 4; i++) crack(c, press, r, r() * w, r() < .5 ? 0 : h, r() * 6.3, 14 + Math.floor(r() * 26))
    for (let i = 0; i < 900; i++) {
      c.fillStyle = ['rgba(40,36,28,.55)', 'rgba(214,208,192,.4)', 'rgba(150,148,104,.35)'][i % 3]
      c.beginPath(); c.arc(r() * w, r() * h, .4 + r() ** 5 * 3.5, 0, 7); c.fill()
    }
    const px = (x: number) => (x / (WIDE + LIP) + .5) * w, pz = (z: number) => (z / (DEEP + LIP) + .5) * h
    // The shade and held damp under each pipe run, which no light on the roof reaches.
    c.lineCap = 'round'
    for (const run of PIPES_ON_TOP) for (const [wide, dark] of [[.085, .1], [.05, .14], [.028, .2]]) {
      c.strokeStyle = `rgba(34,28,18,${dark})`; c.lineWidth = wide * per
      c.beginPath(); for (const [x, z] of run) c.lineTo(px(x), pz(z)); c.stroke()
    }
    // Rust washed off the iron wherever it meets the cement, trailing toward the front.
    for (const [x, z, size] of RUST_FEET) {
      halo(c, px(x), pz(z), size * per, size * per * .8, '128,70,28', .6)
      for (let i = 0; i < 6; i++) halo(c, px(x + (r() - .5) * size), pz(z + size * (.4 + r())), (.006 + r() * .012) * per, (.02 + r() * .05) * per, '132,76,32', .3 + r() * .25)
    }
    // Dirt caught round the hatch curb and under the sacking.
    halo(c, px(.48), pz(-.23), .42 * per, .34 * per, '58,46,28', .5)
    halo(c, px(.55), pz(.2), .34 * per, .23 * per, '50,40,24', .4)
  })
}

// The raw inside of the cast, dulled by weather: grey paste with its stones.
function brokenCement() {
  const skin = skinMaps(256, 256, (i, j) => {
    const stone = smooth(noise(i * .06, j * .06), .58, .66), grit = noise(i * .45 + 3, j * .45) - .5
    return [[118, 110, 94].map((v, n) => (v + ([150, 140, 122][n] - v) * stone) * (1 + grit * .4)), 100 + stone * 80 + grit * 60]
  }, () => {})
  return skin
}

// A broken face takes its picture at true size, laid from whichever side each triangle faces most, not stretched
// from the face it was cut out of.
function trueSize(cut: T.BufferGeometry) {
  const geo = cut.index ? cut.toNonIndexed() : cut, at = geo.attributes.position, uv = geo.attributes.uv
  const corner = [new T.Vector3(), new T.Vector3(), new T.Vector3()], flat = new T.Triangle(), n = new T.Vector3()
  for (let i = 0; i < at.count; i += 3) {
    corner.forEach((v, k) => v.fromBufferAttribute(at, i + k))
    flat.set(corner[0], corner[1], corner[2]).getNormal(n)
    const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z)
    corner.forEach((v, k) => uv.setXY(i + k, (x > y && x > z ? v.z : v.x) / .16, (y >= x && y > z ? v.z : v.y) / .16))
  }
  return geo
}

// A block with rounded, chipped and slightly crooked sides, its foot flared into a mortar fillet if asked.
// The walls share one picture and the top has its own. 'band' is the slice of the wall picture the sides use.
function cast(wide: number, high: number, deep: number, round: number, lumpy: number, wall: T.Material, top: T.Material,
  { fillet = 0, band = [0, 1], underside = true, broken = undefined as T.Vector3 | undefined, raw = top, spall = false } = {}) {
  const geo = new T.BoxGeometry(wide, high, deep, spall ? 112 : 72, Math.max(4, Math.round(high * (spall ? 72 : 36))), 40)
  const at = geo.attributes.position, uv = geo.attributes.uv, way = geo.attributes.normal, index = geo.index!
  const p = new T.Vector3(), core = new T.Vector3(), out = new T.Vector3()
  const fresh = new Set<number>()
  const inner = new T.Vector3(wide / 2 - round, high / 2 - round, deep / 2 - round)
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    const nx = way.getX(i), ny = way.getY(i), nz = way.getZ(i)
    if (Math.abs(ny) > .5) uv.setXY(i, p.x / wide + .5, .5 - p.z / deep)
    else {
      const along = nz > .5 ? p.x + wide / 2 : nx > .5 ? wide + deep / 2 - p.z : nz < -.5 ? wide + deep + wide / 2 - p.x : 2 * wide + deep + p.z + deep / 2
      uv.setXY(i, along / ROUND, band[0] + (p.y / high + .5) * (band[1] - band[0]))
    }
    core.copy(p).clamp(inner.clone().negate(), inner)
    out.copy(p).sub(core)
    // How many of the three directions this point is at the limit of: two or more is an arris that gets knocked.
    const arris = +(Math.abs(out.x) > 1e-5) + +(Math.abs(out.y) > 1e-5) + +(Math.abs(out.z) > 1e-5) > 1
    out.normalize()
    const wobble = (fbm(p.x * 6 + p.y * 3, p.z * 6 - p.y * 5) - .5) * lumpy
    const chip = arris ? Math.max(0, noise(p.x * 23 + p.y * 17, p.z * 23 + p.y * 11) - .62) * round * 1.3 : 0
    p.copy(core).addScaledVector(out, round + wobble - chip)
    // A corner knocked off long ago: what stood past a slanting face is gone, and the face left is rough.
    if (broken) {
      const inward = broken.clone().setY(0).normalize().negate()
      const past = .15 + (noise(p.y * 26 + p.x * 17, p.z * 17) - .5) * .045 - p.clone().sub(broken).setY(0).dot(inward)
      if (past > 0 && p.distanceTo(broken) < .3) { p.addScaledVector(inward, past); fresh.add(i) }
    }
    if (fillet) {
      const flare = Math.max(0, 1 - (p.y + high / 2) / fillet) ** 2 * fillet * .4
      p.x += out.x * flare; p.z += out.z * flare
    }
    // A flat seat for the socket, feathered into the uneven render outside its flange.
    if (spall && nz > .5) {
      const distance = Math.hypot(p.x - OVERFLOW, p.y + high / 2 - OUTLET_Y)
      p.z = deep / 2 + (p.z - deep / 2) * smooth(distance, .061, .09)
    }
    // The front face only; this block's middle stands half its height above the deck.
    if (spall && nz > .5 && !arris) {
      // Points near the ragged edge are drawn onto it, so the edge runs clean and not in steps of the mesh.
      const up = p.y + high / 2, d = spalled(p.x, up), e = .002
      const gx = (spalled(p.x + e, up) - d) / e, gy = (spalled(p.x, up + e) - d) / e, off = (d - 1) / (gx * gx + gy * gy || 1)
      if (Math.hypot(off * gx, off * gy) < .0065) { p.x -= off * gx; p.y -= off * gy }
      else if (d < 1) { p.z -= SPALL.deep * (.85 + noise(p.x * 45, up * 45) * .3); fresh.add(i) }
    }
    at.setXYZ(i, p.x, p.y, p.z)
  }
  geo.computeVertexNormals()
  // The six faces have their own points; share the normals along their joins so the arrises shade round.
  const normal = geo.attributes.normal, sums = new Map<string, T.Vector3>()
  const key = (i: number) => [at.getX(i), at.getY(i), at.getZ(i)].map(v => v.toFixed(4)).join()
  for (let i = 0; i < at.count; i++) {
    const k = key(i)
    if (!sums.has(k)) sums.set(k, new T.Vector3())
    sums.get(k)!.add(p.fromBufferAttribute(normal, i))
  }
  for (let i = 0; i < at.count; i++) { p.copy(sums.get(key(i))!).normalize(); normal.setXYZ(i, p.x, p.y, p.z) }
  const all = new T.Group()
  for (const [faces, material] of [[[0, 1, 4, 5], wall], [underside ? [2, 3] : [2], top]] as const) {
    const part = new T.BufferGeometry()
    for (const [name, values] of Object.entries(geo.attributes)) part.setAttribute(name, values.clone())
    // Where the corner broke away, the stones of the mix show.
    const whole: number[] = [], cut: number[] = []
    for (const f of faces) for (let i = geo.groups[f].start; i < geo.groups[f].start + geo.groups[f].count; i += 3) {
      const corners = [0, 1, 2].map(k => index.getX(i + k))
      // The sloped rim of the fallen patch is all broken face, so its edge follows one line.
      ;(corners.filter(c => fresh.has(c)).length > (spall ? 0 : 1) ? cut : whole).push(...corners)
    }
    for (const [list, finish] of [[whole, material], [cut, raw]] as const) {
      if (!list.length) continue
      const piece = part.clone()
      piece.setIndex(list)
      const m = new T.Mesh(list === cut ? trueSize(piece) : piece, finish)
      m.castShadow = m.receiveShadow = true
      all.add(m)
    }
  }
  return all
}

// Iron and zinc that have stood in the weather: rust creeps over the old coat in ragged fields, flaked and pitted.
// The picture repeats without a join, so the noise is read round two circles.
function metalSkin(seed: number, coat: number[], rust: number[], cover: number, roughness: number, metalness: number, soft = 0) {
  const size = 256
  // Noise that comes round again after one picture: the lattice wraps at the number of cells.
  const cells = (u: number, v: number, f: number, key: number) => {
    const x = u * f, y = v * f, a = Math.floor(x), b = Math.floor(y), s = x - a, t = y - b
    const at = (i: number, k: number) => noise((i % f) + key * 17, (k % f) + seed)
    const sx = s * s * (3 - 2 * s), ty = t * t * (3 - 2 * t)
    const low = at(a, b) + (at(a + 1, b) - at(a, b)) * sx, high = at(a, b + 1) + (at(a + 1, b + 1) - at(a, b + 1)) * sx
    return low + (high - low) * ty
  }
  const loop = (u: number, v: number, f: number, key = 0) =>
    cells(u, v, f, key) * .55 + cells(u, v, f * 2, key + 1) * .29 + cells(u, v, f * 5, key + 2) * .16
  const skin = skinMaps(size, size, (i, j) => {
    const u = i / size, v = j / size, speck = noise(i * .9 + seed, j * .9) - .5
    const field = loop(u, v, 5) + (loop(u, v, 23, 3) - .5) * .6
    const bare = smooth(field, .5 - cover * .12 - .06 - soft, .5 - cover * .12 + .05 + soft)
    const old = smooth(loop(u, v, 9, 6), .5, .66), pale = smooth(loop(u, v, 13, 9), .55, .67)
    const c = coat.map((t, n) => {
      // A thin brown bloom spreads ahead of the rust itself.
      t += pale * 16 * (1 - bare)
      t += (rust[n] * 1.1 - t) * smooth(field, .4 - cover * .12, .56 - cover * .12) * .3
      const red = rust[n] + ([62, 40, 26][n] - rust[n]) * old
      return (t + (red - t) * bare) * (1 + speck * .26)
    })
    return [c, 128 + bare * 26 + (loop(u, v, 31, 12) - .5) * 80 * (.3 + bare) + speck * 30]
  }, () => {})
  skin.roughness = roughness
  skin.metalness = metalness
  skin.bumpScale = 1.2
  return skin
}

// The wall's old bricks where the render has gone: three or four broken courses, each brick proud of the mortar
// bed and still behind the face of the render.
function brickwork(r: () => number) {
  const all = new T.Group()
  const clay = [[126, 84, 63], [102, 74, 60], [134, 100, 76]].map((tone, n) => {
    const skin = skinMaps(192, 64, (i, j) => {
      const grit = noise(i * .42 + n * 9, j * .42) - .5, dust = smooth(fbm(i * .025 + n * 5, j * .045), .42, .72)
      return [tone.map((v, k) => (v + ([140, 130, 110][k] - v) * dust * .75) * (1 + grit * .32)), 128 + grit * 130]
    }, () => {})
    skin.roughness = .96
    return skin
  })
  const tall = .034, joint = .009, long = .105, within = (x: number, y: number) => spalled(x, y) < .86
  for (let course = 0, y = SPALL.y - SPALL.high * 1.3; y < SPALL.y + SPALL.high * 1.3; course++, y += tall + joint) {
    for (let x = SPALL.x - SPALL.wide * 1.6 - (course % 2) * long / 2; x < SPALL.x + SPALL.wide * 1.6; x += long + joint) {
      // The longest stretch of this brick that lies wholly inside the hole.
      let best = [0, 0], from = x
      for (let k = 0; k <= 20; k++) {
        const at = x + long * k / 20
        if (![0, .5, 1].every(h => within(at, y + tall * (h - .5)))) from = x + long * (k + 1) / 20
        else if (at - from > best[1] - best[0]) best = [from, at]
      }
      const wide = best[1] - best[0]
      if (wide < .022) continue
      const brick = new T.Mesh(new RoundedBoxGeometry(wide, tall, .022, 2, .004), clay[Math.floor(r() * 3)])
      brick.position.set((best[0] + best[1]) / 2, y + (r() - .5) * .003, DEEP / 2 - .03 + r() * .007)
      brick.rotation.set((r() - .5) * .12, (r() - .5) * .08, (r() - .5) * .035)
      brick.castShadow = brick.receiveShadow = true
      all.add(brick)
    }
  }
  return all
}

// A screwed socket: a thick sleeve with a bead at each mouth, turned on the Y axis, its picture kept to size.
function socket(radius: number, long: number) {
  const h = long / 2, outer = radius * 1.2, bead = radius * 1.32
  const profile = [[radius * .9, -h], [bead, -h], [bead, -h * .62], [outer, -h * .5], [outer, h * .5], [bead, h * .62], [bead, h], [radius * .9, h]]
  const geo = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 18).toNonIndexed()
  geo.computeVertexNormals()
  const uv = geo.attributes.uv, at = geo.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * outer / .2, at.getY(i) / .2)
  return geo
}

const VALVE_HALF = .045

// The body replaces a length of riser. Profiles run from bottom to top, or outward along the spindle.
function stopValve(iron: T.Material, zinc: T.Material, paint: T.Material) {
  const valve = new T.Group()
  const turn = (profile: [number, number][], material: T.Material, sides = 32, upright = false) => {
    const points = profile.map(([radius, depth]) => new T.Vector2(radius, depth))
    const part = new T.LatheGeometry(points, sides)
    const at = part.attributes.position, uv = part.attributes.uv
    for (let i = 0; i < at.count; i++) {
      // Leave a flat seat for the gland on the belly of the casting.
      if (upright) at.setZ(i, Math.min(.026, at.getZ(i)))
      uv.setXY(i, uv.getX(i), at.getY(i) / .12)
    }
    if (!upright) part.rotateX(Math.PI / 2)
    const geo = part.toNonIndexed()
    geo.computeVertexNormals()
    valve.add(new T.Mesh(geo, material))
  }
  turn([
    [.018, -VALVE_HALF], [.025, -VALVE_HALF], [.028, -.042], [.028, -.032], [.024, -.029],
    [.024, -.025], [.031, -.018], [.034, -.009], [.034, .009], [.031, .018], [.024, .025],
    [.024, .029], [.028, .032], [.028, .042], [.025, VALVE_HALF], [.018, VALVE_HALF],
  ], iron, 32, true)
  turn([[.016, .0262], [.016, .031], [.013, .035], [.011, .035]], iron)
  turn([[.011, .0352], [.013, .036], [.013, .043], [.011, .044], [.006, .044]], zinc, 6)
  turn([[.006, .0442], [.006, .054], [.012, .054], [.013, .055], [.013, .0578]], iron)

  // Four tapered spokes, hub and rim cast together. Round the edges of the openings as well as the grip.
  const wheel = new T.Shape()
  wheel.absarc(0, 0, .047, 0, 2 * Math.PI, false)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, hole = new T.Path()
    hole.absarc(0, 0, .037, a + .09, a + Math.PI / 2 - .09, false)
    hole.absarc(0, 0, .013, a + Math.PI / 2 - .32, a + .32, true)
    hole.closePath()
    wheel.holes.push(hole)
  }
  const casting = new T.ExtrudeGeometry(wheel, {
    depth: .007, bevelThickness: .002, bevelSize: .002, bevelSegments: 3, curveSegments: 24,
  })
  casting.rotateZ(.29).translate(0, 0, .060)
  valve.add(new T.Mesh(trueSize(casting), paint))
  // Washer, hex nut and the protruding end of the spindle.
  turn([[.011, .0692], [.011, .071], [.009, .071]], iron)
  turn([[.008, .0712], [.009, .072], [.009, .077], [.007, .078], [.004, .078]], zinc, 6)
  turn([[.004, .0782], [.004, .080], [.0035, .0805], [0, .0805]], iron)
  return valve
}

// Coarse jute: uneven threads over and under, thin places, a bleached and dirtied face.
function jute() {
  return skinMaps(256, 176, (i, j) => {
    const warp = i / 4.4 + (noise(i * .03, j * .06) - .5) * 2.4, weft = j / 4.4 + (noise(i * .05 + 9, j * .03) - .5) * 2.4
    const over = (Math.floor(warp) + Math.floor(weft)) & 1
    const along = over ? warp : weft, thread = Math.sin((along - Math.floor(along)) * Math.PI)
    const slub = noise(over ? Math.floor(warp) * 7.3 : i * .09, over ? j * .09 : Math.floor(weft) * 7.3)
    const dirt = smooth(fbm(i * .022, j * .022), .45, .65)
    const k = (.66 + thread * .38 + (slub - .5) * .4 + (noise(i * .7, j * .7) - .5) * .22) * (1 - dirt * .2)
    return [[150, 127, 90].map(v => v * k), 90 + thread * 90 + slub * 30]
  }, () => {})
}

export function tankTop(seed = 515) {
  const all = new T.Group(), r = random(seed)
  const solid = (geo: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const m = new T.Mesh(geo, material)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    all.add(m)
    return m
  }
  const wall = walls(seed), top = capTop(seed + 2)
  const raw = brokenCement()
  const block = cast(WIDE, HIGH, DEEP, .022, .012, wall, top, { fillet: .07, underside: false, spall: true, raw })
  block.position.y = HIGH / 2
  all.add(...brickwork(random(seed + 9)).children)
  // Lumps of the fallen coat still lie at the foot of the wall.
  const fallen = new T.DodecahedronGeometry(1, 0)
  for (const [x, z, size, turn] of [[-.29, .63, .034, .4], [-.19, .66, .022, 2.1], [-.13, .6, .014, 4], [-.24, .7, .011, 1]])
    solid(fallen.clone().scale(size, size * .34, size * .75).rotateY(turn), raw, x, size * .34 + .002, z)
  const cap = cast(WIDE + LIP, .062, DEEP + LIP, .016, .006, wall, top, { band: [.84, .96], broken: new T.Vector3(-(WIDE + LIP) / 2, .031, (DEEP + LIP) / 2), raw })
  cap.position.y = HIGH + .02
  all.add(block, cap)
  const y = HIGH + .053

  // The hatch: a low cement curb with the iron plate bolted on it.
  const iron = metalSkin(44, [86, 80, 68], [98, 60, 36], .65, .72, .25, .1)
  const lid = new T.Group()
  const curb = new T.Mesh(new RoundedBoxGeometry(.58, .03, .46, 2, .008), top)
  curb.position.y = -.002
  const plate = new T.Mesh(new RoundedBoxGeometry(.52, .012, .4, 2, .004), iron)
  plate.position.y = .019
  lid.add(curb, plate)
  for (const x of [-.23, .23]) for (const z of [-.17, 0, .17]) {
    const washer = new T.Mesh(new T.CylinderGeometry(.018, .018, .003, 14), iron), bolt = new T.Mesh(new T.CylinderGeometry(.011, .012, .012, 6), iron)
    washer.position.set(x, .0265, z); bolt.position.set(x, .033, z); bolt.rotation.y = x * 9 + z * 23
    lid.add(washer, bolt)
  }
  wire(lid, [[-.07, .024, 0], [-.055, .058, 0], [0, .064, 0], [.055, .058, 0], [.07, .024, 0]], .007, iron)
  lid.children.forEach(m => { m.castShadow = m.receiveShadow = true })
  lid.position.set(.48, y + .006, -.23); lid.rotation.y = .06
  all.add(lid)

  // Beans spread on a square of sacking, heaped unevenly, a few strayed off it.
  const cloth = new T.PlaneGeometry(.52, .34, 40, 28).rotateX(-Math.PI / 2), p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), edge = Math.max(Math.abs(x) / .26, Math.abs(z) / .17)
    const crease = Math.max(0, noise(x * 17 + z * 9, z * 5 - x * 3) - .55) * .016
    p.setXYZ(i, x * (1 + (noise(z * 19, 3) - .5) * .12 * edge), crease + Math.max(0, noise(x * 14, z * 14) - .45) * .016 * edge, z * (1 + (noise(x * 19, 7) - .5) * .14 * edge))
  }
  cloth.computeVertexNormals()
  const sack = jute()
  sack.side = T.DoubleSide
  const sacking = solid(cloth, sack, .55, y + .002, .2)
  sacking.rotation.y = -.06
  // Threads pulled out of its raw edges.
  const thread = new T.MeshStandardMaterial({ color: '#8a7652', roughness: .95 })
  for (let i = 0; i < 90; i++) {
    const side = i % 4, t = r() - .5, long = .006 + r() * r() * .024, lean = (r() - .5) * .012
    const ex = side < 2 ? (side ? 1 : -1) * .256 : t * .5, ez = side < 2 ? t * .32 : (side === 2 ? 1 : -1) * .167
    const dx = side < 2 ? Math.sign(ex) : 0, dz = side < 2 ? 0 : Math.sign(ez)
    wire(sacking, [[ex, .0012, ez], [ex + dx * long * .6 + dz * lean, .0009, ez + dz * long * .6 + dx * lean], [ex + dx * long, .0006, ez + dz * long]], .0006, thread)
  }
  // Each bean is a little flattened, with the pale scar down one side.
  const seed3 = new T.SphereGeometry(.0078, 10, 8).scale(1.22, .86, 1)
  const shade: number[] = [], sp = seed3.attributes.position
  for (let i = 0; i < sp.count; i++) {
    const scar = sp.getZ(i) > .0062 && Math.abs(sp.getX(i)) < .006
    shade.push(...(scar ? [.45, .34, .22] : [1, 1, 1]))
  }
  seed3.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  const count = 950
  const bean = new T.InstancedMesh(seed3, new T.MeshStandardMaterial({ roughness: .66, vertexColors: true }), count)
  const at = new T.Object3D(), tint = new T.Color()
  const tones = ['#b69a5c', '#c5ab70', '#a3844a', '#cdb782', '#93763f', '#b0a064']
  for (let i = 0; i < count; i++) {
    const a = r() * 6.3, strayed = i >= count - 55
    // The heap's edge wanders, as a hand left it.
    const reach = .62 + noise(Math.cos(a) * 2.3 + 4, Math.sin(a) * 2.3) * .8
    const far = strayed ? 1 + r() * .8 : Math.sqrt(r())
    // Strays stop short of the pipes and the hatch.
    at.position.set(Math.min(.9, .55 + Math.cos(a) * far * .2 * reach), y + .0095 + (strayed ? 0 : Math.max(0, 1 - far * far) * r() * .032),
      T.MathUtils.clamp(.2 + Math.sin(a) * far * .12 * reach, .06, .365))
    at.rotation.set((r() - .5) * 1.4, r() * 6.3, (r() - .5) * 1.4)
    at.scale.setScalar(.78 + r() * .34)
    at.updateMatrix()
    bean.setMatrixAt(i, at.matrix)
    // A few are split, mouldy or dried brown.
    bean.setColorAt(i, tint.set(r() < .05 ? '#5e4a2a' : tones[Math.floor(r() * tones.length)]))
  }
  bean.castShadow = bean.receiveShadow = true
  all.add(bean)

  // Flakes of fallen render and torn paper, each a ragged outline of its own.
  const white = new T.MeshStandardMaterial({ color: '#b9b4a4', roughness: .85, side: T.DoubleSide })
  for (let i = 0; i < 40; i++) {
    const flake = new T.CircleGeometry(.004 + r() * r() * .015, 9).rotateX(-Math.PI / 2), edge = flake.attributes.position
    // Point 0 is the middle; the last repeats the first, so both get the same pull.
    const pull = Array.from({ length: 9 }, () => .45 + r() * .9)
    for (let k = 1; k < edge.count; k++) edge.setXYZ(k, edge.getX(k) * pull[(k - 1) % 9], 0, edge.getZ(k) * pull[(k - 1) % 9])
    const bit = new T.Mesh(flake, white)
    bit.position.set(-WIDE / 2 + .03 + r() * WIDE * .72, y + .001 + r() * .0015, -DEEP / 2 + .05 + r() * (DEEP - .1))
    bit.rotation.y = r() * 6
    bit.scale.z = .5 + r() * .5
    all.add(bit)
  }
  for (const [kind, x, z, turn] of [['paper', -.81, .3, 3], ['wrapper', -.2, .42, 7], ['stick', -.05, -.3, 2], ['crumbs', .06, .05, 4], ['crumbs', -.4, -.34, 9]] as const) {
    const s = scrap(kind, 5100 + turn)
    s.position.set(x, y + .002, z)
    s.rotation.y = turn
    all.add(s)
  }

  // A coil of blue nylon cord dropped between the pipes, its tail trailing over the front and frayed at the end.
  const lay = canvasMap(64, 64, c => {
    c.fillStyle = '#3f6890'; c.fillRect(0, 0, 64, 64)
    c.lineWidth = 7
    for (let i = -64; i < 128; i += 16) {
      c.strokeStyle = 'rgba(14,26,44,.45)'; c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 32, 64); c.stroke()
      c.strokeStyle = 'rgba(170,192,206,.18)'; c.beginPath(); c.moveTo(i + 8, 0); c.lineTo(i + 40, 64); c.stroke()
    }
    const s = random(17)
    for (let i = 0; i < 130; i++) { c.fillStyle = 'rgba(70,62,46,.4)'; c.fillRect(s() * 64, s() * 64, 1 + s() * 5, 1 + s() * 3) }
  })
  const blue = new T.MeshStandardMaterial({ map: lay, bumpMap: lay, bumpScale: .6, roughness: .72 })
  const rope = (points: [number, number, number][], radius: number) => {
    const path = new T.CatmullRomCurve3(points.map(q => new T.Vector3(...q)))
    const tube = new T.TubeGeometry(path, points.length * 8, radius, 8), uv = tube.attributes.uv, long = path.getLength()
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * long / .03)
    solid(tube, blue, 0, 0, 0)
  }
  const coil: [number, number, number][] = []
  for (let i = 0; i <= 52; i++) {
    const a = i / 10.6 * Math.PI * 2, loop = Math.floor(i / 10.6)
    const far = .072 + noise(i * .31, 5) * .05, cx = -.42 + (noise(loop * 3.7, 1) - .5) * .09, cz = .15 + (noise(loop * 5.1, 8) - .5) * .06
    coil.push([cx + Math.cos(a) * far * 1.15, y + .0065 + loop * .0026 + noise(i * .8, 2) * .006, cz + Math.sin(a) * far])
  }
  rope([...coil, [-.34, y + .02, .3], [-.42, y + .009, .43], [-.44, y + .009, .53], [-.44, y + .006, .568], [-.44, y - .03, .578],
    [-.44, y - .08, .572], [-.43, .24, .545], [-.455, .05, .59], [-.5, .008, .66], [-.55, .008, .69]], .006)
  const fray = new T.MeshStandardMaterial({ color: '#5a7894', roughness: .8 })
  for (let i = 0; i < 9; i++) {
    const a = 2.7 + (i - 4) * .14 + r() * .1, long = .014 + r() * .02
    wire(all, [[-.55, .008, .69], [-.55 + Math.cos(a) * long * .6, .005, .69 + Math.sin(a) * long * .6], [-.55 + Math.cos(a) * long, .002, .69 + Math.sin(a) * long]], .0011, fray)
  }

  // Galvanised pipes with rounded bends, sockets and clips, rust at every joint. Both ends run down to the deck.
  // Old zinc gone dull, with rust coming through in soft stains rather than hard spots.
  const zinc = metalSkin(61, [122, 120, 111], [106, 74, 50], -1.1, .62, .4, .11)
  const brown = metalSkin(62, [101, 90, 74], [96, 62, 40], .95, .8, .2, .1)
  const fitting = (from: T.Vector3, to: T.Vector3, radius: number) => {
    const way = to.clone().sub(from)
    const m = solid(socket(radius, way.length()), brown, 0, 0, 0)
    m.position.copy(from).addScaledVector(way, .5)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize())
  }
  const pipe = (points: [number, number, number][], radius: number, material: T.Material, bend = .05) => {
    const path = new T.CurvePath<T.Vector3>(), v = points.map(q => new T.Vector3(...q))
    let from = v[0]
    for (let i = 1; i < v.length; i++) {
      const last = i === v.length - 1
      const a = last ? v[i] : v[i].clone().addScaledVector(v[i - 1].clone().sub(v[i]).normalize(), bend)
      path.add(new T.LineCurve3(from, a))
      if (last) break
      from = v[i].clone().addScaledVector(v[i + 1].clone().sub(v[i]).normalize(), bend)
      path.add(new T.QuadraticBezierCurve3(a, v[i], from))
      // Sockets on the square elbows only; a shallow hop is bent cold.
      if (bend >= .05) for (const end of [a, from]) {
        const way = v[i].clone().sub(end).normalize().multiplyScalar(.013)
        fitting(end.clone().sub(way), end.clone().add(way), radius)
      }
    }
    const tube = new T.TubeGeometry(path, points.length === 2 ? 1 : 200, radius, 18), uv = tube.attributes.uv, long = path.getLength()
    // Weather draws the stains out along the run.
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * long / .5, uv.getY(i) * Math.PI * 2 * radius / .2)
    solid(tube, material, 0, 0, 0)
  }
  const front = DEEP / 2 + .07, side = WIDE / 2 + .08, over = y + .022, small = y + .013
  pipe([[-side, 0, -.14], [-side, over, -.14], [-.25, over, -.14], [.02, over, .4], [.3, over, .4], [.3, over, front], [side, over, front], [side, 0, front]], .021, zinc)
  const valveY = .28
  pipe([[.02, 0, front], [.02, valveY - VALVE_HALF, front]], .018, zinc)
  pipe([[.02, valveY + VALVE_HALF, front], [.02, over, front], [.02, over, .4]], .018, zinc)
  // The small pipe hops over the big one.
  pipe([[-.62, .012, front + .02], [-.62, small, front], [-.62, small, -.04], [-.62, small + .056, -.1], [-.62, small + .056, -.18], [-.62, small, -.24], [-.62, small, -.43], [.14, small, -.38]], .012, brown, .026)
  // Where pipes meet the deck, the tank top or each other: collars and a tee.
  const fit = (x: number, from: number, to: number, z: number, radius: number) => rod(all, [x, from, z], [x, to, z], radius, brown, 14)
  fit(-side, .002, .022, -.14, .034); fit(side, .002, .022, front, .034); fit(.02, .002, .022, front, .03); fit(.14, y - .006, small + .017, -.38, .018); fit(-.62, .002, .024, front + .02, .02)
  fitting(new T.Vector3(.02, over, .365), new T.Vector3(.02, over, .435), .022)
  // Stand-off straps hold the riser to the wall.
  for (const h of [.13, .45]) {
    rod(all, [.02, h, DEEP / 2 - .008], [.02, h, front - .014], .007, brown, 8)
    fit(.02, h - .009, h + .009, front, .022)
  }
  const red = metalSkin(63, [151, 48, 32], [92, 48, 28], .1, .6, .15)
  const valve = stopValve(brown, zinc, red)
  valve.position.set(.02, valveY, front)
  all.add(valve)
  // One continuous section from the wall flange over the worn rim and back down the bore.
  const outlet = new T.LatheGeometry([
    [.036, 0], [.036, .005], [.033, .008], [.026, .009], [.024, .012],
    [.024, .022], [.022, .024], [.019, .025], [.019, .071], [.020, .073],
    [.020, .075], [.018, .076], [.016, .075], [.015, .073], [.015, .002], [0, .002],
  ].map(([radius, depth]) => new T.Vector2(radius, depth)), 32)
  const tintInside = [], surface = outlet.attributes.position
  for (let i = 0; i < surface.count; i++) {
    const depth = surface.getY(i)
    const light = Math.hypot(surface.getX(i), surface.getZ(i)) < .0155 ? .025 + .5 * smooth(depth, 0, .075) : 1
    tintInside.push(light, light, light)
  }
  outlet.setAttribute('color', new T.Float32BufferAttribute(tintInside, 3))
  const oxide = brown.clone()
  oxide.vertexColors = true
  solid(outlet.rotateX(Math.PI / 2), oxide, OVERFLOW, OUTLET_Y, DEEP / 2 + .0005)
  // A bent strap holds the long run down on the top: an arch over the pipe on two bolted feet.
  const arch = new T.Mesh(new T.TorusGeometry(.025, .004, 8, 16, Math.PI).rotateY(Math.PI / 2), brown)
  arch.position.set(-.45, over, -.14)
  all.add(arch)
  for (const s of [-1, 1]) {
    fit(-.45, y - .004, over, -.14 + s * .025, .004)
    fit(-.45, y - .002, y + .005, -.14 + s * .034, .009)
  }
  // A washing line strung between two iron stakes set in the top, clear of everything under it.
  const line = new T.MeshStandardMaterial({ color: '#77705f', roughness: .85 })
  fit(-.93, y - .006, y + .25, .2, .008); fit(.93, y - .006, y + .21, .3, .008)
  wire(all, [[-.93, y + .244, .2], [-.6, y + .16, .19], [-.15, y + .125, .18], [.4, y + .14, .23], [.93, y + .204, .3]], .0022, line)
  for (const [x, high, z] of [[-.93, .244, .2], [.93, .204, .3]]) {
    // Three tight turns and two loose ends.
    wire(all, Array.from({ length: 25 }, (_, i): [number, number, number] => [x + Math.cos(i * .785) * .0105, y + high - .007 + i * .0005, z + Math.sin(i * .785) * .0105]), .0022, line)
    for (const s of [-1, 1]) wire(all, [[x, y + high, z + .011], [x + s * .012, y + high - .018, z + .018], [x + s * .017, y + high - .05, z + .016]], .0014, line)
  }
  // What broke off the corner lies on the deck below it, trodden small.
  const rubble = [new T.MeshStandardMaterial({ color: '#6b6557', roughness: .97, flatShading: true }),
    new T.MeshStandardMaterial({ color: '#847d6e', roughness: .96, flatShading: true })]
  for (let i = 0; i < 26; i++) {
    const size = .004 + r() ** 4 * .03
    const geo = new T.DodecahedronGeometry(size, 0), corner = geo.attributes.position
    for (let k = 0; k < corner.count; k++) {
      const x = corner.getX(k), h = corner.getY(k), z = corner.getZ(k), pull = .5 + noise(x * 310 + i * 7, (z + h) * 310) * 1.1
      corner.setXYZ(k, x * pull * 1.3, h * pull * .45, z * pull)
    }
    geo.computeVertexNormals()
    geo.computeBoundingBox()
    // Each rests just clear of the deck.
    solid(geo, rubble[i % 2], -WIDE / 2 - .09 + r() * .34, .001 - geo.boundingBox!.min.y, DEEP / 2 + .09 + r() * r() * .28).rotation.y = r() * 6
  }
  joinByMaterial(all)
  all.add(contact(WIDE * 1.2, DEEP * 1.35, .7, [0, .004, 0]))
  return all
}

// The tank is left out of the scene's batching, so its many small parts are joined here: one mesh per material.
function joinByMaterial(all: T.Group) {
  all.updateMatrixWorld(true)
  const sets = new Map<T.Material, T.Mesh[]>()
  all.traverse(o => {
    const m = o as T.Mesh & { isInstancedMesh?: boolean }
    if (!m.isMesh || m.isInstancedMesh || Array.isArray(m.material) || m.material.transparent || m.geometry.attributes.color) return
    sets.set(m.material, [...sets.get(m.material) ?? [], m])
  })
  for (const [material, meshes] of sets) {
    if (meshes.length < 2) continue
    const geos = meshes.map(m => {
      const from = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, geo = new T.BufferGeometry()
      for (const name of ['position', 'normal', 'uv']) geo.setAttribute(name, from.attributes[name].clone())
      return geo.applyMatrix4(m.matrixWorld)
    })
    const one = new T.Mesh(mergeGeometries(geos), material)
    one.castShadow = one.receiveShadow = true
    for (const m of meshes) m.removeFromParent()
    all.add(one)
  }
}
