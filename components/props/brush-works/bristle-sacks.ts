// Sacks of raw bristle at the brush works: an open jute sack with its mouth rolled down, packed with tied bundles
// standing on end, a full tied sack slumped against it, an emptied one folded in front, two bundles set down on the
// floor and the offcuts trodden about their feet. About .75 by .45, .55 high; floor at y = 0, back to -Z. Inferred.
import * as T from 'three'
import { jute, sack } from '../sack'
import { parts, type Finish, type Parts, type XYZ } from './kit'

// The workshop's cement skin lies this far above the floor.
const ground = .0035

const cloths = new Map<number, T.Material>()
// The shared jute, seen from both sides, with vertex shades for the dirt it has picked up.
function openCloth(seed: number) {
  let m = cloths.get(seed % 3)
  if (!m) {
    const made = jute(seed).clone()
    made.side = T.DoubleSide
    made.vertexColors = true
    made.name = 'brushworks-open-sack'
    cloths.set(seed % 3, m = made)
  }
  return m
}

// Outline from the middle of the bottom, up the outside, over the rolled cuff and down inside: [radius, height, shade].
const outline: [number, number, number][] = [
  [0, 0, .45], [.125, 0, .48], [.162, .018, .56], [.173, .055, .68], [.166, .11, .84], [.154, .19, .96], [.145, .28, 1],
  [.142, .365, .96], [.157, .372, .72], [.17, .388, .9], [.169, .41, 1], [.158, .426, .92], [.145, .422, .82],
  [.138, .4, .6], [.134, .34, .42], [.132, .29, .32],
]

// A point of the sack's cloth, row by outline and angle round it (0 faces front). Folds, a sagging foot, a lopsided rim.
function skinAt(row: number, angle: number, phase: number): XYZ {
  const [r, y] = outline[row], up = y / .426
  const fold = 1 + (.045 * Math.cos(angle * 7 + phase + y * 9) + .035 * Math.cos(angle * 3 - y * 14)) * Math.min(1, y * 12)
  const slump = 1 + .07 * Math.exp(-(((y - .06) / .06) ** 2)) * Math.cos(angle * 2 + phase)
  const crease = 1 - .035 * Math.max(0, Math.sin(y * 62 + Math.sin(angle * 4 + phase) * 2.2)) ** 6 * (up < .85 ? 1 : 0)
  const wide = r * fold * slump * crease
  const sag = (.016 * Math.sin(angle * 2 + phase) + .007 * Math.sin(angle * 5 - phase)) * up ** 3
  return [Math.sin(angle) * wide, Math.max(0, y + sag), Math.cos(angle) * wide * .92]
}

function openSack(seed: number, phase: number) {
  const round = 64, rows = outline.length, position: number[] = [], uv: number[] = [], color: number[] = [], index: number[] = []
  // Whole weave tiles round the girth.
  const turns = Math.round(2 * Math.PI * .155 / .25)
  let along = 0
  for (let j = 0; j < rows; j++) {
    if (j) along += Math.hypot(outline[j][0] - outline[j - 1][0], outline[j][1] - outline[j - 1][1])
    for (let i = 0; i <= round; i++) {
      // The seam of the mesh is at the back.
      const angle = Math.PI + (i % round) / round * Math.PI * 2
      position.push(...skinAt(j, angle, phase))
      uv.push(i / round * turns, along / .25)
      const grime = outline[j][2] * (1 - .1 * Math.max(0, Math.sin(angle * 3 + phase * 2)) * (j > 2 ? 1 : 0))
      color.push(grime, grime * .97, grime * .92)
    }
  }
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < round; i++) {
    const a = j * (round + 1) + i, b = a + round + 1
    index.push(a, a + 1, b, a + 1, b + 1, b)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  shape.setIndex(index)
  shape.computeVertexNormals()
  // Both edges of the seam take one normal, so no crease shows down the back.
  const normal = shape.attributes.normal
  for (let j = 0; j < rows; j++) {
    const a = j * (round + 1), b = a + round
    const n = new T.Vector3().fromBufferAttribute(normal, a).add(new T.Vector3().fromBufferAttribute(normal, b)).normalize()
    normal.setXYZ(a, n.x, n.y, n.z)
    normal.setXYZ(b, n.x, n.y, n.z)
  }
  const mesh = new T.Mesh(shape, openCloth(seed))
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

// One hair, a three-sided taper with no end caps: there are thousands of them.
function hair({ add }: Parts, finish: Finish, a: XYZ, b: XYZ, radius: number, end = radius * .45) {
  const from = new T.Vector3(...a), along = new T.Vector3(...b).sub(from), long = along.length()
  const shape = new T.CylinderGeometry(end, radius, long, 3, 1, true).translate(0, long / 2, 0)
  shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize()))
  add(finish, shape.translate(...a))
}

// A hank of bristle from one cut end to the other, tied with twine: a solid heart and the hairs round it.
function hank(p: Parts, finish: Finish, from: XYZ, to: XYZ, radius: number) {
  const { rod, rng } = p
  const a = new T.Vector3(...from), along = new T.Vector3(...to).sub(a), long = along.length()
  along.normalize()
  const side = new T.Vector3(1, 0, 0).cross(along).normalize(), over = along.clone().cross(side)
  const point = (up: number, out: number, angle: number) => a.clone().addScaledVector(along, up)
    .addScaledVector(side, Math.cos(angle) * out).addScaledVector(over, Math.sin(angle) * out).toArray() as XYZ
  rod(finish, point(0, 0, 0), point(long - .013, 0, 0), radius * .72, 9, radius * .76)
  for (let i = 0; i < 110; i++) {
    const angle = rng() * Math.PI * 2, out = Math.sqrt(rng()) * radius * .92, flare = 1.04 + rng() * .18
    hair(p, finish, point(rng() * .006, out * .96, angle), point(long - rng() * .016, out * flare, angle + (rng() - .5) * .2), .0014)
  }
  const tie = long * (.56 + rng() * .1)
  rod('cord', point(tie, 0, 0), point(tie + .007, 0, 0), radius * 1.04, 10)
  rod('cord', point(tie + .009, 0, 0), point(tie + .013, 0, 0), radius * 1.02, 10)
  rod('cord', point(tie + .004, radius, 1.2), point(tie - .022, radius * 1.22, 1.45), .0012, 4)
}

export function bristleSacks(seed = 1) {
  const p = parts(seed), { box, rod, tube, rng } = p
  const phase = rng() * Math.PI * 2
  const left: XYZ = [-.17, ground, -.015]
  const onSack = (row: number, angle: number, proud = 1.012) => {
    const [x, y, z] = skinAt(row, angle, phase)
    return [left[0] + x * proud, left[1] + y, left[2] + z * proud] as XYZ
  }
  // Packed heads up: one in the middle and two rings, the outer ones leaning on the cuff.
  let packed = 0
  for (const [count, out, top] of [[1, 0, .545], [6, .047, .515], [11, .096, .47]]) for (let i = 0; i < count; i++) {
    const a = phase + i / count * Math.PI * 2 + (rng() - .5) * .2, x = left[0] + Math.sin(a) * out, z = left[2] + Math.cos(a) * out * .92
    const lean = out * .22 + rng() * .008, high = top + (rng() - .5) * .045
    // Mostly pale, with a few black and brown among them.
    const kind = ++packed % 7 === 4 ? 'black' : packed % 5 === 0 ? 'fibre' : 'bristle'
    hank(p, kind, [x, .29, z], [x + Math.sin(a) * lean, high, z + Math.cos(a) * lean], .023)
  }
  // The packing below them, so the mouth never looks into an empty sack.
  rod('fibre', [left[0], .31, left[2]], [left[0], .335, left[2]], .126, 24)
  // The hem stitched round the cuff and the side seam sewn up with twine.
  tube('cord', Array.from({ length: 48 }, (_, i) => onSack(10, i / 48 * Math.PI * 2, 1.008)), .0022, 4, true)
  for (let row = 1; row < 7; row++) for (let k = 0; k < 4; k++) {
    const at = (t: number, turn: number) => {
      const low = onSack(row, .75 + turn), high = onSack(row + 1, .75 + turn)
      return low.map((v, i) => v + (high[i] - v) * t) as XYZ
    }
    rod('fibre', at(k / 4, -.035), at((k + .6) / 4, .035), .0016, 4)
  }
  // The second sack, full and tied, on the shared model. It reaches .77 of its height below its middle.
  const full = new T.Group()
  sack(full, [.165, ground + .009 + .77 * .3, -.005], [.14, .3, .13], [0, 2.6, .07], seed + 1)
  full.traverse(o => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true })
  // An emptied sack folded over twice, its hems showing.
  box('sacking', [.24, .014, .11], [.075, ground + .007, .165], [0, .12, 0], .006)
  box('sacking', [.21, .012, .095], [.085, ground + .019, .16], [0, -.04, 0], .005)
  for (const z of [.118, .202]) rod('cord', [-.015, ground + .025, z], [.185, ground + .025, z + .006], .0017, 4)
  // Two bundles lifted out and laid down.
  hank(p, 'bristle', [-.31, ground + .023, .18], [-.19, ground + .023, .2], .02)
  hank(p, 'black', [.33, ground + .022, .14], [.245, ground + .022, .212], .019)
  // Offcuts: thick round the feet, thinning outward, lying flat on the cement and over the folded sack.
  const strand = (x: number, z: number, i: number) => {
    const turn = rng() * Math.PI, long = .012 + rng() * rng() * .045
    const onFold = x > -.04 && x < .19 && z > .11 && z < .215
    const y = (onFold ? ground + .0265 : ground) + .0009 + (i % 6) * .0003
    const dx = Math.cos(turn) * long / 2, dz = Math.sin(turn) * long / 2
    hair(p, i % 7 === 0 ? 'black' : i % 3 ? 'bristle' : 'fibre', [x - dx, y, z - dz], [x + dx, y, z + dz], .0009)
  }
  for (let i = 0; i < 260; i++) strand((rng() - .5) * .7, .02 + rng() * .19, i)
  for (const [cx, cz] of [[-.3, .12], [-.12, .17], [.03, .13], [.3, .1], [-.21, .19]])
    for (let i = 0; i < 46; i++) strand(cx + (rng() - .5) * rng() * .11, cz + (rng() - .5) * rng() * .09, i)
  const g = p.build('bristle-sacks')
  const open = openSack(seed, phase)
  open.position.set(...left)
  g.add(open, full)
  return g
}
