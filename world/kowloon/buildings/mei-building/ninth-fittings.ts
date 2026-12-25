// Small things of the two 9/F wash rooms, which the brush workers use. Added after the floor was lit, so lit live.
// Placed against the tiled wash rooms (washroom-dress.ts) and the Blender parts. All inferred. Keyed by review name.
import * as T from 'three'
import { box, paint, random, rod, wire } from '../../../../engine/objects'
import { tapHose } from '../../../../components/plumbing/tap-hose'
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

const blocks: Record<string, (k: Kit) => void> = {
  'toilet-bucket': ({ g, t, wet, r }) => {
    const x = t.west + .24, z = t.south - .28
    // Left to dry on the cistern lid, its top .983 m above the raised floor.
    scrubBrush(g, (t.west + t.east) / 2 + .11, wet + .984, t.south - .1, 1.45 + r() * .25, r)
    slop(g, x + .02, wet + .0012, z - .02, .17)
    for (let i = 0; i < 6; i++) slop(g, x + .1 + r() * .14, wet + .0016 + i * .0001, z - .14 - r() * .16, .008 + r() * .016)
  },
  'toilet-drainpipe': ({ g, t, floor, r }) => {
    // The soil pipe itself stands with the workshop's walls (brush-finish.ts). This is the cement it is bedded in,
    // cracked, and the wet that weeps from the foot of it.
    if (t !== toilets[0]) return
    const x = (t.east + toilets[1].west) / 2, z = t.north + .07
    rod(g, [x, floor, z], [x, floor + .026, z], .047, paint('#6d695e'), 11)
    rod(g, [x, floor + .026, z], [x, floor + .044, z], .037, paint('#59564c'), 11)
    for (let i = 0; i < 5; i++) slop(g, x + (r() - .5) * .07, floor + .0014 + i * .0001, t.north - .03 - r() * .1, .014 + r() * .03)
  },
  'toilet-seated': ({ g, t, wet, floor, r }) => {
    // Squares of old newspaper on a nail beside the pan, and water walked round its foot.
    const x = t.west + .058, z = t.south - .43
    for (let i = 0; i < 7; i++) {
      const sheet = box(g, [x + i * .0018, floor + .74 - i * .004, z], [.0012, .14, .12], paint(i % 3 ? '#c9c1a8' : '#b5ab90'))
      sheet.rotation.x = (r() - .5) * .25
    }
    for (let k = 0; k < 6; k++) box(g, [x + .0128, floor + .77 - k * .017, z + (r() - .5) * .012], [.0006, .004, .085], paint('#4f4b42'))
    rod(g, [t.west + .05, floor + .79, z], [t.west + .085, floor + .796, z], .0028, paint('#4a3a2c'), 6)
    for (const [dx, dz, size] of [[-.17, -.1, .09], [.15, -.2, .07], [.02, -.27, .05]])
      slop(g, (t.west + t.east) / 2 + dx, wet + .001 + size * .006, t.south - .48 + dz, size)
  },
  'toilet-shower': ({ g, t, wet, r }) => {
    // A length of red rubber hose pushed over the bib tap, lying in a loose turn on the floor. The first two points
    // follow the nose of the modelled tap (tools-project/blender/b1/wc.py). It stops short of the pan's step.
    const x = t.east - .17, z = t.south - .42, low = wet + .012, end = (r() - .5) * .02
    tapHose(g, [[x + .008, floor9 + .89, z], [x, floor9 + .862, z], [x - .005, floor9 + .7, z + .004],
      [x - .03, floor9 + .36, z + .03], [x - .075, wet + .06, z + .055], [x - .11, low, z + .048], [x - .135, low, z],
      [x - .105, low, z - .075], [x - .02, low, z - .09 + end]], '#6e2a22', { floor: wet, seed: 31 + Math.floor(r() * 997) })
    slop(g, x - .04, wet + .0014, z - .09, .075)
  },
  'toilet-basin': ({ g, t, floor }) => {
    // A cake of yellow laundry soap left on the basin's rim.
    const wall = t.east - .05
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
