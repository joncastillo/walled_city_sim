// The clinic's own furniture. Evidence: the herb drawer cabinet, couch drape and wall chart of the private
// reference batch (modern or undated photos), and the white fittings of the dentist's surgery (U10). Each piece
// has its back to -Z and stands on y 0, like the shared furniture.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

type V3 = [number, number, number]
const flat = new Map<string, T.MeshStandardMaterial>()
const skin = (color: string, roughness = .7, metalness = 0) => {
  const key = color + roughness + metalness
  if (!flat.has(key)) flat.set(key, new T.MeshStandardMaterial({ color, roughness, metalness }))
  return flat.get(key)!
}
const steel = () => skin('#a9aca6', .32, .7), brass = () => skin('#a9853f', .35, .75)
const linen = () => skin('#d5d0c0', .92), teal = () => skin('#5f8f8a', .9), enamel = () => skin('#d6d3c4', .35)
const glass = () => flat.get('glass') ?? (flat.set('glass', new T.MeshStandardMaterial({ color: '#b9cbc4', roughness: .08, transparent: true, opacity: .22, depthWrite: false })), flat.get('glass')!)

let lacquered: T.Material | undefined
// Old red-brown lacquer over wood: a grain of long streaks, darkened and rubbed pale in patches.
function lacquer() {
  if (lacquered) return lacquered
  const size = 128, data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = i / size * Math.PI * 2, v = j / size * Math.PI * 2
    const grain = .5 + .25 * Math.sin(u * 23 + 3 * Math.sin(v * 2 + Math.sin(u * 5))) + .25 * Math.sin(u * 61 + v * 3)
    const cloud = .5 + .5 * Math.sin(u * 2 + 2 * Math.sin(v * 3)) * Math.sin(v * 2 + Math.sin(u * 4))
    const rub = Math.max(0, Math.sin(u * 3 + 1) * Math.sin(v * 5 + 2 * u) - .55)
    const color = [66 + 32 * grain - 20 * cloud + 80 * rub, 32 + 18 * grain - 10 * cloud + 58 * rub, 21 + 9 * grain - 6 * cloud + 36 * rub]
    data.set([...color.map(c => Math.min(255, Math.max(0, c))), 255], (j * size + i) * 4)
  }
  const map = new T.DataTexture(data, size, size)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return lacquered = new T.MeshStandardMaterial({ map, roughness: .36 })
}

function piece() {
  const g = new T.Group()
  const add = (geometry: T.BufferGeometry, finish: T.Material, at: V3) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(...at)
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
    return mesh
  }
  const box = (at: V3, size: V3, finish: T.Material, round = 0) =>
    add(round ? new RoundedBoxGeometry(...size, 2, round) : new T.BoxGeometry(...size), finish, at)
  const drum = (at: V3, radius: number, height: number, finish: T.Material, top = radius, sides = 12) =>
    add(new T.CylinderGeometry(top, radius, height, sides), finish, at)
  const rod = (from: V3, to: V3, radius: number, finish: T.Material) => {
    const a = new T.Vector3(...from), along = new T.Vector3(...to).sub(a)
    const mesh = drum([0, 0, 0], radius, along.length(), finish, radius, 6)
    mesh.position.copy(a).addScaledVector(along, .5)
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize())
  }
  return { g, add, box, drum, rod }
}

// A lettered picture on a flat panel. Without a canvas (the building check) it stays plain paper.
function lettered(key: string, width: number, height: number, plain: string, draw: (c: CanvasRenderingContext2D) => void) {
  if (typeof document === 'undefined') return skin(plain, .85)
  if (!flat.has(key)) {
    const canvas = document.createElement('canvas')
    canvas.width = width; canvas.height = height
    const c = canvas.getContext('2d')!
    c.fillStyle = plain; c.fillRect(0, 0, width, height)
    draw(c)
    // Age spots, so no paper is clean.
    for (let i = 0; i < width * height / 500; i++) {
      c.fillStyle = 'rgba(110,80,40,' + (.04 + (i % 7) * .012) + ')'
      c.fillRect((i * 97.3) % width, (i * 57.7) % height, 1 + i % 3, 1 + i % 2)
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    flat.set(key, new T.MeshStandardMaterial({ map, roughness: .85 }))
  }
  return flat.get(key)!
}
const herbs = ['當歸', '黃芪', '甘草', '白朮', '川芎', '茯苓', '熟地', '白芍', '黨參', '杜仲', '桂枝', '陳皮', '半夏', '柴胡', '牛膝', '紅花', '丹參', '防風', '薄荷', '枸杞']
const label = (name: string) => lettered('herb' + name, 64, 128, '#d8c9a0', c => {
  c.fillStyle = '#231a12'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 46px serif'
  ;[...name].forEach((ch, i) => c.fillText(ch, 32, 36 + i * 56))
})

function couch() {
  const { g, box, rod, drum } = piece()
  const wood = lacquer()
  for (const x of [-.82, .82]) for (const z of [-.3, .3]) box([x, .31, z], [.065, .62, .065], wood, .008)
  for (const z of [-.3, .3]) { box([0, .59, z], [1.71, .08, .045], wood, .006); box([0, .17, z], [1.6, .04, .03], wood, .004) }
  for (const x of [-.82, .82]) { box([x, .59, 0], [.045, .08, .56], wood, .006); box([x, .17, 0], [.03, .04, .56], wood, .004) }
  box([0, .665, 0], [1.76, .085, .69], skin('#5a3a2c', .5), .03)
  box([0, .72, 0], [1.78, .035, .71], linen(), .014)
  // The sheet hangs in loose folds down both long sides.
  for (const z of [-.36, .36]) for (let i = 0; i < 17; i++) {
    const drop = .15 + .045 * Math.sin(i * 2.1 + z * 9) + .02 * Math.sin(i * 5.3)
    const fold = box([-.848 + i * .106, .737 - drop / 2, z + .008 * Math.sin(i * 1.7)], [.112, drop, .012], linen(), .005)
    fold.rotation.y = .12 * Math.sin(i * 2.6)
  }
  box([-.66, .785, 0], [.33, .09, .48], skin('#e4dfcf', .95), .04)
  box([.42, .752, 0], [.72, .028, .735], teal(), .012)
  for (const z of [-.372, .372]) box([.42, .66, z], [.72, .16, .012], teal(), .005)
  const roll = drum([.72, .805, 0], .062, .42, teal())
  roll.rotation.x = Math.PI / 2
  // A spittoon basin on the floor under the head end.
  drum([-.5, .06, .05], .13, .12, enamel(), .17, 20)
  drum([-.5, .123, .05], .174, .012, skin('#2f4a72', .35), .174, 20)
  for (const x of [-.82, .82]) rod([x, .17, -.3], [x, .59, .3], .008, wood)
  return g
}

function herbCabinet() {
  const { g, box, drum, add } = piece()
  const wood = lacquer()
  box([0, .84, -.02], [.84, 1.42, .38], wood, .008)
  box([0, 1.565, -.01], [.88, .035, .42], wood, .008)
  for (const x of [-.385, .385]) for (const z of [-.175, .135]) box([x, .065, z], [.055, .13, .055], wood, .005)
  const pull = (x: number, y: number) => {
    add(new T.TorusGeometry(.017, .0035, 6, 14), brass(), [x, y - .012, .187])
    drum([x, y + .004, .185], .007, .008, brass()).rotation.x = Math.PI / 2
  }
  for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) {
    const x = -.32 + i * .16, y = .405 + j * .2
    box([x, y, .174], [.148, .186, .016], wood, .004)
    pull(x, y - .045)
    box([x, y + .035, .1835], [.045, .09, .002], label(herbs[(i * 7 + j * 3) % herbs.length]))
  }
  for (const x of [-.2, .2]) {
    box([x, .215, .174], [.385, .15, .016], wood, .004)
    for (const at of [-.08, .08]) pull(x + at, .225)
  }
  // Glazed jars with cloth-tied stoppers, and one tin.
  for (const [i, x] of [-.31, -.14, .03, .2].entries()) {
    const tall = .14 + (i % 2) * .04, glaze = skin(['#3f5d4e', '#6d4426', '#c9c3ae', '#31475f'][i], .25)
    drum([x, 1.583 + tall / 2, -.02], .058, tall, glaze, .066, 16)
    drum([x, 1.583 + tall + .018, -.02], .066, .036, glaze, .032, 16)
    drum([x, 1.583 + tall + .048, -.02], .034, .026, skin('#8c2f25', .9), .034, 12)
    box([x, 1.583 + tall * .55, .046], [.05, .08, .002], label(herbs[i * 4 + 2]))
  }
  box([.35, 1.66, -.03], [.11, .16, .11], skin('#8f3a2a', .4, .3), .01)
  return g
}

function medcab() {
  const { g, box, drum } = piece()
  const white = skin('#cfcbb8', .45)
  box([0, 1.49, .012], [.62, .716, .012], skin('#a8b0a4', .7))
  for (const x of [-.305, .305]) box([x, 1.49, .09], [.028, .74, .17], white, .004)
  for (const y of [1.12, 1.36, 1.61, 1.86]) box([0, y, .089], [.584, .022, .164], white, .003)
  box([0, 1.885, .095], [.67, .03, .2], white, .005)
  for (const [row, y] of [1.131, 1.371, 1.621].entries()) for (let i = 0; i < 6; i++) {
    const x = -.235 + i * .094, pick = (i * 5 + row * 3) % 7, tall = .09 + (pick % 3) * .03
    if (pick === 4) { box([x, y + .045, .085], [.07, .09, .09], skin('#b8a06a', .7), .005); continue }
    const tone = skin(['#6b3f1d', '#d9d5c6', '#40634a', '#7a4a1f', '#cfd6d2', '#8a5a28', '#e1d9bf'][pick], .2)
    drum([x, y + tall / 2, .085], .032, tall, tone)
    drum([x, y + tall + .012, .085], .018, .024, skin(pick % 2 ? '#a3281f' : '#2c2a26', .5))
    box([x, y + tall * .45, .118], [.038, .045, .002], label(herbs[(i + row * 6) % herbs.length]))
  }
  for (const x of [-.148, .148]) {
    for (const s of [-.137, .137]) box([x + s, 1.49, .179], [.02, .72, .016], white, .003)
    for (const y of [1.14, 1.49, 1.84]) box([x, y, .179], [.275, .02, .016], white, .003)
    box([x, 1.49, .176], [.265, .69, .003], glass())
    drum([x - Math.sign(x) * .117, 1.46, .194], .009, .016, brass()).rotation.x = Math.PI / 2
  }
  const cross = skin('#a62a20', .6)
  box([0, 1.945, .188], [.09, .028, .006], cross); box([0, 1.945, .1885], [.028, .09, .006], cross)
  return g
}

function needleTray() {
  const { g, box, drum, rod } = piece()
  for (const x of [-.2, .2]) for (const z of [-.15, .15]) {
    rod([x, .05, z], [x, .78, z], .011, steel())
    const wheel = drum([x, .028, z], .026, .02, skin('#222120', .6))
    wheel.rotation.z = Math.PI / 2
  }
  for (const y of [.3, .77]) {
    box([0, y, 0], [.44, .012, .34], enamel(), .004)
    for (const z of [-.17, .17]) box([0, y + .016, z], [.45, .028, .008], steel(), .002)
    for (const x of [-.22, .22]) box([x, y + .016, 0], [.008, .028, .34], steel(), .002)
  }
  box([-.07, .785, .02], [.24, .012, .2], steel(), .004)
  for (let i = 0; i < 14; i++) {
    const x = -.16 + i * .013
    rod([x, .795, -.05], [x + .004, .795, .06], .0012, steel())
    rod([x, .795, .06], [x + .006, .795, .095], .0028, brass())
  }
  drum([.13, .825, -.07], .045, .095, glass(), .045, 16)
  drum([.13, .805, -.07], .038, .05, linen())
  drum([.13, .878, -.07], .048, .012, steel(), .048, 16)
  drum([.14, .835, .09], .028, .115, skin('#5b3316', .15))
  drum([.14, .903, .09], .012, .024, skin('#d8d4c6', .5))
  drum([-.1, .345, 0], .1, .07, enamel(), .12, 20)
  box([.1, .33, 0], [.14, .05, .2], linen(), .02)
  return g
}

function desk() {
  const { g, box, drum, rod } = piece()
  const wood = lacquer()
  box([0, .755, 0], [1.05, .04, .56], wood, .008)
  box([0, .779, 0], [.98, .006, .5], glass())
  for (const x of [-.49, .49]) for (const z of [-.245, .245]) box([x, .368, z], [.05, .735, .05], wood, .006)
  box([.32, .53, 0], [.3, .4, .5], wood, .006)
  box([0, .5, -.245], [.96, .42, .016], wood)
  for (let i = 0; i < 3; i++) {
    const y = .665 - i * .128
    box([.32, y, .256], [.27, .116, .012], wood, .003)
    box([.32, y, .268], [.08, .014, .014], brass(), .004)
  }
  // Pulse cushion, the case book, brush pot, abacus, thermos and tea mug.
  box([-.04, .808, .1], [.17, .05, .09], skin('#8c2f28', .9), .022)
  const book = box([-.3, .79, .07], [.22, .016, .16], skin('#e2d8bb', .9), .003)
  book.rotation.y = .14
  box([-.3, .7995, .07], [.004, .002, .155], skin('#6d5a3a', .9)).rotation.y = .14
  for (let i = 0; i < 9; i++) box([-.375 + i * .019, .7992, .06], [.002, .001, .12 - (i % 3) * .02], skin('#2a241c', .9)).rotation.y = .14
  drum([-.4, .83, -.15], .032, .1, skin('#31475f', .25))
  for (let i = 0; i < 4; i++) rod([-.4, .85, -.15], [-.43 + i * .02, .99 + (i % 2) * .02, -.17 + i * .012], .004, skin('#8a6a3c', .6))
  box([.12, .795, -.13], [.3, .022, .13], skin('#2e1a10', .4), .003)
  for (let i = 0; i < 11; i++) for (let k = 0; k < 4; k++) drum([-.006 + i * .026, .809, -.175 + k * .03], .008, .008, skin('#120c09', .3))
  drum([.42, .91, -.13], .058, .25, skin('#9a3326', .3, .2), .058, 20)
  drum([.42, 1.052, -.13], .045, .035, steel(), .03)
  drum([.3, .835, .12], .038, .095, enamel(), .042, 16)
  drum([.3, .884, .12], .044, .006, skin('#2f4a72', .35), .044, 16)
  return g
}

// The meridian chart in its black frame: a standing figure, its channels and points, and columns of names.
function chart() {
  const { g, box } = piece()
  const sheetFace = lettered('chart', 512, 760, '#e4d9ba', c => {
    c.fillStyle = '#7a1f18'; c.font = 'bold 44px serif'; c.textAlign = 'center'
    c.fillText('針灸經穴圖', 256, 56)
    c.strokeStyle = '#4a3624'; c.lineWidth = 3; c.lineJoin = 'round'
    const path = (p: number[][]) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke() }
    c.beginPath(); c.ellipse(256, 130, 34, 44, 0, 0, 7); c.stroke()
    for (const s of [-1, 1]) {
      const x = (d: number) => 256 + s * d
      path([[x(14), 170], [x(18), 190], [x(72), 208], [x(98), 300], [x(120), 420], [x(134), 462], [x(112), 466], [x(96), 410], [x(70), 310], [x(52), 260], [x(44), 340], [x(56), 420], [x(50), 540], [x(44), 660], [x(62), 694], [x(20), 694], [x(20), 640], [x(16), 530], [x(6), 430]])
    }
    for (const [i, color] of ['#b02a22', '#2a5c8a', '#3f7a48', '#8a6a1c'].entries()) for (const s of [-1, 1]) {
      c.strokeStyle = color; c.fillStyle = color; c.lineWidth = 2.5
      const line = [[256 + s * (6 + i * 8), 178], [256 + s * (12 + i * 14), 250 + i * 12], [256 + s * (8 + i * 10), 420], [256 + s * (18 + i * 7), 540], [256 + s * (26 + i * 5), 670]]
      if (i === 3) line.splice(1, 4, [256 + s * 60, 214], [256 + s * 86, 320], [256 + s * 116, 440])
      path(line)
      for (let k = 0; k < line.length - 1; k++) for (let t = 0; t < 1; t += .25) {
        const x = line[k][0] + (line[k + 1][0] - line[k][0]) * t, y = line[k][1] + (line[k + 1][1] - line[k][1]) * t
        c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill()
        if ((k * 4 + t * 4 + i) % 3 === 0) { c.lineWidth = 1; path([[x, y], [256 + s * 150, y + i * 6]]); c.lineWidth = 2.5 }
      }
    }
    c.fillStyle = '#2b2118'; c.font = '17px serif'
    const names = ['百會', '風池', '肩井', '大椎', '曲池', '內關', '合谷', '中脘', '氣海', '關元', '足三里', '陽陵泉', '三陰交', '太衝']
    names.forEach((n, i) => { const x = i % 2 ? 450 : 62; c.fillText(n, x, 190 + Math.floor(i / 2) * 68) })
    c.strokeStyle = '#7a1f18'; c.lineWidth = 4; c.strokeRect(14, 14, 484, 732)
  })
  const black = skin('#1d1915', .4)
  box([0, 1.55, .008], [.56, .82, .008], skin('#b9ae92', .9))
  const face = box([0, 1.55, .0135], [.52, .772, .003], sheetFace)
  face.castShadow = false
  for (const x of [-.275, .275]) box([x, 1.55, .018], [.028, .84, .028], black, .004)
  for (const y of [1.144, 1.956]) box([0, y, .018], [.53, .028, .028], black, .004)
  for (const s of [-1, 1]) box([s * .11, 2.03, .006], [.003, .27, .003], skin('#332e26', .8)).rotation.z = s * .9
  return g
}

export const clinicProps: Record<string, () => T.Object3D> = {
  clinicCouch: couch, herbCabinet, clinicMedcab: medcab, needleCart: needleTray, clinicDesk: desk, meridianChart: chart,
}
