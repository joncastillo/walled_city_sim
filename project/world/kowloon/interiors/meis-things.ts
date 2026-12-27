// Mei's home only: her beds, washing, curtain, table, bags and washer, built with real cloth, paint and tin after
// the photo of a crowded family room (public/references/study-6.jpg). Each has its back to -Z and its origin on the
// floor, like the other kinds in furnishing.ts.
import * as T from 'three'
import { suspend } from '../../../../engine/cloth'
import { crt } from '../../../components/household/crt'
import { fanRotor } from '../../../components/household/wall-fan/rotor'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { about, tag } from '../../../../engine/tag'
import { tiedCurtain } from '../../../components/household/tied-curtain'
import { bedNet, runner } from '../../../components/household/cloth/sheer-shapes'
import { crowdedWall } from '../../../components/household/crowded-wall'
import { washing } from '../../../components/household/washing'
import { quilted, stitches, type Surface } from '../../../components/household/cloth/quilted'
import { memo, worn, printed, cloth, plain, solid, flower, type Draw } from '../../../components/household/cloth/print'

type XYZ = [number, number, number]
const redIron = () => printed('redIron', 64, 256, (c, r) => {
  c.fillStyle = '#7c2620'; c.fillRect(0, 0, 64, 256)
  for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? 'rgba(45,18,10,.45)' : 'rgba(170,90,60,.4)'; c.fillRect(r() * 64, r() * 256, 1 + r() * 3, 1 + r() * 6) }
  // Knocks take the paint off: an orange rim of rust round bare dark iron, or bare grey metal.
  for (let i = 0; i < 26; i++) {
    const x = r() * 64, y = r() * 256, w = 1.2 + r() * 3, h = 1.2 + r() ** 2 * 7
    c.fillStyle = '#8a5030'; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill()
    c.fillStyle = i % 3 ? '#2e1c14' : '#6e655a'; c.beginPath(); c.ellipse(x + .4, y + .5, w * .55, h * .6, 0, 0, 7); c.fill()
  }
  // And hands have rubbed it thin where they take hold.
  for (const y of [70, 190]) { const rub = c.createLinearGradient(0, y - 30, 0, y + 30); rub.addColorStop(0, 'rgba(225,160,130,0)'); rub.addColorStop(.5, 'rgba(225,160,130,.32)'); rub.addColorStop(1, 'rgba(225,160,130,0)'); c.fillStyle = rub; c.fillRect(0, y - 30, 64, 60) }
}, .5)
// The blue and white striped sheet, the orange flowered blanket, the ochre pillow with its plaid towel and the
// blue checked quilt of the photo.
const sheet = () => cloth('sheet', 256, 256, (c, r) => {
  c.fillStyle = '#d8d3c1'; c.fillRect(0, 0, 256, 256)
  c.fillStyle = 'rgba(78,112,160,.78)'
  for (let x = 0; x < 256; x += 64) { c.fillRect(x, 0, 20, 256); c.fillRect(x + 28, 0, 3, 256); c.fillRect(x + 36, 0, 3, 256) }
  c.fillStyle = 'rgba(78,112,160,.3)'
  for (let y = 0; y < 256; y += 64) c.fillRect(0, y, 256, 14)
  c.globalAlpha = .5
  for (let i = 0; i < 26; i++) {
    const x = 80 + r() * 96, y = r() * 256
    c.fillStyle = '#6f8062'; c.beginPath(); c.ellipse(x + 7, y + 6, 8, 3, .7, 0, 7); c.fill()
    flower(c, x, y, 3.5 + r() * 4, i % 3 ? '#b4626a' : '#c78a72', '#8a6a3a')
  }
  c.globalAlpha = 1
  // Seams, where two old sheets were joined.
  c.fillStyle = 'rgba(70,60,48,.3)'
  c.fillRect(76, 0, 2, 256); c.fillRect(178, 0, 2, 256)
  worn(c, r, 256, 256, 1.4)
})

const blanket = (key = 'orange', ground = '#b4572e', petal = '#e2ab72') => cloth(key, 256, 256, (c, r) => {
  c.fillStyle = ground; c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 26; i++) {
    const x = r() * 256, y = r() * 256
    c.strokeStyle = petal; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 24, y - 8, x + 18, y + 26, x + 40, y + 20); c.stroke()
    flower(c, x, y, 7 + r() * 7, petal, ground)
  }
  worn(c, r, 256, 256)
})
const plaid = () => cloth('plaid', 256, 256, (c, r) => {
  c.fillStyle = '#c9a15c'; c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 256; i += 48) for (const [o, w, color] of [[0, 14, 'rgba(110,34,28,.62)'], [19, 3, 'rgba(240,226,190,.7)'], [27, 6, 'rgba(52,54,40,.45)']] as const) {
    c.fillStyle = color; c.fillRect(i + o, 0, w, 256); c.fillRect(0, i + o, 256, w)
  }
  worn(c, r, 256, 256)
}, .4)
// A woven blanket's face and its reverse, where ground and flowers change places.
const twoSided = (key?: string, ground = '#b4572e', petal = '#e2ab72'): [T.Material, T.Material] =>
  [blanket(key, ground, petal), blanket((key ?? 'orange') + '-back', petal, ground)]
// The same print laid several times across a cloth.
function repeated(material: T.MeshStandardMaterial, times: number) {
  material.map!.repeat.set(times, times)
  return material
}
const checked = () => repeated(cloth('checked', 512, 512, (c, r) => {
  c.fillStyle = '#e0dccb'; c.fillRect(0, 0, 512, 512)
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
    const blue = (x + y) % 2 === 0, cx = x * 128 + 64, cy = y * 128 + 64, leaf = blue ? '#8aa3cc' : '#4f6ea8', ground = blue ? '#2b4f8f' : '#e0dccb'
    if (blue) { c.fillStyle = ground; c.fillRect(x * 128, y * 128, 128, 128) }
    c.fillStyle = leaf
    for (let k = 0; k < 8; k++) { const t = Math.PI * k / 4, far = k % 2 ? 44 : 34; c.beginPath(); c.ellipse(cx + Math.cos(t) * far, cy + Math.sin(t) * far, 19, 8, t, 0, Math.PI * 2); c.fill() }
    flower(c, cx, cy, 15, leaf, ground)
  }
  worn(c, r, 512, 512)
}, .35), 2)

function add(g: T.Group, geometry: T.BufferGeometry, material: T.Material, [x, y, z]: XYZ = [0, 0, 0]) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  g.add(mesh)
  return mesh
}
function tube(g: T.Group, points: XYZ[], radius: number, material: T.Material, tension = .5) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', tension)
  return add(g, new T.TubeGeometry(path, Math.max(2, points.length * 5), radius, 6), material)
}
const stick = (g: T.Group, a: XYZ, b: XYZ, radius: number, material: T.Material, sides = 10) => {
  const from = new T.Vector3(...a), to = new T.Vector3(...b)
  const mesh = add(g, new T.CylinderGeometry(radius, radius, from.distanceTo(to), sides), material, from.clone().lerp(to, .5).toArray() as XYZ)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize())
  return mesh
}
function reshape(geometry: T.BufferGeometry, move: (p: T.Vector3) => void) {
  const at = geometry.attributes.position, p = new T.Vector3()
  for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i); move(p); at.setXYZ(i, p.x, p.y, p.z) }
  geometry.computeVertexNormals()
  return geometry
}
// A stuffed cushion: full in the middle, thin at the seams, creased where a head has been.
function cushion(w: number, h: number, d: number, seed: number) {
  return reshape(new T.SphereGeometry(1, 24, 18), p => {
    const square = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e
    const x = square(p.x, .42), z = square(p.z, .42)
    const full = (1 - .72 * Math.max(Math.abs(x), Math.abs(z)) ** 4)
    const crease = .09 * Math.sin(x * 9 + z * 4 + seed) * Math.sin(z * 7 - x * 3) - .3 * Math.exp(-(x * x + z * z) * 5) * Math.max(0, p.y)
    p.set(x * w / 2, square(p.y, .8) * h / 2 * full * (1 + crease), z * d / 2)
  })
}
// The height of the pillow's top at x, z from its centre, so that a towel can be laid on it.
function pillowTop(x: number, z: number, w: number, h: number, d: number, seed: number) {
  const end = Math.min(1, Math.abs(z) / (d / 2)), wide = w / 2 * (1 - .45 * end ** 9) * (1 + .03 * Math.sin(z / (d / 2) * 8 + seed))
  const sx = Math.max(-1, Math.min(1, x / wide)), sz = Math.max(-1, Math.min(1, z / (d / 2)))
  const py = Math.sqrt(Math.max(0, 1 - sx ** 4 - Math.abs(sz) ** (2 / .34)))
  const full = (1 - .55 * Math.abs(sx) ** 3) * (1 - .72 * end ** 9)
  const crease = .1 * end ** 3 * Math.sin(sx * 14 + seed) + .05 * Math.sin(sx * 6 + sz * 9 + seed * 2) * Math.sin(sz * 4 - sx * 7)
  const dent = .34 * Math.exp(-((sx - .15) ** 2 * 5 + sz * sz * 3))
  return py ** .75 * h / 2 * full * (1 + crease - dent)
}
// A cotton pillow slumped under its own weight: squared corners, a sunk middle and creases running into the ends.
function pillow(w: number, h: number, d: number, seed: number) {
  return reshape(new T.SphereGeometry(1, 64, 48), p => {
    const square = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e
    const x = square(p.x, .5), z = square(p.z, .34), end = Math.abs(z)
    // Gathered to a narrow neck at both ends.
    const pinch = 1 - .72 * end ** 9
    const full = (1 - .55 * Math.abs(x) ** 3) * pinch
    const crease = .1 * end ** 3 * Math.sin(x * 14 + seed) + .05 * Math.sin(x * 6 + z * 9 + seed * 2) * Math.sin(z * 4 - x * 7)
    const dent = .34 * Math.exp(-((x - .15) ** 2 * 5 + z * z * 3)) * Math.max(0, p.y)
    const up = square(p.y, .75) * h / 2 * full * (1 + crease - dent)
    // It lies flat on the sheet and bulges upward.
    p.set(x * w / 2 * (1 - .45 * end ** 9) * (1 + .03 * Math.sin(z * 8 + seed)), up > 0 ? up : up * .35, z * d / 2)
  })
}
const pillowCase = () => cloth('pillow-case', 256, 256, (c, r) => {
  c.fillStyle = '#c29a55'; c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 18; i++) {
    const x = r() * 256, y = r() * 256, size = 12 + r() * 34, stain = c.createRadialGradient(x, y, 1, x, y, size)
    stain.addColorStop(0, 'rgba(96,62,24,' + (.1 + r() * .18) + ')'); stain.addColorStop(1, 'rgba(96,62,24,0)')
    c.fillStyle = stain; c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  c.strokeStyle = 'rgba(90,60,26,.4)'; c.lineWidth = 2; c.setLineDash([5, 4])
  for (const y of [22, 234]) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke() }
  c.setLineDash([])
  worn(c, r, 256, 256, 1.4)
}, .5)
// The mattress cover under the sheet: narrow grey-blue ticking, yellowed and stained.
const ticking = () => cloth('ticking', 256, 128, (c, r) => {
  c.fillStyle = '#bfb69c'; c.fillRect(0, 0, 256, 128)
  for (let x = 0; x < 256; x += 16) { c.fillStyle = 'rgba(70,84,104,.55)'; c.fillRect(x, 0, 4, 128); c.fillRect(x + 7, 0, 1, 128) }
  for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(128,92,42,.14)'; c.beginPath(); c.ellipse(r() * 256, r() * 128, 6 + r() * 22, 4 + r() * 12, r() * 3, 0, 7); c.fill() }
  worn(c, r, 256, 128, 1.4)
}, .4)
// A cloth over a mattress top: flat with soft creases, falling over the long sides.
function cover(w: number, d: number, drop: number, seed: number) {
  const r = random(seed), a = r() * 6, b = r() * 6
  const sheet = new T.PlaneGeometry(w + .02, d + drop * 2, 40, 30).rotateX(-Math.PI / 2)
  return reshape(sheet, p => {
    const over = Math.max(0, Math.abs(p.z) - d / 2), side = Math.sign(p.z)
    const crease = .004 * Math.sin(p.x * 17 + p.z * 9 + a) + .003 * Math.sin(p.z * 31 - p.x * 7 + b) + .002 * Math.sin(p.x * 43 + b)
    // The ends wander: nobody lays a cloth square.
    if (Math.abs(p.x) > w / 2) p.x += .006 * (Math.sin(p.z * 23 + a) + .6 * Math.sin(p.z * 57 + b))
    if (over > 0) {
      const fold = Math.sin(p.x * 29 + a + Math.sin(p.x * 11 + b))
      p.set(p.x, -over * (1 + .1 * Math.sin(p.x * 13 + b)) + .006, side * (d / 2 + .008 + (.009 + .009 * fold) * over / drop))
    } else p.y = .008 + crease
  })
}
// A blanket rolled up: the cloth wound round itself, sagging and wrinkled, its stitched hem showing at each end.
function rolled(g: T.Group, long: number, radius: number, material: T.Material, seed: number, at: XYZ, turn: number) {
  const roll = new T.Group()
  roll.position.set(...at)
  roll.rotation.y = turn
  g.add(roll)
  const r = random(seed), a = r() * 6, b = r() * 6, turns = 2.3
  // A point of the winding: u along the roll (-1 to 1), v outwards from the heart (0 to 1).
  const point = (u: number, v: number, p: T.Vector3) => {
    const angle = v * turns * Math.PI * 2 - turns * Math.PI * 2 - Math.PI / 2
    const wrinkle = 1 + .09 * Math.sin(u * 11 + angle * 2 + a) + .06 * Math.sin(u * 23 - angle * 3 + b)
    const reach = radius * (.25 + .75 * v) * wrinkle * (1 - .2 * u ** 4)
    const flat = Math.max(-.62 * radius, Math.sin(angle) * reach * .8)
    return p.set(u * long / 2 + .018 * Math.sin(angle + a) * u, flat + radius * .62 + .012 * Math.sin(u * 4 + b), Math.cos(angle) * reach * 1.15 + .022 * Math.sin(u * 3.4 + a))
  }
  const wound = new T.PlaneGeometry(1, 1, 40, 90), position = wound.attributes.position, uv = wound.attributes.uv, p = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), v = uv.getY(i)
    point(u * 2 - 1, v, p)
    position.setXYZ(i, p.x, p.y, p.z)
    uv.setXY(i, u * long * 2, v * 2.4)
  }
  wound.computeVertexNormals()
  add(roll, wound, material)
  const hem = plain('#7d3420', .2)
  for (const end of [-1, 1]) {
    const edge = Array.from({ length: 40 }, (_, i) => point(end, i / 39, new T.Vector3()).toArray() as XYZ)
    tube(roll, edge, .0065, hem)
  }
  tube(roll, Array.from({ length: 24 }, (_, i) => point(i / 11.5 - 1, 1, new T.Vector3()).toArray() as XYZ), .006, hem)
}
// Faded blue cotton drill: the diagonal of the weave, paler where it rubs and darker with grease.
const drill = () => cloth('work-blue', 256, 256, (c, r) => {
  c.fillStyle = '#566a88'; c.fillRect(0, 0, 256, 256)
  c.strokeStyle = 'rgba(200,210,224,.13)'; c.lineWidth = 1
  for (let x = -256; x < 256; x += 4) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 256, 256); c.stroke() }
  for (let i = 0; i < 34; i++) {
    const x = r() * 256, y = r() * 256, size = 8 + r() * 34, patch = c.createRadialGradient(x, y, 0, x, y, size)
    patch.addColorStop(0, i % 3 ? 'rgba(176,190,208,.3)' : 'rgba(30,28,30,.28)'); patch.addColorStop(1, 'rgba(90,100,120,0)')
    c.fillStyle = patch; c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  worn(c, r, 256, 256, 1.2)
}, .6)
// A work jacket dropped face up on the bed: two fronts with a buttoned opening, collar, patch pockets and two
// empty sleeves, one flung out and one folded across. Its collar is towards -Z.
function garment(g: T.Group, at: XYZ, turn: number) {
  const cotton = drill(), seam = plain('#475873', .25), thread = plain('#8e949c', .1), lining = plain('#8a94a0', .25)
  const piece = new T.Group()
  piece.position.set(...at)
  piece.rotation.y = turn
  g.add(piece)
  const creased = (x: number, z: number) => .006 * Math.sin(x * 41 + z * 17) * Math.sin(z * 29 - x * 13 + 1) + .003 * Math.sin(z * 67 + x * 23)
  // A front of the jacket, s = -1 or 1: from the opening out to the side seam, shoulders sloping from the neck.
  const front = (s: number, x: number, z: number) => .012 + creased(x, z) + .007 * Math.max(0, 1 - (x / .15) ** 2) + (s > 0 ? .004 : 0)
  for (const s of [-1, 1]) {
    const panel: Surface = (u, v, p) => {
      const across = s < 0 ? 1 - u : u, neck = -.17 + .045 * across ** 1.5, hem = .2 + .012 * Math.sin(across * 4 + s)
      const z = neck + (hem - neck) * v, wide = .125 + .018 * v - .012 * Math.sin(v * Math.PI)
      // The opening parts in a V below the collar.
      const open = .034 * Math.max(0, 1 - v / .3) + .002
      const x = s * (open + (wide - open) * across)
      p.set(x, front(s, x, z), z)
      return [x, z]
    }
    quilted(piece, panel, { thick: .009, face: cotton, edge: seam, rim: .52, nu: 14, nv: 24 })
    const line = (points: [number, number][]) => stitches(piece, points.map(([x, z]) => new T.Vector3(x, front(s, x, z) + .0052, z)), thread)
    line(Array.from({ length: 12 }, (_, i): [number, number] => [s * .017, -.08 + i * .024]))
    line(Array.from({ length: 8 }, (_, i): [number, number] => [s * (.022 + i * .0145), .172]))
    // A patch pocket, stitched down on three sides, its mouth gaping a little.
    const pocket: Surface = (u, v, p) => {
      const x = s * .072 + (u - .5) * .078, z = .065 + v * .085
      p.set(x, front(s, x, z) + .0075 + .006 * (1 - v) * Math.sin(u * Math.PI), z)
      return [x, z]
    }
    quilted(piece, pocket, { thick: .004, face: cotton, edge: seam, rim: .52, nu: 8, nv: 8 })
    const corner = (x: number, z: number) => new T.Vector3(s * .072 + x, front(s, s * .072 + x, z) + .0102, z)
    for (const run of [[[-.033, .07], [-.033, .11], [-.033, .144]], [[-.033, .144], [0, .144], [.033, .144]], [[.033, .144], [.033, .11], [.033, .07]]])
      stitches(piece, run.map(([x, z]) => corner(x, z)), thread)
    // The turned-down collar, a pointed leaf each side.
    const collar: Surface = (u, v, p) => {
      const across = s < 0 ? 1 - u : u, x = s * (.012 + .072 * across)
      const z = -.175 + .035 * across + v * (.03 + .032 * Math.sin(across * Math.PI * .65))
      p.set(x, front(s, x, z) + .011 + .007 * (1 - v), z)
      return [x, z]
    }
    quilted(piece, collar, { thick: .006, face: cotton, edge: seam, rim: .52, nu: 8, nv: 6 })
  }
  // The pale lining and its label show in the V.
  quilted(piece, (u, v, p) => {
    const z = -.172 + v * .11, x = (u - .5) * .085 * (1 - v * .9)
    p.set(x, .007 + creased(x, z), z)
    return [x, z]
  }, { thick: .003, face: lining, edge: lining, nu: 6, nv: 8 })
  add(piece, new T.BoxGeometry(.026, .0015, .014), plain('#d9d3bf', .1), [0, .0125, -.15])
  for (let i = 0; i < 5; i++) {
    const z = -.055 + i * .052, y = front(1, .009, z) + .0065
    add(piece, new T.CylinderGeometry(.0085, .0085, .0035, 16), solid('#2c2a28', .35), [.009, y, z])
    for (const x of [-.0022, .0022]) add(piece, new T.SphereGeometry(.0013, 6, 4), thread, [.009 + x, y + .002, z])
  }
  // The sleeves lie flat, creased at the elbow, narrowing to a buttoned cuff.
  const sleeves: XYZ[][] = [
    [[-.11, .014, -.105], [-.172, .012, -.045], [-.182, .01, .05], [-.152, .01, .135]],
    [[.112, .018, -.105], [.185, .02, -.03], [.11, .048, .035], [-.035, .042, .012]],
  ]
  for (const path of sleeves) {
    const curve = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p)), false, 'centripetal')
    const along = curve.getLength()
    const strip = (from: number, to: number, lift: number, grow: number): Surface => (u, v, p) => {
      const t = Math.min(1, from + (to - from) * u), centre = curve.getPointAt(t), ahead = curve.getTangentAt(t)
      const wide = (.074 - .026 * t + grow) * (1 + .035 * Math.sin(t * 19)), across = (v - .5) * wide
      // Across the sleeve, to the right of the way it runs.
      const side = new T.Vector3(-ahead.z, 0, ahead.x).normalize()
      p.copy(centre).addScaledVector(side, across)
      p.y += lift + .008 * Math.sin(v * Math.PI) + .002 * Math.sin(t * 47 + across * 60) * Math.exp(-((t - .5) ** 2) * 14)
      return [t * along, across]
    }
    quilted(piece, strip(0, 1, 0, 0), { thick: .009, face: cotton, edge: seam, rim: .52, nu: 30, nv: 8 })
    quilted(piece, strip(.87, 1, .004, .006), { thick: .01, face: cotton, edge: seam, rim: .52, nu: 6, nv: 8 })
    const point = new T.Vector3()
    for (const [v, lift] of [[.5, .0055], [.14, .006]]) {
      const run = Array.from({ length: 16 }, (_, i) => { strip(0, .85, 0, 0)(i / 15, v, point); return point.clone().setY(point.y + lift) })
      stitches(piece, run, thread)
    }
    strip(.945, .945, .004, .006)(0, .5, point)
    add(piece, new T.CylinderGeometry(.0065, .0065, .003, 14), solid('#2c2a28', .35), [point.x, point.y + .0062, point.z])
  }
}
// A cloth thrown over a rail that runs along Z: both halves hang, creased, one longer than the other.
function thrown(g: T.Group, at: XYZ, width: number, color: string) {
  const piece = new T.Group()
  piece.position.set(...at)
  g.add(piece)
  const hang: Surface = (u, v, p) => {
    const flat = (u - .5) * .42, z = (v - .5) * width, along = flat + .03, out = Math.abs(along), side = Math.sign(along) || 1
    const fold = Math.sin(z * 52 + side) * Math.min(1, out / .08), turn = .028 * Math.PI / 2
    if (out < turn) p.set(Math.sin(along / .028) * .028, Math.cos(along / .028) * .028, z)
    else p.set(side * (.028 + .012 * fold * (out - turn) / .15 + (out - turn) * .06), -(out - turn) * (1 + .08 * Math.sin(z * 17)), z * (1 - (out - turn) * .9))
    return [flat, z]
  }
  const cotton = plain(color, .6)
  quilted(piece, hang, { thick: .005, face: cotton, edge: cotton, nu: 32, nv: 16 })
  // The double row of the hem at each end.
  const point = new T.Vector3()
  for (const u of [.04, .96]) stitches(piece, Array.from({ length: 17 }, (_, i) => {
    hang(u, i / 16, point)
    return point.clone().setX(point.x + Math.sign(point.x) * .0034)
  }), plain('#b0a58c', .1))
}
// A blanket pushed back and left: one thick cloth with soft folds that die out at its foot, a corner turned back
// to show the paler side, its front edge slipping over the side of the mattress at 'lip'.
function thrownBack(g: T.Group, [left, right]: [number, number], [back, front]: [number, number], y: number, lip: number, face: T.Material, under: T.Material, seed: number) {
  const r = random(seed), a = r() * 6, b = r() * 6, thick = .014
  // The fold of the turned corner, 'cut' metres in from it each way.
  const cut = .25, fold = .016
  const surface: Surface = (u, v, p) => {
    const flat = left + (right - left) * u + .012 * Math.sin(v * 7 + a) * (u * 2 - 1)
    const deep = back + (front - back) * v + v * (.018 * Math.sin(u * 8 + b) + .009 * Math.sin(u * 17 + a))
    let x = flat, z = deep, up = 0
    // Distance past the fold line, towards the corner.
    const past = (flat - right + deep - front + cut) / Math.SQRT2
    if (past > 0) {
      const angle = Math.min(Math.PI, past / fold)
      const reach = angle < Math.PI ? fold * Math.sin(angle) : fold * Math.PI - past
      x += (reach - past) / Math.SQRT2
      z += (reach - past) / Math.SQRT2
      up = fold * (1 - Math.cos(angle))
    }
    const body = Math.max(0, 1 - u) ** .5 * Math.min(1, u * 5 + .25) * Math.sin(Math.PI * Math.min(.92, .12 + v * .8))
    const ridge = (w: number) => Math.max(0, Math.sin(w)) ** 2
    const folds = .042 * ridge((x + z * .7) * 19 + a) + .024 * ridge((x * .5 - z) * 31 + b) + .006 * Math.sin(x * 47 + z * 29)
    const over = Math.max(0, z - lip), round = .032, turn = Math.min(Math.PI / 2, over / round)
    p.set(x, y + thick / 2 + Math.max(0, folds) * body * (over ? Math.max(0, 1 - over / .04) : 1) + up
      - round * (1 - Math.cos(turn)) - Math.max(0, over - round * Math.PI / 2), over ? lip + round * Math.sin(turn) + .006 * Math.sin(x * 33) * turn : z)
    return [flat, deep]
  }
  const binding = plain('#b4855c', .25)
  quilted(g, surface, { thick, face, back: under, edge: binding, nu: 56, nv: 40 })
  // Two rows of stitching hold the binding down.
  const point = new T.Vector3(), lift = (u: number, v: number) => { surface(u, v, point); return point.clone().setY(point.y + thick / 2 + .001) }
  for (const v of [.04, .96]) stitches(g, Array.from({ length: 30 }, (_, i) => lift(.03 + i / 29 * .66, v)), binding)
  stitches(g, Array.from({ length: 20 }, (_, i) => lift(.035, .04 + i / 19 * .92)), binding)
}
const slab = (g: T.Group, size: XYZ, at: XYZ, material: T.Material, round = .015) => add(g, new RoundedBoxGeometry(...size, 2, Math.min(round, ...size.map(s => s * .45))), material, at)

// A tin with its printed label, standing on y.
const label = (key: string, draw: Draw) => printed('tin-' + key, 256, 128, draw, .4)
const campbell = () => label('campbell', (c, r) => {
  c.fillStyle = '#b4211e'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#e8e2d0'; c.fillRect(0, 64, 256, 64)
  c.textAlign = 'center'
  for (const x of [64, 192]) {
    c.fillStyle = '#f2ecdc'; c.font = 'italic 34px "Segoe Script", cursive'; c.fillText("Campbell's", x, 44, 118)
    c.fillStyle = '#b4211e'; c.font = 'bold 28px Georgia'; c.fillText('SOUP', x, 108)
    c.fillStyle = '#c9a54a'; c.beginPath(); c.arc(x, 66, 11, 0, Math.PI * 2); c.fill()
  }
  worn(c, r, 256, 128)
})
const soy = () => label('soy', (c, r) => {
  c.fillStyle = '#b02a20'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#e9d9a8'; c.fillRect(0, 14, 256, 5); c.fillRect(0, 108, 256, 5)
  c.textAlign = 'center'; c.font = 'bold 40px "Microsoft JhengHei", serif'
  for (const x of [64, 192]) { c.fillText('生抽王', x, 72, 110); c.font = '20px serif'; c.fillText('珠江橋牌', x, 98); c.font = 'bold 40px "Microsoft JhengHei", serif' }
  worn(c, r, 256, 128)
})
function tin(g: T.Group, x: number, y: number, z: number, radius: number, high: number, material: T.Material, turn: number) {
  const steel = solid('#9a9a8e', .38, .65)
  add(g, new T.CylinderGeometry(radius, radius, high, 20, 1, true), material, [x, y + high / 2, z]).rotation.y = turn
  for (const h of [.004, high]) {
    add(g, new T.CylinderGeometry(radius * .94, radius * .94, .004, 20), steel, [x, y + h - .002, z])
    add(g, new T.TorusGeometry(radius, .0032, 6, 20).rotateX(Math.PI / 2), steel, [x, y + h, z])
  }
}
function bottle(g: T.Group, x: number, z: number, turn: number) {
  const glass = solid('#2b1a10', .15, .1)
  const outline = [[0, 0], [.034, 0], [.036, .012], [.036, .15], [.028, .185], [.013, .21], [.012, .25], [.015, .253], [0, .253]]
  add(g, new T.LatheGeometry(outline.map(([r, h]) => new T.Vector2(r, h)), 16), glass, [x, 0, z])
  add(g, new T.CylinderGeometry(.0367, .0367, .07, 16, 1, true), soy(), [x, .09, z]).rotation.y = turn
  add(g, new T.CylinderGeometry(.015, .015, .022, 12), solid('#a5241c', .4), [x, .256, z])
}
function underBed(g: T.Group, length: number, depth: number) {
  about(g, 'home-steel-tins', () => {
    const r = random(9), front = depth / 2 - .045
    for (let i = 0; i < 3; i++) tin(g, -.55 + i * .085, 0, front - r() * .03, .037, .105, campbell(), r() * 6)
    tin(g, -.51, .105, front - .02, .037, .105, campbell(), 1.3)
    for (let i = 0; i < 3; i++) bottle(g, -.24 + i * .085, front - r() * .08, r() * 6)
    tin(g, .12, 0, front - .12, .11, .23, printed('biscuit', 256, 128, (c, random) => {
      c.fillStyle = '#41607a'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#d9b45a'; c.fillRect(0, 12, 256, 6); c.fillRect(0, 108, 256, 6)
      for (let i = 0; i < 8; i++) flower(c, i * 32 + 16, 62, 9, '#e7d8b4', '#a5402f')
      worn(c, random, 256, 128, 2)
    }, .45), 0)
  })
  about(g, 'home-boxes', () => {
    slab(g, [.34, .2, .42], [length / 2 - .28, .1, 0], plain('#8a6a40', .8), .008).rotation.y = .06
    const basin = new T.LatheGeometry([[0, 0], [.14, 0], [.19, .09], [.205, .095], [.188, .1], [.135, .012], [0, .012]].map(([a, b]) => new T.Vector2(a, b)), 28)
    add(g, basin, solid('#8e2f26', .3), [-.62, 0, -.08])
  })
}
// An angle-iron bed of the photo: round red posts with bent head and foot rails, slats, mattress, striped sheet.
function frame(g: T.Group, length: number, depth: number, tiers: number[], top: number) {
  const iron = redIron(), x = length / 2, z = depth / 2
  about(g, 'home-bunk-frame', () => {
    for (const end of [-x, x]) {
      tube(g, [[end, 0, -z], [end, top * .55, -z], [end, top - .09, -z], [end, top - .012, -z + .07], [end, top + .03, 0], [end, top - .012, z - .07], [end, top - .09, z], [end, top * .55, z], [end, 0, z]], .021, iron, .25)
      for (const lift of tiers) {
        stick(g, [end, lift + .24, -z], [end, lift + .24, z], .011, iron)
        for (let k = 1; k < 5; k++) stick(g, [end, lift, -z + depth * k / 5], [end, lift + .24, -z + depth * k / 5], .0075, iron, 6)
      }
      for (const side of [-z, z]) add(g, new T.CylinderGeometry(.024, .028, .03, 12), solid('#2a211c', .8), [end, .015, side])
      // A welded collar and a coach bolt where each side rail meets its post.
      for (const lift of tiers) for (const side of [-z, z]) {
        add(g, new T.CylinderGeometry(.027, .027, .075, 14), iron, [end, lift - .028, side])
        add(g, new T.CylinderGeometry(.009, .009, .012, 8).rotateX(Math.PI / 2), solid('#4a3a2e', .5, .6), [end, lift - .028, side + Math.sign(side) * .028])
      }
    }
    for (const lift of tiers) {
      for (const side of [-z, z]) slab(g, [length, .055, .025], [0, lift - .028, side], iron, .004)
      slab(g, [length - .04, .018, depth - .02], [0, lift, 0], plain('#8a6b45', 1), .004)
      slab(g, [length - .05, .09, depth - .04], [0, lift + .054, 0], ticking(), .035)
      // Piped seams round the mattress, and the tufting thread along its sides.
      for (const side of [-1, 1]) {
        const edge = side * (depth / 2 - .022)
        for (const h of [.018, .09]) tube(g, Array.from({ length: 13 }, (_, i): XYZ => [(i / 12 - .5) * (length - .09), lift + h + Math.sin(i * 2.3 + lift * 9) * .0022, edge]), .0042, plain('#8d8672', .5), .5)
        for (let i = 0; i < 8; i++) add(g, new T.SphereGeometry(.007, 8, 6), plain('#6d6656', .5), [(i / 7 - .5) * (length - .28), lift + .054, edge + side * .002])
      }
    }
  })
  about(g, 'home-blanket', () => {
    for (const lift of tiers) add(g, cover(length - .06, depth - .04, .085, Math.round(lift * 100)), sheet(), [0, lift + .103, 0])
  })
}
function ladder(g: T.Group, x: number, z: number, top: number) {
  const iron = redIron()
  about(g, 'home-bunk-ladder', () => {
    for (const side of [x, x + .24]) stick(g, [side, .02, z + .05], [side, top, z], .013, iron)
    for (let h = .28; h < top - .1; h += .27) stick(g, [x, h, z + .045], [x + .24, h, z + .045], .012, iron)
  })
}
function bedding(g: T.Group, length: number, depth: number, lift: number, [throwOn, under]: [T.Material, T.Material], seed: number) {
  const top = lift + .11
  about(g, 'home-pillow', () => {
    const stuffed = pillow(.34, .175, depth - .24, seed), lie = new T.Euler(0, .09, .05)
    const rest = new T.Vector3(length / 2 - .23, top + .028, 0)
    add(g, stuffed, pillowCase(), rest.toArray()).rotation.copy(lie)
    // The piped seam round the case.
    const seam = Array.from({ length: 41 }, (_, i) => {
      const a = i / 40 * Math.PI * 2, square = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e
      const x = square(Math.cos(a), .5), z = square(Math.sin(a), .34), end = Math.abs(z)
      return new T.Vector3(x * .17 * (1 - .45 * end ** 9), 0, z * (depth - .24) / 2).applyEuler(lie).add(rest).toArray() as XYZ
    })
    tube(g, seam, .0018, plain('#b59048', .2))
    // The mouth of the case is tied off with tape at each end.
    for (const end of [-1, 1]) {
      const z = end * (depth - .24) / 2
      add(g, new T.TorusGeometry(.017, .005, 6, 14), plain('#e4ddc8', .6), [rest.x + end * .02, rest.y, z * .985]).rotation.y = .09
      for (const lean of [-1, 1]) tube(g, [[rest.x + end * .02, rest.y, z], [rest.x + end * .02 + lean * .03, top + .016, z + end * .018], [rest.x + end * .02 + lean * .045, top + .004, z + end * .012]], .0028, plain('#e4ddc8', .6))
    }
    // A plaid towel over the case, lying on the pillow's own shape, fringed at both ends.
    const towelled = new T.Group(), long = depth * .48
    towelled.position.copy(rest)
    towelled.rotation.copy(lie)
    g.add(towelled)
    const towel: Surface = (u, v, p) => {
      const x = (u - .5) * .25 - .008 + .008 * Math.sin(v * 9 + seed), z = (v - .5) * long + .025 + .012 * Math.sin(u * 5 + seed) * (v - .5)
      p.set(x, pillowTop(x, z, .34, .175, depth - .24, seed) + .0065 + .0012 * Math.sin(x * 90 + z * 40), z)
      return [x, z]
    }
    const terry = plaid()
    quilted(towelled, towel, { thick: .006, face: terry, edge: plain('#8c4a2c', .1), nu: 24, nv: 30, tile: .3 })
    const point = new T.Vector3()
    for (const v of [0, 1]) for (let i = 0; i < 26; i++) {
      towel(.02 + i * .0384, v, point)
      const end = v ? 1 : -1, x = point.x + .003 * Math.sin(i * 7), z = point.z + end * (.02 + .004 * Math.sin(i * 3))
      const y = Math.max(top + .004 - rest.y, pillowTop(x, z, .34, .175, depth - .24, seed) + .002)
      stick(towelled, [point.x, point.y, point.z], [x, y, z], .0013, plain('#a0522f', .1), 3)
    }
  })
  about(g, 'home-blanket', () => {
    // The blanket, its far end under the roll.
    thrownBack(g, [-length / 2 + .08, length * .035], [-depth * .25, depth / 2 + .055], top + .008, depth / 2 - .006,
      throwOn, under, seed)
    // The rest rolled along the wall side.
    rolled(g, length * .46, .085, throwOn, seed + 5, [-length * .22, top + .012, -depth * .22], .07)
  })
}

// The plank along the wall: old plywood, rubbed pale, water-marked at the foot and nailed to the frame.
const plank = () => printed('bed-plank', 512, 96, (c, r) => {
  c.fillStyle = '#94764f'; c.fillRect(0, 0, 512, 96)
  for (let i = 0; i < 90; i++) {
    const y = r() * 96
    c.strokeStyle = i % 3 ? 'rgba(74,48,24,.25)' : 'rgba(214,188,140,.22)'; c.lineWidth = .5 + r() * 2
    c.beginPath(); c.moveTo(0, y)
    for (let x = 0; x <= 512; x += 32) c.lineTo(x, y + Math.sin(x * .011 + y * .09) * 5 + r())
    c.stroke()
  }
  for (const [x, y, s] of [[70, 80, 44], [330, 92, 60], [455, 30, 26]] as const) {
    c.strokeStyle = 'rgba(66,40,18,.35)'; c.lineWidth = 2.5
    c.fillStyle = 'rgba(96,66,34,.2)'
    c.beginPath()
    for (let k = 0; k <= 20; k++) { const a = k / 20 * Math.PI * 2, far = s * (.75 + r() * .35); c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far * .5) }
    c.fill(); c.stroke()
  }
  for (let x = 14; x < 512; x += 121) for (const y of [14, 82]) {
    c.fillStyle = 'rgba(120,60,24,.55)'; c.fillRect(x - 2, y, 4, 12 + r() * 10)
    c.fillStyle = '#3a2c20'; c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill()
  }
  worn(c, r, 512, 96, 1.5)
}, .7)

function meiBed() {
  const g = new T.Group(), length = 1.72, depth = .8
  frame(g, length, depth, [.34], .98)
  about(g, 'home-bunk-frame', () => { slab(g, [length - .06, .26, .022], [0, .6, -depth / 2 - .004], plank(), .006) })
  bedding(g, length, depth, .34, twoSided(), 4)
  underBed(g, length, depth)
  about(g, 'home-folded-clothes', () => {
    garment(g, [.285, .457, .085], .18)
    // Yesterday's work shirt over the head rail.
    thrown(g, [length / 2, 1.005, .09], .22, '#655c4c')
  })
  return g
}
function meiBunk() {
  const g = new T.Group(), length = 1.72, depth = .76
  frame(g, length, depth, [.34, 1.34], 1.76)
  bedding(g, length, depth, .34, twoSided('rose', '#8e4a50', '#d9b7a2'), 14)
  bedding(g, length, depth, 1.34, twoSided('green', '#52685a', '#c2bd93'), 22)
  ladder(g, .12, depth / 2, 1.62)
  // The lower bunk's mosquito net, hung under the upper one and tied back for the day.
  about(g, 'home-mosquito-net', () => g.add(bedNet(length - .07, depth - .06, 1.28, .465)))
  about(g, 'home-folded-clothes', () => thrown(g, [length / 2, .58, -depth * .12], .2, '#5d5a52'))
  underBed(g, length, depth)
  return g
}

// The high rack over the bed: a quilt rolled in its blue checked cover, a flat carton and more bedding.
function meiShelf() {
  const g = new T.Group(), iron = redIron()
  about(g, 'home-boxes', () => {
    for (const z of [.03, .5]) stick(g, [-.86, 1.62, z], [.86, 1.62, z], .016, iron)
    for (let x = -.86; x <= .87; x += .215) stick(g, [x, 1.63, .03], [x, 1.63, .5], .007, iron, 6)
    for (const x of [-.82, .82]) { stick(g, [x, 1.62, .5], [x, 1.36, .02], .011, iron); stick(g, [x, 1.36, .02], [x, 1.66, .02], .011, iron) }
    slab(g, [.66, .46, .014], [.46, 1.88, .035], plain('#a8843c', .8), .004).rotation.z = -.07
    slab(g, [.5, .2, .38], [.34, 1.74, .25], plain('#94713f', .8), .008).rotation.y = .08
  })
  about(g, 'home-stored-quilt', () => {
    // One bulky quilt on its side, with its cover pulled over it and hanging past the front of the rack.
    add(g, cushion(1.06, .38, .5, 2), checked(), [-.3, 1.77, .27]).rotation.y = -.03
    const drape = reshape(new T.PlaneGeometry(1.14, .92, 48, 36).rotateX(-Math.PI / 2), p => {
      const front = Math.max(0, p.z - .24), back = Math.max(0, -.23 - p.z), side = Math.max(0, Math.abs(p.x) - .48)
      const bulge = .21 * Math.max(0, 1 - (p.x / .57) ** 4) * Math.max(0, 1 - (p.z / .27) ** 4)
      const fold = .022 * Math.sin(p.x * 23 + p.z * 6) + .014 * Math.sin(p.z * 29 - p.x * 11)
      p.set(p.x - Math.sign(p.x) * side * .6, bulge + fold - front * 1.25 - back * 1.3 - side * 1.6 * (1 + .3 * Math.sin(p.z * 25)),
        Math.min(.265, Math.max(-.25, p.z)) + Math.sign(p.z) * Math.min(.05, front + back) + fold * (front > 0 ? 1.4 : .3))
    })
    add(g, drape, checked(), [-.3, 1.83, .27]).rotation.y = .035
    add(g, cushion(.46, .15, .3, 8), plain('#d8d5ca'), [-.05, 2.02, .24]).rotation.set(.05, .3, .09)
    // Raffia cord ties the bundle so it can be lifted down whole.
    const raffia = solid('#b8a26a', .9)
    for (const x of [-.62, .02]) tube(g, [[x, 1.66, -.01], [x, 1.99, .06], [x, 2.035, .27], [x, 1.99, .48], [x, 1.66, .545]], .006, raffia, .35)
  })
  return g
}

// Washing on a bamboo pole: two different loads, one to each pole of the room.
function meiWashing(load: 'a' | 'b') {
  const g = new T.Group(), pole = solid('#a58a52', .6), wide = 1.6, high = 2.2
  about(g, 'home-washing', () => {
    stick(g, [-wide / 2, high, 0], [wide / 2, high, 0], .014, pole)
    for (let x = -wide / 2 + .08; x < wide / 2; x += .31) if (load === 'b' || Math.abs(x + .5) > .14) add(g, new T.TorusGeometry(.015, .0028, 5, 12).rotateY(Math.PI / 2), pole, [x, high, 0])
    washing(g, 'mei-wash-' + load)
  })
  return g
}

// The printed curtain that screens the bunk, tied back with a cord.
function meiCurtain() {
  const g = new T.Group()
  // The wire's upright is lashed to the far side of the bunk's ladder, under the things along the ceiling.
  about(g, 'home-window-shade', () => g.add(tiedCurtain({ x: .734, back: -.117, foot: 1.42 })))
  return g
}

// Plastic bags on nails, one from the Wellcome supermarket, with a winnowing basket and a red basin beside them.
function bag(g: T.Group, x: number, neck: number, wide: number, drop: number, deep: number, material: T.Material, seed: number) {
  const sack = reshape(new T.SphereGeometry(1, 26, 20), p => {
    const full = .12 + .88 * Math.sqrt(Math.min(1, Math.max(0, (1 - p.y) * .7)))
    const a = Math.atan2(p.z, p.x), side = 1 - p.y * p.y
    // Sharp creases running down from the neck, and dents where the things inside do not reach.
    const gathered = .16 * (Math.abs(Math.sin(a * 6 + seed + p.y * 2.5)) - .6) * (.4 + .6 * Math.max(0, p.y))
    const dent = .12 * Math.sin(p.x * 7 + seed) * Math.sin(p.y * 9 + seed * 2) + .07 * Math.sin(p.z * 17 + p.y * 13 + seed)
    const k = 1 + (gathered + dent) * side
    p.set(p.x * full * k * wide / 2, Math.max(p.y, -.72 - .1 * Math.sin(a * 2 + seed)) * drop / 2, p.z * full * k * deep / 2)
  })
  add(g, sack, material, [x, neck - drop / 2, deep / 2 + .012])
  add(g, new T.SphereGeometry(.022, 7, 5), material, [x, neck + .006, deep / 2])
  for (const s of [-1, 1]) {
    const ear = add(g, new T.ConeGeometry(.022, .09, 5), material, [x + s * .03, neck + .035, deep / 2])
    ear.rotation.z = -s * .9
    ear.scale.z = .35
  }
  tube(g, [[x, neck + .02, deep / 2], [x, neck + .07, deep / 4], [x, 1.86, .025]], .0035, material)
}
// Thin plastic catches the light in short sharp ridges, each with a dark side.
function creased(c: CanvasRenderingContext2D, r: () => number, w: number, h: number) {
  for (let i = 0; i < w / 3; i++) {
    const x = r() * w, y = r() * h, dx = (r() - .5) * 26, dy = 14 + r() * 40
    for (const [shift, style, wide] of [[0, 'rgba(255,255,255,' + (.12 + r() * .42) + ')', .7 + r() * 1.8], [3, 'rgba(30,8,12,.22)', 2 + r() * 3]] as const) {
      c.strokeStyle = style; c.lineWidth = wide; c.beginPath(); c.moveTo(x + shift, y); c.lineTo(x + dx + shift, y + dy); c.stroke()
    }
  }
}
function meiShopping() {
  const g = new T.Group(), film = (color: string) => printed('film' + color, 256, 256, (c, r) => {
    c.fillStyle = color; c.fillRect(0, 0, 256, 256)
    creased(c, r, 256, 256)
  }, .14)
  const wellcome = printed('wellcome', 512, 256, (c, r) => {
    c.fillStyle = '#dcc052'; c.fillRect(0, 0, 512, 256)
    c.textAlign = 'center'
    for (const x of [128, 384]) {
      c.fillStyle = '#b8251d'; c.font = 'bold 27px Arial'; c.fillText('WELLCOME', x, 158, 112)
      c.font = 'bold 19px "Microsoft JhengHei", serif'; c.fillText('惠康超級市場', x, 186, 120)
      c.fillRect(x - 52, 98, 104, 16)
      c.strokeStyle = '#b8251d'; c.lineWidth = 3; c.strokeRect(x - 62, 130, 124, 64)
    }
    creased(c, r, 512, 256)
  }, .14)
  about(g, 'home-shopping-bags', () => {
    stick(g, [-.45, 1.86, .012], [.45, 1.86, .012], .014, solid('#5c4026', .8))
    bag(g, -.2, 1.74, .34, .47, .2, wellcome, 2)
    bag(g, .06, 1.8, .32, .46, .19, film('#a3454f'), 5)
    bag(g, -.29, 1.8, .22, .26, .14, film('#d8c25c'), 7)
    add(g, cushion(.13, .3, .11, 3), plain('#3b3d44', .12), [-.04, 1.66, .17]).rotation.z = .3
    bag(g, -.08, 1.55, .2, .25, .13, film('#d6d2c4'), 9)
    bag(g, .33, 1.74, .17, .3, .11, film('#54708e'), 12)
    for (const x of [-.27, .04, -.08, .33, .17]) stick(g, [x, 1.86, 0], [x, 1.855, .07], .004, solid('#55524a', .4, .7), 6)
    const rattan = printed('rattan', 256, 256, (c, r) => {
      c.fillStyle = '#9a7440'; c.fillRect(0, 0, 256, 256)
      for (let y = 0; y < 256; y += 8) for (let x = 0; x < 256; x += 16) {
        c.fillStyle = (x / 16 + y / 8) % 2 ? '#b8935a' : '#6e4e2a'; c.fillRect(x, y + 1, 14, 6)
      }
      worn(c, r, 256, 256)
    }, .7)
    const bowl = [[0, 0], [.1, .012], [.17, .05], [.2, .11], [.21, .115], [.195, .125]].map(([a, b]) => new T.Vector2(a, b))
    // The winnowing tray and basin stand against the wall on the kitchen counter's top shelf, past the bags.
    add(g, new T.LatheGeometry(bowl, 32).rotateX(Math.PI / 2), rattan, [.88, 1.952, .012])
    add(g, new T.TorusGeometry(.202, .012, 8, 32), rattan, [.88, 1.952, .128])
    add(g, new T.LatheGeometry(bowl, 28).rotateX(Math.PI / 2).scale(.62, .62, .7), memo('red-basin', () => new T.MeshStandardMaterial({ color: '#96291f', roughness: .25, side: T.DoubleSide })), [1.27, 1.868, .012])
  })
  return g
}

// The twin tub's small cousin: an enamelled top loader with a lid, a panel of knobs and a drain hose.
function meiWasher() {
  const g = new T.Group()
  const enamel = printed('enamel', 256, 256, (c, r) => {
    c.fillStyle = '#d3d2c6'; c.fillRect(0, 0, 256, 256)
    worn(c, r, 256, 256, 1.6)
    for (let i = 0; i < 130; i++) { c.fillStyle = 'rgba(122,66,30,' + (.15 + r() * .5) + ')'; c.fillRect(r() * 256, 236 + r() * 20, 1 + r() * 3, 1 + r() * 4) }
  }, .34)
  about(g, 'home-washer', () => {
    slab(g, [.54, .78, .5], [0, .43, 0], enamel, .05)
    slab(g, [.54, .09, .13], [0, .86, -.185], enamel, .025)
    slab(g, [.45, .024, .33], [0, .829, .06], memo('lid', () => new T.MeshStandardMaterial({ color: '#7d93a0', roughness: .16, metalness: .2 })), .01)
    slab(g, [.12, .014, .026], [0, .848, .2], solid('#c9c8bd', .4), .006)
    for (const x of [-.17, -.06]) add(g, new T.CylinderGeometry(.027, .03, .025, 20).rotateX(Math.PI / 2), solid('#3a3834', .45), [x, .86, -.108])
    slab(g, [.16, .035, .004], [.14, .862, -.12], printed('maker', 256, 64, c => {
      c.fillStyle = '#b9b8ac'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#8e2a22'; c.font = 'bold 40px Arial'; c.textAlign = 'center'; c.fillText('National', 128, 46)
    }, .3), .001)
    for (const x of [-.22, .22]) for (const z of [-.2, .2]) add(g, new T.CylinderGeometry(.026, .03, .04, 10), solid('#3a342c', .8), [x, .02, z])
    tube(g, [[-.2, .2, -.24], [-.3, .34, -.2], [-.3, .1, -.02], [-.33, .025, .2]], .018, solid('#85877f', .7))
  })
  return g
}

// Her family's wall of stored things, greyed with dust and grime.
function weathered(width: number, seed: number, rows: 'all' | 'upper' | 'rail' = 'all', gap?: [number, number]) {
  // The shirt on a nail is modelled; the wall keeps its place for it.
  const nails: [number, number][] = []
  const wall = crowdedWall(width, seed, rows, (x, y) => nails.push([x, y]), { dust: .2, gap })
  for (const [x, y] of nails) {
    const shirt = new T.Group()
    // Small enough to hang clear of the folded things on the shelf below.
    // Beside the dried gourd that dangles there, on a cord from the shelf above.
    shirt.position.set(x - .07, y + .06, .06)
    shirt.scale.setScalar(.82)
    if (!washing(shirt, 'mei-wash-nail')) continue
    const long = 2.086 - shirt.position.y, cord = new T.Mesh(new T.BoxGeometry(.006, long, .006), solid('#8a7448', .9))
    cord.position.set(x - .07, shirt.position.y + long / 2, .058)
    wall.add(shirt, cord)
  }
  return wall
}

// The family's folding table: red flecked laminate, a ribbed aluminium edge and crossed tube legs.
export function meisTableTop(g: T.Group, x: number, z: number, w: number, d: number) {
  const laminate = printed('laminate', 256, 256, (c, r) => {
    c.fillStyle = '#c23c1c'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 3 ? 'rgba(244,140,70,.55)' : 'rgba(120,20,8,.5)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 2) }
    worn(c, r, 256, 256, .6)
    c.strokeStyle = 'rgba(240,210,190,.16)'
    for (let i = 0; i < 30; i++) { const a = r() * 256, b = r() * 256; c.beginPath(); c.moveTo(a, b); c.lineTo(a + r() * 40 - 20, b + r() * 16 - 8); c.stroke() }
  }, .16)
  const alloy = solid('#dcdbd2', .24, .7), leg = solid('#3f3d39', .42, .6)
  slab(g, [w, .03, d], [x, .745, z], laminate, .006)
  for (const s of [-1, 1]) {
    slab(g, [w + .03, .05, .022], [x, .742, z + s * d / 2], alloy, .009)
    // A hair shallower than the end rails, so the corners do not lie in one plane.
    slab(g, [.022, .048, d + .03], [x + s * w / 2, .742, z], alloy, .009)
    for (let i = -2; i <= 2; i++) {
      add(g, new T.SphereGeometry(.0045, 8, 6), solid('#6d6c66', .3, .8), [x + i * w / 4.6, .742, z + s * (d / 2 + .012)])
      add(g, new T.SphereGeometry(.0045, 8, 6), solid('#6d6c66', .3, .8), [x + s * (w / 2 + .012), .742, z + i * d / 4.6])
    }
  }
  for (const s of [-1, 1]) {
    const at = z + s * (d / 2 - .08), l = x - w / 2 + .05, r = x + w / 2 - .05
    stick(g, [l, 0, at], [r, .72, at], .013, leg)
    stick(g, [r, 0, at + s * .03], [l, .72, at + s * .03], .013, leg)
    stick(g, [l, .72, at], [r, .72, at], .01, leg)
  }
  for (const s of [-1, 1]) stick(g, [x + s * (w / 2 - .05), .02, z - d / 2 + .08], [x + s * (w / 2 - .05), .02, z + d / 2 - .08], .009, leg)
}

// The dark sideboard of the photo's kitchen corner: a patterned front rail, open shelves of stacked bowls and
// plates, and bottles, tins, a pot and red boxes crowded on top.
export function meisPantry(x: number, y: number, z: number) {
  // Narrow enough to hang between the fridge and the kitchen counter; k draws the things on it closer together.
  const k = .89, wide = .64 * k, side = wide / 2 - .005
  const g = new T.Group(), wood = plain('#3b2016', .9), white = solid('#d9d5c6', .22), blue = solid('#4a6590', .22), red = solid('#a3271d', .3)
  const rail = printed('sideboard-rail', 512, 64, (c, r) => {
    c.fillStyle = '#5a2b1c'; c.fillRect(0, 0, 512, 64); c.strokeStyle = '#b4845a'; c.lineWidth = 3
    for (let i = 0; i < 8; i++) { const at = i * 64 + 32; c.beginPath(); c.moveTo(at - 20, 50); c.lineTo(at, 14); c.lineTo(at + 20, 50); c.stroke(); c.beginPath(); c.arc(at, 40, 7, 0, Math.PI * 2); c.stroke() }
    worn(c, r, 512, 64)
  }, .35)
  const dish = (profile: number[][]) => new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 18)
  const bowl = dish([[0, 0], [.025, 0], [.05, .036], [.046, .036], [.022, .007], [0, .007]])
  const plate = dish([[0, 0], [.05, 0], [.072, .012], [.068, .012], [.046, .004], [0, .004]])
  about(g, 'home-steel-tins', () => {
    for (const lift of [0, -.15, -.29]) slab(g, [wide, .022, .22], [x, y + lift, z], wood, .004)
    slab(g, [wide, .065, .014], [x, y - .04, z + .106], rail, .003)
    for (const end of [-side, side]) slab(g, [.022, .31, .22], [x + end, y - .145, z], wood, .004)
    // Two iron angle brackets carry it off the floor.
    const iron = solid('#2c2824', .55, .5)
    for (const end of [-.21, .21]) {
      slab(g, [.022, .13, .004], [x + end, y - .366, z - .106], iron, .001)
      slab(g, [.022, .004, .17], [x + end, y - .303, z - .023], iron, .001)
      stick(g, [x + end, y - .42, z - .104], [x + end, y - .306, z + .045], .004, iron)
    }
    for (const [dx, count, shape, color] of [[-.22, 4, bowl, white], [-.1, 5, plate, white], [.05, 3, bowl, blue], [.18, 4, bowl, white]] as const)
      for (const lift of [-.138, -.278]) for (let i = 0; i < count - (lift < -.2 ? 1 : 0); i++) add(g, shape, color, [x + dx * k + (lift < -.2 ? .035 : 0), y + lift + i * .014, z + .03])
    for (let i = 0; i < 2; i++) {
      slab(g, [.19, .07, .15], [x - .21 * k, y + .048 + i * .092, z], red, .024)
      slab(g, [.2, .018, .16], [x - .21 * k, y + .089 + i * .092, z], solid('#b9382a', .3), .008)
    }
    for (const [dx, dz, turn] of [[-.07, -.02, 1], [-.005, .05, 2.6], [.055, -.05, 4]]) {
      const bottled = new T.Group()
      bottle(bottled, 0, 0, turn)
      bottled.position.set(x + dx * k, y + .011, z + dz)
      g.add(bottled)
    }
    for (const [dx, dz, radius, high, color] of [[.11, .04, .03, .1, '#c9c4ae'], [.12, -.05, .037, .16, '#8c7a44'], [.04, .07, .024, .07, '#7a8a70'], [-.11, .07, .022, .055, '#d5cfbd']] as const)
      tin(g, x + dx * k, y + .011, z + dz, radius, high, solid(color, .25, .2), 0)
    add(g, dish([[0, 0], [.062, 0], [.07, .09], [.062, .1], [.02, .12], [.018, .135], [0, .137]]), solid('#b9bab2', .25, .6), [x + .23 * k, y + .011, z])
  })
  return g
}

// A small period fridge with the family's television on it, and the steel tins on a low stool beside it. The
// door is a live part hinged at its far side, so Mei's mother can open it.
function meiTvStand() {
  const g = new T.Group(), cream = printed('cream', 256, 256, (c, r) => { c.fillStyle = '#cfc6a6'; c.fillRect(0, 0, 256, 256); worn(c, r, 256, 256, 1.8) }, .3)
  const dark = solid('#1b1c1b', .5), chrome = solid('#dddcd4', .2, .85), white = solid('#d8ddd6', .35), wire = solid('#b9beb8', .3, .7)
  about(g, 'home-fridge', () => {
    // An open case: back, sides, top and foot, lined white inside.
    slab(g, [.54, 1.08, .05], [-.2, .58, -.175], cream, .016)
    for (const x of [-.452, .052]) slab(g, [.036, 1.08, .35], [x, .58, .005], cream, .012)
    slab(g, [.54, .05, .4], [-.2, 1.11, 0], cream, .016)
    slab(g, [.54, .1, .38], [-.2, .09, -.01], cream, .016)
    slab(g, [.468, .94, .008], [-.2, .61, -.146], white, .002)
    for (const y of [.38, .63, .86]) slab(g, [.468, .01, .31], [-.2, y, .02], wire, .003)
    slab(g, [.468, .14, .26], [-.2, 1.005, -.01], white, .012)
    for (const [dx, y, high, radius, color] of [[-.15, .385, .2, .035, '#6f8f5a'], [-.06, .385, .17, .032, '#8a4a24'], [.09, .385, .09, .06, '#c9c4ae'], [-.12, .635, .07, .055, '#b9bab2'], [.06, .635, .13, .04, '#a3271d'], [.14, .635, .11, .028, '#d8d2c0'], [.02, .145, .1, .075, '#5e7d4a']] as const) {
      add(g, new T.CylinderGeometry(radius, radius, high, 16), solid(color, .3, .15), [-.2 + dx, y + high / 2, .02])
      add(g, new T.CylinderGeometry(radius * .45, radius * .55, .025, 12), chrome, [-.2 + dx, y + high + .012, .02])
    }
    for (const x of [-.43, .03]) add(g, new T.CylinderGeometry(.022, .026, .042, 10), dark, [x, .02, .14])
  })
  const door = new T.Group()
  door.name = 'mei-fridge-door'
  door.userData.live = true
  door.position.set(-.47, 0, .185)
  g.add(tag(door, 'home-fridge'))
  slab(door, [.54, 1.09, .05], [.27, .585, .025], cream, .022)
  slab(door, [.48, 1.01, .006], [.27, .585, -.002], white, .002)
  tube(door, [[.485, .9, .05], [.485, .88, .085], [.485, .68, .085], [.485, .66, .05]], .011, chrome, .1)
  slab(door, [.11, .03, .006], [.27, 1.03, .052], chrome, .003)
  const tv = crt()
  tv.scale.setScalar(.86)
  tv.position.set(-.2, 1.135, 0)
  g.add(tag(tv, 'home-tv'))
  // A crocheted runner keeps the dust off the set, its flap turned just over the front.
  about(g, 'home-tv', () => {
    const cover = runner(.3, .31, .014, .12)
    cover.position.set(-.2, new T.Box3().setFromObject(tv).max.y, -.006)
    g.add(cover)
  })
  about(g, 'home-steel-tins', () => {
    const steel = solid('#9a9a8e', .32, .7)
    slab(g, [.34, .035, .34], [.33, .46, 0], plain('#5a3824', .8), .006)
    for (const x of [.2, .46]) for (const z of [-.13, .13]) stick(g, [x, 0, z], [x, .45, z], .014, plain('#4a2e1e', .8), 8)
    for (const [y, radius, high] of [[.48, .11, .11], [.592, .1, .09], [.686, .085, .07]]) {
      add(g, new T.CylinderGeometry(radius, radius * .96, high, 24), steel, [.33, y + high / 2, 0])
      add(g, new T.TorusGeometry(radius, .006, 6, 24).rotateX(Math.PI / 2), steel, [.33, y + high, 0])
    }
    add(g, new T.SphereGeometry(.022, 10, 8), dark, [.33, .775, 0])
  })
  return g
}

// The wall fan, running: a fine chrome cage in two layers round pale translucent blades, with a slotted badge
// in front, rusted low down.
function meiFan() {
  const g = new T.Group(), dark = solid('#26292a', .35, .4)
  // Chrome gone spotty and ivory plastic browned by years of cooking smoke.
  const chrome = printed('fan-chrome', 128, 128, (c, r) => {
    c.fillStyle = '#d2d4cd'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 220; i++) { c.fillStyle = i % 3 ? 'rgba(110,90,60,.45)' : 'rgba(140,70,30,.6)'; c.beginPath(); c.arc(r() * 128, r() * 128, .4 + r() * r() * 3, 0, 7); c.fill() }
  }, .28)
  chrome.metalness = .8
  const ivory = printed('fan-ivory', 128, 128, (c, r) => {
    c.fillStyle = '#cbc09c'; c.fillRect(0, 0, 128, 128)
    worn(c, r, 128, 128, 2)
  }, .4)
  // Where the paint and plating have failed: brown rust, thick enough to read from the floor.
  const rust = solid('#6e3514', .85, .2)
  // Years of smoke and lint have greyed the wall round the plate, darkest above it where the warm air rose.
  const shadow = memo('fan-wall-grime', () => new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .95, map: canvasMap(256, 256, c => {
    const r = random(977)
    for (const [x, y, size, alpha] of [[128, 100, 110, .34], [128, 150, 70, .26], [72, 170, 40, .2]]) {
      const haze = c.createRadialGradient(x, y, 4, x, y, size)
      haze.addColorStop(0, `rgba(48,36,22,${alpha})`); haze.addColorStop(1, 'rgba(48,36,22,0)')
      c.fillStyle = haze; c.fillRect(0, 0, 256, 256)
    }
    for (let i = 0; i < 240; i++) { c.fillStyle = 'rgba(40,30,18,.28)'; c.fillRect(128 + (r() - .5) * r() * 190, 118 + (r() - .5) * r() * 210, 1 + r(), 1 + r() * 2) }
  }) }))
  about(g, 'home-wall-fan', () => {
    // The wall plate, its screws and the control box with piano keys, a speed card and a maker's strip.
    add(g, new T.PlaneGeometry(.58, .66), shadow, [-.04, 1.94, .0015])
    slab(g, [.13, .3, .016], [0, 1.9, .008], dark, .004)
    for (const y of [1.765, 2.035]) add(g, new T.SphereGeometry(.008, 10, 8), chrome, [0, y, .018])
    slab(g, [.11, .26, .065], [0, 1.89, .048], ivory, .016)
    slab(g, [.082, .07, .006], [0, 1.82, .081], dark, .002)
    for (let i = 0; i < 4; i++) slab(g, [.016, .036, .016], [-.03 + i * .02, 1.815 - (i === 2 ? .006 : 0), .087 - (i === 2 ? .005 : 0)], i ? ivory : solid('#a3291f', .35), .004)
    slab(g, [.078, .026, .002], [0, 1.865, .0815], printed('fan-speeds', 192, 64, c => {
      c.fillStyle = '#b9b8ac'; c.fillRect(0, 0, 192, 64); c.fillStyle = '#26231e'; c.font = 'bold 30px Arial'; c.textAlign = 'center'
      for (const [i, key] of ['0', '1', '2', '3'].entries()) c.fillText(key, 24 + i * 48, 43)
    }, .3), .0005)
    slab(g, [.08, .03, .002], [0, 1.955, .0815], printed('fan-maker', 256, 96, c => {
      c.fillStyle = '#8e2a22'; c.fillRect(0, 0, 256, 96); c.fillStyle = '#eee6d0'; c.textAlign = 'center'
      c.font = 'bold 44px "Microsoft JhengHei","Noto Sans CJK TC",sans-serif'; c.fillText('\u9ce9\u724c\u96fb\u6247', 128, 62, 236)
    }, .3), .0005)
    // The pull cord for switching it from below, and the flex sagging to a bakelite socket.
    tube(g, [[.035, 1.76, .06], [.038, 1.66, .064], [.036, 1.53, .062]], .0022, solid('#d8d2bc', .8))
    add(g, new T.SphereGeometry(.011, 12, 10), solid('#a3291f', .35), [.036, 1.522, .062])
    const flex = solid('#e0dac6', .5)
    tube(g, [[-.035, 1.765, .045], [-.06, 1.68, .03], [-.13, 1.64, .02], [-.19, 1.7, .03], [-.2, 1.755, .044]], .0048, flex)
    slab(g, [.085, .085, .022], [-.2, 1.77, .011], solid('#2c201a', .3), .006)
    slab(g, [.038, .042, .03], [-.2, 1.766, .036], flex, .008)
    // The arm out of the box, the tilting joint under the motor with its thumb screws, and the neck up into it.
    stick(g, [0, 1.975, .06], [0, 2.035, .2], .019, chrome)
    stick(g, [-.03, 2.035, .2], [.03, 2.035, .2], .022, ivory)
    for (const x of [-.036, .036]) add(g, new T.CylinderGeometry(.017, .017, .014, 14).rotateZ(Math.PI / 2), dark, [x, 2.035, .2])
    stick(g, [0, 2.035, .2], [0, 2.085, .208], .017, ivory)
    // The motor's lead loops down behind the arm into the top of the box.
    tube(g, [[.012, 2.13, .122], [.04, 2.085, .085], [.03, 2.04, .055], [.022, 2.015, .05]], .0042, solid('#e0dac6', .5))
    const head = new T.Group()
    head.position.set(0, 2.1, .28)
    head.rotation.x = .3
    g.add(head)
    add(head, new T.CylinderGeometry(.062, .075, .15, 20).rotateX(Math.PI / 2), ivory, [0, 0, -.09])
    add(head, new T.SphereGeometry(.062, 20, 12).scale(1, 1, .55), ivory, [0, 0, -.165])
    // Cooling slots round the motor and the knob that sets it swinging.
    for (let i = 0; i < 18; i++) {
      const a = i * Math.PI / 9
      slab(head, [.007, .004, .07], [Math.cos(a) * .07, Math.sin(a) * .07, -.09], dark, .001).rotation.z = a + Math.PI / 2
    }
    add(head, new T.CylinderGeometry(.009, .012, .036, 12), dark, [0, .083, -.12])
    // A paper tag tied to the top of the guard, as on the fan in the photograph.
    tube(head, [[.03, .232, .012], [.045, .248, .03], [.05, .222, .05]], .001, solid('#d8d2bc', .8))
    slab(head, [.062, .044, .002], [.062, .2, .052], printed('fan-tag', 128, 96, (c, r) => {
      c.fillStyle = '#d9cfa8'; c.fillRect(0, 0, 128, 96); c.strokeStyle = '#3a2c1c'; c.lineWidth = 2
      for (let y = 26; y < 90; y += 18) { c.beginPath(); c.moveTo(14, y); for (let x = 20; x < 110; x += 8) c.lineTo(x, y + r() * 9 - 6); c.stroke() }
      worn(c, r, 128, 96, 2)
    }, .9), .0005).rotation.z = -.3
    // Grey fluff caught on the lower wires.
    const fluff = solid('#8d877a', 1), r = random(41)
    for (let i = 0; i < 46; i++) {
      const a = -Math.PI / 2 + (r() - .5) * 2.2, reach = .17 + r() * .06, x = Math.cos(a) * reach, y = Math.sin(a) * reach
      stick(head, [x, y, .072 - (reach - .15) * .35], [x + (r() - .5) * .012, y - .006 - r() * .014, .072 - (reach - .15) * .35 + r() * .006], .0008 + r() * .0008, fluff, 3)
    }
    for (const [radius, z, gauge] of [[.23, 0, .007], [.23, .035, .004], [.175, .065, .0022], [.11, .082, .0022], [.2, -.04, .0022], [.11, -.06, .0022]])
      add(head, new T.TorusGeometry(radius, gauge, 5, 56), chrome, [0, 0, z])
    // The rear wires are fixed to a ring on four lugs from the motor.
    add(head, new T.TorusGeometry(.08, .0045, 6, 32), chrome, [0, 0, -.064])
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4
      stick(head, [Math.cos(a) * .065, Math.sin(a) * .065, -.064], [Math.cos(a) * .08, Math.sin(a) * .08, -.064], .0045, dark, 6)
    }
    // The two halves meet in a band, held by four spring clips that stand out from the rim.
    add(head, new T.TorusGeometry(.231, .0032, 5, 56), chrome, [0, 0, .018])
    for (const a of [.55, 2.6, 3.95, 5.5]) {
      const x = Math.cos(a) * .237, y = Math.sin(a) * .237
      slab(head, [.007, .024, .046], [x, y, .018], dark, .002).rotation.z = a
    }
    const corroded = random(1989)
    for (let i = 0; i < 64; i++) {
      const a = Math.PI * 2 * i / 64, x = Math.cos(a), y = Math.sin(a)
      // Low on the guard, where grease and damp collect, more of the wires have rusted.
      const rusted = corroded() < (y < -.3 ? .4 : .06)
      tube(head, [[x * .05, y * .05, .09], [x * .15, y * .15, .074], [x * .215, y * .215, .048], [x * .23, y * .23, .018]], .0013, rusted ? rust : chrome)
      if (i % 2 === 0) tube(head, [[x * .08, y * .08, -.065], [x * .2, y * .2, -.04], [x * .23, y * .23, 0]], .0013, chrome)
      if (rusted) add(head, new T.SphereGeometry(.0042, 6, 4), rust, [x * .231, y * .231, .018])
    }
    // Patches of rust on the rims: start angle, length, radius, gauge and depth.
    for (const [from, long, radius, gauge, z] of [[3.75, .42, .23, .0079, 0], [4.55, .2, .23, .0079, 0], [5.25, .5, .23, .0048, .035],
      [4.15, .3, .23, .0048, .035], [1.2, .14, .23, .0048, .035], [4.7, .65, .175, .0028, .065], [3.5, .3, .231, .0038, .018]])
      add(head, new T.TorusGeometry(radius, gauge, 6, 12, long), rust, [0, 0, z]).rotation.z = from
    // Grey dust lies along the top of the motor.
    const dust = memo('fan-dust', () => new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1, map: canvasMap(128, 128, c => {
      const r = random(311)
      for (let i = 0; i < 1100; i++) { c.fillStyle = `rgba(112,104,90,${.25 + r() * .5})`; c.fillRect(64 + (r() - .5) * (r() + .4) * 100, r() * 128, 1 + r() * 2, 1 + r() * 2) }
    }) }))
    add(head, new T.CylinderGeometry(.0628, .0758, .148, 16, 1, true, Math.PI - .8, 1.6).rotateX(Math.PI / 2), dust, [0, 0, -.09])
    // The shaft and the running blades.
    stick(head, [0, 0, -.022], [0, 0, 0], .011, chrome)
    head.add(fanRotor())
    add(head, new T.CylinderGeometry(.068, .068, .014, 32).rotateX(Math.PI / 2), chrome, [0, 0, .092])
    add(head, new T.CylinderGeometry(.052, .052, .008, 32).rotateX(Math.PI / 2), solid('#8d8a7c', .28, .8), [0, 0, .101])
    for (const radius of [.026, .048, .062]) add(head, new T.TorusGeometry(radius, .0035, 6, 32), chrome, [0, 0, .106])
    for (let i = 0; i < 20; i++) {
      const a = Math.PI * i / 10
      slab(head, [.018, .0035, .003], [Math.cos(a) * .038, Math.sin(a) * .038, .106], chrome, .001).rotation.z = a
    }
    add(head, new T.SphereGeometry(.02, 14, 8), chrome, [0, 0, .104]).scale.z = .5
  })
  return g
}

export const meisThings: Record<string, () => T.Object3D> = {
  'mei-bed': meiBed, 'mei-tvstand': meiTvStand, 'mei-fan': meiFan, 'mei-bunk': meiBunk, 'mei-shelf': meiShelf, 'mei-washer': meiWasher,
  'mei-washing': () => meiWashing('a'), 'mei-washing2': () => meiWashing('b'), 'mei-bedcurtain': meiCurtain, 'mei-shopping': meiShopping,
  'mei-crowd8': () => weathered(.8, 11), 'mei-crowd18': () => weathered(1.8, 41),
  'mei-crowd22': () => weathered(2.2, 53), 'mei-crowd26': () => weathered(2.6, 67),
  // 'up' keeps the high shelf, 'rail' only the timber at the ceiling.
  ...Object.fromEntries(([['8', 11], ['18', 41], ['22', 53], ['26', 67]] as const).flatMap(([n, seed]) =>
    ([['up', 'upper'], ['rail', 'rail']] as const).map(([suffix, rows]) => [`mei-crowd${n}${suffix}`, () => weathered(+n / 10, seed, rows)]))),
  // The ceiling beam comes down on the wall a little right of this row's middle.
  'mei-crowd22rail': () => weathered(2.2, 53, 'rail', [.1, .4]),
}
