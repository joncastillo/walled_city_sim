import { contact } from './contact'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { box, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { paintedMap } from '../../../materials/painted'
import url from './rubbish.glb?url'
import { brokenBrick, clothRag, crushedCan, leafBlade, loosePage, newspapers, tornBoard } from './scraps'
import { mattressRoll, placeMattress } from './mattress'
import { mealBox, shoe, tieBag } from './castoffs'
import { brokenTiles, mortarHeap, openTin, produce, spill, wovenBasket } from './spoil'
import { rubble, stoneFinish } from '../worn-stone'
import { carton as usedCarton } from '../carton'

const tints = ['#d9d3cb', '#c9b9b2', '#e4e0d6', '#b7aaa4', '#c4552f', '#46444a', '#b9c2c8']
let pieces: Map<string, T.Mesh> | undefined
const films = new Map<string, T.Material>()

export async function loadRubbish() {
  if (pieces) return
  const found = new Map<string, T.Mesh>()
  const { scene } = await new GLTFLoader().loadAsync(url)
  scene.updateMatrixWorld()
  scene.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    part.geometry.applyMatrix4(part.matrixWorld)
    found.set(part.name, part)
  })
  pieces = found
}

let dents = 0
// Every bag is folded and lumpy in its own way, so no two share a shape.
function dent(source: T.BufferGeometry) {
  const made = source.clone(), at = made.attributes.position, seed = ++dents * 7.31
  made.computeBoundingBox()
  const size = made.boundingBox!.getSize(new T.Vector3()).length()
  const lean = [Math.sin(seed * 1.7), Math.sin(seed * 2.9), Math.sin(seed * 4.3)]
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const wave = (a: number, b: number, c: number) => Math.sin((x * a + y * b + z * c) / size + seed)
    const push = 1 + .2 * wave(9, 13, 7) + .11 * wave(-23, 17, 29) + .06 * wave(41, -37, 31)
    at.setXYZ(i, x * push + y * lean[0] * .25, y * (1 + .16 * wave(15, 3, -19)) * (1 + .1 * lean[1]), z * push + y * lean[2] * .25)
  }
  made.computeVertexNormals()
  return made
}

export function bag(parent: T.Object3D, kind: 'bag-0' | 'bag-1' | 'bag-2' | 'sack', tint: string) {
  const source = pieces?.get(kind)
  if (!source) throw Error('Call loadRubbish before placing bags')
  const key = (kind === 'sack') + tint
  if (!films.has(key)) {
    const film = (source.material as T.MeshStandardMaterial).clone()
    film.color.set(tint)
    film.map = paintedMap(kind === 'sack' ? 'sacking' : 'filmwrap', 'color')
    // The creases of the film or the weave of the sack, so light breaks up over the lumps.
    film.normalMap = paintedMap(kind === 'sack' ? 'sacking' : 'filmwrap', 'normal')
    film.normalScale.set(1.4, 1.4)
    film.roughnessMap = paintedMap(kind === 'sack' ? 'sacking' : 'filmwrap', 'rough')
    film.roughness = kind === 'sack' ? 1 : .7
    films.set(key, film)
  }
  const made = new T.Mesh(dent(source.geometry), films.get(key)!)
  parent.add(made)
  return made
}

// Crumpled film lying on the ground.
function scrap(parent: T.Object3D, size: number, tint: string, random: () => number) {
  const made = bag(parent, 'bag-1', tint)
  made.scale.set(size * (.6 + random()), size * .16, size * (.6 + random()))
  return made
}

let trodden: T.Material | undefined
let carton: T.Material | undefined

// Trodden paper and peelings spreading out from a tip, ragged at the edges.
function litter(random: () => number) {
  return trodden ??= new T.MeshStandardMaterial({ map: paintedMap('litter', 'color'), normalMap: paintedMap('litter', 'normal'), roughnessMap: paintedMap('litter', 'rough'),
    color: '#b9b2a6', roughness: .8, transparent: true, depthWrite: false, alphaMap: canvasMap(256, 256, c => {
      c.fillStyle = '#000'
      c.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 90; i++) {
        const a = random() * 6.3, far = random() * 88, x = 128 + Math.cos(a) * far, y = 128 + Math.sin(a) * far
        const size = 10 + random() * 26
        const soft = c.createRadialGradient(x, y, 0, x, y, size)
        soft.addColorStop(.2, '#ffffffb8')
        soft.addColorStop(1, '#ffffff00')
        c.fillStyle = soft
        c.fillRect(x - size, y - size, size * 2, size * 2)
      }
    }) })
}

export type Refuse = 'household' | 'market' | 'builder' | 'paper'
const kinds: Refuse[] = ['household', 'market', 'builder', 'paper']
type Rand = () => number
const pick = <V>(list: readonly V[], random: Rand) => list[Math.floor(random() * list.length)]

// Loose things, each dropped at a point on the heap.
// A moulded bottle lying on its side: heel, shoulder, neck and lip, a paper label and often the crown cap still on.
let flask: T.BufferGeometry | undefined
let dregs: T.Material | undefined
const glasses = new Map<string, T.Material>()
function bottle(g: T.Group, tone: string, r: Rand) {
  flask ??= new T.LatheGeometry([[0, .012], [.022, .002], [.03, 0], [.032, .008], [.032, .14], [.029, .158], [.015, .186], [.012, .2], [.012, .222], [.0145, .224], [.0145, .232], [.009, .232]]
    .map(([x, y]) => new T.Vector2(x, y)), 18).rotateZ(-Math.PI / 2).translate(-.1, .032, 0)
  let glass = glasses.get(tone)
  if (!glass) glasses.set(tone, glass = new T.MeshStandardMaterial({ color: tone, roughness: .14, metalness: .35 }))
  g.add(new T.Mesh(flask, glass))
  const label = new T.Mesh(new T.CylinderGeometry(.0328, .0328, .062, 18, 1, true).rotateZ(Math.PI / 2),
    new T.MeshLambertMaterial({ color: pick(['#d8cfb4', '#b9a878', '#a3453a'], r) }))
  label.position.set(-.025, .032, 0)
  label.rotation.x = r() * 6.3
  g.add(label)
  if (r() < .6) rod(g, [.13, .032, 0], [.14, .032, 0], .016, '#9a8a55', 12)
  // Raised rings at heel and shoulder catch the light, and the dregs have run out into a dark patch.
  for (const x of [-.086, .034]) {
    const ring = new T.Mesh(new T.TorusGeometry(.0322, .0016, 5, 20).rotateY(Math.PI / 2), glass)
    ring.position.set(x, .032, 0)
    g.add(ring)
  }
  dregs ??= new T.MeshStandardMaterial({ color: '#1c140b', roughness: .08, transparent: true, opacity: .55, depthWrite: false })
  const spill = new T.Mesh(new T.CircleGeometry(.05, 14).rotateX(-Math.PI / 2), dregs)
  spill.position.set(.13, .003, (r() - .5) * .04)
  spill.scale.set(1.5, 1, .7 + r() * .4)
  g.add(spill)
}

const things: Record<string, (g: T.Group, r: Rand) => void> = {
  can(g, r) {
    const tone = pick(['#8f2a20', '#b9bcb6', '#2f5c44', '#c29a2c', '#6d5138'], r)
    crushedCan(g, tone, r)
  },
  bottle(g, r) {
    const tone = pick(['#24503a', '#5b3b1d', '#9fb3ab'], r)
    bottle(g, tone, r)
  },
  foam(g, r) {
    mealBox(g, r)
  },
  leaf(g, r) {
    for (let i = 0; i < 7; i++) {
      const blade = leafBlade(g, .09 + r() * .08, .045 + r() * .05, pick(['#5f7a35', '#8a9a4c', '#42592c', '#a8a466', '#6e6a2f'], r), r)
      blade.position.set((r() - .5) * .14, .008 + r() * .035, (r() - .5) * .12)
      blade.rotation.set((r() - .5) * .7, r() * 6.3, (r() - .5) * .7)
    }
  },
  peel(g, r) {
    for (let i = 0; i < 5; i++) {
      const rind = new T.Mesh(new T.TorusGeometry(.03, .009, 5, 10, 3.4), new T.MeshLambertMaterial({ color: pick(['#c9741f', '#b98a2a', '#8c5a24'], r) }))
      rind.position.set((r() - .5) * .14, .012 + r() * .02, (r() - .5) * .12)
      rind.rotation.set(Math.PI / 2 + r() - .5, r() - .5, r() * 6.3)
      rind.scale.z = .45
      g.add(rind)
      // The white pith inside the curl.
      const pith = new T.Mesh(new T.TorusGeometry(.0255, .0055, 5, 10, 3.3), new T.MeshLambertMaterial({ color: '#d9c9a0' }))
      pith.position.copy(rind.position)
      pith.rotation.copy(rind.rotation)
      pith.scale.z = .4
      g.add(pith)
    }
    for (let i = 0; i < 9; i++) {
      const pip = new T.Mesh(new T.SphereGeometry(.0045, 6, 4).scale(1.7, .6, 1), new T.MeshLambertMaterial({ color: i % 3 ? '#d8c489' : '#3c2412' }))
      pip.position.set((r() - .5) * .2, .006, (r() - .5) * .18)
      pip.rotation.y = r() * 6
      g.add(pip)
    }
    // A banana skin splayed on its stalk, browning at the tips.
    const at = [(r() - .5) * .1, (r() - .5) * .1], turn = r() * 6
    for (let i = 0; i < 4; i++) {
      const a = turn + i * 1.45 + r() * .4
      const strip = new T.Mesh(new T.SphereGeometry(1, 10, 5).scale(.055, .004, .014).translate(.052, 0, 0), new T.MeshLambertMaterial({ color: i % 2 ? '#c2a02e' : '#a5832a' }))
      strip.position.set(at[0], .014, at[1])
      strip.rotation.set(0, a, -.1 + r() * .06)
      g.add(strip)
      const tip = new T.Mesh(new T.SphereGeometry(.007, 6, 4).scale(1.5, .6, 1), new T.MeshLambertMaterial({ color: '#3c2a14' }))
      tip.position.set(at[0] + Math.cos(a) * .103, .006, at[1] - Math.sin(a) * .103)
      g.add(tip)
    }
    rod(g, [at[0], .014, at[1]], [at[0] + .008, .045, at[1]], .006, '#6b5a20', 6)
    contact(g, .26, .22)
  },
  basket(g, r) {
    wovenBasket(g, r)
    g.rotation.z = (r() - .5) * 1.6
  },
  produce(g, r) {
    produce(g, r)
  },
  tiles(g, r) {
    brokenTiles(g, r)
  },
  brick(g, r) {
    brokenBrick(g, .09 + r() * .12, pick(['#8b4a35', '#9a5c43', '#8d8a80'], r), r)
  },
  chunk(g, r) {
    for (let i = 0; i < 6; i++) {
      const lump = rubble(.02 + r() * .045, 1 + Math.floor(r() * 12), stoneFinish(pick(['#6c675c', '#57534b', '#7a6a58'], r), .95))
      lump.position.set((r() - .5) * .22, lump.userData.sink + r() * .02, (r() - .5) * .2)
      lump.rotation.set((r() - .5) * .8, r() * 6.3, (r() - .5) * .8)
      g.add(lump)
      contact(g, .11, .11).position.set(lump.position.x, .005 + i * .0002, lump.position.z)
    }
    // Pale mortar dust ground out under the heap.
    for (let i = 0; i < 5; i++) {
      const dust = new T.Mesh(new T.CircleGeometry(.03 + r() * .05, 9).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#9a9283', transparent: true, opacity: .45, depthWrite: false }))
      dust.position.set((r() - .5) * .24, .007 + i * .0004, (r() - .5) * .2)
      dust.scale.z = .5 + r() * .5
      g.add(dust)
    }
    // Grit and flakes broken off them.
    for (let i = 0; i < 40; i++) {
      const bit = new T.Mesh(new T.TetrahedronGeometry(.003 + r() * .008), stoneFinish(i % 3 ? '#6c675c' : '#8b4a35', .95))
      const a = r() * 6.3, far = .05 + r() * .17
      bit.position.set(Math.cos(a) * far, .004, Math.sin(a) * far)
      bit.rotation.set(r() * 6, r() * 6, r() * 6)
      g.add(bit)
    }
  },
  plank(g, r) {
    const length = .45 + r() * .55, tone = pick(['#6c5034', '#87704f', '#4c3b2a'], r)
    const wide = .06 + r() * .04
    box(g, [0, .012, 0], [length, .018, wide], tone)
    // Grain along the top, a band of old paint and split ends.
    for (let i = 0; i < 5; i++) box(g, [(r() - .5) * length * .3, .0214, (r() - .5) * wide * .8], [length * (.35 + r() * .5), .0006, .0025], '#2f2115')
    box(g, [length * (r() - .5) * .5, .0218, 0], [.07 + r() * .08, .0006, wide * .96], pick(['#5d7a6a', '#8a3a2c', '#b9ad92'], r))
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const long = .012 + r() * .035
      box(g, [s * (length / 2 + long / 2 - .002), .006 + r() * .012, (i / 3 - .5) * wide * .85], [long, .005 + r() * .005, wide * .16], '#a88a5e')
    }
    // Bent nails left standing, and splinters and sawdust where it was wrenched off.
    for (const x of [-.38, -.05, .41]) {
      rod(g, [length * x, .02, wide * .2], [length * x + .006, .04, wide * .24], .0022, '#54402e', 5)
      rod(g, [length * x + .006, .04, wide * .24], [length * x + .022, .043, wide * .3], .0022, '#54402e', 5)
    }
    for (let i = 0; i < 26; i++) box(g, [(r() - .5) * length * 1.15, .003, (r() < .5 ? -1 : 1) * (wide * .55 + r() * .06)], [.004 + r() * .022, .003, .003 + r() * .004], i % 2 ? '#b09468' : '#8a7048')
    contact(g, length * 1.18, wide * 2.4)
    rod(g, [length * .3, .012, 0], [length * .32, .055, .01], .003, '#6a5a4a', 5)
  },
  bundle(g, r) {
    newspapers(g, r)
  },
  page(g, r) {
    loosePage(g, r)
  },
  flat(g, r) {
    tornBoard(g, .25 + r() * .3, .18 + r() * .2, cardboard(), r)
  },
  rag(g, r) {
    clothRag(g, pick(['#4a5566', '#6d3a34', '#77705f', '#3c4a3a', '#9a8f7c'], r), r)
  },
  shoe(g, r) {
    const tone = pick(['#2a2624', '#5b402c', '#2c4058'], r)
    shoe(g, tone, r)
    // Its partner lies tipped on one side a little way off.
    const other = new T.Group()
    shoe(other, tone, r)
    other.position.set(.02 + r() * .05, .035, .12 + r() * .04)
    other.rotation.set(1.25, .5 + r() * 1.6, 0)
    g.add(other)
  },
}

const mixes: Record<Refuse, { bags: number; tints: string[]; sacks: number; items: [string, number][] }> = {
  household: { bags: 11, sacks: 0, tints: ['#46444a', '#c4552f', '#3f5f8a', '#d9d3cb', '#6f7d5a', '#46444a'],
    items: [['can', 5], ['bottle', 3], ['rag', 3], ['foam', 2], ['shoe', 1], ['flat', 2]] },
  market: { bags: 5, sacks: 1.2, tints: ['#c4552f', '#b9a58a', '#c9b9b2', '#8a2f2a'],
    items: [['leaf', 9], ['peel', 6], ['basket', 2], ['foam', 3], ['flat', 2], ['produce', 6]] },
  builder: { bags: .8, sacks: 1, tints: ['#8d8778', '#6d6a5c'],
    items: [['brick', 9], ['chunk', 8], ['plank', 5], ['can', 2], ['tiles', 5]] },
  paper: { bags: 3, sacks: 0, tints: ['#8a6a48', '#46444a', '#b7aaa4'],
    items: [['flat', 9], ['bundle', 6], ['page', 8], ['bottle', 1], ['rag', 1], ['foam', 1]] },
}

// Larger cast-offs. Each pile takes the next one, so none appears twice.
const relics: ((g: T.Group, r: Rand) => void)[] = [
  g => { // Broken stool on its side.
    box(g, [0, .17, 0], [.04, .3, .3], '#7a4a2a')
    for (const [y, z, far] of [[.06, -.11, .3], [.28, -.11, .24], [.28, .11, .3], [.06, .11, .11]])
      rod(g, [0, y, z], [far, y + .015, z], .017, '#6a3f24', 8)
  },
  g => { // Enamel basin.
    const shell = new T.Mesh(new T.CylinderGeometry(.19, .13, .1, 24, 1, true), new T.MeshStandardMaterial({ color: '#d8d6c8', roughness: .35, side: T.DoubleSide }))
    shell.position.y = .09
    g.add(shell)
    const rim = new T.Mesh(new T.TorusGeometry(.19, .009, 6, 28), new T.MeshStandardMaterial({ color: '#2f4a73' }))
    rim.rotation.x = Math.PI / 2
    rim.position.y = .14
    g.add(rim)
    rod(g, [0, .04, 0], [0, .048, 0], .13, '#bdb9a8', 24)
    g.rotation.z = .55
  },
  g => { // Buckled bicycle wheel.
    for (const [size, thick, tone, metal] of [[.26, .019, '#2a2927', 0], [.236, .008, '#8b8c86', .7]] as const) {
      const ring = new T.Mesh(new T.TorusGeometry(size, thick, 10, 56), new T.MeshStandardMaterial({ color: tone, metalness: metal, roughness: metal ? .42 : .85 }))
      ring.position.y = .25
      g.add(ring)
    }
    for (let i = 0; i < 14; i++) rod(g, [0, .25, 0], [Math.cos(i * .449) * .24, .25 + Math.sin(i * .449) * .24, (i % 3) * .008], .002, '#8d8d86', 4)
    rod(g, [0, .25, -.03], [0, .25, .03], .02, '#77756c', 10)
    g.rotation.x = -.35
  },
  g => { // Dead fan.
    rod(g, [0, 0, 0], [0, .03, 0], .13, '#8f9a8a', 20)
    rod(g, [0, .03, 0], [.02, .26, 0], .022, '#8f9a8a', 8)
    for (const size of [.05, .1, .15]) {
      const guard = new T.Mesh(new T.TorusGeometry(size, .004, 5, 26), new T.MeshLambertMaterial({ color: '#9b9c92' }))
      guard.position.set(.04, .36, .05)
      guard.rotation.y = .5
      g.add(guard)
    }
    for (let i = 0; i < 8; i++) rod(g, [.04, .36, .05], [.04 + Math.cos(i * .785) * .13, .36 + Math.sin(i * .785) * .15, .05 - Math.cos(i * .785) * .07], .003, '#9b9c92', 4)
    g.rotation.z = -.7
  },
  g => { // Paint tins, one spilt.
    for (const [x, z, high, tone] of [[0, 0, .2, '#9a9c96'], [.19, .06, .14, '#7d5a3a']] as const) {
      rod(g, [x, 0, z], [x, high, z], .085, tone, 18)
      rod(g, [x, high, z], [x, high + .012, z], .09, '#6c6b66', 18)
      rod(g, [x, high * .35, z], [x, high * .65, z], .0865, '#3f6b5e', 18)
      openTin(g, x, high + .012, z, tone)
    }
    spill(g, .1, .2, '#3f6b5e')
  },
  mattressRoll,
  g => { // Split wooden crate.
    for (let i = 0; i < 4; i++) for (const z of [-.14, .14]) box(g, [(i % 2) * .02, .035 + i * .06, z], [.4 - (i === 3 ? .17 : 0), .04, .014], i % 2 ? '#8d7450' : '#75603f')
    for (const x of [-.19, .19]) for (const z of [-.14, .14]) box(g, [x, .12, z + Math.sign(z) * .016], [.03, .24, .02], '#5c4a30')
    g.rotation.z = .25
  },
]
let next = 0

let board: T.Material | undefined
function cardboard() {
  return board ??= new T.MeshStandardMaterial({ map: paintedMap('carton', 'color'), normalMap: paintedMap('carton', 'normal'), roughnessMap: paintedMap('carton', 'rough'), color: '#8d8476', roughness: 1 })
}

// A tip against a wall. Origin at the wall foot, +X into the lane, length along Z in metres.
export function rubbishPile(length: number, depth: number, random: Rand, refuse: Refuse = pick(kinds, random)) {
  const g = new T.Group(), mix = mixes[refuse]
  // Grit, grains and torn crumbs kicked out past the heap's edge, so it does not stop short on the paving.
  let seed = length * 7919 + depth * 104729
  const own = () => (seed = (seed * 9301 + 49297) % 233280) / 233280
  const crumbs = ['#4b443a', '#8d8678', '#6d4a33', '#b3ab98'].map(color => new T.MeshLambertMaterial({ color }))
  const crumb = new T.TetrahedronGeometry(1)
  for (let i = 0; i < Math.round(length * 90); i++) {
    const bit = new T.Mesh(crumb, crumbs[i % crumbs.length]), size = .003 + own() ** 3 * .013
    bit.scale.set(size * (1 + own()), size * .45, size)
    bit.position.set(.04 + own() ** .7 * depth * 1.6, .008, (own() - .5) * length * 1.5)
    bit.rotation.set(own(), own() * 6, own())
    g.add(bit)
  }
  const spread = () => (random() - .5) * length
  const carpet = new T.Mesh(new T.PlaneGeometry(depth * 1.9, length * 1.5), litter(random))
  carpet.rotation.x = -Math.PI / 2
  carpet.position.set(depth * .78, .006, 0)
  g.add(carpet)
  // Damp dark seam where the heap meets the wall.
  contact(g, depth * .9, length * 1.25, .009).position.x = .1
  // Where something lands: higher near the wall and the middle of the heap.
  const settle = (thing: T.Object3D, out = 1) => {
    const far = random() * out, along = spread()
    const high = Math.max(0, 1 - far * 1.3) * Math.max(0, 1 - (along / length * 2) ** 2)
    thing.position.set(.1 + far * (depth - .14), high * .2 * random(), along)
  }
  if (refuse === 'paper' || refuse === 'household') for (let i = 0; i < (refuse === 'paper' ? 3 : 1); i++) {
    const size = .22 + random() * .2, high = size * (.45 + random() * .5)
    // A used carton left with its flaps sprung.
    const made = usedCarton(size, high, size * .8, Math.floor(random() * 40), { open: .9 + random() * 1.4, dirt: 1 })
    made.position.set(.16 + random() * depth * .4, random() * .06, spread() * .7)
    made.rotation.set((random() - .5) * .6, random() * 3, (random() - .5) * .6)
    g.add(made)
  }
  // Bags differ in size, fill and colour. Some are slumped nearly flat.
  for (let i = 0; i < Math.round(length * mix.bags); i++) {
    const made = bag(g, pick(['bag-0', 'bag-1', 'bag-2'] as const, random), pick(mix.tints, random))
    // Tied at the neck: a twisted stub and two loose ears of film.
    made.geometry.computeBoundingBox()
    const crown = made.geometry.boundingBox!.max.y
    for (const [x, y, lean, long, thick] of [[0, -.01, .1, .05, .022], [-.025, .025, .9, .07, .016], [.028, .02, -1, .065, .015]] as const) {
      const ear = new T.Mesh(new T.ConeGeometry(thick, long, 6, 1, true), made.material)
      ear.position.set(x, crown + y, 0)
      ear.rotation.z = lean + Math.PI * (x ? 0 : 0)
      ear.scale.z = x ? .35 : 1
      made.add(ear)
    }
    const size = .5 + random() ** 2 * 1.1
    made.scale.set(size * (.75 + random() * .6), size * (.3 + random() * .85), size * (.75 + random() * .6))
    settle(made)
    made.rotation.set((random() - .5) * 1.1, random() * 6.3, (random() - .5) * 1.1)
    // Full bags still stand with their necks tied; the slumped ones have burst.
    if (made.scale.y > .55 && i % 3 !== 2) tieBag(g, made, random)
  }
  for (let i = 0; i < Math.round(length * mix.sacks); i++) {
    const full = bag(g, 'sack', pick(['#d8d3c6', '#b6a88a', '#98968a'], random))
    full.scale.setScalar(.55 + random() * .4)
    full.position.set(.18 + random() * .12, -.02, spread() * .85)
    full.rotation.set((random() - .5) * .3, random() * 6.3, random() < .3 ? 1.35 : (random() - .5) * .3)
    if (full.rotation.z > 1) full.position.y = .14
  }
  if (refuse === 'builder') {
    const spoil = new T.Group()
    mortarHeap(spoil, Math.min(.24, depth * .5))
    spoil.position.set(.24, 0, -length * .22)
    g.add(spoil)
  }
  const relic = new T.Group()
  // A builder's tip is mostly spoil: its one large thing is always the paint tins.
  const turn = next++
  const makeRelic = relics[refuse === 'builder' ? 4 : turn % relics.length]
  makeRelic(relic, random)
  const stand = new T.Group()
  stand.add(relic)
  stand.position.set(.22 + random() * .12, .01, spread() * .5)
  stand.rotation.y = random() * 1.6 - .8
  if (makeRelic !== mattressRoll) g.add(stand)
  // Each tip leans to its own few kinds of refuse.
  const items = mix.items.map(([name, n]) => [name, n * (.15 + random() * 1.9)] as const)
  const total = items.reduce((sum, [, n]) => sum + n, 0)
  for (let i = 0; i < Math.round(length * total * (refuse === 'builder' ? 1.4 : .9)); i++) {
    let at = random() * total
    const [name] = items.find(([, n]) => (at -= n) < 0) ?? items[0]
    const thing = new T.Group()
    things[name](thing, random)
    settle(thing, 1.15)
    thing.scale.set(.7 + random() * .6, .7 + random() * .6, .7 + random() * .6)
    thing.rotation.y = random() * 6.3
    thing.rotation.x += (random() - .5) * .35
    g.add(thing)
  }
  for (let i = 0; i < Math.round(length * 7); i++)
    scrap(g, .2 + random() * .4, pick([...mix.tints, '#5d4a35', '#39322b'], random), random)
      .position.set(.05 + random() * depth * 1.25, .002, spread() * 1.25)
  if (refuse !== 'market') rod(g, [.05, .9 + random() * .5, spread() * .4], [.2 + random() * .2, .05, spread() * .6], .011, pick(['#4a3a2b', '#8a7440', '#5a5f58'], random), 6)
  if (makeRelic === mattressRoll) placeMattress(g, stand, length)
  return g
}
