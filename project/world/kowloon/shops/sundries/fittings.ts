import { paintedMap } from '../../../../materials/painted'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod } from '../../../../../engine/objects'
import { good, type Good } from '../../../../components/retail/goods'
import { canLabel, canMetal } from '../../../../components/retail/goods/can'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { bikeSteel, tealPaint } from '../../../../materials/shop-metal'
import { stockLabels } from '../shared/stock'

// A framed and panelled timber counter. Origin on the floor at the middle; the top is at 0.97 m.
export function panelCounter(width: number, depth: number) {
  const g = new T.Group(), body = reclaimed(1), trim = reclaimed(3)
  // Green marbled laminate, browned at the edges, on the working top.
  const top = new T.MeshStandardMaterial({ map: paintedMap('marblelam', 'color'), color: '#c4cabc', roughness: .3 })
  box(g, [0, .055, 0], [width - .19, .11, depth - .18], reclaimed(2))
  box(g, [0, .5, 0], [width - .1, .79, depth - .1], body)
  const faces: [number, number, number][] = [[0, width - .06, depth / 2 - .045], [Math.PI, width - .06, depth / 2 - .045],
    [Math.PI / 2, depth - .06, width / 2 - .045], [-Math.PI / 2, depth - .06, width / 2 - .045]]
  for (const [turn, span, out] of faces) {
    const face = new T.Group()
    face.rotation.y = turn
    g.add(face)
    for (const y of [.142, .862]) box(face, [0, y, out], [span, .07, .026], trim)
    const bays = Math.max(1, Math.round(span / .55)), bay = span / bays
    for (let i = 0; i <= bays; i++) {
      const x = T.MathUtils.clamp(-span / 2 + i * bay, -span / 2 + .032, span / 2 - .032)
      box(face, [x, .502, out], [.064, .65, .024], trim)
    }
    // Raised panels inside each frame.
    for (let i = 0; i < bays; i++) {
      const panel = new T.Mesh(new RoundedBoxGeometry(bay - .14, .54, .018, 2, .007), body)
      panel.position.set(-span / 2 + (i + .5) * bay, .502, out - .002)
      face.add(panel)
    }
  }
  const slab = new T.Mesh(new RoundedBoxGeometry(width, .07, depth, 3, .014), top)
  slab.position.y = .935
  g.add(slab)
  return g
}

// A spring dial scale with a steel pan. Origin on the counter, dial towards -Z.
export function dialScale() {
  const g = new T.Group(), paint = tealPaint('#cfd8c8'), steel = bikeSteel(), dark = aged('#2f332e')
  const base = new T.Mesh(new RoundedBoxGeometry(.25, .075, .2, 4, .026), paint)
  base.position.y = .048
  g.add(base)
  for (const x of [-.095, .095]) for (const z of [-.072, .072]) rod(g, [x, 0, z], [x, .014, z], .017, dark, 12)
  const neck = new T.Mesh(new T.LatheGeometry([[.075, 0], [.05, .02], [.04, .07], [.047, .1]].map(([x, y]) => new T.Vector2(x, y)), 24), paint)
  neck.position.y = .08
  g.add(neck)
  rod(g, [0, .195, -.042], [0, .195, .042], .086, paint, 40)
  const face = canvasMap(256, 256, c => {
    c.fillStyle = '#e8e0c6'
    c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill()
    c.translate(128, 128)
    c.fillStyle = c.strokeStyle = '#1d1b16'
    c.font = 'bold 19px serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < 100; i++) {
      const a = i / 100 * Math.PI * 2 - Math.PI / 2, long = i % 10 === 0 ? 17 : i % 5 === 0 ? 12 : 7
      c.lineWidth = i % 10 === 0 ? 3 : 1.4
      c.beginPath(); c.moveTo(Math.cos(a) * 114, Math.sin(a) * 114); c.lineTo(Math.cos(a) * (114 - long), Math.sin(a) * (114 - long)); c.stroke()
      if (i % 10 === 0) c.fillText(String(i / 10), Math.cos(a) * 83, Math.sin(a) * 83)
    }
    c.fillStyle = '#8c2a1e'
    c.font = 'bold 24px "KaiTi",serif'
    c.fillText('\u{516c}\u{65a4}', 0, 40)
    c.font = '14px serif'
    c.fillText('10 KG', 0, -40)
    c.strokeStyle = '#8c2a1e'
    c.lineWidth = 4
    c.beginPath(); c.moveTo(-12, 9); c.lineTo(56, -42); c.stroke()
    c.fillStyle = '#3a352a'
    c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill()
  })
  const dial = new T.Mesh(new T.CircleGeometry(.076, 40), new T.MeshStandardMaterial({ map: face, roughness: .5 }))
  dial.position.set(0, .195, -.0435)
  dial.rotation.y = Math.PI
  g.add(dial)
  const bezel = new T.Mesh(new T.TorusGeometry(.08, .007, 10, 48), steel)
  bezel.position.set(0, .195, -.046)
  g.add(bezel)
  const glass = new T.Mesh(new T.CircleGeometry(.076, 40), new T.MeshPhongMaterial({ color: '#ffffff', transparent: true, opacity: .07, depthWrite: false, shininess: 120 }))
  glass.position.set(0, .195, -.049)
  glass.rotation.y = Math.PI
  g.add(glass)
  rod(g, [0, .275, 0], [0, .318, 0], .012, steel, 12)
  const pan = new T.Mesh(new T.LatheGeometry([[0, 0], [.1, .002], [.135, .016], [.156, .042], [.163, .044], [.158, .048], [.132, .024], [.098, .009], [0, .007]]
    .map(([x, y]) => new T.Vector2(x, y)), 48), new T.MeshStandardMaterial({ map: paintedMap('wornbrass', 'color'), roughness: .34, metalness: .7, side: T.DoubleSide }))
  pan.position.y = .316
  g.add(pan)
  return g
}

// Shelving on uprights and brackets, crowded with printed cartons, packets, tins and bottles.
export function stockedShelves(g: T.Group, center: number, back: number) {
  const wood = reclaimed(3), dark = reclaimed(2), r = random(73)
  const labels = stockLabels()
  const lids = [aged('#b98b3e'), aged('#8e3a28'), aged('#526758')]
  for (const x of [center - 1.45, center, center + 1.45]) box(g, [x, 1.18, back - .035], [.05, 2.2, .045], dark)
  for (const y of [.76, 1.12, 1.56, 2.01]) {
    box(g, [center, y, back - .13], [2.9, .045, .26], wood)
    box(g, [center, y + .012, back - .262], [2.9, .03, .014], dark)
    for (const x of [center - 1.43, center - .02, center + 1.43]) rod(g, [x, y - .15, back - .05], [x, y - .025, back - .22], .012, dark, 8)
    let x = center - 1.38
    while (x < center + 1.36) {
      const pick = r(), kind = Math.floor(r() * 6), z = back - .15 + (r() - .5) * .03, turn = Math.PI + (r() - .5) * .3
      const base = y + .023, group = 1 + Math.floor(r() * 3)
      // Goods stand in short runs of the same line, as a shopkeeper stacks them.
      let shape: Good, size: [number, number, number], finish = {}, width: number
      if (pick < .3) { shape = 'carton'; size = [1, .75 + r() * .45, .8]; finish = { Print: labels[kind] }; width = .105 }
      else if (pick < .5) { shape = 'packet'; size = [1, .8 + r() * .35, 1]; finish = { Print: labels[kind] }; width = .11 }
      else if (pick < .68) { shape = 'tin'; size = [.85, .7 + r() * .4, .85]; finish = { Print: labels[kind], Trim: lids[kind % 3] }; width = .115 }
      else if (pick < .88) { const variant = 1 + Math.floor(r() * 3); shape = 'can'; size = [1.15, .9 + r() * .3, 1.15]; finish = { Print: canLabel(kind, variant), Metal: canMetal(variant) }; width = .09 }
      else { shape = 'jar'; size = [1, .85 + r() * .25, 1]; finish = { Cap: lids[kind % 3] }; width = .12 }
      for (let i = 0; i < group && x + width / 2 < center + 1.4; i++) {
        good(g, shape, [x, base, z + (r() - .5) * .012], turn + (r() - .5) * .16, finish, size)
        x += width
      }
      x += .012 + r() * .05
    }
  }
}
