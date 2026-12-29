// The dry goods of the rice store, after P39: tins, packets and opened cartons up the right wall, glass
// cases at the front corner, a top run under the ceiling and carrier bags hung full. P39 shows the
// crowding and some brands. Packet wording, brackets and bags are inferred.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, box, rod, place, random, glassCase, canvasMap, wire, crinkled } from './kit'
import { wares, print, cartons, bottle, type Ware } from './wares'
import { art } from './art'
import { grimy } from './flour-wear'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'

const ware = (name: string, caption: string, ground: string, ink: string): Ware => ({ name, caption, ground, ink })
const packets = {
  milk: ware('\u{5976}\u{7c89}', 'MILK POWDER', '#e8dcc0', '#1f4e82'),
  soap: ware('\u{80a5}\u{7682}', 'LAUNDRY SOAP', '#d8c47a', '#8a1c10'),
  salt: ware('\u{5473}\u{7cbe}', 'GOURMET POWDER', '#e8e4d4', '#a82418'),
  match: ware('\u{706b}\u{67f4}', 'SAFETY MATCH', '#8a2418', '#f2e2a8'),
  noodle: ware('\u{8766}\u{5b50}\u{9eb5}', 'NOODLES', '#c8702a', '#fff0c8'),
  sugar: ware('\u{7247}\u{7cd6}', 'CANE SUGAR', '#3a5a3a', '#f0e6c0'),
  biscuit: ware('\u{9905}\u{4e7e}', 'BISCUITS', '#2b4f7a', '#f4e4b0'),
  candle: ware('\u{8fce}\u{795e}', 'JOSS CANDLES', '#b02a1c', '#f4d878'),
}
const pick = [packets.milk, packets.soap, packets.salt, packets.match, packets.noodle, packets.sugar, packets.biscuit, packets.candle]

// Keep the iron behind the stock below. The rubbed edge is separate from the plank.
function shelf(g: T.Object3D, left: number, y: number, back: number, depth: number) {
  const right = 1.63, centre = (left + right) / 2, span = right - left
  const start = back + .006, iron = aged('#3a342a')
  box(g, [centre, y - .012, start + depth / 2], [span, .024, depth], reclaimed(3))
  box(g, [centre, y - .013, start + depth + .0045], [span, .027, .008], reclaimed(0))
  for (const x of [left + .06, centre, right - .06]) {
    box(g, [x, y - .08, back + .006], [.024, .094, .008], iron)
    box(g, [x, y - .0285, start + depth * .43], [.024, .008, depth * .86], iron)
    for (const drop of [.052, .109]) {
      rod(g, [x, y - drop, back + .0105], [x, y - drop, back + .014], .005, iron, 8)
    }
    rod(g, [x, y - .119, back + .014], [x, y - .036, start + depth * .38], .0035, iron, 8)
  }
}

// A flat foot spreads under the load. Pinch the wrapper into a rippled heat seal.
// Use the unprinted margin of the existing label around the ends and side folds.
function wrapper(phase: number) {
  const shape = new T.BoxGeometry(2, 1, 2, 12, 14, 2)
  const { position, uv } = shape.attributes
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i), v = position.getY(i) + .5, side = position.getZ(i)
    const neck = T.MathUtils.smoothstep(v, .64, .93)
    const ridge = Math.sin(19 * u + 6 * v + phase)
    const fold = ridge * (.0006 + .002 * neck) + .002 * Math.sin(6 * u + phase) * v
    const belly = (.017 + .012 * Math.sin(Math.PI * v)) * (1 - .83 * u ** 4)
    const thickness = belly * (1 - neck) + .0007
    const x = .039 * u * (1 - .09 * Math.sin(Math.PI * v)) + .003 * Math.sin(phase) * v
    position.setXYZ(i, x, v * (.124 + neck * (.003 * u + .0006 * ridge)), side * thickness + fold)
    if (Math.abs(shape.attributes.normal.getZ(i)) < .5) uv.setX(i, .008)
  }
  shape.computeVertexNormals()
  return shape
}

// Spin the rolled edges and recessed lid as one shell. Only the straight wall takes ink.
function tinShape(radius: number, height: number) {
  const lip = radius + .0018
  const profile = [
    [0, .003], [radius - .003, .003], [radius, 0], [lip, .001], [lip, .003], [radius, .005],
    [radius, height - .005], [lip, height - .003], [lip, height - .001], [radius, height],
    [radius - .002, height - .0025], [radius - .006, height - .0025], [radius - .007, height - .0035],
    [0, height - .0035],
  ]
  const segments = 24
  const shape = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), segments)
  // Gather the label triangles into one draw across all longitudes.
  const indices = shape.getIndex()!.array, metal: number[] = [], label: number[] = []
  for (let i = 0; i < indices.length; i += 6) {
    const target = (i / 6) % (profile.length - 1) === 5 ? label : metal
    target.push(...indices.slice(i, i + 6))
  }
  shape.setIndex(metal.concat(label))
  shape.addGroup(0, metal.length, 0)
  shape.addGroup(metal.length, label.length, 1)
  for (let i = 0; i <= segments; i++) {
    const base = i * profile.length
    shape.attributes.uv.setY(base + 5, 0)
    shape.attributes.uv.setY(base + 6, 1)
  }
  return shape
}

const tins = [tinShape(.037, .086), tinShape(.031, .06), tinShape(.031, .084)]
function tin(g: T.Object3D, ware: Ware, size: number, x: number, y: number, z: number, yaw: number) {
  place(g, new T.Mesh(tins[size], [aged('#b5ac93'), print(ware, 2)]), x, y, z, yaw)
}

// Corrugated board with a stencilled mark, packing tape, scuffs and damp at the foot.
const boards: T.MeshStandardMaterial[] = []
function corrugated(seed: number) {
  return boards[seed % 3] ??= new T.MeshStandardMaterial({ roughness: .93, map: canvasMap(384, 256, c => {
    const r = random(seed * 91 + 5)
    c.fillStyle = ['#a8855a', '#9c7a50', '#b08f62'][seed % 3]
    c.fillRect(0, 0, 384, 256)
    for (let x = 0; x < 384; x += 7) {
      c.fillStyle = '#5a3c1c12'
      c.fillRect(x, 0, 3, 256)
    }
    c.fillStyle = '#d8c08a48'
    c.fillRect(170, 0, 44, 256)
    c.fillStyle = c.strokeStyle = seed % 2 ? '#2a3448b0' : '#5a1c14b0'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 52px "Microsoft JhengHei","PingFang TC",serif'
    c.fillText(['\u{9999}\u{6e2f}\u{88fd}\u{9020}', '\u{5c0f}\u{5fc3}\u{8f15}\u{653e}', '\u{6b64}\u{9762}\u{5411}\u{4e0a}'][seed % 3], 192, 98, 320)
    c.font = 'bold 26px Georgia,serif'
    c.fillText(['MADE IN HONG KONG', 'HANDLE WITH CARE', 'THIS SIDE UP'][seed % 3], 192, 150, 320)
    c.font = 'bold 20px Georgia,serif'
    c.fillText('48 \u{00d7} 1 LB   C/NO. ' + (17 + seed * 23), 192, 188, 320)
    c.lineWidth = 3
    c.strokeRect(34, 56, 316, 154)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 3 ? '#3a26102c' : '#e8d8b030'
      c.fillRect(r() * 384, r() * 256, 1 + r() * 9, 1 + r() * 3)
    }
    const damp = c.createLinearGradient(0, 180, 0, 256)
    damp.addColorStop(0, '#2a1a0800')
    damp.addColorStop(1, '#2a1a0880')
    c.fillStyle = damp
    c.fillRect(0, 180, 384, 76)
  }) })
}

// A used carton, opened: flaps folded back, printed side, packing tape.
function openCarton(g: T.Object3D, x: number, y: number, z: number, w: number, yaw: number, seed: number) {
  const made = place(g, new T.Group(), x, y, z, yaw), r = random(seed)
  const card = corrugated(seed), inside = grimy('#8a6c46', 214, { dirt: 1, flour: 0 })
  // Four walls and a floor, so the mouth is really open.
  for (const e of [-1, 1]) {
    box(made, [0, .11, e * .127], [w, .22, .006], card)
    box(made, [e * (w / 2 - .003), .11, 0], [.006, .22, .248], card)
    box(made, [e * (w / 2 + .03), .2, 0], [.075, .005, .25], inside).rotation.z = -e * (.55 + r() * .3)
  }
  box(made, [0, .004, 0], [w - .012, .008, .248], inside)
  box(made, [0, .251, -.147], [w, .085, .005], inside).rotation.x = -.35
  box(made, [0, .195, .146], [w, .07, .005], inside).rotation.x = .6
  return made
}

export function wallGoods(g: T.Object3D, back: number) {
  const r = random(735), wraps = [wrapper(.4), wrapper(2), wrapper(4.7)]
  const soy = ware('\u{751f}\u{62bd}', 'SOY SAUCE', '#e6d29a', '#8a1c10')
  for (const [row, y] of [.9, 1.28, 1.64, 1.98].entries()) {
    shelf(g, .7, y, back, .28)
    const foot = y + .001
    if (row === 3) {
      for (let i = 0; i < 12; i++) bottle(g, .75 + i * .075, foot, back + .09, .25, '#241208', soy, '#b3281c')
    } else {
      cartons(g, [packets.milk, wares.sunkist, packets.soap][row], .72, foot, back + .095, 3, 2, [.11, .1, .07], 70 + row)
      for (let i = 0; i < 6; i++) {
        const x = 1.135 + i * .088, z = back + .09 + r() * .016
        const stock = [wares.maling, wares.sardine, wares.ovaltine][row]
        tin(g, stock, 0, x, foot, z, r() - .5)
        if (r() > .22) tin(g, stock, 0, x, foot + .087, z, r() - .5)
      }
    }
    // Leave occasional openings to the taller stock behind.
    for (let i = 0; i < 10; i++) {
      if (i === (row * 3 + 2) % 10) continue
      const x = .75 + i * .092, z = back + .206 + r() * .036
      if ((i + row * 2) % 5 < 2) {
        bottle(g, x, foot, z, .135 + r() * .045, '#2e5a2c', wares.soda)
      } else {
        const pack = new T.Mesh(wraps[(i + row) % 3], print(pick[(row * 2 + Math.floor(i / 3)) % pick.length]))
        place(g, pack, x, foot, z, (r() - .5) * .16).scale.y = .8 + r() * .36
      }
    }
  }
  // Open cartons jutting out on the right.
  for (const [i, [x, y, w]] of ([[1.34, 1.02, .42], [1.5, 1.26, .34], [1.22, 1.3, .2]] as const).entries()) {
    const card = openCarton(g, x, y, -1.2 - i * .1, w, -.2 + i * .15, 5 + i)
    if (i < 2) place(card, art(['shekwan', 'lucozade'][i], w * .86, [.17, .11][i]), 0, .105, .1315)
    cartons(card, [packets.salt, packets.match, packets.noodle][i], -w / 2 + .02, .15, 0, Math.floor((w - .03) / .068), 1, [.06, .075, .2], 60 + i)
  }
  // The crate they stand on: boards, corner posts and nails.
  const wood = reclaimed(2)
  for (let i = 0; i < 6; i++) box(g, [1.42, .085 + i * .166, -1.25], [.42, .154, .4], wood)
  for (const x of [1.22, 1.62]) for (const z of [-1.445, -1.055]) box(g, [x, .5, z], [.035, 1.0, .03], '#3a2a1a')
}

export function cornerCases(g: T.Object3D) {
  for (const [x, y, z, w, h] of [[.02, 0, -.95, .3, .72], [.24, 0, -.62, .42, .4], [.24, .4, -.62, .42, .26]] as const) {
    place(g, glassCase(w, h, .28, '#8c897a'), x, y, z)
    cartons(g, wares.cigarette, x - w / 2 + .03, y + .01, z, Math.floor((w - .05) / .07), 3, [.062, h * .14, .09], Math.round(x * 90 + y * 50))
    cartons(g, pick[Math.round(x * 20 + y * 10 + 3) % 8], x - w / 2 + .04, y + h * .49, z, Math.floor((w - .06) / .09), 2, [.08, h * .14, .1], Math.round(x * 40 + 7))
  }
}

// A thin carrier bag hung full: a heavy round belly, folds drawn up into a knot and two handle tails.
const films = new Map<string, T.Material>()
function carrier(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, tone: string, seed: number) {
  let film = films.get(tone)
  // Thin film creases all over: the folds shade it and catch the lamp in broken glints.
  if (!film) films.set(tone, film = new T.MeshStandardMaterial({ color: tone, map: crinkled(), bumpMap: crinkled(), bumpScale: 4, roughness: .3, transparent: true, opacity: .86, side: T.DoubleSide }))
  const profile: T.Vector2[] = []
  for (const [a, b] of [[0, 0], [.55, .015], [.86, .07], [1, .2], [.99, .33], [.9, .46], [.72, .58], [.48, .7], [.27, .79], [.12, .85], [.1, .88], [.17, .92]]) profile.push(new T.Vector2(a * radius, b * height))
  const shape = new T.LatheGeometry(new T.SplineCurve(profile).getPoints(30), 48), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), a = Math.atan2(pz, px), up = py / height
    // Creases deepen towards the knot; the load makes soft lumps below.
    const fold = 1 + (.05 + .22 * up * up) * Math.sin(a * 7 + seed + up * 3) * Math.sin(a * 3 + seed * 2)
    // The load presses its own shapes out through the film.
    const lump = 1 + .1 * Math.sin(a * 2 + up * 11 + seed) * (1 - up) + .05 * Math.sin(a * 5 - up * 23) + .09 * Math.max(0, Math.sin(a * 6 + up * 17) * Math.sin(a * 4 - up * 29 + seed)) * (1 - up * up)
    at.setXYZ(i, px * fold * lump, py + .012 * Math.sin(a * 4 + seed) * up, pz * fold * lump * .82)
  }
  shape.computeVertexNormals()
  const made = place(g, new T.Group(), x, y, z, seed * 2.3)
  made.add(new T.Mesh(shape, film))
  place(made, new T.Mesh(new T.SphereGeometry(radius * .14, 12, 8), film), 0, height * .865, 0)
  for (const e of [-1, 1]) wire(made, [[0, height * .87, 0], [e * radius * .3, height * .99, e * .006], [e * radius * .06, height, 0]], .004, tone)
}

export function crowded(g: T.Object3D, back: number) {
  const iron = aged('#3a342a')
  // The photo's shelves run to the ceiling with no gaps: a top run of tins and packets, and small goods
  // standing in front of the bottle shelving and down the right wall.
  const goods = [wares.milk, wares.maling, wares.sardine, wares.ovaltine, wares.fish]
  for (const [row, y] of [2.34, 2.5].entries()) {
    shelf(g, .03, y, back, .2)
    const r = random(300 + row)
    for (let i = 0; i < 21; i++) {
      const x = .075 + i * .075, z = back + .13 + r() * .03
      const stock = goods[(Math.floor(i / 3) + row * 3) % goods.length]
      tin(g, stock, row + 1, x, y + .001, z, r() - .5)
      if (!row && r() > .31) tin(g, stock, 1, x, y + .062, z, r() - .5)
    }
  }
  // Big carrier bags of dry goods hang at the right edge and over the counter, clear of the card (rice-hanging.ts).
  for (const [i, [x, y, z]] of ([[1.56, 1.32, -.2], [1.4, 1.5, -.16], [1.34, 1.66, -.45], [1.1, 1.7, -1.05], [.9, 1.4, -.55]] as const).entries()) {
    const tall = .26 + (i % 3) * .05
    carrier(g, x, y, z, .075 + (i % 2) * .018, tall, ['#d6d3c6', '#b4ae9a', '#c9c5b4'][i % 3], 420 + i)
    rod(g, [x, y + tall, z], [x, 2.6, z], .0025, '#3a352c', 4)
  }
  // A printed shopping bag hung on the post's top nail, clear of the bottle shelves, and a fat white sack of
  // goods under the hanging box.
  shoppingBag(g, -.085, 1.625, -.87, -.1)
  rod(g, [-.085, 1.887, -.87], [-.064, 1.932, -.895], .002, iron, 4)
  carrier(g, .66, 1.3, -.45, .12, .3, '#dcd8c8', 640)
  rod(g, [.66, 1.6, -.45], [.68, 2.02, -.75], .002, iron, 4)
}

// A thin plastic shopping bag, filled at the bottom and pinched to nothing where its two loop handles gather on a
// string. The foot is at y; the shop's name is printed on the face that looks out.
function shoppingBag(g: T.Object3D, x: number, y: number, z: number, yaw: number) {
  const w = .15, h = .19, bag = place(g, new T.Group(), x, y, z, yaw), r = random(2290)
  const paint = (printed: boolean) => canvasMap(256, 320, c => {
    c.fillStyle = '#d9d5c8'
    c.fillRect(0, 0, 256, 320)
    for (let i = 0; i < 70; i++) {
      c.strokeStyle = i % 2 ? 'rgba(255,255,255,.55)' : 'rgba(96,88,74,.28)'
      c.lineWidth = 1 + r() * 3
      const px = r() * 256, py = r() * 320
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + (r() - .5) * 40, py + r() * 70); c.stroke()
    }
    if (!printed) return
    c.textAlign = 'center'
    c.fillStyle = '#a3231a'
    c.font = 'bold 54px "KaiTi",serif'
    c.fillText('\u{5b89}\u{8a18}', 128, 140)
    c.fillText('\u{8fa6}\u{9928}', 128, 200)
    c.strokeStyle = '#a3231a'; c.lineWidth = 6
    c.beginPath(); c.ellipse(128, 156, 96, 92, 0, 0, Math.PI * 2); c.stroke()
    c.fillStyle = '#1c2a6a'
    c.font = 'bold 22px Arial'
    c.fillText('ON KEE STORES', 128, 284)
  })
  const skin = (map: T.Texture) => new T.MeshStandardMaterial({ map, roughness: .32 })
  const plain = skin(paint(false))
  const film = new T.BoxGeometry(w, h, .06, 14, 18, 4), at = film.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / (w / 2), up = at.getY(i) / h + .5
    const full = Math.sin(Math.PI * Math.min(1, .12 + up * .95)) * (1 - up * .45) * (1 - .55 * u * u)
    const crease = Math.sin(u * 9 + up * 13) * Math.sin(up * 17 - u * 5)
    at.setXYZ(i, at.getX(i) * (1 - .22 * up * up + .035 * crease), at.getY(i) + h / 2 - .014 * u * u * (up > .9 ? -1 : 1) + .003 * crease,
      at.getZ(i) * (.06 + 1.1 * Math.max(0, full)) + .0035 * crease)
  }
  film.computeVertexNormals()
  bag.add(new T.Mesh(film, [plain, plain, plain, plain, skin(paint(true)), plain]))
  const loop = new T.MeshStandardMaterial({ color: '#cfcabb', roughness: .3 })
  for (const s of [-1, 1]) bag.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(
    [[s * .058, h - .012, 0], [s * .046, h + .045, .004 * s], [s * .008, h + .072, 0], [s * .004, h + .03, -.003 * s], [s * .018, h - .008, 0]]
      .map(p => new T.Vector3(...p as [number, number, number]))), 24, .0042, 5), loop))
}

// The shopkeeper's radio: brown bakelite, a cloth speaker, a lit dial, two knobs and the aerial.
export function radio(g: T.Object3D, x: number, y: number, z: number) {
  const shell = new T.MeshStandardMaterial({ color: '#3a1c10', roughness: .28 }), cream = new T.MeshStandardMaterial({ color: '#c8bc94', roughness: .4 })
  const set = place(g, new T.Group(), x, y, z, -.12)
  set.add(new T.Mesh(new RoundedBoxGeometry(.24, .17, .12, 4, .025), shell))
  set.children[0].position.y = .09
  const cloth = new T.MeshStandardMaterial({ roughness: 1, map: canvasMap(128, 128, c => {
    c.fillStyle = '#8a7650'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 4) {
      c.fillStyle = '#3a2c1870'
      c.fillRect(i, 0, 2, 128)
      c.fillRect(0, i, 128, 1)
    }
  }) })
  place(set, new T.Mesh(new T.PlaneGeometry(.115, .12), cloth), -.048, .092, .0605)
  for (let i = 0; i < 4; i++) box(set, [-.048, .05 + i * .028, .062], [.118, .005, .003], shell)
  box(set, [.064, .118, .061], [.078, .045, .003], cream)
  for (let i = 0; i < 9; i++) box(set, [.035 + i * .0072, .122, .063], [.0012, i % 4 ? .009 : .016, .001], '#2a2018')
  box(set, [.072, .118, .064], [.0015, .038, .001], '#a02418')
  for (const dx of [.044, .086]) rod(set, [dx, .055, .058], [dx, .055, .078], .012, cream, 16)
  for (const dx of [-.09, .09]) box(set, [dx, .004, 0], [.026, .008, .09], '#140c08')
  rod(set, [.09, .17, -.035], [.17, .34, -.05], .0022, '#9a9c94', 6)
}
