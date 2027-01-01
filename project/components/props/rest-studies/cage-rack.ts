import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod, type XYZ } from '../../../../engine/objects'
import { contactShadow } from '../../vehicles/contact-shadow'
import { birdCage } from '../../household/bird-cage'
import { canvasMap } from '../../../materials/canvas-map'
import { bambooPole } from '../bamboo-pole'
import { floorMark, joined, oldConcrete, oldTimber, paintedSteel } from './finish'
import { dyes } from './garments'

const cached = new Map<string, T.MeshStandardMaterial>()
function surface(key: string, roughness: number, draw: (c: CanvasRenderingContext2D, r: () => number) => void) {
  let material = cached.get(key)
  if (!material) {
    const map = canvasMap(256, 256, c => draw(c, random(key.length * 97)))
    map.wrapS = map.wrapT = T.RepeatWrapping
    material = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness, side: T.DoubleSide })
    cached.set(key, material)
  }
  return material
}

// Indigo cotton, its weave showing, bleached along the top by the sun, with a stitched hem.
const indigo = () => surface('indigo cover', .93, (c, r) => {
  const fade = c.createLinearGradient(0, 0, 0, 256)
  fade.addColorStop(0, '#6a7690'); fade.addColorStop(.45, '#46557a'); fade.addColorStop(1, '#334062')
  c.fillStyle = fade; c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = r() < .5 ? 'rgba(185,195,215,.16)' : 'rgba(8,12,28,.2)'
    const flat = r() < .5
    c.fillRect(r() * 256, r() * 256, flat ? 3 + r() * 9 : 1, flat ? 1 : 3 + r() * 9)
  }
  for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(190,190,180,.07)'; c.beginPath(); c.ellipse(r() * 256, r() * 256, 6 + r() * 22, 4 + r() * 12, r() * 3, 0, 7); c.fill() }
  c.fillStyle = 'rgba(12,16,34,.55)'; c.fillRect(0, 240, 256, 3)
  c.fillStyle = 'rgba(190,196,210,.5)'
  for (let x = 2; x < 256; x += 8) c.fillRect(x, 235, 4, 1.5)
})

// Blue cotton tied round a cage to quiet the bird, lifted off the front so it gets the sun. It stays just outside
// the bars and their lashings and falls in folds that deepen towards the uneven hem.
function cageCover(g: T.Group, x: number, top: number, z: number, turn: number) {
  const profile = [[.143, -.215], [.142, -.19], [.141, -.165], [.14, -.14], [.14, -.115], [.14, -.09], [.139, -.065], [.133, -.04],
    [.114, -.015], [.085, .002], [.052, .013], [.022, .022]].map(([px, py]) => new T.Vector2(px, py))
  const geometry = new T.LatheGeometry(profile, 72, Math.PI * .42, Math.PI * 1.5)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), a = Math.atan2(px, pz)
    const low = Math.max(0, Math.min(1, -(py + .04) / .175))
    const fold = 1 + low * (.022 * Math.sin(a * 13 + 2 * Math.sin(a * 3)) + .008 * Math.sin(a * 29))
    at.setXYZ(i, px * fold, py + low * low * (.014 * Math.sin(a * 4 + 1) + .006 * Math.sin(a * 11)), pz * fold)
  }
  geometry.computeVertexNormals()
  // A rolled hem down both sides of the mouth and round the foot gives the cloth a thickness.
  const rows = profile.length, last = at.count / rows - 1
  const point = (column: number, row: number) => new T.Vector3().fromBufferAttribute(at, column * rows + row)
  const edge = [...Array.from({ length: rows }, (_, j) => point(0, rows - 1 - j)), ...Array.from({ length: last - 1 }, (_, i) => point(i + 1, 0)),
    ...Array.from({ length: rows }, (_, j) => point(last, j))]
  const cover = new T.Group()
  cover.add(new T.Mesh(geometry, indigo()), new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge), 200, .0017, 5), indigo()))
  cover.position.set(x, top, z)
  cover.rotation.y = turn
  g.add(cover)
}

// Follow the iron over a half circle. The two tails share the same length of cotton
// across the bend, so pulling one corner lower lifts the opposite corner.
function spareCover(railRadius: number, height: number) {
  const radius = railRadius + .0009, arc = Math.PI * radius
  const width = .17, length = .62, columns = 28, bend = 10, fall = 12
  const end = fall + bend, rows = end + fall
  const cloth = new T.PlaneGeometry(width, length, columns, rows)
  const { position, uv } = cloth.attributes
  const shades = []
  for (let j = 0; j <= rows; j++) {
    const side = j < fall ? -1 : 1
    const angle = Math.PI * (T.MathUtils.clamp((j - fall) / bend, 0, 1) - .5)
    const step = Math.max(fall - j, j - end, 0)
    for (let i = 0; i <= columns; i++) {
      const u = i / columns, across = u - .5
      const bias = .055 + .036 * across + .005 * Math.sin(7 * u)
      const tail = (length - arc) / 2 + side * bias
      // Reserve the last four rows for the rolled edge and its short return inside.
      const roll = Math.max(0, step - (fall - 4))
      const t = Math.min(1, step / (fall - 4))
      const turn = Math.min(3, roll) * Math.PI / 3
      const tuck = roll === 4 ? .006 : 0
      const phase = 16 * u + side * (.6 + t * 1.4) + .5 * Math.sin(6 * u)
      const fold = .008 * Math.sin(phase) + .003 * Math.sin(phase * 2.3)
      const gather = t * (.55 + .45 * t)
      const x = .95 + across * (width - .023 * gather) + side * .007 * t
      const y = radius * Math.cos(angle) - t * (tail - .01) - .0012 * Math.sin(turn) + tuck
      const z = radius * Math.sin(angle) + side * (gather * (.009 + fold) - .0012 * (1 - Math.cos(turn)))
      const index = j * (columns + 1) + i
      position.setXYZ(index, x, height + y, z)
      const along = length / 2 - bias + radius * angle + side * (t * (tail - .01) + .0012 * turn + tuck)
      uv.setXY(index, u, along / length)
      const shade = 1 - gather * (.009 - fold) * 9 - (roll >= 3 ? .24 : 0)
      shades.push(shade, shade, shade)
    }
  }
  cloth.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  cloth.computeVertexNormals()
  const cotton = dyes.stripe().clone()
  cotton.vertexColors = true
  // Keep the weave at its physical scale without changing the shared laundry maps.
  for (const key of ['normalMap', 'roughnessMap'] as const) {
    const map = cotton[key]?.clone()
    if (map) {
      map.repeat.set(width / .06, length / .06)
      cotton[key] = map
    }
  }
  return new T.Mesh(cloth, cotton)
}

// A square lashing: twine crossed over the front of a rail and passed round behind the post it rests against.
function lashing(g: T.Group, x: number, y: number, z: number, twine: T.Material) {
  for (const way of [-1, 1]) for (const step of [-.0045, 0, .0045]) {
    const loop = [[0, 0, z + .018 + way * .002], [.022, -.019 * way, z + .007], [.027, -.02 * way, 0], [0, 0, -.026], [-.027, .02 * way, 0], [-.022, .019 * way, z + .007]]
      .map(([px, py, pz]) => new T.Vector3(x + px, y + py + step, pz))
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(loop, true), 28, .0022, 4, true), twine))
  }
}

// A round steel length, its paint and rust repeated along it at their own size instead of stretched over the whole.
function tube(g: T.Group, from: XYZ, to: XYZ, radius: number, material: T.Material, sides = 12) {
  const { geometry } = rod(g, from, to, radius, material, sides), { uv } = geometry.attributes
  const repeats = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / .22
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * repeats)
}

// A turned or tin vessel with rolled edges, standing on the given height.
function vessel(g: T.Group, at: XYZ, profile: [number, number][], material: T.Material) {
  const mesh = new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 28), material)
  mesh.position.set(...at)
  g.add(mesh)
}

// Yellowed newsprint saved for the cage trays: columns, a few dark headline bars and the crease of the fold.
const oldNews = () => surface('old news', .96, (c, r) => {
  c.fillStyle = '#bcae8a'; c.fillRect(0, 0, 256, 256)
  c.fillStyle = 'rgba(48,42,32,.55)'
  for (let y = 40; y < 248; y += 6) for (let x = 10; x < 240; x += 7) if (r() < .9 && x % 63 > 6) c.fillRect(x, y, 5, 2 + r())
  c.fillRect(14, 10, 150, 18); c.fillRect(178, 14, 62, 10)
  c.fillStyle = 'rgba(70,62,50,.7)'; c.fillRect(22, 46, 92, 66)
  c.fillStyle = 'rgba(90,70,35,.18)'; c.fillRect(0, 126, 256, 5)
  for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(120,88,40,.1)'; c.beginPath(); c.arc(r() * 256, r() * 256, 4 + r() * 22, 0, 7); c.fill() }
})

// The bench stands in front of the rack, clear of the posts and their feet, a little askew. Two planks on splayed
// legs carry the seed tin, water jar, a brush and saved newspaper.
function keeperBench(timber: T.Material, r: () => number) {
  const g = new T.Group()
  // Turn a round part's grain to run along it rather than round it.
  const leg = (from: XYZ, to: XYZ, radius: number) => {
    const { uv } = rod(g, from, to, radius, timber, 9).geometry.attributes
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i) * .25)
  }
  for (const z of [-.065, .065]) {
    const plank = new T.Mesh(new RoundedBoxGeometry(.66, .028, .12, 2, .008), timber)
    plank.position.set(0, .3, z)
    g.add(plank)
  }
  const nail = paintedSteel('#3b332c', 2, 81)
  for (const x of [-.27, .27]) {
    for (const s of [-1, 1]) {
      leg([x, .29, s * .07], [x + Math.sign(x) * .025, .004, s * .12], .018)
      rod(g, [x, .314, s * .065], [x, .3155, s * .065], .006, nail, 8)
    }
    leg([x, .13, -.095], [x, .13, .095], .012)
  }
  // Red seed tin, its paint worn at the rolled rims, the lid set on top.
  const tin = paintedSteel('#8c3b2c', .25, 74), bare = paintedSteel('#85877f', .5, 76)
  vessel(g, [-.19, .314, -.02], [[0, 0], [.052, 0], [.055, .004], [.051, .008], [.051, .108], [.055, .112], [.051, .116], [0, .116]], tin)
  vessel(g, [-.19, .43, -.02], [[0, 0], [.055, 0], [.056, .012], [.05, .016], [.016, .018], [.012, .024], [0, .025]], bare)
  // A glazed water jar with two blue rings and a wooden stopper.
  const glaze = surface('jar glaze', .22, (c, q) => {
    c.fillStyle = '#c9ccbd'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) {
      let x = q() * 256, y = q() * 256
      c.strokeStyle = 'rgba(90,80,60,.22)'; c.lineWidth = .8; c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 4; k++) { x += (q() - .5) * 30; y += (q() - .5) * 30; c.lineTo(x, y) }
      c.stroke()
    }
    c.fillStyle = '#33507a'; c.fillRect(0, 70, 256, 9); c.fillRect(0, 88, 256, 4)
  })
  vessel(g, [-.05, .314, .025], [[0, 0], [.028, 0], [.036, .008], [.043, .035], [.041, .058], [.028, .074], [.025, .082], [.029, .086], [.022, .087], [0, .087]], glaze)
  vessel(g, [-.05, .401, .025], [[0, 0], [.019, 0], [.023, .012], [.009, .016], [.01, .024], [0, .025]], timber)
  // A saucer of seed.
  vessel(g, [.052, .314, -.045], [[0, 0], [.022, 0], [.036, .016], [.033, .018], [.021, .006], [0, .006]], glaze)
  const seed = oldTimber('#b59a62', 78)
  for (let i = 0; i < 90; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * .021
    const grain = new T.Mesh(new T.OctahedronGeometry(.0028), seed)
    grain.position.set(.052 + Math.cos(a) * d, .321 + .004 * (1 - d / .021) + r() * .001, -.045 + Math.sin(a) * d)
    g.add(grain)
  }
  // Folded sheets, none quite square to the next.
  for (let i = 0; i < 4; i++) {
    const sheet = new T.Mesh(new T.BoxGeometry(.19 - i * .004, .0028, .145), oldNews())
    sheet.position.set(.205 + (r() - .5) * .012, .3155 + i * .0032, .005 + (r() - .5) * .01)
    sheet.rotation.y = .22 + (r() - .5) * .16
    g.add(sheet)
  }
  // A scrubbing brush lying on its bristles.
  const stock = new T.Mesh(new RoundedBoxGeometry(.1, .022, .035, 2, .007), timber)
  stock.position.set(.08, .34, .07)
  g.add(stock)
  const straw = oldTimber('#b59a62', 78)
  for (let i = 0; i < 48; i++) {
    const x = .037 + (i % 12) * .0078, z = .058 + Math.floor(i / 12) * .008
    rod(g, [x, .33, z], [x + (r() - .5) * .007, .3145, z + (r() - .5) * .007], .0012, straw, 3)
  }
  const shade = contactShadow(.72, .34)
  g.add(shade)
  return g
}

// P66: small bird cages set out on a roof rack for the sun, with their keeper's things on a bench in front.
export function cageRack() {
  const g = new T.Group(), r = random(66)
  const iron = paintedSteel('#56584f', 1.8, 71), foot = oldConcrete('#8f897b', 72), timber = oldTimber('#7c5f3c', 73)
  const posts = [-1.08, .42, 1.08]
  for (const x of posts) {
    tube(g, [x, 0, 0], [x, 1.52, 0], .022, iron)
    // A welded sleeve where the post leaves its foot.
    rod(g, [x, .068, 0], [x, .1, 0], .029, iron, 12)
    const cap = new T.Mesh(new T.SphereGeometry(.026, 10, 8), iron)
    cap.position.set(x, 1.52, 0)
    g.add(cap)
    const pad = new T.Mesh(new RoundedBoxGeometry(.2, .07, .26, 2, .016), foot)
    pad.position.set(x, .035, 0)
    g.add(pad)
    const stain = floorMark(.36, .42, '92,56,28', .4, 72)
    stain.position.set(x, .002, 0)
    const shade = contactShadow(.3, .38)
    shade.position.x = x
    g.add(stain, shade)
  }
  // Two bamboo rails lie against the fronts of the posts and are lashed to them, one for each row of cages, so no
  // hanger passes through the row above. A short iron rail carries one more, and a low one braces the frame.
  const rail = .04, upper = 1.45, lower = .95
  bambooPole(g, [-1.2, upper, rail], [.56, upper + .002, rail], .013, { seed: 66 })
  bambooPole(g, [-1.16, lower, rail], [.5, lower - .002, rail], .012, { seed: 68 })
  const twine = paintedSteel('#4a3f2c', .3, 82)
  for (const x of posts.slice(0, 2)) for (const y of [upper, lower]) lashing(g, x, y, rail, twine)
  const railHeight = 1.12, railRadius = .011
  tube(g, [.42, railHeight, 0], [1.1, railHeight, 0], railRadius, iron, 10)
  tube(g, [-1.08, .3, 0], [.42, .3, 0], .011, iron, 8)
  // [x, rail height, length of the hook, turn, bird's facing, bird's place on the perch, older cane]
  const hung: [number, number, number, number, number, number, boolean][] = [
    [-.9, upper, .06, .2, 0, -.01, false], [-.612, upper, .075, -.3, Math.PI, .012, true], [-.325, upper, .06, .1, 0, .016, false],
    [-.038, upper, .072, -.15, Math.PI, -.016, false], [.248, upper, .064, .32, 0, -.022, true],
    [-.76, lower, .065, -.12, Math.PI, .02, false], [-.46, lower, .06, .27, Math.PI, -.008, false],
    [-.155, lower, .074, -.34, 0, .022, true], [.15, lower, .062, .14, 0, -.018, false], [.718, railHeight, .07, -.2, Math.PI, .004, true]]
  for (const [i, [x, y, drop, turn, birdTurn, birdShift, aged]] of hung.entries()) {
    // The hook sits across its rail and rests on top of it.
    const cage = birdCage(drop, { hookTurn: Math.PI / 2 - turn, birdTurn, birdShift, aged })
    const z = y === railHeight ? 0 : rail
    cage.position.set(x, y + .0185, z)
    cage.rotation.y = turn
    g.add(cage)
    if (i === 4 || i === 6) cageCover(g, x, y + .0185 - drop, z, i === 4 ? .25 : -.2)
  }
  g.add(spareCover(railRadius, railHeight))
  const bench = keeperBench(timber, r)
  bench.position.set(.72, 0, .34)
  bench.rotation.y = -.09
  g.add(bench)
  // Husks and droppings on the slab under the cages.
  const husk = oldTimber('#c2a668', 79), lime = oldConcrete('#d8d6c8', 80)
  for (let i = 0; i < 260; i++) {
    const x = -1 + r() * 1.35, z = rail + (r() - .5) * .34
    // None under the concrete feet.
    if (posts.some(p => Math.abs(x - p) < .11 && Math.abs(z) < .14)) continue
    const bit: XYZ = [.004 + r() * .006, .0012, .003 + r() * .003]
    const mesh = new T.Mesh(new T.BoxGeometry(...bit), i % 7 ? husk : lime)
    mesh.position.set(x, .0045, z)
    mesh.rotation.y = r() * 6
    g.add(mesh)
  }
  const soiled = floorMark(1.5, .5, '96,86,62', .28, 66)
  soiled.position.set(-.35, .0025, rail)
  g.add(soiled)
  return joined(g)
}
