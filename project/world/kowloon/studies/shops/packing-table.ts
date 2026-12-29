// The packing table of P36: two folding tables end to end, enamel trays of preserved fruit, filled and
// waiting packets, bags banked against the wall, the honey carton and the things pinned above. P36 shows the
// table, trays, heaps, carton and hanging white cloth. Table joinery, wording and the basin are inferred.
// The wear on the wall behind is in packing-table-wall.ts.
import { T, box, rod, place, random, canvasMap, wire, crinkled } from './kit'
import { pillow, pouch } from './rice-hanging'
import { tableWall } from './packing-table-wall'
import { reclaimed } from '../../../../materials/reclaimed'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'

const TOP = .72, WALL = .7
const matte = (color: string, roughness = .85) => new T.MeshStandardMaterial({ color, roughness })

// Inferred folding frame for P36. Keep the foot positions inside the clear patches in packing-litter.ts.
function table(g: T.Object3D, z: number, length: number, seed: number) {
  const woods = [reclaimed(4), reclaimed(1)], steel = aged('#3a332a')
  const rubber = matte('#231f19', .92), bright = glossy({ color: '#877c69' }, .32)
  const underside = TOP - .028, railBottom = underside - .051
  const centre = .345, spread = .255, radius = .012, offset = .015
  const floor = .001, mount = railBottom - .005, pivot = (floor + mount) / 2
  const end = length / 2 - .08

  for (let i = 0; i < 4; i++) {
    box(g, [.104 + i * .164, TOP - .014, z], [.16, .028, length], woods[(i + seed) % 2])
  }
  for (const x of [.04, .66]) box(g, [x, railBottom + .025, z], [.022, .05, length - .08], woods[0])

  // A horizontal cut through a sloping round tube is an ellipse. Shear the rings together
  // so the rubber sole sits flat and the other end meets the underside of its shoe.
  function legSection(side: number, depth: number, low: number, high: number, width: number, finish: T.Material) {
    const slope = side * spread / (pivot - floor)
    const x = centre + slope * ((low + high) / 2 - pivot)
    const part = rod(g, [x, low, depth], [x, high, depth], width, finish, 12)
    part.geometry.applyMatrix4(new T.Matrix4().set(
      Math.hypot(1, slope), slope, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1,
    ))
  }

  const axis = z - .011
  for (const e of [-1, 1]) {
    const joint = axis + e * end
    box(g, [centre, railBottom + .025, joint], [.584, .05, .074], woods[1])
    for (const side of [-1, 1]) {
      const depth = joint + side * offset
      // Keep the long tube above floorContact's 50 mm cutoff. Only the boot casts a contact patch.
      legSection(side, depth, floor, .051, .017, rubber)
      legSection(side, depth, .0515, mount - .0005, radius, steel)
      box(g, [centre + side * spread, mount + .002, depth], [.046, .004, .035], steel)
    }

    // Only the exposed hardware. The spacer, outer washer and hex head stop short of the tube skins.
    const spacer = offset - radius - .0003
    rod(g, [centre, pivot, joint - spacer], [centre, pivot, joint + spacer], .009, bright, 12)
    const face = joint + e * (offset + radius + .0003)
    rod(g, [centre, pivot, face], [centre, pivot, face + e * .002], .011, steel, 12)
    rod(g, [centre, pivot, face + e * .0023], [centre, pivot, face + e * .008], .007, bright, 6)
  }
  const reach = end - offset - radius - .0003
  rod(g, [centre, pivot, axis - reach], [centre, pivot, axis + reach], .007, steel, 10)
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

// Common kinds of preserved fruit: name, card, ink, and the tones of what is in the packet. All inferred.
const KINDS = [
  ['\u{8a71}\u{6885}', '#a8241a', '#f4e2a8', ['#6a3a1c', '#8a5a30', '#4a240e']],
  ['\u{9678}\u{76ae}\u{6885}', '#d8c060', '#8a1a12', ['#5a1c0c', '#7a2c10', '#3a1208']],
  ['\u{6dbc}\u{679c}', '#e8e2d0', '#8a1a12', ['#7a2c10', '#b86a18', '#4a1408']],
  ['\u{5609}\u{61c9}\u{5b50}', '#2f5a3a', '#f2ead0', ['#2a0c08', '#48140c', '#1c0806']],
  ['\u{7518}\u{8349}\u{6b16}', '#d88a7a', '#3a1408', ['#5a4a18', '#73601e', '#3c3410']],
  ['\u{8a71}\u{674e}', '#d8ccae', '#1f3a6a', ['#7a3416', '#a04c1c', '#55200c']],
] as const

let films: T.Material[] | undefined
// Sealed clear packets: the fruit seen through creased film, and a printed card stapled over the mouth.
function packetFilm() {
  return films ??= KINDS.map(([name, ground, ink, fruit], n) => new T.MeshStandardMaterial({ roughness: .18, transparent: true, side: T.DoubleSide, bumpMap: crinkled(), bumpScale: 1.2, map: canvasMap(192, 256, c => {
    const r = random(n * 19 + 3)
    c.clearRect(0, 0, 192, 256)
    c.fillStyle = '#e8ece450'
    c.fillRect(0, 0, 192, 256)
    // Each piece has its shaded side, its wrinkles and a point of light.
    for (let i = 0; i < 30; i++) {
      const x = 34 + r() * 124, y = 108 + r() * 116, w = 13 + r() * 10, h = 9 + r() * 8, turn = r() * 3
      for (const [tone, dx, k] of [['#1a080490', 3, 1.08], [fruit[i % 3], 0, 1], ['#ffe8c838', -3, .45]] as const) {
        c.fillStyle = tone
        c.beginPath()
        c.ellipse(x + dx, y + dx, w * k, h * k, turn, 0, Math.PI * 2)
        c.fill()
      }
      c.strokeStyle = '#14060470'
      c.beginPath()
      c.arc(x, y, h * .6, turn, turn + 2)
      c.stroke()
    }
    // The heat seals.
    c.fillStyle = '#ffffff60'
    for (let x = 0; x < 192; x += 8) c.fillRect(x, 238, 3, 18)
    // The card, folded over the mouth: a ruled border, the name, two staples and its handling marks.
    c.fillStyle = ground
    c.fillRect(2, 6, 188, 70)
    c.strokeStyle = ink
    c.lineWidth = 2
    c.strokeRect(9, 18, 174, 51)
    c.fillStyle = ink
    c.font = 'bold 40px "KaiTi","Microsoft JhengHei",serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(name, 96, 45, 160)
    c.fillStyle = '#9a9c98'
    for (const x of [30, 140]) c.fillRect(x, 9, 22, 4)
    for (let i = 0; i < 220; i++) {
      c.fillStyle = i % 2 ? '#3a281428' : '#fff6e030'
      c.fillRect(2 + r() * 184, 6 + r() * 67, 1 + r() * 5, 1 + r() * 2)
    }
    c.strokeStyle = '#ffffff70'
    c.lineWidth = 1
    for (let i = 0; i < 22; i++) {
      const x = r() * 192, y = 80 + r() * 170
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 60, y + (r() - .5) * 40)
      c.stroke()
    }
  }) }))
}

// A loose card header waiting to be folded: cream stock, a red band with the trade's word, a punched hole.
function headerCard() {
  const face = new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(256, 112, c => {
    const r = random(83)
    c.fillStyle = '#d8ceae'
    c.fillRect(0, 0, 256, 112)
    c.fillStyle = '#8f2a1a'
    c.fillRect(0, 34, 256, 48)
    c.fillStyle = '#f0e2b0'
    c.font = 'bold 34px "KaiTi","Microsoft JhengHei",serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('\u{6dbc}\u{679c}', 128, 59)
    c.fillStyle = '#3a2a1a'
    c.beginPath()
    c.arc(128, 16, 6, 0, 7)
    c.fill()
    for (let i = 0; i < 300; i++) {
      c.fillStyle = i % 2 ? '#4a341824' : '#fff6e038'
      c.fillRect(r() * 256, r() * 112, 1 + r() * 7, 1 + r() * 2)
    }
  }) })
  const edge = matte('#c2b690')
  return [edge, edge, face, edge, edge, edge]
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
  // The top stays flat under both tacks. A horizontal fold and a turned corner lift the free edge.
  const paper = new T.PlaneGeometry(.24, .3, 24, 40)
  const at = paper.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), down = .15 - at.getY(i)
    const free = Math.max(0, (down - .03) / .27)
    const corner = Math.max(0, (x + down - .36) / .06)
    const fold = .003 * Math.exp(-Math.abs(down - .15) / .016)
    const bow = free * (.003 + .002 * Math.cos(38 * x + 12 * down))
    at.setXYZ(i, x - .003 * corner ** 2, at.getY(i) + .004 * corner ** 2, bow + fold + .018 * corner ** 2)
  }
  paper.computeVertexNormals()
  const stock = new T.MeshStandardMaterial({ map: orders, roughness: .95, side: T.DoubleSide })
  const slip = place(g, new T.Mesh(paper, stock), WALL - .003, 1.62, -1.99, -Math.PI / 2)
  slip.rotation.z = .03
  slip.castShadow = slip.receiveShadow = true
  const brass = aged('#8a6a3a')
  for (const x of [-.1, .1]) {
    const tack = place(slip, new T.Mesh(new T.SphereGeometry(.006, 12, 8), brass), x, .135, .0022)
    tack.scale.z = .33
    tack.castShadow = true
  }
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

  // The honey carton, its flaps standing open and taped at the front. It and everything round it keep clear of
  // the wall and of the bags the two women stand in rows (packers.ts).
  const box3 = place(g, carton, .45, .875, -1.86, -.3)
  const card = matte('#b8ac8c', .9)
  for (const e of [-1, 1]) box(box3, [e * .195, .198, 0], [.09, .005, .25], card).rotation.z = e * 1.1
  box(box3, [0, .183, -.147], [.34, .06, .005], card).rotation.x = -.5

  // Stacks of finished packets in front of the carton and a loose heap banked behind it.
  for (let i = 0; i < 48; i++) {
    const level = Math.floor(i / 6)
    packet(g, .421 + (i % 3) * .059 + (r() - .5) * .006, TOP + .0135 + level * .0235, -1.53 - (Math.floor(i / 3) % 2) * .076 + (r() - .5) * .006,
      Math.floor(r() * KINDS.length), (r() - .5) * .16)
  }
  for (let i = 0; i < 70; i++) {
    const up = r()
    packet(g, .52 + (r() - .5) * .15 * (1 - up * .6), TOP + .024 + up * .1, -2.085 - r() * .1, Math.floor(r() * KINDS.length), r() * 6.3, (r() - .5) * .6)
  }
  for (const [i, [x, z]] of [[.51, -2.31], [.595, -2.435], [.506, -2.545]].entries()) sweetBag(g, x, TOP, z, .072, 200 + i)
  for (const [i, [x, z]] of [[.5, -2.93], [.605, -2.995]].entries()) sweetBag(g, x, TOP, z, .055, 300 + i)

  // Loose card headers, a knife of bags and offcuts over the near end. Each card rests on those under it.
  const header = headerCard(), laid: [number, number, number][] = []
  for (let i = 0; i < 18; i++) {
    const x = .34 + r() * .06, z = -1.2 - r() * .12, turn = r() * 3
    const level = Math.max(0, ...laid.filter(([a, b]) => Math.hypot(a - x, b - z) < .075).map(([, , n]) => n + 1))
    laid.push([x, z, level])
    const slip = place(g, new T.Mesh(new T.BoxGeometry(.075, .0012, .032), header), x, TOP + .0008 + level * .0014, z, turn)
    slip.castShadow = slip.receiveShadow = true
  }
  for (let i = 0; i < 12; i++) box(g, [.14 + i * .0016, TOP + .003 + i * .0016, -1.28], [.09, .0015, .13], matte('#dcdcd0', .3)).rotation.y = .25 + i * .012

  // Two cloth sacks against the wall.
  pouch(g, .555, TOP, -2.73, .11, .26, '#b9b4a2', 95)
  pouch(g, .57, TOP, -1.36, .1, .22, '#a89c80', 96)

  // Stood by the partition, clear of the bench at the mouth of the bay.
  basin(g, -1.15, -2.3)
  drape(g)
  wallPapers(g)
  tableWall(g)
  wire(g, [[WALL - .05, 2.02, -.9], [WALL - .02, 2.35, -.95]], .003, '#2a241c')
}
