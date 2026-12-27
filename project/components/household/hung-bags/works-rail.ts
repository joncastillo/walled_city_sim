// The dumpling works' rail: a sawn lath nailed to the wall, bent wire nails, the cooks' bags and a paper parcel hung
// from them, and twine left tied on the spare nails. Flour, hand grime and rust from the trade. Inferred.
// Back on z = 0 facing +z, floor at y = 0, like the other wall racks.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'
import { rod, wire, random, type XYZ } from '../../../../engine/objects'
import { contactShadow } from '../../vehicles/contact-shadow'
import { plain } from '../worn-kit'
import { filmBag, netBag } from './bags'

const long = .9, high = .046, thick = .022, rail = 1.86
// The face of the lath, a little proud of the wall.
const face = .002 + thick

let made: ReturnType<typeof materials> | undefined
function materials() {
  // The lath's face, drawn to its own proportions so the grain runs along it.
  const lath = canvasMap(1024, 64, c => {
    const r = random(83)
    c.fillStyle = '#80603c'
    c.fillRect(0, 0, 1024, 64)
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = i % 4 ? `rgba(46,28,12,${.12 + r() * .3})` : `rgba(226,196,142,${.1 + r() * .2})`
      c.lineWidth = .6 + r() * 2
      const y = r() * 64
      c.beginPath()
      c.moveTo(0, y)
      c.bezierCurveTo(340, y + r() * 8 - 4, 680, y + r() * 8 - 4, 1024, y + r() * 6 - 3)
      c.stroke()
    }
    // Saw marks across the grain.
    c.fillStyle = 'rgba(40,24,10,.1)'
    for (let x = 0; x < 1024; x += 9 + r() * 8) c.fillRect(x, 0, 1.5, 64)
    // Dark where hands reach past the nails, pale where flour has lodged along the top.
    for (let i = 0; i < 6; i++) {
      const x = 90 + i * 169, g = c.createRadialGradient(x, 40, 0, x, 40, 55)
      g.addColorStop(0, 'rgba(34,20,8,.5)')
      g.addColorStop(1, 'rgba(34,20,8,0)')
      c.fillStyle = g
      c.fillRect(x - 55, 0, 110, 64)
    }
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = `rgba(232,224,202,${r() * .5})`
      c.fillRect(r() * 1024, r() * r() * r() * 64, 1 + r() * 2, 1 + r() * 2)
    }
  })
  // Marks on the paint: rust run down from a nail, and the scuff where bags swing against the wall.
  const rust = canvasMap(64, 256, c => {
    const r = random(29)
    for (let i = 0; i < 160; i++) {
      const down = r() * r() * 240
      c.fillStyle = `rgba(112,58,22,${.3 * (1 - down / 250)})`
      c.fillRect(32 + (r() - .5) * (8 + down * .08), 6 + down, 1 + r() * 3, 4 + r() * 16)
    }
  })
  const scuff = canvasMap(512, 256, c => {
    const r = random(47)
    for (let i = 0; i < 520; i++) {
      const x = 256 + (r() - .5) * 470, y = 128 + (r() - .5) * r() * 220
      c.strokeStyle = `rgba(66,52,34,${r() * .14})`
      c.lineWidth = 1 + r() * 4
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + (r() - .5) * 20, y + 8, x + (r() - .5) * 26, y + 4 + r() * 22)
      c.stroke()
    }
  })
  // Coarse brown wrapping paper, creased and spotted with grease.
  const kraft = canvasMap(256, 256, c => {
    const r = random(53)
    c.fillStyle = '#a2845a'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = r() < .5 ? `rgba(70,46,22,${r() * .2})` : `rgba(232,210,166,${r() * .22})`
      c.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1)
    }
    for (let i = 0; i < 26; i++) {
      c.strokeStyle = i % 2 ? 'rgba(240,222,180,.3)' : 'rgba(62,40,18,.3)'
      c.lineWidth = .7 + r() * 1.6
      let x = r() * 256, y = r() * 256
      c.beginPath()
      c.moveTo(x, y)
      for (let k = 0; k < 3; k++) c.lineTo(x += (r() - .5) * 60, y += (r() - .5) * 60)
      c.stroke()
    }
    for (const [x, y, far] of [[70, 190, 34], [180, 90, 18]]) {
      const g = c.createRadialGradient(x, y, 0, x, y, far)
      g.addColorStop(0, 'rgba(70,42,12,.38)')
      g.addColorStop(1, 'rgba(70,42,12,0)')
      c.fillStyle = g
      c.fillRect(x - far, y - far, far * 2, far * 2)
    }
  })
  const mark = (map: T.Texture) => new T.MeshStandardMaterial({ map, roughness: .92, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  return {
    lath: new T.MeshStandardMaterial({ map: lath, bumpMap: lath, bumpScale: .7, roughness: .74 }),
    rust: mark(rust), scuff: mark(scuff),
    kraft: new T.MeshStandardMaterial({ map: kraft, bumpMap: kraft, bumpScale: .8, roughness: .9 }),
    iron: new T.MeshStandardMaterial({ color: '#4a4138', roughness: .48, metalness: .65 }),
    head: new T.MeshStandardMaterial({ color: '#6a3c1e', roughness: .7, metalness: .45 }),
  }
}

// A flat mark on the wall, centred at x, y.
function decal(g: T.Object3D, material: T.Material, wide: number, tall: number, x: number, y: number) {
  const m = new T.Mesh(new T.PlaneGeometry(wide, tall), material)
  m.position.set(x, y, .0015)
  m.userData.excludeFromBake = true
  g.add(m)
}
// The soft shade a hung thing throws on the wall.
function shade(g: T.Object3D, wide: number, tall: number, x: number, y: number) {
  const m = contactShadow(wide, tall)
  m.rotation.x = 0
  m.position.set(x, y, .003)
  g.add(m)
}

// A wire nail driven through the lath and tipped up, so a loop cannot slide off.
function nail(g: T.Object3D, x: number, y: number) {
  const { iron, head } = kit()
  rod(g, [x, y - .002, face - .004], [x, y + .007, .044], .0026, iron, 6)
  rod(g, [x, y + .0065, .0425], [x, y + .0078, .0458], .0056, head, 10)
}
const kit = () => made ??= materials()

// Twine knotted round a nail, its two ends hanging down over the lath to lie against the wall.
function looseTwine(g: T.Object3D, x: number, y: number, seed: number, ends: number, drop: number) {
  const r = random(seed), twine = plain('#a99168', .96)
  const loop = new T.Mesh(new T.TorusGeometry(.0055, .0022, 6, 14), twine)
  loop.position.set(x, y + .003, .036)
  g.add(loop)
  const knot = new T.Mesh(new T.SphereGeometry(.0052, 8, 6).scale(1.2, .9, 1), twine)
  knot.position.set(x, y - .004, .036)
  g.add(knot)
  for (let i = 0; i < ends; i++) {
    const side = (i % 2 ? 1 : -1) * (.004 + r() * .022), fall = drop * (.55 + r() * .45), sway = (r() - .5) * .024
    // Out over the lower edge of the lath, then back toward the paint.
    const tip: XYZ = [x + side + sway, y - fall, .006 + r() * .006]
    wire(g, [[x, y - .004, .036], [x + side * .5, y - .032, face + .006], [x + side * .9, y - fall * .5, .014], tip], .0017, twine)
    // The end has come unlaid.
    for (let k = -1; k <= 1; k++) wire(g, [tip, [tip[0] + k * .005 + sway * .2, tip[1] - .012 - r() * .008, tip[2]]], .0006, twine)
  }
}

// A paper parcel tied crosswise with string and hung by a loop of the same from the nail at its origin.
function parcel(seed: number) {
  const g = new T.Group(), r = random(seed), wide = .13, tall = .095, deep = .062, neck = -.085
  const z = .03 + deep / 2, y = neck - tall / 2, twine = plain('#8f7a54', .96)
  const shape = new RoundedBoxGeometry(wide, tall, deep, 6, .012), at = shape.attributes.position
  // How far the wrap bulges or sags at a point: the string bites where it crosses.
  const bite = (v: number) => Math.min(1, Math.abs(v) / .014)
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i)
    const full = .9 + .1 * Math.min(bite(px), bite(py))
    const crease = .0018 * Math.sin(px * 140 + py * 60) + .0012 * Math.sin(py * 190 - pz * 110)
    at.setXYZ(i, px + crease, py + crease, pz * full + crease)
  }
  shape.computeVertexNormals()
  const wrap = new T.Mesh(shape, kit().kraft)
  wrap.position.set(0, y, z)
  g.add(wrap)
  const front = z + deep * .46, back = z - deep * .46, w = wide / 2 + .001, h = tall / 2 + .001
  wire(g, [[0, neck + .002, z], [0, y + h * .5, front], [0, y, front], [0, y - h * .5, front], [0, y - h, z], [0, y - h * .5, back], [0, y + h * .5, back], [0, neck + .002, z]], .0017, twine)
  wire(g, [[-w, y, z], [-w * .5, y, front], [0, y, front + .001], [w * .5, y, front], [w, y, z], [w * .5, y, back], [-w * .5, y, back], [-w, y, z]], .0017, twine)
  // The carrying loop, then the knot with its short ends.
  wire(g, [[0, neck, z], [-.018, neck * .45, .05], [0, .002, .036], [.018, neck * .45, .05], [0, neck, z]], .0019, twine)
  const knot = new T.Mesh(new T.SphereGeometry(.006, 8, 6), twine)
  knot.position.set(0, neck + .003, z)
  g.add(knot)
  for (const s of [-1, 1]) wire(g, [[0, neck + .003, z], [s * .016, neck - .002, z + .016], [s * (.022 + r() * .01), neck - .03, front + .006]], .0012, twine)
  return g
}

/** `low` adds two bags on nails below the rail; leave it off where something stands against the wall under it. */
export function worksRail(seed = 1, low = true) {
  const g = new T.Group(), r = random(seed), { lath, rust, scuff, head } = kit()
  decal(g, scuff, long + .12, .42, 0, rail - .27)
  const strip = new T.Mesh(new RoundedBoxGeometry(long, high, thick, 2, .0035), lath)
  strip.position.set(0, rail, .002 + thick / 2)
  g.add(strip)
  // Two cut nails hold it to the wall, each with its run of rust.
  for (const s of [-1, 1]) {
    const x = s * (long / 2 - .022), y = rail + s * .004
    rod(g, [x, y, face - .001], [x, y, face + .0028], .0062, head, 10)
    decal(g, rust, .03, .15, x, rail - high / 2 - .068)
  }
  // Six places along the rail. Two have only their twine; the rest carry bags and a parcel, not evenly filled.
  const at = (i: number) => -.36 + i * .144 + (r() - .5) * .014
  const load = ['film', 'twine', 'net', 'parcel', 'spare', 'film2'] as const
  load.forEach((what, i) => {
    const x = at(i), y = rail + (r() - .5) * .008
    nail(g, x, y)
    if (what === 'twine') return looseTwine(g, x, y, seed + 7, 2, .19)
    if (what === 'spare') return looseTwine(g, x, y, seed + 13, 5, .31)
    let thing: T.Object3D, wide: number, drop: number
    if (what === 'net') thing = netBag(-.11, r() * 6), wide = .045, drop = .24
    else if (what === 'parcel') thing = parcel(seed + 3), wide = .046, drop = .1
    else {
      wide = .055 + r() * .014
      drop = .19 + r() * .09
      thing = filmBag(what === 'film' ? (seed % 2 ? 'pink' : 'blue') : (seed % 2 ? 'striped' : 'red'), wide, drop, -.075 - r() * .03, r() * 6)
    }
    thing.position.set(x, y, 0)
    g.add(thing)
    shade(g, wide * 3.2, drop * 1.5, x + .012, y - .09 - drop * .6)
  })
  if (low) for (const [x, y, kind, width] of [[-.22, 1.34, 'striped', .068], [.2, 1.3, 'blue', .076]] as const) {
    nail(g, x, y)
    decal(g, rust, .022, .09, x, y - .05)
    const bag = filmBag(kind, width, .22, -.075, seed + x * 11)
    bag.position.set(x, y, 0)
    g.add(bag)
    shade(g, width * 3.2, .33, x + .012, y - .2)
  }
  return g
}
