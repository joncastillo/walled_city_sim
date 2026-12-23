// The furniture of the homes in the section drawing, modelled by tools-project/blender/home-props.py.
import type * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { loadDraftProps } from './drafts'
import url from './home-props.glb?url'

export const homeProps = new Map<string, T.Object3D>()

export async function loadHomeProps() {
  if (homeProps.size) return
  const { scene } = await new GLTFLoader().loadAsync(url)
  for (const prop of [...scene.children]) homeProps.set(prop.name, prop)
  await loadDraftProps(homeProps.values())
}
