//<ginger
import { cutGinger } from './cut-ginger'
//ginger>
import * as T from 'three'
import { heap, type Produce } from '../../../../components/retail/produce'
import { priceCard } from '../../../../components/retail/price-card'
import { collars, fruitLeaves, skins, woodWool } from '../../../../components/retail/fruit-packing'
import { rod } from '../../../../engine/objects'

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
    collars(g, fruit, random, { color: '#d9a8a0', radius: .041, every: 2 })
  }
  if (kind === 'pear') {
    woodWool(g, [x, y, z], size, random, 260)
    collars(g, fruit, random, { color: '#d8c3a8', net: true, radius: .035, height: .046 })
  }
  if (kind === 'lychee') fruitLeaves(g, [x, y + .082, z], [.36, .27], random)
  if (kind === 'onion') skins(g, [x, y + .004, z], size, random, 40)
  const text = cards[kind]
  if (!text) return
  // Wired to the front board of the tray.
  const card = priceCard(...text, .105, .062)
  card.position.set(x + .07, y + .075, z - .182)
  card.rotation.y = Math.PI
  g.add(card)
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

// Ginger sits on its own bamboo sieve above the sweet potatoes.
export function gingerSieve(g: T.Group, x: number, y: number, z: number, random: () => number) {
  for (const [radius, up] of [[.098, 0], [.104, .012], [.108, .024]] as const)
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2, b = (i + 1) / 28 * Math.PI * 2
      rod(g, [x + Math.cos(a) * radius, y + up, z + Math.sin(a) * radius],
        [x + Math.cos(b) * radius, y + up, z + Math.sin(b) * radius], .0055, i % 2 ? '#a5854a' : '#8e6d38', 5)
    }
  for (let i = -4; i <= 4; i++) {
    const half = Math.sqrt(.098 ** 2 - (i * .021) ** 2)
    rod(g, [x + i * .021, y + .002, z - half], [x + i * .021, y + .002, z + half], .0045, '#b29256', 5)
    rod(g, [x - half, y - .002, z + i * .021], [x + half, y - .002, z + i * .021], .0045, '#9a7a42', 5)
  }
  // Hands of ginger laid flat on the mesh, two across the others, warmed to the colour of fresh skin.
  const from = g.children.length
  for (const [dx, up, dz] of [[-.052, 0, .012], [-.012, 0, .046], [.038, 0, .03], [-.022, 0, -.022], [-.03, .024, .026], [.014, .022, .014]])
    heap(g, 'ginger', [x + dx, y + .006 + up, z + dz], [.001, .001], 1, random, .74)
  for (const piece of g.children.slice(from)) if (piece instanceof T.Mesh) piece.material = freshSkin(piece.material as T.MeshStandardMaterial)
  //<ginger
  cutGinger(g, x, y, z)
  //ginger>
  const card = priceCard('\u8591', '$3 \u65a4', .08, .085)
  card.position.set(x - .06, y, z - .112)
  card.rotation.set(-.1, Math.PI, 0)
  g.add(card)
}
