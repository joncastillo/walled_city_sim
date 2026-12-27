import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { hoodTin, shadeEnamel } from './kam-kee-finish'

// Years over the roasting smoke: soot under the hood, grease runs, rust from the studs and paint lifted at the foot.
export function boardGrime(g: T.Group, x: number, y: number, z: number, out: number, w: number, h: number) {
  const r = random(1989)
  const map = canvasMap(1024, 248, c => {
    const soot = c.createLinearGradient(0, 0, 0, 248)
    soot.addColorStop(0, 'rgba(14,9,5,.85)'); soot.addColorStop(.34, 'rgba(14,9,5,.22)')
    soot.addColorStop(.72, 'rgba(30,20,10,.1)'); soot.addColorStop(1, 'rgba(34,22,10,.62)')
    c.fillStyle = soot; c.fillRect(0, 0, 1024, 248)
    for (let i = 0; i < 60; i++) {
      const px = r() * 1024, py = r() * 248, s = 20 + r() * 70, cloud = c.createRadialGradient(px, py, 0, px, py, s)
      cloud.addColorStop(0, 'rgba(34,20,8,' + (.1 + r() * .22) + ')'); cloud.addColorStop(1, 'rgba(34,20,8,0)')
      c.fillStyle = cloud; c.fillRect(px - s, py - s, s * 2, s * 2)
    }
    // Rain and grease running down from the hood.
    for (let i = 0; i < 46; i++) {
      const px = r() * 1024, len = 30 + r() ** 2 * 190
      const run = c.createLinearGradient(0, 0, 0, len)
      run.addColorStop(0, 'rgba(24,14,6,' + (.2 + r() * .3) + ')'); run.addColorStop(1, 'rgba(24,14,6,0)')
      c.fillStyle = run; c.fillRect(px, 0, 1.5 + r() * 4, len)
    }
    // Rust bleeding from the four studs and the hanger straps.
    for (const px of [8, 80, 944, 1016]) for (let i = 0; i < 7; i++) {
      const len = 40 + r() * 150, run = c.createLinearGradient(0, 0, 0, len)
      run.addColorStop(0, 'rgba(122,62,20,.6)'); run.addColorStop(1, 'rgba(122,62,20,0)')
      c.fillStyle = run; c.fillRect(px + (r() - .5) * 18, 0, 1 + r() * 3, len)
    }
    // Lacquer flaked to bare wood along the bottom and at the ends.
    for (let i = 0; i < 170; i++) {
      const end = i % 5 === 0
      const px = end ? (r() < .5 ? r() * 26 : 1024 - r() * 26) : r() * 1024, py = end ? r() * 248 : 248 - r() ** 3 * 22
      const s = 1 + r() ** 2 * 5
      c.fillStyle = r() < .7 ? 'rgba(92,64,42,.9)' : 'rgba(196,170,128,.75)'
      c.beginPath()
      for (let k = 0; k < 6; k++) c.lineTo(px + Math.cos(k) * s * (.5 + r()), py + Math.sin(k) * s * (.3 + r() * .6))
      c.fill()
    }
    // Fly specks and dust.
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < .8 ? 'rgba(12,8,4,.5)' : 'rgba(220,205,170,.25)'
      c.fillRect(r() * 1024, r() * 248, 1 + r(), 1 + r())
    }
  })
  const shape = new T.PlaneGeometry(w, h), skin = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .7 })
  // The street face and the shop face, each the other's mirror.
  for (const s of [-1, 1]) {
    const film = new T.Mesh(shape, skin)
    film.position.set(x, y, z + s * out)
    film.rotation.y = s < 0 ? Math.PI : 0
    g.add(film)
  }
}

// The hood's cross section, as [across the board, above the frame's top]: hemmed drip edges and a rolled ridge.
const fold: [number, number][] = [[-.086, .006], [-.093, .001], [-.095, .006], [-.091, .01], [-.05, .022], [-.012, .033],
  [-.007, .039], [0, .042], [.007, .039], [.012, .033], [.05, .022], [.091, .01], [.095, .006], [.093, .001], [.086, .006]]
// Where the two hangers come up through the hood, either side of the board's middle.
const hung = .8

// One length of folded sheet from x = from to x = to, taking the fold from point `first` up to point `last`.
function folded(from: number, to: number, first: number, last: number) {
  const position: number[] = [], uv: number[] = [], index: number[] = []
  fold.slice(first, last).forEach(([z, y], i) => {
    for (const x of [from, to]) {
      position.push(x, y, z)
      uv.push(x / 2.1 + .5, (first + i) / (fold.length - 1))
    }
    if (i) {
      const a = i * 2 - 2
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  })
  const made = new T.BufferGeometry()
  made.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  made.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  made.setIndex(index)
  made.computeVertexNormals()
  return made
}

// A galvanised rain hood on a timber batten, and a threaded hanger from the frame to each cantilever bar, with a
// stay from each bar back to the wall.
export function ironwork(g: T.Group, x: number, y: number, z: number, w: number, h: number, unseen: T.Material) {
  // The frame's top stands .041 over the painted face.
  const top = y + h / 2 + .041, end = w / 2 + .09, gap = .017
  const tin = hoodTin(), iron = aged('#3f3a33'), rust = aged('#6b4a32')
  // The lane's baked light counts the two old flat slopes, so they stay, unseen.
  for (const s of [-1, 1]) box(g, [x, y + h / 2 + .059, z + s * .042], [w + .18, .007, .1], unseen).rotation.x = s * .3
  const add = (geometry: T.BufferGeometry) => {
    const piece = new T.Mesh(geometry, tin)
    piece.position.set(x, top, z)
    g.add(piece)
  }
  // Two sheets meet under the ridge roll, leaving room along the middle for the hangers to come through.
  add(folded(-end, end, 0, 7))
  add(folded(-end, end, 8, fold.length))
  for (const [from, to] of [[-end, -hung - gap], [-hung + gap, hung - gap], [hung + gap, end]]) {
    add(folded(from, to, 6, 9))
    rod(g, [x + Math.max(from, -w / 2), top + .0135, z], [x + Math.min(to, w / 2), top + .0135, z], .013, reclaimed(1), 10)
  }
  // Standing seams where the sheets lap, following the fold.
  for (const at of [-.34, .31]) wire(g, fold.slice(3, -3).map(([fz, fy]) => [x + at, top + fy + .002, z + fz] as [number, number, number]), .0028, tin)
  const bar = 3.05, wall = z + .97
  for (const s of [-1, 1]) {
    const at = x + s * hung
    rod(g, [at, top, z], [at, bar - .0167, z], .0065, iron, 10)
    // A bent strap saddles the bar, and covers the break in the ridge roll.
    for (const t of [-1, 1]) box(g, [at + t * .0148, bar, z], [.004, .0334, .03], iron)
    for (const t of [-1, 1]) box(g, [at, bar + t * .0147, z], [.0254, .004, .028], iron)
    rod(g, [at, bar + .016, z + .07], [at, bar + .42, wall], .008, iron, 8)
    box(g, [at, bar + .42, wall], [.07, .11, .015], rust)
    box(g, [at, bar, wall], [.07, .09, .015], rust)
  }
}

// Two enamel shades on bent conduit, held high enough that a walker still reads the whole board.
export function goosenecks(g: T.Group, x: number, top: number, z: number, bulb: T.Material) {
  const outside = shadeEnamel(T.BackSide)
  const inside = new T.MeshStandardMaterial({ color: '#d8d2bc', roughness: .4, emissive: '#6a5530' })
  const profile = [[.018, .052], [.03, .044], [.05, .022], [.085, 0]].map(([a, b]) => new T.Vector2(a, b))
  const shade = new T.LatheGeometry(profile, 32)
  const conduit = aged('#3a3831')
  for (const s of [-1, 1]) {
    const at = x + s * .5, rim = top + .17
    // The conduit screws into a flange on the hood's ridge.
    rod(g, [at, top + .0834, z], [at, top + .09, z], .022, conduit, 16)
    wire(g, [[at, top + .084, z], [at, top + .28, z - .03], [at, top + .37, z - .15], [at, top + .34, z - .28], [at, rim + .079, z - .322]], .009, conduit)
    const hood = new T.Group()
    hood.position.set(at, rim, z - .29)
    hood.rotation.x = -.38
    g.add(hood)
    for (const material of [outside, inside]) hood.add(new T.Mesh(shade, material))
    const lip = new T.Mesh(new T.TorusGeometry(.085, .0045, 8, 36), outside.clone())
    lip.material.side = T.FrontSide
    lip.rotation.x = Math.PI / 2
    hood.add(lip)
    rod(hood, [0, .05, 0], [0, .085, 0], .02, conduit, 12)
    const glass = new T.Mesh(new T.SphereGeometry(.026, 14, 10), bulb)
    glass.position.y = .008
    hood.add(glass)
  }
  // The flex runs over the hood from lamp to lamp and back to the shop front, sagging between clips.
  wire(g, [[x - .5, top + .0885, z], [x, top + .08, z + .012], [x + .5, top + .0885, z], [x + .74, top + .075, z + .06],
    [x + .84, top + .06, z + .2], [x + .835, 3.03, z + .55], [x + .83, 3.09, z + .97]], .0045, '#1b1916')
}
