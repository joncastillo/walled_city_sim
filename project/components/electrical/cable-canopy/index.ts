import * as T from 'three'
import { looseEnd } from './loose-end'
import { box, paint, random, rod, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'

// Perished sheathing: chalky dust, rubbed patches and short cracks across the run. One tile is .3 m of cable.
let perished: T.Texture | undefined
function cracks() {
  return perished ??= canvasMap(256, 64, c => {
    const r = random(884)
    c.fillStyle = '#d2cec6'; c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 150; i++) {
      c.fillStyle = i % 3 ? `rgba(255,246,222,${.1 + r() * .45})` : `rgba(48,34,20,${.15 + r() * .4})`
      c.fillRect(r() * 256, r() * 64, 2 + r() * r() * 30, 1 + r() * 7)
    }
    // Short groups of splits with a lifted lip, separated by intact stretches.
    for (let i = 0; i < 16; i++) {
      const x = r() * 256, y = r() * 64, slope = (r() - .5) * .4
      const splits = 1 + Math.floor(r() * 4)
      for (let j = 0; j < splits; j++) {
        const cut = new Path2D()
        const left = x + j * 3, top = y + r() * 8, depth = 4 + r() ** 2 * 28
        cut.moveTo(left, top)
        for (let k = 1; k <= 5; k++) {
          const down = depth * k / 5
          cut.lineTo(left + slope * down + r() * 2 - 1, top + down)
        }
        c.lineWidth = .6 + r() * 1.2
        for (const offset of [0, -64]) {
          c.save()
          c.translate(1, offset)
          c.strokeStyle = 'rgba(255,244,214,.45)'
          c.stroke(cut)
          c.translate(-1, 0)
          c.strokeStyle = 'rgba(18,12,8,.85)'
          c.stroke(cut)
          c.restore()
        }
      }
    }
  })
}

const sheaths = new Map<string, T.Material>()
function sheath(color: string) {
  let made = sheaths.get(color)
  if (!made) sheaths.set(color, made = new T.MeshLambertMaterial({ color: new T.Color(color).multiplyScalar(1.2), map: cracks(), userData: { rough: .74 } }))
  return made
}

// Old cable holds the set it was bent to: push the rings of a smooth tube off line in short, uneven kinks.
// Both ends stay put, so every fixing still meets, and nothing near the slab is pushed up into it.
function kink(geometry: T.TubeGeometry, path: T.Curve<T.Vector3>, radius: number, r: () => number) {
  const { tubularSegments, radialSegments } = geometry.parameters
  const at = geometry.attributes.position, far = Math.max(.002, .009 - radius * .4), off = new T.Vector3()
  const limit = path.getLength() / tubularSegments * .18
  for (let i = 1; i < tubularSegments; i++) {
    if (r() < .45) off.set(r() - .5, r() - .5, r() - .5).multiplyScalar(far * 2)
    else off.multiplyScalar(.75)
    off.clampLength(0, limit)
    const dy = path.getPointAt(i / tubularSegments).y > -.05 ? Math.min(0, off.y) : off.y
    for (let j = 0; j <= radialSegments; j++) {
      const k = i * (radialSegments + 1) + j
      at.setXYZ(k, at.getX(k) + off.x, at.getY(k) + dy, at.getZ(k) + off.z)
    }
  }
}

// Thin cable is only a few pixels wide, so it gets fewer segments and sides than the engine default.
// Fixed leads seat against fittings. Loose leads show a cut end from below.
function wire(g: T.Object3D, points: XYZ[], radius: number, color: string, finish: 'fixed' | 'aged' | 'loose' = 'aged') {
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  const sides = radius < .0045 ? 3 : radius < .012 ? 4 : 5
  const steps = points.length * (radius < .012 ? 3 : 4)
  const geometry = new T.TubeGeometry(path, steps, radius, finish === 'loose' ? sides + 2 : sides)
  // Each length gets its own run of kinks and cracks, without drawing on the chance that places the cables.
  const r = random(points.flat().reduce((h, v) => (Math.imul(h, 31) + Math.round(v * 1000)) >>> 0, 7))
  if (finish !== 'fixed') kink(geometry, path, radius, r)
  const { uv } = geometry.attributes, tiles = path.getLength() / .3, shift = r()
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * tiles + shift)
  if (finish === 'loose') looseEnd(geometry)
  if (finish !== 'fixed') {
    // Follow the displaced rings. The two UV edges share one lighting normal.
    geometry.computeVertexNormals()
    const { normal } = geometry.attributes
    const edge = geometry.parameters.radialSegments
    const n = new T.Vector3(), other = new T.Vector3()
    for (let i = 0; i <= steps; i++) {
      const k = i * (edge + 1)
      n.fromBufferAttribute(normal, k).add(other.fromBufferAttribute(normal, k + edge)).normalize()
      normal.setXYZ(k, n.x, n.y, n.z)
      normal.setXYZ(k + edge, n.x, n.y, n.z)
    }
  }
  const m = new T.Mesh(geometry, sheath(color))
  g.add(m)
  return m
}

// Old black rubber and cloth braid, greyed by years of dust.
const jackets = ['#2b2a27', '#3b3832', '#4a3f34', '#2a3636', '#232221', '#7a7468']

// Creases, tide marks and dirt on whatever cloth or plastic has hung up here.
let soiled: T.Texture | undefined, torn: T.Texture | undefined
function soil() {
  return soiled ??= canvasMap(128, 256, c => {
    const r = random(881)
    c.fillStyle = '#d8d4cc'; c.fillRect(0, 0, 128, 256)
    for (let i = 0; i < 90; i++) {
      const x = r() * 128, y = r() * 256, far = 4 + r() * r() * 46, blot = c.createRadialGradient(x, y, 0, x, y, far)
      blot.addColorStop(0, `rgba(${r() < .6 ? '52,38,22' : '250,246,232'},${.18 + r() * .4})`); blot.addColorStop(1, 'rgba(60,44,26,0)')
      c.fillStyle = blot; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    for (let x = 0; x < 128; x += 3 + r() * 9) {
      c.fillStyle = r() < .5 ? `rgba(20,16,10,${r() * .3})` : `rgba(255,252,240,${r() * .2})`
      c.fillRect(x, r() * 80, 1 + r() * 3, 120 + r() * 136)
    }
  })
}
// The outline of a rag: frayed sides, a foot split into tongues and a few holes.
function tatters() {
  if (torn) return torn
  torn = canvasMap(128, 256, c => {
    const r = random(882)
    c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 256)
    c.fillStyle = '#000'
    for (const x of [0, 128]) for (let y = 0; y < 256; y += 7) { c.beginPath(); c.ellipse(x, y, 2 + r() * r() * 26, 3 + r() * 9, 0, 0, 7); c.fill() }
    // The foot is ragged in small uneven bites, with one long rip up it.
    for (let x = 0; x < 128; x += 5 + r() * 9) { c.beginPath(); c.moveTo(x - 4 - r() * 7, 256); c.lineTo(x + (r() - .5) * 10, 256 - 8 - r() * r() * 46); c.lineTo(x + 4 + r() * 7, 256); c.fill() }
    c.beginPath(); c.moveTo(70, 256); c.lineTo(58, 120); c.lineTo(77, 256); c.fill()
    for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse(16 + r() * 96, 40 + r() * 190, 1 + r() * r() * 11, 2 + r() * r() * 18, r() - .5, 0, 7); c.fill() }
  })
  torn.colorSpace = T.NoColorSpace
  return torn
}

// Shared by colour so that batching can merge the scraps and rags.
const cloths = new Map<string, T.Material>()
function sheeting(color: string, opacity = 1, ragged = false) {
  const key = color + opacity + ragged
  let made = cloths.get(key)
  if (!made) cloths.set(key, made = new T.MeshLambertMaterial({ color: new T.Color(color).multiplyScalar(1.3), map: soil(), alphaMap: ragged ? tatters() : null,
    alphaTest: ragged ? .1 : 0, opacity, transparent: opacity < 1, depthWrite: opacity === 1, side: T.DoubleSide }))
  return made
}

// What lights a mass from underneath in a roofed alley: the grey bounce off the wet floor, doorway lamps to the
// sides and the pale slot of sky overhead.
let around: T.Texture | undefined
function bounce() {
  if (around) return around
  around = canvasMap(256, 128, c => {
    const r = random(883)
    const tone = c.createLinearGradient(0, 0, 0, 128)
    tone.addColorStop(0, '#8fa0ac'); tone.addColorStop(.3, '#20252a'); tone.addColorStop(.55, '#1c1d1c'); tone.addColorStop(1, '#8a918f')
    c.fillStyle = tone; c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 26; i++) {
      c.fillStyle = i % 3 ? `rgba(196,214,224,${.35 + r() * .4})` : `rgba(255,192,120,${.4 + r() * .4})`
      c.fillRect(r() * 256, 50 + r() * 60, 3 + r() * 14, 2 + r() * 9)
    }
  })
  around.mapping = T.EquirectangularReflectionMapping
  return around
}

// Dusty sheaths and soiled cloth that catch that light, so strand parts from strand in the dark.
const sheens = new Map<string, T.Material>()
function sheen(plain: T.Material) {
  let made = sheens.get(plain.uuid)
  if (made) return made
  const light = { envMap: bounce(), envMapIntensity: 1.1 }
  if (plain instanceof T.MeshStandardMaterial) made = Object.assign(plain.clone(), light)
  else {
    const { color, map, alphaMap, alphaTest, opacity, transparent, depthWrite, side } = plain as T.MeshLambertMaterial
    // A trace of its own colour stands in for the light that finds its way between the strands.
    // Perished sheathing is duller than cloth or glaze, and its cracks stand in relief.
    const rough = plain.userData.rough as number | undefined
    made = new T.MeshStandardMaterial({ color, map, alphaMap, alphaTest, opacity, transparent, depthWrite, side, roughness: rough ?? .44,
      bumpMap: rough ? map : null, bumpScale: 1.5, emissive: color.clone().multiplyScalar(.1), emissiveMap: map, ...light })
  }
  sheens.set(plain.uuid, made)
  return made
}

// `gleam` lets the mass catch the light round it; without it the parts stay matte and cheap.
export function cableCanopy({ length = 4, width = .9, drop = .5, count = 110, sheets = 3, seed = 4, wall = -.95, gleam = false } = {}) {
  const g = new T.Group(), r = random(seed), steel = aged('#2e2b26')
  const bars = Math.max(2, Math.round(length / 1.3) + 1), step = length / (bars - 1)
  for (let i = 0; i < bars; i++) {
    const z = -i * step
    // The first bar sits up inside the mass so it does not cut across the view.
    box(g, [0, -drop + (i ? 0 : .3), z], [width, .01, .014], steel)
    for (const side of [-1, 1]) rod(g, [side * width * .47, -drop, z], [side * width * .47, 0, z], .008, steel, 6)
  }
  const barAt = (z: number) => -Math.round(Math.min(length, Math.max(0, -z)) / step) * step
  for (let n = 0; n < count; n++) {
    // Each cable drops in from the ceiling, rests on the bars and sags, or loops, between them.
    const x = (r() - .5) * width * .86, lift = r() * r() * drop * .55, loose = r() < .08
    const first = Math.floor(r() * r() * (bars - 1))
    const points: XYZ[] = [[x * 1.2, 0, -first * step + .1 - r() * .5]]
    for (let i = first; i < bars; i++) {
      const z = -i * step, rest = -drop + .025 + lift
      points.push([x + (r() - .5) * .08, rest, z])
      if (i < bars - 1) points.push([x + (r() - .5) * .3, rest - (loose ? .12 + r() * .28 : r() * .09), z - step * (.35 + r() * .3)])
    }
    points.push([x, 0, -length - .06])
    wire(g, points, .0022 + r() ** 2 * .008, jackets[Math.floor(r() * jackets.length)])
  }
  // Two taut trunks cross from high on the left down to the bars on the right, bound at intervals.
  for (const [from, to, size, many] of [[-.5, .34, .13, count], [-.3, .46, .08, count * .45]]) {
    const path: XYZ[] = [[width * from, -.02, -.5], [width * (from * .55), -drop * .55, -length * .16],
      [width * (to * .4), -drop * .9, -length * .27], [width * to, -drop + .05, -length * .46], [width * .1, -drop + .04, -length - .06]]
    for (let n = 0; n < many; n++) {
      const dx = (r() - .5) * size, dy = (r() - .5) * size
      wire(g, path.map(([x, y, z], i): XYZ => [x + dx + (r() - .5) * .03, y + (i ? dy : dy * .2) + (r() - .5) * .03, z]), .006 + r() * .009, jackets[n % 6])
    }
    for (const [x, y, z] of path.slice(1, 4)) {
      rod(g, [x, y, z], [x, 0, z], .006, steel, 6)
      box(g, [x, y, z], [size * 1.15, size * 1.1, .03], steel)
    }
  }
  // A dense upper layer snakes between the bars, close under the slab.
  for (let n = 0; n < count * 1.5; n++) {
    const bar = barAt(-r() * length), next = Math.max(-length, bar - step), x = (r() - .5) * width, x2 = x + (r() - .5) * width * .6
    wire(g, [[x, -drop + .03, bar], [(x + x2) / 2 + (r() - .5) * .3, -drop * r() * .9, (bar + next) / 2 + (r() - .5) * .4], [x2, -drop + .03, next]],
      .0015 + r() ** 2 * .007, jackets[n % 5])
  }
  // Fine pale leads catch the light across the dark mass.
  for (let n = 0; n < count * .25; n++) {
    const bar = barAt(-r() * length * .5), next = Math.max(-length, bar - step), x = (r() - .5) * width, x2 = (r() - .5) * width
    wire(g, [[x, -drop + .02, bar], [(x + x2) / 2, -drop - r() * .2, (bar + next) / 2], [x2, -drop + .02, next]], .0014 + r() * .002, '#a7a498')
  }
  // Scraps of paper and sheeting snagged in the underside, each on a tie.
  for (let i = 0; i < count * .65; i++) {
    const scrap = new T.PlaneGeometry(.02 + r() * .08, .015 + r() * .05, 2, 2), sv = scrap.attributes.position
    for (let k = 0; k < sv.count; k++) sv.setXYZ(k, sv.getX(k) * (.6 + r() * .8), sv.getY(k) * (.6 + r() * .8), (r() - .5) * .02)
    scrap.computeVertexNormals()
    const piece = new T.Mesh(scrap, sheeting(['#6f6a60', '#4a4640'][i % 2]))
    const z = -r() * length * .7, x = (r() - .3) * width * .7
    piece.position.set(x, -drop - r() * r() * .16 + .03, z)
    piece.rotation.set(r() * 3, r() * 3, r() * 3)
    g.add(piece)
    wire(g, [[x, piece.position.y, z], [x, -drop + .025, barAt(z)]], .001, '#4b4234')
  }
  // A steel tube let into both walls carries the low side of the mass.
  rod(g, [wall, -drop - .2, -length * .2], [-width * .12, -drop - .2, -length * .2], .018, steel, 10)
  rod(g, [-width * .12, -drop - .2, -length * .2], [-width * .12, 0, -length * .2], .008, steel, 6)
  // Loose tails and scraps dangle further along, each caught on a bar.
  for (let i = 0; i < count * 1.6; i++) {
    const z = -length * (.35 + r() * .6), bar = barAt(z), x = (r() - .5) * width * .5, low = -drop - .15 - r() * r() * .75
    wire(g, [[x, -drop + .02, bar], [x + (r() - .5) * .2, (low - drop) / 2, z], [x + (r() - .5) * .28, low, z + (r() - .5) * .2], [x + (r() - .5) * .3, low + r() * .2, z]],
      .0025 + r() * .006, i % 6 ? jackets[i % 5] : '#8b877a', 'loose')
  }
  // The heaviest run swings in from high on the left and passes in front of the bars.
  for (let n = 0; n < count * .35; n++) {
    const dx = (r() - .5) * .11, dy = (r() - .5) * .1
    wire(g, [[-width * .5 + dx, -.02, -.1], [-width * .28 + dx, -drop * .5 + dy, -length * .08], [width * .08 + dx, -drop - .06 + dy, -length * .15],
      [width * .36 + dx, -drop - .09 + dy, -length * .26], [width * .3 + dx * .5, -drop + .03, barAt(-length * .45)]], .006 + r() * .01, jackets[n % 6])
  }
  for (const [x, y, z] of [[-width * .28, -drop * .5, -length * .08], [width * .36, -drop - .09, -length * .26]]) rod(g, [x, y, z], [x, 0, z], .006, steel, 6)
  // Fine tangle snarled round the bars.
  for (let n = 0; n < count * 2.6; n++) {
    const bar = barAt(-r() * length), x = (r() - .5) * width * .9, y = -drop + .02 + r() * r() * .3
    const points: XYZ[] = [[x, -drop + .02, bar]]
    for (let k = 0; k < 3; k++) points.push([x + (r() - .5) * .34, y + (r() - .6) * .22, bar + (r() - .5) * .7])
    points.push([x + (r() - .5) * .2, -drop + .02, bar])
    wire(g, points, .0012 + r() * .0024, jackets[n % jackets.length])
  }
  // A thin pale veil of torn plastic sags from the underside, tied at both top corners.
  {
    const veil = new T.PlaneGeometry(.2, .42, 16, 24), v = veil.attributes.position
    for (let i = 0; i < v.count; i++) {
      const down = .5 - v.getY(i) / .42, u = v.getX(i)
      v.setXYZ(i, u * (.35 + down * .9 - down * down * .5 + Math.sin(down * 17) * .12) + down * down * .06, -down * .42 - Math.abs(u) * down * .5, Math.sin(u * 110 + down * 9) * .04 * (.3 + down))
    }
    veil.computeVertexNormals()
    const drape = new T.Mesh(veil, sheeting('#8b8284', .32, true))
    const x = -width * .02, z = -length * .17
    drape.position.set(x, -drop - .17, z)
    g.add(drape)
    for (const side of [-.1, .1]) wire(g, [[x + side, -drop - .17, z], [x + side * .6, -drop + .025, barAt(z)]], .0015, '#4b4234')
  }
  // A broad stained board leans out of the right side, hung from the second bar.
  {
    const z = barAt(-length * .2), lean = new T.BoxGeometry(.42, .012, .9)
    const panel = new T.Mesh(lean, aged('#6b665a'))
    panel.position.set(width * .25, -drop - .32, z)
    panel.rotation.set(.7, -.35, .55)
    g.add(panel)
    panel.updateMatrix()
    for (const side of [-1, 1]) {
      const at = new T.Vector3(side * .15, 0, -.36).applyMatrix4(panel.matrix)
      wire(g, [at.toArray(), [at.x, -drop + .02, z]], .003, '#8a7a5c')
    }
  }
  // Heavy old cables and sodden cloth drape through the middle of the mass.
  for (let n = 0; n < count * .15; n++) {
    const z = -length * r() * .7, x0 = -width * (.55 - r() * .3), x1 = width * (r() * .5 - .1), low = -drop - .02 - r() * .22
    wire(g, [[x0, -.02, z + .15], [x0 * .6, low * .8, z], [(x0 + x1) / 2, low, z - .25], [x1, -drop + .02, barAt(z - .5)]], .011 + r() * .012, jackets[n % 5])
  }
  // Wads of rotted cloth and lagging packed into the mass, each with a short ragged tail.
  for (let i = 0; i < 16; i++) {
    const z = -length * (.05 + r() * .6), x = (r() - .45) * width * .7, size = .06 + r() * .08
    const lump = new T.SphereGeometry(size, 16, 11), v = lump.attributes.position
    for (let k = 0; k < v.count; k++) {
      const px = v.getX(k), py = v.getY(k), pz = v.getZ(k)
      // Sharp-edged creases and hollows, so the wad reads as bunched rag and not as a ball. Taken from the point
      // itself, so the two sides of the seam still meet.
      const s = .72 + .34 * Math.abs(Math.sin(px * 53 + pz * 31 + i)) + .3 * Math.abs(Math.sin(py * 61 - px * 29 + i * 2)) +
        .14 * Math.sin(pz * 97 + py * 43)
      v.setXYZ(k, px * s * 1.2, py * s * (py < 0 ? 1.7 : .6), pz * s * .8)
    }
    lump.computeVertexNormals()
    const color = ['#1d1b18', '#3a352c', '#4a4640'][i % 3]
    const wad = new T.Mesh(lump, sheeting(color))
    wad.position.set(x, -drop - r() * .09 + .02, z)
    wad.rotation.y = r() * 3
    g.add(wad)
    for (let n = 0; n < 5; n++) {
      const tx = x + (r() - .5) * size * 1.6, low = wad.position.y - size - r() * r() * .28
      wire(g, [[tx, wad.position.y - size * .4, z], [tx + (r() - .5) * .06, (low + wad.position.y - size) / 2, z], [tx + (r() - .5) * .09, low, z]], .0025 + r() * .007, color)
    }
  }
  // Thick old cables hang in deep loops, lashed together, from high on the left.
  for (let n = 0; n < count * .2; n++) {
    const dx = (r() - .5) * .16, dy = (r() - .5) * .14, end = .2 + r() * .3, low = -drop - .05 - r() * .2
    wire(g, [[-width * .6 + dx, -.02, .1 - r() * .3], [-width * .4 + dx, -drop * .7 + dy, -length * .07], [-width * .05 + dx, low + dy, -length * (.12 + r() * .06)],
      [width * .2 + dx, low * .9, -length * (end * .75)], [width * (r() - .4) * .6, -drop + .03, barAt(-length * end)]], .012 + r() * .012, jackets[n % 5])
  }
  // Torn plastic and cloth caught under the trunks.
  for (const [j, [x, z, long, color]] of ([[.02, -length * .16, .34, '#2e1a1f'], [.12, -length * .3, .55, '#2a2628'], [.3, -length * .5, .4, '#5c584e']] as const).entries()) {
    // Gathered tight at the tie, falling in deepening pleats, its edges curling and its hem hanging crooked.
    const cloth = new T.PlaneGeometry(.2, long, 16, 24), v = cloth.attributes.position, uv = cloth.attributes.uv
    for (let k = 0; k < v.count; k++) {
      const down = .5 - v.getY(k) / long, u = v.getX(k) / .2
      const pleat = Math.sin(u * 19 + down * 2.5 + j * 2), crease = Math.sin(u * 31 - down * 13 + j)
      v.setX(k, u * .2 * (.22 + down * .85 + Math.sin(down * 7 + j) * .12) + Math.sin(down * 9 + j) * .022 + crease * .005 * down)
      v.setY(k, v.getY(k) - down * down * u * (j % 2 ? .09 : -.08))
      v.setZ(k, pleat * (.01 + down * .022) + crease * .006 * down + Math.sin(down * 31 + u * 9) * .006 + u * u * down * .12)
      // Turned over on every other rag, so no two show the same stains and tears.
      if (j % 2) uv.setX(k, 1 - uv.getX(k))
    }
    cloth.computeVertexNormals()
    const rag = new T.Mesh(cloth, sheeting(color, 1, true))
    rag.position.set(width * x, -drop - long / 2 + .05, z)
    g.add(rag)
    wire(g, [[width * x - .05, -drop + .02, barAt(z)], [width * x, -drop + .05, z], [width * x + .05, -drop + .02, barAt(z)]], .004, '#4b4234')
  }
  // The main trunk: fat cables side by side from high on the left to the low right, lashed to a bar.
  for (let n = 0; n < count * .4; n++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * .09, dx = Math.cos(a) * d, dy = Math.sin(a) * d
    wire(g, [[-width * .55 + dx, -.3 + dy, .02], [-width * .22 + dx, -drop * .8 + dy, -length * .09], [width * .14 + dx, -drop - .16 + dy, -length * .17],
      [width * .3 + dx * .6, -drop + .03, barAt(-length * .45)]], .007 + r() * .009, n % 7 ? jackets[n % 5] : '#77736a')
  }
  for (const [x, y, z] of [[-width * .55, -.3, .02], [-width * .22, -drop * .8, -length * .09], [width * .14, -drop - .16, -length * .17]]) {
    rod(g, [x, y, z], [x, 0, z], .006, steel, 6)
    wire(g, [[x - .11, y, z], [x, y + .1, z], [x + .11, y, z], [x, y - .1, z], [x - .11, y, z]], .006, '#77736a')
  }
  // A second bunch slides down the right side and is pinned to the side of the run.
  for (let n = 0; n < count * .2; n++) {
    const dx = (r() - .5) * .09, dy = (r() - .5) * .09
    wire(g, [[width * .5 + dx, -.02, -length * .08], [width * .46 + dx, -drop * .7 + dy, -length * .14], [width * .34 + dx, -drop - .28 + dy, -length * .24],
      [width * .12 + dx, -drop + .03, barAt(-length * .5)]], .004 + r() * .007, jackets[n % 6])
  }
  rod(g, [width * .34, -drop - .28, -length * .24], [width * .34, 0, -length * .24], .006, steel, 6)
  // A torn pale veil and a loose fringe of thin ends hang low in the middle.
  for (let i = 0; i < count * 1.45; i++) {
    const z = -length * (.12 + r() * .8), bar = barAt(z), x = (r() - .4) * width * .42, low = -drop - .05 - r() * r() * .45
    wire(g, [[x, -drop + .02, bar], [x + (r() - .5) * .14, (low - drop) / 2, z], [x + (r() - .5) * .2, low, z + (r() - .5) * .12]],
      .0008 + r() * .0018, i % 4 ? jackets[i % 5] : '#8b877a', 'loose')
  }
  // Long, nearly straight runs stream from the upper left, side by side, onto the trunk.
  for (let n = 0; n < count * .9; n++) {
    const across = r(), lift = r()
    const x0 = -width * (.68 - across * .45), x1 = -width * (.12 - across * .32)
    wire(g, [[x0, -.02, .12], [x0 * .95, -drop * .5 - lift * .3, -.02], [(x0 + x1) / 2, -drop * .85 - lift * .22, -length * .09], [x1, -drop - .06 + lift * .08, -length * .2],
      [x1 + width * .12, -drop + .03, barAt(-length * .5)]], .0025 + r() ** 2 * .009, n % 11 ? jackets[n % 5] : '#77736a')
  }
  // Parallel bundles sweep from the ceiling down onto the bars, bound where they cross.
  for (let b = 0; b < 7; b++) {
    const x0 = -width * (.5 - b * .11), x1 = x0 + width * (.18 + r() * .25), z = -length * r() * .25
    const path: XYZ[] = [[x0, -.02, z + .15], [(x0 * 2 + x1) / 3, -drop * (.5 + r() * .3), z - length * .1],
      [(x0 + x1 * 2) / 3, -drop - .05 - r() * .08, z - length * .2], [x1, -drop + .03, barAt(z - length * .45)]]
    for (let n = 0; n < count * .12; n++) {
      const dx = (r() - .5) * .07, dy = (r() - .5) * .05
      wire(g, path.map(([x, y, at], i): XYZ => [x + dx, y + (i && i < 3 ? dy : 0), at]), .005 + r() * .008, n % 9 ? jackets[(n + b) % 6] : '#8b877a')
    }
    const [x, y, at] = path[1]
    rod(g, [x, y, at], [x, 0, at], .005, steel, 6)
    box(g, [x, y, at], [.085, .065, .022], steel)
  }
  // Scrap sheets wired up to the nearest bar. The first is a long board hanging askew.
  for (let i = 0; i < sheets; i++) {
    const long = i ? .65 + r() * .5 : 1.4, wide = width * (i ? .36 + r() * .28 : .28)
    const sheet = new T.Group()
    // Creased board with its edges curling.
    const board = new T.BoxGeometry(wide, .012, long, 8, 1, 20), bv = board.attributes.position
    for (let k = 0; k < bv.count; k++) {
      const x = bv.getX(k) / wide, z = bv.getZ(k) / long
      bv.setY(k, bv.getY(k) + Math.sin(z * 19 + x * 7) * .004 + Math.sin(z * 7 - x * 11 + i) * .007 - x * x * .05)
      bv.setX(k, bv.getX(k) * (1 + Math.sin(z * 31) * .025 + Math.sin(z * 11) * .02))
    }
    board.computeVertexNormals()
    sheet.add(new T.Mesh(board, aged(['#6c675c', '#4c463a', '#474741'][i % 3])))
    const x = i ? (r() - .5) * width * .5 : -width * .02
    const z = i ? -length * (.3 + .65 * (i + r() * .5) / sheets) : -length * .3, y = -drop - (i ? .1 : .22) - r() * .06
    sheet.position.set(x, y, z)
    const tip = i ? [(r() - .5) * .25, (r() - .5) * .5, .3 + (r() - .5) * .25] : [-.55, -.85, -.28]
    sheet.rotation.set(tip[0], tip[1], tip[2])
    sheet.updateMatrix()
    g.add(sheet)
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      const corner = new T.Vector3(side * wide * .42, 0, end * long * .42).applyMatrix4(sheet.matrix)
      wire(g, [corner.toArray(), [corner.x * .96, -drop + .02, barAt(corner.z)]], .0035, '#8a7a5c')
    }
  }
  // What holds the runs together, on a second run of chance so the cables above stay where they were: turns of
  // black and pale tape round the heavy bunches, their loose ends hanging, and white porcelain reels on the bars.
  const s = random(seed + 77)
  const tape = new T.TorusGeometry(1, .22, 5, 10)
  for (let i = 0; i < 26; i++) {
    // Along the main trunk, from its first lashing to its last.
    const t = s(), from = new T.Vector3(-width * .22, -drop * .8, -length * .09), to = new T.Vector3(width * .14, -drop - .16, -length * .17)
    const at = from.lerp(to, t).add(new T.Vector3((s() - .5) * .13, (s() - .5) * .13, (s() - .5) * .05))
    const turn = new T.Mesh(tape.clone(), paint(i % 4 ? '#151413' : '#a9a08a'))
    turn.position.copy(at); turn.scale.setScalar(.014 + s() * .014); turn.rotation.set(s() * .7, .9 + s() * .6, s())
    g.add(turn)
    if (i % 3 === 0) wire(g, [[at.x, at.y - .015, at.z], [at.x + (s() - .5) * .05, at.y - .07, at.z], [at.x + (s() - .5) * .08, at.y - .1 - s() * .09, at.z]], .002, '#a9a08a')
  }
  const reel = new T.LatheGeometry([[0, 0], [.016, 0], [.022, .008], [.012, .018], [.012, .028], [.022, .038], [.016, .046], [0, .046]].map(([x, y]) => new T.Vector2(x, y)), 12)
  const porcelain = paint('#d8d5c6')
  for (let i = 1; i < bars; i++) for (let n = 0; n < 4; n++) {
    const x = (n / 3 - .5) * width * .82 + (s() - .5) * .08
    const insulator = new T.Mesh(reel.clone(), porcelain)
    insulator.position.set(x, -drop - .05, -i * step)
    insulator.rotation.z = (s() - .5) * .5
    g.add(insulator)
    wire(g, [[x - .09, -drop + .03, -i * step + .1], [x, -drop - .022, -i * step + .016], [x + .1, -drop + .03, -i * step - .12]], .0028, jackets[n], 'fixed')
  }
  // Dead ends snapped off and left on the bars: each juts out stiff, breaks at a sharp elbow and some show
  // a stub of dulled copper where the sheath has crumbled back.
  const d = random(seed + 191)
  for (let n = 0; n < count * .45; n++) {
    const bar = barAt(-d() * length * .8), x = (d() - .5) * width * .8, radius = .0025 + d() * .0035
    const foot = new T.Vector3(x, -drop + .02, bar)
    const elbow = new T.Vector3(x + (d() - .5) * .16, -drop - .02 - d() * .08, bar + (d() - .5) * .18)
    const tip = elbow.clone().add(new T.Vector3((d() - .5) * .16, .03 - d() * .13, (d() - .5) * .16))
    for (const [a, b] of [[foot, elbow], [elbow, tip]]) wire(g, [a.toArray(), a.clone().lerp(b, .5).toArray(), b.toArray()], radius, jackets[n % 5])
    if (n % 3 === 0) {
      const bare = tip.clone().sub(elbow).setLength(.012 + d() * .012).add(tip)
      wire(g, [tip.toArray(), bare.toArray()], radius * .45, '#8c5f3c', 'fixed')
    }
  }
  if (gleam) g.traverse(o => { if (o instanceof T.Mesh && !Array.isArray(o.material)) o.material = sheen(o.material) })
  return g
}
