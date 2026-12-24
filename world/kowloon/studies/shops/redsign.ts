import { T, box, rod, plaster, tube, place, glassCase, random, canvasMap, light, glow, wire, type Shop } from './kit'
import { sections } from '../../shops/shared/said'
import { tag } from '../../../../engine/tag'
import { wares, tinStack, cartons, jar, bottle, board, snackStrip } from './wares'
import { art, artMaterial } from './art'
import { namePost } from './redsign-post'
import { colaChest } from './cola-chest'
import { pouch } from './rice-hanging'
import { paintedPanel, fuseBox } from './redsign-panel'
import { sootedRender, landingWall, stairFlight } from './redsign-wall'
import { callBox } from '../../../../components/props/call-box'
import { glossy } from '../../../../materials/shop-reflection'
import { reclaimed } from '../../../../materials/reclaimed'
import { concreteFloor } from '../../../../materials/concrete'

// Painted sign wall between a stair and a narrow lit store, after P28. The wall paint and the door post
// are redrawn from the photograph itself.

// Copies of the materials that give back some of their own colour, so shared ones stay as they are elsewhere.
function lit(parts: T.Object3D[], strength: number) {
  const copies = new Map<T.Material, T.Material>()
  const glowing = (m: T.Material) => {
    const s = m as T.MeshStandardMaterial
    if (!('emissive' in s) || s.transparent || s.emissive.getHex()) return m
    if (!copies.has(m)) {
      const copy = s.clone()
      copy.emissive.copy(s.color).multiply(new T.Color('#e4f4ee'))
      copy.emissiveMap = s.map
      copy.emissiveIntensity = strength
      copies.set(m, copy)
    }
    return copies.get(m)!
  }
  for (const part of parts) part.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    o.material = Array.isArray(o.material) ? o.material.map(glowing) : glowing(o.material)
  })
}

export function redSign(): Shop {
  const g = new T.Group(), r = random(77), dark = sootedRender(7)
  const said = sections(tag(g, 'lane-heung-chai-wall'))
  const floor = concreteFloor()
  floor.color.set('#5e574c')
  box(g, [.15, -.04, -.7], [4.9, .08, 1.4], floor)

  // Stair recess: six steps up to a landing under a lamp.
  stairFlight(g)
  // The stair's own dark cheek leans in from the right, stepped against the flight.
  const cheek = new T.Shape([[-.68, 0], [-.68, 2.7], [-.88, 2.7], [-.92, 1.55], [-.84, .95], [-.77, .42], [-.72, 0]].map(([x, y]) => new T.Vector2(x, y)))
  const flank = new T.ExtrudeGeometry(cheek, { depth: .07, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 })
  const flankUV = flank.attributes.uv
  for (let i = 0; i < flankUV.count; i++) flankUV.setY(i, flankUV.getY(i) / 2.7)
  place(g, new T.Mesh(flank, sootedRender(2)), 0, 0, -.09)
  box(g, [-1.48, .66, -1.66], [1.5, 1.32, .08], sootedRender(3))
  box(g, [-1.48, 2.0, -1.66], [1.5, 1.36, .08], sootedRender(3))
  // The lamp-lit wall of the photograph is the flight's left side: it is what a walker sees up the stair.
  place(g, landingWall(1.66, 2.6), -2.228, 1.32, -.8, Math.PI / 2)
  box(g, [-2.29, 1.35, -.82], [.12, 2.7, 1.76], sootedRender(4))
  box(g, [-.62, 1.35, -.74], [.14, 2.7, 1.5], sootedRender(5))
  const lamp = new T.Group()
  place(g, lamp, 0, 0, 0)
  // The tube hangs crooked from one end of its rusty hood.
  const fitting = place(lamp, new T.Group(), -1.32, 2.55, -1.53, .28)
  fitting.rotation.z = -.19
  box(fitting, [0, .045, -.012], [.42, .06, .11], '#2c2a24').rotation.x = .3
  rod(fitting, [-.17, 0, .018], [.17, 0, .018], .022, glow('#dff4ee', 1.9), 10)
  for (const x of [-.18, .18]) box(fitting, [x, .004, .012], [.026, .06, .06], '#4a463a')
  light(lamp, [-1.35, 2.4, -1.3], '#6fb4c8', 2.2, 2.6)
  light(lamp, [-.95, .75, -.25], '#ff7a14', 1.5, 1.6)

  // The painted panel on its pier, with a call box and a drain pipe over it.
  box(g, [.23, 1.35, -.18], [1.56, 2.7, .32], sootedRender(6))
  // The paint stands narrower and lower than the pier, under the pipes.
  const panel = tag(place(g, new T.Group(), .23 * .14, -.13, 0), 'lane-heung-chai-sign')
  panel.scale.set(.86, .88, 1)
  place(panel, paintedPanel(), 0, 0, -.012)
  // The whole board leans a little, as the lettering does in the photograph.
  panel.rotation.z = .03
  // Lamp light from the lane falls in a broken stripe up the stair treads.
  // Its edges are soft and broken, where bars, flex and the worn nosings get in the way.
  const patch = canvasMap(128, 128, c => {
    const s = random(417)
    for (let i = 0; i < 260; i++) {
      const x = 64 + (s() - .5) * (s() * 90), y = 64 + (s() - .5) * 104, reach = 3 + s() ** 2 * 18
      const bloom = c.createRadialGradient(x, y, 0, x, y, reach)
      bloom.addColorStop(0, `rgba(255,${104 + s() * 66},18,${.05 + s() * .16})`)
      bloom.addColorStop(1, 'rgba(255,120,20,0)')
      c.fillStyle = bloom
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    c.globalCompositeOperation = 'destination-out'
    c.lineCap = 'round'
    for (let i = 0; i < 5; i++) {
      c.strokeStyle = `rgba(0,0,0,${.4 + s() * .5})`
      c.lineWidth = 3 + s() * 7
      c.beginPath(); c.moveTo(0, s() * 128); c.lineTo(128, s() * 128); c.stroke()
    }
  })
  const stripe = (w: number, h: number, x: number, y: number, z: number, strength: number) => {
    place(g, new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: patch, opacity: strength, transparent: true, depthWrite: false, blending: T.AdditiveBlending })), x, y, z)
  }
  for (let i = 0; i < 6; i++) stripe(.4 - (i % 3) * .06, .24, -1.05 + i * .012 + (i % 2) * .035, i * .22 + .1, -.062 - i * .22, .95 - i * .09)
  stripe(.42, .42, -.98, 1.47, -1.617, .7)
  // The bent conduit and hood of the stair lamp.
  wire(g, [[-1.66, 2.75, -1.5], [-1.68, 2.5, -1.46], [-1.55, 2.47, -1.5], [-1.45, 2.57, -1.53]], .045, '#0d0c0b')
  // The store's call box hangs over the first character of its name, as in the photograph.
  place(panel, callBox('5138', .21, .36, .5), -.105, 1.775, .012)
  said('lane-heung-chai-wall')
  // Grey-blue paper patches pasted over the paint, one across 煙 and one between 士 and 多.
  for (const [x, y, rx, ry, seed, z] of [[.066, 1.76, .034, .094, 1, -.004], [.205, 1.8, .048, .07, 2, -.006], [-.127, .555, .072, .064, 3, -.005]] as const) {
    const q = random(seed + 4400), shape = new T.Shape(Array.from({ length: 15 }, (_, i) => {
      const a = i / 15 * Math.PI * 2, k = .7 + q() * .5
      return new T.Vector2(Math.cos(a) * rx * k, Math.sin(a) * ry * k)
    }))
    place(panel, new T.Mesh(new T.ShapeGeometry(shape), plaster('#4c5052', 90 + seed, 2)), x, y, z)
  }
  place(g, fuseBox(), .44, 1.42, .012)
  // The drain conduit down the board, held by two brass clips and bending away at the head.
  rod(g, [.16, .0, .05], [.16, 1.72, .05], .016, '#363a3a')
  wire(g, [[.16, 1.72, .05], [.12, 1.81, .075], [.02, 1.85, .085]], .016, '#363a3a')
  for (const y of [1.37, 1.43]) rod(g, [.16, y, .05], [.16, y + .024, .05], .021, '#9a7a40', 10)
  for (const y of [.5, 1.04]) box(g, [.16, y, .04], [.062, .016, .026], '#2a2620')
  for (let i = 0; i < 7; i++) wire(g, [[-2.3, 2.62 - i * .02, .04 + i * .02], [-.6 + i * .12, 2.14 + r() * .24, .08], [.9, 2.42 - r() * .2, .06], [2.6, 2.56 - i * .03, .1]], .006 + (i % 3) * .004, '#14120f')
  light(g, [-.7, 1.45, .65], '#ff6a0c', 5.4, 2.4)
  said('lane-heung-chai-sign')
  // A thick sleeve of pipes sags across the top of the sign and over the store mouth, with sacking above it.
  for (let i = 0; i < 9; i++) {
    const q = random(i + 3600), y = 2.02 + i * .045, z = .1 + (i % 3) * .08
    wire(g, [[-.62, y + .28 + q() * .06, z], [.2, y + .08 - q() * .05, z + .04], [1.1, y - .05, z], [2.0, y - .12 - q() * .04, z + .03], [3.0, y - .28, z]], .022 + q() * .026, ['#14120f', '#2a241c', '#1c1c1a', '#35281a'][i % 4])
  }
  box(g, [2.18, 2.14, .06], [1.6, .46, .03], plaster('#171a1c', 61, 2))
  // Loose service pipes and meter leads bunched over the sign and down the pier's edges.
  for (let i = 0; i < 16; i++) {
    const q = random(i + 3300), x = -.62 + (i % 2) * 1.5 + q() * .06, top = 2.7, low = .2 + q() * 1.9
    wire(g, [[x, top, .02], [x + (q() - .5) * .08, (top + low) / 2, .03 + q() * .04], [x + (q() - .5) * .14, low, .012]], .004 + q() * .008, ['#17150f', '#2c2a22', '#4a3c28'][i % 3])
  }
  for (let i = 0; i < 12; i++) {
    const q = random(i + 3400), y = 2.2 + q() * .45
    rod(g, [-2.3 + q(), y + q() * .15, .05 + q() * .25], [.4 + q() * 2.4, y - q() * .2, .05 + q() * .25], .008 + q() * .018, ['#14120f', '#24211b', '#3a352a'][i % 3], 7)
  }

  // Door post with the shop name cut into black lacquer.
  tag(place(g, namePost(), 1.13, 0, 0), 'lane-heung-chai-post')
  said('lane-heung-chai-wall')
  // Stock crowding the store floor and hanging strips over its mouth.
  const storeFrom = g.children.length
  for (let i = 0; i < 70; i++) {
    const q = random(i + 3800), x = 1.34 + q() * .36, y = .0 + q() * .55, z = -.12 - q() * .3
    box(g, [x, y + .03, z], [.04 + q() * .07, .03 + q() * .06, .04 + q() * .06], ['#3a4a44', '#6a5a3a', '#5a2a22', '#8a8a7a', '#2a3a52'][i % 5]).rotation.y = (q() - .5) * .8
  }
  for (let i = 0; i < 12; i++) snackStrip(g, 1.6 + i * .075, 1.55 - (i % 3) * .08, -.1 - (i % 2) * .05, 2 + (i % 2), [wares.snack, wares.candy, wares.soap, wares.maling, wares.fish][i % 5], 3900 + i, 1.5)

  // The store: white shelving lit by a tube, a glass counter and hanging snacks.
  const x0 = 1.3, x1 = 2.95, back = -1.05
  box(g, [(x0 + x1) / 2, 1.05, back - .05], [x1 - x0, 2.1, .1], plaster('#dde0d0', 71, .7))
  box(g, [x1 + .05, 1.05, back / 2], [.1, 2.1, -back], plaster('#d2d6c6', 72, .9))
  // The store's other side wall runs from behind the door post to the back.
  box(g, [x0 - .05, 1.08, (back - .2) / 2], [.1, 2.16, -back - .2], plaster('#c4c8b8', 73, 1.1))
  box(g, [1.01 + (x1 + .1 - 1.01) / 2, 2.43, -.5], [x1 + .1 - 1.01, .54, 1.2], dark)
  const stock = [wares.maling, wares.sardine, wares.fish, wares.milk, wares.ovaltine, wares.fruit, wares.soap, wares.candy]
  for (const [row, y] of [.16, .46, .76, 1.06, 1.34, 1.6, 1.86].entries()) {
    board(g, x0, x1, y, back + .1, .2, '#d6dac8')
    let x = x0 + .04
    for (let i = 0; x < x1 - .14; i++) {
      const ware = stock[(row * 3 + i) % stock.length], kind = (row + i) % 4
      if (kind === 0) { tinStack(g, ware, x, y, back + .12, 3, 2, .024, .05, row * 10 + i); x += .17 }
      else if (kind === 1) { cartons(g, ware, x, y, back + .12, 3, 2, [.045, .085, .1], row * 10 + i); x += .17 }
      else if (kind === 2) { for (let j = 0; j < 3; j++) bottle(g, x + .03 + j * .052, y, back + .12, .2, ['#c8d4c0', '#5a2a10', '#d99a2a'][j], ware); x += .18 }
      else { cartons(g, ware, x, y, back + .12, 2, 3, [.07, .055, .1], row * 10 + i); x += .17 }
    }
  }
  for (const [row, y] of [.16, .46, .76, 1.06, 1.34, 1.6, 1.86].entries()) for (let i = 0; i < 35; i++) {
    const x = x0 + .04 + i * .046, tall = .04 + r() * .09
    if (r() < .8) box(g, [x, y + tall / 2, back + .05 + r() * .03], [.036, tall, .05], ['#b9402e', '#d8d2bc', '#2e6a4a', '#d0a02c', '#2c5590', '#e4e0d0'][(row * 5 + i) % 6])
    if (i % 2) cartons(g, stock[(row + i) % stock.length], x - .02, y, back + .18, 1, 1 + (i % 3 === 0 ? 1 : 0), [.04, .035, .05], row * 40 + i)
  }
  for (const x of [x0 + .02, 1.92, 2.45, x1 - .02]) box(g, [x, 1.02, back + .2], [.022, 2.04, .016], '#dfe2d2')
  for (const [row, y] of [.16, .46, .76, 1.06, 1.34, 1.6, 1.86].entries()) for (let i = 0; i < 90; i++) {
    const x = x0 + .03 + r() * (x1 - x0 - .08), h = .025 + r() * .06
    box(g, [x, y + h / 2, back + .19 + r() * .035], [.018 + r() * .03, h, .012], ['#e4e0d0', '#b9402e', '#d0a02c', '#2e6a4a', '#2c5590', '#d8d2bc', '#c46a7a'][(row * 3 + i) % 7])
  }
  // Glass counter at the front right.
  box(g, [2.13, .09, -.2], [.82, .18, .36], '#2a241c')
  place(g, glassCase(.82, .62, .36, '#d2d4c8'), 2.13, .18, -.2)
  for (const [i, y] of [.19, .49].entries()) for (let k = 0; k < 7; k++) cartons(g, stock[(k * 3 + i) % stock.length], 1.76 + k * .105, y, -.22, 1, 2 + (k % 2), [.095, .065, .2], 300 + i * 10 + k)
  // This shop is placed at half width, so round goods sit in holders that are twice as wide.
  const sweets = place(g, new T.Group(), 1.7, 0, -.55)
  sweets.scale.x = 2
  for (let i = 0; i < 3; i++) jar(sweets, (i - 1) * .11, .82, 0, .048, .12, ['#a8522a', '#b9942c', '#7a3a20'][i], i % 2 ? '#a92a1e' : '#c6a53c', 30 + i)
  box(g, [1.72, .4, -.55], [.66, .84, .24], reclaimed(1))
  // Sunkist cartons on the top shelf, a Yakult tower and Cadbury bars on the counter, a Coca-Cola chest.
  cartons(g, wares.sunkist, 1.6, 1.86, back + .15, 4, 1, [.14, .13, .12], 340)
  const yakult = artMaterial('yakult', 3), foil = glossy({ color: '#b3261e' }, .3)
  const tower = place(g, new T.Group(), 1.914, 0, -.2)
  tower.scale.x = 2
  for (let row = 0; row < 5; row++) for (let i = 0; i < 5 - row; i++) {
    const x = (row * .5 + i - 2) * .042, y = .8 + row * .075
    rod(tower, [x, y, 0], [x, y + .062, 0], .02, yakult, 12)
    rod(tower, [x, y + .062, 0], [x, y + .072, 0], .012, foil, 8)
  }
  cartons(g, wares.chocolate, 1.76, .8, -.08, 2, 2, [.11, .035, .05], 341)
  tag(place(g, colaChest(), 1.43, 0, -.05), 'lane-heung-chai-cola')
  box(g, [1.95, .006, .16], [1.1, .012, .34], '#1f4a78')
  // Snacks clipped to a hanging frame.
  const brass = '#d09a2c'
  rod(g, [1.62, 1.48, -.18], [2.12, 1.48, -.18], .006, brass, 6)
  rod(g, [1.86, 1.48, -.18], [1.86, 2.14, -.18], .003, brass, 4)
  rod(g, [2.14, 1.66, -.3], [2.86, 1.66, -.3], .005, brass, 6)
  for (let i = 0; i < 12; i++) snackStrip(g, 2.16 + i * .06, 1.65, -.3 + (i % 3) * .03, 2 + (i % 4 === 0 ? 1 : 0), [wares.gum, wares.snack, wares.sardine, wares.candy][i % 4], 360 + i, 1.6)
  // Stock stacked along the far end of the counter.
  for (const [i, y] of [.18, .46, .74, 1.0].entries()) for (let k = 0; k < 3; k++) cartons(g, stock[(k + i * 3) % stock.length], 2.6 + k * .12, y, -.24 - (i % 2) * .08, 1, 2, [.105, .13 + (k % 2) * .05, .16], 380 + i * 4 + k)
  for (let i = 0; i < 9; i++) snackStrip(g, 1.62 + i * .062, 1.47, -.18 + (i % 2) * .03, 2 + (i % 3 === 0 ? 1 : 0), [wares.snack, wares.gum, wares.candy, wares.sardine][i % 4], 310 + i, 1.6)
  // Clear bags of dried goods and sweets knotted up among the strips, no two hung at one height.
  for (let i = 0; i < 16; i++) {
    const q = random(i + 3700), x = 1.62 + i * .08 + q() * .03, y = 1.5 + (i % 3) * .11 + q() * .08, z = -.24 - (i % 2) * .09, size = .032 + q() * .022
    pouch(g, x, y, z, size, size * 2.5, ['#d8d4c4', '#c48a4a', '#a84a38', '#8fa08a'][i % 4], 700 + i)
    rod(g, [x, y + size * 2.4, z], [x + (q() - .5) * .03, 2.14, z], .0014, '#4a4438', 3)
  }
  tube(g, 1.92, 2.08, -.3, 1.0, 4.4, '#dcf6ee')
  // The study keeps one lamp, so the store's own tube light is carried on its surfaces.
  lit(g.children.slice(storeFrom), .24)
  said('lane-heung-chai-store')
  // A striped plastic tarp slung over the front.
  const tarp = new T.PlaneGeometry(2.7, 1.0, 60, 8), at = tarp.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), t = y / 1.0 + .5
    // Slung from the wall, sagging towards the store side.
    at.setXYZ(i, x, -(1 - t) * (.16 + .16 * (x / 2.7 + .5)) - .05 * Math.sin((x / 2.7 + .5) * Math.PI * 3) ** 2 * (1 - t), (1 - t) * .32 + Math.sin(x * 23 + t * 5) * .015)
  }
  tarp.computeVertexNormals()
  const stripes = canvasMap(256, 64, c => {
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? '#1b2638' : '#2e3234'
      c.fillRect(i * 16, 0, 16, 64)
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = '#0d0c0a33'
      c.fillRect(r() * 256, r() * 64, 2 + r() * 8, 1 + r() * 3)
    }
  })
  // The black overhang: bamboo, flex and rubbish lodged above the lane.
  for (let i = 0; i < 46; i++) {
    const x = -.6 + r() * 2.0, y = 2.3 + r() * .5, z = .03 + r() * .28, run = .3 + r() * .8
    rod(g, [x, y, z], [x + run, y - .1 - r() * .2, z + (r() - .5) * .25], .008 + r() * .022, ['#15120e', '#221c14', '#0e0c0a'][i % 3], 6)
  }
  box(g, [.3, 2.86, .08], [3.8, .3, .46], '#0c0b09')
  place(g, new T.Mesh(tarp, new T.MeshStandardMaterial({ map: stripes, side: T.DoubleSide, roughness: .6 })), 1.0, 2.5, -.02)
  // A second, lower awning of patched sheet hangs out over the lane and cuts off the top of the view.
  const hang = new T.PlaneGeometry(3.9, .95, 90, 14), cloth = hang.attributes.position
  for (let i = 0; i < cloth.count; i++) {
    const x = cloth.getX(i), t = cloth.getY(i) / .95 + .5
    const sag = .1 * Math.sin(x * 2.3 + 1) + .05 * Math.sin(x * 7.1) + Math.max(0, x - .2) * .11
    cloth.setXYZ(i, x, (t - 1) * .2 - sag * (1 - t) + .02 * Math.sin(x * 31 + t * 9), (1 - t) * .72 + .025 * Math.sin(x * 17 + t * 23))
  }
  hang.computeVertexNormals()
  place(g, new T.Mesh(hang, new T.MeshStandardMaterial({ map: stripes, color: '#77706a', side: T.DoubleSide, roughness: .5 })), 1.0, 2.66, .04)
  for (const [y, z, rad] of [[2.3, .62, .04], [2.42, .7, .022], [2.52, .42, .03]]) rod(g, [-.9, y + .1, z], [2.95, y - .26, z + .03], rad, '#1d1812', 8)
  for (let i = 0; i < 40; i++) {
    const x = -.7 + r() * 3.5, y = 2.5 - Math.max(0, x - .2) * .11 - r() * .08
    rod(g, [x, y, .5 + r() * .22], [x + (r() - .5) * .16, y - .06 - r() * .22, .55 + r() * .2], .002 + r() * .007, '#14110d', 4)
  }
  return { group: g, footprint: { width: 5.4, depth: 2.4 }, solids: [[-2.35, -.55, -1.75, -.1], [-.55, 1.32, -1.75, 0], [1.3, 3.0, -1.05, 0]] }
}
