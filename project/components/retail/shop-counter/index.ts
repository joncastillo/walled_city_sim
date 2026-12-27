import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod } from '../../../../engine/objects'
import { reclaimed } from '../../../materials/reclaimed'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'
import { glossy } from '../../../materials/shop-reflection'
import { enamelMug } from '../../props/enamel-mug'
import { ledgers } from '../../props/ledger'

// A panelled timber shop counter with a worn linoleum top, a balance and an abacus.
// Metres. Origin at the centre of its footprint on the floor, customers at -Z. Top at y = 1.
export function shopCounter(width = 1.35, depth = .59, seed = 1) {
  const g = new T.Group(), r = random(seed * 433 + 11)
  const frame = reclaimed(seed), panel = reclaimed(seed + 1), brass = glossy({ color: '#a8894c' }, .3)
  const front = -depth / 2
  box(g, [0, .045, .015], [width - .06, .09, depth - .08], reclaimed(3))
  box(g, [0, .535, .02], [width - .05, .89, depth - .09], panel)
  // Rails and stiles stand proud of the panels.
  for (const [y, h] of [[.125, .08], [.93, .1]]) box(g, [0, y, front + .025], [width - .002, h, .022], frame)
  const bays = 3
  for (let i = 0; i <= bays; i++) box(g, [-width / 2 + .03 + i * (width - .06) / bays, .525, front + .025], [.06, .72, .02], frame)
  for (let i = 0; i < bays; i++) {
    const x = -width / 2 + .03 + (i + .5) * (width - .06) / bays, w = (width - .06) / bays - .11
    box(g, [x, .525, front + .031], [w, .6, .012], frame)
    box(g, [x, .525, front + .024], [w - .05, .55, .016], panel)
  }
  for (const s of [-1, 1]) for (const y of [.13, .52, .92]) box(g, [s * (width / 2 - .0135), y, .01], [.024, .066, depth - .05], frame)
  const lino = canvasMap(512, 256, c => {
    c.fillStyle = '#76644a'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = ['#4f3f2c66', '#a8946c55', '#3d2c1c44'][i % 3]
      c.fillRect(r() * 512, r() * 256, 1 + r() * 4, 1 + r() * 3)
    }
    const rubbed = c.createRadialGradient(250, 220, 10, 250, 220, 200)
    rubbed.addColorStop(0, '#c8b78e80')
    rubbed.addColorStop(1, '#c8b78e00')
    c.fillStyle = rubbed
    c.fillRect(0, 0, 512, 256)
  })
  const top = new T.Mesh(new RoundedBoxGeometry(width + .07, .045, depth + .07, 3, .012), new T.MeshStandardMaterial({ map: lino, roughness: .45 }))
  top.position.y = .982
  g.add(top)
  box(g, [0, .962, -depth / 2 - .034], [width + .076, .02, .006], brass)
  // Drawers on the keeper's side.
  for (const x of [-width / 3, 0, width / 3]) {
    box(g, [x, .82, depth / 2 - .02], [width / 3 - .05, .16, .022], frame)
    rod(g, [x - .04, .82, depth / 2 - .002], [x + .04, .82, depth / 2 - .002], .007, brass, 8)
  }
  abacus(g, width * .2, 1.006, -.02, seed)
  balance(g, -width * .28, 1.006, .03)
  // The keeper's account books and mug, within reach behind the balance and beads.
  const books = ledgers(3, seed + 5, .15, .2, .018)
  books.position.set(-width * .04, 1.005, .13)
  books.rotation.y = .2 - r() * .4
  const mug = enamelMug(.5)
  mug.position.set(width * .43, 1.005, .1)
  mug.rotation.y = -1.2
  g.add(books, mug)
  // A spike of paid slips.
  rod(g, [width * .1, 1.005, .17], [width * .1, 1.14, .17], .002, brass, 6)
  rod(g, [width * .1, 1.005, .17], [width * .1, 1.014, .17], .028, brass, 12)
  for (let i = 0; i < 6; i++) box(g, [width * .1, 1.022 + i * .006, .17], [.07, .0015, .09], i % 2 ? '#d9d2bc' : '#c8b89a').rotation.y = r() * 3
  return g
}

function abacus(g: T.Group, x: number, y: number, z: number, seed: number) {
  const wood = reclaimed(3), bead = glossy({ color: '#2c160c' }, .2), r = random(seed + 7)
  const w = .4, d = .17
  for (const s of [-1, 1]) {
    box(g, [x, y + .016, z + s * (d / 2 - .008)], [w, .032, .016], wood)
    box(g, [x + s * (w / 2 - .008), y + .016, z], [.016, .032, d], wood)
  }
  box(g, [x, y + .02, z - .03], [w - .02, .014, .008], wood)
  for (let i = 0; i < 11; i++) {
    const at = x - w / 2 + .04 + i * .032
    rod(g, [at, y + .018, z - d / 2 + .012], [at, y + .018, z + d / 2 - .012], .002, '#8d8570', 5)
    const moved = r() < .3
    for (const [row, offset] of [-.061, -.012, .006, .024, .042, .06].entries()) {
      const b = new T.Mesh(new T.SphereGeometry(.0125, 10, 6), bead)
      b.scale.set(1, .85, .6)
      b.position.set(at, y + .018, z + offset - (moved && row > 0 && row < 3 ? .012 : 0))
      g.add(b)
    }
  }
}

// A spring dial scale with its pan.
function balance(g: T.Group, x: number, y: number, z: number) {
  const body = aged('#3f6a58'), steel = glossy({ color: '#a9a89e' }, .45)
  const shell = new T.Mesh(new RoundedBoxGeometry(.2, .2, .14, 3, .035), body)
  shell.position.set(x, y + .1, z)
  g.add(shell)
  const dial = new T.Mesh(new T.CircleGeometry(.072, 28), new T.MeshLambertMaterial({ map: canvasMap(128, 128, c => {
    c.fillStyle = '#e6dfc8'
    c.fillRect(0, 0, 128, 128)
    c.strokeStyle = c.fillStyle = '#231b12'
    c.translate(64, 64)
    for (let i = 0; i < 40; i++) { c.rotate(Math.PI / 20); c.fillRect(-.7, -60, 1.4, i % 5 ? 6 : 12) }
    c.font = 'bold 15px Arial'
    c.textAlign = 'center'
    c.fillText('10 KG', 0, 30)
    c.fillStyle = '#a52a1c'
    c.rotate(.9)
    c.fillRect(-1.5, -48, 3, 56)
  }) }))
  dial.position.set(x, y + .1, z - .0715)
  dial.rotation.y = Math.PI
  g.add(dial)
  const rim = new T.Mesh(new T.TorusGeometry(.074, .006, 8, 32), steel)
  rim.position.set(x, y + .1, z - .071)
  g.add(rim)
  rod(g, [x, y + .19, z], [x, y + .235, z], .012, steel, 10)
  const pan = new T.Mesh(new T.LatheGeometry([[0, 0], [.09, .003], [.125, .032], [.131, .03], [.094, -.006], [0, -.008]].map(([a, b]) => new T.Vector2(a, b)), 28), steel)
  pan.position.set(x, y + .242, z)
  g.add(pan)
}
