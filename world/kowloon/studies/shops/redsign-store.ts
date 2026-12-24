import { T, box, rod, random, canvasMap, drum, place, glass, crinkled } from './kit'
import { bottle, print, wares } from './wares'
import { glossy } from '../../../../materials/shop-reflection'

// The goods of the lit store in study-1: a long glass counter, a low side case, the jars and cup tower
// on them and the stock on the low shelf and in the left bay. The shop stands at half width in the lane,
// so all of this is built in a holder of twice the width: inside it, x is metres across the store as
// walked, from its left wall.

// A printed wrapper: ground, a pale or dark label, a few lines of small print that cannot be read, rubbed edges.
const printed = new Map<string, T.MeshStandardMaterial>()
function wrapper(ground: string, label: string, ink: string, oval = false) {
  const key = ground + label + ink + oval
  if (!printed.has(key)) {
    const map = canvasMap(128, 96, c => {
      const r = random([...key].reduce((sum, ch) => sum + ch.charCodeAt(0), 0))
      c.fillStyle = ground
      c.fillRect(0, 0, 128, 96)
      c.fillStyle = label
      c.beginPath()
      if (oval) c.ellipse(64, 48, 48, 28, 0, 0, 7)
      else c.rect(14, 22, 100, 46)
      c.fill()
      c.fillStyle = ink
      for (const [y, h, w] of [[32, 11, 70], [50, 5, 56], [59, 3, 44]]) {
        for (let x = 64 - w / 2; x < 64 + w / 2; x += h * .9) c.fillRect(x + r() * 2, y + r() * 2, h * (.4 + r() * .4), h * (.5 + r() * .5))
      }
      c.fillRect(0, 6, 128, 4)
      c.fillRect(0, 84, 128, 6)
      // Dust, fading and rubbed corners.
      for (let i = 0; i < 260; i++) {
        c.fillStyle = i % 3 ? '#2a1c1030' : '#fff6dc30'
        c.fillRect(r() * 128, r() * 96, 1 + r() * 4, 1 + r() * 2)
      }
      c.strokeStyle = '#efe6cc70'
      c.lineWidth = 3
      c.strokeRect(1, 1, 126, 94)
    })
    printed.set(key, new T.MeshStandardMaterial({ map, roughness: .45, metalness: .06 }))
  }
  return printed.get(key)!
}

const kinds = {
  soap: () => wrapper('#d8d6c6', '#2f7a78', '#eee8d0'),
  medicine: () => wrapper('#2f7a78', '#e4dec8', '#8a241a'),
  gold: () => wrapper('#c99a26', '#e8cf78', '#5a2410'),
  blue: () => wrapper('#23467e', '#d8d8c8', '#1c2a50'),
  oval: () => wrapper('#35557a', '#e6e2d0', '#27345a', true),
  red: () => wrapper('#a9251c', '#e8dfc4', '#8a1c14'),
  brown: () => wrapper('#6a3618', '#c89a50', '#2e160a'),
  white: () => wrapper('#dcd9cc', '#c4c8c2', '#6a2a22'),
  olive: () => wrapper('#7a7f32', '#cfc890', '#2c3010'),
  pale: () => wrapper('#a9c4a2', '#dbe6cc', '#3a5a3a'),
  grey: () => wrapper('#8a8c88', '#b4b4ac', '#3a3c3a'),
  tin: () => wrapper('#1c2a48', '#c9c6b4', '#24304a'),
}
type Kind = keyof typeof kinds

// Packets or boxes set down by hand: columns across from x, courses up from y, each a little out of line.
function stack(g: T.Object3D, kind: Kind | T.Material, x: number, y: number, z: number, columns: number, courses: number, [w, h, d]: [number, number, number], seed: number) {
  const r = random(seed * 193 + 11), face = typeof kind === 'string' ? kinds[kind]() : kind
  for (let i = 0; i < columns; i++) {
    const tall = courses - (courses > 1 && r() < .25 ? 1 : 0)
    for (let j = 0; j < tall; j++) {
      const pack = box(g, [x + i * (w + .002) + w / 2, y + j * (h + .0005) + h / 2 + .0004, z + (r() - .5) * .012], [w, h, d], face)
      pack.rotation.y = (r() - .5) * .09
    }
  }
}

// A round tin standing on y.
function tin(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, side: T.Material) {
  const lid = glossy({ color: '#a8a492' }, .35)
  drum(g, x, y + .0004, z, radius, height, side, lid)
  drum(g, x, y + height + .0004, z, radius * .82, .003, lid, lid)
}

// A price card with a line of brush print too small to read.
function card(g: T.Object3D, x: number, y: number, z: number, w: number, h: number, seed: number) {
  const map = canvasMap(128, 80, c => {
    const r = random(seed)
    c.fillStyle = '#dfd6b8'
    c.fillRect(0, 0, 128, 80)
    // Five characters' worth of short brush strokes, the first two in red.
    c.lineCap = 'round'
    for (let i = 0; i < 5; i++) {
      c.strokeStyle = i < 2 ? '#8a2018' : '#201a16'
      for (let k = 0; k < 9; k++) {
        const x = 12 + i * 22 + r() * 13, y = 27 + r() * 24, across = k % 2 === 0
        c.lineWidth = 1.2 + r() * 1.6
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + (across ? 4 + r() * 7 : (r() - .5) * 4), y + (across ? (r() - .5) * 2 : 4 + r() * 8))
        c.stroke()
      }
    }
    for (let i = 0; i < 120; i++) {
      c.fillStyle = '#6a4a2030'
      c.fillRect(r() * 128, r() * 80, 1 + r() * 5, 1 + r() * 3)
    }
  })
  const face = new T.MeshStandardMaterial({ map, roughness: .8 })
  const paper = new T.MeshStandardMaterial({ color: '#b8ae90', roughness: .9 })
  const made = place(g, new T.Mesh(new T.BoxGeometry(w, h, .003), [paper, paper, paper, paper, face, paper]), x, y + h / 2, z)
  made.rotation.x = -.12
}

// A glass case in metal angle. Its left front corner is the origin; posts run the full height and the
// rails are thinner and butt between them, so that no two faces share a plane.
function frameCase(g: T.Object3D, width: number, depth: number, foot: number, top: number, posts: number[], shelves: number[], metal: T.Material) {
  const post = .011, rail = .008, lip = .006
  const xs = [post / 2, ...posts, width - post / 2], zs = [-post / 2, -depth + post / 2]
  for (const x of xs) for (const z of zs) box(g, [x, (foot + top) / 2, z], [post, top - foot, post], metal)
  for (const y of [foot + rail / 2 + .001, top - rail / 2 - .001]) {
    for (const z of zs) for (let i = 1; i < xs.length; i++) box(g, [(xs[i - 1] + xs[i]) / 2, y, z], [xs[i] - xs[i - 1] - post, rail, rail], metal)
    for (const x of [post / 2, width - post / 2]) box(g, [x, y, -depth / 2], [rail, rail, depth - post * 2], metal)
  }
  // The top pane rests in the frame a hair below the rails' upper face.
  box(g, [width / 2, top - .0045, -depth / 2], [width - post * 2 - .002, .004, depth - post * 2 - .002], glass())
  box(g, [width / 2, (foot + top) / 2, -.004], [width - post * 2 - .004, top - foot - .022, .002], glass())
  for (const x of [.004, width - .004]) box(g, [x, (foot + top) / 2, -depth / 2], [.002, top - foot - .022, depth - post * 2 - .004], glass())
  for (const y of shelves) {
    box(g, [width / 2, y - .003, -depth / 2 - .004], [width - post * 2 - .006, .005, depth - .04], glass())
    box(g, [width / 2, y - .003, -.015], [width - post * 2 - .008, lip, .006], metal)
  }
}

// Wrapped sweets or packets packed in a jar: a mass of twisted papers in a few colours.
const fills = new Map<string, T.MeshStandardMaterial>()
function sweets(colour: string) {
  if (!fills.has(colour)) {
    const map = canvasMap(256, 128, c => {
      const r = random(colour.charCodeAt(2) * 31 + colour.charCodeAt(4))
      c.fillStyle = colour
      c.fillRect(0, 0, 256, 128)
      for (let i = 0; i < 260; i++) {
        const x = r() * 256, y = r() * 128, turn = r() * 3
        c.fillStyle = ['#00000048', '#ffffff2c', '#e8d8a860', colour][i % 4]
        c.beginPath()
        c.ellipse(x, y, 5 + r() * 8, 3 + r() * 4, turn, 0, 7)
        c.fill()
        c.fillStyle = '#f4ecd860'
        if (i % 3 === 0) c.fillRect(x, y, 2 + r() * 6, 1.5)
      }
    })
    fills.set(colour, new T.MeshStandardMaterial({ map, roughness: .5 }))
  }
  return fills.get(colour)!
}

// A plastic sweet jar with round shoulders, a short ribbed screw lid and a round label.
function sweetJar(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, fill: string, lid: string) {
  const turned = (profile: number[][], material: T.Material, lift = 0) =>
    place(g, new T.Mesh(new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a * radius, b * height)), 20), material), x, y + lift, z)
  const mass = sweets(fill)
  turned([[0, .03], [.86, .03], [.9, .1], [.9, .66], [.7, .76], [0, .8]], mass, .0004)
  turned([[0, 0], [.9, 0], [1, .07], [1, .72], [.92, .82], [.72, .9], [.72, 1]],
    new T.MeshPhongMaterial({ color: '#d4e2da', transparent: true, opacity: .26, depthWrite: false, shininess: 110, specular: 0xdddddd }), .0004)
  const cap = glossy({ color: lid }, .2)
  turned([[0, .99], [.76, .99], [.8, 1.01], [.8, 1.13], [.74, 1.15], [0, 1.15]], cap)
  for (const h of [1.035, 1.075, 1.11]) place(g, new T.Mesh(new T.TorusGeometry(radius * .8, .0009, 4, 28), cap), x, y + h * height, z).rotation.x = Math.PI / 2
  const label = new T.Mesh(new T.CircleGeometry(radius * .46, 20), wrapper('#e8dfc4', '#a9251c', '#f4ead0', true))
  place(g, label, x, y + height * .4, z + radius * 1.01)
}

// A crumpled film bag, gathered at the neck: the folds are pushed in and out of a ball.
const films = new Map<string, T.MeshPhongMaterial>()
function crumpledBag(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, colour: string, seed: number) {
  if (!films.has(colour)) films.set(colour, glossy({ color: colour, map: crinkled(), flatShading: true }, .2))
  const r = random(seed * 71 + 3), shape = new T.IcosahedronGeometry(radius, 2), at = shape.attributes.position
  const dents = new Map<string, number>()
  for (let i = 0; i < at.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(at, i), key = v.toArray().map(n => n.toFixed(4)).join()
    if (!dents.has(key)) dents.set(key, .82 + r() * .36)
    const up = v.y / radius, neck = up > .6 ? 1 - (up - .6) * 1.6 : 1
    v.multiplyScalar(dents.get(key)!)
    at.setXYZ(i, v.x * neck, v.y * height / radius / 2, v.z * neck * .7)
  }
  shape.computeVertexNormals()
  const made = place(g, new T.Mesh(shape, films.get(colour)!), x, y, z)
  made.rotation.z = (r() - .5) * .7
  made.rotation.y = (r() - .5) * 1.2
}

// The low side case with a white frame, behind the ice chest, with three jars on its top.
function sideCase(g: T.Object3D) {
  const at = place(g, new T.Group(), .008, 0, -.24), top = .74
  const white = glossy({ color: '#cfd0c4' }, .2)
  box(at, [.091, .035, -.12], [.174, .07, .22], '#1d1a16')
  frameCase(at, .182, .235, .07, top, [], [.26, .49], white)
  // Yellow, blue and white packs on the upper shelf, clear bags and dark things below.
  stack(at, 'gold', .014, .49, -.07, 2, 3, [.032, .033, .055], 1)
  stack(at, 'blue', .083, .49, -.075, 2, 2, [.03, .04, .05], 2)
  stack(at, 'white', .148, .49, -.065, 1, 3, [.022, .03, .05], 3)
  stack(at, 'red', .02, .49, -.16, 4, 2, [.035, .06, .04], 4)
  crumpledBag(at, .04, .288, -.08, .028, .055, '#c9d2cc', 11)
  crumpledBag(at, .095, .285, -.1, .026, .05, '#bfc6c0', 12)
  stack(at, 'brown', .012, .26, -.17, 3, 2, [.045, .032, .04], 5)
  stack(at, 'grey', .127, .26, -.08, 1, 3, [.038, .02, .06], 6)
  // A tall stack of red and white tins at the right of the case.
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    tin(at, .122 + j * .033, .0725 + i * .044, -.045, .0155, .04, (i + j) % 2 ? kinds.red() : kinds.white())
  }
  stack(at, 'oval', .015, .0725, -.09, 2, 3, [.042, .032, .07], 7)
  // Jars on the glass: red-wrapped snacks under red lids, one of yellow sweets.
  sweetJar(at, .038, top, -.08, .031, .083, '#b9902c', '#d0a02c')
  sweetJar(at, .104, top, -.13, .031, .08, '#6a2a22', '#9a2118')
  sweetJar(at, .146, top, -.06, .03, .078, '#a8281c', '#a92a1e')
  for (const [x, z, seed] of [[.06, -.19, 61], [.128, -.205, 62]]) crumpledBag(at, x, top + .034, z, .027, .075, '#2f5a9a', seed)
}

// The long counter at the front. It stands a little askew, its right end further back.
function counter(g: T.Object3D) {
  const at = place(g, new T.Group(), .262, 0, -.055, .17), width = .545, depth = .3, top = .82
  const metal = glossy({ color: '#b9bcb6' }, .55), black = glossy({ color: '#14110f' }, .12)
  box(at, [width / 2, .074, -depth / 2], [width - .012, .148, depth - .012], black)
  box(at, [width / 2, .012, -depth / 2 + .006], [width, .024, depth - .008], '#0d0c0a')
  frameCase(at, width, depth, .148, top, [.293], [.42, .62], metal)
  // The pale edge of the glass top, running back to the right.
  box(at, [width / 2, top + .002, -.0062], [width - .022, .005, .009], glossy({ color: '#d8dcd2' }, .4))

  // Front bay, top shelf: lighters and batteries on a tray, and a price card at the lip.
  box(at, [.072, .6235, -.07], [.108, .006, .085], metal)
  stack(at, 'white', .024, .627, -.05, 5, 1, [.015, .036, .018], 20)
  stack(at, 'grey', .028, .627, -.092, 4, 2, [.019, .022, .02], 21)
  card(at, .197, .6205, -.03, .088, .046, 7)
  stack(at, 'brown', .145, .62, -.15, 3, 2, [.04, .03, .05], 22)
  // Middle: an olive box, a pale dish and the upright packets.
  stack(at, 'olive', .022, .42, -.075, 1, 1, [.105, .042, .085], 23)
  stack(at, 'red', .024, .4635, -.075, 2, 1, [.048, .03, .06], 24)
  const dish = glossy({ color: '#d9cf98' }, .25)
  drum(at, .156, .4205, -.04, .026, .012, dish, dish)
  stack(at, print(wares.cigarette), .148, .42, -.1, 6, 2, [.021, .058, .024], 25)
  stack(at, 'brown', .03, .42, -.2, 6, 2, [.038, .045, .045], 26)
  // Bottom: two stacks of gold boxes, blue packets, two cartons with white ovals and grey wraps behind.
  stack(at, 'gold', .018, .1485, -.075, 2, 4, [.042, .033, .07], 27)
  stack(at, 'blue', .112, .1485, -.06, 2, 2, [.022, .028, .045], 28)
  stack(at, 'grey', .11, .1485, -.155, 3, 3, [.026, .03, .05], 29)
  stack(at, 'oval', .192, .1485, -.07, 1, 2, [.084, .052, .07], 30)

  // Far bay: brown and red packets on a tray, a card, a row of small packets.
  box(at, [.355, .6235, -.085], [.1, .006, .095], '#5a4a30')
  stack(at, 'brown', .31, .627, -.07, 3, 2, [.029, .022, .045], 31)
  stack(at, 'red', .312, .627, -.118, 3, 1, [.028, .045, .02], 32)
  card(at, .345, .6205, -.028, .05, .034, 8)
  stack(at, 'white', .415, .62, -.055, 6, 1, [.017, .045, .026], 33)
  stack(at, 'blue', .42, .62, -.14, 4, 2, [.025, .035, .045], 34)
  stack(at, 'pale', .308, .42, -.075, 1, 1, [.11, .045, .09], 35)
  stack(at, 'white', .43, .42, -.06, 2, 3, [.03, .033, .045], 36)
  stack(at, 'red', .494, .42, -.075, 1, 4, [.032, .028, .05], 37)
  stack(at, 'tin', .43, .42, -.16, 4, 2, [.022, .06, .03], 38)
  // Dark cans on the bottom shelf, some standing, some lying.
  const can = kinds.tin()
  for (let i = 0; i < 5; i++) tin(at, .322 + i * .033, .149, -.055 - (i % 2) * .016, .0155, .05 + (i % 3) * .006, can)
  for (let i = 0; i < 3; i++) {
    const x = .33 + i * .06
    rod(at, [x, .1645, -.135], [x + .05, .1645, -.14], .016, can, 14)
  }
  stack(at, 'grey', .495, .1485, -.07, 1, 3, [.034, .03, .06], 39)

  // The bright knob of the sliding door.
  const brass = glossy({ color: '#e8e4d0' }, .6)
  rod(at, [width - .0055, .5, -.001], [width - .0055, .5, .012], .006, brass, 10)

  // On the glass: the red-lidded jar of yellow sweets, the cup tower and a few bars.
  sweetJar(at, .06, top - .0024, -.075, .032, .088, '#d9a82c', '#a92a1e')
  const cup = print(wares.yakult, 3), foil = glossy({ color: '#b3261e' }, .3)
  for (let row = 0; row < 5; row++) for (let i = 0; i < 5 - row; i++) {
    const x = .185 + (row * .5 + i - 2) * .031, y = top + .0004 + row * .065
    rod(at, [x, y, -.16], [x, y + .054, -.16], .015, cup, 12)
    rod(at, [x, y + .054, -.16], [x, y + .0646, -.16], .009, foil, 8)
  }
  stack(at, print(wares.chocolate), .38, top, -.19, 2, 3, [.055, .022, .05], 40)
}

// Stock on the white shelves at the back, whose boards are at the heights in redsign.ts.
function shelfStock(g: T.Object3D, z: number) {
  // Left bay: dark red bottles, white jars, tall pale bottles with white and pink labels.
  for (let i = 0; i < 6; i++) bottle(g, .013 + i * .019, 1.86, z + (i % 2) * .045, .19, '#4a0e0c', wares.sauce)
  for (let i = 0; i < 4; i++) tin(g, .018 + i * .029, 1.6, z + .02, .0135, .085, kinds.white())
  for (let i = 0; i < 4; i++) bottle(g, .016 + i * .028, 1.34, z + .03, .22 + (i % 2) * .012, '#c4ccb8', i % 2 ? wares.pink : wares.milk)
  stack(g, wrapper('#d890a0', '#e8e0d0', '#7a2a3a'), .006, 1.34, z - .035, 3, 1, [.033, .17, .03], 41)
  // Low shelf: soap and medicine cartons, a red packet and small things, a stack of dark tins.
  stack(g, 'soap', .004, .76, z + .02, 1, 4, [.038, .036, .06], 42)
  stack(g, 'medicine', .046, .76, z + .02, 1, 4, [.038, .036, .06], 43)
  stack(g, 'red', .12, .76, z + .035, 1, 1, [.04, .075, .025], 44)
  stack(g, 'brown', .165, .76, z + .03, 2, 1, [.022, .034, .035], 45)
  tin(g, .225, .76, z + .03, .014, .04, kinds.gold())
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) tin(g, .425 + i * .031, .76 + j * .047, z + .03, .0142, .043, kinds.tin())
}

// Zones of the back shelves that shelfStock fills, as [from x, to x, shelf height, room above it].
export const stockZones = [[0, .12, 1.86, .24], [0, .12, 1.6, .24], [0, .12, 1.34, .24], [0, .24, .76, .26], [.405, .57, .76, .26]]

export function storeGoods(g: T.Object3D, left: number, back: number) {
  const store = place(g, new T.Group(), left, 0, 0)
  store.scale.x = 2
  sideCase(store)
  counter(store)
  shelfStock(store, back + .13)
  // Crumpled clear and white bags clipped above the hanging packets.
  for (const [x, y, z, seed] of [[.5, 1.69, -.3, 71], [.537, 1.715, -.285, 72], [.575, 1.68, -.305, 73], [.55, 1.66, -.27, 74]]) {
    crumpledBag(store, x, y, z, .03, .085, seed % 2 ? '#dfe4dc' : '#bcc8c6', seed)
  }
}
