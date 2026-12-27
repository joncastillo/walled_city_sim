// The things drawn in the trade rooms of the section drawing, modelled by tools-project/blender/trade-props.py.
import type * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './trade-props.glb?url'

export const tradeProps = new Map<string, T.Object3D>()

export async function loadTradeProps() {
  if (tradeProps.size) return
  const { scene } = await new GLTFLoader().loadAsync(url)
  for (const prop of [...scene.children]) tradeProps.set(prop.name, prop)
}
