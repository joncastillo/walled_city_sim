import type { Group } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { textureURL } from '../../../../../../engine/quality'
import phoneURL from './noodle-phone.glb?url'

let phone: Group | undefined

export async function loadRotaryPhone() {
  phone ??= (await new GLTFLoader().loadAsync(textureURL('noodle-phone.glb', phoneURL))).scene
}

export function rotaryPhone() {
  if (!phone) throw new Error('Load the noodle workshop telephone before building the desk')
  return phone.clone()
}
