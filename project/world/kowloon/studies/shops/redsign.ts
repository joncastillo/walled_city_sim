import { T, box, rod, plaster, place, random, canvasMap, light, glow, wire, type Shop } from './kit'
import { sections } from '../../shops/shared/said'
import { tag } from '../../../../../engine/tag'
import { cornerStock } from './redsign-shelves'
import { namePost } from './redsign-post'
import { colaChest } from './cola-chest'
import { paintedPanel } from './redsign-panel'
import { darkStrip, signPole, signHead, signPlinth } from './redsign-fittings'
import { sootedRender, landingWall, stairFlight, stairHead, headWall, wallBox, wallUV, lampSpill } from './redsign-wall'
import { storeGoods } from './redsign-store'
import { storeExtras, nextFront, shopLintel, sideRack } from './redsign-goods'
import { pierFittings } from './redsign-pier'
import { looseCorner } from './redsign-posters'
import { callBox } from '../../../../components/props/call-box'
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

// Inferred fitting behind the sloping lintel, forward of the snack rail.
// The housing hangs from the soffit at 2.16 m. Work in lane metres.
function storeTube(g: T.Group) {
  const lamp = place(g, new T.Group(), 2.1, 1.95, -.23)
  lamp.scale.x = 2
  const enamel = plaster('#c7c6ae', 2882, .55)
  const socket = plaster('#aca78f', 2883, .35)
  const ferrule = new T.MeshStandardMaterial({ color: '#908e82', metalness: .45, roughness: .38 })
  const map = canvasMap(32, 256, c => {
    const fade = c.createLinearGradient(0, 0, 0, 256)
    for (const [stop, tone] of [[0, '#66594b'], [.035, '#bdbdaf'], [.1, '#f5fff9'],
      [.92, '#f5fff9'], [.98, '#c4c4b7'], [1, '#827264']] as const) fade.addColorStop(stop, tone)
    c.fillStyle = fade
    c.fillRect(0, 0, 32, 256)
  })
  const glass = new T.MeshStandardMaterial({
    map, emissive: '#dcf6ee', emissiveMap: map, emissiveIntensity: 2.4, roughness: .24,
  })
  box(lamp, [0, .047, 0], [.644, .034, .068], enamel)
  rod(lamp, [-.287, 0, 0], [.287, 0, 0], .016, glass, 20)
  for (const side of [-1, 1]) {
    const x = side * .31
    rod(lamp, [side * .2874, 0, 0], [side * .299, 0, 0], .0166, ferrule, 20)
    box(lamp, [x, .004, 0], [.021, .051, .043], socket)
    rod(lamp, [x, .014, .022], [x, .014, .023], .003, ferrule)
    box(lamp, [side * .219, .137, 0], [.018, .145, .027], enamel)
  }
  light(lamp, [0, -.12, 0], '#dcf6ee', 4.4, 5)
}

export function redSign(): Shop {
  const g = new T.Group(), r = random(77), dark = sootedRender(7)
  const said = sections(tag(g, 'lane-heung-chai-wall'))
  const floor = concreteFloor()
  floor.color.set('#5e574c')
  box(g, [.15, -.04, -.7], [4.9, .08, 1.4], floor)

  // Stair recess: the flight climbs under a lamp to a dark doorway.
  stairFlight(g)
  stairHead(g)
  // The stair's own dark cheek leans in from the right, stepped against the flight.
  const cheek = new T.Shape([[-.68, 0], [-.68, 2.7], [-.88, 2.7], [-.92, 1.55], [-.84, .95], [-.77, .42], [-.72, 0]].map(([x, y]) => new T.Vector2(x, y)))
  const flank = new T.ExtrudeGeometry(cheek, { depth: .07, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 })
  // It stands just clear of the lowest nosing.
  wallUV(flank, [0, 0, -.056])
  place(g, new T.Mesh(flank, sootedRender(2)), 0, 0, -.056)
  // The back wall reaches the right-hand wall, so no slot shows past the steps.
  wallBox(g, [-1.46, .66, -1.66], [1.54, 1.32, .08], sootedRender(3))
  headWall(g, lampSpill(3, .8))
  // The lamp-lit wall of the photograph is the flight's left side: it is what a walker sees up the stair.
  place(g, landingWall(1.66, 2.6), -2.228, 1.32, -.8, Math.PI / 2)
  wallBox(g, [-2.29, 1.35, -.82], [.12, 2.7, 1.76], sootedRender(4))
  wallBox(g, [-.62, 1.35, -.8045], [.14, 2.7, 1.629], sootedRender(5))
  // Two leads climb the blue wall beside the flight, sagging between their clips.
  const slope = (z: number) => 1.02 - z * .95
  for (const [lift, radius, colour] of [[0, .0055, '#24211b'], [.045, .0035, '#5a5244']] as const) {
    const run = [-.04, -.3, -.56, -.83, -1.1, -1.36, -1.6]
    wire(g, run.flatMap((z, i): [number, number, number][] => i ? [[-2.214, slope((z + run[i - 1]) / 2) + lift - .03 - .022 * Math.sin(i * 2.7 + lift * 40), (z + run[i - 1]) / 2], [-2.216, slope(z) + lift, z]] : [[-2.216, slope(z) + lift, z]]), radius, colour)
    // Thin galvanised saddles bent over each lead and nailed at both feet.
    for (const z of run.slice(1, -1)) {
      const y = slope(z) + lift, t = radius + .002
      wire(g, [[-2.224, y - t - .004, z], [-2.216, y - t, z], [-2.216 + t, y, z], [-2.216, y + t, z], [-2.224, y + t + .004, z]], .0018, '#6d6a60')
    }
  }
  // Corners of the scraped bills still lifting, on a sheet of the same plane as the blue wall.
  const loose = place(g, new T.Group(), -2.228, 0, 0, Math.PI / 2)
  for (const [z, y, seed] of [[-.34, 1.7, 2931], [-.66, 2.04, 2932], [-.9, 2.12, 2933], [-1.15, 2.32, 2934], [-.27, 1.52, 2935]]) looseCorner(loose, -z, y, seed)
  // The box they come out of, by the mouth of the stair.
  const boxY = slope(-.04) + .025, case_ = plaster('#8a8678', 95, 2.4)
  box(g, [-2.208, boxY, -.03], [.034, .12, .085], case_)
  box(g, [-2.188, boxY, -.03], [.006, .108, .073], case_)
  for (const y of [-.042, .042]) rod(g, [-2.185, boxY + y, -.03], [-2.181, boxY + y, -.03], .006, '#2a241c', 8)
  // A torn red bill left on the wall the flight climbs to.
  const torn = new T.Shape([[-.09, .02], [-.05, .075], [-.02, .04], [.035, .06], [.05, .005], [.11, -.03], [.03, -.045], [0, -.015], [-.06, -.035]].map(([x, y]) => new T.Vector2(x, y)))
  place(g, new T.Mesh(new T.ShapeGeometry(torn), plaster('#7a2e1e', 2851, 2)), -2.03, 2.4, -1.617).rotation.z = -.4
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
  wallBox(g, [.23, 1.35, -.18], [1.56, 2.7, .32], sootedRender(6))
  // The paint stands narrower and lower than the pier, under the pipes, above a dark splashed plinth.
  const panel = tag(place(g, new T.Group(), 0, .096, 0), 'lane-heung-chai-sign')
  panel.scale.set(1.06, .84, 1)
  place(panel, paintedPanel(), 0, 0, -.012)
  // The whole board leans a little, as the lettering does in the photograph.
  panel.rotation.z = .015
  signPlinth(g)
  // The bent conduit and hood of the stair lamp.
  wire(g, [[-1.66, 2.69, -1.5], [-1.68, 2.5, -1.46], [-1.55, 2.47, -1.5], [-1.45, 2.57, -1.53]], .011, '#23211c')
  // The store's call box hangs over the first character of its name, as in the photograph.
  place(g, callBox('5138', .27, .3, .5), -.135, 1.585, .004)
  pierFittings(g)
  said('lane-heung-chai-wall')
  // Set out from the paint, so its back clears the uneven face.
  place(g, darkStrip(), .52, 1.6, -.005)
  signPole(g, .16, .055)
  signHead(g)
  for (let i = 0; i < 7; i++) wire(g, [[-2.3, 2.62 - i * .02, .04 + i * .02], [-.6 + i * .12, 2.14 + r() * .24, .08], [.9, 2.42 - r() * .2, .06], [2.6, 2.56 - i * .03, .1]], .006 + (i % 3) * .004, '#14120f')
  light(g, [-.7, 1.45, .65], '#ff6a0c', 5.4, 2.4)
  said('lane-heung-chai-sign')
  // A thick sleeve of pipes sags across the top of the sign and over the store mouth, with sacking above it.
  for (let i = 0; i < 9; i++) {
    const q = random(i + 3600), y = 2.02 + i * .045, z = .17 + (i % 3) * .06
    wire(g, [[-.62, 2.46 + i * .028 + q() * .02, z], [.2, 2.33 + i * .038 - q() * .03, z + .04], [1.1, y + .2, z], [2.0, y + .07 - q() * .04, z], [3.0, y - .1, z]], .022 + q() * .026, ['#14120f', '#2a241c', '#1c1c1a', '#35281a'][i % 4])
  }
  shopLintel(g)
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
  tag(place(g, namePost(), 1.124, 0, 0), 'lane-heung-chai-post')
  said('lane-heung-chai-wall')
  // The store: white shelving lit by a tube, glass counters and hanging snacks.
  const storeFrom = g.children.length
  const x0 = 1.3, x1 = 2.95, back = -1.05
  // The back wall stays in the shadow of its shelves, so the white boards and the goods stand out.
  box(g, [(x0 + x1) / 2, 1.05, back - .05], [x1 - x0, 2.1, .1], plaster('#8b8d80', 71, .7))
  box(g, [x1 + .05, 1.05, back / 2], [.1, 2.1, -back], plaster('#8f9284', 72, .9))
  // The store's other side wall runs from behind the door post to the back.
  box(g, [x0 - .05, 1.08, (back - .2) / 2], [.1, 2.16, -back - .2], plaster('#888b7d', 73, 1.1))
  box(g, [1.01 + (x1 + .1 - 1.01) / 2, 2.43, -.5], [x1 + .1 - 1.01, .54, 1.2], dark)
  // Shelves, stock, hanging snacks and the bottle tower on the counter. Built in true metres and stretched
  // twice as wide, as the shop is placed at half width.
  const shelves = place(g, cornerStock(), x0, 0, 0)
  shelves.scale.x = 2
  // The counters and their goods, and the Coca-Cola chest.
  storeGoods(g, x0)
  storeExtras(g)
  sideRack(g)
  tag(place(g, colaChest(), 1.57, 0, -.095), 'lane-heung-chai-cola')
  box(g, [1.95, .006, .16], [1.1, .012, .34], '#1f4a78')
  storeTube(g)
  nextFront(g)
  // The study keeps one lamp, so the store's own tube light is carried on its surfaces.
  lit(g.children.slice(storeFrom), .08)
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
  box(g, [.3, 2.86, .08], [3.8, .3, .46], dark)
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
