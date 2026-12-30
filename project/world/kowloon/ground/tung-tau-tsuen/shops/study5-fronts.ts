import * as T from 'three'
import { about, tag } from '../../../../../../engine/tag'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { aged } from '../../../../../materials/oxidation'
import { foldingGate } from '../../../../../components/architecture/folding-gate'
import { louvreShutters } from '../../../../../components/architecture/louvre-shutters'
import { shopBackwall, terrazzoFloor } from '../../../../../components/architecture/shop-recess'
import { filmBag, netBag, paperBag } from '../../../../../components/household/hung-bags/bags'
import { chipped, lacquer, softBox } from '../../../../../components/household/worn-kit'
import { carton } from '../../../../../components/props/carton'
import { tin } from '../../../../../components/props/workshop-goods'
import { pastedPaper } from '../../../../../components/signs/pasted-paper'
import { bandedPost } from '../../../../../components/street/banded-post'
import { coneLamp } from '../../../../../components/street/cone-lamp'
import { hungTarp } from '../../../../../components/street/hung-tarp'
import { valance } from '../../../../../components/street/valance'
import { bayCenter, gateHalfWidth } from './plan'
import boardUrl from './art/ice-room-board.webp?url'
import muralUrl from './art/ice-room-mural.webp?url'

// The ground floor details of public/references/study-5.jpg that the road's shop bays lacked. The photograph's left
// is the east end of this road. Which bay each detail belongs to is read from its place across the photograph; the
// measured offsets are inferred. All of it stands on or in the shop fronts, clear of where Mei walks, or hangs above
// head height. The two pictures at the ice room are painted guides awaiting their P-H3-Image versions.

// Bays whose pulled-down shutter gives way to an open doorway behind a folding grille, as the photograph shows.
export const grilleBays = new Set([3, 8])

// The gate across each: its middle as an offset from the bay's middle, and its width. Bay 8's east end is taken by
// the tiled doorway, so its gate and stock stop short of it.
const gates: Record<number, { at: number, width: number, stock: number }> = {
  3: { at: -.6, width: 1.2, stock: .9 },
  8: { at: -.9, width: .72, stock: .3 },
}

export function grilleFront(g: T.Group, x: number, face: number, width: number, bay: number) {
  const { at, width: span, stock } = gates[bay]
  about(g, 'road-closed-shutter', () => {
    const rear = shopBackwall(width - .06, bay)
    rear.position.set(x, 0, face + .85)
    g.add(rear)
    box(g, [x, -.035, (face + .83) / 2], [width - .012, .07, face + .83], terrazzoFloor(width - .012, face + .83, bay + 1))
    // Stock left just inside, seen past the drawn gate.
    let y = 0
    for (const [w, h, d, seed] of [[.52, .34, .34, 1], [.46, .3, .32, 2], [.4, .26, .3, 4]]) {
      const made = carton(w, h, d, bay * 7 + seed)
      made.position.set(x + stock + (seed - 2) * .012, y + .002, face + .42)
      made.rotation.y = (seed - 2) * .09
      g.add(made)
      y += h + .014
    }
    for (const [dx, seed] of [[-.55, 5], [-.98, 6]]) {
      const made = carton(.36, .4, .3, bay * 5 + seed)
      made.position.set(x + stock + dx, .002, face + .52)
      made.rotation.y = dx * .2
      g.add(made)
    }
    // Faces the road.
    const gate = new T.Group()
    foldingGate(gate, { width: span, height: 2.36, leaves: Math.round(span / .155), seed: bay * 13 })
    gate.position.set(x + at, 0, face + .09)
    gate.rotation.y = Math.PI
    g.add(gate)
    // The head box the gate and the old shutter run in.
    box(g, [x, 2.452, face + .03], [width - .02, .05, .13], aged('#565349'))
    const words = bay === 3 ? '\u4f11\u606f\u4e00\u5929' : '\u5167\u9032\u88dd\u4fee'
    const notice = pastedPaper(.17, .5, 97 + bay, '#d8cdac', c => {
      const w = c.canvas.width, h = c.canvas.height
      c.fillStyle = '#6e1c12'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.font = 'bold ' + w * .55 + 'px "Noto Serif CJK TC", "Microsoft JhengHei", serif'
      ;[...words].forEach((t, i) => c.fillText(t, w / 2, h * (.14 + i * .24)))
    })
    notice.position.set(x + at + .12, 1.46, face + .032)
    notice.rotation.set(0, Math.PI, .04)
    g.add(notice)
  })
}

// Face of each bay's ground floor wall, west to east within a side (frontage.ts).
const faces = [.09, .01, .23, .12, .26]
const faceOf = (bay: number) => faces[bay % 5]

export function study5Fronts(g: T.Group) {
  iceRoom(g)
  about(g, 'road-shop-goods', () => { goodsBay(g) })
  about(g, 'road-front-wires', () => { pierThings(g) })
  // Torn tarpaulin and a knot of rags over the front of the bay west of the gate.
  const tarp = hungTarp({ width: 1.15, out: .3, drop: .84 })
  tarp.position.set(bayCenter(0) - .12, 2.66, faceOf(0) - .004)
  g.add(tag(tarp, 'road-front-wires'))
}

// Inferred joinery for the two painted guides. The posts run from the raised sill to the lintel
// (frontage.ts shopBay). Keep the panel faces recessed behind the rounded edges of the rails.
function iceRoomScreen(g: T.Group, x: number, face: number) {
  const z = face + .01, opening = .864, stile = .046
  const bottom = .015, top = 2.479
  const timber = lacquer('#805739', .56)
  const backing = lacquer('#916d47', .65)
  const iron = chipped('#58483b')
  for (const side of [-1, 1]) {
    const post = x + side * (opening + stile) / 2
    softBox(g, [post, (bottom + top) / 2, z], [stile, top - bottom, .048], timber, .003)
  }

  function panel(url: string, width: number, height: number, y: number) {
    const span = opening - .002
    softBox(g, [x, y, z + .003], [span, height + .002, .022], backing, .001)
    const map = new T.TextureLoader().load(url)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const paint = new T.MeshStandardMaterial({ map, roughness: .62, vertexColors: true })
    // Dirt collects along the inside edges, most heavily at the foot of the screen.
    const surface = new T.PlaneGeometry(width, height, 2, 2)
    const colors = []
    for (let row = 0; row < 3; row++) {
      const value = row === 1 ? 1 : row === 2 && y < 1 ? .74 : .9
      for (const edge of [.87, 1, .87]) colors.push(value * edge, value * edge, value * edge * .98)
    }
    surface.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const picture = new T.Mesh(surface, paint)
    picture.position.set(x, y, z - .009)
    picture.rotation.y = Math.PI
    g.add(picture)

    for (const side of [-1, 1]) {
      const rail = y + side * (height / 2 + .023)
      softBox(g, [x, rail, z], [span, .042, .04], timber, .0025)
      for (const end of [-1, 1]) {
        const nail = x + end * (opening / 2 - .018)
        rod(g, [nail, rail, z - .0205], [nail, rail, z - .023], .0045, iron, 10)
      }
    }
  }

  panel(muralUrl, .86, 1.5, .9)
  panel(boardUrl, .82, .5, 2.02)
}

// The easternmost bay is the ice room under the Coca-Cola board: a painted screen and board stand in the end of its
// mouth, a scalloped fringe hangs along its awning, and green shutters open on the wall above.
function iceRoom(g: T.Group) {
  const x = bayCenter(9), face = faceOf(9)
  // Leave the switch on the east jamb clear of the post.
  about(g, 'road-shop-counter', () => { iceRoomScreen(g, x + .81, face) })
  const fringe = valance({ width: 2.86, drop: .25 })
  // Just behind the folded drip edge of the bay's awning (frontage.ts canopy).
  fringe.position.set(x - .06, 2.52, face - .735)
  g.add(tag(fringe, 'road-awning'))
  const shutters = louvreShutters(.5, .4, 9)
  shutters.position.set(x - 1.02, 3.04, face - .006)
  shutters.rotation.y = Math.PI
  g.add(tag(shutters, 'road-walled-city-block'))
  // Two clothes poles run out beside them.
  for (const [dx, y] of [[-.52, 3.12], [-1.52, 3.0]]) {
    g.add(tag(rod(g, [x + dx, y, face], [x + dx - .05, y + .16, face - .7], .012, '#a98f56', 8), 'road-front-wires'))
    box(g, [x + dx, y, face - .012], [.05, .06, .024], aged('#4a4438'))
  }
}

// The bay behind the pole awning: bags of goods hung in its mouth from a rail on a pale steel post, and boxes and
// tins stacked beside the counter.
function goodsBay(g: T.Group) {
  const x = bayCenter(4), face = faceOf(4), z = face + .07, r = random(451)
  const post = bandedPost({ high: 2.47, radius: .022, ground: '#b9b8ae', band: '#a7a69c', seed: 8 })
  post.position.set(x + .16, 0, z + .02)
  g.add(post)
  rod(g, [x + .16, 2.34, z], [x + 1.34, 2.34, z], .011, aged('#6a6252'), 8)
  for (let i = 0; i < 9; i++) {
    const bx = x + .27 + i * .12 + (r() - .5) * .03, neck = -.06 - r() * .12, drop = .16 + r() * .18
    const made = i % 3 === 0 ? netBag(neck, r() * 6) : i % 3 === 1 ? paperBag(.07, drop, neck, r() * 6)
      : filmBag(r() < .5 ? 'pink' : r() < .5 ? 'white' : 'striped', .05 + r() * .025, drop, neck, r() * 6)
    made.position.set(bx, 2.34, z - (i % 2) * .03)
    made.rotation.y = Math.PI
    g.add(made)
  }
  // Cartons on the floor at the east end of the mouth, tins stacked on the top one.
  let y = .002
  for (const [w, h, d, seed] of [[.56, .36, .36, 21], [.5, .32, .34, 22]]) {
    const made = carton(w, h, d, seed)
    made.position.set(x + .98 + (seed % 2) * .02, y, face + .3)
    made.rotation.y = (seed - 21.5) * .14
    g.add(made)
    y += h + .012
  }
  for (const [dx, level] of [[-.16, 0], [-.04, 0], [.08, 0], [.19, 0], [-.1, 1], [.02, 1], [.13, 1], [-.04, 2]]) {
    const can = tin(.052, .11, '\u7149\u5976', 'MILK', dx < 0 ? '#b33a26' : '#c9a23a', '#f4e8c8')
    can.position.set(x + .98 + dx, y + level * .112, face + .3)
    can.rotation.y = Math.PI + dx * 3
    g.add(can)
  }
}

// Small things on the piers between the bays.
function pierThings(g: T.Group) {
  // A banded post beside the gate passage.
  const post = bandedPost()
  post.position.set(gateHalfWidth + .17, 0, faceOf(5) - .06)
  g.add(post)
  // A narrow red and white post between the two western bays, with slips pasted on the pier.
  const striped = bandedPost({ high: 2.1, radius: .018, ground: '#d9d4c4', band: '#a82c20', seed: 15 })
  const pier = bayCenter(3) - 1.51
  striped.position.set(pier - .04, 0, faceOf(3) - .05)
  g.add(striped)
  const paper = (w: number, h: number, seed: number, base: string, at: [number, number, number], tilt: number) => {
    const sheet = pastedPaper(w, h, seed, base, c => {
      const q = random(seed), W = c.canvas.width, H = c.canvas.height
      c.fillStyle = base === '#a82c20' ? '#f0d9a0' : '#3a2a1c'
      for (let line = H * .14; line < H * .88; line += H * .12) for (let u = W * .14; u < W * .82; u += W * .2) c.fillRect(u, line, W * (.08 + q() * .08), H * .035)
    })
    sheet.position.set(...at)
    sheet.rotation.set(0, Math.PI, tilt)
    g.add(sheet)
  }
  paper(.1, .2, 31, '#a82c20', [pier + .035, 1.62, faceOf(3) - .006], .05)
  // Papers and a small white enamel plate by the dark doorway beside the herbalist.
  const west = bayCenter(8) - 1.51, face = faceOf(8)
  paper(.13, .18, 33, '#d8d0b8', [west + .012, 1.58, face - .006], -.06)
  paper(.12, .15, 34, '#c9bd96', [west - .018, 1.36, face - .008], .08)
  const map = canvasMap(128, 192, c => {
    c.fillStyle = '#d9d8d0'; c.fillRect(0, 0, 128, 192)
    c.strokeStyle = '#2c4a72'; c.lineWidth = 7; c.strokeRect(9, 9, 110, 174)
    c.fillStyle = '#23344e'; c.textAlign = 'center'; c.font = 'bold 50px "Noto Serif CJK TC", serif'
    c.fillText('\u4e8c', 64, 72); c.fillText('\u6a13', 64, 136)
    c.fillStyle = '#6a3a1a'; for (const [u, v] of [[14, 16], [114, 176]]) { c.beginPath(); c.arc(u, v, 7, 0, 7); c.fill() }
  })
  const plate = new T.Mesh(new T.PlaneGeometry(.11, .165), new T.MeshStandardMaterial({ map, roughness: .28 }))
  plate.position.set(west + .005, 2.14, face - .007)
  plate.rotation.y = Math.PI
  g.add(plate)
  box(g, [west + .005, 2.14, face - .0025], [.112, .167, .004], '#565349')
  // The cone lamp on its arm between the dental window and the clinic.
  const lamp = coneLamp()
  lamp.position.set(bayCenter(6) - 1.51, 2.96, faceOf(6) - .002)
  g.add(lamp)
  // A supply wire looping to it from the wall above.
  wire(g, [[bayCenter(6) - 1.51, 2.97, faceOf(6) - .02], [bayCenter(6) - 1.4, 3.1, faceOf(6) - .03], [bayCenter(6) - 1.3, 3.3, faceOf(6) - .01]], .004, '#1f1f1b')
}
