import * as T from 'three'
import { finishes } from '../../../engine/ready-made/finishes.ts'
import { readValue, setValues } from '../../../engine/ready-made/values.ts'
import { uniformNamed } from '../../../engine/ready-made/live-uniforms.ts'
// Register the same starting daylight and rain values that the packed pavement reads.
import '../../materials/pools.ts'
import '../../world/kowloon/ground/kwong-ming/lane-water.ts'
import { sheer } from '../../components/household/cloth/sheer.ts'
import { skinLight } from '../../components/characters/people/fitted-skin.ts'
import { lookOf } from '../chunks/look.ts'

export function references() {
  function skin() {
    const material = new T.MeshPhysicalMaterial({ color: 0xb68467, roughness: .6, specularIntensity: .36 })
    material.onBeforeCompile = shader => { shader.fragmentShader = skinLight(shader.fragmentShader) }
    return material
  }
  return [
    { name: 'Plain cotton control', make: () => new T.MeshStandardMaterial({ color: 0xc4b694 }) },
    { name: 'Skin under angled light', make: skin },
    { name: 'Mosquito net', make: () => sheer('gauze', '#d5dccb') },
    { name: 'Cloth against a lamp', make: () => sheer('thin', '#a2957e') },
    { name: 'Lace curtain', make: () => sheer('lace', '#c1ac9a') },
    { name: 'String mesh', make: () => sheer('string', '#aba589') },
    { name: 'Open knit', make: () => sheer('knit', '#bf9d75') },
  ]
}

// Reuse the loader's value types, with only the finish under test and the pictures it actually reads.
// Missing live state is a skipped sample. Guessing a number can hide a difference.
export async function packed({ maps, material, shader }) {
  const textures = new Map()
  const reader = {
    texture: id => textures.get(id),
    live(name) {
      const found = uniformNamed(name)
      if (!found) throw Error('Needs live uniform ' + name)
      return found
    },
  }
  for (const { id, file, values, image } of maps) {
    let texture
    if (image) {
      const array = await (await fetch(file)).arrayBuffer()
      const pixels = image.numbers[0] === 'Uint16Array' ? new Uint16Array(array) : new Uint8Array(array)
      // Match ready-made/unpack. DataTexture's constructor would replace the saved linear filtering
      // with nearest sampling and remove the sampler that textureSampleBias needs.
      texture = Object.assign(new T.Texture(), { isDataTexture: true, unpackAlignment: 1 })
      texture.source = new T.Source({ data: pixels, width: image.width, height: image.height })
      texture.needsUpdate = true
    } else texture = await new T.TextureLoader().loadAsync(file)
    setValues(texture, values, reader)
    textures.set(id, texture)
  }
  const result = finishes[material.type].make()
  result.addEventListener('dispose', () => { for (const map of textures.values()) map.dispose() })
  setValues(result, material.values, reader)
  if (material.notes) setValues(result.userData, material.notes, reader)
  result.customProgramCacheKey = () => shader.key
  const uniforms = {}
  for (const [name, value] of Object.entries(material.uniforms ?? {})) {
    uniforms[name] = value?.live ? reader.live(value.live) : { value: readValue(value, reader) }
  }
  result.onBeforeCompile = target => {
    target.vertexShader = shader.vertex
    target.fragmentShader = shader.fragment
    Object.assign(target.uniforms, uniforms)
  }
  return result
}

// This describes what survives our glTF conversion, not the output of Unreal's lighting model.
export function exportNotes(material, shader) {
  const look = lookOf(material)
  if (!look) return ['No glTF material']
  const notes = []
  if (material.bumpMap && !material.normalMap) notes.push(look.maps.bump ? 'Bump converted to normal' : 'Bump omitted')
  if (material.aoMap) notes.push('Occlusion map omitted')
  if (material.map && material.alphaMap && material.map !== material.alphaMap) notes.push('Separate alpha map omitted')
  if (material.alphaToCoverage) notes.push(look.gauze ? 'Filtered gauze' : 'Coverage becomes ' + look.alpha)
  if (material.lightMap) notes.push('Light map needs -WebBakes')
  if (shader?.fragment.includes('probeAtlas')) notes.push('Browser light probes replaced')
  if (shader?.fragment.includes('through * saturate')) notes.push('Thread or leaf backlight omitted')
  if (shader?.fragment.includes('wrap * directLight.color')) notes.push('Skin light wrap omitted')
  if (shader && !look.gauze) notes.push('Check custom shader code')
  return notes
}
