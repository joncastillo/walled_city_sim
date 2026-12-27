// The salon's hairdresser wears a head made from the reference photo (public/references/study-9.jpg). Everyone
// else who is built from the cast figure named barber is unchanged.
import type * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { textureURL } from '../../../../../engine/quality'
import url from './hairdresser.glb?url'

export const hairdresser: { head?: T.Group } = {}

export async function loadHairdresser() {
  hairdresser.head ??= (await new GLTFLoader().loadAsync(textureURL('hairdresser.glb', url))).scene
}
