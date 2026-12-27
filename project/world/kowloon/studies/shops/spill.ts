import { mesh, sackShape } from '../../ground/south/walk/lane-goods-kit'
import { loadPeople, person } from '../../../../components/characters/people'
import { bag, canvasMap, random, T, box, rod, glow, type Shop } from './kit'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { bale, broom, dryHeap, mound } from './spill-fill'
import { idle } from '../../../../components/characters/people/holds'

// P07: a road-side provisions shop with its stock out on the pavement. Sizes are read against the car beside it.
// The goods stand within GOODS_DEPTH of the front line, so the pavement stays open.
export const GOODS_DEPTH = .76

function skin(base: string, seed: number, paint?: (c: CanvasRenderingContext2D, r: () => number) => void) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    paint?.(c, r)
    for (let i = 0; i < 90; i++) {
      const x = r() * 256, y = r() * 256, size = 4 + r() * 34, s = c.createRadialGradient(x, y, 0, x, y, size)
      s.addColorStop(0, r() < .7 ? '#3b2a184a' : '#e8e0c630')
      s.addColorStop(1, '#3b2a1800')
      c.fillStyle = s
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? '#1d140c48' : '#fff4d830'; c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 3) }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .8 })
}

const rusty = (c: CanvasRenderingContext2D, r: () => number) => {
  for (let i = 0; i < 60; i++) {
    const x = r() * 256, y = r() * 256
    const run = c.createLinearGradient(0, y, 0, y + 70)
    run.addColorStop(0, '#7a3f18a0')
    run.addColorStop(1, '#7a3f1800')
    c.fillStyle = run
    c.fillRect(x, y, 1 + r() * 5, 70)
  }
}
const woven = (c: CanvasRenderingContext2D) => {
  for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 24) {
    c.fillStyle = (x / 24 + y / 16) % 2 ? '#c79a55' : '#6d4a22'
    c.fillRect(x, y, 22, 14)
  }
}

export function goodsSpill() {
  const g = new T.Group(), r = random(707)
  const tin = skin('#8b918d', 3, rusty), cane = skin('#9c7339', 4, woven)
  cane.map!.repeat.set(3, 1)
  cane.side = T.DoubleSide
  const clay = skin('#6e4527', 5), salt = skin('#d9d3c2', 6), jute = skin('#a58a5e', 7)
  const put = <O extends T.Object3D>(o: O, x: number, y: number, z: number, yaw = 0) => {
    o.position.set(x, y, z)
    o.rotation.y = yaw
    g.add(o)
    return o
  }
  const can = (x: number, z: number, radius: number, height: number, ribs: number) => {
    mesh(g, new T.CylinderGeometry(radius, radius * .96, height, 26), tin, x, height / 2 + .012, z)
    for (let i = 0; i <= ribs; i++) {
      const ring = mesh(g, new T.TorusGeometry(radius * .985, .011, 6, 30), tin, x, .03 + i * (height - .03) / ribs, z)
      ring.rotation.x = Math.PI / 2
    }
  }
  // A woven basket with solid sides and a rolled rim.
  const hamper = (x: number, y: number, z: number, radius: number, height: number, yaw: number) => {
    const h = new T.Group()
    const wall = new T.Mesh(new T.CylinderGeometry(radius, radius * .76, height, 20, 1, true), cane)
    wall.position.y = height / 2
    const rim = new T.Mesh(new T.TorusGeometry(radius, .018, 6, 28), cane)
    rim.rotation.x = Math.PI / 2
    rim.position.y = height
    const floor = new T.Mesh(new T.CircleGeometry(radius * .76, 18), cane)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = .012
    h.add(wall, rim, floor)
    return put(h, x, y, z, yaw)
  }
  // Soft shade where the stock stands on the pavement.
  for (const [x, z, w, d] of [[-1.35, .34, .7, .66], [-.9, .45, .6, .55], [-.38, .42, .85, .72], [.2, .45, .75, .6], [.7, .45, .72, .62], [1.18, .52, .95, .55], [1.45, .2, .7, .5]]) {
    const shade = contactShadow(w, d, .004)
    shade.position.x = x
    shade.position.z = z
    g.add(shade)
  }

  // Far left: a ribbed bin with a board laid on it.
  can(-1.36, .3, .2, .7, 4)
  box(g, [-1.36, .735, .3], [.46, .025, .34], jute)
  mound(g, salt, -1.4, .747, .28, .11, .09, 3)
  // Stacked basins, red over yellow.
  for (const [i, color] of ['#c0902c', '#b8322a', '#c0902c', '#b8322a'].entries()) {
    const enamel = skin(color, 80 + i, rusty)
    enamel.roughness = .34
    enamel.side = T.DoubleSide
    const shape = [[0, -.052], [.135, -.052], [.158, -.035], [.198, .045], [.214, .055]]
    const basin = new T.Mesh(new T.LatheGeometry(shape.map(([a, b]) => new T.Vector2(a, b)), 28), enamel)
    put(basin, -.9 + (i % 2) * .012, .065 + i * .075, .42)
    const lip = new T.Mesh(new T.TorusGeometry(.214, .007, 6, 32), skin('#1f2c4a', 90))
    lip.rotation.x = Math.PI / 2
    lip.position.y = .055
    basin.add(lip)
  }
  // The big drum, a basket of wrapped bundles riding on it.
  can(-.38, .4, .27, .8, 3)
  box(g, [-.38, .835, .4], [.5, .02, .4], skin('#5d5443', 60))
  hamper(-.37, .845, .4, .27, .33, .2)
  dryHeap(g, 'mushroom', -.37, 1.1, .4, .25, .08, 11)
  // Knotted polythene bags of dried stock: pleated to a tied neck.
  for (const [i, color] of ['#cdc6b0', '#9fae98', '#d6cfba', '#b9a7a0', '#c9c1a8', '#aab3ad', '#d2c8ac'].entries()) {
    const x = -.52 + (i % 4) * .1 + r() * .04, y = 1.135 + (i > 3 ? .07 : 0) + r() * .02, z = .34 + r() * .12
    const film = skin(color, 70 + i)
    film.roughness = .32
    const profile = [[0, 0], [.055, .006], [.078, .04], [.07, .08], [.03, .108], [.012, .118], [.026, .14]]
    const geometry = new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 30), p = geometry.attributes.position
    for (let k = 0; k < p.count; k++) {
      const a = Math.atan2(p.getZ(k), p.getX(k)), pleat = 1 + .13 * Math.sin(a * 7 + i) * Math.min(1, p.getY(k) * 14) + .07 * Math.sin(a * 3 + p.getY(k) * 90)
      // Sharp crumples where the film folds over its load; the neck stays drawn tight.
      const crush = 1 + (p.getY(k) < .1 ? .16 * Math.sin(a * 11 + p.getY(k) * 160 + i * 3) * Math.sin(a * 5 - p.getY(k) * 230) : 0)
      p.setXYZ(k, p.getX(k) * pleat * crush, p.getY(k) + .006 * Math.sin(a * 9 + k), p.getZ(k) * pleat * crush)
    }
    geometry.computeVertexNormals()
    film.side = T.DoubleSide
    // Flat facets catch the light as creased polythene does.
    film.flatShading = true
    film.roughness = .2
    mesh(g, geometry, film, x, y, z).rotation.z = (r() - .5) * .5
    // The knot's two tails.
    for (const s of [-1, 1]) rod(g, [x, y + .13, z], [x + s * .032, y + .163 + r() * .012, z + s * .008], .005, film, 5)
  }
  // A broom stuck in a small basket.
  box(g, [.12, .1, .5], [.3, .2, .26], skin('#4f4234', 60))
  hamper(.12, .2, .5, .16, .26, .5)
  broom(g, [.1, .25, .5], [.21, .96, .37], 5)
  // A tall bale behind, under a faded green tarpaulin.
  bale(g, skin('#5f6a58', 8, woven => {
    for (let i = 0; i < 70; i++) { woven.fillStyle = i % 2 ? '#d8d4b81c' : '#1c201822'; woven.fillRect(i * 37 % 256, 0, 2 + i % 5, 256) }
  }), .3, .02, .17, 1.3)
  box(g, [.52, .98, .26], [.2, .52, .03], skin('#d3c6bc', 9)).rotation.z = .04
  // Baskets heaped one in another, none of them square to the next.
  hamper(.72, 0, .42, .21, .26, .1)
  hamper(.77, .22, .4, .19, .23, 1.3).rotation.z = .12
  hamper(.69, .43, .42, .22, .2, 2.1).rotation.z = -.09
  dryHeap(g, 'peanut', .69, .59, .42, .2, .07, 23)
  hamper(.55, 0, .57, .15, .17, .7)
  dryHeap(g, 'date', .55, .13, .57, .135, .05, 31)
  // Loose sacks on the pavement.
  for (const [i, [x, y, z, turn]] of ([[.36, .07, .6, .3], [-.06, .06, .62, -.4], [.4, .18, .56, -.15]] as const).entries()) {
    const sack = mesh(g, sackShape(.36, .14, .24, 90 + i), i === 1 ? salt : jute, x, y, z)
    sack.rotation.y = turn
  }
  // Odds and ends between the big things: a blue tub, bottles in a crate, a paper sack on its side.
  mesh(g, new T.CylinderGeometry(.15, .12, .24, 20), skin('#2d5b86', 91, rusty), -.68, .14, .6)
  for (const y of [.06, .258]) mesh(g, new T.TorusGeometry(y > .1 ? .151 : .128, .008, 6, 28), skin('#24486a', 92), -.68, y, .6).rotation.x = Math.PI / 2
  dryHeap(g, 'beancurd', -.68, .25, .6, .13, .07, 37)
  mesh(g, sackShape(.42, .15, .26, 97), salt, -.3, .08, .62).rotation.y = .2
  const glassy = new T.MeshStandardMaterial({ color: '#35482e', roughness: .14, metalness: .2 })
  const wrap = skin('#d8c58e', 41), cork = skin('#a8321f', 42)
  for (const s of [-1, 1]) {
    box(g, [-1.12, .045, .58 + s * .105], [.33, .09, .012], skin('#6a4a2c', 60))
    box(g, [-1.12 + s * .16, .06, .58], [.012, .12, .22], skin('#6a4a2c', 61))
  }
  box(g, [-1.12, .012, .58], [.32, .012, .22], skin('#4f3720', 62))
  const bottle = [[0, 0], [.031, .002], [.033, .016], [.032, .17], [.026, .2], [.012, .232], [.011, .285], [.014, .29], [0, .292]]
  for (let i = 0; i < 8; i++) {
    const x = -1.23 + (i % 4) * .075, z = .53 + Math.floor(i / 4) * .095
    mesh(g, new T.LatheGeometry(bottle.map(([a, b]) => new T.Vector2(a, b)), 16), glassy, x, .016, z)
    mesh(g, new T.CylinderGeometry(.0333, .0333, .07, 16, 1, true), wrap, x, .12, z)
    mesh(g, new T.CylinderGeometry(.015, .015, .016, 10), cork, x, .312, z)
  }
  // Crocks of salt and dried goods, heaped above the rim.
  for (const [i, [x, z, radius, height]] of ([[.98, .56, .14, .36], [1.25, .6, .13, .38], [1.5, .5, .15, .4], [1.4, .2, .16, .46], [1.08, .23, .15, .52]] as const).entries()) {
    const profile = [[0, 0], [radius * .74, 0], [radius, height * .5], [radius * .82, height * .92], [radius * .92, height], [radius * .78, height]]
    mesh(g, new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 20), clay, x, .012, z)
    const dry = ([undefined, 'date', undefined, 'mushroom', 'peanut'] as const)[i]
    if (dry) dryHeap(g, dry, x, height - .012, z, radius * .76, .06, 41 + i)
    else mound(g, salt, x, height - .008, z, radius * .78, .07, 41 + i)
  }
  // A white carton with green print, propped on the crocks.
  const carton = canvasMap(256, 160, c => {
    c.fillStyle = '#d8d8c8'
    c.fillRect(0, 0, 256, 160)
    c.fillStyle = '#2f6a46'
    c.fillRect(0, 12, 256, 9)
    c.fillRect(0, 138, 256, 9)
    c.textAlign = 'center'
    c.font = 'bold 54px "KaiTi",serif'
    c.fillText('\u98df\u7528\u751f\u7c89', 128, 86, 232)
    c.font = 'bold 24px Arial'
    c.fillText('NET 25 KG', 128, 122)
    const s = random(61)
    for (let i = 0; i < 500; i++) { c.fillStyle = i % 2 ? '#6a54302a' : '#3a2a1a20'; c.fillRect(s() * 256, s() * 160, 2 + s() * 6, 1 + s() * 3) }
  })
  const card = skin('#c9c4b0', 10)
  // One material to a mesh, so the street can merge them.
  const pack = new T.Mesh(new T.BoxGeometry(.46, .27, .24), card)
  const print = new T.Mesh(new T.PlaneGeometry(.46, .27), new T.MeshStandardMaterial({ map: carton, roughness: .8 }))
  print.position.z = .121
  pack.add(print)
  put(pack, 1.3, .56, .48, -.16).rotation.z = -.07
  hamper(1.42, .5, .2, .14, .16, .4)
  dryHeap(g, 'date', 1.42, .63, .2, .12, .05, 53)
  // Behind the crocks: cartons stacked askew and a column of red lidded tins.
  const paper = [skin('#8d744c', 12), skin('#a8946a', 13), skin('#6d5a3c', 14)]
  for (const [i, [w, h, x, y, turn]] of ([[.44, .3, 1.36, .15, .08], [.38, .26, 1.4, .43, -.2], [.3, .22, 1.33, .67, .25], [.34, .24, .96, .12, -.1]] as const).entries()) {
    const carton = box(g, [x, y, .14], [w, h, .22], paper[i % 3])
    carton.rotation.y = turn
    box(g, [x, y + h / 2 + .003, .14], [.06, .004, .23], skin('#b9a06a', 60)).rotation.y = turn
  }
  const red = skin('#8c2d22', 15, rusty)
  for (let i = 0; i < 4; i++) {
    mesh(g, new T.CylinderGeometry(.1, .1, .17, 18), red, 1.6 + (i % 2) * .02, .1 + i * .19, .4)
    mesh(g, new T.CylinderGeometry(.106, .106, .02, 18), tin, 1.6 + (i % 2) * .02, .19 + i * .19, .4)
  }
  return g
}

// The dim room behind the goods: shelves of stock, a counter, and things hung from the lintel.
function interior(g: T.Group) {
  const r = random(311), wood = skin('#4f3d28', 31)
  const tones = ['#2e2a20', '#242c26', '#34211a', '#3a372a', '#1c242e'].map((c, i) => skin(c, 40 + i))
  for (const y of [.75, 1.18, 1.58, 1.93]) {
    box(g, [.25, y, -.82], [2.25, .035, .22], wood)
    for (let x = -.8; x < 1.25; x += .1 + r() * .09) {
      const h = .09 + r() * .22, finish = tones[Math.floor(r() * tones.length)]
      if (r() < .16) continue
      if (r() < .35) box(g, [x, y + .02 + h / 2, -.82 + r() * .05], [.07 + r() * .07, h, .12], finish).rotation.z = (r() - .5) * .3
      else if (r() < .5) bag(g, x, y + .02, -.8, .06 + r() * .03, h, ['#3b3a32', '#2c332a', '#40302a'][Math.floor(r() * 3)], Math.floor(r() * 90))
      else mesh(g, new T.CylinderGeometry(.045, .045, h, 10), finish, x, y + .02 + h / 2, -.8)
    }
  }
  box(g, [-.35, .42, -.45], [1.1, .84, .3], wood)
  // A round sieve and bunches of goods hung in the doorway.
  const sieve = mesh(g, new T.TorusGeometry(.19, .026, 8, 28), skin('#8a6a34', 50), .02, 1.86, -.2)
  mesh(g, new T.CircleGeometry(.19, 28), skin('#5f4a26', 51), sieve.position.x, 1.86, -.21)
  for (const [i, x] of [-.75, -.5, .36, .55, .95].entries()) {
    rod(g, [x, 2.3, -.2], [x, 2.02 - r() * .2, -.2], .004, '#2a241c', 4)
    for (let j = 0; j < 5; j++)
      bag(g, x + (r() - .5) * .14, 1.76 - r() * .18, -.2 + (r() - .5) * .1, .045 + r() * .03, .1 + r() * .1, ['#6a6658', '#54392c', '#3a4636', '#735f38'][(i + j) % 4], i * 7 + j)
  }
  mesh(g, new T.CylinderGeometry(.17, .13, .14, 20), new T.MeshStandardMaterial({ color: '#2f5aa0', roughness: .45 }), .2, 1.34, -.35)
  box(g, [.2, 1.2, -.35], [.3, .04, .28], wood)
}

export const spillFigures = () => loadPeople()

// The study adds the shop around the goods: opening, awning, name board and jamb strips.
export function spillStudy(): Shop {
  const g = new T.Group()
  g.add(goodsSpill())
  const plaster = skin('#8f8570', 20)
  box(g, [0, -.04, .2], [5, .08, 1.6], skin('#6b665c', 21))
  box(g, [.25, 1.15, -.95], [2.5, 2.4, .05], new T.MeshStandardMaterial({ color: '#23251f', roughness: 1 }))
  interior(g)
  // The recess falls away into shade behind the doorway.
  const shade = new T.Mesh(new T.PlaneGeometry(2.3, 2.3), new T.MeshBasicMaterial({ color: '#070806', transparent: true, opacity: .38, depthWrite: false }))
  shade.position.set(.25, 1.15, -.55)
  g.add(shade)
  // The keeper sits back among the stock, seen from the chest up (study only).
  const keeper = person('barber', { top: '#3d5f8f', bottom: '#2c2d33' })
  const { model, bones } = keeper
  for (const side of ['L', 'R'] as const) idle(keeper, side, 17)
  bones.head.rotation.x = -.15
  model.position.set(.98, -.3, -.3)
  model.rotation.y = Math.PI - .35
  g.add(model)
  box(g, [-1.6, 1.35, -.15], [1.4, 2.7, .1], skin('#5c5448', 22))
  // Slats, a meter board and paper notices break up the dark wall on the left.
  for (let x = -2.2; x < -1; x += .11) box(g, [x, .9, -.085], [.035, 1.5, .02], skin('#4a3b2a', 27))
  box(g, [-1.75, 1.82, -.07], [.5, .34, .04], skin('#7a6c52', 28))
  box(g, [-1.25, 1.55, -.08], [.2, .32, .012], skin('#c9bfa0', 29)).rotation.z = .05
  box(g, [1.6, 1.35, -.05], [.34, 2.7, .12], plaster)
  box(g, [2.15, 1.35, -.2], [.8, 2.7, .1], skin('#453c33', 23))
  box(g, [.15, 2.47, -.1], [2.6, .56, .08], plaster)
  const name = canvasMap(1024, 150, c => {
    c.fillStyle = '#b9ab85'
    c.fillRect(0, 0, 1024, 150)
    c.fillStyle = '#2c241a'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 118px "KaiTi",serif'
    for (const [i, ch] of [...'\u884c\u8ca8\u96dc\u76ca\u5408'].entries()) c.fillText(ch, 130 + i * 190, 80)
  })
  box(g, [.42, 2.36, -.04], [1.62, .3, .02], new T.MeshStandardMaterial({ map: name }))
  const strip = (text: string, paper: string, ink: string, w: number, h: number) => canvasMap(96, Math.round(96 * h / w), c => {
    c.fillStyle = paper
    c.fillRect(0, 0, 96, c.canvas.height)
    c.fillStyle = ink
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 66px "KaiTi",serif'
    for (const [i, ch] of [...text].entries()) c.fillText(ch, 48, (i + .5) * c.canvas.height / text.length)
  })
  box(g, [1.22, 1.5, -.3], [.17, 1.25, .03], new T.MeshStandardMaterial({ map: strip('\u7c73\u6cb9\u9e7d\u7cd6\u91ac', '#c29a2c', '#8c241c', .17, 1.25) }))
  box(g, [1.98, 2.42, .05], [.44, .6, .05], new T.MeshStandardMaterial({ map: strip('\u65c5\u9928', '#d9d6c6', '#1d1b18', .44, .6) }))
  for (const x of [-.05, .75]) rod(g, [x, 2.2, -.45], [x + .42, 2.2, -.45], .018, glow('#e8f0e4', 1.6), 6)
  // The sagging sheet-metal awning over the left half.
  const awning = new T.PlaneGeometry(1.95, .86, 78, 6), p = awning.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.cos(p.getX(i) * 55) * .016 - .05 * Math.sin(p.getX(i) * 2.6 + 1) * (.4 - p.getY(i)))
  awning.computeVertexNormals()
  const roof = skin('#8a7563', 24, rusty)
  roof.side = T.DoubleSide
  const top = new T.Mesh(awning, roof)
  top.rotation.x = -1.02
  top.position.set(-1.32, 2.3, .34)
  top.rotation.z = -.05
  g.add(top)
  const canvas = new T.PlaneGeometry(1.25, .5, 24, 4), q = canvas.attributes.position
  for (let i = 0; i < q.count; i++) if (q.getY(i) < 0) q.setY(i, q.getY(i) - .07 * Math.abs(Math.sin(q.getX(i) * 9)) - .03 * Math.sin(q.getX(i) * 23))
  canvas.computeVertexNormals()
  const cloth = skin('#4d4a42', 25)
  cloth.side = T.DoubleSide
  const flap = new T.Mesh(canvas, cloth)
  flap.rotation.x = -1.15
  flap.position.set(1.55, 2.2, .24)
  flap.rotation.z = .07
  g.add(flap)
  rod(g, [-2.3, 2.03, .72], [-.35, 2.12, .72], .015, '#4a3f33')
  return { footprint: { width: 4.6, depth: 1 }, solids: [[-1.6, 1.68, 0, GOODS_DEPTH]], group: g }
}
