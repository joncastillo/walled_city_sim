import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Extra stock in Wah Sing, studied from P15 (preserve jars, cigarette rack, box fan), study-6 (hung carrier bags)
// and P29 (stacked sacks). Room frame: the street is at -z and +x is on the viewer's left. Brands are invented.
let seed = 71
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')!
  draw(g)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4
  return map
}
// Grime settles low and in blotches; rubbed spots go pale.
function wear(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, n: number) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = rnd() < .65 ? `rgba(60,42,22,${.03 + rnd() * .1})` : `rgba(235,225,200,${.04 + rnd() * .1})`
    g.beginPath(); g.ellipse(x + rnd() * w, y + h * Math.sqrt(rnd()), 1 + rnd() * rnd() * w * .08, 1 + rnd() * rnd() * h * .08, rnd() * 3, 0, 7); g.fill()
  }
}
function words(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, colour: string) {
  g.fillStyle = colour; g.font = `700 ${size}px "PMingLiU", "Noto Serif TC", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText(text, x, y)
}
// Printed things carry a little of their own colour, as the shop's model does, standing in for bounce light.
const paint = (map: T.Texture, roughness = .7) => new T.MeshStandardMaterial({ map, roughness, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .08 })
const flat = (color: string, roughness = .6, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })

function add(to: T.Object3D, geo: T.BufferGeometry, mat: T.Material | T.Material[], x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geo, mat)
  mesh.position.set(x, y, z); to.add(mesh)
  return mesh
}
const merged = (to: T.Object3D, parts: T.BufferGeometry[], mat: T.Material) => add(to, mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p))!, mat)

// P15: big clear jars of preserved fruit with red screw lids and a paper label.
function jars(room: T.Group) {
  const glass = new T.MeshStandardMaterial({ color: '#cfdad4', roughness: .06, metalness: .1, transparent: true, opacity: .2, depthWrite: false })
  const lid = flat('#8e1a10', .38, .35)
  for (const [x, z, r, h, fruit, name] of [[.36, 1.95, .074, .2, '#6e2b14', '話梅'], [-.62, 1.93, .082, .23, '#a4641c', '陳皮'], [-.45, 2.02, .06, .16, '#4d1c1a', '山楂']] as const) {
    const y = .924, bits: T.BufferGeometry[] = []
    for (let i = 0; i < 90; i++) {
      const a = rnd() * 6.28, d = Math.sqrt(rnd()) * (r - .017)
      bits.push(new T.IcosahedronGeometry(.012 + rnd() * .005, 0).scale(1, .7, 1).rotateY(rnd() * 3).translate(x + Math.cos(a) * d, y + .012 + i / 90 * h * .68 + rnd() * .006, z + Math.sin(a) * d))
    }
    merged(room, bits, flat(fruit, .35))
    const body = [[0, 0], [r * .92, 0], [r, .015], [r, h * .84], [r * .72, h * .95], [r * .72, h]].map(([a, b]) => new T.Vector2(a, b))
    add(room, new T.LatheGeometry(body, 18), glass, x, y, z)
    const ribs: T.BufferGeometry[] = [new T.CylinderGeometry(r * .8, r * .8, .034, 20).translate(x, y + h + .014, z)]
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; ribs.push(new T.BoxGeometry(.004, .03, .004).translate(x + Math.sin(a) * r * .8, y + h + .012, z + Math.cos(a) * r * .8)) }
    merged(room, ribs, lid)
    const label = canvas(128, 96, g => {
      g.fillStyle = '#e4d8b4'; g.fillRect(0, 0, 128, 96); g.strokeStyle = '#9c2a18'; g.lineWidth = 5; g.strokeRect(6, 6, 116, 84)
      words(g, name, 64, 50, 40, '#8c2014'); wear(g, 0, 0, 128, 96, 60)
    })
    add(room, new T.CylinderGeometry(r + .0015, r + .0015, h * .36, 12, 1, true, Math.PI - .65, 1.3), paint(label), x, y + h * .42, z)
  }
}

// P15: the tiered cigarette rack on the counter, packs leaning back in rows under a painted header.
function rack(room: T.Group) {
  const brands = [['金龍', '#8f1d17', '#e8c66a'], ['海灣', '#e6e2d4', '#1d4a78'], ['松鶴', '#2f5c3e', '#e9e2c8'], ['好運', '#d9b04a', '#7c160f'], ['銀星', '#b9bdc0', '#232a55']]
  const atlas = canvas(512, 128, g => brands.forEach(([name, back, ink], i) => {
    const x = i * 102.4
    g.fillStyle = back; g.fillRect(x, 0, 102, 128); g.fillStyle = ink; g.fillRect(x, 92, 102, 10); g.fillRect(x, 108, 102, 4)
    g.beginPath(); g.arc(x + 51, 30, 14, 0, 7); g.fill()
    words(g, name, x + 51, 66, 34, ink); wear(g, x, 0, 102, 128, 25)
  }))
  const group = new T.Group()
  group.position.set(.3, .924, 2.27); group.rotation.y = .12
  room.add(group)
  const wood: T.BufferGeometry[] = [new T.BoxGeometry(.4, .46, .012).translate(0, .23, .07)]
  for (const s of [-1, 1]) wood.push(new T.BoxGeometry(.014, .46, .13).translate(s * .2, .23, .01))
  const packs: T.BufferGeometry[] = []
  for (let row = 0; row < 4; row++) {
    const y = row * .1, z = -.05 + row * .024, brand = (row * 2 + 1) % 5
    wood.push(new T.BoxGeometry(.4, .012, .07).translate(0, y + .006, z + .02), new T.BoxGeometry(.4, .022, .006).translate(0, y + .016, z - .015))
    for (let i = 0; i < 6; i++) {
      if (rnd() < .1) continue
      const kind = i < 3 ? brand : (brand + 2) % 5, pack = new T.BoxGeometry(.056, .088, .022), uv = pack.getAttribute('uv')
      for (let k = 0; k < uv.count; k++) uv.setX(k, (kind + uv.getX(k)) / 5)
      pack.rotateX(.1).rotateZ((rnd() - .5) * .06).translate(-.16 + i * .064, y + .058, z + .008)
      packs.push(pack)
    }
  }
  const head = canvas(512, 96, g => {
    g.fillStyle = '#d8ceae'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#8f1d17'; g.fillRect(0, 76, 512, 20)
    words(g, '各國香煙', 256, 40, 56, '#8f1d17'); wear(g, 0, 0, 512, 96, 140)
  })
  add(group, new T.PlaneGeometry(.414, .078).rotateY(Math.PI), paint(head, .45), 0, .45, -.012)
  wood.push(new T.BoxGeometry(.42, .086, .014).translate(0, .45, -.002))
  merged(group, wood, flat('#4a2c1a', .55))
  merged(group, packs, paint(atlas, .4))
}

// P29: woven rice sacks, slumped and stacked, the near face and top printed.
function sacks(room: T.Group) {
  const weave = (printed: boolean) => canvas(256, 128, g => {
    g.fillStyle = '#c9bfa4'; g.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 256; i += 3) { g.fillStyle = `rgba(90,75,50,${.05 + rnd() * .12})`; g.fillRect(i, 0, 1, 128); g.fillRect(0, i, 256, 1) }
    if (printed) {
      g.fillStyle = '#2d5a41'; g.fillRect(14, 16, 228, 5); g.fillRect(14, 108, 228, 5)
      words(g, '金穗香米', 128, 52, 44, '#9b231a'); words(g, '淨重二十五公斤', 128, 90, 20, '#2d5a41')
    }
    wear(g, 0, 0, 256, 128, 190)
  })
  const print = paint(weave(true), .95), plain = paint(weave(false), .95)
  const spots = [[-1.38, 0, 1.33, .05], [-1.37, .135, 1.335, -.09], [-1.39, .268, 1.32, .12]]
  for (const [x, y, z, yaw] of spots) {
    const geo = new T.BoxGeometry(.42, .14, .27, 10, 5, 8), p = geo.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / .21, v = p.getZ(i) / .135, h = p.getY(i) / .07
      const fat = Math.max(.22, 1 - Math.pow(Math.abs(u), 4) * .7 - Math.pow(Math.abs(v), 6) * .4)
      p.setXYZ(i, p.getX(i) * (1 - Math.abs(h * v) * .06), p.getY(i) * fat + Math.sin(u * 9 + v * 5 + y * 40) * .004, p.getZ(i) * (1 - .1 * Math.abs(h) - .06 * u * u))
    }
    geo.computeVertexNormals()
    add(room, geo, [plain, plain, print, plain, plain, print], x, y + .07, z).rotation.y = yaw
  }
}

// study-6: thin carrier bags of stock and odds and ends hung from nails along the right wall.
function bags(room: T.Group) {
  const skin = (base: string, band: string) => canvas(128, 128, g => {
    g.fillStyle = base; g.fillRect(0, 0, 128, 128)
    g.fillStyle = band; if (band !== base) for (let x = 4; x < 128; x += 16) g.fillRect(x, 0, 6, 128)
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = rnd() < .5 ? 'rgba(255,255,255,.22)' : 'rgba(40,20,10,.16)'; g.lineWidth = 1 + rnd() * 2
      const x = rnd() * 128, y = rnd() * 128
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 30, y + rnd() * 34); g.stroke()
    }
  })
  const film = (map: T.Texture) => new T.MeshStandardMaterial({ map, roughness: .32, side: T.DoubleSide, transparent: true, opacity: .9, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .05 })
  const red = film(skin('#b83a2c', '#d9cfc0')), white = film(skin('#c8c6bc', '#c8c6bc')), yellow = film(skin('#c99a2e', '#c99a2e'))
  const nail = flat('#2a2a28', .5, .7)
  for (const [z, top, size, mat] of [[1.22, 1.86, .17, red], [1.4, 1.74, .13, white], [1.5, 1.93, .11, yellow], [2.98, 1.02, .12, white]] as const) {
    const x = -1.49, profile = [[.05, -1.45], [.82, -1.4], [1, -1.15], [.82, -.7], [.62, -.32], [.3, .02], [.08, .14]]
    const geo = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r * size * .62, y * size)), 16), p = geo.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + .2 * Math.sin(a * 4 + p.getY(i) * 45 + z) + .13 * Math.sin(a * 7 - p.getY(i) * 80)
      // Boxes and tins push corners into the film; it hangs flat against the wall.
      p.setXYZ(i, p.getX(i) * k * .55, p.getY(i) * (1 + .08 * Math.sin(a * 3 + z * 5)), p.getZ(i) * k)
    }
    geo.computeVertexNormals()
    const drop = top - size * .9
    add(room, geo, mat, x, drop, z)
    const handles = [-1, 1].map(s => new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(x + s * .006, drop + size * .14, z + s * size * .1), new T.Vector3(x, top - .005, z + s * .006), new T.Vector3(x - .012, top, z)]), 8, .0035, 4))
    merged(room, handles, mat)
    add(room, new T.CylinderGeometry(.004, .004, .12, 6).rotateZ(Math.PI / 2), nail, x - .05, top, z)
  }
}

// P15: a squat steel box fan with a round wire guard, set on the crates by the right wall.
function fan(room: T.Group) {
  const group = new T.Group()
  group.position.set(-1.38, .66, 1.72); group.rotation.y = -.5
  room.add(group)
  const shell = paint(canvas(128, 128, g => { g.fillStyle = '#8d8a7a'; g.fillRect(0, 0, 128, 128); wear(g, 0, 0, 128, 128, 160) }), .42)
  const box = [new T.BoxGeometry(.34, .34, .012).translate(0, .18, .06)]
  for (const s of [-1, 1]) box.push(new T.BoxGeometry(.022, .34, .13).translate(s * .159, .18, 0), new T.BoxGeometry(.3, .022, .13).translate(0, .18 + s * .159, 0), new T.BoxGeometry(.05, .02, .15).translate(s * .1, .006, 0))
  merged(group, box, shell)
  add(group, new T.CircleGeometry(.145, 28).rotateY(Math.PI), flat('#14130f', .8), 0, .18, .052)
  const wire: T.BufferGeometry[] = [new T.CylinderGeometry(.038, .038, .02, 16).rotateX(Math.PI / 2).translate(0, .18, -.066)]
  for (const r of [.05, .08, .11, .14]) wire.push(new T.TorusGeometry(r, .0028, 4, 32).translate(0, .18, -.064))
  for (let i = 0; i < 12; i++) wire.push(new T.BoxGeometry(.004, .29, .003).rotateZ(i / 12 * Math.PI).translate(0, .18, -.062))
  merged(group, wire, flat('#9a9788', .35, .6))
  const blades: T.BufferGeometry[] = []
  for (let i = 0; i < 4; i++) blades.push(new T.CircleGeometry(.075, 12).scale(.62, 1, 1).translate(0, .066, 0).rotateZ(i * Math.PI / 2 + .3).rotateY(Math.PI).translate(0, .18, .02))
  merged(group, blades, flat('#4c5a55', .4, .3))
}

export function storeGoods(room: T.Group) {
  seed = 71
  const stock = new T.Group()
  stock.position.z = .19 // stands with the shop's model, set back to the lot wall (original-shops.ts)
  room.add(stock)
  jars(stock); rack(stock); sacks(stock); bags(stock); fan(stock)
}
