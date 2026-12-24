import * as T from 'three'
import { nameWords } from './loading-steps'
import { docOf } from './tag'

// Says in plain words what a shader draws, for the loading screen: the kind of surface, and the object that first
// needed it when that has a name. The order matters: the first that fits wins.
export function shaderWords(object: T.Object3D, material: T.Material) {
  const skin = material as T.MeshPhysicalMaterial, id = docOf(object)
  const names = material.name + ' ' + (id ?? '')
  const kind = (object as T.SkinnedMesh).isSkinnedMesh ? 'people and animals'
    : /water|puddle|\bwet\b/i.test(names) ? 'water and wet ground'
    : skin.transmission > 0 || /glass|window|mirror/i.test(names) ? 'glass'
    : material.userData.lamp || (skin.emissive && skin.emissive.getHex() && skin.emissiveIntensity > 0) ? 'lamps and lit things'
    : /cloth|linen|cotton|towel|sheet|washing|curtain|shirt/i.test(names) ? 'cloth'
    : skin.metalness > .5 ? 'metal'
    : material.transparent || material.alphaTest > 0 ? 'stains, labels and see-through things'
    : skin.map || skin.normalMap || skin.bumpMap ? 'worn and painted surfaces' : 'plain surfaces'
  const thing = id && nameWords(id)
  return thing && !kind.includes(thing) ? kind + ' (' + thing + ')' : kind
}
