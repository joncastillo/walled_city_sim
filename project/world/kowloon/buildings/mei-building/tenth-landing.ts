// The narrow landing on 10/F between the stair door and the two rooftop households: a cement screed, the slab of the
// added roof overhead with its shoring and water pipes, one bare bulb, and what the two families leave outside their
// doors. No photograph shows it: everything is inferred from how the added storeys were lived in. Room metres: x 0 to
// 3.35 east from the flat with the bunk, z 0 to 1.12 south from the stair wall.
import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../../engine/objects'
import { about } from '../../../../../engine/tag'
import { cornerBulb } from './corner-bulb'
import { add, bar, block, broomAt, cord, finish, grounded, onWall, sandals } from './flat-kit'
import { slabCeiling } from './flat-shell'
import { floorPlan } from './layout'
import { floorY } from './plan'
import { landingLamp } from './tenth-lamps'
import { landingWalls } from './tenth-landing-walls'

export const passage = { wide: 3.35, deep: 1.12, high: 2.52 }

// Trowelled cement, poured by the tenants: patched, cracked, dark along the walls and polished where feet go.
function screed(g: T.Object3D) {
  const { wide, deep } = passage, s = 440, w = Math.round(wide * s), h = Math.round(deep * s), r = random(1010)
  // Between the stair door and the two flat doors.
  const walked = [[[2.75, 0], [2.7, .6]], [[2.7, .6], [.72, .62]], [[.72, .62], [.7, 1.12]], [[.72, .62], [0, .58]]] as const
  const dab = (c: CanvasRenderingContext2D, x: number, y: number, rad: number, colour: string) => {
    const g = c.createRadialGradient(x, y, 0, x, y, rad)
    g.addColorStop(0, colour)
    g.addColorStop(1, colour.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  const cracks = Array.from({ length: 5 }, (_, i) => {
    let x = [.3, 1.7, 2.2, 3.1, 1.1][i] * s, y = i % 2 ? h : 0, a = i % 2 ? -1.4 : 1.2
    return Array.from({ length: 34 }, () => [x += Math.cos(a += (r() - .5) * .9) * 11, y += Math.sin(a) * 11])
  })
  const line = (c: CanvasRenderingContext2D, points: number[][], colour: string, width: number) => {
    c.strokeStyle = colour
    c.lineWidth = width
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.stroke()
  }
  const map = canvasMap(w, h, c => {
    c.fillStyle = '#8a867b'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 420; i++) dab(c, r() * w, r() * h, 20 + r() * 110, r() < .55 ? '#2a261e2c' : '#c4bfae24')
    // Grit and sand showing through the cement face.
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = r() < .6 ? `rgba(40,36,28,${r() * .5})` : `rgba(212,204,180,${r() * .45})`
      c.fillRect(r() * w, r() * h, 1 + r() * r() * 4, 1 + r() * r() * 3)
    }
    // Arcs left by the float.
    for (let i = 0; i < 150; i++) {
      c.strokeStyle = r() < .5 ? '#ffffff0d' : '#00000012'
      c.lineWidth = 2 + r() * 8
      c.beginPath(); const a = r() * 7; c.arc(r() * w, r() * h, 30 + r() * 120, a, a + .6 + r()); c.stroke()
    }
    // A later repair, greyer and not quite level with the rest.
    c.beginPath()
    for (let i = 0; i < 70; i++) {
      const turn = i / 70 * Math.PI * 2, out = .82 + .12 * Math.sin(turn * 3 + 1) + .08 * Math.sin(turn * 7) + r() * .1
      c.lineTo((1.78 + Math.cos(turn) * .38 * out) * s, (.48 + Math.sin(turn) * .34 * out) * s)
    }
    c.closePath()
    c.fillStyle = '#6f716b70'; c.fill()
    c.strokeStyle = '#3a362c70'; c.lineWidth = 2; c.stroke()
    for (const crack of cracks) line(c, crack, '#2b261ec0', 1.6)
    // Worn smooth and dark with grease from the soles.
    for (const [[ax, az], [bx, bz]] of walked) for (let k = 0; k <= 22; k++) {
      const x = (ax + (bx - ax) * k / 22) * s + (r() - .5) * 50, y = (az + (bz - az) * k / 22) * s + (r() - .5) * 50
      dab(c, x, y, .2 * s, '#3d352722')
      if (k % 3 === 0) line(c, [[x, y], [x + (r() - .5) * 50, y + (r() - .5) * 50]], '#d8d0b844', 1)
    }
    // Dirt banked along the walls, water by the window end and by the drum.
    for (let x = 0; x < w; x += 16) for (const y of [0, h]) dab(c, x + r() * 16, y, 34 + r() * 50, '#1a130ba0')
    for (let y = 0; y < h; y += 16) for (const x of [0, w]) dab(c, x, y, 34 + r() * 50, '#1a130ba0')
    for (const [x, z, rad] of [[3.2, .55, .28], [1.5, .2, .2]]) for (let k = 0; k < 9; k++)
      dab(c, (x + (r() - .5) * rad) * s, (z + (r() - .5) * rad) * s, rad * s * (.3 + r() * .5), '#20251c55')
    // Spat seeds, gum and the odd drip of red from door papers.
    for (let i = 0; i < 60; i++) {
      c.fillStyle = ['#1b1710', '#2a241a', '#6b2a1c', '#c9bd9a'][i % 7 === 0 ? 2 : i % 4 === 0 ? 3 : i % 2]
      c.beginPath(); c.ellipse(r() * w, r() * h, 1.5 + r() * 5, 1.5 + r() * 3, r() * 3, 0, 7); c.fill()
    }
  })
  const bump = canvasMap(w, h, c => {
    c.fillStyle = '#808080'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = r() < .5 ? '#00000050' : '#ffffff50'
      c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3)
    }
    for (let i = 0; i < 260; i++) dab(c, r() * w, r() * h, 8 + r() * 60, r() < .5 ? '#00000030' : '#ffffff30')
    for (const crack of cracks) line(c, crack, '#303030', 2.4)
  })
  bump.colorSpace = T.NoColorSpace
  const skin = new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.2, roughness: .72, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .02 })
  const shape = new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2)
  add(g, shape, skin, [wide / 2, .003, deep / 2])
}

// Cigarette ends, peel and a torn slip swept against the walls.
function litter(g: T.Object3D) {
  const r = random(77), paper = finish('#c9c0a4', .9), filter = finish('#b07a42', .9), peel = finish('#c2761f', .7)
  for (let i = 0; i < 14; i++) {
    const x = .15 + r() * 3.1, z = i % 2 ? .03 + r() * .1 : 1.09 - r() * .1, turn = r() * 3
    // Keep the two flat doorways and the stair door swept.
    if (z < .3 && x > 2.3 || z > .8 && x > .28 && x < 1.14) continue
    if (i % 4 === 3) { block(g, [x, .006, z], [.05 + r() * .03, .002, .035], paper, turn); continue }
    if (i % 5 === 4) { block(g, [x, .008, z], [.04, .006, .018], peel, turn); continue }
    for (const [from, long, m] of [[-.02, .032, paper], [.012, .016, filter]] as const)
      bar(g, [x + Math.cos(turn) * from, .007, z + Math.sin(turn) * from], [x + Math.cos(turn) * (from + long), .007, z + Math.sin(turn) * (from + long)], .0042, m, 8)
  }
}

// Water came up by one public pipe or a shared tank and was carried or hosed in: galvanised runs under the slab, a
// stop cock and a hose looped down to the drum.
function services(g: T.Object3D) {
  const galv = finish('#7d8078', .45, .75), rust = finish('#6e4026', .8, .3), hose = finish('#3f6a52', .45), brass = finish('#8f7134', .4, .8)
  for (const [z, y, radius] of [[.07, 2.34, .022], [.145, 2.39, .014]]) {
    bar(g, [0, y, z], [3.35, y, z], radius, galv, 14)
    for (let x = .35; x < 3.3; x += .78) {
      bar(g, [x - .02, y, z], [x + .02, y, z], radius + .007, rust, 14)
      block(g, [x, (y + 2.52) / 2, z], [.014, 2.52 - y, .004], rust)
    }
    for (const x of [1.05, 2.05]) bar(g, [x - .03, y, z], [x + .03, y, z], radius + .006, galv, 14)
  }
  // The branch down the brickwork to the tap over the drum.
  bar(g, [1.5, 2.34, .07], [1.5, 1.02, .07], .013, galv)
  for (const y of [1.3, 1.95]) block(g, [1.5, y, .045], [.055, .018, .05], rust)
  bar(g, [1.5, 1.02, .07], [1.5, 1.02, .16], .013, brass)
  bar(g, [1.5, 1.02, .14], [1.5, 1.065, .14], .006, brass)
  block(g, [1.5, 1.07, .14], [.05, .008, .012], finish('#8c2a1e', .5, .3))
  bar(g, [1.5, 1.02, .16], [1.5, .975, .165], .01, brass)
  cord(g, [[1.5, .978, .165], [1.56, .86, .2], [1.66, .9, .1], [1.68, 1.28, .05], [1.73, 1.34, .045], [1.8, 1.15, .05], [1.74, .9, .06], [1.66, 1.02, .065]], .011, hose)
  bar(g, [1.7, 1.33, .01], [1.7, 1.33, .07], .007, rust)
}

// A plastic drum of stored water with its lid ajar and an enamel ladle on it: the supply stopped often.
function drum(g: T.Object3D, x: number, z: number) {
  const blue = finish('#2d5a86', .42), lid = finish('#27496c', .5), enamel = finish('#d8d5c4', .25, .1)
  const profile = [[0, 0], [.135, 0], [.15, .025], [.152, .16], [.158, .172], [.152, .186], [.152, .38], [.158, .392], [.15, .406], [.14, .52], [.152, .535], [.135, .54]]
  add(g, new T.LatheGeometry(profile.map(([u, v]) => new T.Vector2(u, v)), 36), blue, [x, .004, z])
  add(g, new T.CylinderGeometry(.152, .156, .032, 36), lid, [x + .012, .552, z]).rotation.z = .035
  add(g, new T.TorusGeometry(.04, .007, 6, 24).rotateX(Math.PI / 2), lid, [x - .04, .57, z + .03])
  add(g, new T.CylinderGeometry(.052, .042, .05, 24, 1, true), enamel, [x + .045, .598, z - .02])
  add(g, new T.CircleGeometry(.043, 24).rotateX(-Math.PI / 2), enamel, [x + .045, .575, z - .02])
  bar(g, [x + .09, .614, z - .02], [x + .19, .632, z + .02], .007, enamel)
  add(g, new T.TorusGeometry(.052, .0035, 6, 30).rotateX(Math.PI / 2), finish('#2f3f6a', .3), [x + .045, .624, z - .02])
  grounded(g, x, z, .28, .28)
}

// A low two-board rack of shoes.
function shoeRack(g: T.Object3D, x: number) {
  const wood = finish('#6b4c30', .65, 0, 'wood')
  for (const u of [x - .27, x + .27]) block(g, [u, .15, .11], [.028, .3, .2], wood)
  for (const y of [.075, .25]) for (const z of [.05, .11, .17]) block(g, [x, y, z], [.56, .014, .045], wood)
  // Heels out, toes to the wall.
  const shoe = (u: number, y: number, colour: string, long: number) => {
    const upper = finish(colour, .5), sole = finish('#2a221a', .8)
    for (const s of [-1, 1]) {
      block(g, [u + s * .042, y + .007, .115], [.07, .012, long], sole)
      add(g, new T.SphereGeometry(.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(.068, .1, long * .96), upper, [u + s * .042, y + .012, .115])
      add(g, new T.CircleGeometry(.021, 16).rotateX(-Math.PI / 2).scale(1, 1, 1.5), finish('#140f0a', 1), [u + s * .042, y + .0625, .135])
    }
  }
  shoe(x - .16, .258, '#2b2420', .17)
  shoe(x + .08, .258, '#7a2620', .13)
  shoe(x - .09, .083, '#c9c3ae', .15)
  sandals(g, x + .16, .13, .05, '#2f5d74')
  g.children[g.children.length - 1].position.y = .082
  grounded(g, x, .11, .56, .2)
}

// Bamboo washing poles, stood in the corner until they go out of a window.
function poles(g: T.Object3D) {
  const bamboo = finish('#a89255', .55, 0, 'wood'), knot = finish('#6e5a30', .7, 0, 'wood')
  for (const [x, z, tx, tz, long] of [[.1, .14, .03, .035, 2.22], [.16, .09, .09, .028, 2.05], [.07, .21, .022, .12, 2.14]]) {
    const at = (t: number): [number, number, number] => [x + (tx - x) * t, long * t + .004, z + (tz - z) * t]
    bar(g, at(0), at(1), .015, bamboo, 12)
    for (let t = .09; t < 1; t += .17) bar(g, at(t), at(t + .006), .0175, knot, 12)
  }
  grounded(g, .11, .14, .12, .12)
}

// Empty soft-drink bottles in a crate, waiting for the deposit.
function bottles(g: T.Object3D, x: number, z: number) {
  const crate = finish('#9a3427', .5), glass = new T.MeshStandardMaterial({ color: '#4f7a5c', roughness: .08, metalness: .1, transparent: true, opacity: .55 })
  const w = .22, d = .34
  block(g, [x, .012, z], [w, .016, d], crate)
  for (const y of [.075, .15]) {
    for (const s of [-1, 1]) block(g, [x + s * w / 2, y, z], [.012, .03, d], crate)
    for (const s of [-1, 1]) block(g, [x, y, z + s * d / 2], [w, .03, .012], crate)
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) block(g, [x + sx * w / 2, .085, z + sz * d / 2], [.016, .16, .016], crate)
  const profile = [[0, 0], [.029, 0], [.031, .012], [.031, .13], [.012, .18], [.011, .225], [.014, .228], [.014, .236], [.009, .236]]
  const bottle = new T.LatheGeometry(profile.map(([u, v]) => new T.Vector2(u, v)), 16)
  for (const [i, sx, sz] of [[0, -1, -1], [1, 1, -1], [2, -1, 0], [3, 1, 1], [4, -1, 1], [5, 1, 0]])
    if (i !== 5) add(g, bottle, glass, [x + sx * .048, .022, z + sz * .095])
  grounded(g, x, z, w, d)
}

// A taped carton by the stair door with a vacuum flask of boiled water stood on it.
function flaskOnBox(g: T.Object3D, x: number, z: number) {
  const card = finish('#9a7a4c', .95, 0, 'wood'), red = finish('#8a2c24', .3, .3), tin = finish('#b4b4a8', .3, .8)
  block(g, [x, .104, z], [.3, .2, .2], card, .06)
  block(g, [x, .205, z], [.304, .002, .05], finish('#b69a62', .4), .06)
  add(g, new T.CylinderGeometry(.062, .062, .27, 24), red, [x, .347, z])
  for (const y of [.224, .47]) add(g, new T.CylinderGeometry(.064, .064, .024, 24), tin, [x, y, z])
  add(g, new T.CylinderGeometry(.035, .06, .045, 24), tin, [x, .504, z])
  add(g, new T.CylinderGeometry(.028, .028, .038, 18), finish('#8a6a42', .9, 0, 'wood'), [x, .545, z])
  cord(g, [[x + .058, .45, z], [x + .11, .43, z], [x + .11, .31, z], [x + .06, .28, z]], .009, tin)
  grounded(g, x, z, .3, .2)
}

export function tenthLanding(parent: T.Object3D) {
  const spot = floorPlan(10)[0], y = floorY(10), g = new T.Group()
  g.position.set(spot.x, y, spot.z)
  g.userData.storey = 10
  g.userData.excludeFromBake = true
  parent.add(g)
  about(g, 'home-roof-extension', () => {
    screed(g)
    slabCeiling(g, { size: [passage.wide, passage.deep], rects: [[0, passage.wide, 0, passage.deep]] }, 1012, [[.5, .3, .5], [2.9, .9, .4]], [[1.67, .5, .7]])
    // Offcut beams propping the added roof.
    const beam = finish('#5d4630', .85, 0, 'wood')
    for (const x of [.11, 1.67, 3.24]) block(g, [x, 2.465, passage.deep / 2], [.095, .11, passage.deep], beam)
    services(g)
    drum(g, 1.5, .17)
    shoeRack(g, .62)
    poles(g)
    // Against the stair door's near jamb: the family's flask stool is kept clear of the way.
    flaskOnBox(g, 2.06, .13)
    bottles(g, 3.2, .42)
    broomAt(onWall(g, { from: [3.35, 0], to: [3.35, 1.12] }), 1.0)
    litter(g)
    landingWalls(g)
  })
  // The one bulb, with its lead run along the slab to a switch beside the washing flat's door.
  const bulb = cornerBulb(landingLamp, y + passage.high, spot.z + passage.deep - .04, spot.x + 2)
  bulb.userData.storey = 10
  bulb.userData.excludeFromBake = true
  bulb.traverse(o => { o.userData.excludeFromBake = true })
  about(bulb, 'room-bulb', () => {})
  parent.add(bulb)
}
