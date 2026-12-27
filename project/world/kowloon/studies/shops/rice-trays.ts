// The sloped rice trays with their price slats, after P39: six plank trays on a panelled stand, a tin
// scoop, bran dust and spilt grain. P39 shows the trays, heaps and slats; the four names are recorded in
// tools-project/shop-view/art-jobs.json. The joinery, the grades of rice and the prices are inferred.
import { T, box, rod, place, random, canvasMap } from './kit'
import { art } from './art'
import { glossy } from '../../../../materials/shop-reflection'
import { reclaimed } from '../../../../materials/reclaimed'
import { lightGraphics } from '../../../../../engine/quality'

// What fills each tray: its colours, and the length and breadth of a grain in metres.
type Grade = { tones: string[], long: number, wide: number }
const grades: Grade[] = [
  // The four named white rices: fragrant, golden crown, an older yellowish silk grain and silver silk.
  { tones: ['#ebe5d0', '#f3efe0', '#ded6bc', '#e6dfc6'], long: .0042, wide: .0013 },
  { tones: ['#e4d3a6', '#d9c48e', '#eee0b8', '#cdb87f'], long: .0046, wide: .00115 },
  { tones: ['#cfb57a', '#dcc690', '#bfa266', '#e3d2a4'], long: .0042, wide: .0012 },
  { tones: ['#f4f3ee', '#e9e8e2', '#fbfaf6', '#dddbd2'], long: .0044, wide: .0011 },
  // Unlabelled: brown rice with its bran on, and short chalky glutinous rice.
  { tones: ['#a9804c', '#946a3a', '#bd955c', '#7e5a32'], long: .0038, wide: .0016 },
  { tones: ['#f1ede0', '#e6e0cc', '#fdfaf0', '#d8d0b8'], long: .0032, wide: .00165 },
]
// Hong Kong dollars for a catty, the usual measure. Not read from any record.
const prices = ['4.2', '4.5', '3.8', '3.2']

// The packed grain under the loose pieces: the same colours, with shadow between them.
const finishes = new Map<number, T.MeshStandardMaterial>()
function bed(i: number) {
  let made = finishes.get(i)
  if (made) return made
  const { tones, long, wide } = grades[i]
  const gap = '#' + new T.Color(tones[1]).multiplyScalar(.5).getHexString()
  const paint = (relief: boolean) => canvasMap(512, 384, c => {
    const s = random(61 + i)
    c.fillStyle = relief ? '#404040' : gap
    c.fillRect(0, 0, 512, 384)
    // 512 pixels span the .296 m of the tray.
    const rx = long * 1730, ry = wide * 1730
    for (let k = 0; k < 5600; k++) {
      const x = s() * 512, y = s() * 384, turn = s() * Math.PI
      for (const [dy, fill] of [[2, relief ? '#202020' : '#2a1c0c40'], [0, relief ? ['#a0a0a0', '#c8c8c8', '#f0f0f0'][k % 3] : tones[k % 4]]] as const) {
        c.fillStyle = fill
        c.beginPath()
        c.ellipse(x, y + dy, rx, ry, turn, 0, Math.PI * 2)
        c.fill()
      }
    }
  })
  const bumpMap = paint(true)
  bumpMap.colorSpace = T.NoColorSpace
  finishes.set(i, made = new T.MeshStandardMaterial({ map: paint(false), bumpMap, bumpScale: 1.1, roughness: .72 }))
  return made
}

// The surface of the rice in a tray: a heap poured towards the back that slumps to the rails, with the
// hollow a scoop left near the front.
function surface(x: number, z: number, seed: number) {
  const cone = Math.max(0, 1 - Math.hypot(x / .158, (z + .012) / .118))
  const dip = Math.max(0, 1 - Math.hypot((x - .05 * Math.sin(seed * 2.3)) / .065, (z - .056) / .042))
  return .014 + .07 * cone * (1 - .22 * cone ** 5) - .016 * dip ** .7 * Math.min(1, cone * 4) +
    .0018 * Math.sin(x * 91 + seed) * Math.sin(z * 103 - seed) + .0007 * Math.sin(x * 260) * Math.sin(z * 230 + seed)
}

// Loose grains, each with its own lie and shade, scattered by 'at' on to whatever they rest on.
const grainShape = new T.OctahedronGeometry(1, 0)
const chalk = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .58 })
function scatter(count: number, seed: number, grade: Grade, at: (s: () => number, p: T.Vector3) => void, tilt = .7) {
  const mesh = new T.InstancedMesh(grainShape, chalk, count), s = random(seed), spot = new T.Object3D(), colour = new T.Color()
  for (let k = 0; k < count; k++) {
    at(s, spot.position)
    spot.rotation.set((s() - .5) * tilt, s() * 6.3, (s() - .5) * tilt)
    // One in twelve is a broken piece.
    const broken = s() < .085 ? .5 : 1
    spot.scale.set(grade.long * (.85 + s() * .3) * broken, grade.wide * .82, grade.wide)
    spot.updateMatrix()
    mesh.setMatrixAt(k, spot.matrix)
    mesh.setColorAt(k, colour.set(grade.tones[Math.floor(s() * 4)]))
  }
  mesh.raycast = () => {}
  return mesh
}

// Pale bran that settles on everything near the trays: specks and soft drifts, thickest along one edge.
const films = new Map<string, T.MeshStandardMaterial>()
function bran(seed: number, w: number, h: number, weight = 1, patch = false) {
  const key = [seed, w, h, weight, patch].join()
  let made = films.get(key)
  if (made) return made
  const px = Math.min(1024, Math.round(w * 1600)), py = Math.max(16, Math.round(h * 1600))
  const map = canvasMap(px, py, c => {
    const s = random(seed), area = px * py
    for (let k = 0; k < area / 500 * weight; k++) {
      c.fillStyle = '#d9cba618'
      c.beginPath()
      c.ellipse(s() * px, s() ** 2 * py, 3 + s() * 14, 2 + s() * 7, 0, 0, Math.PI * 2)
      c.fill()
    }
    for (let k = 0; k < area / 40 * weight; k++) {
      c.fillStyle = ['#eadfbe90', '#cdbb8c80', '#f3ecd6b0', '#8a6c4470'][k % 4]
      const d = .7 + s() * s() * 2.4
      c.fillRect(s() * px, s() ** 1.7 * py, d, d)
    }
    if (!patch) return
    // A loose patch thins out to nothing all round.
    c.globalCompositeOperation = 'destination-in'
    c.setTransform(px / 2, 0, 0, py / 2, px / 2, py / 2)
    const fade = c.createRadialGradient(0, 0, .1, 0, 0, 1)
    fade.addColorStop(0, '#000f')
    fade.addColorStop(1, '#0000')
    c.fillStyle = fade
    c.fillRect(-1, -1, 2, 2)
  })
  films.set(key, made = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1 }))
  return made
}
// A film lying flat, just clear of the face under it.
function dust(g: T.Object3D, x: number, y: number, z: number, w: number, d: number, seed: number, weight = 1, yaw = 0, patch = false) {
  const film = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), bran(seed, w, d, weight, patch))
  return place(g, film, x, y, z, yaw)
}

// A card below the name on a slat: the price brushed in red, the measure under it in black.
function priceCard(price: string, seed: number) {
  const map = canvasMap(256, 256, c => {
    const s = random(seed * 17 + 5)
    c.fillStyle = '#e6d9ae'
    c.fillRect(0, 0, 256, 256)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#a32a1c'
    c.font = 'bold 118px "KaiTi", "Microsoft JhengHei", serif'
    c.fillText('$' + price, 128, 96, 232)
    c.fillStyle = '#1d150c'
    c.font = 'bold 62px "KaiTi", "Microsoft JhengHei", serif'
    c.fillText('\u{6bcf}\u{65a4}', 128, 194)
    // Fly marks, damp and thumbing round the edges.
    for (let k = 0; k < 260; k++) {
      c.fillStyle = k % 5 ? '#6a4a2014' : '#2a1a0880'
      const edge = k % 5, x = s() * 256, y = edge ? (s() < .5 ? s() ** 3 * 60 : 256 - s() ** 3 * 60) : s() * 256
      c.beginPath()
      c.ellipse(x, y, edge ? 3 + s() * 16 : 1 + s(), edge ? 2 + s() * 9 : 1 + s(), 0, 0, Math.PI * 2)
      c.fill()
    }
  })
  return new T.Mesh(new T.PlaneGeometry(.054, .058), new T.MeshStandardMaterial({ map, roughness: .85 }))
}

// A tin scoop: a half-round trough with a closed back, rolled edges, a few grains in it and a wooden grip.
function tinScoop() {
  const scoop = new T.Group(), tin = glossy({ color: '#c6c8bd', side: T.DoubleSide }, .5), edge = glossy({ color: '#8d8f86' }, .4)
  const trough = new T.CylinderGeometry(.034, .03, .09, 24, 1, true, Math.PI, Math.PI).rotateZ(Math.PI / 2)
  scoop.add(new T.Mesh(trough, tin))
  place(scoop, new T.Mesh(new T.CircleGeometry(.03, 24, Math.PI, Math.PI), tin), -.045, 0, 0, -Math.PI / 2)
  for (const e of [-1, 1]) rod(scoop, [-.045, 0, e * .03], [.045, 0, e * .034], .0022, edge, 8)
  rod(scoop, [-.047, -.008, 0], [-.064, -.002, 0], .007, edge, 10)
  rod(scoop, [-.064, -.002, 0], [-.128, .019, 0], .0105, glossy({ color: '#6e4a28' }, .15), 12)
  rod(scoop, [-.128, .019, 0], [-.138, .022, 0], .0125, glossy({ color: '#533419' }, .2), 12)
  const load = new T.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), at = load.attributes.position
  const heap = (x: number, z: number) => Math.sqrt(Math.max(0, 1 - x * x - z * z)) * (1 + .2 * Math.sin(x * 7 + 1) * Math.sin(z * 5))
  for (let i = 0; i < at.count; i++) at.setXYZ(i, at.getX(i) * .038, heap(at.getX(i), at.getZ(i)) * .01, at.getZ(i) * .025)
  load.computeVertexNormals()
  place(scoop, new T.Mesh(load, new T.MeshStandardMaterial({ color: '#bdb496', roughness: .8 })), .001, -.022, 0)
  scoop.add(scatter(lightGraphics ? 160 : 520, 911, grades[0], (s, p) => {
    const far = Math.sqrt(s()), turn = s() * 6.3, x = Math.cos(turn) * far, z = Math.sin(turn) * far
    p.set(.001 + x * .039, -.0212 + heap(x, z) * .01, z * .025)
  }))
  return scoop
}

export function riceTrays(g: T.Object3D, r: () => number) {
  const wood = reclaimed(2), rail = reclaimed(3), dark = '#2a1c10'
  const worn = new T.MeshStandardMaterial({ color: '#a88a62', roughness: .55 })
  const iron = glossy({ color: '#4a3a2a' }, .25)

  // The stand: a panelled front between square legs, under a board that carries the sloped bearers.
  box(g, [.62, .335, -1.175], [.98, .55, .41], wood)
  for (const x of [.13, .45, .79, 1.11]) box(g, [x, .31, -.962], [.04, .62, .022], rail)
  for (const y of [.075, .575]) box(g, [.62, y, -.962], [1.02, .055, .016], rail)
  for (const x of [.135, 1.105]) for (const z of [-.985, -1.365]) box(g, [x, .03, z], [.055, .06, .055], dark)
  box(g, [.62, .622, -1.173], [1.04, .024, .436], rail)
  dust(g, .62, .6346, -1.173, 1.02, .42, 31, .5)

  // Each row rests on wedges cut to the slope of its trays.
  const slope = .34, sin = Math.sin(slope), cos = Math.cos(slope)
  const rows = [{ y: .725, z: -.99 }, { y: .85, z: -1.25 }]
  for (const row of rows) {
    const under = (z: number) => row.y - .044 / cos - Math.tan(slope) * (z - row.z) - .001
    const side = new T.Shape()
    const back = row.z - .12, front = Math.min(row.z + .09, -.955)
    side.moveTo(-back, .6345)
    side.lineTo(-front, .6345)
    side.lineTo(-front, under(front))
    side.lineTo(-back, under(back))
    const wedge = new T.ExtrudeGeometry(side, { depth: .022, bevelEnabled: false }).rotateY(Math.PI / 2)
    for (const x of [.12, .42, .78, 1.08]) place(g, new T.Mesh(wedge, rail), x - .011, 0, 0)
  }

  for (let i = 0; i < 6; i++) {
    const col = i % 3, row = rows[Math.floor(i / 3)], x = .26 + col * .36, grade = grades[i]
    // A plank tray tipped towards the buyer, with a lip rubbed pale and nailed corners.
    const tray = place(g, new T.Group(), x, row.y, row.z)
    tray.rotation.x = slope
    tray.scale.set(1.09, 1.25, 1.15)
    box(tray, [0, -.02, 0], [.32, .03, .23], wood)
    for (const e of [-1, 1]) box(tray, [e * .155, .012, 0], [.014, .056, .23], rail)
    for (const e of [-1, 1]) box(tray, [0, .012, e * .11], [.296, .056, .014], rail)
    // Years of hands and scoops have taken the edge of the front lip back to bare wood.
    rod(tray, [-.146, .0392, .1164], [.146, .0392, .1164], .0022, worn, 8)
    for (const ex of [-.155, .155]) for (const ez of [-.103, .103]) rod(tray, [ex, .0398, ez], [ex, .0418, ez], .003, iron, 8)

    // Bran along the four rails, and grains caught on them.
    dust(tray, 0, .0404, .1078, .29, .0108, 40, 1.1)
    dust(tray, 0, .0404, -.11, .29, .0136, 46, 1.4, Math.PI)
    for (const e of [-1, 1]) dust(tray, e * .155, .0404, 0, .2, .0134, 52, 1.2, Math.PI / 2)
    tray.add(scatter(lightGraphics ? 20 : 45, 700 + i, { ...grade, long: grade.long * .75, wide: grade.wide * .75 }, (s, p) => {
      const a = s() < .5, e = s() < .5 ? -1 : 1
      // Most lie near the corners, out of reach of a sleeve.
      const t = (s() < .5 ? -1 : 1) * (1 - s() * s())
      p.set(a ? t * .14 : e * (.152 + s() * .006), .0412, a ? e * (.107 + s() * .006) : t * .095)
    }, .1))

    const heap = new T.PlaneGeometry(.296, .206, 56, 40).rotateX(-Math.PI / 2), at = heap.attributes.position
    for (let j = 0; j < at.count; j++) at.setY(j, surface(at.getX(j), at.getZ(j), i))
    heap.computeVertexNormals()
    tray.add(new T.Mesh(heap, bed(i)))
    // Whole grains over the bed give the heap its depth and break up its outline.
    tray.add(scatter(lightGraphics ? 600 : 2400, 800 + i, grade, (s, p) => {
      const px = (s() - .5) * .29, pz = (s() - .5) * .198
      p.set(px, surface(px, pz, i) + grade.wide * (.3 + s() * .9), pz)
    }))

    if (i < 4) {
      // A lath stuck in the heap: the name above, the price on a card below it.
      const slat = place(g, new T.Group(), x + .085, row.y + .215, row.z - .03, -.1)
      slat.scale.setScalar(.84)
      slat.rotation.z = (r() - .5) * .1
      box(slat, [0, -.012, -.0045], [.058, .34, .006], '#b59a68')
      place(slat, art('tag-' + (i + 1), .05, .242), 0, .034, 0)
      const card = place(slat, priceCard(prices[i], i), 0, -.119, .0006)
      card.rotation.z = (r() - .5) * .06
      for (const y of [.15, -.093]) rod(slat, [0, y, 0], [0, y, .0022], .0024, iron, 8)
    }
  }

  // The scoop left in the hollow of the first tray, lying with the slope.
  const spot = new T.Vector3(.02, surface(.02, .048, 0) + .025, .048)
  const front = new T.Group()
  front.position.set(.26, rows[0].y, rows[0].z)
  front.rotation.x = slope
  front.scale.set(1.09, 1.25, 1.15)
  front.updateMatrix()
  const scoop = tinScoop()
  scoop.position.copy(spot.applyMatrix4(front.matrix))
  scoop.rotation.set(slope, .55, .06, 'XYZ')
  g.add(scoop)

  // Spilt rice and bran on the ledge of the lower rail, on the board between the wedges and on the floor.
  const spilt = grades[0]
  g.add(scatter(lightGraphics ? 90 : 260, 622, spilt, (s, p) => p.set([.17, .49, .83][Math.floor(s() * 3)] + s() * .23, .6041, -.967 + s() * .011), .05))
  dust(g, .62, .6029, -.962, 1.0, .015, 33, 1.3)
  g.add(scatter(lightGraphics ? 100 : 320, 623, spilt, (s, p) => {
    const x = .14 + s() * .96
    p.set(x, .6358, -1.14 + (s() - .5) * .03 * (1 + s()))
  }, .1))
  // The floor spill stays left of the sack pallet (rice-sacks.ts) and clear of the legs.
  g.add(scatter(lightGraphics ? 120 : 340, 624, spilt, (s, p) => {
    const mid = [.24, .4, .5][Math.floor(s() * 3)], far = s() ** 2 * .08, turn = s() * 6.3
    p.set(mid + Math.cos(turn) * far * 1.4, .0062, -.915 + Math.abs(Math.sin(turn)) * far * .7)
  }, .1))
  for (const [i, x] of [.3, .45].entries()) dust(g, x, .0044 + i * .0002, -.868, .32, .14, 35 + i, 2.2, 0, true)
  // Bran and scuffing low on the panels, between the legs, where sacks and shins have rubbed.
  for (const [i, x] of [.29, .62, .95].entries()) place(g, new T.Mesh(new T.PlaneGeometry(.27, .16), bran(60 + i, .27, .16, 1.6, true)), x, .18, -.9694)
}
