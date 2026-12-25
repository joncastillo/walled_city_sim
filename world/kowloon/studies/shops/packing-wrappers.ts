// The wrapping bench of city2 against the alley wall: a narrow dark shelf table, cartons of pink paper flowers
// of wrappers with a metal tray and folded bags on them, a purple egg tray, a tray of brown pieces, a yellow
// box, three stools and what has dropped on the wet floor. Positions are read from the photo; the undersides
// and the yellow box's print are inferred. Same frame as alley-wall: +z towards the street, the wall at +x.
import { T, box, rod, place, random, canvasMap, crinkled } from './kit'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { reclaimed } from '../../../../materials/reclaimed'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'

export const BENCH = .62
const matte = (color: string, roughness = .8) => new T.MeshStandardMaterial({ color, roughness })
const rounded = (g: T.Object3D, w: number, h: number, d: number, m: T.Material, x: number, y: number, z: number, edge = .006) =>
  place(g, new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(edge, w / 3, h / 3, d / 3)), m), x, y, z)

// Blotched, scuffed paint or board.
function worn(base: string, seed: number, roughness = .75) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 300; i++) {
      const x = r() * 256, y = r() * 256, s = 3 + r() ** 2 * 40, g = c.createRadialGradient(x, y, 0, x, y, s)
      const tone = r() < .65 ? '#1d140a' : '#e6dcc4'
      g.addColorStop(0, tone + '34')
      g.addColorStop(1, tone + '00')
      c.fillStyle = g
      c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    for (let i = 0; i < 90; i++) { c.fillStyle = r() < .5 ? '#f4e8cc30' : '#140c0640'; c.fillRect(r() * 256, r() * 256, 6 + r() * 26, 1) }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .7, roughness })
}

// Corrugated board: flat brown, speckled with fibre, a few dents and darkened corners.
function board(base: string, seed: number) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    for (let x = 0; x < 256; x += 6) { c.fillStyle = '#2a180a0c'; c.fillRect(x, 0, 3, 256) }
    for (let i = 0; i < 3000; i++) { c.fillStyle = r() < .5 ? '#2a180a20' : '#f4e2c020'; c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1) }
    const edge = c.createRadialGradient(128, 128, 70, 128, 128, 185)
    edge.addColorStop(0, '#1c100600')
    edge.addColorStop(1, '#1c100670')
    c.fillStyle = edge
    c.fillRect(0, 0, 256, 256)
  })
  return new T.MeshStandardMaterial({ map, roughness: .9 })
}

// Many small things of one shape, each placed and tinted on its own.
function heap(g: T.Object3D, shape: T.BufferGeometry, count: number, seed: number, tints: string[], at: (o: T.Object3D, r: () => number) => void, roughness = .55) {
  const r = random(seed), mesh = new T.InstancedMesh(shape, new T.MeshStandardMaterial({ roughness, flatShading: true }), count)
  const o = new T.Object3D(), tint = new T.Color()
  for (let i = 0; i < count; i++) {
    o.rotation.set(0, 0, 0)
    o.scale.setScalar(1)
    at(o, r)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
    mesh.setColorAt(i, tint.set(tints[Math.floor(r() * tints.length)]))
  }
  mesh.computeBoundingSphere()
  g.add(mesh)
  return mesh
}

// A twist of thin pink paper: two crumpled fans pinched at the middle.
function twist() {
  const shape = new T.OctahedronGeometry(.011, 1), at = shape.attributes.position, r = random(5)
  const push = new Map<string, number>()
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), key = [x, y, z].map(v => v.toFixed(4)).join()
    if (!push.has(key)) push.set(key, .6 + r() * .8)
    const k = push.get(key)!, waist = .35 + Math.min(1, Math.abs(x) / .009)
    at.setXYZ(i, x * 1.7 * k, y * .65 * waist * k, z * waist * k)
  }
  shape.computeVertexNormals()
  return shape
}
const PINK = ['#e3b4da', '#efcfe6', '#d69ccc', '#f4e2ee', '#c9a0d0', '#e8c0dc']

function pieces(g: T.Object3D, count: number, seed: number, where: (r: () => number) => [number, number, number], tints = PINK) {
  return heap(g, twist(), count, seed, tints, (o, r) => {
    o.position.set(...where(r))
    o.rotation.set((r() - .5) * 2.2, r() * 6.3, (r() - .5) * 2.2)
    o.scale.setScalar(.7 + r() * .55)
  })
}

// A square stool with pegged legs and two levels of stretchers.
function stool(g: T.Object3D, x: number, z: number, h: number, seat: T.Material, turn: number) {
  const s = place(g, new T.Group(), x, 0, z, turn)
  const legs = worn('#4a1f16', 61, .5)
  rounded(s, .3, .032, .3, seat, 0, h - .016, 0, .009)
  for (const d of [-1, 1]) {
    box(s, [0, h - .055, d * .112], [.19, .042, .016], legs)
    box(s, [d * .112, h - .055, 0], [.016, .042, .19], legs)
  }
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
    rounded(s, .034, h - .034, .034, legs, dx * .113, (h - .034) / 2 + .002, dz * .113, .006)
    box(s, [dx * .113, .0025, dz * .113], [.04, .002, .04], '#0e0a08')
  }
  for (const d of [-1, 1]) {
    box(s, [0, h * .26, d * .113], [.192, .026, .018], legs)
    box(s, [d * .113, h * .44, 0], [.018, .026, .192], legs)
  }
}

// A shallow aluminium tray: a floor and four rims, the end rims fitted between the side ones.
function tray(g: T.Object3D, w: number, d: number, m: T.Material, x: number, y: number, z: number, turn = 0) {
  const t = place(g, new T.Group(), x, y + .001, z, turn)
  box(t, [0, .0045, 0], [w - .012, .006, d - .012], m)
  for (const s of [-1, 1]) {
    rounded(t, .007, .03, d, m, s * (w / 2 - .0035), .015, 0, .003)
    rounded(t, w - .016, .028, .007, m, 0, .015, s * (d / 2 - .0035), .003)
  }
  return t
}

// An open carton lying with its mouth towards the lane (-x): back, floor, roof and two sides of thin board.
function carton(g: T.Object3D, x: number, z: number, deep: number, high: number, wide: number, seed: number, turn: number) {
  const card = board('#9a7446', seed), inner = board('#5e4426', seed + 1)
  const c = place(g, new T.Group(), x, BENCH, z, turn)
  box(c, [0, .005, 0], [deep, .008, wide], card)
  box(c, [0, high - .005, 0], [deep, .01, wide], card)
  box(c, [deep / 2 - .006, high / 2, 0], [.01, high - .019, wide - .004], inner)
  for (const s of [-1, 1]) box(c, [-.004, high / 2, s * (wide / 2 - .006)], [deep - .012, high - .022, .01], card)
  // A flap hanging open and a strip of old tape over the top.
  box(c, [-deep / 2 - .018, high - .024, 0], [.05, .004, wide * .9], card).rotation.z = .7
  box(c, [.004, high + .001, 0], [deep + .002, .0015, .05], glossy({ color: '#8a7240' }, .3))
  return c
}

function yellowPrint() {
  return new T.MeshStandardMaterial({ roughness: .55, map: canvasMap(128, 256, c => {
    c.fillStyle = '#e8b414'
    c.fillRect(0, 0, 128, 256)
    c.fillStyle = '#f7f0da'
    c.fillRect(12, 26, 104, 92)
    c.fillStyle = '#9c2416'
    c.textAlign = 'center'
    c.font = 'bold 34px "Noto Serif CJK TC", serif'
    c.fillText('\u{83ca}\u{82b1}\u{8336}', 64, 84)
    c.fillStyle = '#2c3a24'
    c.beginPath()
    c.ellipse(64, 178, 40, 34, 0, 0, 7)
    c.fill()
    c.fillStyle = '#e8c030'
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(64 + Math.cos(i * .7) * 18, 178 + Math.sin(i * .7) * 16, 8, 0, 7); c.fill() }
    c.fillStyle = '#9c2416'
    c.fillRect(0, 232, 128, 10)
  }) })
}

function bench(g: T.Object3D) {
  const top = worn('#3c2014', 71, .42), frame = aged('#2a1c12')
  rounded(g, .462, .032, 1.0, top, .466, BENCH - .016, -.08, .008)
  // A batten along the front edge underneath, two struts back to the wall and the rail they stand on.
  box(g, [.27, BENCH - .056, -.08], [.022, .046, .94], reclaimed(3))
  box(g, [.66, BENCH - .056, -.08], [.02, .046, .9], reclaimed(1))
  for (const z of [-.5, .34]) {
    rod(g, [.27, BENCH - .08, z], [.646, .34, z], .014, frame, 8)
    box(g, [.466, BENCH - .045, z], [.36, .022, .03], reclaimed(5))
  }
}

function stock(g: T.Object3D) {
  const y = BENCH, steel = glossy({ color: '#9fa6a0' }, .35)
  // The near carton, on its side, pink flowers spilling out over the bench.
  carton(g, .59, .12, .2, .27, .44, 73, .03)
  pieces(g, 1100, 74, r => {
    const out = r() ** 1.6, z = -.07 + r() * .38
    return [.64 - out * .19, y + .014 + r() * (.225 - out * .2), z]
  })
  // The far carton, standing taller, with the tray resting on it.
  const left = carton(g, .575, -.33, .22, .32, .25, 75, -.06)
  pieces(g, 520, 76, r => [.5 + r() * .14, y + .018 + r() * r() * .25, -.43 + r() * .2])
  // The yellow strip with its red band pasted down the carton's near jamb.
  box(left, [-.114, .155, .1], [.004, .27, .046], '#d8a814')
  box(left, [-.1175, .155, .09], [.002, .262, .016], '#a8231a')
  for (let i = 0; i < 7; i++) box(left, [-.117, .05 + i * .034, .11], [.0015, .018, .012], '#5a2a10')
  const green = glossy({ color: '#a8c4b0' }, .4)
  const t = tray(g, .235, .3, green, .545, y + .323, -.33, -.06)
  box(t, [-.119, .004, 0], [.003, .012, .29], '#8e2618')
  heap(t, new T.IcosahedronGeometry(.009, 0), 11, 77, ['#c8741c', '#a85414', '#d89028'], (o, r) => {
    o.position.set((r() - .5) * .18, .011, (r() - .5) * .24)
    o.scale.set(.6 + r(), .5, .6 + r())
  })

  // The purple moulded tray leaning back on the wall behind them.
  const purple = new T.MeshStandardMaterial({ color: '#8a55e0', roughness: .55, emissive: '#160a30' })
  const eggs = place(g, new T.Group(), .645, y + .452, -.14)
  eggs.rotation.z = -.2
  eggs.rotation.x = .16
  rounded(eggs, .012, .29, .25, purple, .004, 0, 0, .004)
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const cup = place(eggs, new T.Mesh(new T.SphereGeometry(.025, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), purple), -.001, .112 - i * .056, -.087 + j * .058)
    cup.rotation.z = Math.PI / 2
    cup.scale.y = .7
  }

  // Folded clear bags piled on the near carton, and one bag of flowers standing between the two.
  const film = new T.MeshStandardMaterial({ map: crinkled(), color: '#dfe4e0', transparent: true, opacity: .46, roughness: .16, depthWrite: false })
  const r = random(79)
  for (let i = 0; i < 5; i++) {
    const sheet = place(g, new T.Mesh(new T.BoxGeometry(.2 - i * .008, .009, .33 - i * .014, 14, 1, 22), film), .575 + (r() - .5) * .02, y + .279 + i * .0135, .11 + (r() - .5) * .03)
    sheet.rotation.y = (r() - .5) * .22
    // Slack film: it lies in creases and droops at the edges.
    const at = sheet.geometry.attributes.position
    for (let k = 0; k < at.count; k++) at.setY(k, at.getY(k) + .006 * Math.sin(at.getX(k) * 60 + i) * Math.sin(at.getZ(k) * 43 + i * 2) - .9 * at.getZ(k) ** 4)
    sheet.geometry.computeVertexNormals()
  }
  rounded(g, .1, .2, .085, film, .52, y + .104, -.15, .03).rotation.y = .2
  pieces(g, 200, 80, r => [.49 + r() * .06, y + .012 + r() * .17, -.175 + r() * .05])

  // The working tray at the front, full of brown dried pieces.
  tray(g, .2, .32, steel, .36, y, .08, .05)
  heap(g, new T.DodecahedronGeometry(.014, 0), 260, 81, ['#8a4a1c', '#a8611f', '#6a3212', '#b87428', '#7a3c10'], (o, r) => {
    const x = (r() - .5) * .16, z = (r() - .5) * .27
    o.position.set(.36 + x, y + .016 + r() * .026 * (1 - Math.abs(z) * 4), .08 + z)
    o.rotation.set(r() * 3, r() * 6, r() * 3)
    o.scale.set(.6 + r() * .9, .5 + r() * .4, .5 + r() * .5)
  }, .35)

  // The small yellow box at the bench end.
  const print = yellowPrint(), side = matte('#c89a14', .6)
  const tall = place(g, new T.Mesh(new T.BoxGeometry(.055, .17, .082), [side, print, side, side, print, side]), .42, y + .086, .355, .24)
  tall.name = 'yellow box'
  // Flowers that have strayed along the bench.
  pieces(g, 50, 82, r => [.27 + r() * .3, y + .007, -.55 + r() * .3])
}

// Scraps, petals, a buff card and the wet black patches the floor keeps.
function floor(g: T.Object3D) {
  const wet = new T.MeshStandardMaterial({ color: '#0b0907', roughness: .08, transparent: true, depthWrite: false, alphaMap: canvasMap(256, 256, c => {
    const r = random(85)
    c.fillStyle = '#000'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.3, d = r() * 80, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, s = 8 + r() * 34
      const gr = c.createRadialGradient(x, y, 0, x, y, s)
      gr.addColorStop(0, '#ffffffb0')
      gr.addColorStop(.75, '#ffffff70')
      gr.addColorStop(1, '#ffffff00')
      c.fillStyle = gr
      c.fillRect(x - s, y - s, s * 2, s * 2)
    }
  }, false) })
  for (const [x, z, w, d, turn] of [[.34, .04, .75, 1.05, .2], [.05, -.55, .7, .6, 1.4]]) {
    const patch = place(g, new T.Mesh(new T.PlaneGeometry(w, d), wet), x, .009 + turn * .001, z)
    patch.rotation.set(-Math.PI / 2, 0, turn)
  }
  const flat = (count: number, seed: number, tints: string[], size: number, where: (r: () => number) => [number, number]) => {
    const scrap = new T.PlaneGeometry(1, .7, 3, 2), at = scrap.attributes.position, s = random(seed + 1)
    for (let i = 0; i < at.count; i++) at.setXYZ(i, at.getX(i) * (.6 + s() * .8), at.getY(i) * (.6 + s() * .8), s() * .22)
    scrap.rotateX(-Math.PI / 2)
    scrap.computeVertexNormals()
    heap(g, scrap, count, seed, tints, (o, r) => {
      const [x, z] = where(r)
      o.position.set(x, .012, z)
      o.rotation.y = r() * 6.3
      o.scale.setScalar(size * (.5 + r()))
    }, .8)
  }
  // White torn paper in front of the stools, pink ones dropped under the bench.
  flat(34, 87, ['#e8e6da', '#cfccc0', '#f2efe4'], .045, r => [-.42 + r() * .5, -.5 + r() * .8])
  pieces(g, 70, 89, r => [.2 + r() * .42, .012, -.6 + r() * 1.2])
  pieces(g, 36, 90, r => [-.5 + r() * .8, .012, -.3 + r() * .95])
  // The one small pink wrapper beside the girl's stool, and a buff card.
  rounded(g, .035, .012, .022, glossy({ color: '#e0609a' }, .3), -.2, .013, .22).rotation.y = .7
  box(g, [-.36, .012, -.06], [.075, .003, .1], worn('#c2a878', 91, .8)).rotation.y = .5
}

export function wrappingBench(g: T.Object3D) {
  bench(g)
  stock(g)
  // The girl's worn red-brown stool, the empty one in front with its laminated top, one behind the woman.
  stool(g, -.06, .04, .4, worn('#7c3420', 93, .45), .12)
  const grain = canvasMap(256, 256, c => {
    const r = random(95)
    c.fillStyle = '#a87c2c'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = i % 3 ? '#5a3a1258' : '#e8c46a40'
      c.lineWidth = 1 + r() * 2.5
      const y = r() * 256
      c.beginPath()
      c.moveTo(0, y)
      c.bezierCurveTo(80, y + r() * 16 - 8, 170, y + r() * 16 - 8, 256, y + r() * 10 - 5)
      c.stroke()
    }
  })
  stool(g, -.16, -.42, .5, glossy({ map: grain }, .5), -.2)
  stool(g, .03, -.94, .44, worn('#5a3018', 96, .5), .3)
  floor(g)
}
