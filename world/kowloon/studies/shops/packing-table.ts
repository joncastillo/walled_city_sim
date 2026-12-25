// The packing table of P36: two folding tables end to end, enamel trays of preserved fruit, filled and
// waiting packets, bags banked against the wall, the honey carton and the things pinned above. P36 shows the
// table, trays, heaps, carton and hanging white cloth. Table joinery, wording and the basin are inferred.
import { T, box, rod, place, random, canvasMap, wire, crinkled } from './kit'
import { pillow, pouch } from './rice-hanging'
import { reclaimed } from '../../../../materials/reclaimed'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'

const TOP = .72, WALL = .7
const matte = (color: string, roughness = .85) => new T.MeshStandardMaterial({ color, roughness })

// A folding table: boards on two battens, an apron, and crossed steel legs pinned in the middle.
function table(g: T.Object3D, z: number, length: number, seed: number) {
  const r = random(seed), woods = [reclaimed(4), reclaimed(1)], steel = aged('#3a332a'), rubber = matte('#17140f', .9)
  for (let i = 0; i < 4; i++) box(g, [.104 + i * .164, TOP - .014, z], [.16, .028 - r() * .001, length], woods[(i + seed) % 2])
  for (const x of [.04, .66]) box(g, [x, TOP - .053, z], [.022, .05, length - .08], woods[0])
  for (const e of [-1, 1]) box(g, [.35, TOP - .053, z + e * (length / 2 - .05)], [.6, .05, .022], woods[1])
  for (const e of [-length / 2 + .08, length / 2 - .08]) {
    rod(g, [.09, .012, z + e], [.6, TOP - .06, z + e], .013, steel, 10)
    rod(g, [.6, .012, z + e - .022], [.09, TOP - .06, z + e - .022], .013, steel, 10)
    rod(g, [.345, .366, z + e - .034], [.345, .366, z + e + .016], .008, glossy({ color: '#8a8a80' }, .4), 8)
    for (const [x, dz] of [[.09, 0], [.6, -.022]]) rod(g, [x, 0, z + e + dz], [x, .02, z + e + dz], .019, rubber, 10)
  }
  rod(g, [.345, .366, z - length / 2 + .06], [.345, .366, z + length / 2 - .1], .007, steel, 8)
}

// A wrinkled preserved plum: a lumpy ball shaded smooth.
function plum() {
  const shape = new T.SphereGeometry(1, 12, 9), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const k = 1 + .13 * Math.sin(x * 7 + y * 3) * Math.sin(z * 6 - y * 5) + .07 * Math.sin(x * 13 - z * 11)
    at.setXYZ(i, x * k, y * k * .7, z * k * .82)
  }
  shape.computeVertexNormals()
  return shape
}

// A white enamel tray with a blue rolled rim, chipped black at the corners, heaped with preserved fruit.
function tray(g: T.Object3D, x: number, z: number, seed: number) {
  const r = random(seed), enamel = glossy({ color: '#d8d8cc' }, .4), blue = glossy({ color: '#25406a' }, .45), chip = matte('#141310', .6)
  box(g, [x, TOP + .004, z], [.33, .008, .25], enamel)
  for (const s of [-1, 1]) {
    box(g, [x + s * .167, TOP + .022, z], [.005, .036, .252], enamel).rotation.z = -s * .16
    box(g, [x, TOP + .022, z + s * .127], [.334, .036, .005], enamel).rotation.x = s * .16
    rod(g, [x + s * .1705, TOP + .041, z - .132], [x + s * .1705, TOP + .041, z + .132], .0055, blue, 8)
    rod(g, [x - .1705, TOP + .041, z + s * .132], [x + .1705, TOP + .041, z + s * .132], .0055, blue, 8)
    for (const t of [-1, 1]) place(g, new T.Mesh(new T.SphereGeometry(.0068, 8, 6), r() < .5 ? chip : blue), x + s * .1705, TOP + .041, z + t * .132)
  }
  const count = 300, heap = new T.InstancedMesh(plum(), new T.MeshStandardMaterial({ roughness: .3 }), count)
  const bit = new T.Object3D(), tone = new T.Color()
  for (let i = 0; i < count; i++) {
    const u = r() - .5, v = r() - .5, up = r() ** 1.6
    bit.position.set(x + u * .295, TOP + .016 + up * .05 * Math.max(0, 1 - 3.2 * (u * u + v * v)), z + v * .215)
    bit.rotation.set((r() - .5) * .9, r() * 6.3, (r() - .5) * .9)
    bit.scale.setScalar(.0105 + r() * .005)
    bit.updateMatrix()
    heap.setMatrixAt(i, bit.matrix)
    heap.setColorAt(i, tone.set(['#4a1408', '#6a1e0a', '#32100a', '#7a3010', '#541a0c'][i % 5]).multiplyScalar(.75 + r() * .6))
  }
  g.add(heap)
}

let films: T.Material[] | undefined
// Sealed clear packets, some showing the dark fruit and a red printed card.
function packetFilm() {
  return films ??= [0, 1, 2].map(n => new T.MeshStandardMaterial({ roughness: .18, transparent: true, side: T.DoubleSide, map: canvasMap(96, 128, c => {
    const r = random(n * 19 + 3)
    c.clearRect(0, 0, 96, 128)
    c.fillStyle = '#e8ece466'
    c.fillRect(0, 0, 96, 128)
    for (let i = 0; i < 26; i++) {
      c.fillStyle = ['#5a1c0c', '#7a2c10', '#3a1208'][i % 3]
      c.beginPath()
      c.ellipse(16 + r() * 64, 50 + r() * 58, 7 + r() * 6, 5 + r() * 4, r() * 3, 0, Math.PI * 2)
      c.fill()
    }
    c.fillStyle = ['#a8241a', '#d8c060', '#e8e2d0'][n]
    c.fillRect(0, 8, 96, 30)
    c.fillStyle = n ? '#8a1a12' : '#f4e2a8'
    c.font = 'bold 22px "KaiTi","Microsoft JhengHei",serif'
    c.textAlign = 'center'
    c.fillText(['\u{8a71}\u{6885}', '\u{9678}\u{76ae}\u{6885}', '\u{6dbc}\u{679c}'][n], 48, 31)
    c.strokeStyle = '#ffffff90'
    for (let i = 0; i < 14; i++) {
      c.beginPath()
      c.moveTo(r() * 96, r() * 128)
      c.lineTo(r() * 96, r() * 128)
      c.stroke()
    }
  }) }))
}

// One packet lying flat, its two films puffed by what is inside.
function packet(g: T.Object3D, x: number, y: number, z: number, n: number, yaw: number, tilt = 0) {
  const made = place(g, new T.Group(), x, y, z, yaw)
  made.rotation.order = 'YXZ'
  made.rotation.x = -Math.PI / 2 + tilt
  for (const side of [1, -1] as const) made.add(new T.Mesh(pillow(.055, .072, .011, side), packetFilm()[n]))
}

// A tied clear bag full of sweets twisted up in coloured paper, the film creased round them.
function sweetBag(g: T.Object3D, x: number, y: number, z: number, radius: number, seed: number) {
  const r = random(seed), lean = seed % 3
  const papers = ['#b8707c', '#d8ccb4', '#a8481e', '#c49a48', '#e4ded0'].map(tone => matte(tone, .5))
  const sweet = new T.IcosahedronGeometry(1, 1)
  for (let i = 0; i < 70; i++) {
    // Heaped into a dome that sits on the foot of the bag.
    const up = r() ** 1.3, a = r() * 6.3, out = Math.sqrt(r()) * radius * .82 * (1 - up * .55)
    const piece = place(g, new T.Mesh(sweet, papers[(i + lean + (r() < .7 ? 0 : 1)) % (lean ? 5 : 3)]), x + Math.cos(a) * out, y + .01 + up * radius * 1.15, z + Math.sin(a) * out * .8)
    piece.scale.set(.016 + r() * .006, .009, .011)
    piece.rotation.set((r() - .5) * 1.4, r() * 3, (r() - .5) * 1.4)
  }
  const film = new T.MeshStandardMaterial({ map: crinkled(), color: '#eef0ea', transparent: true, opacity: .3, roughness: .12, depthWrite: false, side: T.DoubleSide })
  pouch(g, x, y, z, radius, radius * 2.1, '#d8d4c4', seed).material = film
}

// The white cloth hung beside the near end, falling in soft folds from its rod.
// It hangs just clear of the wall: its folds must not come through.
function drape(g: T.Object3D) {
  const w = .5, h = .72, shape = new T.PlaneGeometry(w, h, 60, 40), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w, down = .5 - at.getY(i) / h
    const fold = (.008 + .022 * down) * Math.sin(u * 26 + Math.sin(down * 3) * 1.2) + .006 * Math.sin(u * 61 + down * 5) * down
    at.setXYZ(i, at.getX(i) * (.94 + .06 * down), at.getY(i) + .018 * Math.cos(u * 26) * down ** 3, fold)
  }
  shape.computeVertexNormals()
  const weave = canvasMap(256, 384, c => {
    const s = random(70)
    c.fillStyle = '#cfccbc'
    c.fillRect(0, 0, 256, 384)
    for (let x = 0; x < 256; x += 3) { c.fillStyle = '#00000010'; c.fillRect(x, 0, 1, 384) }
    for (let y = 0; y < 384; y += 3) { c.fillStyle = '#00000010'; c.fillRect(0, y, 256, 1) }
    for (let i = 0; i < 40; i++) {
      const x = s() * 256, y = 384 - s() ** 2 * 384, reach = 6 + s() * 36
      const stain = c.createRadialGradient(x, y, 0, x, y, reach)
      stain.addColorStop(0, '#6a5a3448')
      stain.addColorStop(1, '#6a5a3400')
      c.fillStyle = stain
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    // Two thin red woven stripes near the hem.
    c.fillStyle = '#8a3428a0'
    c.fillRect(0, 336, 256, 7)
    c.fillRect(0, 350, 256, 3)
  })
  const cloth = place(g, new T.Mesh(shape, new T.MeshStandardMaterial({ map: weave, roughness: .95, side: T.DoubleSide })), WALL - .06, 1.66, -1.5, -Math.PI / 2 + .06)
  rod(g, [WALL - .075, 2.02, -1.21], [WALL - .045, 2.02, -1.79], .008, aged('#4a3a2c'), 8)
  return cloth
}

// The words painted on the pale wall and the slip of orders pinned by them.
function wallPapers(g: T.Object3D) {
  const painted = canvasMap(128, 448, c => {
    const s = random(12)
    c.clearRect(0, 0, 128, 448)
    c.fillStyle = '#8a2418'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 96px "KaiTi","DFKai-SB",serif'
    Array.from('\u{6dbc}\u{679c}\u{6279}\u{767c}').forEach((ch, i) => c.fillText(ch, 64 + (s() - .5) * 8, 60 + i * 108))
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 1400; i++) c.fillRect(s() * 128, s() * 448, 1 + s() * 4, 1 + s() * 3)
  })
  place(g, new T.Mesh(new T.PlaneGeometry(.18, .63), new T.MeshStandardMaterial({ map: painted, transparent: true, depthWrite: false, roughness: 1 })), WALL - .002, 1.5, -2.32, -Math.PI / 2)
  const orders = canvasMap(256, 320, c => {
    const s = random(21)
    c.fillStyle = '#c4bc9c'
    c.fillRect(0, 0, 256, 320)
    c.fillStyle = '#2a241a'
    c.font = 'bold 30px "KaiTi",serif'
    c.textAlign = 'center'
    c.fillText('\u{4eca}\u{65e5}\u{8a02}\u{8ca8}', 128, 40)
    c.textAlign = 'left'
    c.font = '24px "KaiTi",serif'
    for (const [i, line] of ['\u{8a71}\u{6885} \u{5341}\u{4e8c}\u{5305}', '\u{9678}\u{76ae} \u{516d}\u{76d2}', '\u{51ac}\u{679c} \u{4e09}\u{65a4}', '\u{871c}\u{68d7} \u{4e94}\u{5305}', '\u{9ec3}\u{5b9a}\u{8a18} \u{672a}\u{4ed8}'].entries()) c.fillText(line, 26, 92 + i * 44)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 3 ? '#4a341820' : '#fff4d830'
      c.fillRect(s() * 256, s() * 320, 1 + s() * 7, 1 + s() * 3)
    }
  })
  const slip = place(g, new T.Mesh(new T.PlaneGeometry(.24, .3), new T.MeshStandardMaterial({ map: orders, roughness: .95 })), WALL - .003, 1.62, -1.99, -Math.PI / 2)
  slip.rotation.z = .03
  for (const z of [-1.89, -2.09]) rod(g, [WALL - .008, 1.755, z], [WALL, 1.755, z], .006, aged('#8a6a3a'), 8)
}

// An enamel basin standing on the floor by the near table leg.
function basin(g: T.Object3D, x: number, z: number) {
  const profile = [[0, .004], [.13, 0], [.15, .012], [.195, .13], [.215, .14], [.212, .152], [.19, .14], [.146, .022], [0, .018]]
  place(g, new T.Mesh(new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 36), glossy({ color: '#31508a', side: T.DoubleSide }, .45)), x, 0, z)
  place(g, new T.Mesh(new T.TorusGeometry(.212, .006, 8, 40), glossy({ color: '#16223c' }, .4)), x, .148, z).rotation.x = Math.PI / 2
}

export function packingTable(g: T.Object3D, carton: T.Object3D) {
  const r = random(36)
  table(g, -1.62, .94, 1)
  table(g, -2.6, .94, 2)
  tray(g, .2, -1.56, 1)
  tray(g, .22, -2.36, 2)
  tray(g, .24, -2.72, 3)

  // The honey carton, its flaps standing open and taped at the front.
  const box3 = place(g, carton, .5, .875, -1.82, -.45)
  const card = matte('#b8ac8c', .9)
  for (const e of [-1, 1]) box(box3, [e * .2, .17, 0], [.09, .005, .25], card).rotation.z = e * .5
  box(box3, [0, .17, -.155], [.34, .06, .005], card).rotation.x = -.5

  // Stacks of finished packets beside the carton, a loose heap in front of it and more banked behind.
  for (let i = 0; i < 90; i++) {
    const level = Math.floor(i / 9)
    packet(g, .24 + (i % 3) * .058 + (r() - .5) * .012, TOP + .012 + level * .021, -1.93 + (Math.floor(i / 3) % 3) * .074 + (r() - .5) * .012, (i + level) % 3, (r() - .5) * .3)
  }
  for (let i = 0; i < 70; i++) {
    const up = r()
    packet(g, .36 + (r() - .5) * .16 * (1 - up * .6), TOP + .014 + up * .11, -1.6 - r() * .12, i % 3, r() * 6.3, (r() - .5) * .9)
  }
  for (let i = 0; i < 8; i++) sweetBag(g, .52 + (i % 2) * .08 + r() * .03, TOP + (i > 5 ? .1 : 0), -2.04 - Math.floor(i / 2) * .15, .072, 200 + i)
  for (let i = 0; i < 6; i++) sweetBag(g, .55 + r() * .05, TOP, -2.62 - i * .09, .055, 300 + i)

  // Loose card headers, a knife of bags and offcuts over the near end.
  const header = matte('#d8ceae'), red = matte('#8f2a1a')
  for (let i = 0; i < 24; i++) {
    const x = .42 + r() * .2, z = -1.18 - r() * .3, turn = r() * 3
    box(g, [x, TOP + .002 + i * .0004, z], [.075, .0015, .032], header).rotation.y = turn
    box(g, [x, TOP + .003 + i * .0004, z], [.077, .0012, .008], red).rotation.y = turn
  }
  for (let i = 0; i < 12; i++) box(g, [.14 + i * .0016, TOP + .003 + i * .0016, -1.28], [.09, .0015, .13], matte('#dcdcd0', .3)).rotation.y = .25 + i * .012

  // Two cloth sacks against the wall behind the carton.
  pouch(g, .56, TOP, -2.3, .11, .26, '#b9b4a2', 95)
  pouch(g, .57, TOP, -1.36, .1, .22, '#a89c80', 96)

  // Stood by the partition, clear of the bench at the mouth of the bay.
  basin(g, -1.17, -.5)
  drape(g)
  wallPapers(g)
  wire(g, [[WALL - .05, 2.02, -1.16], [WALL - .02, 2.35, -1.2]], .003, '#2a241c')
}
