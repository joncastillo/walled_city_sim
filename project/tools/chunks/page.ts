import * as T from 'three'
import { collect, type Cell } from './collect.ts'
import { writeGlb, type Part } from './glb.ts'
import { leadMap, lightPlacing, placing, type Look } from './look.ts'
import { merge } from './merge.ts'
import { hex, normalFile, pictureFile, surfaceFile, type PictureKind, type Save } from './pictures.ts'
import { catalogue, faceIndex, type Narration } from './subjects.ts'
import { lightsOf, rainOf } from './lights.ts'

// Writes the standing scene out as chunks: one binary glTF file for each cube of the world, the pictures they share,
// and a list that says where each chunk is. See docs/unreal/chunks.md for the format.
export type Options = {
  // Metres along each side of a cube.
  cell: number
  save: Save
  read?: Narration
  // Only what stands within 'radius' metres of this spot on the map. Everything when left out.
  around?: { x: number, z: number, radius: number }
  note?: (line: string) => void
}

const REPEAT = 10497, CLAMP = 33071
const wrap = (mode: number) => mode === 1000 ? REPEAT : mode === 1002 ? 33648 : CLAMP

// The glTF words for the looks of one chunk, with the pictures, samplers and textures they point at.
async function describe(looks: Look[], save: Save) {
  const images: { uri: string }[] = [], samplers: { wrapS: number, wrapT: number }[] = [], textures: object[] = []
  const pictures = new Set<string>(), lightmaps = new Set<string>()
  function placeTexture(map?: T.Texture, name?: string, baked: boolean | null = false) {
    if (!map || !name) return
    const dependencies = baked ? lightmaps : pictures
    if (baked !== null) dependencies.add('pictures/' + name)
    const uri = '../pictures/' + name, wrapS = wrap(map.wrapS), wrapT = wrap(map.wrapT)
    let image = images.findIndex(one => one.uri === uri), sampler = samplers.findIndex(one => one.wrapS === wrapS && one.wrapT === wrapT)
    if (image < 0) image = images.push({ uri }) - 1
    if (sampler < 0) sampler = samplers.push({ wrapS, wrapT }) - 1
    return { index: textures.push({ source: image, sampler }) - 1 }
  }
  async function texture(map?: T.Texture, kind: PictureKind = 'plain', baked: boolean | null = false) {
    return placeTexture(map, map && await pictureFile(map, save, kind), baked)
  }
  const materials = []
  for (const look of looks) {
    const glow = Math.max(...look.emissive, 1)
    const kind = look.waterTiles ? 'basin' : look.multiply ? 'multiply' : look.shade ? 'shade' : look.cement || look.grey ? 'cement'
      : look.gauze ? 'gauze' : look.alphaOnly ? 'alpha' : 'plain'
    const [baseColorTexture, normalMap, metallicRoughnessTexture, emissiveTexture] =
      [await texture(look.maps.color, kind), placeTexture(look.maps.normal ?? look.maps.bump, await normalFile(look, save)),
        placeTexture(look.maps.rough ?? look.maps.metal, await surfaceFile(look, save)), await texture(look.maps.emissive)]
    const [normalX, normalY] = look.normalScale ?? [1, 1]
    const normalTexture = normalMap && {
      ...normalMap,
      ...(normalX === 1 ? {} : { scale: normalX }),
      ...(normalX === normalY ? {} : { extras: { scaleXY: [normalX, normalY] } }),
    }
    // glTF has no word for baked light, so it goes in the extras.
    const lightTexture = await texture(look.maps.light, 'plain', look.lightGain > 0 ? true : null), light = lightTexture && { ...lightTexture, texCoord: 1, gain: look.lightGain }
    const noCollision = !!look.waterTiles || look.noCollision
    materials.push({
      pbrMetallicRoughness: { baseColorFactor: look.color, metallicFactor: look.metalness, roughnessFactor: look.roughness,
        baseColorTexture, metallicRoughnessTexture },
      normalTexture, emissiveTexture, emissiveFactor: look.emissive.map(v => v / glow),
      alphaMode: look.alpha, ...(look.alpha === 'MASK' ? { alphaCutoff: look.cutoff } : {}), doubleSided: look.doubleSided,
      extensions: { ...(glow > 1 ? { KHR_materials_emissive_strength: { emissiveStrength: glow } } : {}),
        ...(look.unlit ? { KHR_materials_unlit: {} } : {}) },
      ...(look.lamp || light || noCollision ? { extras: { ...(look.lamp ? { lamp: true } : {}), ...(light ? { light } : {}),
        ...(noCollision ? { noCollision: true } : {}) } } : {}),
    })
  }
  return { gltf: { materials, images, samplers, textures, extensionsUsed: ['KHR_materials_emissive_strength', 'KHR_materials_unlit'] },
    pictures: [...pictures], lightmaps: [...lightmaps] }
}

async function writeCell(cell: Cell, save: Save, number: (id: string) => number) {
  const inspect = faceIndex(number)
  const groups = [...cell.groups.values()], min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
  const parts: Part[] = groups.map(({ look, pieces }, material) => {
    const shape = merge(pieces, { uv: leadMap(look) ? placing(look) : undefined, color: look.vertexColors, light: lightPlacing(look), panel: look.cement })
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], shape.min[i])
      max[i] = Math.max(max[i], shape.max[i])
    }
    if (!look.noCollision && !look.waterTiles) inspect.add(pieces, shape.index)
    return { shape, material }
  })
  const { gltf, pictures, lightmaps } = await describe(groups.map(group => group.look), save)
  const bytes = writeGlb(parts, gltf)
  const hash = hex(await crypto.subtle.digest('SHA-256', bytes as BufferSource))
  const file = 'chunks/' + cell.id + '-' + hash + '.glb'
  await save(file, bytes)
  return { id: cell.id, file, bytes: bytes.length, triangles: cell.triangles, box: [min, max], pictures, lightmaps,
    ...(inspect.ranges.length ? { inspect: inspect.ranges } : {}) }
}

export async function exportWorld(root: T.Object3D, { cell, save, read, around, note = () => {} }: Options) {
  const { number, objects } = catalogue(read)
  const near = around && ((centre: T.Vector3) => Math.hypot(centre.x - around.x, centre.z - around.z) <= around.radius)
  const cells = [...collect(root, cell, near).values()]
  // The nearest first, so that a stopped export still holds the middle of the place.
  const away = (one: Cell) => around ? Math.hypot((one.at[0] + .5) * cell - around.x, (one.at[2] + .5) * cell - around.z) : 0
  cells.sort((a, b) => away(a) - away(b))
  note(cells.length + ' chunks, ' + cells.reduce((sum, one) => sum + one.triangles, 0) + ' triangles')
  const chunks = []
  for (const one of cells) {
    chunks.push(await writeCell(one, save, number))
    note(chunks.length + '/' + cells.length + ' ' + one.id + ' ' + one.triangles)
  }
  return { version: 1, units: 'metres, y up, right-handed, as glTF', cell, chunks, objects, ...lightsOf(root), rain: rainOf(root) }
}
