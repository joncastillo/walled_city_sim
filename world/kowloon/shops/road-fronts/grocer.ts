import * as T from 'three'
import { random, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { glossEnamel } from '../../../../materials/enamel'
import { reclaimed } from '../../../../materials/reclaimed'
import { good, type Good } from '../../../../components/retail/goods'
import { packLabel, paperLabel, type Label, type Pack } from '../../../../components/retail/goods/labels'
import { riceBarrel } from '../../../../components/retail/bulk'
import { sack } from '../../../../components/props/sack'
import { pail } from '../../../../components/household/pail'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { blind, board, floor, iron, lettered, tone, type Kit } from './parts'

// A provisions and household goods shop (the M+ note on Girard's facade names the trade). Stock, name and prices are
// invented. Needs loadGoods().

const lathe = (points: number[][], sides = 28) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), sides)

const labels: Label[] = [
  { name: '\u{751f}\u{62bd}', caption: 'SOY SAUCE', ink: '#3b1c12', paper: '#e4d3a6', accent: '#a43522' },
  { name: '\u{9ebb}\u{6cb9}', caption: 'SESAME OIL', ink: '#4a2a10', paper: '#dcc58c', accent: '#6c2b1a' },
  { name: '\u{767d}\u{918b}', caption: 'VINEGAR', ink: '#1f4a6a', paper: '#e8e0c4', accent: '#2f6a52' },
  { name: '\u{91ac}\u{83dc}', caption: 'PICKLES', ink: '#2c4426', paper: '#e2d5ac', accent: '#8c2f22' },
  { name: '\u{8150}\u{4e73}', caption: 'BEAN CURD', ink: '#7a1f14', paper: '#efe2bc', accent: '#c9741f' },
]
const packs: Pack[] = [
  { name: '\u{5976}\u{7c89}', caption: 'MILK POWDER', color: '#1f5c9a', accent: '#c9342a', picture: 'milk' },
  { name: '\u{8336}\u{8449}', caption: 'JASMINE TEA', color: '#2f6a46', accent: '#c9a23e', picture: 'tea' },
  { name: '\u{82b1}\u{751f}', caption: 'PEANUTS', color: '#c9342a', accent: '#e8b12a', picture: 'peanuts' },
  { name: '\u{9905}\u{4e7e}', caption: 'BISCUITS', color: '#c98a1f', accent: '#7a2418', picture: 'biscuits' },
  { name: '\u{7d05}\u{8c46}', caption: 'RED BEANS', color: '#8a2418', accent: '#e0b83a', picture: 'beans' },
]

// A plank rack against the wall, loaded shelf by shelf with bottles, jars, tins and packets.
function rack(k: Kit, x0: number, x1: number) {
  const timber = reclaimed(1), dark = reclaimed(3), mid = (x0 + x1) / 2, long = x1 - x0, r = random(402)
  k.box(tone('#4a3a28', .95, 3), mid, floor + .9, .03, long, 1.74, .02)
  for (const x of [x0, mid, x1]) k.box(dark, x, floor + .89, .19, .035, 1.78, .3)
  const shelves = [.1, .52, .9, 1.28, 1.66]
  for (const y of shelves) {
    k.box(timber, mid, floor + y, .2, long + .05, .028, .33)
    k.box(dark, mid, floor + y + .004, .372, long + .05, .036, .012)
  }
  const prints = labels.map((l, i) => paperLabel(l, i + 3)), boxes = packs.map((p, i) => packLabel(p, i + 1))
  const row = (y: number, kind: Good, step: number, size: number, from: number, to: number, mats: T.Material[], deep = [.29, .16]) => {
    for (const [d, z] of deep.entries()) for (let x = from + step / 2, n = 0; x < to - step / 3; x += step, n++) {
      if (r() < .07 && !d) continue
      // Like stock is faced up in runs of three or four.
      good(k.group, kind, [x + (r() - .5) * .006, floor + y + .014, z], (r() - .5) * .35, { Print: mats[(Math.floor(n / 3) + Math.round(y * 5)) % mats.length] }, [size, size, size])
    }
  }
  row(.1, 'tin', .15, .9, x0 + .03, x1 - .03, prints, [.25])
  row(.52, 'sauce', .092, .95, x0 + .03, mid - .02, prints)
  row(.52, 'jar', .14, .8, mid + .02, x1 - .03, prints)
  row(.9, 'can', .085, .85, x0 + .03, mid - .02, prints)
  row(.9, 'packet', .13, .85, mid + .02, x1 - .03, boxes, [.27])
  row(1.28, 'carton', .145, .9, x0 + .03, x1 - .03, boxes, [.25])
  // Thermos flasks on the top shelf, lacquered in flowers.
  for (let x = x0 + .12, i = 0; x < x1 - .1; x += .19, i++) thermos(k, x, floor + 1.674, .2, i)
  // Price slips tucked over the shelf lips.
  for (const [i, y] of shelves.slice(1, 4).entries()) for (let x = x0 + .2 + i * .08, n = 0; x < x1 - .1; x += .42, n++) {
    const price = ['$2', '$3.5', '$6', '8\u{6beb}', '$4', '$12'][(n + i * 2) % 6]
    k.box(lettered(96, 56, n % 3 ? '#e3d9b8' : '#c4432f', n % 3 ? '#8a2216' : '#f6e6b0', [[price, 34, 48, 29]], 90 + n, undefined, .2), x, floor + y - .022, .381, .082, .046, .002).rotation.z = (r() - .5) * .14
  }
}

function thermos(k: Kit, x: number, y: number, z: number, i: number) {
  const tint = ['#a8342a', '#2f6a78', '#c9963a', '#4a6a3a'][i % 4]
  const skin = new T.MeshStandardMaterial({ roughness: .3, metalness: .25, map: canvasMap(256, 128, c => {
    const r = random(i + 20)
    c.fillStyle = tint; c.fillRect(0, 0, 256, 128)
    for (const cx of [64, 192]) for (let f = 0; f < 3; f++) {
      const px = cx + (r() - .5) * 54, py = 34 + f * 28 + (r() - .5) * 10
      c.fillStyle = f % 2 ? '#e9b8a8' : '#f2e6c8'
      for (let p = 0; p < 6; p++) { c.beginPath(); c.ellipse(px + Math.cos(p) * 9, py + Math.sin(p) * 9, 8, 5, p, 0, 7); c.fill() }
      c.fillStyle = '#c9a23e'; c.beginPath(); c.arc(px, py, 4, 0, 7); c.fill()
    }
  }) })
  const metal = tone('#b9bbb2', .25)
  k.add(lathe([[0, 0], [.048, 0], [.052, .012], [.048, .018]]), metal, x, y, z)
  k.add(lathe([[.048, .016], [.048, .205], [.04, .23], [.024, .238]]), skin, x, y, z).rotation.y = i * 2.2
  k.add(lathe([[.026, .236], [.028, .27], [.022, .28], [0, .282]]), metal, x, y, z)
  k.add(new T.TorusGeometry(.045, .007, 6, 14, Math.PI), metal, x + .044, y + .12, z).rotation.z = -Math.PI / 2
}

// A nest of enamel basins turned on their sides edge to the street, blue rimmed with a red double happiness.
function basins(k: Kit, x: number, z: number) {
  const inside = glossEnamel('#dfddd0', { chips: .35, roughness: .18 }), rim = tone('#27517f', .25)
  for (let i = 0; i < 6; i++) {
    const y = floor + i * .035
    k.add(lathe([[0, .004], [.12, .004], [.14, .012], [.19, .08], [.205, .084], [.19, .088], [.182, .078], [.134, .018], [0, .012]], 36), inside, x + (i % 2) * .008, y, z)
    k.add(new T.TorusGeometry(.198, .0055, 6, 40).rotateX(Math.PI / 2), rim, x + (i % 2) * .008, y + .086, z)
  }
  const joy = lettered(128, 128, '#dfddd0', '#b3261e', [['\u{56cd}', 86, 64, 68]], 55, undefined, .2)
  k.add(new T.CircleGeometry(.07, 24).rotateX(-Math.PI / 2), joy, x + .008, floor + .19, z)
}

// Trays of eggs stacked on a crate, a few short.
function eggs(k: Kit, x: number, z: number) {
  const pulp = tone('#948a72', 1, 4), shell = new T.MeshStandardMaterial({ color: '#cda882', roughness: .45 }), r = random(73)
  k.box(reclaimed(0), x, floor + .17, z, .4, .34, .34)
  for (let t = 0; t < 3; t++) {
    const y = floor + .345 + t * .062
    k.box(pulp, x, y + .008, z, .37, .016, .31)
    const at: T.Matrix4[] = []
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) if (t < 2 || r() > .4)
      at.push(new T.Matrix4().makeTranslation(x - .15 + i * .06, y + .042, z - .12 + j * .06))
    const mesh = new T.InstancedMesh(new T.SphereGeometry(.022, 14, 10).scale(1, 1.28, 1), shell, at.length)
    at.forEach((m, i) => mesh.setMatrixAt(i, m))
    k.group.add(mesh)
    // Raised pockets between the eggs hold the tray above.
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) k.tube(pulp, x - .12 + i * .06, y + .036, z - .09 + j * .06, .006, .018, .045)
  }
}

// Wax-dried sausages in pairs and flat salted fish, hung by straw from a rail.
function cured(k: Kit, x0: number, x1: number, y: number, z: number) {
  const r = random(19), straw = tone('#b49a6a', .9)
  k.tube(tone('#5a4632', .8, 2), (x0 + x1) / 2, y, z, .012, .012, x1 - x0).rotation.z = Math.PI / 2
  const meat = new T.MeshStandardMaterial({ roughness: .34, map: canvasMap(64, 256, c => {
    const q = random(33)
    c.fillStyle = '#6e2016'; c.fillRect(0, 0, 64, 256)
    for (let i = 0; i < 260; i++) { c.fillStyle = q() < .5 ? 'rgba(232,190,160,.55)' : 'rgba(40,8,4,.4)'; c.beginPath(); c.ellipse(q() * 64, q() * 256, 1 + q() * 4, 1 + q() * 3, q() * 3, 0, 7); c.fill() }
  }) })
  const link = new T.CapsuleGeometry(.0105, .17, 6, 10)
  for (let x = x0 + .04; x < x0 + .5; x += .052) for (const dz of [-.014, .014]) {
    const drop = r() * .03, lean = (r() - .5) * .08
    wire(k.group, [[x, y, z], [x + lean * .1, y - .05 - drop, z + dz]], .0016, straw)
    k.add(link, meat, x + lean * .2, y - .145 - drop, z + dz).rotation.z = lean
    k.add(new T.TorusGeometry(.011, .003, 4, 10).rotateX(Math.PI / 2), straw, x + lean * .12, y - .062 - drop, z + dz)
  }
  const outline = new T.Shape()
  outline.moveTo(0, 0)
  outline.bezierCurveTo(.012, -.03, .07, -.08, .052, -.17)
  outline.bezierCurveTo(.04, -.23, .016, -.25, .014, -.27)
  outline.lineTo(.045, -.32)
  outline.quadraticCurveTo(0, -.295, -.045, -.32)
  outline.lineTo(-.014, -.27)
  outline.bezierCurveTo(-.016, -.25, -.04, -.23, -.052, -.17)
  outline.bezierCurveTo(-.07, -.08, -.012, -.03, 0, 0)
  const flesh = new T.MeshStandardMaterial({ roughness: .55, map: canvasMap(128, 256, c => {
    const q = random(47)
    c.fillStyle = '#b08c54'; c.fillRect(0, 0, 128, 256)
    c.strokeStyle = 'rgba(90,62,30,.55)'; c.lineWidth = 2
    for (let v = 40; v < 230; v += 9) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(64, v); c.lineTo(64 + s * 60, v + 26); c.stroke() }
    c.fillStyle = '#e6d2a0'; c.fillRect(61, 20, 6, 220)
    for (let i = 0; i < 500; i++) { c.fillStyle = q() < .5 ? 'rgba(248,240,214,.5)' : 'rgba(80,52,24,.35)'; c.fillRect(q() * 128, q() * 256, 2, 2) }
    c.fillStyle = '#2a1c0e'; c.beginPath(); c.arc(64, 30, 6, 0, 7); c.fill()
  }) })
  // The outline's own coordinates are metres; spread the painted skin over them.
  flesh.map!.repeat.set(1 / .12, 1 / .32)
  flesh.map!.offset.set(.5, 1)
  const fish = new T.ExtrudeGeometry(outline, { depth: .012, bevelEnabled: true, bevelThickness: .005, bevelSize: .004, bevelSegments: 2 })
  for (let i = 0; i < 4; i++) {
    const x = x0 + .62 + i * .12
    wire(k.group, [[x, y, z], [x, y - .06, z]], .0016, straw)
    k.add(fish, flesh, x, y - .056 - (i % 2) * .02, z - .006).rotation.y = (r() - .5) * .9
  }
}

// Cock feather dusters on cane, hung head down.
function duster(k: Kit, x: number, y: number, z: number, seed: number) {
  const r = random(seed), cane = tone('#a8884e', .6, 2)
  k.tube(cane, x, y - .2, z, .007, .007, .4)
  const colours = ['#6a3418', '#2a1a10', '#b08a4a', '#8a2a1a'].map(c => { const m = new T.MeshStandardMaterial({ color: c, roughness: .8, side: T.DoubleSide }); return m })
  const feather = new T.PlaneGeometry(.016, .13).translate(0, -.065, 0)
  for (let i = 0; i < 150; i++) {
    const t = r(), a = r() * 6.28
    const f = k.add(feather, colours[Math.floor(r() * 4)], x, y - .36 - t * .2, z)
    f.rotation.set(0, a, .22 + r() * .4 - t * .15, 'YXZ')
  }
}

export function grocer(k: Kit, w: number) {
  board(k, w, '#e9e4d2', '#1c1c1a', '\u{5fb7}\u{8208}\u{96dc}\u{8ca8}', 'TAK HING PROVISIONS', 41)
  blind(k, w, '#2f4f6a', '#d5cfbb', '\u{7c73}\u{6cb9}\u{96dc}\u{8ca8}')
  rack(k, -w / 2 + .08, .42)
  // Open rice bins on the pavement, each with its grade and price.
  for (const [i, [name, price]] of ([['\u{7d72}\u{82d7}\u{7c73}', '$3'], ['\u{9999}\u{7c73}', '$3.5'], ['\u{7cef}\u{7c73}', '$4']] as const).entries()) {
    const bin = riceBarrel(name, price, .19, .5)
    bin.position.set(-w / 2 + .3 + i * .42, floor, .74 + (i % 2) * .05)
    bin.rotation.y = (i - 1) * .14
    k.group.add(bin)
  }
  const scoop = tone('#b9bbb2', .25)
  k.tube(scoop, -w / 2 + .36, floor + .55, .8, .04, .032, .09, true).rotation.set(1.1, 0, -.5)
  eggs(k, -.18, .7)
  // Oil tins and full sacks of rice stacked by the door, pails nested beside them.
  const oil = lettered(128, 160, '#d9b23a', '#a5231c', [['\u{82b1}\u{751f}\u{6cb9}', 34, 64, 62], ['PEANUT OIL', 15, 64, 110]], 49, c => { c.strokeStyle = '#a5231c'; c.lineWidth = 5; c.strokeRect(10, 12, 108, 136) })
  const tin = tone('#a8aaa2', .3)
  for (const [x, y] of [[.2, 0], [.46, 0], [.33, .34]] as const) {
    k.box(oil, x, floor + y + .165, .55, .235, .33, .15)
    k.box(tin, x, floor + y + .335, .55, .24, .012, .155)
    k.tube(tin, x + .06, floor + y + .35, .55, .022, .022, .022)
    k.add(new T.TorusGeometry(.035, .005, 5, 14, Math.PI), tin, x - .04, floor + y + .34, .55)
  }
  sack(k.group, [.68, floor + .13, .3], [.22, .14, .17], [0, .2, 0], 1)
  sack(k.group, [.7, floor + .38, .29], [.2, .12, .16], [0, -.25, .05], 2)
  basins(k, .76, .82)
  for (let i = 0; i < 4; i++) {
    const bucket = pail(['#b3382a', '#2f5f9f'][i % 2], .14, .25)
    bucket.position.set(w / 2 - .66, floor + .48 + i * .06, .3)
    bucket.rotation.y = i * .12
    k.group.add(bucket)
  }
  k.box(reclaimed(2), w / 2 - .66, floor + .24, .28, .36, .48, .3)
  // Toilet rolls in their paper, built up into a wall beside the keeper.
  const wrap = lettered(128, 64, '#e6b9b4', '#8a2a3a', [['\u{885b}\u{751f}\u{7d19}', 26, 64, 32]], 58, undefined, .2)
  for (let row = 0; row < 4; row++) for (let i = 0; i < 2; i++) {
    const roll = k.tube(wrap, w / 2 - .14 - i * .115, floor + .055 + row * .112, .22, .056, .056, .11)
    roll.rotation.y = row * 1.7 + i * 2.3
  }
  cured(k, -w / 2 + .1, -w / 2 + 1.14, 2.0, 1.2)
  for (const x of [-w / 2 + .1, -w / 2 + 1.14]) k.box(iron(), x, 2.09, 1.2, .008, .18, .008)
  for (const [i, x] of [.56, .76].entries()) { duster(k, x, 2.02 - i * .05, 1.22, 66 + i); k.box(iron(), x, 2.07 - i * .025, 1.22, .006, .12, .006) }
  for (const [x, z, a, b] of [[-.65, .2, 2.35, .6], [-w / 2 + .72, .76, 1.45, .7], [-.18, .7, .65, .6], [.34, .55, .7, .45], [.74, .78, .65, .65]] as const) {
    const shade = contactShadow(a, b, floor + .003)
    shade.position.x = x; shade.position.z = z
    k.group.add(shade)
  }
}
