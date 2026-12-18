import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { box, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { paintedMap } from '../../../materials/painted'
import url from './rubbish.glb?url'

const tints = ['#d9d3cb', '#c9b9b2', '#e4e0d6', '#b7aaa4', '#c4552f', '#2b2a2c', '#b9c2c8']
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
    film.roughness = kind === 'sack' ? .8 : .34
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
        soft.addColorStop(.55, '#ffffffd0')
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
const things: Record<string, (g: T.Group, r: Rand) => void> = {
  can(g, r) {
    const tone = pick(['#8f2a20', '#b9bcb6', '#2f5c44', '#c29a2c', '#6d5138'], r)
    rod(g, [-.055, .033, 0], [.055, .033, 0], .033, tone, 12)
    for (const s of [-1, 1]) rod(g, [s * .055, .033, 0], [s * .062, .033, 0], .031, '#8d8f88', 12)
  },
  bottle(g, r) {
    const tone = pick(['#24503a', '#5b3b1d', '#9fb3ab'], r)
    rod(g, [-.1, .032, 0], [.05, .032, 0], .032, tone, 12)
    rod(g, [.05, .032, 0], [.085, .032, 0], .022, tone, 10)
    rod(g, [.085, .032, 0], [.125, .032, 0], .012, tone, 8)
  },
  foam(g, r) {
    box(g, [0, .03, 0], [.2, .055, .14], '#d7d4c8')
    box(g, [.02, .075, -.09], [.2, .012, .14], '#cfccbf').rotation.x = -.5 - r()
  },
  leaf(g, r) {
    for (let i = 0; i < 7; i++) {
      const blade = box(g, [(r() - .5) * .14, .01 + r() * .04, (r() - .5) * .12], [.09 + r() * .07, .004, .035 + r() * .04], pick(['#5f7a35', '#8a9a4c', '#42592c', '#a8a466', '#6e6a2f'], r))
      blade.rotation.set(r() - .5, r() * 6.3, r() - .5)
    }
  },
  peel(g, r) {
    for (let i = 0; i < 5; i++) {
      const rind = new T.Mesh(new T.TorusGeometry(.03, .009, 5, 10, 3.4), new T.MeshLambertMaterial({ color: pick(['#c9741f', '#b98a2a', '#8c5a24'], r) }))
      rind.position.set((r() - .5) * .14, .012 + r() * .02, (r() - .5) * .12)
      rind.rotation.set(Math.PI / 2 + r() - .5, r() - .5, r() * 6.3)
      g.add(rind)
    }
  },
  basket(g, r) {
    const cane = new T.MeshLambertMaterial({ color: pick(['#8f6d36', '#a5874c'], r), side: T.DoubleSide })
    const shell = new T.Mesh(new T.CylinderGeometry(.16, .11, .2, 18, 1, true), cane)
    shell.position.y = .1
    g.add(shell)
    for (const [y, size] of [[.01, .112], [.1, .137], [.2, .163]]) {
      const hoop = new T.Mesh(new T.TorusGeometry(size, .008, 5, 20), cane)
      hoop.rotation.x = Math.PI / 2
      hoop.position.y = y
      g.add(hoop)
    }
    g.rotation.z = (r() - .5) * 1.6
  },
  brick(g, r) {
    box(g, [0, .033, 0], [.09 + r() * .12, .062, .095], pick(['#8b4a35', '#9a5c43', '#8d8a80'], r))
  },
  chunk(g, r) {
    for (let i = 0; i < 6; i++) {
      const lump = new T.Mesh(new T.DodecahedronGeometry(.02 + r() * .05), new T.MeshLambertMaterial({ color: pick(['#a9a394', '#8a857a', '#c3bdac'], r), flatShading: true }))
      lump.position.set((r() - .5) * .22, .02 + r() * .03, (r() - .5) * .2)
      lump.rotation.set(r() * 3, r() * 3, r() * 3)
      g.add(lump)
    }
  },
  plank(g, r) {
    const length = .45 + r() * .55, tone = pick(['#6c5034', '#87704f', '#4c3b2a'], r)
    box(g, [0, .012, 0], [length, .018, .06 + r() * .04], tone)
    rod(g, [length * .3, .012, 0], [length * .32, .055, .01], .003, '#6a5a4a', 5)
  },
  bundle(g, r) {
    for (let i = 0; i < 6; i++) box(g, [(r() - .5) * .015, .008 + i * .016, (r() - .5) * .015], [.27, .013, .2], pick(['#cfc6ad', '#bfb59a', '#d8d2c0'], r))
    for (const x of [-.06, .06]) box(g, [x, .1, 0], [.006, .004, .212], '#8c2f22')
  },
  flat(g, r) {
    box(g, [0, .006, 0], [.25 + r() * .3, .009, .18 + r() * .2], cardboard())
  },
  rag(g, r) {
    const tone = pick(['#4a5566', '#6d3a34', '#77705f', '#3c4a3a', '#9a8f7c'], r)
    for (let i = 0; i < 3; i++) wire(g, [[-.14, .012, (r() - .5) * .1], [-.03, .03 + r() * .03, (r() - .5) * .12], [.05, .012, (r() - .5) * .12], [.16, .012, (r() - .5) * .1]], .012 + r() * .008, tone)
  },
  shoe(g, r) {
    const tone = pick(['#2a2624', '#6b4a30', '#35506e'], r)
    box(g, [0, .012, 0], [.23, .022, .085], '#8a8378')
    box(g, [-.02, .047, 0], [.14, .048, .08], tone)
    box(g, [.075, .033, 0], [.065, .022, .076], tone)
  },
}

const mixes: Record<Refuse, { bags: number; tints: string[]; sacks: number; items: [string, number][] }> = {
  household: { bags: 11, sacks: 0, tints: ['#2b2a2c', '#c4552f', '#3f5f8a', '#d9d3cb', '#6f7d5a', '#2b2a2c'],
    items: [['can', 5], ['bottle', 3], ['rag', 3], ['foam', 2], ['shoe', 1], ['flat', 2]] },
  market: { bags: 5, sacks: 1.2, tints: ['#c4552f', '#b9a58a', '#c9b9b2', '#8a2f2a'],
    items: [['leaf', 9], ['peel', 6], ['basket', 2], ['foam', 3], ['flat', 2]] },
  builder: { bags: 2, sacks: 2.2, tints: ['#8d8778', '#6d6a5c'],
    items: [['brick', 9], ['chunk', 8], ['plank', 5], ['can', 2]] },
  paper: { bags: 3, sacks: 0, tints: ['#8a6a48', '#2b2a2c', '#b7aaa4'],
    items: [['flat', 9], ['bundle', 4], ['bottle', 2], ['rag', 1], ['foam', 1]] },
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
    const tyre = new T.Mesh(new T.TorusGeometry(.26, .02, 8, 36), new T.MeshLambertMaterial({ color: '#232220' }))
    tyre.position.y = .25
    g.add(tyre)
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
    }
    rod(g, [.1, .004, .19], [.1, .007, .19], .12, '#3f6b5e', 14)
  },
  g => { // Slashed mattress roll.
    rod(g, [-.3, .13, 0], [.3, .13, 0], .13, '#b9ad94', 20)
    for (const x of [-.18, .02, .2]) rod(g, [x, .13, 0], [x + .045, .13, 0], .132, '#7a5560', 20)
    for (const s of [-1, 1]) rod(g, [s * .3, .13, 0], [s * .31, .13, 0], .1, '#d8d0bc', 16)
    g.rotation.y = .4
  },
  g => { // Split wooden crate.
    for (let i = 0; i < 4; i++) for (const z of [-.14, .14]) box(g, [(i % 2) * .02, .035 + i * .06, z], [.4 - (i === 3 ? .17 : 0), .04, .014], i % 2 ? '#8d7450' : '#75603f')
    for (const x of [-.19, .19]) for (const z of [-.14, .14]) box(g, [x, .12, z + Math.sign(z) * .016], [.03, .24, .02], '#5c4a30')
    g.rotation.z = .25
  },
]
let next = 0

let board: T.Material | undefined
function cardboard() {
  return board ??= new T.MeshStandardMaterial({ map: paintedMap('carton', 'color'), normalMap: paintedMap('carton', 'normal'), roughnessMap: paintedMap('carton', 'rough'), color: '#a8937a', roughness: 1 })
}

// A tip against a wall. Origin at the wall foot, +X into the lane, length along Z in metres.
export function rubbishPile(length: number, depth: number, random: Rand, refuse: Refuse = pick(kinds, random)) {
  const g = new T.Group(), mix = mixes[refuse]
  const spread = () => (random() - .5) * length
  const carpet = new T.Mesh(new T.PlaneGeometry(depth * 1.9, length * 1.5), litter(random))
  carpet.rotation.x = -Math.PI / 2
  carpet.position.set(depth * .78, .006, 0)
  g.add(carpet)
  // Where something lands: higher near the wall and the middle of the heap.
  const settle = (thing: T.Object3D, out = 1) => {
    const far = random() * out, along = spread()
    const high = Math.max(0, 1 - far * 1.3) * Math.max(0, 1 - (along / length * 2) ** 2)
    thing.position.set(.1 + far * (depth - .14), high * .2 * random(), along)
  }
  if (refuse === 'paper' || refuse === 'household') for (let i = 0; i < (refuse === 'paper' ? 3 : 1); i++) {
    const size = .22 + random() * .2, high = size * (.45 + random() * .5), made = new T.Group()
    box(made, [0, .004, 0], [size, .008, size * .8], cardboard())
    for (const side of [-1, 1]) {
      box(made, [side * size / 2, high / 2, 0], [.008, high, size * .8], cardboard())
      box(made, [0, high / 2, side * size * .4], [size, high, .008], cardboard())
      box(made, [side * size * .62, high + .02, 0], [size * .3, .006, size * .78], cardboard()).rotation.z = -side * (.3 + random())
    }
    made.position.set(.16 + random() * depth * .4, random() * .06, spread() * .7)
    made.rotation.set((random() - .5) * .6, random() * 3, (random() - .5) * .6)
    g.add(made)
  }
  // Bags differ in size, fill and colour. Some are slumped nearly flat.
  for (let i = 0; i < Math.round(length * mix.bags); i++) {
    const made = bag(g, pick(['bag-0', 'bag-1', 'bag-2'] as const, random), pick(mix.tints, random))
    const size = .5 + random() ** 2 * 1.1
    made.scale.set(size * (.75 + random() * .6), size * (.3 + random() * .85), size * (.75 + random() * .6))
    settle(made)
    made.rotation.set((random() - .5) * 1.1, random() * 6.3, (random() - .5) * 1.1)
  }
  for (let i = 0; i < Math.round(length * mix.sacks); i++) {
    const full = bag(g, 'sack', pick(['#d8d3c6', '#b6a88a', '#98968a'], random))
    full.scale.setScalar(.65 + random() * .6)
    full.position.set(.18 + random() * .12, -.02, spread() * .85)
    full.rotation.set((random() - .5) * .3, random() * 6.3, random() < .3 ? 1.35 : (random() - .5) * .3)
    if (full.rotation.z > 1) full.position.y = .14
  }
  const relic = new T.Group()
  relics[next++ % relics.length](relic, random)
  const stand = new T.Group()
  stand.add(relic)
  stand.position.set(.22 + random() * .12, .01, spread() * .5)
  stand.rotation.y = random() * 1.6 - .8
  g.add(stand)
  // Each tip leans to its own few kinds of refuse.
  const items = mix.items.map(([name, n]) => [name, n * (.15 + random() * 1.9)] as const)
  const total = items.reduce((sum, [, n]) => sum + n, 0)
  for (let i = 0; i < Math.round(length * total * .9); i++) {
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
  return g
}
