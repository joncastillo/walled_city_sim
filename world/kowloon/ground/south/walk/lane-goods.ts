import { markMaterial } from '../../kwong-ming/object-wear'
import { filmHandle, vestBagShape } from './carrier-bag'
import { fanCarton } from './fan-carton'
import { paintedMap } from '../../../../../materials/painted'
import { sections } from '../../../shops/shared/said'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { map, mesh, sackShape } from './lane-goods-kit'
import { jerryCan, sacks } from './lane-stock'
import { artMap, mirroredMap } from '../../../../../materials/painted'
import { shopFinish } from '../../../../../materials/shop-finish'

// Goods along South Street, after cutouts goods-3 (hung carrier bags), goods-4 (stacked sacks)
// and goods-10 (red jerry can). All shapes and maps are made here. Each group stands on y = 0 and faces +z.

// A full plastic carrier: narrow gathered neck, heavy belly, creases running down from the handles.
function bagShape(width: number, drop: number, depth: number, seed: number) {
  const geometry = new T.SphereGeometry(1, 56, 36), p = geometry.attributes.position, r = random(seed)
  const a = r() * 6, b = r() * 6
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (1 - y) / 2 // 0 at the neck, 1 at the base
    const belly = .14 + .86 * Math.pow(Math.min(1, t / .55), .85)
    const radial = Math.hypot(x, z) || 1e-4, angle = Math.atan2(z, x)
    const full = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y), t > .5 ? 5 : 2)), .5)
    const crumple = .05 * Math.sin(x * 9 + y * 13 + a) * Math.sin(z * 11 - y * 7 + b)
    const crease = .09 * (.5 - Math.abs(Math.sin(angle * 5 + y * 7 + a))) * (1 - t * .5) + .05 * (.5 - Math.abs(Math.sin(x * 8 - y * 11 + z * 6 + b)))
    const fold = 1 + crumple + crease + (1 - t * .6) * (.13 * Math.sin(angle * 7 + a + y * 2) + .07 * Math.sin(angle * 13 + b)) + .05 * Math.sin(y * 9 + angle * 3 + b)
    const k = full / radial * belly * fold
    p.setXYZ(i, x * k * width / 2, -t * drop, z * k * depth / 2)
  }
  geometry.computeVertexNormals()
  return geometry
}

function print(base: string, word: string, seed: number) {
  return map(512, 256, (c, r) => {
    c.fillStyle = base
    c.fillRect(0, 0, 512, 256)
    // The sphere's front (+z) is a quarter of the way round the map.
    if (word) {
      c.fillStyle = '#b3241c'
      c.font = 'bold 34px sans-serif'
      c.textAlign = 'center'
      c.fillText(word, 128, 196)
      c.font = '12px sans-serif'
      c.fillText('the neighbourhood store', 128, 214)
      c.fillRect(56, 222, 144, 3)
    }
    for (let i = 0; i < 120; i++) {
      c.strokeStyle = i % 2 ? '#ffffff22' : '#00000018'
      c.lineWidth = 1 + r() * 3
      const x = r() * 512, y = r() * 256
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 30, y + r() * 50)
      c.stroke()
    }
  }, seed)
}

// The pleated mouth of a carrier standing up above its knot.
function gather(g: T.Group, material: T.MeshStandardMaterial, x: number, neck: number, z: number, width: number, seed: number) {
  const r = random(seed * 31)
  const frill = new T.CylinderGeometry(1, .012 / (width * .2), 1, 40, 5, true), p = frill.attributes.position
  const phase = r() * 6
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + .5, angle = Math.atan2(p.getZ(i), p.getX(i))
    const pleat = 1 + t * (.34 * Math.sin(angle * 7 + phase) + .16 * Math.sin(angle * 13))
    // Two ears where the handles were.
    const ear = .045 * t * t * Math.pow(Math.abs(Math.cos(angle)), 8)
    p.setXYZ(i, p.getX(i) * pleat * width * .2, t * (.052 + .012 * Math.sin(angle * 5 + phase)) + ear, p.getZ(i) * pleat * width * .13)
  }
  frill.computeVertexNormals()
  const thin = material.clone()
  thin.side = T.DoubleSide
  mesh(g, frill, thin, x, neck - .006, z)
}

// Spring onions bought on the way home, their tops leaning forward out of the mouth of the bag.
function scallions(g: T.Group, x: number, y: number, z: number, seed: number) {
  const r = random(seed * 97)
  for (let i = 0; i < 7; i++) {
    const lean = -.07 + i * .012 + (r() - .5) * .02, top = .09 + r() * .08, from = x + (i - 3) * .0028
    wire(g, [[from, y - .08, z], [from + lean * .15, y + .01, z + .022], [from + lean, y + top, z + .075 + r() * .04]], .0038, i % 3 ? '#4f7a32' : '#6f9440')
    wire(g, [[from, y - .1, z], [from, y - .03, z + .006], [from + lean * .15, y + .002, z + .02]], .0052, '#d8ddc4')
  }
}

function newsRoll(g: T.Group, x: number, y: number, z: number) {
  const print = map(256, 128, (c, r) => {
    c.fillStyle = '#cfc5a6'
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#38332a'
    for (let row = 8; row < 128; row += 7) for (let col = 6; col < 250; col += 5) if (r() < .72) c.fillRect(col, row, 3, 3 + (row < 24 ? 8 : 0))
  }, 19)
  const roll = mesh(g, new T.CylinderGeometry(.027, .02, .16, 14, 1, true), new T.MeshStandardMaterial({ map: print, roughness: .9, side: T.DoubleSide }), x, y, z)
  roll.rotation.set(.5, 0, -.14)
}
// Oranges showing through the thin red bag.
function oranges(g: T.Group, x: number, y: number, z: number) {
  const peel = new T.MeshStandardMaterial({ color: '#c9701a', roughness: .55, emissive: '#3a1c04' })
  for (const [dx, dy, dz] of [[-.07, .02, .01], [0, .005, .035], [.068, .028, -.005], [-.035, .075, .035], [.036, .08, .025], [.002, .14, .03]])
    mesh(g, new T.SphereGeometry(.037, 16, 12), peel, x + dx, y + dy, z + dz)
}
// Leaf vegetables with their heads over the mouth of the bag.
function greens(g: T.Group, x: number, y: number, z: number) {
  const r = random(61)
  const leaf = map(64, 128, c => {
    c.fillStyle = '#47702c'
    c.fillRect(0, 0, 64, 128)
    c.strokeStyle = '#d5dfb0'
    c.lineWidth = 6
    c.beginPath(); c.moveTo(32, 128); c.lineTo(32, 20); c.stroke()
    c.lineWidth = 2
    for (let y = 30; y < 110; y += 16) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(32, y + 18); c.lineTo(32 + s * 28, y - 6); c.stroke() }
  }, 4)
  const skin = new T.MeshStandardMaterial({ map: leaf, roughness: .7, side: T.DoubleSide })
  for (let i = 0; i < 9; i++) {
    const blade = new T.SphereGeometry(.5, 10, 8), p = blade.attributes.position
    for (let v = 0; v < p.count; v++) {
      const u = p.getY(v) + .5
      p.setXYZ(v, p.getX(v) * .06 * (.25 + u), u * (.13 + .002 * i), p.getZ(v) * .008 + .018 * u * u + .004 * Math.sin(p.getX(v) * 30) * u)
    }
    blade.computeVertexNormals()
    const piece = mesh(g, blade, skin, x + .035 + (r() - .5) * .07, y - .05, z + (r() - .3) * .045)
    piece.rotation.set((r() - .3) * .5, r() * 1.2 - .6, -.25 - r() * .75)
  }
}
// Folded cloth, paper parcels and tins pushed onto the shelves behind the bags.
function shelfStock(g: T.Group, creases: T.Texture) {
  const r = random(73)
  const cloth = (color: string) => new T.MeshStandardMaterial({ color, roughness: .92, bumpMap: creases, bumpScale: 2 })
  const fold = (x: number, y: number, z: number, width: number, colors: string[]) => {
    for (const [i, color] of colors.entries()) {
      const piece = mesh(g, sackShape(width - .012 * r(), .036, .17, 81 + i), cloth(color), x + (r() - .5) * .022, y + i * .033, z)
      piece.rotation.y = (r() - .5) * .14
    }
  }
  fold(-.07, 1.593, .16, .3, ['#7c2420', '#7c2420', '#d6cfbd', '#8d3028'])
  fold(-.3, 1.3, .17, .17, ['#b9901f', '#c8c3b4', '#31506b', '#c58418', '#c8c3b4'])
  fold(.0, 1.3, .15, .25, ['#4a3b30', '#70614c', '#4a3b30'])
  fold(-.2, 1.08, .13, .28, ['#6d5a44', '#31506b'])
  // Brown paper parcels tied with red and white string.
  for (const [x, y, w, h] of [[-.31, 1.45, .14, .13], [.04, 1.43, .13, .1], [.035, 1.525, .1, .085]] as const) {
    box(g, [x, y, .17], [w, h, .13], new T.MeshStandardMaterial({ color: '#9b7a4e', roughness: .9, bumpMap: creases, bumpScale: 2 }))
    box(g, [x, y, .237], [.006, h + .004, .003], '#b5473a')
    box(g, [x, y, .238], [w + .004, .006, .003], '#b5473a')
    mesh(g, new T.PlaneGeometry(w * .42, h * .32), new T.MeshStandardMaterial({ color: '#d8ceb0', roughness: .8 }), x - w * .2, y + h * .2, .2405)
  }
  // Two dented biscuit tins.
  const tin = new T.MeshStandardMaterial({ color: '#8b9089', roughness: .42, metalness: .65 })
  for (const [x, y] of [[-.15, 1.45], [-.15, 1.525]]) {
    rod(g, [x, y - .035, .17], [x, y + .035, .17], .055, tin, 20)
    rod(g, [x, y - .018, .17], [x, y + .018, .17], .0565, y > 1.5 ? '#2f5d46' : '#8a2f22', 20)
  }
}

export function carrierBags() {
  const g = new T.Group()
  const iron = new T.MeshStandardMaterial({ color: '#2e2a25', roughness: .55, metalness: .6 })
  const steel = new T.MeshStandardMaterial({ color: '#8f8f88', roughness: .35, metalness: .8 })
  const creases = map(256, 256, (c, r) => {
    c.fillStyle = '#808080'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = i % 2 ? '#ffffff50' : '#00000050'
      c.lineWidth = .5 + r() * 3
      let x = r() * 256, y = r() * 256
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 3; j++) c.lineTo(x += (r() - .5) * 30, y += 6 + r() * 22)
      c.stroke()
    }
  }, 57)
  creases.colorSpace = T.NoColorSpace
  const plastic = (p: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial({ roughness: .4, bumpMap: creases, bumpScale: 5, ...p })
  const said = sections(g)
  // Painted pink plaster behind, flaking and grubby at the foot. It stands proud of the clinic panel behind.
  const back = mesh(g, new T.PlaneGeometry(1.0, 1.45), shopFinish('pinkplaster', .92, 0, '#c9aaa2', 1.2), 0, 1.45, .062)
  back.castShadow = false
  said('shop-pink-wall')
  // Soft shade each hung thing throws back on the pink plaster.
  const onWall = (id: string, x: number, y: number, w: number, h: number) => {
    const shade = mesh(g, new T.PlaneGeometry(w, h), markMaterial('wall'), x, y, .0712)
    shade.userData.doc = id
    shade.castShadow = shade.receiveShadow = false
  }
  // Slotted-angle shelving: the dark recess, two shelves, the upright and the brace.
  box(g, [-.14, 1.5, .066], [.56, .7, .008], '#241d17')
  for (const [y, z] of [[1.86, .16], [1.27, .14]] as const) {
    box(g, [-.12, y, z], [.6, .025, .26], '#3b342b')
    box(g, [-.12, y - .014, z + .13], [.6, .045, .012], iron)
    for (let i = 0; i < 14; i++) box(g, [-.39 + i * .042, y - .014, z + .138], [.018, .011, .004], '#0e0c0a')
  }
  box(g, [.175, 1.53, .29], [.028, .72, .012], iron)
  rod(g, [-.2, 1.85, .3], [.14, 1.45, .1], .012, iron, 6)
  const check = map(128, 128, c => {
    c.fillStyle = '#c9c6ba'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#1f3888aa'
    for (let i = 0; i < 128; i += 42) { c.fillRect(i, 0, 22, 128); c.fillRect(0, i, 128, 22) }
    c.fillStyle = '#e8e4d488'
    for (let i = 8; i < 128; i += 21) for (let j = 8; j < 128; j += 21) c.fillRect(i, j, 6, 6)
  }, 71)
  const cloth = (shape: T.BufferGeometry, material: T.Material, x: number, y: number, z: number, turn = 0) => { mesh(g, shape, material, x, y, z).rotation.z = turn }
  said('shop-bag-shelf')
  cloth(sackShape(.58, .19, .28, 77), new T.MeshStandardMaterial({ map: paintedMap('stripecloth', 'color'), roughness: .9 }), -.16, 1.96, .17, -.07)
  box(g, [.13, 1.96, .06], [.13, .16, .03], '#8a6a34')
  said('shop-cloth-bundle')
  // A feather duster hangs by its loop from the shelf rail.
  rod(g, [-.27, 1.8, .3], [-.29, 1.5, .31], .009, '#8a6a34', 8)
  const feather = new T.MeshStandardMaterial({ color: '#5a3a22', roughness: .95 }), tip = new T.MeshStandardMaterial({ color: '#a87a3c', roughness: .95 })
  for (let k = 0; k < 46; k++) {
    const a = k * 2.4, down = (k % 9) / 9, m = mesh(g, new T.ConeGeometry(.012, .13, 4), k % 4 ? feather : tip, -.29 + Math.cos(a) * (.012 + down * .035), 1.47 - down * .1, .31 + Math.sin(a) * (.012 + down * .035))
    m.rotation.set(Math.sin(a) * .42, 0, Math.PI - Math.cos(a) * .42)
  }
  said('shop-bag-shelf')
  // What is crammed on the shelves behind the hung bags.
  const soft = (w: number, h: number, color: string, x: number, y: number, z: number, seed: number) =>
    cloth(sackShape(w, h, .16, seed), new T.MeshStandardMaterial({ color, roughness: .6, bumpMap: creases, bumpScale: 4 }), x, y, z, (seed % 5 - 2) * .06)
  shelfStock(g, creases)
  said('shop-bag-shelf')
  const hook = (x: number, y: number, z: number) => wire(g, [[x - .03, y + .02, z - .01], [x, y + .035, z], [x + .012, y, z], [x - .005, y - .07, z], [x - .02, y - .09, z], [x - .035, y - .07, z]], .005, steel)
  // The knot, the pleated mouth, the hook it hangs from and the wire up to the shelf rail.
  const hung = (x: number, neck: number, z: number, width: number, film: T.MeshStandardMaterial, seed: number) => {
    mesh(g, new T.IcosahedronGeometry(.018, 0), film, x, neck - .012, z)
    gather(g, film, x, neck, z, width, seed)
    hook(x + .008, neck + .085, z)
    wire(g, [[x + .008, neck + .115, z], [x + .008, 1.845, .3]], .0035, steel)
  }
  const bag = (x: number, neck: number, z: number, width: number, drop: number, material: T.MeshStandardMaterial, seed: number) => {
    const m = mesh(g, bagShape(width, drop, width * .5, seed), material, x, neck, z)
    m.rotation.z = (seed % 7 - 3) * .025
    // Handles pulled into one twisted knot.
    for (const side of [-1, 1]) wire(g, [[x + side * .014, neck - .04, z], [x + side * .02, neck + .02, z], [x + side * .004, neck + .045, z]], .008, material)
    hung(x, neck, z, width, material, seed)
  }
  // The grocer's printed carrier: its mouth gapes round the shopping and both handles go over the hook.
  // 'neck' is where the hook holds it (the bottom of the hook); the mouth hangs a handle's length below.
  const lee = (x: number, neck: number, z: number) => {
    const skin = { bumpMap: mirroredMap('redfilm'), bumpScale: 4, roughness: .3, side: T.DoubleSide, vertexColors: true }
    const printed = new T.MeshStandardMaterial({ map: artMap('bagleeman'), ...skin })
    const plain = new T.MeshStandardMaterial({ color: '#c8b985', ...skin })
    const rim = neck - .08
    mesh(g, vestBagShape(.265, .235, .17, .07, 12), printed, x, rim, z)
    // Up from each side of the mouth, over the hook and a short way down the far side.
    for (const s of [-1, 1]) {
      const lift = s * .0075
      mesh(g, filmHandle([[s * .07, -.094, 0], [s * .068, -.058, s * .002], [s * .034, -.018, lift], [s * .009, .0075, lift],
        [-s * .005, .008, lift], [-s * .016, -.01, lift * 1.4], [-s * .022, -.038 - s * .006, lift * 1.8]], .052, .012, s * 1.1), plain, x, neck, z)
    }
    // This hook turns front to back, so the two handles lie across the bottom of it.
    wire(g, [[x, neck + .115, z - .022], [x, neck + .022, z - .022], [x, neck - .003, z - .017], [x, neck - .005, z], [x, neck - .003, z + .017], [x, neck + .018, z + .023]], .005, steel)
    wire(g, [[x, neck + .115, z - .022], [x, 1.845, .3]], .0035, steel)
  }
  const film = mirroredMap('redfilm')
  bag(.2, 1.66, .31, .32, .5, plastic({ map: film, bumpMap: film, bumpScale: 3, color: '#9a5a6a', transparent: true, opacity: .84, roughness: .22 }), 5)
  oranges(g, .2, 1.183, .31)
  said('shop-bag-red')
  lee(-.072, 1.665, .42)
  scallions(g, -.104, 1.585, .42, 5)
  newsRoll(g, -.052, 1.578, .43)
  said('shop-bag-lee-man')
  bag(-.12, 1.22, .33, .42, .31, plastic({ map: print('#c2ae68', 'WING LOK', 15), transparent: true, opacity: .95 }), 21)
  greens(g, -.235, 1.205, .39)
  // A price slip on a string dangles from the handles.
  const slip = map(64, 96, c => {
    c.fillStyle = '#d8cda8'; c.fillRect(0, 0, 64, 96)
    c.fillStyle = '#8a2418'; c.font = '700 30px "Noto Sans CJK TC", sans-serif'; c.textAlign = 'center'; c.fillText('\u{83dc}', 32, 36); c.fillText('$2', 32, 76)
  }, 73)
  wire(g, [[-.12, 1.25, .34], [-.02, 1.17, .5], [-.015, 1.13, .52]], .0016, '#b5a272')
  mesh(g, new T.PlaneGeometry(.055, .082), new T.MeshStandardMaterial({ map: slip, roughness: .9, side: T.DoubleSide }), -.015, 1.09, .522).rotation.z = .12
  said('shop-bag-wing-lok')
  // The ribbed wool cap hung over them.
  // A crown with a turned-up cuff, ribbed all round and slouched a little on its hook.
  const profile = [[.088, .002], [.103, .006], [.107, .03], [.104, .052], [.093, .054], [.095, .08], [.086, .108], [.064, .132], [.034, .147], [0, .152]]
  const beanie = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 96)
  const at = beanie.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), rib = 1 + .028 * Math.sin(Math.atan2(x, z) * 32)
    at.setXYZ(i, x * rib + y * y * .9, y + .005 * Math.sin(Math.atan2(x, z) * 3) * (y / .152), z * rib * (1 - y * 1.6))
  }
  beanie.computeVertexNormals()
  const uv = beanie.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 1.6)
  const knit = paintedMap('woolknit', 'color')
  const cap = mesh(g, beanie, new T.MeshStandardMaterial({ map: knit, bumpMap: knit, bumpScale: 2, color: '#c4cde0', roughness: 1, side: T.DoubleSide }), -.34, 1.45, .47)
  cap.scale.z = .75
  cap.rotation.z = -.7
  wire(g, [[-.22, 1.56, .44], [-.19, 1.7, .36], [-.18, 1.845, .3]], .004, steel)
  said('shop-wool-cap')
  // The old wall fan box at the top right: the carton, kept on its own plank.
  const carton = fanCarton()
  carton.position.set(.352, 1.945, .15)
  carton.rotation.y = -.05
  g.add(carton)
  said('shop-old-fan-box')
  onWall('shop-old-fan-box', .36, 1.88, .36, .48)
  return g
}

export function laneGoods() {
  const root = new T.Group()
  // Hang bags above the bench. Keep the sign and stair opening clear.
  for (const [make, x, z, turn] of [[carrierBags, 11.38, 5.09, 0], [sacks, 23.31, 5.35, 0], [jerryCan, 19.02, 7.83, Math.PI]] as const) {
    const g = make()
    g.position.set(x, 0, z)
    g.rotation.y = turn
    root.add(g)
  }
  return root
}
