import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { metreUV, seeded, type Parts, type V3 } from './canvas-lorry-kit'
import { cord } from './kerb-bikes-parts'
import { bikeSkins, cell } from './kerb-bikes-skins'

// A two-wheeled steel handcart of the kind Hong Kong porters push: a flat plate deck on an angle-iron frame, two
// pneumatic wheels on a through axle under the middle so the load balances, two prop legs behind, a low stop rail
// in front and a tall push bar. It travels toward +z; its axle is at z = cart.axle and the wheels stand on y 0.
// The design is typical of the trade, not copied from one cart; the paint and its wear are invented.
export const cart = {
  // Deck: half width, back and front edges, height of its top.
  half: .28, back: .12, front: 1.07, deck: .338, axle: .6,
  // Push bar: height and where it is along z, and the half spacing of a porter's hands on it.
  barY: .985, barZ: -.005, grip: .13,
  wheel: .2, track: .345,
}

let paint: T.MeshStandardMaterial | null = null
// Turquoise works paint over red oxide, mostly worn to the oxide and to rust at edges. One picture to the metre: the cart is a metre long, so no patch
// of wear shows twice along it.
function steel() {
  return paint ??= new T.MeshStandardMaterial({ name: 'handcart-steel', roughness: .62, metalness: .3, side: T.DoubleSide, map: canvasMap(512, 512, c => {
    const r = seeded(401)
    c.fillStyle = '#3f6a64'; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 6000; i++) { c.fillStyle = r() < .5 ? 'rgba(20,40,38,' + r() * .22 + ')' : 'rgba(150,190,180,' + r() * .16 + ')'; c.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3) }
    // Patches worn through to the red oxide undercoat, ragged, some with a core of rust.
    for (let i = 0; i < 110; i++) {
      const x = r() * 512, y = r() * 512, size = 3 + r() * 13
      for (const [tone, scale] of [['rgba(118,62,46,.8)', 1], ['rgba(74,44,28,.85)', .55]] as const) {
        if (scale < 1 && r() < .4) continue
        c.fillStyle = tone; c.beginPath()
        for (let n = 0; n < 9; n++) { const a = n / 9 * 6.283, d = size * scale * (.45 + r() * .75); c.lineTo(x + Math.cos(a) * d * 1.6, y + Math.sin(a) * d * .7) }
        c.fill()
      }
    }
    // Road dirt and oily hand marks over everything.
    for (let i = 0; i < 150; i++) { const x = r() * 512, y = r() * 512, rad = 10 + r() * 40, g = c.createRadialGradient(x, y, 1, x, y, rad); g.addColorStop(0, 'rgba(52,46,38,' + (.12 + r() * .2) + ')'); g.addColorStop(1, 'rgba(52,46,38,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2) }
    for (let i = 0; i < 260; i++) { c.strokeStyle = 'rgba(190,196,188,' + (.1 + r() * .3) + ')'; c.lineWidth = .5 + r(); const x = r() * 512, y = r() * 512; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 40, y + (r() - .5) * 14); c.stroke() }
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(30,26,22,' + (.1 + r() * .2) + ')'; c.beginPath(); c.ellipse(r() * 512, r() * 512, 6 + r() * 24, 4 + r() * 12, r() * 3, 0, 6.3); c.fill() }
  }) })
}

// A small pneumatic barrow wheel: fat tyre on a two-piece pressed steel centre, bolted through.
function wheel(k: Parts, m: T.Material, x: number, face: number) {
  const s = bikeSkins(), r = cart.wheel, t = .045, mid = r - t, section: T.Vector2[] = []
  for (let i = 0; i <= 9; i++) { const a = (-135 + i * 30) * Math.PI / 180; section.push(new T.Vector2(mid + t * Math.cos(a), t * .9 * Math.sin(a))) }
  const tyre = new T.LatheGeometry(section, 30), uv = tyre.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 22, uv.getY(i))
  k.put(s.rubber, tyre.rotateZ(-Math.PI / 2), [x, r, cart.axle])
  const dish = [[.112, -.034], [.118, -.03], [.1, -.012], [.06, -.004], [.034, .016], [.028, .03], [0, .032]].map(([rad, a]) => new T.Vector2(rad, a))
  for (const side of [-1, 1]) k.put(m, metreUV(new T.LatheGeometry(dish, 18), 1), [x, r, cart.axle], [0, 0, -side * Math.PI / 2])
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; k.put(s.alloy, new T.CylinderGeometry(.008, .008, .05, 6).rotateZ(Math.PI / 2), [x, r + Math.sin(a) * .07, cart.axle + Math.cos(a) * .07]) }
  // Washer and split pin outside the hub.
  k.put(s.alloy, new T.CylinderGeometry(.022, .022, .004, 12).rotateZ(Math.PI / 2), [x + face * .036, r, cart.axle])
  k.rod(s.alloy, [x + face * .045, r - .018, cart.axle], [x + face * .045, r + .018, cart.axle], .003, 4, .25)
}

export function handcart(k: Parts) {
  const m = steel(), s = bikeSkins(), c = cart, long = c.front - c.back, mid = (c.front + c.back) / 2
  // Deck plate on its frame of angle iron, with two cross bearers.
  k.box(m, 0, c.deck - .002, mid, c.half * 2, .004, long, [0, 0, 0], 1)
  for (const x of [-1, 1]) { k.box(m, x * (c.half - .002), c.deck - .022, mid, .004, .04, long, [0, 0, 0], 1); k.box(m, x * (c.half - .02), c.deck - .041, mid, .04, .004, long, [0, 0, 0], 1) }
  for (const z of [c.back + .002, c.front - .002]) k.box(m, 0, c.deck - .022, z, c.half * 2, .04, .004, [0, 0, 0], 1)
  for (const z of [c.back + .3, c.axle, c.front - .3]) k.box(m, 0, c.deck - .024, z, c.half * 2 - .01, .04, .005, [0, 0, 0], 1)
  // Axle through two hangers, and the wheels outside the frame.
  for (const x of [-1, 1]) {
    k.box(m, x * (c.half - .012), (c.deck + c.wheel) / 2 - .02, c.axle, .006, c.deck - c.wheel + .03, .09, [0, 0, 0], 1)
    k.box(m, x * (c.half - .012), c.wheel + .1, c.axle + .07, .006, .008, .13, [.9, 0, 0], 1)
    k.box(m, x * (c.half - .012), c.wheel + .1, c.axle - .07, .006, .008, .13, [-.9, 0, 0], 1)
    wheel(k, m, x * c.track, x)
  }
  k.rod(s.alloy, [-c.track - .05, c.wheel, c.axle], [c.track + .05, c.wheel, c.axle], .0125, 10, .25)
  // Prop legs that keep the deck level when the cart is put down; just clear of the road while it is pushed.
  for (const x of [-1, 1]) {
    k.rod(m, [x * (c.half - .03), c.deck - .04, c.back + .09], [x * (c.half - .02), .034, c.back + .05], .014, 8, 1)
    k.box(m, x * (c.half - .02), .031, c.back + .05, .05, .006, .05, [0, 0, 0], 1)
    k.rod(m, [x * (c.half - .03), c.deck - .04, c.back + .3], [x * (c.half - .022), .12, c.back + .058], .008, 6, 1)
  }
  k.rod(m, [-c.half + .023, .13, c.back + .058], [c.half - .023, .13, c.back + .058], .01, 6, 1)
  // Stop rail across the front.
  k.pipe(m, [[-c.half + .015, c.deck, c.front - .015], [-c.half + .015, c.deck + .13, c.front - .005], [c.half - .015, c.deck + .13, c.front - .005], [c.half - .015, c.deck, c.front - .015]], .011, 8, .08, 1)
  // Push bar: one tube bent up from the back corners, leaning toward the porter, braced to the deck sides.
  const bx = c.half - .02
  k.pipe(m, [[-bx, c.deck - .03, c.back + .015], [-bx, c.deck + .3, c.back - .05], [-bx, c.barY - .06, c.barZ + .012], [-bx + .05, c.barY, c.barZ], [bx - .05, c.barY, c.barZ], [bx, c.barY - .06, c.barZ + .012], [bx, c.deck + .3, c.back - .05], [bx, c.deck - .03, c.back + .015]], .0135, 10, .12, 1, false, .025)
  for (const x of [-1, 1]) k.rod(m, [x * bx, c.deck + .36, c.back - .058], [x * bx, c.deck - .01, c.back + .33], .009, 6, 1)
  k.rod(m, [-bx, c.deck + .36, c.back - .06], [bx, c.deck + .36, c.back - .06], .009, 6, 1)
  // Rope hooks welded under the deck edge, three a side.
  for (const x of [-1, 1]) for (const z of hooks) k.pipe(m, [[x * (c.half - .01), c.deck - .04, z - .02], [x * (c.half + .016), c.deck - .05, z - .012], [x * (c.half + .02), c.deck - .028, z], [x * (c.half + .006), c.deck - .014, z + .01]], .005, 5, .4, 1)
  // A spare length of rope coiled over the near upright.
  const P = s.pictures
  for (let i = 0; i < 4; i++) {
    const loop: V3[] = [], n = 14, lean = (i - 1.5) * .012
    for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, rad = .1 + i * .004; loop.push([bx + .016 + lean + Math.cos(a) * .012, c.deck + .5 - rad + Math.cos(a) * rad * 1.25 - .02 * i, c.back - .075 + Math.sin(a) * rad * .5 + lean * .5]) }
    cord(k, P, cell('rope'), loop, .006, 6, .5, .03, true)
  }
}
// Where the rope hooks are along the deck, for the ropes of the load.
export const hooks = [.36, .6, .86]
