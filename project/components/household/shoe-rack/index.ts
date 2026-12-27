import * as T from 'three'
import { rod, wire, random, type XYZ } from '../../../../engine/objects'
import { contactShadow } from '../../vehicles/contact-shadow'
import { plain, softBox } from '../worn-kit'
import { bamboo, cloth, leather, node, rubber } from './finish'
import { canvasShoe, oxford, slipper, strapShoe, thong, type Foot } from './shoes'

// The shoes by a home's door on a two-shelf bamboo rack, two umbrellas at its end and a school bag on a nail
// above. It faces +Z with its back to a wall at z = -WALL; y 0 is the floor. It keeps within x -.34 to .35.
// No photograph of a home's shoe rack is on record: the make and the things on it are inferred.
export const shoeRackBack = .14
const left = -.32, right = .22, deep = .116, shelves = [.092, .268]

function add(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, position: XYZ) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...position)
  g.add(mesh)
  return mesh
}
// Cloth and leather are shaded by vertex colours; parts with none of their own are given white.
function white(geometry: T.BufferGeometry) {
  geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3).fill(1), 3))
  return geometry
}

// A length of bamboo with its swollen joints and the pale pith at each sawn end.
function pole(g: T.Object3D, from: XYZ, to: XYZ, radius: number, joints: number[]) {
  const a = new T.Vector3(...from), along = new T.Vector3(...to).sub(a)
  const turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), along.clone().normalize())
  rod(g, from, to, radius, bamboo(), 14)
  for (const t of joints) {
    const ring = add(g, new T.TorusGeometry(radius * .98, radius * .16, 4, 12).rotateX(Math.PI / 2), node(), a.clone().addScaledVector(along, t).toArray())
    ring.quaternion.copy(turn)
  }
  for (const [end, way] of [[from, -1], [to, 1]] as const) {
    const at = new T.Vector3(...end).addScaledVector(along.clone().normalize(), way * .0006).toArray()
    for (const [geometry, material] of [[new T.CircleGeometry(radius * .97, 14), node()], [new T.CircleGeometry(radius * .5, 10), plain('#3a2814', .9)]] as const) {
      const face = add(g, geometry.rotateX(-way * Math.PI / 2), material, at)
      face.quaternion.copy(turn)
      if (material !== node()) face.position.addScaledVector(along.clone().normalize(), way * .0005)
    }
  }
}

function frame(g: T.Object3D) {
  const r = random(211)
  for (const x of [left, right]) for (const z of [-deep, deep]) pole(g, [x, 0, z], [x, .335 + r() * .006, z], .0135, [.14 + r() * .05, .58 + r() * .08])
  for (const y of shelves) {
    for (const z of [-deep, deep]) pole(g, [left - .022, y - .016, z], [right + .022, y - .016, z], .0085, [.3 + r() * .1, .72 + r() * .1])
    for (const x of [left, right]) pole(g, [x, y - .03, -deep - .016], [x, y - .03, deep + .016], .0075, [.5])
    // Split bamboo laid skin side up, no two quite straight.
    for (let i = 0; i < 6; i++) {
      const z = -.098 + i * .0392
      const slat = softBox(g, [(left + right) / 2 + (r() - .5) * .012, y - .004, z], [right - left + .02, .0075, .027 + r() * .004], bamboo(), .0035, .5)
      slat.rotation.y = (r() - .5) * .012
    }
    // Cane binding where rail meets post, and the dull heads of the nails that went in later.
    for (const x of [left, right]) for (const z of [-deep, deep]) {
      for (let k = 0; k < 4; k++) add(g, new T.TorusGeometry(.0144, .0017, 4, 12).rotateX(Math.PI / 2), plain('#6e5028', .75), [x, y - .025 + k * .0036, z])
      add(g, new T.SphereGeometry(.0028, 6, 4), plain('#4a3a2c', .6, .6), [x, y - .016, z + Math.sign(z) * .0138])
    }
  }
}

// Set a pair down as people leave them: nearly together, never square.
function pair(g: T.Object3D, x: number, y: number, long: number, wide: number, seed: number, build: (foot: Foot, seed: number) => T.Object3D) {
  const r = random(seed * 977 + 5)
  for (const side of [-1, 1] as const) {
    const shoe = build({ long, wide, side }, seed + side + 1)
    shoe.position.set(x + side * (wide / 2 + .003), y, (r() - .5) * .016)
    shoe.rotation.y = (r() - .5) * .11
    g.add(shoe)
  }
}

function footwear(g: T.Object3D) {
  const [low, high] = shelves
  pair(g, -.214, high, .255, .093, 1, (f, s) => oxford(f, '#30261f', s))
  pair(g, -.018, high, .232, .082, 2, (f, s) => strapShoe(f, '#5c1a16', s))
  pair(g, .139, high, .186, .07, 3, (f, s) => strapShoe(f, '#171517', s))
  pair(g, -.212, low, .25, .092, 4, canvasShoe)
  pair(g, -.012, low, .236, .089, 5, (f, s) => slipper(f, '#3f6f86', s))
  pair(g, .14, low, .19, .072, 6, canvasShoe)
  // Thongs stepped out of under the bottom shelf, toes out, one kicked askew.
  for (const [x, z, turn, color, side] of [[-.215, .03, Math.PI + .06, '#2f6a4e', 1], [-.095, .048, Math.PI - .16, '#2f6a4e', -1], [.035, .022, Math.PI + .03, '#3a5a8c', 1], [.14, .016, Math.PI - .05, '#3a5a8c', -1]] as const) {
    const one = thong({ long: .248, wide: .094, side }, color)
    one.position.set(x, .001, z)
    one.rotation.y = turn
    g.add(one)
    const shade = contactShadow(.14, .3, .0015)
    shade.position.set(x, .0015, z)
    shade.rotation.z = turn
    g.add(shade)
  }
}

// A furled umbrella standing on its ferrule and leaning on the wall: folds of cloth, a tie and a crook handle.
function umbrella(g: T.Object3D, foot: XYZ, lean: XYZ, color: string, grip: string, seed: number) {
  const up = new T.Vector3(...lean).sub(new T.Vector3(...foot)), long = up.length(), r = random(seed)
  const own = new T.Group()
  const profile = [[.004, .05], [.008, .09], [.017, .2], [.024, .38], [.028, .52], [.02, .6], [.015, .68], [.019, .74], [.006, .78]]
    .map(([x, y]) => new T.Vector2(x, y * long / .82))
  const folds = new T.LatheGeometry(profile, 32), p = folds.attributes.position, spin = r() * 6
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .26 * Math.abs(Math.sin(a * 4 + spin + p.getY(i) * 9)) - .13
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k)
  }
  folds.computeVertexNormals()
  add(own, white(folds), cloth(color), [0, 0, 0])
  const metal = plain('#8a867c', .35, .8), top = .78 * long / .82
  rod(own, [0, 0, 0], [0, .08, 0], .0032, metal, 8)
  rod(own, [0, top, 0], [0, long, 0], .0065, plain(grip, .4), 10)
  wire(own, [[0, long - .004, 0], [0, long + .028, .006], [0, long + .042, .032], [0, long + .026, .056], [0, long - .006, .06]], .0085, plain(grip, .35))
  add(own, white(new T.TorusGeometry(.021, .0024, 5, 24).rotateX(Math.PI / 2)), cloth(color), [0, .6 * long / .82, 0])
  add(own, new T.SphereGeometry(.0045, 8, 6), metal, [0, .6 * long / .82, .023])
  own.position.set(...foot)
  own.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), up.normalize())
  g.add(own)
  const shade = contactShadow(.07, .07, .002)
  shade.position.set(foot[0], .002, foot[2])
  g.add(shade)
}

// A child's school satchel hung by its strap on a nail, its flap buckled down.
function satchel(g: T.Object3D) {
  const x = -.09, y = .6, z = -shoeRackBack, nail = .93
  const body = cloth('#27365a'), trim = leather('#4a2c1a', .5), brass = plain('#9a7c40', .35, .8)
  const part = (at: XYZ, size: XYZ, material: T.Material, radius: number) => white(softBox(g, at, size, material, radius, .25).geometry)
  part([x, y, z + .037], [.246, .178, .062], body, .026)
  part([x, y - .03, z + .074], [.18, .085, .02], body, .01)
  part([x, y + .032, z + .072], [.25, .118, .009], body, .004)
  part([x, y + .089, z + .04], [.246, .009, .07], body, .004)
  part([x, y - .026, z + .078], [.25, .008, .007], trim, .003)
  for (const s of [-1, 1]) {
    part([x + s * .064, y + .012, z + .08], [.022, .1, .005], trim, .002)
    add(g, new T.TorusGeometry(.0115, .0022, 5, 4).rotateZ(Math.PI / 4), brass, [x + s * .064, y - .034, z + .085])
    rod(g, [x + s * .064, y - .046, z + .085], [x + s * .064, y - .03, z + .085], .0016, brass, 6)
    wire(g, [[x + s * .112, y + .082, z + .03], [x + s * .075, y + .2, z + .02], [x + s * .012, nail - .006, z + .016], [x, nail, z + .018]], .0065, plain('#4a2c1a', .6))
  }
  rod(g, [x, nail, z], [x, nail + .004, z + .03], .0035, plain('#55524a', .5, .6), 8)
  const shade = contactShadow(.34, .3)
  shade.rotation.x = 0
  shade.position.set(x + .014, y - .02, z + .0065)
  g.add(shade)
}

export function shoeRack() {
  const g = new T.Group()
  frame(g)
  footwear(g)
  umbrella(g, [.268, .001, .03], [.266, .735, -.118], '#141518', '#5a3014', 7)
  umbrella(g, [.318, .001, .085], [.312, .655, -.108], '#35507a', '#1a1614', 8)
  satchel(g)
  return g
}
