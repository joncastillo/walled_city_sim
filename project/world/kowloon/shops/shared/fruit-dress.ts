//<ginger
import { cutGinger, gingerLitter } from './cut-ginger'
import { restingPlace } from './resting'
//ginger>
import * as T from 'three'
import { heap, type Produce } from '../../../../components/retail/produce'
import { priceCard } from '../../../../components/retail/price-card'
import { collars, skins, woodWool } from '../../../../components/retail/fruit-packing'
import { rod, wire } from '../../../../../engine/objects'
import { appleStalks } from './apple-stalks'
import { bambooSieve, SIEVE_FLOOR } from '../../../../components/retail/bamboo-sieve'

const cards: Partial<Record<Produce, [string, string]>> = {
  apple: ['\u860b\u679c', '3\u500b $2'], pear: ['\u96ea\u68a8', '$1 \u500b'],
  lychee: ['\u8354\u679d', '$6 \u65a4'], onion: ['\u6d0b\u8525', '$2 \u65a4'],
}

// Packing and a price for one fruit tray. `fruit` are the pieces just heaped into it; `at` is its floor.
export function fruitDress(g: T.Group, kind: Produce, at: [number, number, number], fruit: T.Object3D[], random: () => number) {
  const [x, y, z] = at, size: [number, number] = [.37, .29]
  if (kind === 'apple') {
    ripen(fruit)
    woodWool(g, [x, y, z], size, random)
    collars(g, fruit, random, { color: '#d9a8a0', radius: .037, height: .032, every: 2 })
    appleStalks(g, fruit, at)
  }
  if (kind === 'pear') {
    // Kept inside the slats. The foam nets are fitted to each pear in pears.ts.
    woodWool(g, [x, y, z], [.3, .23], random, 260)
  }
  if (kind === 'onion') skins(g, [x, y + .004, z], size, random, 40)
  // What works out through the gap in the front boards of the .325 m deep tray.
  const front = z - .1625
  if (kind === 'apple' || kind === 'pear') strands(g, x, y, front, random)
  if (kind === 'onion') flakes(g, x, y, front, random)
  const text = cards[kind]
  if (!text) return
  // Wired to the front board of the tray.
  const card = priceCard(...text, .105, .062)
  card.position.set(x + .07, y + .075, z - .167)
  card.rotation.y = Math.PI
  g.add(card)
  for (const up of [.082, .1])
    rod(g, [x + .061, y + up, z - .1708], [x + .079, y + up + .002, z - .1708], .0011, '#4a3a2c', 5)
}

// Wisps of packing wool that have crept out between the boards and hang down over the lower one.
function strands(g: T.Group, x: number, floor: number, front: number, random: () => number) {
  for (const at of [-.135, -.122, -.07, -.028, .128]) {
    const px = x + at + (random() - .5) * .012, drift = (random() - .5) * .014, drop = .012 + random() * .022
    wire(g, [[px, floor + .048, front + .014], [px + drift * .3, floor + .053, front - .004],
      [px + drift, floor + .038, front - .0058], [px + drift * 1.8, floor + drop, front - .0046]], .0007, '#c4a66a')
  }
}

// Dry onion skin caught in the same gap, curled, with a corner sticking out.
function flakes(g: T.Group, x: number, floor: number, front: number, random: () => number) {
  const paper = new T.MeshLambertMaterial({ color: '#bd8650', side: T.DoubleSide })
  for (const at of [-.11, -.035, .12]) {
    const shape = new T.PlaneGeometry(.018 + random() * .01, .018, 5, 4), p = shape.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), torn = Math.abs(v) > .008 ? .7 + random() * .3 : 1
      p.setXYZ(i, u * torn, u * u * 30 + v * v * 20, v)
    }
    shape.computeVertexNormals()
    const flake = new T.Mesh(shape, paper)
    flake.position.set(x + at + (random() - .5) * .02, floor + .048 + random() * .006, front - .002)
    flake.rotation.y = (random() - .5) * .8
    g.add(flake)
  }
}

// No two apples ripen alike: some stay yellow at the shoulder, some are dark, one has been knocked brown.
// They also settle at their own tilts. The picks come from each apple's place in the heap.
const tints = ['#ffffff', '#ffffff', '#f4e6a8', '#c99a92', '#ffffff', '#e8d2b4']
const ripened = new Map<string, T.Material>()
function ripen(fruit: T.Object3D[]) {
  fruit.forEach((piece, i) => {
    if (!(piece instanceof T.Mesh)) return
    const tint = i === 3 ? '#8f6a48' : tints[(i * 5 + 1) % tints.length]
    const source = piece.material as T.MeshStandardMaterial, key = source.uuid + tint
    if (!ripened.has(key)) {
      const made = source.clone()
      made.color.multiply(new T.Color(tint))
      // Waxed skin, rubbed to a dull shine; the bruise is flat.
      made.roughness = i === 3 ? 1 : .85
      ripened.set(key, made)
    }
    piece.material = ripened.get(key)!
    piece.rotation.x += Math.sin(i * 7.3) * .35
    piece.rotation.z += Math.cos(i * 4.1) * .35
  })
}

let ginger: T.Material | undefined
function freshSkin(scan: T.MeshStandardMaterial) {
  if (!ginger) {
    const made = scan.clone()
    made.color.multiply(new T.Color('#e9bd78'))
    made.roughness = .8
    ginger = made
  }
  return ginger
}

// Ginger sits on its own bamboo sieve above the sweet potatoes. (x, y, z) is where freshStock puts it; the
// sieve itself is nudged clear of the tray's front, end and corner post, and rests on the capped potatoes.
export function gingerSieve(g: T.Group, x: number, y: number, z: number, random: () => number) {
  const at = new T.Vector3(x - .005, y - .0005, z + .006), radius = .099
  const bed = restingPlace(at, SIEVE_FLOOR, radius - .007)
  //<ginger
  cutGinger(g, at, SIEVE_FLOOR, bed)
  //ginger>
  // Hands of ginger heaped beside them, each settled where it lies lowest, warmed to the colour of fresh skin.
  const from = g.children.length
  for (const [dx, dz] of [[-.042, .012], [.004, .046], [.036, .022], [-.012, -.012], [-.008, .024]])
    heap(g, 'ginger', [at.x + dx, at.y, at.z + dz], [.001, .001], 1, random, .7)
  for (const piece of g.children.slice(from)) if (piece instanceof T.Mesh) {
    piece.material = freshSkin(piece.material as T.MeshStandardMaterial)
    bed.lay(piece, .03)
  }
  //<ginger
  gingerLitter(g, at, SIEVE_FLOOR, bed)
  //ginger>
  // Woven last, so the weave is shaded under what lies on it.
  const sieve = bambooSieve(radius, 877, bed.shade)
  sieve.position.copy(at)
  g.add(sieve)
  // The price is wired to the front board of the tray, like its neighbour's, clear of the sieve.
  const card = priceCard('\u8591', '$3 \u65a4', .078, .062)
  card.position.set(x - .009, y - .022, z - .127)
  card.rotation.y = Math.PI
  g.add(card)
  for (const up of [.076, .096])
    rod(g, [x - .018, y - .022 + up, z - .1308], [x, y - .022 + up + .002, z - .1308], .0011, '#4a3a2c', 5)
}
