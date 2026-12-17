import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { box, rod } from '../../../engine/objects'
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

export function bag(parent: T.Object3D, kind: 'bag-0' | 'bag-1' | 'bag-2' | 'sack', tint: string) {
  const source = pieces?.get(kind)
  if (!source) throw Error('Call loadRubbish before placing bags')
  if (!films.has(tint)) {
    const film = (source.material as T.MeshStandardMaterial).clone()
    film.color.set(tint)
    film.roughness = kind === 'sack' ? .8 : .34
    films.set(tint, film)
  }
  const made = new T.Mesh(source.geometry.clone(), films.get(tint)!)
  parent.add(made)
  return made
}

// Crumpled film lying on the ground.
function scrap(parent: T.Object3D, size: number, tint: string, random: () => number) {
  const made = bag(parent, 'bag-1', tint)
  made.scale.set(size * (.6 + random()), size * .16, size * (.6 + random()))
  return made
}

// A tip against a wall. Origin at the wall foot, +X into the lane, length along Z in metres.
export function rubbishPile(length: number, depth: number, random: () => number) {
  const g = new T.Group()
  const spread = () => (random() - .5) * length
  for (const [x, y, size, lean, color] of [[.2, .14, .36, .5, '#6b5238'], [.3, .1, .27, -.35, '#252422']] as const) {
    const carton = new T.Group()
    carton.position.set(depth * x * 1.5, y, spread() * .5)
    carton.rotation.set(lean, random() * 3, lean * .6)
    box(carton, [0, -.1, 0], [size, .008, size * .8], color)
    for (const side of [-1, 1]) {
      box(carton, [side * size / 2, 0, 0], [.008, .2, size * .8], color)
      box(carton, [0, 0, side * size * .4], [size, .2, .008], color)
      const flap = box(carton, [side * size * .62, .12, 0], [size * .3, .006, size * .78], color)
      flap.rotation.z = -side * .5
    }
    g.add(carton)
  }
  for (let i = 0; i < Math.round(length * 24); i++) {
    const far = random(), along = spread()
    const high = Math.max(0, 1 - far * 1.25) * Math.max(0, 1 - (along / length * 2) ** 2)
    const made = bag(g, (['bag-0', 'bag-1', 'bag-2'] as const)[Math.floor(random() * 3)], tints[Math.floor(random() ** 1.3 * tints.length)])
    made.scale.setScalar(.55 + random() * .55)
    made.position.set(.12 + far * (depth - .2), high * .26 * random() - .012, along * .92)
    made.rotation.set((random() - .5) * .8, random() * 6.3, (random() - .5) * .8)
  }
  for (let i = 0; i < Math.round(length * 26); i++)
    scrap(g, .25 + random() * .6, [...tints, '#5d4a35', '#39322b'][Math.floor(random() * 9)], random)
      .position.set(.05 + random() * depth * 1.25, .002, spread() * 1.25)
  rod(g, [.05, 1.15, length * .1], [.36, .05, -length * .18], .011, '#4a3a2b', 6)
  return g
}
