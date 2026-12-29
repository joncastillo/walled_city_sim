import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, box, rod, plaster, canvasMap, random, place, label } from './kit'
import { glossy } from '../../../../materials/shop-reflection'

// What lies before the counters of the P28 corner store (redsign-store.ts) and the sliver of the next front,
// after public/references/study-1.jpg.

export function storeExtras(g: T.Object3D) {
  // The studded mat at the mouth and the aluminium nosing that crosses the floor before it.
  const studs = glossy({ color: '#5a7a9a' }, .35)
  // The studs start clear of the cola chest.
  for (let i = 5; i < 26; i++) for (let k = 0; k < 7; k++) box(g, [1.43 + i * .042 + (k % 2) * .021, .0138, .03 + k * .042], [.024, .005, .022], studs)
  const nosing = place(g, new T.Group(), 1.96, 0, .356)
  nosing.rotation.y = .05
  box(nosing, [0, .012, 0], [1.14, .02, .026], glossy({ color: '#b8bcbc' }, .6))
  for (let i = 0; i < 9; i++) rod(nosing, [-.5 + i * .125, .021, 0], [-.5 + i * .125, .0245, 0], .006, '#6a6c6a', 8)
}

// The painted board over the mouth of the store: pale grey-blue gloss gone streaked, lit from the tube under
// it, its lower edge dropping a little towards the post.
export function shopLintel(g: T.Object3D) {
  const map = canvasMap(1024, 160, c => {
    const r = random(2871)
    c.fillStyle = '#8f9fa6'
    c.fillRect(0, 0, 1024, 160)
    const head = c.createLinearGradient(0, 0, 0, 160)
    head.addColorStop(0, '#10161ab0')
    head.addColorStop(.6, '#10161a20')
    head.addColorStop(1, '#e8f4f040')
    c.fillStyle = head
    c.fillRect(0, 0, 1024, 160)
    for (let i = 0; i < 70; i++) {
      const x = r() * 1024, long = 20 + r() ** 2 * 130, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, i % 4 ? '#2a241c90' : '#6a3a1c90')
      run.addColorStop(1, '#2a241c00')
      c.fillStyle = run
      c.fillRect(x, 0, 2 + r() * 9, long)
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 3 ? '#1c201c50' : '#d8e0d850'
      c.fillRect(r() * 1024, r() * 160, 1 + r() ** 3 * 14, 1 + r() ** 3 * 7)
    }
  })
  const paint = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8, roughness: .45, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .12 })
  const shape = new T.Shape([[1.334, 1.93], [2.975, 1.975], [2.975, 2.15], [1.334, 2.15]].map(([x, y]) => new T.Vector2(x, y)))
  const geometry = new T.ExtrudeGeometry(shape, { depth: .03, bevelEnabled: false })
  const at = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) - 1.334) / 1.641, (at.getY(i) - 1.93) / .22)
  place(g, new T.Mesh(geometry, paint), 0, 0, .045)
  // A moulded strip under it and the nails that hold it.
  const strip = box(g, [2.155, 1.945, .079], [1.63, .02, .01], '#3a4246')
  strip.rotation.z = .028
  for (let x = 1.46; x < 2.95; x += .29) rod(g, [x, 2.09, .073], [x, 2.09, .081], .006, '#4a463a', 8)
}

// The shallow rack on the store's right wall, which a walker coming along the lane sees face on: painted
// shelves of cartons and tins. Built along the wall, its origin on the wall's face at the back end.
export function sideRack(g: T.Object3D) {
  const at = place(g, new T.Group(), 2.946, 0, -.77)
  at.rotation.y = -Math.PI / 2
  // Local depth runs across the shop, halved by the lane placement.
  at.scale.z = 2
  const timber = plaster('#a8ab9c', 2873, 1.8), r = random(2874)
  // Each wrapper carries its ware's name, twice round so that a tin shows one whichever way it was set down.
  const packs = ([['#b98a24', '餅乾'], ['#27477a', '煉奶'], ['#9a2a20', '梅林'], ['#d2cdbb', '白糖'], ['#6a3a1c', '蛋卷'], ['#3f6a52', '藥膏']] as const).map(([ground, ware], n) => {
    const map = canvasMap(256, 128, c => {
      const s = random(2875 + n)
      c.fillStyle = ground
      c.fillRect(0, 0, 256, 128)
      for (const x of [64, 192]) {
        c.fillStyle = n === 3 ? '#8a2a20' : '#e6dfc6'
        c.fillRect(x - 44, 26, 88, 62)
        c.fillStyle = n === 3 ? '#e6dfc6' : '#5a1a10'
        c.font = '900 36px "Noto Serif CJK TC",serif'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillText(ware, x, 52)
        for (let i = 0; i < 16; i++) c.fillRect(x - 36 + i * 4.6, 76, 2 + s() * 2, 4)
      }
      c.fillStyle = '#e6dfc690'
      c.fillRect(0, 10, 256, 4)
      c.fillRect(0, 108, 256, 4)
      // Faded, dusty and rubbed at the edges.
      for (let i = 0; i < 500; i++) {
        c.fillStyle = i % 3 ? '#2a1c1038' : '#fff6dc38'
        c.fillRect(s() * 256, s() * 128, 1 + s() * 5, 1 + s() * 2)
      }
    })
    return new T.MeshStandardMaterial({ map, roughness: .45 })
  })
  const steel = glossy({ color: '#afa992', shininess: 42 }, .32)
  for (const x of [.006, .694]) box(at, [x, 1.4, .049], [.012, 1.04, .094], timber)
  for (const [shelf, y] of [.93, 1.17, 1.41, 1.65, 1.88].entries()) {
    box(at, [.35, y - .008, .047], [.674, .016, .09], timber)
    for (const x of [.006, .694]) rod(at, [x, y - .008, .0963], [x, y - .008, .0975], .003, steel, 10)
    if (y > 1.8) continue
    for (let x = .02; x < .65;) {
      const kind = Math.floor(r() * packs.length), w = .04 + r() * .045, h = .055 + r() * .06, many = 1 + Math.floor(r() * 3)
      for (let i = 0; i < many && x + w < .68; i++, x += w + .003) {
        const item = place(at, new T.Group(), x + w / 2, y + .0006, .047)
        if (shelf % 2) {
          item.rotation.y = -Math.PI / 2 + (r() - .5) * .7
          rackTin(item, w / 2, h, packs[kind], steel)
        } else {
          item.rotation.y = (r() - .5) * .08
          rackCarton(item, w, h, packs[kind])
        }
      }
      x += .008
    }
  }
}

// The paper stops between the rolled seams. Each end turns back into a pressed lid.
function rackTin(g: T.Group, radius: number, h: number, paper: T.Material, steel: T.Material) {
  const sides = 20, seam = .003
  const body = new T.CylinderGeometry(radius - .001, radius - .001, h - 2 * seam, sides, 1, true)
  place(g, new T.Mesh(body, paper), 0, h / 2, 0)
  const profile = [
    [radius - .001, seam], [radius - .0003, .0027], [radius, .002], [radius, .0006],
    [radius - .0006, 0], [radius - .0015, 0], [radius - .0024, .0016],
    [radius - .004, .0016], [radius - .005, .001], [radius - .006, .0016], [0, .0016],
  ]
  const end = new T.LatheGeometry(profile.reverse().map(([x, y]) => new T.Vector2(x, y)), sides)
  place(g, new T.Mesh(end, steel), 0, 0, 0)
  place(g, new T.Mesh(end, steel), 0, h, 0).rotation.x = Math.PI
}

// Use the wrapper margins on the folds. Only the broad panels carry the name.
function rackCarton(g: T.Group, w: number, h: number, paper: T.Material) {
  const carton = new RoundedBoxGeometry(w, h - .001, .06, 1, .0012)
  const { uv } = carton.attributes
  // RoundedBoxGeometry writes the two Z panels last, including their bevels.
  for (let i = 0; i < uv.count; i++) {
    if (i >= uv.count * 4 / 6) uv.setX(i, uv.getX(i) * .5)
    else uv.setX(i, uv.getX(i) * .064)
  }
  place(g, new T.Mesh(carton, paper), 0, (h - .001) / 2, 0)
  // The tuck flap stops short of the front edge.
  const flap = new T.BoxGeometry(w - .0026, .0006, .056)
  const fold = flap.attributes.uv
  for (let i = 0; i < fold.count; i++) fold.setY(i, .02 + fold.getY(i) * .12)
  place(g, new T.Mesh(flap, paper), 0, h - .0005, -.0006)
}

// The door post on the far side of the store and the little that shows of the next front.
export function nextFront(into: T.Object3D) {
  // Set against the lane's end wall, whose face is z = 0: the backs sit just inside it.
  const g = place(into, new T.Group(), 0, 0, -.012)
  const r = random(2895), timber = plaster('#191512', 2896, 1.4)
  box(g, [3.02, 1.07, .035], [.08, 2.14, .05], timber)
  for (const y of [.3, 1.1, 1.9]) rod(g, [3.02, y, .06], [3.02, y, .066], .007, '#5a5448', 8)
  // A dark frame of pasted bills and hung packets against the next wall.
  box(g, [3.19, 1.05, .016], [.24, 2.1, .012], timber)
  place(g, label('冰凍汽水', .2, .065, '#96261c', '#e8d8b8', 2897), 3.19, 1.55, .0235)
  const gable = new T.Shape([new T.Vector2(-.12, 0), new T.Vector2(0, .075), new T.Vector2(.12, 0)])
  place(g, new T.Mesh(new T.ExtrudeGeometry(gable, { depth: .05, bevelEnabled: false }), timber), 3.19, 1.63, .022)
  const bills = ['#cfc8b0', '#b8b09a', '#d8d4c4', '#a89c84']
  for (let i = 0; i < 9; i++) {
    const sheet = box(g, [3.14 + (i % 2) * .1, 1.42 - Math.floor(i / 2) * .16, .024 + (i % 3) * .003], [.08, .12 + r() * .025, .002], bills[i % 4])
    sheet.rotation.z = (r() - .5) * .12
  }
  for (let i = 0; i < 10; i++) box(g, [3.11 + (i % 4) * .052, .42 + Math.floor(i / 4) * .1, .034], [.045, .075, .025], ['#6a1c18', '#c8c4b4', '#1c2430'][i % 3])
  const shade = canvasMap(64, 8, c => {
    const fade = c.createLinearGradient(0, 0, 64, 0)
    fade.addColorStop(0, '#000000')
    fade.addColorStop(1, '#00000000')
    c.fillStyle = fade
    c.fillRect(0, 0, 64, 8)
  })
  place(g, new T.Mesh(new T.PlaneGeometry(.2, 2.1), new T.MeshBasicMaterial({ color: '#000000', map: shade, transparent: true, opacity: .6, depthWrite: false })), 3.16, 1.05, .0625)
}
