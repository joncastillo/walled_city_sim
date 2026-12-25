// People with a MetaHuman head of their own (tools-project/faces/metahuman). The cast figure under each is unchanged
// for everyone else. Call loadOwnHeads before building the rooms.
import type * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { textureURL } from '../../../engine/quality'
import oldResident from './old-resident.glb?url'

export const ownHeads: { oldResident?: T.Group } = {}

export async function loadOwnHeads() {
  ownHeads.oldResident ??= (await new GLTFLoader().loadAsync(textureURL('old-resident.glb', oldResident))).scene
}
