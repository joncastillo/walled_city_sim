// Shapes thinned from image-to-3D drafts, coloured by vertex. Made by tools-project/blender/trade-props-drafts.py.
import type * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './trade-props-drafts.glb?url'

export const tradeDrafts = new Map<string, T.Object3D>()

export async function loadTradeDrafts() {
  if (tradeDrafts.size) return
  const { scene } = await new GLTFLoader().loadAsync(url)
  for (const prop of [...scene.children]) tradeDrafts.set(prop.name, prop)
}
