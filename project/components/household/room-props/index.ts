// The things drawn in the rooms of the section drawing, modelled by tools-project/blender/room-props.py.
import type * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './room-props.glb?url'

export const roomProps = new Map<string, T.Object3D>()

export async function loadRoomProps() {
  if (roomProps.size) return
  const { scene } = await new GLTFLoader().loadAsync(url)
  for (const prop of [...scene.children]) roomProps.set(prop.name, prop)
}
