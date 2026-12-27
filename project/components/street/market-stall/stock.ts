import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Goods other than fruit trays for a market table, the woven baskets under it, its price cards and what gets dropped
// round its legs. Table top at y = .87; loose things stand on y = 0. All stock and prices are invented.
const TOP = .867

function mat(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, r: () => number) => void, roughness = .8, side: T.Side = T.FrontSide) {
  let m = made.get(key)
  if (!m) made.set(key, m = new T.MeshStandardMaterial({ roughness, side, map: canvasMap(w, h, c => draw(c, random(key.length * 97 + key.charCodeAt(0)))) }))
  return m
}
const made = new Map<string, T.MeshStandardMaterial>()

// Split cane woven over and under, darkened where hands have held the rim.
const weave = () => mat('weave', 256, 128, (c, r) => {
  c.fillStyle = '#6e5028'; c.fillRect(0, 0, 256, 128)
  for (let y = 0; y < 128; y += 10) for (let x = -16; x < 272; x += 16) {
    const tone = 130 + r() * 60
    c.fillStyle = 'rgb(' + Math.round(tone) + ',' + Math.round(tone * .74) + ',' + Math.round(tone * .4) + ')'
    c.fillRect(x + (y / 10 % 2) * 8, y + 1, 13, 8)
    c.fillStyle = 'rgba(40,24,8,.45)'; c.fillRect(x + (y / 10 % 2) * 8, y + 7, 13, 2)
  }
  for (let x = 4; x < 256; x += 16) { c.fillStyle = 'rgba(60,40,16,.4)'; c.fillRect(x, 0, 3, 128) }
  for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(40,28,14,.2)'; c.fillRect(r() * 256, 70 + r() * 58, 2 + r() * 8, 2) }
}, .9, T.DoubleSide)

/** A round cane basket, its foot at y 0, rim of the given radius at the given height. */
export function basket(radius: number, height: number) {
  const g = new T.Group()
  const wall = new T.LatheGeometry([[0, .012], [radius * .68, .006], [radius * .8, height * .25], [radius * .96, height * .75], [radius, height]].map(([r, y]) => new T.Vector2(r, y)), 28)
  g.add(new T.Mesh(wall, weave()))
  for (const [y, r] of [[height, radius], [.014, radius * .7]]) g.add(new T.Mesh(new T.TorusGeometry(r, .013, 7, 32).rotateX(Math.PI / 2).translate(0, y, 0), weave()))
  return g
}

// Many copies of one shape, scattered, as a single mesh.
function scatter(g: T.Object3D, shape: T.BufferGeometry, m: T.Material, n: number, place: (d: T.Object3D, i: number) => void) {
  const mesh = new T.InstancedMesh(shape, m, n), d = new T.Object3D()
  for (let i = 0; i < n; i++) { d.rotation.set(0, 0, 0); d.scale.setScalar(1); place(d, i); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix) }
  g.add(mesh)
}

/** A card on a split bamboo stick, the goods and price brushed on both faces. */
export function priceCard(text: string, price: string) {
  const g = new T.Group()
  const card = mat('card' + text + price, 256, 160, (c, r) => {
    c.fillStyle = '#d9cda8'; c.fillRect(0, 0, 256, 160)
    for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(100,76,40,.18)'; c.fillRect(r() * 256, r() * 160, 1 + r() * 6, 1 + r() * 3) }
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillStyle = '#201a12'; c.font = '700 58px "SignBrushEstate", "KaiTi", "Noto Serif CJK TC", serif'; c.fillText(text, 128, 48)
    c.fillStyle = '#a32318'; c.font = '900 66px "SignBrushEstate", "KaiTi", "Noto Serif CJK TC", serif'; c.fillText(price, 128, 115)
  })
  for (const s of [-1, 1]) {
    const face = new T.Mesh(new T.PlaneGeometry(.14, .09), card)
    face.position.set(0, .25, s * .0025); face.rotation.y = s > 0 ? 0 : Math.PI
    g.add(face)
  }
  rod(g, [0, 0, 0], [0, .24, 0], .0035, '#8a6a3c', 5)
  return g
}

export type Stock = 'greens' | 'eggs' | 'enamel' | 'clothes'

export function stallStock(kind: Stock, width: number, seed: number) {
  const g = new T.Group(), r = random(seed * 331 + 7), third = (width - .15) / 3
  const card = (text: string, price: string, x: number, z: number) => { const c = priceCard(text, price); c.position.set(x, TOP, z); c.rotation.y = (r() - .5) * .4; g.add(c) }
  if (kind === 'greens') {
    // Choy sum and kale in tied bundles, stems together, and white radishes heaped beside them.
    const leaf = mat('leaf', 64, 128, (c, q) => {
      c.fillStyle = '#35602a'; c.fillRect(0, 0, 64, 128)
      c.strokeStyle = '#a8c07a'; c.lineWidth = 4; c.beginPath(); c.moveTo(32, 128); c.lineTo(32, 6); c.stroke()
      c.lineWidth = 1.5; for (let y = 110; y > 14; y -= 14) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(32, y); c.lineTo(32 + s * 28, y - 20); c.stroke() }
      for (let i = 0; i < 120; i++) { c.fillStyle = q() < .5 ? 'rgba(190,200,90,.25)' : 'rgba(10,30,8,.3)'; c.fillRect(q() * 64, q() * 128, 3, 3) }
    }, .75, T.DoubleSide)
    const blade = new T.PlaneGeometry(.075, .17, 2, 4), at = blade.attributes.position
    for (let i = 0; i < at.count; i++) { const v = at.getY(i) / .17 + .5, u = at.getX(i); at.setX(i, u * Math.sin(Math.min(1, v * 1.15 + .12) * Math.PI)); at.setZ(i, v * v * .035 + Math.abs(u) * .3) }
    blade.translate(0, .085, 0).rotateX(-Math.PI / 2); blade.computeVertexNormals()
    const stem = mat('stem', 32, 32, (c) => { c.fillStyle = '#b8c98a'; c.fillRect(0, 0, 32, 32) }, .6)
    for (let n = 0; n < 8; n++) {
      const bunch = new T.Group()
      bunch.position.set(-width / 2 + .18 + (n % 4) * .2, TOP + .02 + Math.floor(n / 4) * .035, -.14 + Math.floor(n / 4) * .2 + (r() - .5) * .03)
      bunch.rotation.y = (r() - .5) * .35
      scatter(bunch, new T.CylinderGeometry(.006, .009, .19, 5).rotateX(Math.PI / 2), stem, 12, d => { d.position.set((r() - .5) * .08, r() * .035, .06 + (r() - .5) * .03); d.rotation.y = (r() - .5) * .3 })
      scatter(bunch, blade, leaf, 24, d => { d.position.set((r() - .5) * .1, .012 + r() * .05, -.01 + r() * .03); d.rotation.set(r() * .3 - .08, (r() - .5) * 1.3, (r() - .5) * 1.4); d.scale.setScalar(.75 + r() * .45) })
      bunch.add(new T.Mesh(new T.TorusGeometry(.04, .005, 5, 14).translate(0, .022, .1), mat('tie', 16, 16, c => { c.fillStyle = '#b3261e'; c.fillRect(0, 0, 16, 16) })))
      g.add(bunch)
    }
    const radish = new T.LatheGeometry([[0, 0], [.004, .012], [.016, .05], [.029, .11], [.034, .18], [.029, .212], [.012, .228], [0, .23]].map(([a, b]) => new T.Vector2(a, b)), 10).rotateX(Math.PI / 2).translate(0, 0, -.118)
    const white = mat('radish', 128, 128, (c, q) => { c.fillStyle = '#d9d3bc'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(120,96,56,.22)'; c.fillRect(q() * 128, q() * 128, 2 + q() * 14, 1) } }, .55)
    scatter(g, radish, white, 16, (d, i) => { d.position.set(width / 2 - .5 + (i % 6) * .075 + (i > 11 ? .075 : 0), TOP + .036 + Math.floor(i / 6) * .058, (r() - .5) * .04); d.rotation.y = (r() - .5) * .3 })
    // The cut leaf stalks left on each radish's head, and the root's tail.
    for (let i = 0; i < 16; i++) {
      const x = width / 2 - .5 + (i % 6) * .075 + (i > 11 ? .075 : 0), y = TOP + .036 + Math.floor(i / 6) * .058
      for (let n = 0; n < 3; n++) rod(g, [x, y, .108], [x + (n - 1) * .016 + (r() - .5) * .01, y + .006 + r() * .025, .15 + r() * .025], .0045, stem, 5)
      rod(g, [x, y, -.115], [x + (r() - .5) * .02, y - .004, -.15], .0016, white, 4)
    }
    card('\u83dc\u5fc3', '$2', -width / 2 + .45, .22); card('\u863f\u8514', '$1', width / 2 - .3, .22)
  } else if (kind === 'eggs') {
    // Eggs bedded in rice husk, and open baskets of dried goods.
    const shell = mat('egg', 64, 64, (c, q) => { c.fillStyle = '#a8744a'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(110,70,36,.3)'; c.fillRect(q() * 64, q() * 64, 1.5, 1.5) } }, .5)
    const husk = mat('husk', 128, 128, (c, q) => { c.fillStyle = '#9c7f4e'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 1100; i++) { c.fillStyle = q() < .5 ? '#c9ad74' : '#5e4824'; c.fillRect(q() * 128, q() * 128, 1 + q() * 6, 1.5) } }, 1)
    for (const [x, q] of [[-third, 0], [0, 1]]) {
      const tray = basket(.27, .085); tray.position.set(x, TOP, -.05); tray.scale.z = .9
      const bed = new T.Mesh(new T.CircleGeometry(.245, 24).rotateX(-Math.PI / 2), husk); bed.position.y = .055
      tray.add(bed)
      scatter(tray, new T.SphereGeometry(.024, 10, 8).scale(1, .9, 1.3), shell, 44, (d, i) => { const a = i * 2.4, k = Math.sqrt((i % 36 + .5) / 36) * .21; d.position.set(Math.cos(a) * k, .075 + (i >= 36 ? .03 : 0) + q * .002, Math.sin(a) * k); d.rotation.set((r() - .5) * .5, r() * 6, 0) })
      g.add(tray)
    }
    const dried = basket(.24, .12); dried.position.set(third, TOP, -.03)
    const mushroom = mat('mushroom', 64, 64, (c, q) => { c.fillStyle = '#4e3220'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#c9ad84'; for (let i = 0; i < 16; i++) { c.beginPath(); const x = q() * 64, y = q() * 64; c.moveTo(x, y); c.lineTo(x + q() * 12 - 6, y + q() * 12 - 6); c.stroke() } }, .9)
    scatter(dried, new T.SphereGeometry(.035, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .55, 1), mushroom, 70, (d, i) => { const a = i * 2.4, k = Math.sqrt((i + .5) / 70) * .2; d.position.set(Math.cos(a) * k, .07 + (1 - k / .2) * .06 + r() * .015, Math.sin(a) * k); d.rotation.set((r() - .5) * .8, r() * 6, (r() - .5) * .8) })
    g.add(dried)
    card('\u96de\u86cb', '4\u6beb', -third, .25); card('\u86cb', '3\u6beb', 0, .26); card('\u51ac\u83c7', '$8', third, .25)
  } else if (kind === 'enamel') {
    // Enamel basins and mugs, a stack of rice bowls and bundles of chopsticks.
    const glaze = (rim: string, body: string) => mat('glaze' + body, 128, 64, (c, q) => {
      c.fillStyle = body; c.fillRect(0, 0, 128, 64); c.fillStyle = rim; c.fillRect(0, 0, 128, 6)
      c.fillStyle = '#b3342a'; for (let x = 12; x < 128; x += 42) { c.beginPath(); c.arc(x, 30, 8, 0, 7); c.fill() }
      c.fillStyle = '#4f7a4a'; for (let x = 20; x < 128; x += 42) c.fillRect(x, 32, 10, 4)
      for (let i = 0; i < 7; i++) { c.fillStyle = '#26211c'; c.beginPath(); c.arc(q() * 128, q() < .6 ? 4 : q() * 64, 1 + q() * 3, 0, 7); c.fill() }
    }, .2, T.DoubleSide)
    const basin = (radius: number) => new T.LatheGeometry([[0, .004], [radius * .62, 0], [radius * .9, .065], [radius, .078], [radius * 1.07, .08]].map(([a, b]) => new T.Vector2(a, b)), 28)
    const white = glaze('#2c4a80', '#e4e0d0'), green = glaze('#e4e0d0', '#5f8a74')
    for (let i = 0; i < 5; i++) { const m = new T.Mesh(basin(.22 - i * .006), i % 2 ? green : white); m.position.set(-third, TOP + i * .024, 0); g.add(m) }
    scatter(g, new T.CylinderGeometry(.045, .042, .09, 18, 1, true), white, 8, (d, i) => d.position.set(-.18 + (i % 4) * .12, TOP + .045, -.16 + Math.floor(i / 4) * .12))
    scatter(g, new T.TorusGeometry(.026, .006, 6, 12), white, 8, (d, i) => d.position.set(-.13 + (i % 4) * .12, TOP + .048, -.16 + Math.floor(i / 4) * .12))
    const bowl = new T.LatheGeometry([[0, .004], [.025, 0], [.03, .008], [.055, .03], [.065, .052]].map(([a, b]) => new T.Vector2(a, b)), 18)
    scatter(g, bowl, white, 21, (d, i) => d.position.set(third - .14 + (i % 3) * .14, TOP + Math.floor(i / 3) * .016, -.08))
    scatter(g, new T.CylinderGeometry(.004, .003, .25, 5).rotateX(Math.PI / 2), mat('stick', 32, 32, c => { c.fillStyle = '#b48a52'; c.fillRect(0, 0, 32, 32) }), 60, (d, i) => d.position.set(third - .2 + (i % 20) * .009 + Math.floor(i / 20) * .17, TOP + .005 + (i % 3) * .006, .17 + (r() - .5) * .01))
    card('\u642a\u74f7\u76c6', '$6', -third, .27); card('\u7897', '$1', third, .08)
  } else {
    // Folded shirts and trousers in squared piles.
    const colours = ['#c9c4b4', '#5a6f8a', '#8a4038', '#4a4a44', '#b59a6a', '#6f8872', '#d8d3c4', '#34465a']
    const weft = (colour: string) => mat('cloth' + colour, 128, 128, (c, q) => {
      c.fillStyle = colour; c.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 128; i += 3) { c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(i, 0, 1, 128); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(0, i, 128, 1) }
      c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 2
      c.beginPath(); c.moveTo(44, 0); c.lineTo(64, 34); c.lineTo(84, 0); c.moveTo(64, 34); c.lineTo(64, 128); c.stroke()
      for (let y = 46; y < 120; y += 22) { c.fillStyle = 'rgba(240,236,220,.8)'; c.beginPath(); c.arc(68, y, 3, 0, 7); c.fill() }
      for (let i = 0; i < 200; i++) { c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(q() * 128, q() * 128, 2 + q() * 9, 1) }
    }, .95)
    for (let pile = 0; pile < 8; pile++) {
      const x = -width / 2 + .22 + (pile % 4) * (width - .44) / 3, z = -.19 + Math.floor(pile / 4) * .31
      for (let i = 0; i < 2 + Math.floor(r() * 4); i++) {
        // A soft-edged fold: a flat box pinched toward its rim.
        const fold = new T.BoxGeometry(.3, .03, .25, 8, 2, 8), at = fold.attributes.position
        for (let v = 0; v < at.count; v++) { const u = Math.abs(at.getX(v)) / .15, w = Math.abs(at.getZ(v)) / .125; at.setY(v, at.getY(v) * (1 - .5 * Math.max(u, w) ** 4) + .002 * Math.sin(at.getX(v) * 47 + at.getZ(v) * 31 + i)) }
        fold.computeVertexNormals()
        const piece = new T.Mesh(fold, weft(colours[(pile + i * (pile % 2)) % colours.length]))
        piece.position.set(x + (r() - .5) * .02, TOP + .015 + i * .029, z + (r() - .5) * .02)
        piece.rotation.y = (r() - .5) * .1
        g.add(piece)
      }
    }
    card('\u896f\u886b', '$15', -third, .3); card('\u8932', '$20', third, .3)
  }
  return g
}

/** Two bamboo uprights lashed to the table's ends with a rail between, for a stall that has no awning frame. */
export function hangingRail(width: number, z: number) {
  const g = new T.Group()
  const cane = mat('bamboo', 64, 256, (c, r) => {
    c.fillStyle = '#a8894e'; c.fillRect(0, 0, 64, 256)
    for (let x = 0; x < 64; x += 5) { c.fillStyle = 'rgba(70,48,20,' + (.1 + r() * .2) + ')'; c.fillRect(x, 0, 2, 256) }
    for (const y of [40, 130, 215]) { c.fillStyle = '#5c4524'; c.fillRect(0, y, 64, 4); c.fillStyle = '#c9ab6e'; c.fillRect(0, y + 4, 64, 3) }
  }, .55)
  const pole = (from: [number, number, number], to: [number, number, number], radius: number) => rod(g, from, to, radius, cane, 9)
  const x = width / 2 - .03
  for (const s of [-1, 1]) {
    pole([s * x, .02, z], [s * x, 1.98, z], .022)
    for (const y of [.2, .8, 1.9]) for (let i = 0; i < 3; i++) g.add(new T.Mesh(new T.TorusGeometry(.027, .004, 4, 12).rotateX(Math.PI / 2).translate(s * x, y + i * .009, z), mat('lashing', 16, 16, c => { c.fillStyle = '#6b5a3a'; c.fillRect(0, 0, 16, 16) })))
  }
  pole([-x - .08, 1.91, z], [x + .08, 1.91, z], .019)
  return g
}

/** Leaves, peel, paper and a flattened carton trodden round a stall. */
export function stallLitter(width: number, seed: number) {
  const g = new T.Group(), r = random(seed * 53 + 11)
  const spread = (d: T.Object3D, y: number) => { d.position.set((r() - .5) * (width + .5), y + r() * .003, (r() - .5) * 1.5); d.rotation.y = r() * 6 }
  for (const [colour, n, w, l] of [['#4a6a2a', 40, .035, .065], ['#9a9440', 18, .025, .045], ['#b86a24', 14, .03, .03], ['#d8d2ba', 9, .06, .08]] as const) {
    const flake = new T.CircleGeometry(.5, 7).rotateX(-Math.PI / 2).scale(w, 1, l)
    scatter(g, flake, mat('litter' + colour, 32, 32, (c, q) => { c.fillStyle = colour; c.fillRect(0, 0, 32, 32); for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(30,22,10,.3)'; c.fillRect(q() * 32, q() * 32, 3, 2) } }, .9, T.DoubleSide), n, d => { spread(d, .004); d.scale.setScalar(.5 + r() * .8) })
  }
  const card = mat('flatcard', 128, 128, (c, q) => { c.fillStyle = '#8f7248'; c.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 6) { c.fillStyle = 'rgba(60,40,18,.18)'; c.fillRect(0, y, 128, 2) } for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(40,28,14,.25)'; c.beginPath(); c.arc(q() * 128, q() * 128, q() * 9, 0, 7); c.fill() } }, .95)
  box(g, [width * .18, .006, .28], [.55, .006, .4], card).rotation.y = .25
  wire(g, [[-.5, .006, .45], [-.3, .007, .52], [-.05, .006, .47]], .004, '#8a2f22')
  return g
}
