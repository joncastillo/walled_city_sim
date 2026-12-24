// What hangs over the rice counter, after P39: a pipe frame with strips of snack packets and small bags,
// cellophane bags of dried goods, a tin box, the dial scale and a calendar card. P39 shows the hung crowd,
// the dark box with a pale label and the card. Packet brands, bag contents and the scale are inferred.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, box, rod, wire, place, random, canvasMap } from './kit'
import { wares, print, board } from './wares'
import { bag } from './crumple'
import { grimy } from './flour-wear'
import { radio } from './rice-goods'
import { tag } from '../../../../engine/tag'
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

// A strip of packets stapled down a length of tape from a wire hook.
function strip(g: T.Object3D, x: number, y: number, z: number, count: number, n: number, seed: number) {
  const r = random(seed * 61 + 7), made = place(g, new T.Group(), x, y, z, (r() - .5) * .5)
  const hook = place(made, new T.Mesh(new T.TorusGeometry(.009, .0015, 5, 14, Math.PI * 1.5), aged('#55504a')), 0, 0, 0)
  hook.rotation.z = -.4
  box(made, [0, -.012 - count * .032, -.002], [.012, count * .064, .0012], '#c9bd96')
  for (let i = 0; i < count; i++) {
    const packet = place(made, new T.Group(), (r() - .5) * .012, -.052 - i * .064, i % 2 * .004)
    packet.rotation.set((r() - .5) * .16, (r() - .5) * .5, (r() - .5) * .3)
    for (const side of [1, -1] as const) packet.add(new T.Mesh(pillow(.056, .074, .009, side), foil(n)))
    box(packet, [0, .033, .0016], [.01, .0022, .001], aged('#8a8a80'))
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

const dried = [
  { color: '#3a2416', size: [.016, .007, .016], count: 70 },
  { color: '#c4602c', size: [.0046, .0046, .0046], count: 320 },
  { color: '#701a10', size: [.012, .009, .009], count: 100 },
  { color: '#8a5420', size: [.017, .003, .012], count: 120 },
]

// A cellophane bag of dried goods: the load sags into the foot, the film gathers to a red string and flares.
function cellophane(g: T.Object3D, x: number, y: number, z: number, kind: number, seed: number) {
  const r = random(seed * 89 + 3), made = place(g, new T.Group(), x, y, z, (r() - .5) * .6)
  const film = new T.MeshStandardMaterial({ color: '#e4e8de', transparent: true, opacity: .17, roughness: .08, side: T.DoubleSide, depthWrite: false })
  const profile = [[.004, 0], [.045, .004], [.064, .026], [.068, .06], [.062, .1], [.047, .14], [.026, .17], [.009, .188], [.014, .203], [.031, .228]]
  const shape = new T.LatheGeometry(new T.SplineCurve(profile.map(([a, b]) => new T.Vector2(a, b))).getPoints(36), 40), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), a = Math.atan2(pz, px), up = py / .228
    const fold = 1 + (.03 + .2 * up * up) * Math.sin(a * 9 + seed) * Math.sin(a * 4 + up * 5) + .05 * Math.sin(a * 3 + up * 19 + seed)
    at.setXYZ(i, px * fold, py + (up > .9 ? .012 * Math.sin(a * 6 + seed) : 0), pz * fold * .8)
  }
  shape.computeVertexNormals()
  made.add(new T.Mesh(shape, film))
  const { color, size, count } = dried[kind]
  const load = new T.InstancedMesh(kind === 1 ? new T.TorusGeometry(.9, .36, 5, 9, Math.PI * 1.35) : new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: .7 }), count)
  const bit = new T.Object3D(), tone = new T.Color()
  for (let i = 0; i < count; i++) {
    const up = r() ** 1.3, a = r() * 6.3, reach = Math.sqrt(r()) * (up < .25 ? .038 + up * .08 : .058 - (up - .25) * .045)
    bit.position.set(Math.cos(a) * reach, .012 + up * .112, Math.sin(a) * reach * .8)
    bit.rotation.set(r() * 3, r() * 3, r() * 3)
    bit.scale.set(size[0], size[1], size[2]).multiplyScalar(.7 + r() * .4)
    bit.updateMatrix()
    load.setMatrixAt(i, bit.matrix)
    load.setColorAt(i, tone.set(color).multiplyScalar(.65 + r() * .7))
  }
  made.add(load)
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
  rod(made, [0, .09, 0], [0, drop, 0], .003, steel, 6)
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
    c.fillStyle = '#e6e0c8'
    c.beginPath()
    c.arc(128, 128, 126, 0, Math.PI * 2)
    c.fill()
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
  rod(made, [-.01, -.008, .024], [.038, .038, .024], .0018, '#8a1a12', 5)
  rod(made, [0, 0, .022], [0, 0, .028], .006, steel, 10)
  // Spilt grain left in the pan.
  const r = random(83)
  for (let i = 0; i < 70; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * .07
    box(made, [Math.cos(a) * d * .9, pan - .012, Math.sin(a) * d * .9], [.006, .0022, .0026], '#ded6bc').rotation.y = r() * 3
  }
}

export function hungGoods(g: T.Object3D) {
  const r = random(3920), iron = aged('#3a342a')
  for (const z of [-.75, -1.25]) rod(g, [.1, 2.02, z], [1.6, 2.02, z], .012, iron)
  for (const x of [.1, .85, 1.6]) {
    rod(g, [x, 2.02, -.75], [x, 2.6, -.75], .006, iron, 4)
    rod(g, [x, 2.02, -.75], [x, 2.02, -1.25], .008, iron, 6)
  }
  for (let i = 0; i < 22; i++) {
    const x = .72 + r() * .86, z = -.75 - (i % 3) * .2, drop = .04 + r() * .22
    rod(g, [x, 2.02, z], [x, 2.02 - drop, z], .0016, iron, 3)
    if (i % 3 === 0) strip(g, x, 2.01 - drop, z, 3 + i % 2, (i / 3) % 5, i + 1)
    else for (let j = 0; j < 2; j++) pouch(g, x + (r() - .5) * .025, 1.9 - drop - j * .126, z, .03 + r() * .018, .09 + r() * .035, ['#d8d4c4', '#c6c1ae', '#a89c7c', '#8a6a48'][i % 4], i * 3 + j + 20)
  }
  for (const [i, [x, y, z]] of ([[.82, 1.41, -.7], [1.02, 1.31, -.78], [1.5, 1.47, -.55], [1.36, 1.54, -.98]] as const).entries()) {
    cellophane(g, x, y, z, i, i + 1)
    rod(g, [x, y + .22, z], [x, 2.02, z < -.9 ? -1.0 : z], .0016, '#8a7a58', 3)
  }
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
  // Sacking bags hung at the right edge.
  for (const [i, [x, y, z]] of ([[1.5, 1.35, -.28], [1.52, 1.75, -.45], [1.4, 1.78, -.3]] as const).entries()) {
    bag(g, x, y, z, .11, .36, ['#8f897a', '#a9a596', '#6e6658'][i], 260 + i)
    rod(g, [x, y + .34, z], [x, 2.6, z], .003, '#3a352c', 3)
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
  dialScale(g, 1.08, 1.56, -1.25, .46)
  // A framed calendar card hung in front of the goods, and the rail it hangs from.
  const card = tag(place(g, new T.Group(), 1.02, 1.9, -.8, -.08), 'shop-rice-blessing')
  box(card, [0, 0, 0], [.2, .26, .014], '#1d1a14')
  place(card, new T.Mesh(new T.PlaneGeometry(.17, .23), print(wares.sardine)), 0, 0, .008).material = new T.MeshStandardMaterial({ roughness: .6, map: canvasMap(128, 176, c => {
    const s = random(2231)
    c.fillStyle = '#4a4438'
    c.fillRect(0, 0, 128, 176)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = ['#d8d0b8', '#1c1812', '#8a3a28', '#6a7478'][i % 4] + '66'
      c.fillRect(s() * 128, 24 + s() * 130, 2 + s() * 9, 2 + s() * 7)
    }
    c.fillStyle = '#e4dcc4'
    c.fillRect(8, 6, 112, 24)
    c.fillStyle = '#8a1c14'
    c.font = 'bold 20px "KaiTi",serif'
    c.textAlign = 'center'
    c.fillText('\u{5408}\u{5bb6}\u{5e73}\u{5b89}', 64, 25)
  }) })
  // A moulded brass edge, its hanging loop and a red silk knot with a tassel under the frame.
  for (const s of [-1, 1]) {
    box(card, [s * .096, 0, .009], [.009, .26, .006], '#8f7134')
    box(card, [0, s * .126, .009], [.2, .009, .006], '#8f7134')
    wire(card, [[s * .07, .13, 0], [0, .15, 0]], .0022, '#2a241c')
  }
  rod(card, [0, -.132, .004], [0, -.17, .004], .002, '#9c251a', 5)
  box(card, [0, -.18, .004], [.022, .022, .01], '#a9281c').rotation.z = Math.PI / 4
  for (let i = -2; i <= 2; i++) rod(card, [i * .002, -.194, .004], [i * .007, -.25, .004 + Math.abs(i) * .001], .0016, '#a9281c', 4)
  rod(g, [.6, 2.06, -.8], [1.6, 2.04, -.8], .006, iron, 5)
  rod(g, [1.02, 2.03, -.8], [1.02, 2.06, -.8], .002, iron, 3)
}
