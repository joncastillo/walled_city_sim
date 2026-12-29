import { textureURL } from '../../../../../../engine/quality'
import { plainModel } from '../../../../../../engine/packed-models'
import * as T from 'three'
import childURL from './child.glb?url'
import { glance } from '../../../../../components/characters/people/eyes'
import { reach, straighten, type Side } from '../../../../../components/characters/people/skeleton'
import { describe } from '../../../../../../engine/entities'
import { fingersOf } from '../../../../../components/characters/people/hand'
import { fingerBones, fingerSkin } from '../noodle-fingers'

type Accessor = {
  bufferView?: number, byteOffset?: number, componentType: number, count: number, type: string, normalized?: boolean,
  // Face shapes move few points, so they are stored as the points that move.
  sparse?: { count: number, indices: { bufferView: number, byteOffset?: number, componentType: number }, values: { bufferView: number, byteOffset?: number } },
}

function read(bytes: Uint8Array<ArrayBuffer>) {
  const head = new DataView(bytes.buffer), length = head.getUint32(12, true)
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + length)))
  const bin = bytes.subarray(28 + length)
  const view = (i: number) => bin.slice(json.bufferViews[i].byteOffset ?? 0, (json.bufferViews[i].byteOffset ?? 0) + json.bufferViews[i].byteLength)
  const sizes: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }
  const kinds = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array } as const
  const attribute = (i: number) => {
    const a: Accessor = json.accessors[i], Kind = kinds[a.componentType as keyof typeof kinds]
    const size = sizes[a.type]
    const values = a.bufferView === undefined ? new Kind(a.count * size) : new Kind(view(a.bufferView).buffer, a.byteOffset ?? 0, a.count * size)
    if (a.sparse) {
      const { count, indices, values: moved } = a.sparse, At = kinds[indices.componentType as keyof typeof kinds]
      const at = new At(view(indices.bufferView).buffer, indices.byteOffset ?? 0, count)
      const to = new Kind(view(moved.bufferView).buffer, moved.byteOffset ?? 0, count * size)
      for (let k = 0; k < count; k++) values.set(to.subarray(k * size, (k + 1) * size), at[k] * size)
    }
    return new T.BufferAttribute(values, size, a.normalized ?? false)
  }
  const textures = new Map<number, T.Texture>()
  const texture = (slot: { index: number } | undefined, colour: boolean) => {
    if (!slot) return null
    const source = json.textures[slot.index].extensions?.EXT_texture_webp?.source ?? json.textures[slot.index].source
    let map = textures.get(source)
    if (!map) {
      const image = json.images[source]
      const url = URL.createObjectURL(new Blob([view(image.bufferView)], { type: image.mimeType }))
      const release = () => URL.revokeObjectURL(url)
      map = new T.TextureLoader().load(url, release, undefined, release)
      map.flipY = false
      map.wrapS = map.wrapT = T.RepeatWrapping
      map.anisotropy = 4
      if (colour) map.colorSpace = T.SRGBColorSpace
      textures.set(source, map)
    }
    return map
  }
  return { json, attribute, texture }
}

let parsed: ReturnType<typeof read> | undefined

export async function loadToddler() {
  if (parsed) return
  const response = await fetch(textureURL('child.glb', childURL))
  if (!response.ok) throw Error('Child model HTTP ' + response.status)
  parsed = read(new Uint8Array(await plainModel(await response.arrayBuffer())))
}

export function toddler() {
  if (!parsed) throw Error('Load the child before building the workshop')
  const { json, attribute, texture } = parsed
  const nodes = json.nodes.map((n: { name: string, translation?: number[], rotation?: number[] }) => {
    const bone = new T.Bone()
    bone.name = n.name
    if (n.translation) bone.position.fromArray(n.translation)
    if (n.rotation) bone.quaternion.fromArray(n.rotation)
    return bone
  })
  json.nodes.forEach((n: { children?: number[] }, i: number) => {
    for (const c of n.children ?? []) if (json.nodes[c].name.startsWith('child_')) nodes[i].add(nodes[c])
  })
  const source = new T.Group()
  source.add(nodes[json.nodes.findIndex((n: { name: string }) => n.name === 'child_hips')])
  fingerBones(source, 'child')
  const { bones, curl, inverse } = straighten(source, 'child')
  const model = new T.Group(), faces: T.Mesh[] = []
  describe(model, 'person', 'noodle2-child')
  model.add(bones.hips)
  model.updateMatrixWorld(true)
  for (const node of json.nodes) {
    if (node.mesh === undefined) continue
    const mesh = json.meshes[node.mesh], joints = json.skins[node.skin].joints.map((i: number) => json.nodes[i].name.slice(6) as keyof typeof bones)
    for (const part of mesh.primitives) {
      const geometry = new T.BufferGeometry(), a = part.attributes
      geometry.setAttribute('position', attribute(a.POSITION))
      geometry.setAttribute('normal', attribute(a.NORMAL))
      if (a.TEXCOORD_0 !== undefined) geometry.setAttribute('uv', attribute(a.TEXCOORD_0))
      geometry.setAttribute('skinIndex', attribute(a.JOINTS_0))
      geometry.setAttribute('skinWeight', attribute(a.WEIGHTS_0))
      geometry.setIndex(attribute(part.indices))
      const fingered: string[] = fingerSkin(geometry, joints, 'child')
      if (part.targets) {
        geometry.morphAttributes.position = part.targets.map((t: { POSITION: number }) => attribute(t.POSITION))
        // Lids need their own normals, or a closed eye keeps the shading of the hollow.
        if (part.targets[0].NORMAL !== undefined) geometry.morphAttributes.normal = part.targets.map((t: { NORMAL: number }) => attribute(t.NORMAL))
        geometry.morphTargetsRelative = true
      }
      const made = json.materials[part.material], name: string = made.name.split('.')[0]
      const map = texture(made.pbrMetallicRoughness.baseColorTexture, true)
      const skin = name === 'Head' || name === 'Hands', hair = name.startsWith('child'), eye = name === 'Eyeball'
      const look = new T.MeshPhysicalMaterial({ map, roughness: eye ? .08 : skin ? .68 : hair ? .66 : .92, specularIntensity: eye ? .6 : skin ? .22 : hair ? .28 : .1 })
      look.normalMap = texture(made.normalTexture, false)
      if (skin) look.color.set('#c5ced4')
      if (name === 'Head') {
        // This sculpt has its own UV layout. Soften the dark painted
        // outline on both lids without tinting the eyeballs or eyebrows.
        look.onBeforeCompile = shader => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
            #include <map_fragment>
            vec2 eyeUV = vec2(abs(vMapUv.x - .5) - .2, vMapUv.y - .375);
            float lid = 1. - smoothstep(.8, 1., length(eyeUV / vec2(.125, .098)));
            float ink = 1. - smoothstep(.015, .23, diffuseColor.r);
            diffuseColor.rgb += lid * ink * vec3(.074, .034, .019);
          `)
        }
      }
      if (hair) {
        // The roots are opaque. Repeating them past the tips draws a line
        // on the forehead. Blend both layers of locks over the scalp.
        if (map) map.wrapT = T.ClampToEdgeWrapping
        Object.assign(look, { side: T.DoubleSide, alphaTest: .015, transparent: true, depthWrite: false, forceSinglePass: true })
      } else if (/^(Jacket|Sleeve|Collar)$/.test(name)) look.side = T.DoubleSide
      // The soft fill the other standing figures carry, so the face reads in the dark room.
      if (skin || eye) { look.emissiveMap = map; look.emissive.copy(look.color).multiplyScalar(eye ? .05 : .065) }
      const skinned = new T.SkinnedMesh(geometry, look)
      skinned.bind(new T.Skeleton(fingered.map(j => bones[j as keyof typeof bones]), (fingered as (keyof typeof bones)[]).map(inverse)), new T.Matrix4())
      skinned.frustumCulled = false
      const names: string[] | undefined = mesh.extras?.targetNames
      if (part.targets && names) {
        skinned.morphTargetDictionary = Object.fromEntries(names.map((n, i) => [n, i]))
        skinned.morphTargetInfluences = names.map(() => 0)
        faces.push(skinned)
      }
      model.add(skinned)
    }
  }
  const fingers = fingersOf(bones, curl)
  return {
    model, bones, curl,
    shape: fingers.shape, finger: fingers.finger, thumb: fingers.thumb, tip: fingers.tip, wrap: fingers.wrap, fingerTo: fingers.fingerTo, jointsIn: fingers.jointsIn,
    reach: (side: Side, target: T.Vector3) => reach(bones, side, target),
    // Zero is an open hand and one is a fist.
    close(side: Side, amount: number) {
      bones[`grip${side}`].quaternion.setFromAxisAngle(curl[side], amount * 1.15)
      bones[`tips${side}`].quaternion.setFromAxisAngle(curl[side], amount * 1.5)
    },
    // A silent figure. It blinks, and every few seconds its frown lets go: the lips part, close and pout again.
    update(time: number) {
      const shapes = { blink: glance('mei', time), ...mood(time) }
      for (const face of faces) for (const [name, amount] of Object.entries(shapes))
        if (name in face.morphTargetDictionary!) face.morphTargetInfluences![face.morphTargetDictionary![name]] = amount
    },
  }
}
// The idle expression over a nine second round.
export function mood(time: number) {
  const t = time % 9, swell = (from: number, to: number) => t > from && t < to ? Math.sin((t - from) / (to - from) * Math.PI) ** 2 : 0
  const release = swell(2.5, 7)
  return { frown: .4 * (1 - release), knit: .5 * (1 - release), worry: .8 * release, aa: .9 * swell(3.2, 5), pp: .9 * swell(5.2, 6.8) }
}
export type Toddler = ReturnType<typeof toddler>
