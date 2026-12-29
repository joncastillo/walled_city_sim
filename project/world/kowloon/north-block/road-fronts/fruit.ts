import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { reclaimed } from '../../../../materials/reclaimed'
import { heap, type Produce } from '../../../../components/retail/produce'
import { priceCard } from '../../../../components/retail/price-card'
import { bananas } from '../../../../components/street/market-stall/extras'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { packedTray, paperBed } from './fruit-trays'
import { blind, board, floor, iron, lettered, steel, tone, type Kit } from './parts'

// A fruit stall under a striped blind (photo guide U04). Its name, stock and prices are invented. Needs loadProduce().

// An open slatted crate: corner posts, two boards a side with daylight between them.
function crate(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, seed: number) {
  const r = random(seed * 31 + 4), a = reclaimed(seed), b = reclaimed(seed + 1)
  const step = (w - .018) / 4
  for (let i = 0; i < 4; i++) k.box(b, x + (i - 1.5) * step, y + .00625, z, step - .005, .0115, d - .02)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.box(b, x + sx * (w / 2 - .0205), y + (h + .0125) / 2, z + sz * (d / 2 - .0205), .022, h - .0125, .022)
  }
  for (const [i, at] of [.22, .78].entries()) for (const s of [-1, 1]) {
    const tilt = (r() - .5) * .02
    k.box(i ? a : b, x, y + h * at, z + s * (d / 2 - .0045), w, h * .38, .009).rotation.z = tilt
    k.box(i ? b : a, x + s * (w / 2 - .0045), y + h * at, z, .009, h * .38, d - .019)
    for (const e of [-1, 1]) {
      const dx = e * (w / 2 - .0205)
      k.add(new T.CircleGeometry(.0045, 7), iron(), x + dx, y + h * at + dx * tilt, z + s * (d / 2 + .0004))
        .rotation.y = s < 0 ? Math.PI : 0
    }
  }
}

let rind: T.MeshStandardMaterial | undefined
// Oranges: a dimpled, pored skin with the stalk button, which the baked produce does not include.
function oranges(k: Kit, x: number, y: number, z: number, w: number, d: number, seed: number) {
  rind ??= (() => {
    const map = canvasMap(256, 128, c => {
      const r = random(515)
      c.fillStyle = '#e07c16'; c.fillRect(0, 0, 256, 128)
      for (let i = 0; i < 60; i++) { c.fillStyle = i % 3 ? 'rgba(244,160,40,.25)' : 'rgba(150,130,20,.18)'; c.beginPath(); c.arc(r() * 256, r() * 128, 5 + r() * 18, 0, 7); c.fill() }
      for (let i = 0; i < 2600; i++) { c.fillStyle = r() < .6 ? 'rgba(150,66,0,.45)' : 'rgba(255,206,110,.4)'; c.fillRect(r() * 256, r() * 128, 1.4, 1.4) }
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .6, roughness: .42 })
  })()
  const size = .078, r = random(seed), at: T.Matrix4[] = [], stalks: T.Matrix4[] = [], q = new T.Quaternion(), up = new T.Vector3(0, 1, 0)
  for (let layer = 0; layer < 3; layer++) {
    const nx = Math.floor((w - layer * size) / size), nz = Math.floor((d - layer * size) / size)
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (layer === 2 && r() < .25) continue
      const p = new T.Vector3(x + (i - (nx - 1) / 2) * size + (r() - .5) * .01, y + size * .46 + layer * size * .74, z + (j - (nz - 1) / 2) * size + (r() - .5) * .01)
      q.setFromEuler(new T.Euler((r() - .5) * 1.4, r() * 6.3, (r() - .5) * 1.4))
      const m = new T.Matrix4().compose(p, q, new T.Vector3().setScalar(.93 + r() * .12))
      at.push(m)
      stalks.push(m.clone().multiply(new T.Matrix4().makeTranslation(up.x, size * .462, up.z)))
    }
  }
  for (const [geo, material, list] of [[new T.SphereGeometry(size / 2, 18, 12).scale(1, .94, 1), rind, at], [new T.CylinderGeometry(.0055, .007, .004, 7), tone('#4c4a1c', .9), stalks]] as const) {
    const mesh = new T.InstancedMesh(geo, material, list.length)
    list.forEach((m, i) => mesh.setMatrixAt(i, m))
    k.group.add(mesh)
  }
}

// The baked fruit heaped as one mesh a material, so a full crate draws once.
function baked(k: Kit, kind: Produce, x: number, y: number, z: number, w: number, d: number, layers: number, seed: number) {
  const loose = new T.Group(), parts = new Map<T.Material, T.BufferGeometry[]>()
  heap(loose, kind, [x, y, z], [w, d], layers, random(seed))
  for (const piece of loose.children as T.Mesh[]) {
    piece.updateMatrix()
    const m = piece.material as T.Material
    parts.set(m, [...parts.get(m) ?? [], piece.geometry.applyMatrix4(piece.matrix)])
  }
  for (const [material, list] of parts) k.group.add(new T.Mesh(mergeGeometries(list), material))
}

function melon(k: Kit, x: number, y: number, z: number, radius: number, turn: number) {
  const skin = new T.MeshStandardMaterial({ roughness: .35, map: canvasMap(512, 256, c => {
    const r = random(77)
    c.fillStyle = '#4f7a34'; c.fillRect(0, 0, 512, 256)
    for (let s = 0; s < 11; s++) {
      c.fillStyle = 'rgba(14,44,16,.85)'; c.beginPath()
      for (let v = 0; v <= 256; v += 8) c.lineTo(s * 46.5 + (r() - .5) * 12, v)
      for (let v = 256; v >= 0; v -= 8) c.lineTo(s * 46.5 + 17 + (r() - .5) * 12, v)
      c.fill()
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(200,214,150,.14)'; c.fillRect(r() * 512, r() * 256, 2, 2) }
  }) })
  const m = k.add(new T.SphereGeometry(radius, 28, 18).scale(1, .9, 1), skin, x, y + radius * .88, z)
  m.rotation.set(.35, turn, .2)
}

const stock: ([Produce | 'orange', string, string])[] = [
  ['orange', '\u{65b0}\u{5947}\u{58eb}', '$1'], ['apple', '\u{860b}\u{679c}', '$1.5'], ['pear', '\u{96ea}\u{68a8}', '$2'],
  ['lychee', '\u{8354}\u{679d}', '$6'], ['lime', '\u{9752}\u{67e0}', '5\u{6beb}'], ['orange', '\u{6a59}', '3\u{500b}$2'],
]

export function fruit(k: Kit, w: number) {
  board(k, w, '#e9e4d2', '#a5231c', '\u{9806}\u{8208}\u{751f}\u{679c}', 'SHUN HING FRUIT', 21)
  blind(k, w, '#d8d2bd', '#3f6a58', '\u{65b0}\u{9bae}\u{751f}\u{679c}')
  // A two tier timber stand: the back crates raised on a shelf, the front ones on a low bench.
  const n = Math.floor((w - .85) / .55), from = -w / 2 + .34, long = n * .55, mid = from + (n - 1) * .55 / 2
  const timber = reclaimed(2), news = lettered(256, 192, '#c9c1aa', '#3a342a', Array.from({ length: 16 }, (_, i) => ['\u{672c}\u{5831}\u{8a0a}\u{4eca}\u{65e5}\u{5e02}\u{5834}\u{6d88}\u{606f}', 11, 62 + (i % 2) * 128, 14 + Math.floor(i / 2) * 23] as [string, number, number, number]), 63, undefined, .25)
  for (const [z, high] of [[.78, .2], [.4, .56]] as const) {
    k.box(timber, mid, floor + high - .016, z, long + .04, .032, .34)
    for (const s of [-1, 1]) for (const e of [-1, 1]) k.box(timber, mid + s * (long / 2 - .03), floor + (high - .032) / 2, z + e * .13, .045, high - .032, .045)
    for (const s of [-1, 1]) k.box(timber, mid + s * (long / 2 - .03), floor + high * .35, z, .025, .045, .26)
    k.box(timber, mid, floor + high * .5, z - .14, long - .06, .05, .018)
  }
  news.side = T.DoubleSide
  let at = 0
  for (const [row, [z, y]] of ([[.78, .2], [.4, .56]] as const).entries()) for (let i = 0; i < n; i++, at++) {
    const x = from + i * .55, [kind, name, price] = stock[at % stock.length], base = floor + y
    crate(k, x, base, z, .5, .17, .33, at)
    paperBed(k.group, news, x, base, z, at)
    if (kind === 'orange') oranges(k, x, base + .105, z, .45, .29, at * 7 + 1)
    else if (kind === 'pear' || kind === 'lychee') packedTray(k.group, kind, x, base + .105, z, at * 7 + row)
    else baked(k, kind, x, base + .105, z, .43, .27, 3, at * 7 + row)
    const card = priceCard(name, price, .12, .08)
    card.position.set(x + .1, base + .15, z + .1682)
    card.rotation.z = (at % 3 - 1) * .06
    k.group.add(card)
  }
  // Cartons of the next days' fruit stacked against the wall behind the stand, none quite square to the last.
  const card = (ink: string, name: string, small: string, seed: number) => lettered(256, 160, '#a9885a', ink, [[name, 50, 128, 66], [small, 22, 128, 122]], seed, c => {
    c.fillStyle = 'rgba(70,46,20,.25)'; for (let x = 0; x < 256; x += 5) c.fillRect(x, 0, 1, 160)
    c.strokeStyle = ink; c.lineWidth = 3; c.strokeRect(10, 14, 236, 132)
  }, .35)
  const prints = [card('#8e2a14', '\u{65b0}\u{5947}\u{58eb}', 'CALIFORNIA ORANGES', 81), card('#24406a', '\u{5929}\u{6d25}\u{96ea}\u{68a8}', 'TIENTSIN PEARS', 82), card('#2f5424', '\u{7f8e}\u{570b}\u{860b}\u{679c}', 'WASHINGTON APPLES', 83)]
  const tape = tone('#c2a372', .35), jig = random(17)
  for (let column = 0; column < 3; column++) {
    let y = floor
    for (let i = 0; i < 4 - column % 2; i++) {
      const high = .27 + jig() * .05, x = mid - .5 + column * .5 + (jig() - .5) * .04, turn = (jig() - .5) * .12
      k.box(prints[(column + i * 2) % 3], x, y + high / 2, .13, .46, high - .004, .22).rotation.y = turn
      k.box(tape, x, y + high - .002, .13, .06, .003, .224).rotation.y = turn
      y += high
    }
  }
  // Watermelons on sacking at the open end, one cut to show the flesh.
  const x0 = -w / 2 + .34 + n * .55 - .05
  k.box(tone('#8d7a55', 1, 4), x0 + .02, floor + .006, .8, .46, .012, .42)
  melon(k, x0 - .04, floor + .01, .76, .145, 1)
  melon(k, x0 + .09, floor + .01, .97, .12, 2.6)
  const cut = k.add(new T.SphereGeometry(.13, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), tone('#2f5424', .4), x0 - .03, floor + .39, .76)
  cut.rotation.x = Math.PI
  const flesh = new T.MeshStandardMaterial({ roughness: .3, map: canvasMap(256, 256, c => {
    const r = random(12)
    c.fillStyle = '#dfe4bd'; c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#d2362c'; c.beginPath(); c.arc(128, 128, 108, 0, 7); c.fill()
    for (let i = 0; i < 700; i++) { c.fillStyle = 'rgba(255,170,150,.25)'; c.fillRect(30 + r() * 196, 30 + r() * 196, 3, 3) }
    c.fillStyle = '#1c100a'
    for (let i = 0; i < 46; i++) { const a = r() * 6.3, d = 34 + r() * 56; c.beginPath(); c.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 3, 5, a, 0, 7); c.fill() }
  }) })
  k.add(new T.CircleGeometry(.129, 28), flesh, x0 - .03, floor + .391, .76).rotation.x = -Math.PI / 2
  // Sugar cane stood in the corner against the wall, tied round with straw string.
  const cane = tone('#5b3550', .45, 3), knot = tone('#b49a6a', .8)
  for (let i = 0; i < 9; i++) {
    const x = -w / 2 + .07 + (i % 3) * .042, z = .12 + Math.floor(i / 3) * .042, lean = (i % 4 - 1.5) * .012
    k.tube(cane, x + lean, floor + .83, z, .017, .019, 1.66).rotation.z = -lean * .6
    for (let y = .14; y < 1.6; y += .19) k.tube(knot, x + lean * 2 * y / 1.66, floor + y + (i % 3) * .03, z, .021, .021, .012)
  }
  for (const y of [.5, 1.25]) k.add(new T.TorusGeometry(.078, .006, 5, 24).rotateX(Math.PI / 2), knot, -w / 2 + .112, floor + y, .162)
  // Bananas and a pan scale hung from the blind's front rail, clear of the keeper.
  for (const [i, x] of [-w / 2 + .42, -w / 2 + .78].entries()) {
    k.group.add(bananas(x, 2.0 - i * .04, 1.37, 3 + i * 5))
  }
  const sx = -.1, sz = 1.37
  k.box(iron(), sx, 1.94, sz, .006, .14, .006)
  k.tube(tone('#d9d4c0', .5), sx, 1.82, sz, .085, .085, .04).rotation.x = Math.PI / 2
  const face = lettered(128, 128, '#ece7d4', '#22201a', [['\u{65a4}', 26, 64, 92], ['0', 16, 64, 20], ['5', 16, 108, 64], ['10', 16, 64, 114], ['15', 16, 20, 64]], 66, c => { c.strokeStyle = '#8c2418'; c.lineWidth = 4; c.beginPath(); c.moveTo(64, 64); c.lineTo(88, 40); c.stroke() }, .15)
  k.add(new T.CircleGeometry(.072, 32), face, sx, 1.82, sz + .022)
  k.add(new T.TorusGeometry(.078, .008, 8, 32), steel(), sx, 1.82, sz + .021)
  const pan = tone('#a8aaa2', .3)
  for (const a of [.5, 2.6, 4.7]) wire(k.group, [[sx, 1.73, sz], [sx + Math.cos(a) * .11, 1.56, sz + Math.sin(a) * .11]], .0025, pan)
  k.add(new T.LatheGeometry([[0, 0], [.08, .006], [.12, .04], [.126, .042]].map(([r, y]) => new T.Vector2(r, y)), 28), pan, sx, 1.525, sz)
  // Peel, stalks and a squashed lime dropped round the stand.
  const r = random(91)
  for (let i = 0; i < 34; i++) {
    const bit = k.add(new T.IcosahedronGeometry(.012 + r() * .022, 0).scale(1, .18, .5 + r()), tone(['#c8701a', '#58662a', '#8a7a4a', '#d9cfae'][i % 4], .8), from - .2 + r() * (long + .2), floor + .004, .98 + r() * .2)
    bit.rotation.y = r() * 6
  }
  for (const [x, z, a, b] of [[mid, .62, long + .3, .9], [x0 + .03, .86, .6, .6]] as const) {
    const shade = contactShadow(a, b, floor + .003)
    shade.position.x = x; shade.position.z = z
    k.group.add(shade)
  }
}
