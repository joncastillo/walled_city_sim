import { sections } from '../../kwong-ming/workshop/said'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { map, mesh, sackShape } from './lane-goods-kit'
import { jerryCan, sacks } from './lane-stock'

// Goods stacked at the closed east end of South Street, after cutouts goods-3 (hung carrier bags), goods-4 (stacked sacks)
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

function print(base: string, panel: string, word: string, seed: number) {
  return map(512, 256, (c, r) => {
    c.fillStyle = base
    c.fillRect(0, 0, 512, 256)
    // The sphere's front (+z) is a quarter of the way round the map.
    if (panel) {
      c.fillStyle = panel
      c.beginPath()
      c.moveTo(78, 200)
      c.lineTo(122, 62)
      c.lineTo(186, 190)
      c.fill()
      c.fillStyle = '#e8d9a8'
      c.font = 'bold 30px serif'
      c.textAlign = 'center'
      c.fillText('利民', 126, 168)
    }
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
  // Painted pink plaster behind, grubby at the foot.
  const wall = map(256, 384, (c, r) => {
    c.fillStyle = '#b97f7c'
    c.fillRect(0, 0, 256, 384)
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 3 ? '#5a302c22' : '#e0b0a822'; c.fillRect(r() * 256, 384 * Math.sqrt(r()), 1 + r() * 5, 1 + r() * 9) }
  }, 58)
  const back = mesh(g, new T.PlaneGeometry(1.0, 1.45), new T.MeshStandardMaterial({ map: wall, roughness: .92 }), 0, 1.45, .008)
  back.castShadow = false
  said('shop-pink-wall')
  // Slotted-angle shelving: the dark recess, two shelves, the upright and the brace.
  box(g, [-.14, 1.5, .02], [.56, .7, .016], '#241d17')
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
  cloth(sackShape(.58, .19, .28, 77), new T.MeshStandardMaterial({ map: check, roughness: .9 }), -.16, 1.96, .17, -.07)
  box(g, [.13, 1.96, .06], [.13, .16, .03], '#8a6a34')
  said('shop-cloth-bundle')
  // What is crammed on the shelves behind the hung bags.
  const soft = (w: number, h: number, color: string, x: number, y: number, z: number, seed: number) =>
    cloth(sackShape(w, h, .16, seed), new T.MeshStandardMaterial({ color, roughness: .6, bumpMap: creases, bumpScale: 4 }), x, y, z, (seed % 5 - 2) * .06)
  soft(.3, .2, '#7c2420', -.07, 1.64, .14, 81)
  soft(.2, .18, '#b9901f', -.31, 1.43, .15, 82)
  soft(.18, .09, '#c8c3b4', -.31, 1.32, .2, 83)
  soft(.14, .06, '#c58418', -.27, 1.25, .26, 84)
  soft(.26, .14, '#4a3b30', .0, 1.34, .14, 85)
  soft(.22, .2, '#2b2a2c', .03, 1.48, .2, 86)
  soft(.3, .15, '#6d5a44', -.2, 1.11, .12, 87)
  said('shop-bag-shelf')
  const hook = (x: number, y: number, z: number) => wire(g, [[x - .03, y + .02, z - .01], [x, y + .035, z], [x + .012, y, z], [x - .005, y - .07, z], [x - .02, y - .09, z], [x - .035, y - .07, z]], .005, steel)
  const bag = (x: number, neck: number, z: number, width: number, drop: number, material: T.MeshStandardMaterial, seed: number) => {
    const m = mesh(g, bagShape(width, drop, width * .5, seed), material, x, neck, z)
    m.rotation.z = (seed % 7 - 3) * .025
    // Handles pulled into one twisted knot.
    for (const side of [-1, 1]) wire(g, [[x + side * .014, neck - .04, z], [x + side * .02, neck + .02, z], [x + side * .004, neck + .045, z]], .008, material)
    mesh(g, new T.IcosahedronGeometry(.018, 0), material, x, neck - .012, z)
    hook(x + .008, neck + .085, z)
    wire(g, [[x + .008, neck + .115, z], [x + .008, 1.845, .3]], .0035, steel)
  }
  bag(.2, 1.66, .31, .32, .5, plastic({ map: print('#7a1c30', '', '', 3), transparent: true, opacity: .8, roughness: .22 }), 5)
  said('shop-bag-red')
  bag(-.07, 1.45, .35, .3, .33, plastic({ map: print('#b4a260', '#a8241a', '', 9) }), 12)
  said('shop-bag-lee-man')
  bag(-.12, 1.22, .33, .42, .31, plastic({ map: print('#c2ae68', '', 'WING LOK', 15), transparent: true, opacity: .95 }), 21)
  said('shop-bag-wing-lok')
  // The ribbed wool cap hung over them.
  const knit = map(64, 64, c => {
    c.fillStyle = '#3a4152'
    c.fillRect(0, 0, 64, 64)
    c.fillStyle = '#1d2230'
    for (let i = 0; i < 64; i += 5) c.fillRect(0, i, 64, 2)
  }, 2)
  const cap = mesh(g, new T.SphereGeometry(.1, 24, 16), new T.MeshStandardMaterial({ map: knit, bumpMap: knit, bumpScale: 4, roughness: 1 }), -.21, 1.45, .45)
  cap.scale.set(1.05, 1.15, .65)
  cap.rotation.z = -.75
  wire(g, [[-.13, 1.56, .44], [-.11, 1.7, .36], [-.1, 1.845, .3]], .004, steel)
  said('shop-wool-cap')
  // The old wall fan box at the top right.
  box(g, [.34, 1.93, .07], [.19, .3, .1], '#cfc5a4')
  box(g, [.33, 1.93, .122], [.13, .2, .012], '#26231e')
  for (let i = 0; i < 9; i++) box(g, [.33, 1.845 + i * .021, .132], [.13, .005, .006], '#8d856c')
  said('shop-old-fan-box')
  return g
}

export function laneGoods() {
  const root = new T.Group()
  // Against the east wall, facing west down the street.
  for (const [make, x, z, turn] of [[carrierBags, 24.19, 6.55, 0], [sacks, 23.95, 10.95, 0], [jerryCan, 23.75, 9.75, .5]] as const) {
    const g = make()
    g.position.set(x, 0, z)
    g.rotation.y = -Math.PI / 2 + turn
    root.add(g)
  }
  return root
}
