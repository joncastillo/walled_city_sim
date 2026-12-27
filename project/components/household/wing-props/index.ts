import type { Group } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { textureURL } from '../../../../engine/quality'

// Only finished game exports belong in this directory. Keep source studies private.
const sources = import.meta.glob<string>('./wing-*.glb', {eager: true, query: '?url', import: 'default'})
const templates = new Map<string, Group>()
let loading: Promise<void> | undefined

async function load() {
  const loader = new GLTFLoader()
  await Promise.all(Object.entries(sources).map(async ([path, url]) => {
    const file = path.slice(2)
    const {scene} = await loader.loadAsync(textureURL(file, url))
    templates.set(file, scene)
  }))
}

export function loadWingProps() {
  return loading ??= load().catch(error => {
    loading = undefined
    throw error
  })
}

// Geometry and surface maps are shared. Each placement has its own transforms.
export function wingProp(name: 'crt' | 'cistern' | 'kettle') {
  const file = 'wing-' + name + '.glb'
  const prop = templates.get(file)
  if (!prop) throw new Error('Missing Kwong Wing model ' + file + '. Load the props before building the flat.')
  return prop.clone()
}
