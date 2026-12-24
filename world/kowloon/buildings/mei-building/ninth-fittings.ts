// Small things of the two 9/F wash rooms, which the brush workers use. Added after the floor was lit, so lit live.
// Placed against the Blender wash room parts (tools-project/blender/b1/wc.py). All inferred. Keyed by review name.
import * as T from 'three'
import { box, paint, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { floorY, toilets } from './plan'

const floor9 = floorY(9)
type Room = typeof toilets[number]
type Kit = { g: T.Group, t: Room, mid: number, wet: number, floor: number, r: () => number }

let damp: T.Material | undefined
const water = () => damp ??= new T.MeshStandardMaterial({ color: '#171a17', roughness: .05, metalness: .25, transparent: true,
  opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
function slop(g: T.Object3D, x: number, y: number, z: number, radius: number) {
  const patch = new T.Mesh(new T.CircleGeometry(radius, 20), water())
  patch.rotation.x = -Math.PI / 2
  patch.scale.y = .7
  patch.position.set(x, y, z)
  g.add(patch)
}

// A scrub brush from the benches: a shouldered wooden back and rows of fibre tufts, standing on its bristles.
function scrubBrush(g: T.Object3D, x: number, y: number, z: number, turn: number, r: () => number) {
  const brush = new T.Group()
  box(brush, [0, .038, 0], [.052, .02, .13], paint('#8a6236'))
  for (const s of [-1, 1]) rod(brush, [0, .028, s * .065], [0, .048, s * .065], .026, paint('#8a6236'), 12)
  for (let row = -2; row <= 2; row++) for (let k = -5; k <= 5; k++) {
    const u = row * .0105, v = k * .0115
    rod(brush, [u * 1.12 + (r() - .5) * .004, 0, v * 1.05], [u, .029, v], .0032, paint(k % 3 ? '#b59a62' : '#94784a'), 5)
  }
  brush.position.set(x, y, z)
  brush.rotation.y = turn
  g.add(brush)
}

// Nothing is reflected in the game, so the glass carries a dim picture of the workshop behind the viewer.
let mirrored: T.Material | undefined
const shavingGlass = () => mirrored ??= new T.MeshStandardMaterial({ roughness: .08, emissive: '#ffffff', emissiveIntensity: .32,
  emissiveMap: canvasMap(128, 180, c => {
    const wall = c.createLinearGradient(0, 0, 90, 180)
    wall.addColorStop(0, '#9aa39a'); wall.addColorStop(.55, '#5d655c'); wall.addColorStop(1, '#22241f')
    c.fillStyle = wall; c.fillRect(0, 0, 128, 180)
    c.fillStyle = 'rgba(40,30,20,.55)'; c.fillRect(72, 40, 34, 140)
    c.fillStyle = 'rgba(255,226,170,.5)'; c.beginPath(); c.arc(34, 30, 9, 0, 7); c.fill()
    for (let i = 0; i < 420; i++) {
      const edge = i % 2 ? (i * 37 % 14) : 128 - (i * 29 % 12)
      c.fillStyle = 'rgba(20,18,12,.45)'
      c.fillRect(edge - 2, (i * 53) % 180, 2 + i % 3, 2 + i % 4)
    }
    c.strokeStyle = 'rgba(20,20,16,.6)'; c.beginPath(); c.moveTo(128, 118); c.lineTo(84, 146); c.lineTo(52, 180); c.stroke()
  }), color: '#20231f' })

const blocks: Record<string, (k: Kit) => void> = {
  'toilet-bucket': ({ g, t, wet, r }) => {
    const x = t.west + .24, z = t.south - .28
    // Left to dry on the cistern lid, its top .983 m above the raised floor.
    scrubBrush(g, (t.west + t.east) / 2 + .11, wet + .984, t.south - .1, 1.45 + r() * .25, r)
    slop(g, x + .02, wet + .0012, z - .02, .17)
    for (let i = 0; i < 6; i++) slop(g, x + .1 + r() * .14, wet + .0016 + i * .0001, z - .14 - r() * .16, .008 + r() * .016)
  },
  'toilet-drainpipe': ({ g, t, floor }) => {
    // One shared cast-iron waste drops down the slot between the two cubicles.
    if (t !== toilets[0]) return
    const x = (t.east + toilets[1].west) / 2, z = t.north + .1, high = floorY(10) - .22
    const iron = paint('#353632'), rust = paint('#6b3f22'), mortar = paint('#6d695e')
    rod(g, [x, floor, z], [x, high, z], .03, iron, 14)
    for (const h of [.09, .98, 1.87]) {
      rod(g, [x, floor + h, z], [x, floor + h + .075, z], .039, iron, 14)
      rod(g, [x, floor + h + .075, z], [x, floor + h + .083, z], .0405, rust, 14)
      rod(g, [x, floor + h - .09, z - .0285], [x, floor + h, z - .0285], .0035, rust, 5)
    }
    for (const h of [.55, 1.45, 2.3]) {
      box(g, [x, floor + h, z - .0325], [.096, .028, .005], rust)
      for (const s of [-1, 1]) rod(g, [x + s * .04, floor + h, z - .035], [x + s * .04, floor + h, z - .042], .006, iron, 6)
    }
    rod(g, [x, floor, z], [x, floor + .028, z], .047, mortar, 12)
  },
  'toilet-seated': ({ g, t, wet, floor, r }) => {
    // Squares of old newspaper on a nail beside the pan, and water walked round its foot.
    const x = t.west + .052, z = t.south - .43
    for (let i = 0; i < 7; i++) {
      const sheet = box(g, [x + i * .0018, floor + .74 - i * .004, z], [.0012, .14, .12], paint(i % 3 ? '#c9c1a8' : '#b5ab90'))
      sheet.rotation.x = (r() - .5) * .25
    }
    for (let k = 0; k < 6; k++) box(g, [x + .0128, floor + .77 - k * .017, z + (r() - .5) * .012], [.0006, .004, .085], paint('#4f4b42'))
    rod(g, [t.west + .05, floor + .79, z], [t.west + .085, floor + .796, z], .0028, paint('#4a3a2c'), 6)
    for (const [dx, dz, size] of [[-.17, -.1, .09], [.15, -.2, .07], [.02, -.27, .05]])
      slop(g, (t.west + t.east) / 2 + dx, wet + .001 + size * .006, t.south - .48 + dz, size)
  },
  'toilet-shower': ({ g, t, wet }) => {
    // A length of red rubber hose pushed over the bib tap, lying in a loose turn on the floor.
    const x = t.east - .17, z = t.south - .42, red = '#6e2a22'
    const run: XYZ[] = [[x, floor9 + .862, z], [x - .004, floor9 + .7, z + .004], [x - .03, floor9 + .36, z + .03],
      [x - .08, wet + .03, z + .06], [x - .14, wet + .012, z + .01], [x - .11, wet + .012, z - .08], [x - .02, wet + .012, z - .09]]
    wire(g, run, .011, red)
    rod(g, [x, floor9 + .875, z], [x, floor9 + .835, z], .0145, paint('#8b8c84'), 10)
    slop(g, x - .04, wet + .0014, z - .09, .075)
  },
  'toilet-basin': ({ g, t, floor }) => {
    // A shaving glass with its silvering gone at the edges, on two clips by the door, and a cake of laundry soap.
    const wall = t.east - .05, z = t.north + .17, y = floor + 1.32
    box(g, [wall - .004, y, z], [.006, .23, .17], paint('#5b4a34'))
    const face = new T.Mesh(new T.PlaneGeometry(.15, .21), shavingGlass())
    face.rotation.y = -Math.PI / 2
    face.position.set(wall - .0085, y, z)
    g.add(face)
    for (const s of [-1, 1]) box(g, [wall - .01, y + s * .11, z], [.006, .016, .024], paint('#8b8c84'))
    const soap = new T.Mesh(new T.CapsuleGeometry(.019, .036, 4, 10), paint('#c2a04a'))
    soap.rotation.set(Math.PI / 2, 0, .5)
    soap.scale.z = .65
    soap.position.set(wall - .172, floor + .87, t.north + .515)
    g.add(soap)
  },
  'toilet-walls': ({ g, t, floor, mid, r }) => {
    // Fibre ends tracked in from the benches, and a worker's sacking apron on a nail by one door.
    for (let i = 0; i < 70; i++) {
      const x = mid + (r() - .5) * .9, z = t.north - .03 - r() ** 2 * .34
      const bit = box(g, [x, floor + .0015 + (i % 5) * .0003, z], [.012 + r() * .028, .0012, .0016], paint(i % 4 ? '#a98c58' : '#6f5a38'))
      bit.rotation.y = r() * Math.PI
    }
    if (t !== toilets[1]) return
    const x = mid - .5, z = t.north - .022
    const cloth = new T.PlaneGeometry(.14, .56, 10, 16), at = cloth.attributes.position
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i), down = .28 - at.getY(i)
      // Gathered at the nail, falling open into two folds.
      at.setXYZ(i, u * (.3 + .7 * Math.min(1, down * 4)), at.getY(i), Math.sin(u * 90) * .009 * Math.min(1, down * 3))
    }
    cloth.computeVertexNormals()
    const apron = new T.Mesh(cloth, new T.MeshStandardMaterial({ color: '#5f5643', roughness: 1, side: T.DoubleSide }))
    apron.position.set(x, floor + 1.22, z)
    g.add(apron)
    wire(g, [[x - .02, floor + 1.49, z], [x, floor + 1.56, z + .008], [x + .02, floor + 1.49, z]], .004, '#4a4234')
    rod(g, [x, floor + 1.558, t.north], [x, floor + 1.562, z - .008], .004, paint('#4a3a2c'), 6)
  },
}

export function ninthFittings(parent: T.Object3D) {
  const g = new T.Group()
  g.userData.storey = 9
  for (const [name, build] of Object.entries(blocks)) {
    const r = random(900 + name.length * 13)
    for (const t of toilets) {
      const part = new T.Group()
      part.name = 'detail-' + name
      build({ g: part, t, mid: (t.west + t.east) / 2, floor: floor9, wet: floor9 + .05, r })
      g.add(part)
    }
  }
  g.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(g)
}
