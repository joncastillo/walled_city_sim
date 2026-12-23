import { T, box, rod, plaster, tube, place, label, glassCase, random, canvasMap, light, glow, wire, type Shop } from './kit'
import { sections } from '../../shops/shared/said'
import { tag } from '../../../../engine/tag'
import { wares, tinStack, cartons, jar, bottle, board, snackStrip } from './wares'
import { art, artMaterial } from './art'
import { grimy } from './flour-wear'
import { glossy } from '../../../../materials/shop-reflection'
import { concreteFloor } from '../../../../materials/concrete'

// Painted sign wall between a stair and a narrow lit store, after P28. The wall paint and the door post
// are redrawn from the photograph itself.
// Soot at the foot, rain runs and flaked paint over the sign.
function wear(w: number, h: number) {
  const map = canvasMap(384, 544, c => {
    const W = c.canvas.width, H = c.canvas.height, r = random(281)
    c.clearRect(0, 0, W, H)
    for (let i = 0; i < 30; i++) {
      const x = r() * W, run = c.createLinearGradient(0, 0, 0, H * .7)
      run.addColorStop(0, '#3a2a1a66')
      run.addColorStop(1, '#3a2a1a00')
      c.fillStyle = run
      c.fillRect(x, 0, 2 + r() * 7, H * (.2 + r() * .5))
    }
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = i % 4 ? '#cdb58a77' : '#3a2c1a44'
      c.fillRect(r() * W, r() * H, 1 + r() * 4, 1 + r() * 3)
    }
    for (let i = 0; i < 12; i++) {
      let x = r() < .5 ? r() * W * .12 : r() * W, y = r() * H
      c.fillStyle = i % 3 ? '#8a7858aa' : '#4a3f3099'
      for (let j = 0; j < 30; j++) {
        c.fillRect(x, y, 3 + r() * 9, 3 + r() * 7)
        x += (r() - .5) * 12
        y += (r() - .5) * 12
      }
    }
    const foot = c.createLinearGradient(0, H * .72, 0, H)
    foot.addColorStop(0, '#22190f00')
    foot.addColorStop(1, '#22190fcc')
    c.fillStyle = foot
    c.fillRect(0, H * .72, W, H * .28)
  })
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .9 }))
}

export function redSign(): Shop {
  const g = new T.Group(), r = random(77), dark = grimy('#2c2a26', 11, { dirt: 1.2, flour: 0, smooth: true }), pale = grimy('#5f7c7a', 12, { dirt: 1.3, flour: 0, smooth: true })
  const said = sections(tag(g, 'lane-heung-chai-wall'))
  const floor = concreteFloor()
  floor.color.set('#5e574c')
  box(g, [.15, -.04, -.7], [4.9, .08, 1.4], floor)

  // Stair recess: six steps up to a landing under a lamp.
  for (let i = 0; i < 6; i++) box(g, [-1.48 - i * .045, (i + 1) * .11, -.2 - i * .22], [1.5 - i * .13, (i + 1) * .22, .22], plaster('#2a241e', 13 + i, 2.4))
  // The stair's own dark cheek leans in from the right, stepped against the flight.
  const cheek = new T.Shape([[-.68, 0], [-.68, 2.7], [-.88, 2.7], [-.92, 1.55], [-.84, .95], [-.77, .42], [-.72, 0]].map(([x, y]) => new T.Vector2(x, y)))
  place(g, new T.Mesh(new T.ShapeGeometry(cheek), plaster('#1c1a18', 62, 2)), 0, 0, -.02)
  box(g, [-1.48, 2.0, -1.66], [1.5, 1.34, .08], pale)
  box(g, [-1.48, .66, -1.66], [1.5, 1.32, .08], dark)
  box(g, [-2.29, 1.35, -.82], [.12, 2.7, 1.76], dark)
  box(g, [-.62, 1.35, -.74], [.14, 2.7, 1.5], dark)
  const lamp = new T.Group()
  place(g, lamp, 0, 0, 0)
  box(lamp, [-1.32, 2.57, -1.56], [.34, .1, .08], glow('#dff4ee', 1.7))
  light(lamp, [-1.35, 2.4, -1.3], '#6fb4c8', 2.2, 2.6)
  light(lamp, [-.95, .75, -.25], '#ff7a14', 1.5, 1.6)

  // The painted panel on its pier, with a meter and a drain pipe over it.
  box(g, [.23, 1.35, -.18], [1.56, 2.7, .32], dark)
  // The paint stands narrower and lower than the pier, under the pipes.
  const panel = tag(place(g, new T.Group(), .23 * .14, -.13, 0), 'lane-heung-chai-sign')
  panel.scale.set(.86, .88, 1)
  place(panel, art('sign-wall', 1.22, 1.72), .23, 1.2, -.012)
  // The painted ground runs on a little past the lettering on the left.
  const margin = art('sign-wall', .09, 1.72), uv = margin.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, .93 + uv.getX(i) * .06)
  place(panel, margin, -.425, 1.2, -.012)
  // The whole board leans a little, as the lettering does in the photograph.
  panel.rotation.z = .03
  place(panel, wear(1.22, 1.72), .23, 1.2, -.01)
  // The paint stops on a slant at the foot: the right side ends well above the left.
  const skirt = new T.Shape([[-.63, -.02], [-.63, -.01], [.05, 0], [.38, .03], [.48, .08], [.63, .27], [.63, -.02]].map(([x, y]) => new T.Vector2(x, y)))
  place(panel, new T.Mesh(new T.ShapeGeometry(skirt), plaster('#2e2a24', 14, 2)), .23, .34, -.006)
  const shadow = canvasMap(256, 256, c => {
    const fall = c.createLinearGradient(0, 0, 256, 60)
    fall.addColorStop(.1, '#08060400')
    fall.addColorStop(.6, '#08060488')
    fall.addColorStop(1, '#080604e4')
    c.fillStyle = fall
    c.fillRect(0, 0, 256, 256)
  })
  place(panel, new T.Mesh(new T.PlaneGeometry(1.22, 1.72), new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false })), .23, 1.2, -.004)
  // Lamp light from the lane falls in a broken stripe up the stair treads.
  const patch = canvasMap(128, 128, c => {
    const s = random(417)
    for (let i = 0; i < 420; i++) {
      c.fillStyle = `rgba(255,${110 + s() * 60},20,${.03 + s() * .09})`
      const x = 64 + (s() - .5) * 62, y = 6 + s() * 116
      c.fillRect(x, y, 8 + s() * 30, 5 + s() * 16)
    }
  })
  const stripe = (w: number, h: number, x: number, y: number, z: number, strength: number) => {
    place(g, new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: patch, opacity: strength, transparent: true, depthWrite: false, blending: T.AdditiveBlending })), x, y, z)
  }
  for (let i = 0; i < 6; i++) stripe(.34, .2, -1.05 + i * .01, i * .22 + .12, -.087 - i * .22, .6 - i * .05)
  stripe(.36, .3, -.98, 1.45, -1.617, .45)
  // The bent conduit and hood of the stair lamp.
  wire(g, [[-1.66, 2.75, -1.5], [-1.68, 2.5, -1.46], [-1.55, 2.47, -1.5], [-1.45, 2.57, -1.53]], .045, '#0d0c0b')
  // Grime run down the stair wall.
  const grime = canvasMap(256, 256, c => {
    const s = random(418)
    for (let i = 0; i < 60; i++) {
      c.fillStyle = '#0a10122a'
      c.fillRect(s() * 256, s() * 90, 2 + s() * 8, 50 + s() * 190)
    }
    const foot = c.createLinearGradient(0, 130, 0, 256)
    foot.addColorStop(0, '#080a0a00')
    foot.addColorStop(1, '#080a0ad0')
    c.fillStyle = foot
    c.fillRect(0, 130, 256, 126)
  })
  place(g, new T.Mesh(new T.PlaneGeometry(1.5, 1.34), new T.MeshStandardMaterial({ map: grime, transparent: true, depthWrite: false })), -1.48, 1.99, -1.612)

  box(g, [-.05, 1.45, .03], [.2, .36, .07], '#1c1a16')
  place(g, label('2338', .12, .05, '#1c1a16', '#d8d0b8', 322), -.05, 1.35, .067)
  rod(g, [-.05, 1.63, .05], [-.05, 1.82, .05], .006, '#0e0c0a', 5)
  said('lane-heung-chai-wall')
  // Old paste patches and dark knobs on the paint.
  for (const [x, y, rx, ry, seed] of [[-.075, .23, .048, .056, 1], [.235, 1.42, .03, .05, 2]] as const) {
    const q = random(seed + 4400), shape = new T.Shape(Array.from({ length: 11 }, (_, i) => {
      const a = i / 11 * Math.PI * 2, k = .75 + q() * .4
      return new T.Vector2(Math.cos(a) * rx * k, Math.sin(a) * ry * k)
    }))
    place(g, new T.Mesh(new T.ShapeGeometry(shape), plaster('#4a4640', 90 + seed, 2)), x, y, .006)
  }
  box(g, [.52, 1.5, .005], [.15, .4, .03], '#2b241a')
  rod(g, [.175, .0, .05], [.175, 1.72, .05], .014, '#3a372e')
  wire(g, [[.175, 1.72, .05], [.13, 1.82, .06], [.0, 1.84, .06]], .014, '#3a372e')
  for (const y of [1.5, 1.56]) rod(g, [.175, y, .05], [.175, y + .03, .05], .02, '#8a6a3a', 8)
  for (let i = 0; i < 7; i++) wire(g, [[-2.3, 2.62 - i * .02, .04 + i * .02], [-.6 + i * .12, 2.14 + r() * .24, .08], [.9, 2.42 - r() * .2, .06], [2.6, 2.56 - i * .03, .1]], .006 + (i % 3) * .004, '#14120f')
  light(g, [-.7, 1.45, .65], '#ff6a0c', 5.4, 2.4)
  said('lane-heung-chai-sign')
  // A thick sleeve of pipes sags across the top of the sign and over the store mouth, with sacking above it.
  for (let i = 0; i < 9; i++) {
    const q = random(i + 3600), y = 2.02 + i * .045, z = .1 + (i % 3) * .08
    wire(g, [[-.62, y + .28 + q() * .06, z], [.2, y + .08 - q() * .05, z + .04], [1.1, y - .05, z], [2.0, y - .12 - q() * .04, z + .03], [3.0, y - .28, z]], .022 + q() * .026, ['#14120f', '#2a241c', '#1c1c1a', '#35281a'][i % 4])
  }
  box(g, [2.18, 2.14, .06], [1.6, .46, .03], plaster('#171a1c', 61, 2))
  // Blotched, orange-stained foot and left edge of the paint.
  const blot = canvasMap(256, 384, c => {
    const s = random(4300)
    for (let i = 0; i < 520; i++) {
      const x = s() < .5 ? s() ** 2 * 120 : s() * 256, y = s() * 384
      c.fillStyle = i % 3 ? 'rgba(90,40,10,.09)' : 'rgba(30,18,10,.12)'
      c.beginPath()
      c.ellipse(x, y, 3 + s() * 14, 3 + s() * 22, 0, 0, Math.PI * 2)
      c.fill()
    }
  })
  tag(place(g, new T.Mesh(new T.PlaneGeometry(1.05, 1.5), new T.MeshStandardMaterial({ map: blot, transparent: true, depthWrite: false })), .23, .93, -.002), 'lane-heung-chai-sign')
  // Broken, gritty step edges and what has drifted onto them.
  for (let i = 0; i < 6; i++) for (let k = 0; k < 26; k++) {
    const q = random(i * 40 + k + 3100)
    box(g, [-2.18 + q() * (1.3 - i * .1), (i + 1) * .22 + .006 - (k % 3 ? 0 : .02), -.09 - i * .22 - (k % 3 ? q() * .18 : -.002)], [.015 + q() * .07, .008 + q() * .014, .01 + q() * .02], ['#1c1812', '#5a4c3c', '#2e261c', '#776650'][k % 4])
  }
  // Loose service pipes and meter leads bunched over the sign and down the pier's edges.
  for (let i = 0; i < 16; i++) {
    const q = random(i + 3300), x = -.62 + (i % 2) * 1.72 + q() * .12, top = 2.7, low = .2 + q() * 1.9
    wire(g, [[x, top, .02], [x + (q() - .5) * .08, (top + low) / 2, .03 + q() * .04], [x + (q() - .5) * .14, low, .012]], .004 + q() * .008, ['#17150f', '#2c2a22', '#4a3c28'][i % 3])
  }
  for (let i = 0; i < 12; i++) {
    const q = random(i + 3400), y = 2.2 + q() * .45
    rod(g, [-2.3 + q(), y + q() * .15, .05 + q() * .25], [.4 + q() * 2.4, y - q() * .2, .05 + q() * .25], .008 + q() * .018, ['#14120f', '#24211b', '#3a352a'][i % 3], 7)
  }

  // Door post with the shop name cut into black lacquer.
  tag(box(g, [1.13, 1.08, -.1], [.38, 2.16, .2], '#1e2224'), 'lane-heung-chai-post')
  const post = art('sign-post', .29, 1.62)
  post.traverse(o => { if (o instanceof T.Mesh) { o.material = (o.material as T.MeshStandardMaterial).clone(); (o.material as T.MeshStandardMaterial).color.multiplyScalar(.45) } })
  post.scale.set(1.22, 1, 1)
  tag(place(g, post, 1.14, 1.2, .002), 'lane-heung-chai-post')
  said('lane-heung-chai-wall')
  // Stock crowding the store floor and hanging strips over its mouth.
  for (let i = 0; i < 70; i++) {
    const q = random(i + 3800), x = 1.34 + q() * .36, y = .0 + q() * .55, z = -.12 - q() * .3
    box(g, [x, y + .03, z], [.04 + q() * .07, .03 + q() * .06, .04 + q() * .06], ['#3a4a44', '#6a5a3a', '#5a2a22', '#8a8a7a', '#2a3a52'][i % 5]).rotation.y = (q() - .5) * .8
  }
  for (let i = 0; i < 12; i++) snackStrip(g, 1.6 + i * .075, 1.55 - (i % 3) * .08, -.1 - (i % 2) * .05, 2 + (i % 2), [wares.snack, wares.candy, wares.soap, wares.maling, wares.fish][i % 5], 3900 + i)

  // The store: white shelving lit by a tube, a glass counter and hanging snacks.
  const x0 = 1.3, x1 = 2.95, back = -1.05
  box(g, [(x0 + x1) / 2, 1.05, back - .05], [x1 - x0, 2.1, .1], '#c9cfbd')
  box(g, [x1 + .05, 1.05, back / 2], [.1, 2.1, -back], '#b9bfae')
  // The store's other side wall runs from behind the door post to the back.
  box(g, [x0 - .05, 1.08, (back - .2) / 2], [.1, 2.16, -back - .2], '#a9af9e')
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
  for (let i = 0; i < 4; i++) jar(g, 1.5 + i * .14, .82 + (i % 2) * .02, -.55, .055, .11, ['#a8522a', '#b9942c', '#7a3a20', '#b0602c'][i], i % 2 ? '#a92a1e' : '#c6a53c', 30 + i)
  box(g, [1.72, .4, -.55], [.62, .84, .22], '#4a3a28')
  // Sunkist cartons on the top shelf, a Yakult tower and Cadbury bars on the counter, a Coca-Cola chest.
  cartons(g, wares.sunkist, 1.6, 1.86, back + .15, 4, 1, [.14, .13, .12], 340)
  const yakult = artMaterial('yakult', 3), foil = glossy({ color: '#b3261e' }, .3)
  for (let row = 0; row < 5; row++) for (let i = 0; i < 5 - row; i++) {
    const x = 1.83 + row * .021 + i * .042, y = .8 + row * .075
    rod(g, [x, y, -.2], [x, y + .062, -.2], .02, yakult, 12)
    rod(g, [x, y + .062, -.2], [x, y + .072, -.2], .012, foil, 8)
  }
  cartons(g, wares.chocolate, 1.76, .8, -.08, 2, 2, [.11, .035, .05], 341)
  box(g, [1.43, .32, -.05], [.22, .64, .22], '#5a1512')
  tag(place(g, art('cola-chest', .18, .23), 1.43, .36, .062), 'lane-heung-chai-cola')
  box(g, [1.95, .006, .16], [1.1, .012, .34], '#1f4a78')
  // Snacks clipped to a hanging frame.
  const brass = '#d09a2c'
  rod(g, [1.62, 1.48, -.18], [2.12, 1.48, -.18], .006, brass, 6)
  rod(g, [1.86, 1.48, -.18], [1.86, 2.14, -.18], .003, brass, 4)
  rod(g, [2.14, 1.66, -.3], [2.86, 1.66, -.3], .005, brass, 6)
  for (let i = 0; i < 12; i++) snackStrip(g, 2.16 + i * .06, 1.65, -.3 + (i % 3) * .03, 2 + (i % 4 === 0 ? 1 : 0), [wares.gum, wares.snack, wares.sardine, wares.candy][i % 4], 360 + i)
  // Stock stacked along the far end of the counter.
  for (const [i, y] of [.18, .46, .74, 1.0].entries()) for (let k = 0; k < 3; k++) cartons(g, stock[(k + i * 3) % stock.length], 2.6 + k * .12, y, -.24 - (i % 2) * .08, 1, 2, [.105, .13 + (k % 2) * .05, .16], 380 + i * 4 + k)
  for (let i = 0; i < 9; i++) snackStrip(g, 1.62 + i * .062, 1.47, -.18 + (i % 2) * .03, 2 + (i % 3 === 0 ? 1 : 0), [wares.snack, wares.gum, wares.candy, wares.sardine][i % 4], 310 + i)
  tube(g, 1.92, 2.08, -.3, 1.0, 4.4, '#dcf6ee')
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
  // Old posters scraped off the stair wall: ragged paper and ghosts of their print.
  const scraps = canvasMap(256, 256, k => {
    const q = random(91)
    k.clearRect(0, 0, 256, 256)
    for (let i = 0; i < 620; i++) {
      const column = Math.floor(q() * 3), x = 62 + column * 52 + (q() - .5) * 40, y = 26 + q() ** 1.3 * 200
      k.fillStyle = ['#3d3a2e88', '#2c241c66', '#8a8a7455', '#5a3a2a55'][i % 4]
      k.beginPath()
      k.ellipse(x, y, 1 + q() * 5, 1 + q() * 9, q() * 3, 0, Math.PI * 2)
      k.fill()
    }
  })
  place(g, new T.Mesh(new T.PlaneGeometry(.8, .72), new T.MeshStandardMaterial({ map: scraps, transparent: true, depthWrite: false, roughness: 1 })), -1.6, 2.02, -1.614)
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
