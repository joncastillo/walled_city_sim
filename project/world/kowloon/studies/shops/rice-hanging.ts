// What hangs over the rice counter, after P39: a pipe frame with strips of snack packets and small bags,
// cellophane bags of dried goods, a tin box, the dial scale and a calendar card. P39 shows the hung crowd,
// the dark box with a pale label and the card. Packet brands, bag contents and the scale are inferred.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, box, rod, wire, place, random, canvasMap } from './kit'
import { board } from './wares'
import { grimy } from './flour-wear'
import { radio } from './rice-goods'
import { blessingCard } from '../../../../components/household/wall-papers'
import { tag } from '../../../../../engine/tag'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'

// A sealed snack packet: two films bulging between flat, pinked heat seals.
export function pillow(w: number, h: number, fat: number, side: 1 | -1) {
  const shape = new T.PlaneGeometry(w, h, 10, 16), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w * 2, v = at.getY(i) / h * 2
    const puff = Math.max(0, 1 - u ** 4) * Math.max(0, 1 - (v / .78) ** 4)
    const crease = .0014 * Math.sin(u * 9 + v * 4) * Math.sin(v * 13)
    at.setZ(i, side * (fat * puff + .0006) + crease)
    // Pinked seals top and bottom, and sides drawn in a little by the air inside.
    if (Math.abs(v) > .99) at.setY(i, at.getY(i) + (Math.round((u + 1) * 5) % 2 ? .0035 : -.0005) * Math.sign(v))
    at.setX(i, at.getX(i) * (1 - .09 * puff * Math.abs(u)))
  }
  if (side < 0) shape.index!.array.reverse()
  shape.computeVertexNormals()
  return shape
}

const flavours = [
  ['\u{8766}\u{7247}', 'PRAWN CRACKERS', '#d8542a', '#fff0c4'], ['\u{8a71}\u{6885}', 'PRESERVED PLUM', '#e6cf8a', '#8a1a14'],
  ['\u{82b1}\u{751f}', 'PEANUTS', '#2d5c86', '#f6e2a4'], ['\u{9bae}\u{9b77}', 'DRIED SQUID', '#e8e2cc', '#1f5a44'],
  ['\u{6dbc}\u{679c}', 'SWEET FRUIT', '#a8241c', '#f8dc8a'],
]
const foils: T.Material[] = []
function foil(n: number) {
  return foils[n] ??= new T.MeshStandardMaterial({ roughness: .32, metalness: .12, side: T.DoubleSide, map: canvasMap(192, 256, c => {
    const [name, latin, ground, ink] = flavours[n], r = random(n * 37 + 5)
    c.fillStyle = ground
    c.fillRect(0, 0, 192, 256)
    c.fillStyle = '#d8dad2'
    c.fillRect(0, 0, 192, 22)
    c.fillRect(0, 234, 192, 22)
    c.fillStyle = '#00000030'
    for (let x = 4; x < 192; x += 8) { c.fillRect(x, 0, 2, 22); c.fillRect(x, 234, 2, 22) }
    // A pale window showing what is inside, then the name down the face.
    c.fillStyle = '#f2e6c8'
    c.beginPath()
    c.ellipse(96, 166, 68, 48, 0, 0, Math.PI * 2)
    c.fill()
    for (let i = 0; i < 70; i++) {
      c.fillStyle = ['#c8843a', '#a8622a', '#e0ae5c'][i % 3]
      c.beginPath()
      c.ellipse(46 + r() * 100, 138 + r() * 58, 5 + r() * 8, 3 + r() * 5, r() * 3, 0, Math.PI * 2)
      c.fill()
    }
    c.fillStyle = ink
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '900 66px "Microsoft JhengHei","PingFang TC",serif'
    c.fillText(name, 96, 66, 176)
    c.font = 'bold 19px Georgia,serif'
    c.fillText(latin, 96, 108, 176)
    c.fillText('\u{6de8}\u{91cd} 40 \u{514b}', 96, 223)
  }) })
}

// A strip of packets stapled down a length of tape on a wire drop.
function strip(g: T.Object3D, x: number, y: number, z: number, count: number, n: number, seed: number) {
  const r = random(seed * 61 + 7), made = place(g, new T.Group(), x, y, z, (r() - .5) * .5)
  const pitch = .09, length = .026 + (count - 1) * pitch
  const iron = aged('#777063')
  rod(made, [0, 2.008 - y, 0], [0, 0, 0], .0014, iron, 6)
  box(made, [0, -length / 2, 0], [.012, length, .0009], '#c9bd96')
  for (let i = 0; i < count; i++) {
    const packet = place(made, new T.Group(), (r() - .5) * .007, -.05 - i * pitch, .0028)
    // Pin the seal to the tape. The filled end kicks out towards the lane.
    packet.rotation.z = (r() - .5) * .14
    for (const side of [1, -1] as const) {
      const film = pillow(.056, .074, .009, side), at = film.attributes.position
      for (let j = 0; j < at.count; j++) {
        const down = Math.max(0, .03 - at.getY(j))
        at.setZ(j, at.getZ(j) + Math.min(.012, down * .7))
      }
      film.computeVertexNormals()
      packet.add(new T.Mesh(film, foil(n)))
    }
    wire(packet, [[-.004, .033, -.0025], [-.004, .033, .0023], [0, .033, .0026],
      [.004, .033, .0023], [.004, .033, -.0025]], .00045, iron)
  }
}

// Washed-out cloth: open weave, sharp creases running up to the tie, and grime gathered in the belly.
let weave: T.Texture | undefined
function sacking() {
  return weave ??= canvasMap(512, 512, c => {
    const r = random(733)
    c.fillStyle = '#e6e4de'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 512; i += 4) {
      c.fillStyle = 'rgba(60,50,30,.13)'
      c.fillRect(i, 0, 1.6, 512)
      c.fillRect(0, i, 512, 1.6)
    }
    for (let i = 0; i < 90; i++) {
      let x = r() * 512, y = r() * 512
      const long = 30 + r() * 130, lean = (r() - .5) * .9
      for (const [dx, tone, width] of [[0, 'rgba(70,56,34,.34)', 2 + r() * 5], [6, 'rgba(255,255,250,.55)', 2 + r() * 3]] as const) {
        c.strokeStyle = tone
        c.lineWidth = width
        c.beginPath()
        c.moveTo(x + dx, y)
        c.quadraticCurveTo(x + dx + lean * long * .2, y + long * .5, x + dx + lean * long, y + long)
        c.stroke()
      }
    }
    for (let i = 0; i < 40; i++) {
      const x = r() * 512, y = 120 + r() * 392, reach = 10 + r() ** 2 * 60, stain = c.createRadialGradient(x, y, 0, x, y, reach)
      stain.addColorStop(0, 'rgba(92,70,36,.26)')
      stain.addColorStop(1, 'rgba(92,70,36,0)')
      c.fillStyle = stain
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    // Loose threads and dirt caught in the weave.
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 3 ? 'rgba(48,36,18,.3)' : 'rgba(255,255,255,.5)'
      c.fillRect(r() * 512, r() * 512, 1 + r() * 5, 1)
    }
  })
}

// A small bag of dry goods tied at the neck: full and round below, gathered into pleats under the string.
// The origin is the foot. Paper and cloudy film, by tone.
const skins = new Map<string, T.Material>()
export function pouch(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, tone: string, seed: number) {
  let skin = skins.get(tone)
  if (!skin) {
    const creased = sacking()
    skins.set(tone, skin = new T.MeshStandardMaterial({ color: tone, map: creased, bumpMap: creased, bumpScale: 2.2, roughness: .82, side: T.DoubleSide }))
  }
  const profile = [[0, 0], [.6, .02], [.93, .11], [1, .27], [.93, .45], [.68, .62], [.34, .74], [.14, .8], [.2, .86], [.46, 1]]
  const shape = new T.LatheGeometry(new T.SplineCurve(profile.map(([a, b]) => new T.Vector2(a * radius, b * height))).getPoints(28), 40)
  const at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), a = Math.atan2(pz, px), up = py / height
    const pleat = 1 + (.03 + .16 * Math.max(0, up - .4)) * Math.sin(a * 8 + seed) + .06 * Math.sin(a * 3 + up * 9 + seed * 2)
    at.setXYZ(i, px * pleat, py, pz * pleat * .82)
  }
  shape.computeVertexNormals()
  const made = place(g, new T.Mesh(shape, skin), x, y, z, seed * 2.3)
  place(g, new T.Mesh(new T.TorusGeometry(radius * .16, .0016, 5, 14), aged('#8a2a1c')), x, y + height * .8, z).rotation.x = Math.PI / 2
  return made
}

// The hanging stock bears its weight at the tie. Keep the standing bags used
// elsewhere unchanged. Each ring gives height, width and depth as fractions.
function tiedStock(g: T.Object3D, x: number, z: number, rail: number, foot: number, seed: number) {
  const r = random(seed * 137), width = .029 + r() * .009, height = .105 + r() * .045
  const fullness = .23 + r() * .14, lean = (r() - .5) * .009
  const rings = [
    [0, 0, 0], [.025, .52, .42], [.09, .91, .67], [fullness, 1, .84],
    [.5, .91, .69], [.64, .65, .48], [.74, .32, .26], [.79, .14, .14],
    [.81, .14, .14], [.87, .26, .23], [1, .49, .34],
  ]
  const steps = 40, folds = 6 + seed % 4
  const shape = new T.PlaneGeometry(1, 1, steps, rings.length - 1)
  const at = shape.attributes.position, uv = shape.attributes.uv
  const colors = new T.BufferAttribute(new Float32Array(at.count * 3), 3)
  for (let i = 0; i < at.count; i++) {
    const [v, w, d] = rings[Math.floor(i / (steps + 1))]
    const a = uv.getX(i) * Math.PI * 2
    const tie = v === .79 || v === .81
    const tuck = Math.sin(folds * a + seed + 3 * v + .7 * Math.cos(3 * a))
    const crease = tie ? 0 : (.025 + .18 * v * v) * tuck - .06 * Math.sin(3 * a + seed - v * 8)
    const reach = width * (1 + crease)
    const hem = v === 1 ? .006 * Math.sin(a * 3 + seed) + .003 * tuck : 0
    at.setXYZ(i, w * reach * Math.sin(a) + lean * Math.max(0, .74 - v), height * v + hem, d * reach * Math.cos(a))
    uv.setY(i, v)
    const shade = .75 + .21 * Math.min(1, v * 4) + crease * .4
    colors.setXYZ(i, shade, shade, shade)
  }
  shape.index!.array.reverse()
  shape.setAttribute('color', colors)
  shape.computeVertexNormals()
  const tone = ['#c8b896', '#d8d4c4', '#a88759', '#b2a895'][seed % 4]
  const cloth = new T.MeshStandardMaterial({
    color: tone, map: sacking(), bumpMap: sacking(), bumpScale: .45, roughness: .84, vertexColors: true, side: T.DoubleSide,
  })
  const made = place(g, new T.Group(), x, foot, z, (r() - .5) * .7)
  made.add(new T.Mesh(shape, cloth))
  const cord = aged('#923b23'), neck = height * .8, knot = width * .14 + .0012
  place(made, new T.Mesh(new T.TorusGeometry(knot, .0011, 6, 24), cord), 0, neck, 0).rotation.x = Math.PI / 2
  wire(made, [[0, neck, knot + .001], [0, neck + .013, .015], [0, height + .012, .021],
    [0, height + .034, .01], [0, rail - foot, 0]], .0009, cord)
  wire(made, [[0, neck, knot + .001], [.005, neck - .005, .014], [.012, neck - .023, .031]], .0008, cord)
}

// Half sizes and number of layers. Keep each piece inside its own space
// as the bag narrows at the shoulder.
const dried = [
  { color: '#3a2416', size: [.013, .007, .013], layers: 7 },
  { color: '#c4602c', size: [.006, .004, .006], layers: 11 },
  { color: '#701a10', size: [.009, .007, .009], layers: 7 },
  { color: '#8a5420', size: [.013, .003, .013], layers: 15 },
]

function fillBag(kind: number, r: () => number) {
  const { color, size: [radius, half], layers } = dried[kind]
  const curled = kind === 1
  const piece = curled ? new T.TorusGeometry(.62, .38, 5, 9, Math.PI * 1.48) : new T.IcosahedronGeometry(1, 1)
  const load = new T.InstancedMesh(piece, new T.MeshStandardMaterial({ roughness: .74 }), 520)
  const bit = new T.Object3D(), tone = new T.Color(), vertical = new T.Vector3(0, 1, 0)
  let count = 0
  for (let row = 0; row < layers; row++) {
    const y = .005 + (2 * row + 1) * half
    const reach = Math.min(.056, .044 + row * .005, .056 - Math.max(0, y - .059) * .28)
    const span = Math.floor(reach / radius), turn = r() * Math.PI
    const cos = Math.cos(turn), sin = Math.sin(turn)
    for (let j = -span; j <= span; j++) for (let i = -span; i <= span; i++) {
      const across = (2 * i + ((j + row) & 1)) * radius, along = j * 1.74 * radius
      const x = across * cos - along * sin, z = across * sin + along * cos
      const edge = Math.hypot(x, z / .8) + radius / .8
      if (edge > reach || (row === layers - 1 && edge > reach * (.65 + r() * .35))) continue
      bit.position.set(x, y, z)
      bit.rotation.set(curled ? Math.PI / 2 : 0, 0, 0)
      bit.rotateOnWorldAxis(vertical, r() * Math.PI * 2)
      const wide = radius * (.87 + r() * .13)
      if (curled) bit.scale.set(wide, wide, half / .38)
      else bit.scale.set(wide, half, wide * (.8 + r() * .2))
      bit.updateMatrix()
      load.setMatrixAt(count, bit.matrix)
      load.setColorAt(count++, tone.set(color).multiplyScalar(.68 + r() * .64))
    }
  }
  load.count = count
  return load
}

// A cellophane bag of dried goods: the load sags into the foot, the film gathers to a red string and flares.
function cellophane(g: T.Object3D, x: number, y: number, z: number, kind: number, seed: number) {
  const r = random(seed * 89 + 3), made = place(g, new T.Group(), x, y, z, (r() - .5) * .6)
  const film = new T.MeshStandardMaterial({ color: '#e4e8de', transparent: true, opacity: .17, roughness: .08, side: T.DoubleSide, depthWrite: false })
  const profile = [
    [0, 0], [.045, .004], [.064, .026], [.068, .06], [.062, .1],
    [.047, .14], [.026, .17], [.009, .188], [.014, .203], [.031, .228],
  ]
  const shape = new T.LatheGeometry(new T.SplineCurve(profile.map(([a, b]) => new T.Vector2(a, b))).getPoints(36), 40), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), a = Math.atan2(pz, px), up = py / .228
    const gather = Math.sin(a * 9 + seed) * Math.sin(a * 4 + up * 5)
    const fold = 1 + (.016 + .16 * up ** 3) * gather + .028 * Math.sin(a * 3 + up * 19 + seed)
    at.setXYZ(i, px * fold, py + Math.max(0, up - .9) * .12 * Math.sin(a * 6 + seed), pz * fold * .8)
  }
  shape.computeVertexNormals()
  made.add(new T.Mesh(shape, film))
  made.add(fillBag(kind, r))
  const string = glossy({ color: '#a8231a' }, .2)
  place(made, new T.Mesh(new T.TorusGeometry(.0095, .0022, 6, 18), string), 0, .188, 0).rotation.x = Math.PI / 2
  for (const e of [-1, 1]) wire(made, [[0, .188, .008], [e * .012, .17, .024], [e * .018, .138, .048]], .0012, string)
  // The price slip stuck on the belly.
  const slip = canvasMap(96, 64, c => {
    c.fillStyle = '#e8dcae'
    c.fillRect(0, 0, 96, 64)
    c.fillStyle = '#8a1c14'
    c.textAlign = 'center'
    c.font = 'bold 26px "KaiTi","Microsoft JhengHei",serif'
    c.fillText(['\u{51ac}\u{83c7}', '\u{8766}\u{7c73}', '\u{7d05}\u{68d7}', '\u{9673}\u{76ae}'][kind], 48, 28)
    c.font = 'bold 20px Georgia,serif'
    c.fillText('$' + (8 + kind * 3), 48, 54)
  })
  place(made, new T.Mesh(new T.PlaneGeometry(.052, .035), new T.MeshStandardMaterial({ map: slip, roughness: .8 })), 0, .07, .058).rotation.x = -.04
  return made
}

// The dark box with a pale label: a japanned tin with rolled seams, a hinged lid and a paper label.
function tinBox(g: T.Object3D, x: number, y: number, z: number) {
  const made = place(g, new T.Group(), x, y, z, -.12), japan = glossy({ color: '#35342a' }, .35), seam = aged('#5a4a32')
  place(made, new T.Mesh(new RoundedBoxGeometry(.14, .17, .1, 3, .008), japan), 0, 0, 0)
  place(made, new T.Mesh(new RoundedBoxGeometry(.148, .022, .108, 2, .006), japan), 0, .092, 0)
  for (const e of [-.068, .068]) for (const d of [-.049, .049]) rod(made, [e, -.083, d], [e, .08, d], .003, seam, 6)
  for (const h of [-.084, .08]) box(made, [0, h, .05], [.138, .005, .003], seam)
  box(made, [0, .074, .056], [.022, .028, .005], seam)
  const label = canvasMap(256, 192, c => {
    const r = random(611)
    c.fillStyle = '#cfc4a0'
    c.fillRect(0, 0, 256, 192)
    c.strokeStyle = c.fillStyle = '#7a2016'
    c.lineWidth = 5
    c.strokeRect(10, 10, 236, 172)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 76px "KaiTi","Microsoft JhengHei",serif'
    c.fillText('\u{5473}\u{7cbe}', 128, 74)
    c.fillStyle = '#2a2418'
    c.font = 'bold 34px "KaiTi",serif'
    c.fillText('\u{4e0a}\u{7b49}\u{8ca8}\u{54c1}', 128, 144)
    for (let i = 0; i < 500; i++) {
      c.fillStyle = i % 3 ? '#4a321820' : '#8a6a3040'
      c.fillRect(r() * 256, r() * 192, 1 + r() * 6, 1 + r() * 4)
    }
  })
  place(made, new T.Mesh(new T.PlaneGeometry(.104, .082), new T.MeshStandardMaterial({ map: label, roughness: .8 })), .002, -.012, .0512).rotation.z = .025
  place(made, new T.Mesh(new T.TorusGeometry(.03, .003, 6, 20, Math.PI), seam), 0, .103, 0)
}

// A hanging spring scale: an enamelled dial on a hook from the frame, the steel pan slung under it on three
// chains above the back trays. The origin is the middle of the dial; drop is the distance to the frame.
function dialScale(g: T.Object3D, x: number, y: number, z: number, drop: number) {
  const made = place(g, new T.Group(), x, y, z, .14), enamel = glossy({ color: '#7d9484' }, .35), steel = glossy({ color: '#c4c6c0', side: T.DoubleSide }, .5)
  const can = place(made, new T.Mesh(new T.CylinderGeometry(.078, .078, .04, 32), enamel), 0, 0, 0)
  can.rotation.x = Math.PI / 2
  rod(made, [0, .1105, 0], [0, drop, 0], .003, steel, 6)
  place(made, new T.Mesh(new T.TorusGeometry(.015, .0035, 6, 18), steel), 0, .092, 0)
  rod(made, [0, -.07, 0], [0, -.11, 0], .006, steel, 8)
  const pan = -.29
  place(made, new T.Mesh(new T.CylinderGeometry(.095, .07, .028, 32, 1, true), steel), 0, pan, 0)
  place(made, new T.Mesh(new T.CircleGeometry(.07, 32), steel), 0, pan - .014, 0).rotation.x = -Math.PI / 2
  place(made, new T.Mesh(new T.TorusGeometry(.095, .004, 8, 36), steel), 0, pan + .014, 0).rotation.x = Math.PI / 2
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + .5, from = new T.Vector3(Math.sin(a) * .093, pan + .014, Math.cos(a) * .093), to = new T.Vector3(0, -.11, 0)
    for (let k = 0; k < 14; k++) {
      const link = place(made, new T.Mesh(new T.TorusGeometry(.0058, .0012, 4, 8), steel), 0, 0, 0)
      link.position.lerpVectors(from, to, (k + .5) / 14)
      link.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize())
      link.rotateY(k % 2 * Math.PI / 2)
      link.scale.y = 1.6
    }
  }
  const face = canvasMap(256, 256, c => {
    const rim = c.createRadialGradient(122, 136, 62, 128, 128, 128)
    rim.addColorStop(0, '#e6e0c8')
    rim.addColorStop(.84, '#d9d2b5')
    rim.addColorStop(1, '#96886b')
    c.fillStyle = rim
    c.beginPath()
    c.arc(128, 128, 126, 0, Math.PI * 2)
    c.fill()
    const wear = random(79)
    c.fillStyle = '#6e471734'
    for (let i = 0; i < 340; i++) {
      const angle = wear() * 2 * Math.PI, d = 120 - wear() ** 3 * 113
      c.fillRect(128 + d * Math.cos(angle), 128 + d * Math.sin(angle), 1 + wear() * 2, 1)
    }
    c.fillStyle = c.strokeStyle = '#1c1a14'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * Math.PI * 2, long = i % 6 ? 10 : 22
      c.lineWidth = i % 6 ? 2 : 4
      c.beginPath()
      c.moveTo(128 + Math.sin(a) * 116, 128 - Math.cos(a) * 116)
      c.lineTo(128 + Math.sin(a) * (116 - long), 128 - Math.cos(a) * (116 - long))
      c.stroke()
    }
    c.font = 'bold 22px Georgia,serif'
    for (let i = 0; i < 10; i++) c.fillText(String(i), 128 + Math.sin(i / 10 * Math.PI * 2) * 76, 128 - Math.cos(i / 10 * Math.PI * 2) * 76)
    c.font = 'bold 24px "Microsoft JhengHei",serif'
    c.fillText('\u{516c}\u{65a4}', 128, 168)
  })
  place(made, new T.Mesh(new T.CircleGeometry(.071, 32), new T.MeshStandardMaterial({ map: face, roughness: .4 })), 0, 0, .0212)
  place(made, new T.Mesh(new T.TorusGeometry(.074, .006, 8, 36), aged('#8a8478')), 0, 0, .022)
  // Only a few stray grains remain, so the pointer rests at zero.
  const pointer = new T.CylinderGeometry(.0005, .0023, .061, 6)
  place(made, new T.Mesh(pointer, aged('#982414')), 0, .0305, .025)
  rod(made, [0, 0, .022], [0, 0, .028], .006, steel, 10)
  // Spilt grain left in the pan.
  const r = random(83)
  const grains = new T.InstancedMesh(new T.SphereGeometry(1, 7, 4), aged('#ded6bc'), 24)
  const grain = new T.Object3D()
  for (let i = 0; i < grains.count; i++) {
    const a = i * 2.4, d = .012 * Math.sqrt(i)
    grain.position.set(Math.cos(a) * d, pan - .0128, Math.sin(a) * d)
    grain.rotation.y = r() * Math.PI
    grain.scale.set(.0026 + r() * .0007, .0011, .0013)
    grain.updateMatrix()
    grains.setMatrixAt(i, grain.matrix)
  }
  made.add(grains)
}

export function hungGoods(g: T.Object3D) {
  const r = random(3920), iron = aged('#3a342a')
  for (const z of [-.75, -1.25]) rod(g, [.1, 2.02, z], [1.6, 2.02, z], .012, iron)
  for (const x of [.1, .85, 1.6]) {
    rod(g, [x, 2.02, -.75], [x, 2.6, -.75], .006, iron, 4)
    rod(g, [x, 2.02, -.75], [x, 2.02, -1.25], .008, iron, 6)
  }
  // Leave a clear drop for the scale below the card. The right wall bottles
  // come almost up to the back pipe, so keep the packet strips on the front.
  const strips = [
    [.755, 1.94, 3], [.86, 1.99, 4], [.94, 1.91, 3],
    [1.20, 1.98, 4], [1.27, 1.96, 3], [1.36, 1.89, 4], [1.45, 1.985, 4], [1.54, 1.94, 3],
  ]
  for (const [i, [x, top, count]] of strips.entries()) strip(g, x, top, -.75, count, i % 5, i + 1)

  // Stagger the ties on the narrow rail beside the calendar. The larger
  // carriers in rice-goods already fill the space towards the street.
  for (const [i, foot] of [1.81, 1.715, 1.84, 1.755, 1.795].entries()) {
    tiedStock(g, 1.17 + i * .092, -.64, 2.041, foot, 31 + i)
  }
  for (const [i, [x, foot]] of [[.77, 1.67], [.88, 1.77], [1.01, 1.68], [1.16, 1.81], [1.25, 1.72]].entries()) {
    tiedStock(g, x, -1.25, 2.008, foot, 41 + i)
  }
  const loads = [[.81, 1.33, -.75], [1.315, 1.29, -.75], [.82, 1.36, -1.25], [1.09, 1.38, -1.25]]
  for (const [i, [x, y, z]] of loads.entries()) {
    cellophane(g, x, y, z, i, i + 1)
    rod(g, [x, y + .188, z], [x, 2.008, z], .0014, '#8a7a58', 5)
  }
  // Preserve the original random sequence for the cartons.
  for (let i = 0; i < 22 * 3 + 14 * 6; i++) r()
  // Cartons on three short shelves under the right wall, each on two iron brackets.
  const cards = [grimy('#a8855a', 201, { carton: true }), grimy('#8d6f4a', 202, { carton: true }), grimy('#c2bfae', 203, { carton: true })]
  for (let row = 0; row < 3; row++) {
    const y = 1.475 + row * .2
    board(g, 1.24, 1.65, y, -1.61, .44)
    for (const z of [-1.44, -1.78]) rod(g, [1.649, y - .11, z], [1.5, y - .026, z], .006, iron, 5)
    for (let i = 0; i < 4; i++) {
      const tall = .14 + r() * .035
      box(g, [1.34 + (i % 2) * .2 + (r() - .5) * .014, y + tall / 2, -1.5 - Math.floor(i / 2) * .22], [.18, tall, .2], cards[(row + i) % 3]).rotation.y = (r() - .5) * .14
    }
  }
  // The set stands on a bracket off the bottle stand, clear of the shelves.
  board(g, .678, .96, 1.362, -1.66, .18)
  rod(g, [.678, 1.24, -1.66], [.9, 1.338, -1.66], .007, iron, 6)
  radio(g, .82, 1.362, -1.66)
}

// The things in the middle of the goods: the tin box, the scale and the calendar card.
export function hungCentre(g: T.Object3D) {
  const iron = aged('#3a342a')
  tinBox(g, .78, 1.62, -.46)
  rod(g, [.78, 1.755, -.46], [.82, 2.02, -.75], .002, iron, 3)
  dialScale(g, 1.115, 1.525, -.75, .448)
  // A framed calendar card hung in front of the goods (forward of the packet strips), and the rail it hangs from,
  // slung off the pipe frame.
  tag(place(g, blessingCard(), 1.02, 1.875, -.64, -.08), 'shop-rice-blessing')
  rod(g, [.86, 2.052, -.64], [1.6, 2.046, -.64], .006, iron, 5)
  for (const x of [.88, 1.56]) rod(g, [x, 2.049, -.64], [x, 2.02, -.75], .003, iron, 4)
  // An S hook over the rail and through the card's eye.
  wire(g, [[1.02, 2.038, -.632], [1.02, 2.0334, -.639], [1.02, 2.036, -.646], [1.02, 2.052, -.648], [1.02, 2.058, -.64], [1.02, 2.053, -.632]], .0012, iron)
}
