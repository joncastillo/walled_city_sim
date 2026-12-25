import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { scrap } from '../ground'
import { contact } from './contact'
import { fbm, noise } from './noise'

// A roof water tank: hand-laid cement render with damp runs under a cast cap, a rusty bolted lid on its curb,
// beans drying on sacking, litter, a coil of blue cord, and galvanised pipes with a valve and an overflow. Metres,
// origin on the deck under the middle, front toward +Z. No pipe, cord or line passes through another part.

const WIDE = 1.9, DEEP = 1.05, HIGH = .55, LIP = .07
// The four walls are one picture, unwrapped from the front left corner: front, right, back, left.
const ROUND = 2 * (WIDE + DEEP), OVERFLOW = .6

const smooth = T.MathUtils.smoothstep

type Press = (draw: (height: CanvasRenderingContext2D) => void) => void

// Colour and height from one function of canvas pixels, then strokes drawn over both: 'press' keeps a stroke
// for the height picture.
function skinMaps(w: number, h: number, at: (i: number, j: number) => [number[], number],
  over: (colour: CanvasRenderingContext2D, press: Press) => void) {
  const colour = new ImageData(w, h), relief = new ImageData(w, h)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const [c, high] = at(i, j), o = (j * w + i) * 4
    colour.data.set([c[0], c[1], c[2], 255], o)
    relief.data.set([high, high, high, 255], o)
  }
  const strokes: Parameters<Press>[0][] = []
  const map = canvasMap(w, h, c => { c.putImageData(colour, 0, 0); over(c, draw => strokes.push(draw)) })
  const height = canvasMap(w, h, c => { c.putImageData(relief, 0, 0); for (const draw of strokes) draw(c) })
  height.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap: height, bumpScale: 2, roughness: .92 })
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
    const moss = foot * smooth(noise(x * 38, y * 38), .45, .75)
    const c = [164, 156, 138].map((v, n) => {
      let t = v + ([180, 174, 160][n] - v) * coat
      t += ([98, 92, 76][n] - t) * Math.min(1, top * .75 + patch * .55 + foot * .8)
      t += ([64, 76, 40][n] - t) * moss * .7
      return t * k
    })
    return [c, 128 + speck * 50 + sand * 60 + coat * 14 + (fbm(x * 14, y * 14) - .5) * 40]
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
    // Rust and green slime under the overflow on the front.
    const spout = (OVERFLOW + WIDE / 2) * per, below = h * (1 - .39 / HIGH)
    c.save(); c.translate(0, below)
    run(spout, 24, h - below, .9, '52,56,24'); run(spout - 2, 10, h - below, .9, '112,62,26')
    c.restore()
    for (let i = 0; i < 7; i++) crack(c, press, r, r() * w, r() < .6 ? 0 : h, r() < .5 ? 1.3 : 1.8, 8 + Math.floor(r() * 18))
    // Pits and spalls where the sand coat has dropped out.
    for (let i = 0; i < 500; i++) {
      const x = r() * w, y = r() * h, s = .6 + r() ** 4 * 6
      const turn = r() * 3
      const pit = (on: CanvasRenderingContext2D, ink: string) => { on.fillStyle = ink; on.beginPath(); on.ellipse(x, y, s, s * .6, turn, 0, 7); on.fill() }
      pit(c, 'rgba(46,40,30,.5)')
      press(on => pit(on, 'rgba(30,30,30,.7)'))
    }
  })
}

// The cast top: trowelled pale cement, dirty water stains with tide rings, grit and lichen.
function capTop(seed: number) {
  const w = 1024, h = 576, r = random(seed), per = w / (WIDE + LIP)
  return skinMaps(w, h, (i, j) => {
    const x = i / per, z = j / per, speck = noise(x * 170, z * 170) - .5, trowel = noise(x * 6 + z * 3, z * 38 - x * 9) - .5
    const wet = fbm(x * 2.4 + seed % 13, z * 2.4) + (noise(x * 17, z * 17) - .5) * .12
    const stain = smooth(wet, .5, .66), tide = smooth(wet, .46, .5) * (1 - smooth(wet, .5, .55))
    const edge = 1 - smooth(Math.min(x, WIDE + LIP - x, z, DEEP + LIP - z) + (fbm(x * 11, z * 11) - .5) * .12, 0, .11)
    const k = .9 + fbm(x * 9, z * 9) * .2 + speck * .16 + trowel * .07
    const c = [172, 166, 150].map((v, n) => {
      let t = v + ([102, 96, 80][n] - v) * Math.min(1, stain * .8 + edge * .6)
      return (t - tide * [20, 26, 34][n]) * k
    })
    return [c, 128 + speck * 56 + trowel * 34 - stain * 8]
  }, (c, press) => {
    for (let i = 0; i < 4; i++) crack(c, press, r, r() * w, r() < .5 ? 0 : h, r() * 6.3, 14 + Math.floor(r() * 26))
    for (let i = 0; i < 900; i++) {
      c.fillStyle = ['rgba(40,36,28,.55)', 'rgba(214,208,192,.4)', 'rgba(150,148,104,.35)'][i % 3]
      c.beginPath(); c.arc(r() * w, r() * h, .5 + r() ** 4 * 4.5, 0, 7); c.fill()
    }
  })
}

// A block with rounded, chipped and slightly crooked sides, its foot flared into a mortar fillet if asked.
// The walls share one picture and the top has its own. 'band' is the slice of the wall picture the sides use.
function cast(wide: number, high: number, deep: number, round: number, lumpy: number, wall: T.Material, top: T.Material,
  { fillet = 0, band = [0, 1], underside = true } = {}) {
  const geo = new T.BoxGeometry(wide, high, deep, 72, Math.max(4, Math.round(high * 36)), 40)
  const at = geo.attributes.position, uv = geo.attributes.uv, way = geo.attributes.normal, index = geo.index!
  const p = new T.Vector3(), core = new T.Vector3(), out = new T.Vector3()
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
    if (fillet) {
      const flare = Math.max(0, 1 - (p.y + high / 2) / fillet) ** 2 * fillet * .4
      p.x += out.x * flare; p.z += out.z * flare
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
    const list: number[] = []
    for (const f of faces) for (let i = geo.groups[f].start; i < geo.groups[f].start + geo.groups[f].count; i++) list.push(index.getX(i))
    part.setIndex(list)
    const m = new T.Mesh(part, material)
    m.castShadow = m.receiveShadow = true
    all.add(m)
  }
  return all
}

// Iron and zinc that have stood in the weather: a base tone, pits, blooms of rust and a few bare spots.
function metalSkin(seed: number, base: string, marks: string[], count: number, roughness: number, metalness: number) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < count; i++) {
      c.fillStyle = marks[i % marks.length]
      const x = r() * 256, y = r() * 256, s = .5 + r() ** 5 * 13
      for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + (r() - .5) * s * 1.6, y + (r() - .5) * s * 1.6, s * (.25 + r() * .5), 0, 7); c.fill() }
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .6, roughness, metalness })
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
  const block = cast(WIDE, HIGH, DEEP, .022, .012, wall, wall, { fillet: .07, underside: false })
  block.position.y = HIGH / 2
  const cap = cast(WIDE + LIP, .062, DEEP + LIP, .016, .006, wall, top, { band: [.62, .74] })
  cap.position.y = HIGH + .02
  all.add(block, cap)
  const y = HIGH + .053

  // The hatch: a low cement curb with the iron plate bolted on it.
  const iron = metalSkin(44, '#553a2a', ['rgba(132,66,30,.4)', 'rgba(36,22,15,.45)', 'rgba(150,96,56,.25)', 'rgba(94,98,88,.45)'], 500, .7, .25)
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

  // Beans spread on a square of sacking, heaped in the middle and strays all round it.
  const hessian = canvasMap(256, 256, c => {
    const s = random(9)
    c.fillStyle = '#8b7450'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i += 5) { c.fillStyle = 'rgba(46,34,18,.55)'; c.fillRect(i, 0, 2, 256); c.fillRect(0, i, 256, 2) }
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? 'rgba(40,28,14,.3)' : 'rgba(220,200,160,.25)'; c.fillRect(s() * 256, s() * 256, 2 + s() * 14, 1.5) }
  })
  const cloth = new T.PlaneGeometry(.52, .34, 28, 20).rotateX(-Math.PI / 2), p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), edge = Math.max(Math.abs(x) / .26, Math.abs(z) / .17)
    p.setXYZ(i, x * (1 + (noise(z * 19, 3) - .5) * .09 * edge), Math.max(0, noise(x * 14, z * 14) - .45) * .02 * edge, z * (1 + (noise(x * 19, 7) - .5) * .1 * edge))
  }
  cloth.computeVertexNormals()
  solid(cloth, new T.MeshStandardMaterial({ map: hessian, roughness: .95, side: T.DoubleSide }), .55, y + .002, .2).rotation.y = -.06
  const count = 900
  const bean = new T.InstancedMesh(new T.SphereGeometry(.0085, 8, 6).scale(1.35, .8, 1), new T.MeshStandardMaterial({ roughness: .42 }), count)
  const at = new T.Object3D(), tint = new T.Color()
  for (let i = 0; i < count; i++) {
    const a = r() * 6.3, far = i < count - 45 ? Math.sqrt(r()) : 1 + r() * .9
    // Strays stop short of the pipes and the hatch.
    at.position.set(.55 + Math.cos(a) * far * .2, y + .009 + Math.max(0, 1 - far * far) * r() * .034, T.MathUtils.clamp(.2 + Math.sin(a) * far * .12, .06, .365))
    at.rotation.set((r() - .5) * .8, r() * 6.3, (r() - .5) * .8)
    at.updateMatrix()
    bean.setMatrixAt(i, at.matrix)
    bean.setColorAt(i, tint.set(['#c79b42', '#dcb862', '#a87c30', '#e6c87a', '#7c5a24'][i % 17 === 0 ? 4 : i % 4]))
  }
  bean.castShadow = true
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

  // A coil of blue nylon cord lying between the pipes, its tail trailing over the front.
  const blue = new T.MeshStandardMaterial({ color: '#35699c', roughness: .55 })
  const coil: [number, number, number][] = []
  for (let i = 0; i <= 56; i++) {
    const a = i / 56 * Math.PI * 8, far = .085 + Math.sin(i * 1.7) * .014
    coil.push([-.42 + Math.cos(a) * far * 1.15, y + .007 + i * .0003, .17 + Math.sin(a) * far])
  }
  wire(all, [...coil, [-.34, y + .02, .3], [-.42, y + .009, .43], [-.44, y + .009, .53], [-.44, y + .006, .568], [-.44, y - .03, .578],
    [-.44, y - .08, .572], [-.43, .24, .545], [-.46, .03, .6], [-.52, .01, .68]], .0065, blue)

  // Galvanised pipes with rounded bends, sockets and clips, rust at every joint. Both ends run down to the deck.
  const zinc = metalSkin(61, '#777b7a', ['rgba(170,172,164,.3)', 'rgba(78,80,76,.35)', 'rgba(128,74,36,.4)', 'rgba(60,44,30,.3)'], 420, .7, .4)
  const brown = metalSkin(62, '#5c3a24', ['rgba(134,72,32,.5)', 'rgba(38,22,14,.45)', 'rgba(108,108,100,.35)'], 500, .75, .2)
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
        rod(all, end.clone().sub(way).toArray() as [number, number, number], end.clone().add(way).toArray() as [number, number, number], radius * 1.2, brown, 14)
      }
    }
    const tube = new T.TubeGeometry(path, 160, radius, 14), uv = tube.attributes.uv, long = path.getLength()
    // The skin keeps its true size along the run.
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * long / .25)
    solid(tube, material, 0, 0, 0)
  }
  const front = DEEP / 2 + .07, side = WIDE / 2 + .08, over = y + .022, small = y + .013
  pipe([[-side, 0, -.14], [-side, over, -.14], [-.25, over, -.14], [.02, over, .4], [.3, over, .4], [.3, over, front], [side, over, front], [side, 0, front]], .021, zinc)
  pipe([[.02, 0, front], [.02, over, front], [.02, over, .4]], .018, zinc)
  // The small pipe hops over the big one.
  pipe([[-.62, .012, front + .02], [-.62, small, front], [-.62, small, -.04], [-.62, small + .056, -.1], [-.62, small + .056, -.18], [-.62, small, -.24], [-.62, small, -.43], [.14, small, -.38]], .012, brown, .026)
  // Where pipes meet the deck, the tank top or each other: collars and a tee.
  const fit = (x: number, from: number, to: number, z: number, radius: number) => rod(all, [x, from, z], [x, to, z], radius, brown, 14)
  fit(-side, .002, .022, -.14, .034); fit(side, .002, .022, front, .034); fit(.02, .002, .022, front, .03); fit(.14, y - .006, small + .017, -.38, .018); fit(-.62, .002, .024, front + .02, .02)
  rod(all, [.02, over, .37], [.02, over, .43], .027, brown, 14)
  // Stand-off straps hold the riser to the wall.
  for (const h of [.13, .45]) {
    rod(all, [.02, h, DEEP / 2 - .008], [.02, h, front - .014], .007, brown, 8)
    fit(.02, h - .009, h + .009, front, .022)
  }
  // Stop valve with a red wheel on the riser.
  rod(all, [.02, .24, front], [.02, .32, front], .03, brown, 14)
  rod(all, [.02, .28, front], [.02, .28, front + .06], .009, zinc, 8)
  const red = metalSkin(63, '#74281c', ['rgba(70,36,20,.6)', 'rgba(150,96,60,.3)'], 260, .65, .15)
  solid(new T.TorusGeometry(.042, .007, 10, 32), red, .02, .28, front + .062)
  for (const a of [0, Math.PI / 2]) rod(all, [.02 - Math.cos(a) * .042, .28 - Math.sin(a) * .042, front + .062], [.02 + Math.cos(a) * .042, .28 + Math.sin(a) * .042, front + .062], .005, red, 8)
  // The overflow spout high on the front, dark inside.
  solid(new T.CylinderGeometry(.019, .019, .09, 16, 1, true).rotateX(Math.PI / 2), brown, OVERFLOW, .4, DEEP / 2 + .03).material.side = T.DoubleSide
  solid(new T.TorusGeometry(.019, .003, 8, 20), brown, OVERFLOW, .4, DEEP / 2 + .075)
  solid(new T.CircleGeometry(.017, 16), new T.MeshStandardMaterial({ color: '#0d0b08', roughness: 1 }), OVERFLOW, .4, DEEP / 2 + .02)
  // A bent strap holds the long run down on the top: an arch over the pipe on two bolted feet.
  const arch = new T.Mesh(new T.TorusGeometry(.025, .004, 8, 16, Math.PI).rotateY(Math.PI / 2), brown)
  arch.position.set(-.45, over, -.14)
  all.add(arch)
  for (const s of [-1, 1]) {
    fit(-.45, y - .004, over, -.14 + s * .025, .004)
    fit(-.45, y - .002, y + .005, -.14 + s * .034, .009)
  }
  // A washing line strung between two iron stakes set in the top, clear of everything under it.
  const line = new T.MeshStandardMaterial({ color: '#8a867c', roughness: .6 })
  fit(-.93, y - .006, y + .25, .2, .008); fit(.93, y - .006, y + .21, .3, .008)
  wire(all, [[-.93, y + .244, .2], [-.6, y + .16, .19], [-.15, y + .125, .18], [.4, y + .14, .23], [.93, y + .204, .3]], .0028, line)
  all.add(contact(WIDE * 1.2, DEEP * 1.35, .7, [0, .004, 0]))
  return all
}
