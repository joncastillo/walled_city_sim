import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { reclaimed } from '../../../materials/reclaimed'
import { canvasMap } from '../../../materials/canvas-map'
import { heap, type Produce } from '../../retail/produce'
import { good, type Good } from '../../retail/goods'
import { paperLabel, type Label } from '../../retail/goods/labels'

// Stall wares. Metres, origin at the centre of the tray's underside, customers at -Z.

// A price card pushed into the goods on a split bamboo stick.
function card(g: T.Group, text: string, price: string, x: number, y: number, z: number, lean: number) {
  const map = canvasMap(192, 128, c => {
    c.fillStyle = '#d8c79c'
    c.fillRect(0, 0, 192, 128)
    c.textAlign = 'center'
    c.fillStyle = '#21170f'
    c.font = 'bold 42px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText(text, 96, 52)
    c.fillStyle = '#9c2416'
    c.font = 'bold 48px "KaiTi",Georgia,serif'
    c.fillText(price, 96, 108)
    c.fillStyle = '#5a432022'
    for (let i = 0; i < 90; i++) c.fillRect((i * 67) % 189, (i * 41) % 125, 2 + i % 5, 2 + i % 3)
  })
  const sign = new T.Group()
  sign.position.set(x, y, z)
  sign.rotation.set(-.12, 0, lean)
  rod(sign, [0, -.09, .004], [0, .05, .004], .003, '#a08750', 5)
  const face = new T.Mesh(new T.PlaneGeometry(.132, .088), new T.MeshLambertMaterial({ map, side: T.DoubleSide }))
  face.position.y = .055
  face.rotation.y = Math.PI
  sign.add(face)
  g.add(sign)
}

// A shallow slatted tray lined with newsprint and heaped with fruit or roots.
export function produceTray(kind: Produce, name: string, price: string, seed: number) {
  const g = new T.Group(), r = random(seed * 331 + 7), w = .37, d = .41
  for (let i = 0; i < 4; i++) box(g, [-w / 2 + (i + .5) * w / 4, .006, 0], [w / 4 - .006, .012, d], reclaimed(seed + i))
  for (const s of [-1, 1]) for (const y of [.031, .074]) {
    box(g, [0, y, s * (d / 2 - .006)], [w, .032, .012], reclaimed(seed + 1))
    box(g, [s * (w / 2 - .006), y, 0], [.012, .032, d - .024], reclaimed(seed + 2))
  }
  for (const x of [-1, 1]) for (const z of [-1, 1])
    box(g, [x * (w / 2 - .022), .048, z * (d / 2 - .022)], [.02, .09, .02], reclaimed(seed))
  const news = new T.MeshLambertMaterial({ map: canvasMap(256, 256, c => {
    c.fillStyle = '#c4bba4'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#2d2922'
    for (let y = 8; y < 256; y += 7) for (let x = 6; x < 250; x += 6)
      if (r() < .82) c.fillRect(x, y, 4, x % 66 < 6 ? 0 : 2 + (y < 30 ? 4 : 0))
    c.fillStyle = '#8a6a3040'
    for (let i = 0; i < 20; i++) c.fillRect(r() * 256, r() * 256, 10 + r() * 30, 8 + r() * 30)
  }) })
  box(g, [0, .016, 0], [w - .03, .006, d - .03], news)
  heap(g, kind, [0, .019, 0], [w - .045, d - .045], 3, r, kind === 'pear' || kind === 'potato' ? .74 : 1)
  card(g, name, price, (r() - .5) * .15, .12, .08, (r() - .5) * .14)
  return g
}

// A wooden carrier of labelled bottles or jars in rows, the back row raised on a block.
export function bottleTray(kind: Good, label: Label, price: string, seed: number) {
  const g = new T.Group(), r = random(seed * 577 + 13), w = .37, d = .41
  box(g, [0, .007, 0], [w, .014, d], reclaimed(seed))
  for (const s of [-1, 1]) {
    box(g, [0, .05, s * (d / 2 - .006)], [w, .034, .012], reclaimed(seed + 1))
    box(g, [s * (w / 2 - .007), .046, 0], [.014, .075, d - .024], reclaimed(seed + 2))
  }
  box(g, [0, .034, .09], [w - .03, .04, .17], reclaimed(seed + 3))
  const print = paperLabel(label, seed)
  const across = kind === 'jar' ? 3 : 4, rows = [[-.13, .014], [-.035, .014], [.065, .054], [.145, .054]]
  for (const [j, [z, y]] of rows.entries()) {
    if (kind === 'jar' && j % 2) continue
    for (let i = 0; i < across; i++) {
      if (r() < .09) continue
      const x = (i - (across - 1) / 2) * (w - .05) / across + (r() - .5) * .008
      good(g, kind, [x, y, z + (kind === 'jar' ? .03 : 0)], Math.PI + (r() - .5) * .7, { Print: print },
        kind === 'jar' ? [.72, .8, .72] : [.92, .86 + r() * .08, .92])
    }
  }
  card(g, label.name, price, (r() - .5) * .2, .1, -d / 2 - .012, (r() - .5) * .12)
  // Straw packed between the rows, and an opener on a string at one corner.
  for (let i = 0; i < 70; i++) {
    const x = (r() - .5) * (w - .06), z = [-.083, .015, -.175][i % 3] + (r() - .5) * .03, a = r() * 3
    rod(g, [x, .017 + r() * .012, z], [x + Math.cos(a) * .05, .019 + r() * .02, z + Math.sin(a) * .02], .0012, i % 2 ? '#c9ad66' : '#a88c4a', 4)
  }
  const steel = '#8d8a80', ox = w / 2 + .004
  wire(g, [[ox, .08, -.14], [ox + .012, .045, -.155], [ox + .008, .02, -.175]], .0016, '#c9b98c')
  rod(g, [ox + .008, .022, -.175], [ox + .01, .018, -.215], .005, steel, 6)
  const loop = new T.Mesh(new T.TorusGeometry(.012, .0032, 5, 14), new T.MeshStandardMaterial({ color: steel, metalness: .8, roughness: .4 }))
  loop.rotation.x = Math.PI / 2
  loop.position.set(ox + .01, .018, -.228)
  g.add(loop)
  return g
}
