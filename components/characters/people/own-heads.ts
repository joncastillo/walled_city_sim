// People with a MetaHuman head of their own (tools-project/faces/metahuman). The cast figure under each is unchanged
// for everyone else. Call loadOwnHeads before building the rooms.
import type * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { textureURL } from '../../../engine/quality'
import oldResident from './old-resident.glb?url'
import tableTalker from './table-talker.glb?url'
import porkCook from './pork-cook.glb?url'
import northKeeper from './north-keeper.glb?url'

const files = {
  oldResident: ['old-resident.glb', oldResident],
  tableTalker: ['table-talker.glb', tableTalker],
  porkCook: ['pork-cook.glb', porkCook],
  northKeeper: ['north-keeper.glb', northKeeper],
} as const

export const ownHeads: Partial<Record<keyof typeof files, T.Group>> = {}

export async function loadOwnHeads() {
  const loader = new GLTFLoader()
  for (const [who, [name, url]] of Object.entries(files))
    ownHeads[who as keyof typeof files] ??= (await loader.loadAsync(textureURL(name, url))).scene
}
