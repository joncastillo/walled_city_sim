import * as T from 'three'
import { random, wire } from '../../../../../../engine/objects'
import { map, mesh } from './lane-goods-kit'

// What stands up out of a shopper's carrier: a bunch of spring onions and a rolled newspaper.

// One hollow onion leaf or stalk: round, tapering to a closed tip, white at the root and yellowing at the end.
function onionLeaf(points: T.Vector3[], radius: number, wilt: number) {
  // Straight from the root to where it is tied, then bending freely.
  const [root, ...free] = points, curve = new T.CurvePath<T.Vector3>(), along = 28, around = 8
  curve.add(new T.LineCurve3(root, free[0]))
  curve.add(new T.CatmullRomCurve3(free))
  const geometry = new T.CylinderGeometry(1, 1, 1, around, along, true), at = geometry.attributes.position
  const frames = curve.computeFrenetFrames(along, false), colours: number[] = []
  const white = new T.Color('#d9dcc0'), green = new T.Color(wilt > .5 ? '#5d8334' : '#3f6d28'), dry = new T.Color('#a89a52')
  const colour = new T.Color()
  for (let j = 0; j <= along; j++) {
    const t = j / along, centre = curve.getPointAt(t)
    const thick = radius * (1 - .45 * t) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - .72) / .28) ** 2))
    colour.copy(white).lerp(green, T.MathUtils.smoothstep(t, .22, .46)).lerp(dry, T.MathUtils.smoothstep(t, .9 - wilt * .12, 1))
    for (let i = 0; i <= around; i++) {
      const a = i / around * Math.PI * 2, c = Math.cos(a) * thick, s = Math.sin(a) * thick
      const n = frames.normals[j], b = frames.binormals[j], v = j * (around + 1) + i
      at.setXYZ(v, centre.x + n.x * c + b.x * s, centre.y + n.y * c + b.y * s, centre.z + n.z * c + b.z * s)
      const streak = 1 + .09 * Math.sin(a * 4 + radius * 900)
      colours.push(colour.r * streak, colour.g * streak, colour.b * streak)
    }
  }
  // CylinderGeometry numbers its rows from the top, so the faces must be turned back outwards.
  const index = geometry.index!
  for (let i = 0; i < index.count; i += 3) {
    const b = index.getX(i + 1)
    index.setX(i + 1, index.getX(i + 2))
    index.setX(i + 2, b)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  return geometry
}

// Spring onions bought on the way home, their tops leaning forward out of the mouth of the bag.
export function scallions(g: T.Group, x: number, y: number, z: number, seed: number) {
  const r = random(seed * 97), skin = new T.MeshStandardMaterial({ roughness: .48, vertexColors: true, side: T.DoubleSide })
  const v = (px: number, py: number, pz: number) => new T.Vector3(px, py, pz)
  // Stalks packed side by side in three rows, so each keeps its own place through the tie and fans out above it.
  const places = [4, 3, 4].flatMap((count, row) => Array.from({ length: count }, (_, i) => [(i - (count - 1) / 2) * .0078, (row - 1) * .0072]))
  places.forEach(([dx, dz], i) => {
    const from = x + dx, at = z + .012 + dz, lean = -.045 + dx * 5 + (r() - .5) * .004, top = .08 + r() * .095
    const reach = .1 + dz * 3.2 + r() * .004
    // A few leaves at the front have gone limp and fold over near the tip.
    const limp = dz > 0 && i % 2 ? .045 : 0
    // Above the tie they are pushed forward, clear of the handle beside them.
    mesh(g, onionLeaf([v(from, y - .09, at), v(from, y + .018, at), v(from + lean * .06, y + .033, at + .025),
      v(from + lean * .22, y + .055, at + .058 + dz), v(from + lean * .65, y + Math.max(.075, top * .8), at + reach * .84 + .008),
      v(from + lean - limp * .3, y + top + .012 - limp, at + reach + .02 + limp * .3)], .0025 + r() * .0009, r()), skin)
  })
  // Tied with a twist of straw just above the white.
  for (const dy of [0, .0045]) {
    const ring: [number, number, number][] = Array.from({ length: 25 }, (_, i) => [x + Math.cos(i / 24 * Math.PI * 2) * .021, y + .003 + dy, z + .012 + Math.sin(i / 24 * Math.PI * 2) * .0145])
    wire(g, ring, .0014, '#b59a5c')
  }
}

// Newsprint set in upright columns: a heavy head, a picture and rules. The marks are not meant to be read.
function newsprint() {
  return map(1024, 384, (c, r) => {
    const marks = '的一是在人有我他這中大來上個們到說和地出道也時年得就那要下以生會自著去之過家學對可她裡後小麼心多天而能好都然沒日於起還發成事只作當想看文無開手十用主行方又如前所本見經頭面公同三已老從動兩長知民樣現分將外但身些與高意進把法'
    const glyph = () => marks[Math.floor(r() * marks.length)]
    c.fillStyle = '#c9c1a8'
    c.fillRect(0, 0, 1024, 384)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#35302799'
    c.font = '11px "Noto Sans CJK TC", sans-serif'
    for (let x = 8; x < 1020; x += 13) for (let y = 10; y < 376; y += 11) if (y % 96 > 16) c.fillText(glyph(), x, y)
    for (let y = 8; y < 384; y += 96) c.fillRect(0, y + 8, 1024, 1.5)
    for (const [x, y, w, h] of [[650, 30, 150, 110], [180, 214, 120, 90]]) {
      c.fillStyle = '#77705f'
      c.fillRect(x, y, w, h)
      for (let i = 0; i < 260; i++) {
        c.fillStyle = i % 2 ? '#3c372d55' : '#d5cdb455'
        c.fillRect(x + r() * (w - 12), y + r() * (h - 12), 4 + r() * 8, 4 + r() * 8)
      }
    }
    c.fillStyle = '#25211b'
    c.font = 'bold 26px "Noto Serif CJK TC", serif'
    for (let i = 0; i < 7; i++) {
      c.fillStyle = '#c9c1a8'; c.fillRect(976 - 48, 8 + i * 50, 48, 50)
      c.fillStyle = '#25211b'; c.fillText(glyph(), 952, 34 + i * 50)
    }
    c.fillStyle = '#c9c1a8'; c.fillRect(380, 150, 250, 40)
    c.fillStyle = '#8c241a'
    c.font = 'bold 20px "Noto Serif CJK TC", serif'
    for (let i = 0; i < 7; i++) c.fillText(glyph(), 400 + i * 35, 170)
    c.fillStyle = '#8a7c5a22'
    for (let i = 0; i < 40; i++) c.fillRect(r() * 1024, r() * 384, 4 + r() * 60, 2 + r() * 20)
  }, 19)
}

// A newspaper rolled by hand: one sheet wound a little under three turns, so the layers show at the end
// and the loose edge lifts.
export function newsRoll(g: T.Group, x: number, y: number, z: number) {
  const turns = 2.8, geometry = new T.PlaneGeometry(1, 1, 150, 6), at = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const s = uv.getX(i), h = uv.getY(i) - .5, angle = s * turns * Math.PI * 2 - 2.2
    const radius = .0135 + .003 * s * turns + .004 * T.MathUtils.smoothstep(s, .9, 1) + .0004 * Math.sin(angle * 3 + h * 7)
    // The inner turns have slid up a little.
    at.setXYZ(i, Math.sin(angle) * radius, h * .16 + .007 * (1 - s) + .0015 * Math.sin(angle * 2 + 1), Math.cos(angle) * radius * .9)
  }
  geometry.computeVertexNormals()
  const roll = mesh(g, geometry, new T.MeshStandardMaterial({ map: newsprint(), roughness: .92, side: T.DoubleSide }), x, y, z)
  roll.rotation.set(.5, 0, -.14)
}
