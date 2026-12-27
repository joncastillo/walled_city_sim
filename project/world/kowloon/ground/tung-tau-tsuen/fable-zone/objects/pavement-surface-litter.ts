import * as T from 'three'
import { type Bag, inRect, type Rect, type XYZ } from './lot-9-kit'
import { skin } from './pavement-surface-solid'
import type { R } from './pavement-surface-brush'

// The litter that has height: paper, a fruit box, cans, cigarette ends. Nothing here stands taller than 12 cm.
// Every piece is drawn with the one `things` material and tinted, so the whole lot is a handful of draws.
// REST is the height of the highest flat layer under them; things sit on it.
export const REST = .0084

// A sheet of paper or card lying on the ground, its edges and creases lifted a little.
export function sheet(b: Bag, m: T.Material, rect: Rect, x: number, z: number, w: number, d: number, spin: number, r: R, lift = .012, tint = '#ffffff') {
  const geo = new T.PlaneGeometry(w, d, 6, 4).rotateX(-Math.PI / 2), p = geo.getAttribute('position')
  const fold = r() * 6.3, corner = Math.floor(r() * 4)
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w, v = p.getZ(i) / d, edge = Math.max(Math.abs(u), Math.abs(v)) * 2
    // A crease across the sheet, one corner turned up, and the small buckling of paper that has been wet.
    const curl = ((corner & 1 ? u : -u) + (corner & 2 ? v : -v) > .62 ? 1 : 0) * lift * 1.6
    p.setY(i, REST + lift * (.12 + .3 * Math.abs(Math.sin(u * 5 + fold)) * edge + .25 * r() * edge) + curl)
  }
  geo.computeVertexNormals()
  b.put(m, inRect(geo, rect), { at: [x, 0, z], turn: [0, spin, 0], tint, fixedUV: true })
}

// A sheet screwed up and thrown down.
export function ball(b: Bag, m: T.Material, rect: Rect, x: number, z: number, radius: number, r: R, tint = '#ffffff') {
  const geo = new T.IcosahedronGeometry(radius, 1), p = geo.getAttribute('position'), seed = r() * 50
  // The same corner is stored once for each face that meets there, so the dent is worked out from where it is.
  for (let i = 0; i < p.count; i++) {
    const k = 1 + .3 * Math.sin(p.getX(i) * 310 + seed) * Math.sin(p.getY(i) * 270 + seed * 2) + .14 * Math.sin(p.getZ(i) * 520 + seed)
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .8, p.getZ(i) * k)
  }
  geo.computeVertexNormals()
  b.put(m, inRect(geo, rect), { at: [x, REST + radius * .8, z], turn: [r() * 3, r() * 6, 0], tint, fixedUV: true })
}

function board(b: Bag, m: T.Material, rect: Rect, at: XYZ, size: XYZ, tint: string, turn: XYZ = [0, 0, 0]) {
  b.put(m, inRect(new T.BoxGeometry(...size), rect), { at, turn, tint, fixedUV: true })
}

// A shallow orange box of thin sawn pine, dropped off a barrow: 46 by 31 by 11.5 cm. One side slat has sprung off
// and lies beside it. The stencil on the ends is invented.
export function fruitBox(b: Bag, m: T.Material, x: number, z: number, turn: number, r: R) {
  const L = .46, W = .31, tones = ['#ffffff', '#e6dccb', '#d2c6b0', '#f2ead8']
  const tone = () => tones[Math.floor(r() * tones.length)]
  b.within([x, REST, z], turn, () => {
    // Bottom slats with gaps, on two battens.
    for (const s of [-1, 1]) board(b, m, skin.wood, [s * .17, .006, 0], [.03, .012, W - .02], tone())
    for (let i = 0; i < 5; i++) board(b, m, skin.wood, [0, .0155, -W / 2 + .034 + i * .0605], [L - .004, .007, .05], tone(), [0, (r() - .5) * .02, 0])
    // Ends: two boards each, the upper one stencilled, nailed to corner posts.
    for (const s of [-1, 1]) {
      board(b, m, skin.wood, [s * (L / 2 - .006), .043, 0], [.011, .047, W], tone())
      board(b, m, [skin.woodMarked[0], skin.woodMarked[1], 300, 60], [s * (L / 2 - .006), .0915, 0], [.011, .046, W], tone(), [0, 0, s * .012])
      for (const t of [-1, 1]) board(b, m, skin.wood, [s * (L / 2 - .022), .064, t * (W / 2 - .016)], [.02, .09, .02], tone())
    }
    // Side slats: both on the far side, only the lower one left on the near side.
    board(b, m, skin.wood, [0, .042, W / 2 - .003], [L, .036, .006], tone()); board(b, m, skin.wood, [0, .094, W / 2 - .003], [L, .036, .006], tone())
    board(b, m, skin.wood, [0, .042, -W / 2 + .003], [L, .036, .006], tone())
    // The sprung slat on the ground, split at one end, and the stub still nailed to the post.
    board(b, m, skin.wood, [.06, .004, -W / 2 - .09], [L * .78, .006, .036], tone(), [0, .32, 0])
    board(b, m, skin.wood, [-L / 2 + .04, .094, -W / 2 + .003], [.08, .036, .006], tone(), [0, 0, .1])
  })
}

// A drinks can lying on its side. `crush` is how far a foot has flattened it: 1 is whole.
export function can(b: Bag, m: T.Material, x: number, z: number, turn: number, crush = 1) {
  const rad = .033, long = .115
  b.within([x, REST + rad * crush, z], turn, () => {
    b.put(m, inRect(new T.CylinderGeometry(rad, rad, long, 14, 1, true), skin.can), { turn: [0, 0, Math.PI / 2], size: [crush, 1, 1], fixedUV: true })
    for (const s of [-1, 1]) b.put(m, inRect(new T.CircleGeometry(rad * .96, 14), skin.canEnd), { at: [s * (long / 2 - .003), 0, 0], turn: [0, s * Math.PI / 2, 0], size: [1, crush, 1], fixedUV: true })
  })
}

// A foam lunch box, trodden, its lid torn half off.
export function foamBox(b: Bag, m: T.Material, x: number, z: number, turn: number) {
  b.within([x, REST, z], turn, () => {
    board(b, m, skin.foam, [0, .017, 0], [.19, .034, .13], '#ffffff', [0, 0, .04])
    board(b, m, skin.foam, [.03, .042, -.07], [.185, .006, .12], '#f0eee6', [.5, .12, .06])
  })
}

// An orange, whole or burst under a wheel.
export function orange(b: Bag, m: T.Material, x: number, z: number, squash = 1) {
  b.put(m, inRect(new T.SphereGeometry(.036, 14, 9), skin.peel), { at: [x, REST + .036 * squash, z], size: [squash < 1 ? 1.25 : 1, squash, squash < 1 ? 1.15 : 1], turn: [.4, 1, .2], fixedUV: true })
}

// A cigarette packet trodden nearly flat.
export function packet(b: Bag, m: T.Material, x: number, z: number, turn: number) {
  board(b, m, skin.packet, [x, REST + .006, z], [.086, .011, .056], '#ffffff', [0, turn, .03])
}

type Spot = { p: XYZ, turn?: number, tint?: string, size?: XYZ }
// Many copies in one draw each: cigarette ends, crown caps, bamboo skewers.
export function smalls(b: Bag, m: T.Material, ends: Spot[], caps: Spot[], skewers: Spot[]) {
  const end = new T.CylinderGeometry(.0038, .0038, .027, 6, 1).rotateZ(Math.PI / 2), uv = end.getAttribute('uv'), [ex, ey, ew, eh] = skin.end
  // The drawing runs along the cigarette, so its length is taken from the cylinder's height.
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (ex + uv.getY(i) * ew) / 1024, 1 - (ey + uv.getX(i) * eh) / 1024)
  b.many(m, end, ends)
  b.many(m, inRect(new T.CylinderGeometry(.0135, .0128, .0055, 12), skin.cap), caps)
  b.many(m, inRect(new T.BoxGeometry(.17, .0026, .0026), skin.plain), skewers)
}

// A bar of cast iron: the frame of a cover standing a millimetre or two proud of the slabs.
export function ironBar(b: Bag, m: T.Material, x: number, z: number, w: number, d: number, top: number, spin = 0) {
  const high = top - REST + .0004
  b.put(m, inRect(new T.BoxGeometry(w, high, d), skin.iron), { at: [x, top - high / 2, z], turn: [0, spin, 0], tint: '#4a4540', fixedUV: true })
}
